# UVORA — Stage 2 Specifications: Shared File Services & File & Document Studio (Batch 1 P0)

**Project:** UVORA (*One place. Endless possibilities.*)  
**Phase:** Stage 2 — Formal Specifications (Planning-Only Mode)  
**Scope:** Shared Local-First File Services + All 8 Approved File & Document Studio P0 Products (`cat-files`)  
**Date:** 2026-12-13  
**Controlling Decisions Applied:**
- **D1 (Approved):** 10-category taxonomy; **Personal Workspace** remains a cross-cutting pillar; stable category and product IDs preserved.
- **D2 (Approved with Modification):** All 8 P0 File & Document Studio products included, divided into smaller gated **Acceptance Groups** (Groups 1.0–1.4) with individual 21-section specifications, edge cases, and testable acceptance criteria.
- **D3 (Approved):** 100% browser-local processing, zero paid infrastructure, zero cloud uploads, zero accounts/subscriptions.
- **D4 (Approved):** Permissively licensed dependencies only (MIT, Apache-2.0, BSD-2-Clause, ISC, SIL OFL 1.1 for bundled fonts) with verified notices.
- **D5 (Approved for Later):** Unused dependency removal (`@google/genai`, `express`, `dotenv`, `@types/express`) and lockfile standardization deferred to the designated cleanup gate with full build/regression checks.
- **D6 (Not Finalised):** Post-Batch-1 category sequence presented strictly as an architecture-informed recommendation, not locked.

**Workspace Status:** Zero application source files (`src/`), config files, dependencies, lockfiles, or content files were modified during Stage 2.

---

## Table of Contents

1. [Shared File Intake Service Specification](#1-shared-file-intake-service-specification)
2. [File Validation & Magic-Byte Inspection Specification](#2-file-validation--magic-byte-inspection-specification)
3. [Shared Processing & Task Lifecycle Specification](#3-shared-processing--task-lifecycle-specification)
4. [Shared Preview & Rendering Specification](#4-shared-preview--rendering-specification)
5. [Shared Export & Download Specification](#5-shared-export--download-specification)
6. [Privacy, Memory Limits & Mobile Performance Requirements](#6-privacy-memory-limits--mobile-performance-requirements)
7. [Formal 21-Section Product Specifications (All 8 Batch 1 P0 Products)](#7-formal-21-section-product-specifications-all-8-batch-1-p0-products)
   - [7.1 `file-inspector-hash` — Universal File Type, Metadata & Checksum Inspector](#71-file-inspector-hash--universal-file-type-metadata--checksum-inspector)
   - [7.2 `file-archive-inspector` — ZIP Archive Creator, Extractor & Inspector](#72-file-archive-inspector--zip-archive-creator-extractor--inspector)
   - [7.3 `file-pdf-viewer` — PDF Visual Reader & Text Extractor](#73-file-pdf-viewer--pdf-visual-reader--text-extractor)
   - [7.4 `file-pdf-organizer` — PDF Merge, Split, Reorder, Rotate & Extract](#74-file-pdf-organizer--pdf-merge-split-reorder-rotate--extract)
   - [7.5 `file-pdf-markup` — PDF Annotate, Stamp, Watermark & Page Numbers](#75-file-pdf-markup--pdf-annotate-stamp-watermark--page-numbers)
   - [7.6 `file-pdf-convert` — PDF ↔ Images & Text/Markdown Conversion](#76-file-pdf-convert--pdf--images--textmarkdown-conversion)
   - [7.7 `file-doc-reader-convert` — Document Inspector & Clean Converter](#77-file-doc-reader-convert--document-inspector--clean-converter)
   - [7.8 `file-table-studio` — Spreadsheet & Table Studio](#78-file-table-studio--spreadsheet--table-studio)
8. [Consolidated Verification & Test Matrix Across All 8 Products](#8-consolidated-verification--test-matrix-across-all-8-products)
9. [Dependency & Licensing Recommendations (Primary-Source Verified)](#9-dependency--licensing-recommendations-primary-source-verified)
10. [Proposed Modular Architecture (Replacing the Monolith)](#10-proposed-modular-architecture-replacing-the-monolith)
11. [Migration & Backward-Compatibility Strategy](#11-migration--backward-compatibility-strategy)
12. [Final Implementation Sequence, Acceptance Groups & Dependencies](#12-final-implementation-sequence-acceptance-groups--dependencies)
13. [Decisions Still Requiring Owner Approval](#13-decisions-still-requiring-owner-approval)

---

## 1. Shared File Intake Service Specification

### 1.1 Existing Code Audit (Reuse Assessment)
- **Verified in code (`src/lib/files/downloadHelper.ts`, `src/features/tools/UniversalFileWorkspaceTool.tsx`):**
  - Currently, `UniversalFileWorkspaceTool.tsx` implements its own `<input type="file">`, drag-and-drop listeners, `validateIncomingFile()`, and `items` state directly inside a 1,761-line component.
  - Known defects found in code:
    1. Validation checks filename extension and a flat 25 MB limit only—no binary header (magic-byte) inspection.
    2. For PDFs (`UniversalFileWorkspaceTool.tsx:408`), it creates an `objectUrl` blob URL that `VisualPdfStudio` never reads (wasted browser memory).
    3. Multi-file intake runs sequentially in UI state with a single boolean `isBusy` and zero cancellation or progress reporting.

### 1.2 Target Service Design (`src/lib/files/core/fileIntakeService.ts`)
A single reusable intake pipeline consumed by every File & Document product (and future Image/Audio/Video studios).

- **Supported Entry Channels:**
  1. File picker (`<input type="file">`, single or multi-select per product policy).
  2. Drag-and-drop dropzone (with drag-enter/leave counter so child elements never flicker drag state).
  3. Built-in in-memory Sample Launcher (reusing `createSampleDemoPdf()` and clean sample CSV/Markdown/ZIP generators so users can test workflows immediately without uploading personal files).
  4. Library snapshot handoff (`?snapshot=<libraryFileId>` query param, preserving existing `LibraryContext` behavior for ≤60 KB text snapshots).
  5. Cross-product in-memory session handoff (e.g., passing an open PDF `ArrayBuffer` from `file-pdf-viewer` → `file-pdf-organizer` without forcing the user to re-upload the file).
- **Intake Policy Contract (Per Product):**
  ```ts
  export interface FileIntakePolicy {
    productId: string;
    acceptedFormats: readonly CanonicalFileFormat[];
    allowMultiple: boolean;
    maxFilesPerBatch: number;          // e.g., 1 for single viewer, 20 for PDF merge / ZIP create
    softWarningBytes: number;          // Mobile/desktop warning threshold (non-blocking)
    hardLimitBytes: number;            // Absolute rejection ceiling
    totalBatchLimitBytes: number;      // Combined batch RAM guard
    requireMagicByteMatch: boolean;    // Default: true for all binary formats
    allowUnknownBinary?: boolean;      // True ONLY for file-inspector-hash & ZIP creator input
  }
  ```
- **Normalized Output Record (`IngestedFileRecord`):**
  - `id: string` (unique session ID)
  - `originalName: string` (raw display name, escaped in React text nodes)
  - `sanitizedBaseName: string` (reusing `sanitizeFilename()`)
  - `sizeBytes: number`
  - `lastModified: number`
  - `declaredExtension: string`
  - `declaredMime: string`
  - `inspection: MagicByteInspectionResult` (see §2)
  - `file: File | Blob` (lazy read: do **not** read full `ArrayBuffer` until needed—read only first 8 KB for magic-byte preflight!)
  - `warnings: FileIntakeWarning[]` (e.g., large file warning, extension/MIME mismatch resolved safely)
- **Explicit Session Lifecycle:**
  - Closing a file or unmounting a studio invokes `releaseIngestedFile(id)` to drop `ArrayBuffer` references and revoke any associated `objectUrl`s immediately.
  - Recording to Library (`recordWorkspaceFile`) stores lightweight metadata only (filename, extension, category, size)—**never** binary payloads.

---

## 2. File Validation & Magic-Byte Inspection Specification

### 2.1 Existing Code Audit
- **Verified in code:** `classifySupportedFile()` in `src/lib/files/downloadHelper.ts` inspects only filename extension and browser `File.type` hint. A Windows `.exe` renamed to `invoice.pdf` passes validation and only fails later inside `pdf-lib`.

### 2.2 Target Validation Pipeline (`src/lib/files/core/magicBytes.ts`)
Pure, zero-dependency TypeScript binary signature detector reading only the **first 8,192 bytes** (`file.slice(0, 8192).arrayBuffer()`) before full memory allocation—plus targeted ZIP central-directory inspection for OOXML/ODF containers.

#### Layer 1 — Fast Header Signature Table (Magic Bytes)
| Format Family | Byte Offset & Signature (Hex / ASCII) | Notes |
| :--- | :--- | :--- |
| **PDF** | Offset `0..1024`: `25 50 44 46 2D` (`%PDF-`) | PDF spec permits up to 1,024 leading bytes before `%PDF-`. |
| **PNG** | Offset `0`: `89 50 4E 47 0D 0A 1A 0A` | Exact 8-byte PNG signature. |
| **JPEG** | Offset `0`: `FF D8 FF` | Covers JFIF, EXIF, and standard JPEG streams. |
| **WebP** | Offset `0`: `52 49 46 46` (`RIFF`) + Offset `8`: `57 45 42 50` (`WEBP`) | Distinguishes WebP from WAV/AVI RIFF containers. |
| **GIF** | Offset `0`: `47 49 46 38 37 61` / `47 49 46 38 39 61` (`GIF87a`/`GIF89a`) | Detected cleanly (unsupported or convertible per tool policy). |
| **RTF** | Offset `0` (after optional whitespace): `7B 5C 72 74 66` (`{\rtf`) | Distinguishes true RTF from misnamed plain text. |
| **ZIP / OOXML / ODF** | Offset `0`: `50 4B 03 04` (or empty archive `50 4B 05 06` / spanned `50 4B 07 08`) | Triggers Layer 2 container inspection to distinguish `.zip`, `.docx`, `.xlsx`, `.pptx`, `.odt`, `.ods`, `.odp`. |
| **Blocked Executables** | `4D 5A` (Windows PE/EXE/DLL), `7F 45 4C 46` (Linux ELF), `FE ED FA CE` / `CF FA ED FE` / `CA FE BA BE` (Mach-O), `23 21` (`#!` shell script when masquerading as binary doc) | **Hard security rejection** across all document/PDF/table tools (`BLOCKED_EXECUTABLE_SIGNATURE`). In `file-inspector-hash` ONLY, reported truthfully as "Executable Binary (Not Executed)" for safe checksum verification. |
| **Text / UTF-8 / BOM Formats** (`TXT`, `MD`, `CSV`, `TSV`, `HTML`, `SVG`, `JSON`, `XML`) | Absence of NUL (`0x00`) bytes in first 8 KB (unless UTF-16 BOM `FF FE` / `FE FF`), plus UTF-8 `TextDecoder({ fatal: true })` check and structural sniffing (`<svg`, `<!doctype html`, `{`/`[`) | Prevents loading raw binary blobs into text/CSV editors and freezing the browser DOM. |

#### Layer 2 — Safe ZIP Container Sub-Type Detection
When magic bytes match ZIP (`PK\x03\x04`), inspect entry names **without decompressing payloads** (except tiny ODF `mimetype` entry ≤128 bytes):
- Contains `word/document.xml` → `docx`
- Contains `xl/workbook.xml` or `xl/worksheets/sheet1.xml` → `xlsx`
- Contains `ppt/presentation.xml` or `ppt/slides/slide1.xml` → `pptx`
- Contains `mimetype` == `application/vnd.oasis.opendocument.text` → `odt`
- Contains `mimetype` == `application/vnd.oasis.opendocument.spreadsheet` → `ods`
- Contains `mimetype` == `application/vnd.oasis.opendocument.presentation` → `odp`
- Otherwise → generic `zip` archive.

#### Layer 3 — Security Preflight Rules
1. **Extension Spoofing Rule:** If declared extension says `.pdf` but magic bytes say `PE/EXE` or `HTML`, reject with `FORMAT_MISMATCH` and explain what the bytes actually look like (e.g., *"This file is named report.pdf, but its contents appear to be an HTML web page—often caused by downloading a login screen instead of the PDF."*).
2. **Zero-Byte File Guard:** Reject `0 B` files with `EMPTY_FILE` (except inside `file-inspector-hash`, which accurately reports `0 B` and computes the canonical empty-input SHA-256 `e3b0c442...`).
3. **Zip-Slip Guard:** Reject or neutralize any archive entry path containing `..`, leading `/`, `\`, or drive prefixes (`C:`) before extraction.
4. **Zip-Bomb Guard:** Before extracting any ZIP/OOXML/ODF entry, enforce:
   - Max entries per archive: **2,000** (mobile) / **5,000** (desktop)
   - Max single decompressed XML/text entry: **12 MB** (preserving existing `MAX_EXTRACTED_XML_BYTES` from `officeEngine.ts`)
   - Max total uncompressed extraction per operation: **40 MB** (mobile) / **100 MB** (desktop)
   - Suspicious compression ratio warning: `uncompressed / compressed > 100` when uncompressed > 10 MB.

---

## 3. Shared Processing & Task Lifecycle Specification

### 3.1 Existing Code Audit
- **Verified in code:** Tools currently use ad-hoc `isBusy` booleans, catch generic `err instanceof Error`, and provide no cancellation button or multi-step progress (e.g., during 48-thumbnail PDF rendering or multi-file merges).

### 3.2 Standardized Task State Machine (`src/lib/files/core/taskLifecycle.ts`)
Every asynchronous file operation runs through a uniform controller:

```ts
export type TaskPhase = 'idle' | 'validating' | 'running' | 'succeeded' | 'cancelled' | 'failed';

export interface TaskProgress {
  completed: number;    // Real completed units (e.g., page 4 of 12)
  total: number;        // Real total units (0 if indeterminate single-step binary parse)
  percent: number | null; // Computed strictly from completed/total; null when indeterminate
  stageLabel: string;   // Honest step description, e.g. "Rendering page 4 of 12…"
}

export type FileErrorCode =
  | 'EMPTY_FILE'
  | 'UNSUPPORTED_FORMAT'
  | 'FORMAT_MISMATCH'
  | 'BLOCKED_EXECUTABLE_SIGNATURE'
  | 'SIZE_EXCEEDED'
  | 'BATCH_LIMIT_EXCEEDED'
  | 'ENCRYPTED_FILE'
  | 'CORRUPT_INPUT'
  | 'ZIP_BOMB_GUARD'
  | 'ZIP_SLIP_BLOCKED'
  | 'MEMORY_LIMIT'
  | 'FONT_ENCODING_ERROR'
  | 'CANCELLED'
  | 'STORAGE_QUOTA'
  | 'UNKNOWN_ERROR';

export interface StructuredFileError {
  code: FileErrorCode;
  title: string;        // Plain-language headline
  detail: string;       // Actionable explanation
  recoveryHint: string; // Concrete next step for the user
}
```

### 3.3 Mandatory Behavioral Rules
1. **Zero Fake Progress:** Progress bars MUST advance only when real work completes (page processed, archive entry inflated, chunk hashed). If an underlying call is atomic (e.g., `outDoc.save()`), set `percent: null` and display an honest indeterminate stage label (`"Building final PDF file…"`).
2. **Real Cancellation (`AbortSignal`):** Every multi-step loop (PDF page render, PDF→Image batch, ZIP inflate/deflate, chunked hashing, multi-sheet parsing) checks `signal.aborted` between iterations, yields to the main thread (`await yieldToMainThread()` every iteration or 16 ms), terminates active workers/tasks, and cleans up partial buffers/canvases immediately.
3. **Deterministic Recovery:** On `failed` or `cancelled`, previous valid workspace state remains intact (never white-screens or wipes user edits), and an explicit **Retry** or **Clear & Load Another File** action is shown inside an `aria-live="assertive"` alert region.
4. **Worker Strategy:** `pdfjs-dist` already runs parsing/rendering in its dedicated local Web Worker (`pdf.worker.min.mjs`). Heavy CPU loops in future additions (e.g., large ZIP deflate or chunked hashing) will use dedicated Vite module Workers or chunked async scheduling so mobile scroll and Cancel buttons stay responsive (<50 ms input latency).

---

## 4. Shared Preview & Rendering Specification

### 4.1 Existing Code Audit
- **Verified in code:**
  - `pdfCanvasRenderer.ts` renders active PDF page DPR-aware (`Math.min(dpr, 2)`) and cancels previous render tasks per canvas (`WeakMap`). **Gap:** `VisualPdfStudio.tsx:191` eagerly loops through up to 48 thumbnails immediately on load, which can spike Android memory/CPU.
  - `UniversalFileWorkspaceTool.tsx` renders all CSV/XLSX table rows directly into the DOM without pagination—large CSVs (e.g., 5,000+ rows) degrade mobile scroll speed.
  - `markdownParser.ts` is already 100% XSS-safe (custom React AST, zero `dangerouslySetInnerHTML`, strict URL sanitizer).

### 4.2 Shared Rendering Adapters (`src/components/files/preview/*`)
1. **PDF Page & Thumbnail Viewport Adapter:**
   - **Active Page Canvas:** Reuse `pdfCanvasRenderer.ts` (`renderPageToCanvas`), add optional transparent **Text Selection Layer** (`pdfjs-dist` text item positioning) so users can highlight/copy text cleanly in `file-pdf-viewer`.
   - **Virtualized / Lazy Thumbnail Strip:** Render only visible thumbnails + ±4 overscan via `IntersectionObserver` (instead of eagerly generating 48 PNG data URLs up front), evicting offscreen thumbnail data URLs when >40 pages are open on mobile.
   - **Explicit Memory Teardown:** Zero out offscreen `<canvas>` dimensions (`canvas.width = 0; canvas.height = 0`) right after `toBlob`/`toDataURL`, and always call `handle.destroy()` (`pdfDoc.cleanup()` + `loadingTask.destroy()`) on file switch or unmount.
2. **Paginated Table Viewport Adapter (CSV / TSV / XLSX / ODS):**
   - Renders fixed-size pages (default **50 rows/page** on mobile, **100 rows/page** on desktop) with instant search/filter across the full in-memory array—keeping DOM node count low even on 25,000-row spreadsheets.
3. **Safe Document Preview Adapter (DOCX / ODT / RTF / MD / HTML / TXT):**
   - **Markdown:** Reuse existing `src/lib/tools/markdownParser.ts` (zero `dangerouslySetInnerHTML`).
   - **DOCX/HTML Preview:** Never inject raw HTML into the main React DOM. Render cleaned semantic HTML either via a strict allowlisted React AST renderer (mapping safe tags `h1–h6, p, ul, ol, li, table, thead, tbody, tr, th, td, strong, em, code, pre, blockquote, a` with `sanitizeMarkdownUrl()`) OR inside an `<iframe sandbox="" srcDoc={...}>` with **no** `allow-scripts` and **no** `allow-same-origin`.
4. **Raster Image Preview Adapter:**
   - Reuse `<canvas>` preview with explicit `URL.revokeObjectURL` tracking; keep existing Image Studio intact until Batch 2 extraction.

---

## 5. Shared Export & Download Specification

### 5.1 Existing Code Audit
- **Verified in code (`src/lib/files/downloadHelper.ts`):** `sanitizeFilename()`, `buildExportFilename()`, `triggerBlobDownload()`, and `triggerTextDownload()` already work well and enforce separate output copies.

### 5.2 Target Export Service (`src/lib/files/core/exportService.ts`)
Evolves `downloadHelper.ts` into the unified export manager for all products:
1. **Strict Non-Destructive Rule:** Never overwrite or mutate source `ArrayBuffer`/text snapshots; always generate a fresh `Blob`/`Uint8Array` with an editable sanitized filename defaulting to `<base>-<operation>.<ext>`.
2. **Pre-Export Summary Metadata:** Every export action reports:
   - Output filename & extension
   - Exact output byte size (`formatFileBytes`)
   - Size delta compared to source file (when single-input → single-output, e.g., `1.82 MB → 1.44 MB (-21%)`)
   - Explicit honesty note when format transformation is lossy (e.g., *"Exported as plain Markdown; complex Word page layout omitted."*).
3. **Multi-File Export Packaging:** Whenever an operation produces ≥2 files (e.g., PDF Split into individual PDFs, PDF→Images multi-page export, ZIP multi-file extract), offer **Download All as `.zip`** (built locally with `jszip`) alongside individual single-file download buttons so mobile browsers never block rapid multi-download popups!
4. **Blob URL Cleanup & Safari/Android Compatibility:** Trigger download via temporary `<a download rel="noopener">` and revoke `ObjectURL` after a safe mobile window (`10,000 ms`, up from `4,000 ms`, because slower mobile WebViews/Safari occasionally take >4s to initiate large blob handoffs).
5. **Clipboard Export Helper:** Reuse `src/lib/clipboard.ts` (`copyTextSafely`) for text/Markdown/JSON/checksum copy with clear inline confirmation and fallback feedback if clipboard permissions are denied.

---

## 6. Privacy, Memory Limits & Mobile Performance Requirements

### 6.1 Non-Negotiable Privacy Model (D3 Compliance)
- **Zero-Upload Guarantee:** All 8 Batch 1 P0 products run **100% inside local browser memory**. Zero files, filenames, document text, hashes, or metadata are transmitted over the network.
- **Zero External CDN Runtime Dependencies:** `pdf.worker.min.mjs` is bundled locally via Vite `?url`, and any embedded Unicode PDF font (`.ttf`) is served locally from UVORA's own static assets—zero runtime fetches to unpkg, jsdelivr, or Google Fonts APIs.
- **Local Storage Boundary:**
  - `localStorage` stores **only** preferences, bookmarks, collections, recent file *metadata* (name/size/type/timestamp), and user-opted small text snapshots (≤60 KB, max 10 snapshots—preserving existing `libraryStorage.ts` caps).
  - Binary files (`PDF`, `ZIP`, `DOCX`, `XLSX`, `PNG/JPG`) stay **RAM-only** and vanish cleanly on tab close or explicit Clear.

### 6.2 Tiered Device Memory & File-Size Limits

| Limit Parameter | Mobile Profile (`max-width: 768px` or `deviceMemory <= 4 GB`) | Desktop Profile | Behavior When Exceeded |
| :--- | :---: | :---: | :--- |
| **Soft Warning Threshold (Single File)** | `10 MB` | `20 MB` | Non-blocking warning banner ("Large file — processing may take a few seconds on mobile"). |
| **Hard Intake Ceiling (PDF / ZIP / Office)** | `25 MB` | `50 MB` | Clean `SIZE_EXCEEDED` rejection before reading full `ArrayBuffer`. |
| **Hard Intake Ceiling (File Checksum Inspector)** | `100 MB` (chunked warning >30 MB) | `250 MB` | Uses incremental/bounded reads or honest warning (`crypto.subtle.digest` requires full buffer in standard Web Crypto; cap conservatively at `50 MB` mobile / `150 MB` desktop unless pure-JS streaming SHA-256 chunking is used!). |
| **Combined Batch RAM Ceiling (Merge / ZIP Create)** | `40 MB` total | `100 MB` total | Rejects adding more files with clear remaining budget display. |
| **PDF→Image Batch Cap** | Max `20` pages per export at `2×` DPI (or `40` at `1×`) | Max `60` pages at `2×` | Prompt user to select a smaller page range or lower scale to avoid canvas OOM. |
| **Decompressed ZIP / Office Ceiling** | `40 MB` total (`12 MB` per XML file) | `100 MB` total (`12 MB` per XML file) | Triggers `ZIP_BOMB_GUARD` safely before crashing browser tab. |
| **Table DOM Page Size** | `50` rows/page | `100` rows/page | Pagination controls + full-dataset search/filter. |

### 6.3 Mobile Performance & Accessibility Budgets
- **Initial Bundle Impact:** Zero PDF, ZIP, DOCX, or font bytes added to the main initial route chunk (`index-*.js`). All Batch 1 engines and fonts MUST remain dynamically imported (`import(...)`) only when the user opens a Batch 1 product.
- **Touch & Keyboard Ergonomics:** Every toolbar button, page stepper, checkbox, and export control ≥44×44 CSS px on touch viewports; full keyboard operability (`Tab`, `Enter`, `Space`, `Escape`, Arrow keys); WCAG 2.1 AA contrast (≥4.5:1 text, ≥3:1 controls); `aria-live="polite"` progress/status updates and `aria-live="assertive"` error alerts; respects `prefers-reduced-motion`.
- **Android Hardware Reality Check:** Every Acceptance Group requires a real mobile browser verification checklist (Chrome on Android + Safari on iOS if available) logged honestly—never marked "verified" from Node/tsx tests alone.

---

## 7. Formal 21-Section Product Specifications (All 8 Batch 1 P0 Products)

Every product below follows the exact **21-section UVORA Standard Specification Template** approved in Stage 1.

---

### 7.1 `file-inspector-hash` — Universal File Type, Metadata & Checksum Inspector

1. **Stable Product ID & Name:** `file-inspector-hash` — Universal File Type, Metadata & Checksum Inspector
2. **Parent Category & Subcategory:** `cat-files` → `cat-files-archive` (cross-linked from `cat-security` → `cat-sec-integrity`)
3. **User Problem & Intended Audience:** General users, students, IT helpers, and developers frequently receive renamed/unknown files, suspicious attachments, or software downloads that publish SHA-256 checksums. They need a safe, zero-upload way to verify what a file actually is and whether its checksum matches without executing it.
4. **Main Use Cases:**
   - Verify a downloaded installer/archive against a published SHA-256 or SHA-512 checksum.
   - Check why a file fails to open (e.g., a `.pdf` that is actually an HTML error page or renamed `.zip`).
   - Inspect exact byte size, MIME hint, last-modified timestamp, and container sub-type (DOCX/XLSX/ODT/ZIP) safely.
   - Compare two local files' hashes to confirm they are byte-for-byte identical.
5. **Supported Input Formats & Constraints:** Accepts **any** file (`allowUnknownBinary: true`) for passive read-only byte inspection & hashing; 1–10 files per session; hard size limit `50 MB` mobile / `150 MB` desktop (for single-shot `crypto.subtle.digest`). Zero-byte files explicitly allowed.
6. **Supported Operations:** Magic-byte signature detection; ZIP inner container type identification; extension vs. true-type mismatch flagging; SHA-256, SHA-512, SHA-384, and SHA-1 (marked legacy/non-security) digest computation; paste-to-compare expected checksum (case-insensitive, trims whitespace); 2-file direct hash comparison; safe hex/ASCII first-64-byte header preview (read-only); copy report or export JSON/TXT verification receipt.
7. **Expected Output Formats:** Copyable hash string, `.txt` or `.json` verification summary receipt.
8. **Step-by-Step User Workflow:** Select/drop file(s) → Immediate magic-byte & metadata summary displays (<50 ms) → Click algorithm or auto-compute SHA-256 → Optionally paste expected hash to see exact `MATCH` / `MISMATCH` verdict → Copy hash or download `.txt`/`.json` receipt → Clear file from memory.
9. **Error, Cancellation & Recovery States:** File > hard cap returns `SIZE_EXCEEDED` with honest explanation; unreadable file returns `CORRUPT_INPUT`; user can cancel batch hashing between files; never executes or renders active content from inspected files.
10. **File-Size & Performance Limits:** Header inspection reads only 8 KB (<20 ms). Hashing uses native `crypto.subtle.digest` (<300 ms for 25 MB on modern Android). Cap at `50 MB` mobile / `150 MB` desktop to stay within single `ArrayBuffer` memory budgets.
11. **Browser & Device Compatibility:** All modern browsers supporting Web Crypto API (`crypto.subtle` requires HTTPS or `localhost`, both true on Cloudflare Pages & AI Studio preview). Graceful fallback message if `crypto.subtle` is unavailable in an insecure context.
12. **Privacy & Data-Processing Model:** 100% browser-local RAM-only. Nothing uploaded; nothing saved to `localStorage` beyond optional lightweight recent-activity metadata.
13. **Accessibility Requirements:** Keyboard-accessible file dropzone, `aria-live="polite"` match/mismatch verdict (never color-only: use icon + text `Exact Match` / `Does Not Match`), 44px touch targets.
14. **Dependencies & License:** Zero new dependencies for P0! Uses native Web Crypto API, existing `jszip` (MIT) for safe ZIP container sub-type peek, and pure UVORA `magicBytes.ts`.
15. **Technical Architecture Proposal:** Pure `src/lib/files/core/magicBytes.ts` + `src/lib/files/engines/fileHashEngine.ts` + thin UI `src/features/files/FileInspectorHashView.tsx`. Reuses `computeShaDigest` design conventions from `src/lib/tools/developerTools.ts` extended for `ArrayBuffer`.
16. **Security Risks & Mitigations:** Risk of executing malicious files → **strictly read-only `Uint8Array` reads**, never open in `<iframe>`/`<img src>`/`eval`. Risk of misleading SHA-1 safety → label SHA-1 as *"Legacy compatibility only — prefer SHA-256/SHA-512"*.
17. **Test Plan & Acceptance Criteria:**
    - **TC-IH-01:** PDF buffer with `%PDF-1.7` named `fake.txt` → detected as `PDF` with explicit `Extension Mismatch` warning.
    - **TC-IH-02:** `4D 5A` header named `invoice.pdf` → flagged as `Windows Executable (PE/MZ) — Blocked/Unsafe Mismatch`, never executed.
    - **TC-IH-03:** `0 B` empty file → SHA-256 equals exact NIST vector `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`.
    - **TC-IH-04:** Known string `"uvora"` buffer → matches `computeShaDigest('uvora', 'SHA-256')` identically.
    - **TC-IH-05:** Paste expected hash with uppercase letters and leading/trailing spaces → normalizes cleanly and reports `Exact Match`; altering 1 hex char reports `Mismatch`.
    - **TC-IH-06:** Valid DOCX buffer → detected as `Word Document (DOCX)` rather than generic `ZIP`.
    - **TC-IH-07:** File > hard cap → rejected with `SIZE_EXCEEDED` before reading full buffer.
18. **Known Limitations:** Cannot detect malware/viruses (signature inspector is **not** an antivirus scanner—explicitly stated in UI); `crypto.subtle.digest` buffers the full file in RAM, preventing multi-gigabyte ISO hashing in V1.
19. **MVP Scope (Release 1):** Magic-byte + ZIP sub-type detection, mismatch alert, SHA-256/SHA-512/SHA-384/SHA-1 hashing, expected-hash comparison, 2-file compare, receipt copy/export.
20. **Later-Release Scope (Release 2+):** Streaming chunked pure-JS/WASM SHA-256 for >250 MB files, EXIF/PDF deep metadata link-out.
21. **Explicitly Unsupported Behaviour:** Antivirus/malware scanning, executing uploaded binaries, cracking/reversing hashes, cloud VirusTotal lookups.

---

### 7.2 `file-archive-inspector` — ZIP Archive Creator, Extractor & Inspector

1. **Stable Product ID & Name:** `file-archive-inspector` — ZIP Archive Creator, Extractor & Inspector
2. **Parent Category & Subcategory:** `cat-files` → `cat-files-archive`
3. **User Problem & Intended Audience:** Mobile and everyday users often receive `.zip` folders and want to inspect what is inside before extracting, extract just one needed file safely, or package multiple documents/photos into a single `.zip` to email or share—without installing desktop archive software or uploading private folders to web converters.
4. **Main Use Cases:**
   - Open a `.zip` file, browse its folder tree, inspect compressed vs. uncompressed sizes, and search entries by name.
   - Extract a single selected file or extract selected files safely.
   - Combine multiple local files (docs, PDFs, images, text) into a clean new `.zip` archive with custom folder/archive naming.
   - Inspect an Office archive (`.docx`/`.xlsx`/`.pptx`/`.odt`) safely if explicitly opened in Archive mode.
5. **Supported Input Formats & Constraints:**
   - **Inspect/Extract Mode:** Standard unencrypted `.zip` (`PK\x03\x04` or empty `PK\x05\x06`), max `25 MB` mobile / `50 MB` desktop compressed; max `2,000` entries mobile / `5,000` desktop; max total extracted size `40 MB` mobile / `100 MB` desktop.
   - **Create Mode:** Any user-selected files (up to `50` files, combined `40 MB` mobile / `100 MB` desktop).
6. **Supported Operations:** Parse ZIP central directory without inflating payloads; filter/search entry list; show total file count, folder count, compressed size, uncompressed size, and compression ratio; detect zip-slip paths & suspicious compression ratios; single-file extract; preview small safe text/image entries (≤512 KB) on demand; create new `.zip` with chosen compression level (`Store / Fast / Balanced`) and custom archive filename.
7. **Expected Output Formats:** Individual extracted original files (with sanitized flat filenames) OR newly generated `.zip` archive (`application/zip`).
8. **Step-by-Step User Workflow:** Choose **Inspect / Extract ZIP** or **Create ZIP** → Drop `.zip` (or files to pack) → Review tree, sizes, and safety warnings → Extract individual files (or click **Build & Download ZIP** with real per-file progress and Cancel button) → Clear session.
9. **Error, Cancellation & Recovery States:** Encrypted/password-protected ZIP → `ENCRYPTED_FILE` (*"Password-protected ZIP archives are not supported in V1"*); corrupt ZIP → `CORRUPT_INPUT`; zip-slip path (`../../etc/passwd`) → `ZIP_SLIP_BLOCKED` (entry quarantined/non-extractable with warning); oversized uncompressed payload → `ZIP_BOMB_GUARD`; mid-build Cancel aborts cleanly and frees partial buffers.
10. **File-Size & Performance Limits:** Directory listing <150 ms for 500 entries; compression yields between files so Cancel button stays clickable; enforces strict uncompressed byte caps to protect Android RAM.
11. **Browser & Device Compatibility:** All modern desktop & mobile browsers (Chrome/Android, Safari/iOS, Firefox, Edge). Note: multi-file raw extraction triggers one-by-one downloads on user click rather than firing 20 simultaneous downloads that mobile browsers block.
12. **Privacy & Data-Processing Model:** 100% browser-local RAM-only; zero network uploads.
13. **Accessibility Requirements:** Keyboard-navigable archive entry list, clear aria-labels on Extract/Remove buttons, live progress updates (`aria-live="polite"`), 44px touch controls.
14. **Dependencies & License:** Reuse already-installed `jszip` (`^3.10.2`, Dual MIT / GPLv3 — elected under **MIT**). Optionally benchmark `fflate` (MIT) only if mobile performance tests later justify switching.
15. **Technical Architecture Proposal:** Pure `src/lib/files/engines/zipEngine.ts` (safe entry parser, zip-slip sanitizer, zip-bomb calculator, cancellable zip builder) + `src/features/files/ZipArchiveStudioView.tsx`.
16. **Security Risks & Mitigations:**
    - **Zip-Slip:** Reject any path with `..`, leading `/` or `\`, NUL bytes, or Windows drive letters; flatten/sanitize output filename on single-file download.
    - **Zip-Bomb:** Sum declared uncompressed sizes across entries *and* verify actual inflated byte length during extraction; abort immediately if cap exceeded.
    - **No Execution:** Never auto-preview HTML/SVG/JS entries inside main DOM.
17. **Test Plan & Acceptance Criteria:**
    - **TC-ZIP-01:** Create a ZIP from 3 files (TXT + JSON + PNG) → re-open created ZIP → verify exact entry names, sizes, and byte-identical extracted contents.
    - **TC-ZIP-02:** Archive containing malicious entry `../../evil.txt` → blocked/flagged by `ZIP_SLIP_BLOCKED` and excluded from safe extraction.
    - **TC-ZIP-03:** Archive whose combined uncompressed size exceeds configured ceiling → triggers `ZIP_BOMB_GUARD` without allocating full payload.
    - **TC-ZIP-04:** Corrupted/truncated `.zip` bytes → returns `CORRUPT_INPUT` gracefully.
    - **TC-ZIP-05:** Empty valid `.zip` (`0` entries) → displays clean empty-archive state with zero crashes.
    - **TC-ZIP-06:** Duplicate filenames added in Create mode → auto-deduplicated cleanly (e.g., `notes.txt`, `notes (2).txt`) rather than silently overwriting.
    - **TC-ZIP-07:** Cancel mid-creation via `AbortController` → resolves cleanly as `cancelled` with zero download triggered.
18. **Known Limitations:** Unencrypted standard `.zip` only (no `.rar`, `.7z`, `.tar.gz`, or AES-encrypted ZIP in P0); mobile browsers cannot unpack an entire folder directly onto disk without user picking individual files.
19. **MVP Scope (Release 1):** Inspect tree & sizes, search/filter entries, zip-slip & zip-bomb guards, single-file extract, multi-file ZIP creator with progress & cancel.
20. **Later-Release Scope (Release 2+):** Password-protected ZIP support, `.tar`/`.gz` inspection (`fflate` MIT), folder structure editing inside ZIP creator.
21. **Explicitly Unsupported Behaviour:** Cracking ZIP passwords, `.rar` (proprietary unrar licensing), executing scripts inside archives.

---

### 7.3 `file-pdf-viewer` — PDF Visual Reader & Text Extractor

1. **Stable Product ID & Name:** `file-pdf-viewer` — PDF Visual Reader & Text Extractor
2. **Parent Category & Subcategory:** `cat-files` → `cat-files-pdf`
3. **User Problem & Intended Audience:** General users need to open a PDF quickly on phone or desktop, navigate pages smoothly, search inside the document, view its outline/bookmarks, inspect basic properties, and copy or extract clean text—without relying on inconsistent mobile browser PDF plugins or uploading private documents.
4. **Main Use Cases:**
   - Read a multi-page PDF on Android/desktop with crisp DPR-aware canvas zoom (`50%–200%`, Fit Width).
   - Jump to pages via page number input, Prev/Next, lazy thumbnail strip, or embedded PDF Table of Contents (Outline).
   - Search keywords inside the PDF text layer and jump between matching pages.
   - Copy text from the current page or export the entire document's extracted text as `.txt` / `.md`.
   - Hand off the open PDF in memory directly to **PDF Organizer** or **PDF Markup** with one click.
5. **Supported Input Formats & Constraints:** Valid `.pdf` (magic bytes `%PDF-`), single active document per viewer tab (multi-tab switching optional via shared session), `25 MB` mobile / `50 MB` desktop hard limit.
6. **Supported Operations:** Canvas page rendering (DPR-aware); Fit-Width & discrete zoom (`50%, 75%, 100%, 125%, 150%, 200%`); temporary view rotation; lazy thumbnail sidebar; Outline/Bookmark tree navigation; per-page and full-document text extraction (`page.getTextContent()`); in-document text search with match count; scanned/image-only PDF detection (alerts user when text layer is empty); basic properties read (page count, page dimensions in pt/mm/in, Title, Author); Print active PDF; one-click handoff to Organizer/Markup/Convert.
7. **Expected Output Formats:** Copied plain text, exported `.txt` (full document or current page with `--- Page N ---` markers), browser print sheet.
8. **Step-by-Step User Workflow:** Open PDF (or launch `Sample 3-Page PDF`) → Validates `%PDF-` magic bytes → Renders Page 1 immediately while lazily rendering visible thumbnails → Navigate/zoom/search/read → Optionally open **Extract Text** panel to copy or download `.txt` → Optionally click **Organize Pages** or **Annotate** to continue without re-uploading.
9. **Error, Cancellation & Recovery States:** Password-protected PDF → prompt for password locally via `pdfjs-dist` `onPassword` callback (viewing only; clearly state editing/export requires unlocked PDF); invalid password retries cleanly; corrupt PDF → `CORRUPT_INPUT`; rapid page-flipping cancels in-flight canvas render task (`RenderingCancelledException` swallowed cleanly); full-doc text extraction supports Cancel button.
10. **File-Size & Performance Limits:** First-page render target <1.2 s for typical 2–10 MB PDF on mid-range mobile; thumbnails lazy-loaded via `IntersectionObserver` (never eagerly render 48 pages at once); max canvas backing scale capped at `dpr <= 2` and `4096px` max edge to avoid iOS/Android GPU limits.
11. **Browser & Device Compatibility:** Chrome/Android, Safari/iOS, Firefox, Edge (Web Worker required for `pdfjs-dist`).
12. **Privacy & Data-Processing Model:** 100% browser-local RAM-only; zero network requests (worker bundled locally via Vite `?url`). Password typed to view an encrypted PDF stays strictly in transient JS scope and is never stored.
13. **Accessibility Requirements:** Keyboard shortcuts (`ArrowLeft`/`ArrowRight` page step, `+`/`-` zoom when focus not in text input), accessible page-number `<input>`, `aria-live="polite"` page announcement (`"Page 2 of 10"`), text extraction panel provides clean screen-reader-accessible text alternative to `<canvas>`.
14. **Dependencies & License:** Reuse already-installed `pdfjs-dist` (`^6.5.438`, **Apache-2.0**). Zero new dependencies!
15. **Technical Architecture Proposal:** Upgrade `src/lib/files/pdfCanvasRenderer.ts` (add `extractPageText()`, `extractAllText(signal, onProgress)`, `getOutline()`, password-open option, and `IntersectionObserver` lazy thumbnail cache) + dedicated `src/features/files/PdfViewerView.tsx`.
16. **Security Risks & Mitigations:** Disable PDF JavaScript execution in `pdfjs-dist` (`enableScripting: false`); sanitize any extracted outline links (`sanitizeMarkdownUrl`); never render untrusted PDF strings via `dangerouslySetInnerHTML`.
17. **Test Plan & Acceptance Criteria:**
    - **TC-PV-01:** Open `createSampleDemoPdf()` (3 pages) → Page count = 3; extracted text from Page 1 contains `"Quarterly Product Review Brief"` and Page 3 contains `"Review Notes & Action Summary"`.
    - **TC-PV-02:** Search query `"Week 3"` across sample PDF → matches Page 2 accurately and navigates to Page 2.
    - **TC-PV-03:** Image-only PDF (zero text operators) → text extractor detects empty text layer and displays honest `"No selectable text found (likely a scanned image PDF)"` notice rather than silent blank output.
    - **TC-PV-04:** Rapidly click Next 10 times → previous render tasks cancel cleanly with zero console errors.
    - **TC-PV-05:** Non-PDF file renamed to `.pdf` → rejected at intake by `FORMAT_MISMATCH`.
    - **TC-PV-06:** Unmount viewer → `pdfDoc.cleanup()` and `loadingTask.destroy()` run cleanly with zero leaked blob URLs.
18. **Known Limitations:** Text extraction order follows internal PDF content stream order (complex multi-column magazine PDFs may occasionally interleave columns); scanned PDFs require P2 OCR (`file-pdf-ocr`); viewing a password-locked PDF does not unlock it for `pdf-lib` editing.
19. **MVP Scope (Release 1):** DPR-aware canvas reader, Fit-Width + zoom, lazy thumbnails, outline navigation, in-doc text search, per-page/full text extraction & `.txt` export, password-to-view prompt, scanned-PDF detection, handoff to Organizer/Markup.
20. **Later-Release Scope (Release 2+):** Interactive HTML text-selection overlay over canvas, continuous two-page spread mode on desktop, basic accessibility checklist (`getStructTree()`).
21. **Explicitly Unsupported Behaviour:** Executing embedded PDF JavaScript, editing native PDF paragraph text in-place, cracking passwords, rendering XFA dynamic templates.

---

### 7.4 `file-pdf-organizer` — PDF Merge, Split, Reorder, Rotate & Extract

1. **Stable Product ID & Name:** `file-pdf-organizer` — PDF Merge, Split, Reorder, Rotate & Extract
2. **Parent Category & Subcategory:** `cat-files` → `cat-files-pdf`
3. **User Problem & Intended Audience:** One of the highest-frequency everyday document tasks: combining multiple PDFs (receipts, resumes + certificates, study notes), removing blank/unwanted pages, fixing upside-down scanned pages, reordering slides, or splitting a large PDF into separate files—without uploading private records to ad-supported SaaS converters.
4. **Main Use Cases:**
   - Merge 2–15 PDFs in a chosen order (including interleaving or reordering individual pages across merged files).
   - Visually rotate individual pages (`-90°`, `+90°`, `180°`) or rotate all selected pages at once.
   - Reorder pages via accessible Move Left/Right buttons (plus optional pointer drag) and soft-delete/restore pages.
   - Split a PDF by custom page ranges (`1-3, 5, 7-9`), every `N` pages, or individual pages packaged cleanly into a `.zip`.
   - Insert blank pages (matching page size or A4/Letter) or insert pages from another PDF at a specific position.
5. **Supported Input Formats & Constraints:** Unencrypted `.pdf` (`%PDF-`), up to `15` PDFs per merge session (`40 MB` total mobile / `100 MB` total desktop).
6. **Supported Operations:** Multi-PDF page-level visual board (each page tile tracks `{ sourceFileId, sourcePageIndex, rotateDegrees, deleted }`); add/remove PDFs; insert blank page; reorder pages (Move Left/Right/First/Last); rotate single or selected pages; multi-select (`Select All`, `Invert`, `Odd/Even`, `Clear`); soft-delete & restore; Extract Selected pages as single PDF; Split into multiple PDFs (by range groups or every `N` pages) exported as `.zip`; full undo/reset page plan.
7. **Expected Output Formats:** Single merged/reorganized `.pdf` (`application/pdf`) OR `.zip` archive containing split `.pdf` files.
8. **Step-by-Step User Workflow:** Load 1+ PDFs (or receive handoff from Viewer) → Lazy thumbnails display in numbered grid → Reorder, rotate, select, delete/restore, or add another PDF → Choose **Export Combined PDF**, **Extract Selected**, or **Split into ZIP** → Review output page count & filename → Real progress bar builds output (cancellable) → Download separate copy.
9. **Error, Cancellation & Recovery States:** Encrypted PDF → clear `ENCRYPTED_FILE` message (*"pdf-lib cannot modify encrypted PDFs; unlock first or use Viewer to read"*); attempting to export 0 remaining pages → blocked with inline validation error; invalid range syntax → inline error from `parsePageRangeExpression()`; mid-split Cancel halts cleanly.
10. **File-Size & Performance Limits:** Preserves source `ArrayBuffer`s immutably; copies pages on demand; caps combined merge memory (`40 MB` mobile / `100 MB` desktop); lazy thumbnail rendering prevents mobile OOM.
11. **Browser & Device Compatibility:** All modern desktop & mobile browsers.
12. **Privacy & Data-Processing Model:** 100% browser-local RAM-only; zero uploads.
13. **Accessibility Requirements:** Every page tile has keyboard-focusable Move Left, Move Right, Rotate, Select checkbox, and Delete/Restore buttons (never drag-only!), `aria-label` announcing page position (`"Page 3 of 8, from report.pdf, rotated 90°"`), ≥44px touch targets.
14. **Dependencies & License:** Reuse already-installed `pdf-lib` (`^1.17.1`, **MIT**), `pdfjs-dist` (**Apache-2.0**), and `jszip` (**MIT**). Zero new dependencies!
15. **Technical Architecture Proposal:** Upgrade `src/lib/files/pdfEngine.ts` to support multi-source `PdfUnifiedPagePlanItem` (`sourceDocId` + `sourcePageIndex` + blank-page sentinel), `splitPdfIntoBundles()` with `AbortSignal` + progress callback, keeping backward-compatible `buildTransformedPdf()` export intact; UI in `src/features/files/PdfOrganizerView.tsx`.
16. **Security Risks & Mitigations:** Strict non-destructive source buffer preservation; zip-safe sanitized filenames for split bundles; no execution of PDF scripts.
17. **Test Plan & Acceptance Criteria:**
    - **TC-PO-01:** Merge PDF A (3 pages) + PDF B (2 pages), interleave Page 1 of B between Page 1 & 2 of A → output has exact 5 pages in `[A1, B1, A2, A3, B2]` order with preserved page dimensions.
    - **TC-PO-02:** Rotate Page 2 by `+90°` twice (`180°`), soft-delete Page 3, export → output has 2 pages, Page 2 rotation = `180°`, original PDF A still has 3 pages at `0°`.
    - **TC-PO-03:** Insert blank A4 page after Page 1 → output page count increments by 1 and inserted page dimensions equal `595 × 842 pt`.
    - **TC-PO-04:** Split 5-page PDF every `2` pages → outputs valid `.zip` containing 3 valid PDFs with page counts `2, 2, 1`.
    - **TC-PO-05:** Delete all pages and click Export → blocked cleanly with actionable error, zero uncaught exceptions.
    - **TC-PO-06:** `parsePageRangeExpression('1-2, 5-4', 5)` returns `[0, 1, 4, 3]`; `'0-2'` or `'1-9'` rejected with clear bounds error.
    - **TC-PO-07:** Cancel mid-split via `AbortSignal` → halts without triggering download.
18. **Known Limitations:** Cannot merge or split encrypted/password-protected PDFs (`pdf-lib` limitation — deferred to P2 QPDF-WASM); merging PDFs with interactive bookmarks/outlines may drop original bookmark trees (`pdf-lib` `copyPages` copies page content, not full document outlines — disclose honestly).
19. **MVP Scope (Release 1):** Multi-PDF visual merge, reorder, rotate, delete/restore, blank-page insert, extract selected, split by ranges or every-N into ZIP, non-destructive export.
20. **Later-Release Scope (Release 2+):** Duplicate page action, drag-and-drop touch sorting enhancement, bookmark/outline preservation research.
21. **Explicitly Unsupported Behaviour:** Modifying encrypted PDFs without decryption, repairing severely truncated PDFs, compressing images inside Organizer (separate P1 tool).

---

### 7.5 `file-pdf-markup` — PDF Annotate, Stamp, Watermark & Page Numbers

1. **Stable Product ID & Name:** `file-pdf-markup` — PDF Annotate, Stamp, Watermark & Page Numbers
2. **Parent Category & Subcategory:** `cat-files` → `cat-files-pdf`
3. **User Problem & Intended Audience:** Students, office workers, and everyday users regularly need to highlight key lines on a PDF, circle items, add quick text notes, place a drawn visual signature stamp on a form, add page numbers, or stamp a `DRAFT` / `CONFIDENTIAL` watermark—privately on phone or desktop.
4. **Main Use Cases:**
   - Highlight passages, draw freehand ink/boxes, and place crisp text callouts directly on rendered PDF pages.
   - Add **Unicode text notes & watermarks** (fixing the current code defect where `pdfEngine.ts` strips non-ASCII characters like `Café`, `₹`, `€`, accented European/multilingual text into spaces!).
   - Draw or upload a transparent **Visual Signature Stamp** and place it accurately on a PDF page (with explicit honesty label that it is a graphical stamp, not a PKI certificate).
   - Apply rotation-aware **Page Numbers** (choosing position: Bottom Center / Bottom Right / Top Right, format `1 / N` or `Page 1`) and customizable **Text Watermarks** (text, opacity, angle, font size) across all or selected pages.
5. **Supported Input Formats & Constraints:** Unencrypted `.pdf` (`%PDF-`), `25 MB` mobile / `50 MB` desktop; optional transparent PNG/JPG signature stamp image (≤2 MB).
6. **Supported Operations:** Tools: `View/Pan`, `Highlight`, `Freehand Draw`, `Rectangle Box`, `Text Note`, `Visual Signature Stamp` (draw on clean signature pad → embed PNG); 6 accessible color swatches + `S/M/L` thickness/font sizes; per-page Undo & Clear Page; rotation-accurate coordinate mapping across `0°/90°/180°/270°` (including page-number placement on rotated pages!); watermark & page-number live preview overlay before export; non-destructive burned-in PDF export.
7. **Expected Output Formats:** Separate `.pdf` file (`application/pdf`) with visual markup permanently baked into page graphics.
8. **Step-by-Step User Workflow:** Open PDF (or receive handoff from Viewer/Organizer) → Select annotation tool (`Highlight`, `Draw`, `Box`, `Text`, `Signature`) or open **Watermark & Page Numbers** drawer → Mark pages with live visual preview → Undo/adjust as needed → Click **Export Annotated PDF** → Verify output filename & download separate copy.
9. **Error, Cancellation & Recovery States:** Encrypted PDF → `ENCRYPTED_FILE`; empty text note → ignored cleanly; unsupported glyph (e.g., rare emoji not in embedded Latin-Extended/Unicode font) → explicit user warning showing fallback rather than silently erasing the entire string; Cancel during multi-page bake aborts cleanly without losing user's placed annotations.
10. **File-Size & Performance Limits:** Lazy-load `@pdf-lib/fontkit` (~250 KB) + bundled local SIL OFL `.ttf` font (~150–300 KB, subsetted via `embedFont(fontBytes, { subset: true })` so exported PDFs only grow by ~15–30 KB!). Pointer ink strokes simplified/throttled (minimum 2px delta) so freehand drawings don't generate thousands of redundant PDF line operators.
11. **Browser & Device Compatibility:** Chrome/Android, Safari/iOS, Firefox, Edge. Uses Pointer Events with `touch-action: none` ONLY while an active drawing tool is selected, and `touch-action: pan-x pan-y` in `View/Pan` mode so mobile scrolling never traps the user!
12. **Privacy & Data-Processing Model:** 100% browser-local RAM-only; drawn signatures are never persisted to `localStorage` unless user explicitly downloads the PNG stamp themselves.
13. **Accessibility Requirements:** Inline accessible text-note popover (zero `window.prompt`), keyboard Undo (`Ctrl/Cmd+Z`), explicit `aria-pressed` states on active drawing tool & color swatches, ≥44px toolbar controls, clear text disclaimer on Visual Signature Stamp.
14. **Dependencies & License:** Existing `pdf-lib` (**MIT**) + `pdfjs-dist` (**Apache-2.0**) + new lazy-loaded **`@pdf-lib/fontkit`** (**MIT**) + locally bundled unmodified **Inter** or **Noto Sans Regular** `.ttf` (**SIL OFL 1.1**, shipped with `OFL.txt` notice).
15. **Technical Architecture Proposal:** Refactor annotation & stamp logic out of monolithic `VisualPdfStudio.tsx` into pure `src/lib/files/engines/pdfMarkupEngine.ts` (including rotation-safe page number & watermark placement, stroke simplification, fontkit Unicode embedding, and signature PNG embedding) + `src/features/files/PdfMarkupView.tsx`.
16. **Security Risks & Mitigations:**
    - **Misleading Redaction Prevention:** Explicitly do NOT offer a "Redact" tool in Markup; if user draws dark ink/box, never imply underlying PDF text is removed.
    - **Misleading Legal Signature Prevention:** Always label signature pad as **"Visual Signature Stamp (Graphical image — not a cryptographic digital signature)"**.
    - **Font Licensing Compliance:** Ship unmodified `.ttf` + `OFL.txt` in static assets; OFL 1.1 explicitly exempts generated PDF documents from license restrictions.
17. **Test Plan & Acceptance Criteria:**
    - **TC-PM-01:** Place highlight, rect, freehand stroke, and text note `"Café €49 — Review"` on a `0°` page and a `90°`-rotated page → exports valid PDF via `fontkit` with zero encoding exceptions and zero stripped accented/currency characters.
    - **TC-PM-02:** Apply page numbers (`1 / 3`) to a PDF where Page 2 is rotated `90°` → Page 2's page number maps to the **visual bottom** of the rotated page (fixing existing `pdfEngine.ts:392` defect).
    - **TC-PM-03:** Embed drawn PNG signature stamp at normalized `(0.6, 0.8)` → exports valid PDF larger than baseline by expected image bytes; original buffer unchanged.
    - **TC-PM-04:** Undo removes only the most recent annotation on the active page; Clear Page clears only active page without touching other pages.
    - **TC-PM-05:** Watermark with opacity `0.2` and custom text `"CONFIDENTIAL — 2026"` exports cleanly across all pages.
    - **TC-PM-06:** Freehand stroke with 500 raw pointer points simplifies cleanly without breaking visual path.
    - **TC-PM-07 (Real Mobile Browser Required):** Verify `View/Pan` mode scrolls smoothly on Android touch screen while `Draw` mode captures ink without scrolling the page underneath.
18. **Known Limitations:** Exported annotations are **flattened/burned-in** (not re-editable PDF annotation comment objects); CJK/Arabic/Devanagari scripts beyond Latin-Extended require optional script-specific font packs (deferred to P2 to avoid multi-MB font downloads; UI warns clearly if unsupported glyph is typed).
19. **MVP Scope (Release 1):** Highlight, Freehand Draw, Box, Unicode Text Note (Latin-Extended + common symbols), Visual Signature Stamp, rotation-safe Page Numbers & Watermarks, Undo/Clear, live preview.
20. **Later-Release Scope (Release 2+):** Arrow/Line/Checkmark stamps, custom header/footer templates, drag-to-reposition placed notes before export, optional CJK/Devanagari font packs.
21. **Explicitly Unsupported Behaviour:** Irreversible redaction, PKI cryptographic signing, editing existing PDF text streams, collaborative threaded PDF comments.

---

### 7.6 `file-pdf-convert` — PDF ↔ Images & Text/Markdown Conversion

1. **Stable Product ID & Name:** `file-pdf-convert` — PDF ↔ Images & Text/Markdown Conversion
2. **Parent Category & Subcategory:** `cat-files` → `cat-files-pdf`
3. **User Problem & Intended Audience:** Users constantly need to turn scanned photos/screenshots into a single clean PDF (for homework, forms, receipts, applications) OR turn PDF pages into PNG/JPG images (for slides, messaging apps, previews), or turn plain text/Markdown notes into a printable PDF—without uploading personal photos/docs to online converters.
4. **Main Use Cases:**
   - **Images → PDF:** Combine 1–30 PNG/JPG/WebP images into one clean multi-page PDF with page size (`Fit to Image`, `A4`, `US Letter`), orientation (`Auto`, `Portrait`, `Landscape`), margin (`None / Small / Standard`), and image ordering.
   - **PDF → Images:** Export selected PDF pages (or all pages within mobile cap) as crisp PNG or JPEG (`1×` / `1.5×` / `2×` scale, JPEG quality slider) as individual downloads or one `.zip` bundle.
   - **Markdown / TXT → Clean Printable PDF:** Convert plain text or Markdown into a clean, well-margined, paginated local PDF using `pdf-lib` + embedded Unicode font (or clean browser print stylesheet fallback for rich GFM tables).
5. **Supported Input Formats & Constraints:**
   - **PDF → Images:** Valid `.pdf` (`%PDF-`), `25 MB` mobile / `50 MB` desktop; max `20` pages at `2×` (`40` at `1×`) per mobile run (`60` desktop).
   - **Images → PDF:** Valid PNG, JPEG, WebP (verified by magic bytes!), up to `30` images, combined `40 MB` mobile / `100 MB` desktop.
   - **TXT/MD → PDF:** UTF-8 `.txt` / `.md` or pasted text (up to `500 KB`).
6. **Supported Operations:** Mode switcher (`PDF → Images`, `Images → PDF`, `Text/MD → PDF`); page-range selector for PDF→Images; reorder/rotate/remove image cards for Images→PDF; page size, margin, orientation & JPEG quality controls; real per-page/per-image progress bar + Cancel button; single file or `.zip` bundle download.
7. **Expected Output Formats:** `.png`, `.jpg`, `.zip` (for multi-page image export), or `.pdf` (`application/pdf`).
8. **Step-by-Step User Workflow:** Choose direction (`PDF → Images`, `Images → PDF`, or `Text → PDF`) → Drop inputs → Configure scale/quality or page size/margins & order → Click Convert → Watch real per-page progress (Cancel available) → Review exact output size & count → Download single file or `.zip`.
9. **Error, Cancellation & Recovery States:** WebP input in Images→PDF → automatically transcodes via offscreen `<canvas>` to PNG/JPEG (since `pdf-lib` natively embeds PNG/JPG only) and releases canvas immediately; corrupt image → skips or flags specific filename clearly; Cancel stops loop immediately and frees all canvases/blobs.
10. **File-Size & Performance Limits:** Process PDF→Images **strictly sequentially** (one offscreen canvas at a time, zeroed after `canvas.toBlob`), yielding to main thread each page so Android Chrome never runs out of GPU/heap memory.
11. **Browser & Device Compatibility:** Chrome/Android, Safari/iOS, Firefox, Edge.
12. **Privacy & Data-Processing Model:** 100% browser-local RAM-only; zero uploads.
13. **Accessibility Requirements:** Keyboard reordering buttons (`Move Up`/`Move Down`/`Remove`) on image queue, accessible scale/margin radio groups, `aria-live="polite"` progress updates.
14. **Dependencies & License:** Reuse `pdfjs-dist` (**Apache-2.0**), `pdf-lib` (**MIT**), `jszip` (**MIT**), `@pdf-lib/fontkit` (**MIT**). Zero extra converter SDKs!
15. **Technical Architecture Proposal:** Pure `src/lib/files/engines/pdfConvertEngine.ts` (`imagesToPdf()`, `pdfPagesToImages()`, `textToPaginatedPdf()`) with `AbortSignal` + progress callbacks + `src/features/files/PdfConvertView.tsx`.
16. **Security Risks & Mitigations:** Magic-byte image verification before decode; cap output canvas dimensions (`max 4096×4096`); sanitize ZIP entry filenames (`page-001.png`).
17. **Test Plan & Acceptance Criteria:**
    - **TC-PC-01:** Combine 3 valid PNG/JPG buffers into A4 PDF with margins → `inspectPdfBuffer` confirms `pageCount === 3`, A4 dimensions (`595 × 842 pt`), non-zero bytes.
    - **TC-PC-02:** Combine 2 images in `Fit to Image` mode → output PDF page dimensions proportionally match image aspect ratios.
    - **TC-PC-03:** Reorder image list `[img3, img1, img2]` and export → output has 3 pages reflecting chosen order.
    - **TC-PC-04:** Convert multi-paragraph UTF-8 text (spanning ≥2 pages with word wrap) to PDF → `inspectPdfBuffer` confirms `pageCount >= 2` and zero clipped/error lines.
    - **TC-PC-05:** PDF→Images on sample 3-page PDF (browser runtime test) → produces 3 valid non-empty PNG blobs and valid `.zip` containing `page-001.png`..`page-003.png`.
    - **TC-PC-06:** Exceeding mobile page cap (e.g., 50 pages at `2×`) → displays clear range/scale guidance rather than crashing browser tab.
    - **TC-PC-07:** Cancel on Page 2 of 5 → stops cleanly, frees canvas, zero download triggered.
18. **Known Limitations:** Does **not** perform PDF→Word/Excel/PowerPoint or Word→PDF pixel-layout conversion (requires server-side LibreOffice or commercial engine); Markdown→PDF in pure `pdf-lib` supports clean headings, paragraphs, bullets, and code blocks (not complex nested HTML/CSS layouts—offer browser Print-to-PDF for rich GFM tables).
19. **MVP Scope (Release 1):** PDF→PNG/JPG (single & ZIP), PNG/JPG/WebP→PDF (A4/Letter/Fit, margins, reorder), Plain Text/Basic Markdown→PDF.
20. **Later-Release Scope (Release 2+):** Auto-deskew/crop photo presets before Images→PDF, custom DPI input, HEIC decoding (if permissive browser decoder vetted).
21. **Explicitly Unsupported Behaviour:** PDF→DOCX editable layout conversion, DOCX/PPTX→PDF server rendering, multi-hundred-page 300-DPI raster batch on mobile phones.

---

### 7.7 `file-doc-reader-convert` — Document Inspector & Clean Converter

1. **Stable Product ID & Name:** `file-doc-reader-convert` — Document Inspector & Clean Converter (DOCX, ODT, RTF, Markdown, HTML, TXT)
2. **Parent Category & Subcategory:** `cat-files` → `cat-files-docs`
3. **User Problem & Intended Audience:** Users regularly open `.docx`, `.odt`, `.rtf`, `.md`, `.html`, or `.txt` files on devices without Microsoft Word or LibreOffice installed, or want to extract clean text/Markdown/HTML from a Word document without messy hidden styles or uploading confidential drafts to cloud converters.
4. **Main Use Cases:**
   - Open a `.docx`, `.odt`, or `.rtf` file locally to read its clean structured text, headings, lists, and simple tables.
   - Edit extracted text or open `.txt` / `.md` / `.html` files directly with word/character/reading-time analysis and Find & Replace.
   - Preview Markdown or extracted DOCX cleanly with zero XSS risk.
   - Convert cleanly between lightweight text formats (`DOCX/ODT/RTF → Markdown / Plain Text / Clean HTML`, `Markdown ↔ Plain Text / Clean HTML`).
5. **Supported Input Formats & Constraints:** `.docx`, `.odt`, `.rtf`, `.md`/`.markdown`, `.html`/`.htm`, `.txt` (verified via magic bytes + ZIP container sniffing!). Hard cap: `25 MB` mobile / `50 MB` desktop (`12 MB` max XML entry inside DOCX/ODT).
6. **Supported Operations:** Semantic extraction from `.docx` (headings, paragraphs, bold/italic, bullet/numbered lists, simple tables via `mammoth.js` BSD-2-Clause—or upgraded XML extractor), `.odt` (`jszip` reading `content.xml`), and `.rtf` (hardened `extractPlainTextFromRtf` supporting Unicode `\uN` escapes); live editing for `.txt`/`.md`/`.html` and extracted drafts; Find & Replace; word/line/char/reading-time stats (reusing `analyzeText()`); safe read-only preview (zero `dangerouslySetInnerHTML`); optional Save Text Snapshot to Library (≤60 KB); export separate `.md`, `.txt`, or sanitized `.html`.
7. **Expected Output Formats:** `.md`, `.txt`, `.html` (clean sanitized semantic HTML), plus copy-to-clipboard. *(Clean `.docx` generation via `docx` MIT is staged for P1 per Stage 1.)*
8. **Step-by-Step User Workflow:** Open document → Magic-byte + container check verifies true format → Honest disclosure banner explains extraction vs. full editing (for DOCX/ODT/RTF) → Read safe Preview or switch to Editable Draft → Optional Find & Replace / cleanup → Export clean `.md` / `.txt` / `.html` copy.
9. **Error, Cancellation & Recovery States:** Legacy binary `.doc` (OLE2 `D0 CF 11 E0`) → clear `UNSUPPORTED_FORMAT` (*"Legacy Word 97–2003 (.doc) binary files are not supported locally; save as .docx or .rtf first"*); password-encrypted DOCX → `ENCRYPTED_FILE`; malformed XML or zip-bomb → `CORRUPT_INPUT` / `ZIP_BOMB_GUARD`; Restore Original button reverts draft edits cleanly.
10. **File-Size & Performance Limits:** Decompressed XML capped at `12 MB`; large extracted text (>200 KB) disables live instant-reparse on every keystroke and switches preview to explicit refresh/debounced render (`300 ms`) for smooth Android typing.
11. **Browser & Device Compatibility:** All modern desktop & mobile browsers.
12. **Privacy & Data-Processing Model:** 100% browser-local; binary DOCX/ODT stays in RAM only; user may explicitly opt in to save ≤60 KB extracted text snapshot to local Library.
13. **Accessibility Requirements:** Semantic headings/tables in rendered preview, keyboard tab switching (`Preview` / `Edit Source` / `Stats`), labeled Find & Replace controls, `aria-live` status updates.
14. **Dependencies & License:** Existing `jszip` (**MIT**) + existing `markdownParser.ts` + recommended **`mammoth`** (`mammoth.js`, **BSD-2-Clause**, lazy-loaded only for `.docx`) OR pure zero-dep upgraded `officeEngine.ts` (see §9 decision point). **Note:** Always run extracted HTML through an allowlisted safe renderer—never raw `dangerouslySetInnerHTML`.
15. **Technical Architecture Proposal:** Modular `src/lib/files/engines/documentEngine.ts` (wrapping `mammoth` DOCX + ODT XML parser + hardened RTF Unicode parser + safe HTML-to-Markdown/plain-text converter) + `src/features/files/DocumentStudioView.tsx`. Reuses `analyzeText`, `findAndReplaceText`, and `markdownParser.ts`.
16. **Security Risks & Mitigations:**
    - **XSS in HTML / DOCX output:** Strip `<script>`, `<iframe>`, `on*` event attributes, and `javascript:`/`data:` URLs; render via safe React AST or `<iframe sandbox="">` (zero scripts).
    - **XML / Macro Safety:** Never execute VBA macros (`.docm` rejected or macros ignored); enforce 12 MB XML bomb cap.
17. **Test Plan & Acceptance Criteria:**
    - **TC-DR-01:** Valid `.docx` with Heading 1, bullet list, bold text, and 2×2 table → extracts clean Markdown/HTML preserving headings, list items, and table cells with clear disclosure banner.
    - **TC-DR-02:** Valid `.odt` archive (`mimetype` + `content.xml` with `text:h` and `text:p`) → extracts clean headings and paragraphs accurately.
    - **TC-DR-03:** `.rtf` with control words, `\par`, `\'e9`, and Unicode `\u8377?` (`₹`) → produces clean readable UTF-8 text without control-word artifacts.
    - **TC-DR-04:** `.html` containing `<script>alert(1)</script><a href="javascript:alert(2)">Click</a><p>Safe</p>` → preview renders `"Safe"` cleanly with zero script execution and blocked link.
    - **TC-DR-05:** Legacy binary `.doc` header (`D0 CF 11 E0`) renamed to `.docx` → rejected cleanly with actionable guidance.
    - **TC-DR-06:** Edit extracted draft + click Restore Original → returns exact initial extracted content.
18. **Known Limitations:** Clearly labeled as **Structured Extraction & Clean Conversion**, NOT a Microsoft Word/LibreOffice replacement. Complex multi-column layouts, page headers/footers, footnotes, tracked changes, SmartArt, and embedded images are omitted during conversion.
19. **MVP Scope (Release 1):** DOCX, ODT, RTF extraction + TXT, Markdown, HTML inspection/editing + safe preview + export to `.md`, `.txt`, sanitized `.html`.
20. **Later-Release Scope (Release 2+):** Clean Markdown/TXT → `.docx` export (`docx` MIT), embedded DOCX image gallery extraction.
21. **Explicitly Unsupported Behaviour:** Legacy `.doc` binary editing, macro execution, pixel-identical Word layout round-tripping, Word→PDF rendering.

---

### 7.8 `file-table-studio` — Spreadsheet & Table Studio (CSV, TSV, XLSX, ODS)

1. **Stable Product ID & Name:** `file-table-studio` — Spreadsheet & Table Studio (CSV, TSV, XLSX, ODS)
2. **Parent Category & Subcategory:** `cat-files` → `cat-files-sheets`
3. **User Problem & Intended Audience:** General users frequently need to inspect a CSV/TSV export or multi-sheet Excel/LibreOffice spreadsheet on phone or browser, filter rows, fix typos, sort columns, delete empty rows, or convert a sheet cleanly to CSV/JSON—without Excel installed or uploading financial/personal spreadsheets to online tools.
4. **Main Use Cases:**
   - Open `.csv`, `.tsv`, semicolon-separated `.csv` (common in European Excel exports!), multi-sheet `.xlsx`, or `.ods` files locally.
   - Switch between worksheets in multi-sheet `.xlsx` / `.ods` workbooks (fixing the current `officeEngine.ts` limitation that only reads `sheet1.xml`!).
   - Search/filter rows, sort by column (A→Z / Z→A / numeric), edit cells, rename headers, add/delete rows & columns, trim whitespace, and remove duplicate rows.
   - Export clean RFC-4180 `.csv`, `.tsv`, or structured `.json` (array of objects) without altering the original file.
5. **Supported Input Formats & Constraints:** `.csv`, `.tsv`, `.xlsx` (ZIP+`xl/workbook.xml`), `.ods` (ZIP+`content.xml`). Hard cap: `15 MB` mobile / `30 MB` desktop; max `50,000` rows per sheet (with paginated viewport rendering 50 rows/page on mobile, 100 on desktop).
6. **Supported Operations:** Auto-detect CSV delimiter (`,`, `;`, `\t`) with manual override; multi-sheet selector reading actual sheet names from `xl/workbook.xml` / `xl/_rels/workbook.xml.rels` (XLSX) and `table:table/@table:name` (ODS); paginated editable grid; full-table search filter; column sort (text & numeric); add/delete row & column; quick cleanup actions (`Trim All Cells`, `Remove Empty Rows`, `Deduplicate Rows`); formula-presence notice (when `<f>` tags exist in XLSX, display honest note: *"Showing cached cell values; Excel formulas are not recalculated"*); export `.csv`, `.tsv`, or `.json`.
7. **Expected Output Formats:** `.csv` (RFC-4180 UTF-8, optional UTF-8 BOM toggle for Excel compatibility), `.tsv`, `.json` (pretty or minified). *(Native `.xlsx` write via `exceljs` MIT staged for P1.)*
8. **Step-by-Step User Workflow:** Open CSV/TSV/XLSX/ODS (or launch Sample CSV) → Select delimiter (if CSV) or worksheet tab (if multi-sheet XLSX/ODS) → Browse paginated table, search, sort, or edit cells → Run optional cleanup → Preview row/column summary & filename → Export clean `.csv`, `.tsv`, or `.json`.
9. **Error, Cancellation & Recovery States:** Legacy binary `.xls` (BIFF/OLE2) → clear `UNSUPPORTED_FORMAT` (*"Legacy Excel 97–2003 .xls is unsupported; save as .xlsx or .csv"*); password-protected `.xlsx` → `ENCRYPTED_FILE`; malformed quotes in CSV → graceful recovery without crashing; Restore Original button resets table edits cleanly.
10. **File-Size & Performance Limits:** Paginated DOM (50/100 rows max mounted at once) keeps 10,000-row CSVs fluid on Android; warns when rows >25,000; enforces `12 MB` XML entry cap per sheet against zip bombs.
11. **Browser & Device Compatibility:** Chrome/Android, Safari/iOS, Firefox, Edge. Horizontally scrollable responsive table wrapper with sticky first-column option and touch-friendly cell editors.
12. **Privacy & Data-Processing Model:** 100% browser-local RAM-only; optional ≤60 KB CSV snapshot save to Library (explicit user opt-in only).
13. **Accessibility Requirements:** Proper `<table>`, `<thead>`, `<th>`, `scope="col"`, keyboard pagination (`Previous`/`Next`), labeled sheet selector & delimiter picker, `aria-live="polite"` filter match count (`"Showing 12 of 450 rows"`).
14. **Dependencies & License:** Reuse existing `csvEngine.ts` + existing `jszip` (**MIT**). Zero new dependencies for P0! *(Explicitly avoids vulnerable npm `xlsx@0.18.5` with CVE-2023-30533 / CVE-2024-22363.)*
15. **Technical Architecture Proposal:** Upgrade `src/lib/files/csvEngine.ts` (add delimiter auto-detect, TSV support, sort/dedupe helpers, optional UTF-8 BOM export) + new `src/lib/files/engines/spreadsheetEngine.ts` (multi-sheet XLSX parser resolving `xl/workbook.xml` + `workbook.xml.rels` + `sharedStrings.xml` + date/boolean/formula detection, plus ODS `content.xml` multi-sheet parser) + `src/features/files/TableStudioView.tsx`.
16. **Security Risks & Mitigations:**
    - **CSV Formula Injection Notice:** Provide optional export safety toggle (`Neutralize leading =, +, -, @ cells`) when exporting untrusted CSVs for opening in Excel.
    - **Zip-Bomb / XML DoS:** Reuse `readZipTextSafely()` `12 MB` cap across every sheet XML; never use `eval()` to compute spreadsheet formulas.
17. **Test Plan & Acceptance Criteria:**
    - **TC-TS-01:** Multi-sheet `.xlsx` with 2 named sheets (`Sales`, `Summary`) mapped via `workbook.xml` + `rels` → detects both real sheet names and switches cleanly between their cell grids.
    - **TC-TS-02:** `.ods` archive with `table:number-columns-repeated` cells → expands repeated cells accurately without misaligning columns (capped safely against giant trailing empty repeats like `1024` empty columns!).
    - **TC-TS-03:** Semicolon-delimited CSV (`Name;City;Price\nAda;London;42`) → auto-detects `;` delimiter cleanly.
    - **TC-TS-04:** RFC-4180 CSV with embedded commas, newlines inside quotes, and escaped `""` → roundtrips identically through `parse → edit → serialize`.
    - **TC-TS-05:** XLSX containing `<f>SUM(B2:B5)</f><v>120</v>` → displays cached value `120` AND shows the honest non-recalculating formula notice.
    - **TC-TS-06:** 5,000-row generated CSV → mounts only `50`/`100` DOM rows per page, sorts numeric column accurately (`2` before `10`), and exports all 5,000 rows cleanly.
    - **TC-TS-07:** Legacy `.xls` binary header → rejected cleanly with `UNSUPPORTED_FORMAT`.
18. **Known Limitations:** Does **not** evaluate Excel formulas, pivot tables, conditional formatting, cell colors, or charts; exports P0 outputs as `.csv`, `.tsv`, or `.json` (not `.xlsx` rewrite yet—deferred to P1 `exceljs`).
19. **MVP Scope (Release 1):** CSV/TSV auto-delimiter editor, multi-sheet XLSX & ODS reader/editor, pagination, search/sort/cleanup, CSV/TSV/JSON export.
20. **Later-Release Scope (Release 2+):** Multi-sheet `.xlsx` export (`exceljs` MIT), column type stats (sum/average/min/max summary bar), merge two CSVs.
21. **Explicitly Unsupported Behaviour:** Live spreadsheet formula execution engine, VBA macros, `.xls` binary editing, charting/pivot tables.

---

## 8. Consolidated Verification & Test Matrix Across All 8 Products

Per D2 and Stage 5 discipline, **no product is marked "Verified" until BOTH its automated logic checks AND real-browser checks pass**.

| Product ID | Automated Pure-Logic / Engine Suite (`scripts/verify-uvora.ts`) | Real-Browser & Android Mobile Manual Checks Required Before Acceptance |
| :--- | :--- | :--- |
| **`file-inspector-hash`** | Magic bytes (PDF, PNG, JPG, WebP, ZIP, DOCX, EXE), empty-file NIST SHA-256 vector, hash match/mismatch normalization, size cap. | Drop/pick arbitrary files on Android Chrome; verify zero network calls in DevTools Network tab; verify copy & receipt download. |
| **`file-archive-inspector`** | ZIP create→reopen byte-identical roundtrip, zip-slip `../` rejection, zip-bomb byte guard, duplicate-name resolution, AbortSignal cancel. | Inspect 20-file ZIP on mobile; extract individual file; create ZIP from 5 phone photos/docs and verify download opens on device. |
| **`file-pdf-viewer`** | Sample 3-page PDF text extraction, per-page search match, scanned image-only PDF detection, magic-byte mismatch rejection. | Render 20-page PDF on Android Chrome; pinch/button zoom (`75%–200%`); verify lazy thumbnails don't freeze scroll; test encrypted PDF view prompt; check DevTools Network = 0 uploads. |
| **`file-pdf-organizer`** | Multi-PDF interleave merge, per-page rotation (`90/180/270°`), blank-page insert, delete/restore, 0-page export guard, split-every-N ZIP, cancel. | Reorder/rotate/merge 2 real PDFs on mobile using 44px buttons; verify downloaded PDF opens cleanly in native phone PDF viewer. |
| **`file-pdf-markup`** | Highlight/rect/freehand/text coords across `0/90/180/270°`, Unicode accented/currency export (`@pdf-lib/fontkit`), rotation-safe page numbers, PNG signature embed, Undo/Clear. | Draw ink & place Unicode text note + signature stamp on Android touch screen; verify `View/Pan` scrolls smoothly without drawing accidentally; verify exported PDF visuals match overlay alignment. |
| **`file-pdf-convert`** | PNG/JPG→PDF (A4/Letter/Fit + margins + reorder), multi-page UTF-8 text→PDF, mobile page-cap guard, AbortSignal cancel. | Convert 3-page PDF→PNG ZIP and 5 phone photos (incl. WebP)→A4 PDF on Android; verify zero OOM crash and crisp output. |
| **`file-doc-reader-convert`** | DOCX heading/list/table extract, ODT extract, RTF Unicode extract, XSS script/URL sanitization, legacy `.doc` rejection, restore original. | Open real `.docx` and `.odt` files on mobile; verify preview readability, zero horizontal overflow, clean `.md`/`.txt`/`.html` download. |
| **`file-table-studio`** | Multi-sheet XLSX real sheet names, ODS repeated-column cap, `;`/`,`/`\t` delimiter auto-detect, RFC-4180 roundtrip, formula notice, numeric sort, legacy `.xls` reject. | Open 2-sheet `.xlsx` and 5,000-row `.csv` on mobile; verify smooth 50-row pagination, cell editing, sort, and CSV/JSON export. |

---

## 9. Dependency & Licensing Recommendations (Primary-Source Verified)

Every dependency below complies strictly with **D4 (Permissive licenses only: MIT, Apache-2.0, BSD-2-Clause, ISC, SIL OFL 1.1)** and **D3 (Zero paid services)**.

| Package / Asset | Status | Verified License & Primary Source | Relevant Transitive / Attribution Notices | Bundle Strategy | Stage 2 Recommendation |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **`pdfjs-dist`** (`^6.5.438`) | Already installed | **Apache-2.0** (`github.com/mozilla/pdf.js`) | Retain Apache-2.0 copyright notice & NOTICE file in third-party attribution. | Strictly lazy-loaded + local Vite `?url` worker (`pdf.worker.min.mjs`). | **Keep & Reuse** (Groups 1.2, 1.3) |
| **`pdf-lib`** (`^1.17.1`) | Already installed | **MIT** (`github.com/Hopding/pdf-lib`) | Preserve MIT license notice. Upstream inactive—wrap behind UVORA engine facade. | Strictly lazy-loaded. | **Keep & Reuse** (Groups 1.2, 1.3) |
| **`jszip`** (`^3.10.2`) | Already installed | **Dual MIT / GPLv3** (`github.com/Stuk/jszip`) | Explicitly elect **MIT**; preserve MIT copyright notice. | Strictly lazy-loaded (~133 KB). | **Keep & Reuse** (Groups 1.1, 1.2, 1.3, 1.4) |
| **`@pdf-lib/fontkit`** | **Proposed New (Group 1.3)** | **MIT** (`github.com/Hopding/fontkit`) | Uses scoped MIT companion packages (`@pdf-lib/brotli`, `@pdf-lib/restructure`, `@pdf-lib/unicode-properties`); browser-ready without Node `fs`. | Strictly lazy-loaded ONLY when Unicode text annotation/watermark/text→PDF runs (~250 KB). | **Approve for Group 1.3** (fixes current ASCII-only text-stripping bug in `pdfEngine.ts`) |
| **Bundled Unicode Font** (`Noto Sans Regular` or `Inter Regular` `.ttf`) | **Proposed Static Asset (Group 1.3)** | **SIL Open Font License 1.1** (`openfontlicense.org`) | Ship unmodified `.ttf` + `OFL.txt` copyright/license file in static assets (`public/fonts/`). OFL 1.1 explicitly exempts generated PDF documents from license propagation. | Lazy `fetch('/fonts/...')` ONLY when needed; subsetted into PDF via `embedFont(..., { subset: true })`. | **Approve for Group 1.3** |
| **`mammoth`** (`mammoth.js`) | **Optional Candidate (Group 1.4)** | **BSD-2-Clause** (`github.com/mwilliamson/mammoth.js`) | Transitive deps include MIT, BSD-2-Clause, ISC, MIT/GPLv3 dual, Zlib, and PSF-2.0. Adds ~200+ KB lazy bundle. | Strictly lazy-loaded for `.docx` only. **Alternative:** Extend existing zero-dep `jszip` XML parser to handle DOCX lists, tables, and inline styles with zero new deps! | **Decision Needed (D-S2-2):** Choose `mammoth` (richer out-of-the-box DOCX semantics) vs. upgraded zero-dep `jszip` DOCX parser (smaller/cleaner dep tree). |
| **Pure `magicBytes.ts`** | **Proposed Internal Module (Group 1.0)** | UVORA first-party code (Zero external deps) | Zero third-party license burden. | Tiny (~3 KB) shared utility. | **Approve** (preferred over adding `file-type` in Batch 1) |
| **Explicitly Rejected** | Rejected | `mupdf` WASM (**AGPL-3.0**), npm `xlsx@0.18.5` (**CVE-2023-30533 / CVE-2024-22363**), unrar (**proprietary**) | Violate D4 permissive-license or security policy. | Never install. | **Keep Rejected** |

---

## 10. Proposed Modular Architecture (Replacing the Monolith)

Currently, `src/features/tools/UniversalFileWorkspaceTool.tsx` (1,761 lines) + `src/components/files/VisualPdfStudio.tsx` (1,262 lines) merge intake, validation, PDF viewing/organizing/marking, image editing, CSV/XLSX tables, DOCX/PPTX/RTF extraction, SVG, and code editing into one tightly coupled file.

### Target Layered Architecture (Clean Separation, Zero Duplication)

```text
src/
├── lib/files/
│   ├── core/                              # GROUP 1.0: Shared Platform File Services (Build Once)
│   │   ├── capabilityRegistry.ts          # Typed manifest of File & Document products, formats, limits
│   │   ├── magicBytes.ts                  # Layer 1-3 binary signature, ZIP container, & executable guard
│   │   ├── fileIntakeService.ts           # Multi-channel intake, policy check, session release
│   │   ├── taskLifecycle.ts               # State machine, AbortController, real progress, typed errors
│   │   ├── exportService.ts               # Non-destructive copy, byte delta, single/ZIP download, revoke
│   │   └── deviceLimits.ts                # Mobile vs. Desktop RAM/size/page-count policy helpers
│   ├── engines/                           # Pure, UI-free, Node-testable Format Engines
│   │   ├── fileHashEngine.ts              # GROUP 1.1: Web Crypto file SHA-1/256/384/512 + compare
│   │   ├── zipEngine.ts                   # GROUP 1.1: Safe ZIP inspect, zip-slip/bomb guard, extract/create
│   │   ├── pdfCanvasRenderer.ts           # GROUP 1.2: Upgraded existing renderer (text extract, outline, lazy thumbs)
│   │   ├── pdfEngine.ts                   # GROUP 1.2: Upgraded existing organizer (multi-source merge, split ZIP, blank page)
│   │   ├── pdfMarkupEngine.ts             # GROUP 1.3: Unicode fontkit, rotation-safe page nums, annotations, visual signature
│   │   ├── pdfConvertEngine.ts            # GROUP 1.3: PDF→PNG/JPG ZIP, Images→PDF, Text/MD→PDF
│   │   ├── documentEngine.ts              # GROUP 1.4: DOCX, ODT, RTF Unicode, safe HTML/MD preview/export
│   │   ├── spreadsheetEngine.ts           # GROUP 1.4: Multi-sheet XLSX & ODS parser + formula notice
│   │   └── csvEngine.ts                   # GROUP 1.4: Upgraded existing RFC-4180 + auto-delimiter + sort/dedupe
│   └── downloadHelper.ts                  # Compatibility barrel re-exporting from core/exportService.ts
│
├── components/files/shared/               # Reusable Thin UI Building Blocks (Accessible, 44px touch)
│   ├── FileDropzoneIntake.tsx             # Dropzone + picker + sample launcher + policy disclosure
│   ├── TaskProgressBanner.tsx             # Real progress bar + Cancel button + aria-live status
│   ├── FileErrorAlert.tsx                 # StructuredFileError display + Retry / Clear actions
│   ├── ExportActionBar.tsx                # Editable sanitized filename + byte delta + Download/ZIP
│   └── PaginatedTableGrid.tsx             # 50/100-row virtualized/paginated editable table viewport
│
└── features/files/                        # Focused, Lazy-Loaded Product Views (1 per P0 Product)
    ├── FileStudioHubView.tsx              # Smart Hub & Dispatcher at existing /files & /spaces/tools/universal-file-workspace
    ├── FileInspectorHashView.tsx          # file-inspector-hash
    ├── ZipArchiveStudioView.tsx           # file-archive-inspector
    ├── PdfViewerView.tsx                  # file-pdf-viewer
    ├── PdfOrganizerView.tsx               # file-pdf-organizer
    ├── PdfMarkupView.tsx                  # file-pdf-markup
    ├── PdfConvertView.tsx                 # file-pdf-convert
    ├── DocumentStudioView.tsx             # file-doc-reader-convert
    ├── TableStudioView.tsx                # file-table-studio
    └── legacy/                            # Preserved existing sub-views until their own Batch arrives
        ├── LegacyImageStudioBridge.tsx    # Preserves existing Image Studio intact until Batch 2
        └── LegacyCodeTextBridge.tsx       # Preserves existing SVG/JSON/Code file editor seamlessly
```

**Why This Architecture Works:**
- **Zero Duplication:** Every product reuses `FileDropzoneIntake`, `TaskProgressBanner`, `FileErrorAlert`, `ExportActionBar`, `magicBytes.ts`, and `taskLifecycle.ts`.
- **Small, Auditable Modules:** Each engine and view stays ~200–450 lines instead of 1,700+ lines.
- **Seamless Handoff:** A lightweight in-memory `FileSessionContext` lets a user open a PDF in `PdfViewerView` and click **"Organize Pages"** or **"Annotate"** to jump straight to `PdfOrganizerView` / `PdfMarkupView` with the exact same `ArrayBuffer`—zero re-uploading!
- **Strict Lazy Loading:** Each view + engine chunk downloads only when opened.

---

## 11. Migration & Backward-Compatibility Strategy

Nothing currently working in UVORA will be silently removed or broken:

1. **Preserve All Existing URLs & Redirects:**
   - `/files` → continues redirecting to `/spaces/tools/universal-file-workspace` (which mounts `FileStudioHubView` as a smart multi-format launcher + dispatcher).
   - Existing `?mode=pdf`, `?mode=image`, and `?snapshot=<libraryFileId>` query parameters continue working identically:
     - `?mode=pdf` opens the PDF studio entry view directly.
     - `?mode=image` opens `LegacyImageStudioBridge` directly (preserving 100% of current Image Studio resize/crop/rotate/flip/format/Before-After functionality untouched until Batch 2!).
     - `?snapshot=<id>` reopens saved Library text/CSV/Markdown/JSON snapshots directly in `DocumentStudioView`, `TableStudioView`, or `LegacyCodeTextBridge`.
2. **Preserve All 48 Existing Catalog IDs & User Bookmarks/Collections:**
   - Keep `tool-file-workspace` (`universal-file-workspace`) permanently valid so existing user bookmarks, Library collections, reading history, and `relatedIds` links never 404.
   - Register the 8 individual P0 products under their stable Stage 1 IDs (`file-pdf-viewer`, `file-pdf-organizer`, `file-pdf-markup`, `file-pdf-convert`, `file-doc-reader-convert`, `file-table-studio`, `file-archive-inspector`, `file-inspector-hash`) in the new `capabilityRegistry.ts` and `toolRegistry.ts` when each Acceptance Group ships.
3. **Preserve Existing Engines & Verification Assertions:**
   - Keep existing exported function names in `src/lib/files/downloadHelper.ts`, `csvEngine.ts`, `pdfEngine.ts`, and `officeEngine.ts` (as re-exports or backward-compatible overloads) so all **716 existing automated assertions** in `scripts/verify-uvora.ts` continue passing throughout every Acceptance Group!
4. **Preserve PPTX Extraction & SVG/Code File Editing:**
   - PPTX text extraction (already working in `officeEngine.ts`) stays accessible through `DocumentStudioView` (and upgrades to full `file-slides-extractor` in P1).
   - SVG safe preview + XML editor and JSON/XML/HTML/CSS/JS/TS file editing remain intact inside `LegacyCodeTextBridge`.
5. **Defer Shell / Navigation Redesign:**
   - Do **not** redesign Home, Discover, Spaces, Library UI, Settings UI, or the 5-icon mobile Liquid Glass dock during Batch 1.

---

## 12. Final Implementation Sequence, Acceptance Groups & Dependencies

Per **D2**, Batch 1 is divided into **5 controlled, sequentially gated Acceptance Groups**. Each group must pass Stage 4 (Build/Lint), Stage 5 (Automated + Real-Browser/Android Verification), and Stage 6 (Acceptance Report & Freeze) before the next group begins.

```text
[Group 1.0: Shared Core Services]
        │
        ├──► [Group 1.1: Inspector/Hash + ZIP Archive Studio]
        │           │
        ├──► [Group 1.2: PDF Viewer/Text + PDF Organizer]
        │           │
        │           └──► [Group 1.3: PDF Markup (Unicode/Sig) + PDF↔Images/Text Convert]
        │
        └──► [Group 1.4: Document Studio + Table Studio + Hub Migration + Dep Hygiene (D5)]
```

| Acceptance Group | Included Scope | Prerequisites | New Dependencies | Key Freeze / Exit Gate |
| :--- | :--- | :--- | :--- | :--- |
| **Group 1.0 — Shared File Services Foundation** | `magicBytes.ts`, `fileIntakeService.ts`, `taskLifecycle.ts`, `exportService.ts`, `deviceLimits.ts`, `capabilityRegistry.ts`, and 4 shared UI primitives (`FileDropzoneIntake`, `TaskProgressBanner`, `FileErrorAlert`, `ExportActionBar`). | Owner sign-off on Stage 2 decisions (§13). | **None** | Unit tests for all magic bytes, spoofed-file rejection, executable blocking, AbortSignal cancellation, progress, and sanitized export pass; 716 legacy tests unchanged. |
| **Group 1.1 — File Safety & Archive Pack** | **`file-inspector-hash`** + **`file-archive-inspector`** | Group 1.0 frozen | **None** (reuses installed `jszip` MIT + Web Crypto) | All `TC-IH-*` and `TC-ZIP-*` pass (including NIST empty SHA-256, zip-slip, zip-bomb, create→reopen roundtrip); mobile download & DevTools 0-upload check pass. |
| **Group 1.2 — Core PDF Read & Organize Pack** | **`file-pdf-viewer`** + **`file-pdf-organizer`** + in-memory `FileSessionContext` handoff | Group 1.0 & 1.1 frozen (`jszip` needed for PDF Split ZIP) | **None** (reuses installed `pdfjs-dist` + `pdf-lib` + `jszip`) | All `TC-PV-*` and `TC-PO-*` pass; lazy thumbnail `IntersectionObserver` verified on mobile; multi-PDF interleave merge & split-ZIP verified. |
| **Group 1.3 — PDF Markup & Convert Pack** | **`file-pdf-markup`** + **`file-pdf-convert`** | Group 1.2 frozen | **`@pdf-lib/fontkit`** (MIT) + bundled **SIL OFL 1.1** `.ttf` + `OFL.txt` | All `TC-PM-*` and `TC-PC-*` pass; Unicode text export & rotation-safe page numbers verified; Android touch pan vs. draw & PDF→PNG ZIP verified without OOM. |
| **Group 1.4 — Documents, Tables, Monolith Retirement & Hygiene** | **`file-doc-reader-convert`** + **`file-table-studio`** + `FileStudioHubView` + `LegacyImageStudioBridge` + `LegacyCodeTextBridge` + **D5** unused dependency removal (`@google/genai`, `express`, `dotenv`, `@types/express`) & lockfile standardization. | Groups 1.1–1.3 frozen | Optional `mammoth` (BSD-2-Clause) if approved in D-S2-2; otherwise **None** | All `TC-DR-*` and `TC-TS-*` pass; `/files`, `?mode=pdf/image`, `?snapshot=<id>`, Image Studio, and all 716+ automated assertions pass with 0 regressions; clean `vite build` & `tsc --noEmit`. |

### Recommended Post-Batch-1 Sequence (Informational Only — Not Locked per D6)
Based on shared service reuse and technical risk:
1. **Batch 1B (File & Document P1):** PDF Forms & Metadata (`file-pdf-forms-meta`), Honest Two-Mode PDF Optimizer (`file-pdf-compress`), Slides Extractor (`file-slides-extractor`), clean `.docx`/`.xlsx` write.
2. **Batch 2 (Image Studio):** Extract `LegacyImageStudioBridge` into dedicated Convert/Compress, Visual Crop/Adjust, and EXIF Inspector/Stripper products—reusing Group 1.0 intake/canvas/export services directly.
3. **Batch 3 (Developer, Text, Security & Design Consolidation):** Align existing 14 strong tools onto the shared `capabilityRegistry` and export/error primitives without breaking working tools.
4. **Batch 4 (Knowledge & Learning Schema + Personal Workspace Upgrade):** Add publication/review dates, primary citations, `relatedProductIds`, and optional workspace search indexing.
5. **Batch 5 (Audio & Lightweight Video):** Waveform trim, SRT/VTT subtitles, frame/thumbnail grabber (strict mobile memory caps).
6. **Final Phase (Website Experience & Navigation Redesign):** Redesign Home, Discover, Spaces, Library UI, Settings UI, and the mobile Liquid Glass dock around the complete, verified ecosystem.

---

## 13. Decisions Still Requiring Owner Approval

Before transitioning from Stage 2 Planning to **Group 1.0 Implementation**, please confirm:

1. **D-S2-1 (Acceptance Group Split):** Approve the 5-group Batch 1 sequence (**Group 1.0 → 1.1 → 1.2 → 1.3 → 1.4**) with a freeze & verification report after every group?
2. **D-S2-2 (DOCX Extraction Dependency Choice for Group 1.4):** Prefer adding lazy-loaded **`mammoth`** (`BSD-2-Clause`, stronger automatic list/table/inline-style extraction) OR keeping **zero new dependencies** by extending UVORA's own `jszip` XML extractor?
3. **D-S2-3 (Unicode Font Choice for Group 1.3 PDF Markup):** Approve adding lazy-loaded **`@pdf-lib/fontkit`** (MIT) + one bundled **SIL OFL 1.1** font (`Noto Sans Regular` or `Inter Regular`, shipped unmodified with `OFL.txt`) to fix the current ASCII-only character stripping in PDF text notes and watermarks?
4. **D-S2-4 (Routing Strategy for the 8 P0 Products):** Should the 8 products receive their own dedicated routes under `/spaces/tools/<slug>` (e.g., `/spaces/tools/pdf-organizer`, `/spaces/tools/zip-archive-studio`) while keeping `/files` and `/spaces/tools/universal-file-workspace` as the smart multi-format Hub? *(Recommended: Yes — improves direct search, bookmarking, and clean focused workflows while preserving 100% backward compatibility.)*
5. **D-S2-5 (Lockfile Choice for D5 Cleanup in Group 1.4):** Standardize on **`package-lock.json`** (npm, matching standard `npm run build` / Cloudflare Pages default) and remove `bun.lock`, or keep `bun.lock`? *(Recommended: Standardize on `package-lock.json`.)*
6. **D-S2-6 (Authorization to Begin Group 1.0):** Explicitly authorize starting **Group 1.0 (Shared File Services Foundation)** implementation, or request any spec revisions first.

---
*End of Stage 2 Specifications — Planning-only mode maintained. Waiting for explicit owner approval before any code or dependency changes.*
