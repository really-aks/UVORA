# UVORA GROUP 1.2 — PDF VIEWER & PDF ORGANIZER
## Master Implementation Directive for Google AI Studio

**Project:** UVORA  
**Stage:** File & Document Studio — Group 1.2  
**Execution mode:** Sequential, implementation-authorized, tightly scoped  
**Priority:** Correctness, reliability, mobile usability, and preservation of existing functionality  
**Important:** This directive authorizes Group 1.2 only. It does not authorize Groups 1.3 or 1.4, a global website redesign, Git operations, or deployment.

---

# 0. EXECUTION CONTRACT

You are working inside the existing UVORA repository and AI Studio workspace. The current workspace is the source of truth. Inspect it before changing anything.

Execute the numbered tasks in order. Complete each task's checks before proceeding to the next. Do not stop after merely producing a plan: this file authorizes implementation of Group 1.2, subject to the boundaries and stop conditions below.

## Absolute boundaries

1. Implement only **PDF Viewer & Text Extractor** and **PDF Organizer** as defined in this directive.
2. Do not begin Group 1.3 (PDF Markup & PDF Conversion) or Group 1.4 (Documents, Tables, Hub Migration and dependency cleanup).
3. Do not redesign the homepage, global navigation, dock, sidebar, theme, or overall visual identity.
4. Do not remove, replace, or regress existing tools, routes, aliases, content, or user data.
5. Do not add dependencies unless a genuine technical need is demonstrated, the license is checked, and the dependency is approved under the existing permissive-license policy. Prefer existing dependencies and browser APIs.
6. Do not change package lockfiles or package manager configuration.
7. Do not change the deployment architecture, Cloudflare configuration, GitHub settings, environment secrets, or hosting configuration.
8. Do not commit, push, sync, publish, or deploy. Do not perform any Git operation.
9. Do not claim a test ran unless it actually ran. Distinguish automated tests, static inspection, browser preview, and physical-device testing.
10. Do not claim legal compliance, PDF/A compliance, digital-signature validity, secure redaction, or perfect fidelity unless the feature is genuinely implemented and independently verified.
11. Preserve all existing Group 1.0 and Group 1.1 functionality and their verification assertions.
12. Do not silently change existing public route names or data identifiers.

## Required workflow

- First inspect the current repository and the Stage 2 specification.
- Create a recoverable pre-Group-1.2 checkpoint and a SHA-256 manifest before source changes. Confirm the checkpoint exists and is readable.
- Implement in small, logically ordered sub-stages.
- Run focused tests after each engine or feature.
- Run the full verification suite, TypeScript check, and production build at the end.
- If a critical/high issue cannot be safely resolved within this scope, stop the affected work, preserve the checkpoint, and report it rather than improvising.
- At completion, stop and wait for explicit approval before any later group.

---

# 1. AUTHORITATIVE PROJECT CONTEXT TO VERIFY

The previous reported state is:

- Group 1.0 shared file infrastructure exists under `src/lib/files/core/` and `src/components/files/shared/`.
- Group 1.1 added:
  - `src/lib/files/engines/fileHashEngine.ts`
  - `src/lib/files/engines/zipEngine.ts`
  - `src/features/files/FileInspectorHashView.tsx`
  - `src/features/files/ZipArchiveStudioView.tsx`
  - Dedicated pages for File Inspector and ZIP Archive Studio.
- Group 1.1 added routes:
  - `/spaces/tools/file-inspector-hash`
  - `/spaces/tools/zip-archive-studio`
- Group 1.1 acceptance audit reported 761 passing assertions, TypeScript success, and a successful production build.
- Existing file routes include `/files` and `/spaces/tools/universal-file-workspace`.
- Existing PDF implementation may exist inside `VisualPdfStudio.tsx` and related engines. Do not assume it is safe to replace or that the report is current.
- The previous architecture plan identifies Group 1.2 as PDF Viewer + PDF Organizer.
- Existing dependency `pdfjs-dist` and `pdf-lib` were reported, but verify actual installed versions, imports, license notices, worker setup, and current usage.

These are reported facts, not permission to skip inspection. Verify all relevant paths and actual code before implementation.

---

# 2. PRODUCT SCOPE AND ACCEPTANCE DEFINITION

Implement two distinct user-facing products with shared PDF infrastructure.

## Product A — PDF Reader & Text Extractor

Purpose: open a PDF locally in the browser, inspect its pages, navigate, search available text, select/copy text where supported, and export extracted text.

### Required V1 capabilities

- Select a PDF using the shared file intake component.
- Validate file size, file type and PDF signature before processing.
- Open and render pages using the existing PDF rendering dependency, if its current integration is sound.
- Display page count and current page.
- Navigate to previous/next page.
- Enter a page number and navigate directly.
- Zoom in, zoom out, fit-to-width, and fit-to-page.
- Provide a readable loading state and honest progress where measurable.
- Extract text from pages that contain a text layer.
- Search extracted document text, show match count, and navigate between matches.
- Provide a clear message when a scanned/image-only PDF has no extractable text. Do not pretend OCR exists.
- Copy selected or extracted text where supported.
- Export extracted text as UTF-8 `.txt`.
- Preserve Unicode text as far as the PDF text layer and extraction library permit.
- Handle malformed, encrypted, empty, oversized, and unsupported PDFs with understandable errors.
- Allow the user to close the current document and open another.
- Clean up PDF.js loading tasks, workers, canvases, object URLs, event listeners, and temporary buffers when the document changes or the component unmounts.

### Explicitly out of scope

- OCR.
- PDF editing or annotations.
- Form filling.
- Digital signatures.
- Redaction.
- PDF-to-image conversion.
- Office-to-PDF conversion.
- Cloud upload or server processing.
- Cross-device synchronization.

## Product B — PDF Organizer

Purpose: reorganize existing PDF pages and export a new PDF without modifying the source file.

### Required V1 capabilities

- Select one source PDF through shared file intake.
- Validate signature, size, and supported PDF structure.
- Show a page overview with page numbers and usable thumbnails or lightweight page previews.
- Select one or multiple pages.
- Select all and clear selection.
- Reorder pages using accessible controls. Drag-and-drop may be added only if keyboard/touch alternatives exist.
- Move a selected page earlier or later.
- Rotate selected pages by 90-degree increments, with correct handling of existing page rotation.
- Delete selected pages from the output copy.
- Extract selected pages into a separate PDF.
- Split by a user-specified page range or ranges.
- Merge multiple user-selected PDFs into one output PDF.
- Allow multiple input files for merge, preserving the chosen input order.
- Show an accurate output summary: source files, selected pages, resulting page count, and output size when available.
- Export a new PDF without altering the original input file.
- Handle invalid page ranges, empty selections, one-page edge cases, malformed/encrypted PDFs, and export failures.
- Support cancellation where the underlying operation can be interrupted. Do not display fake cancellation or fake progress.
- Clean up object URLs, temporary documents, canvases, and buffers.

### Explicitly out of scope

- PDF annotations, stamps, watermarks, page numbers, or drawing tools.
- PDF-to-image conversion.
- OCR.
- PDF compression/optimization.
- Password removal or bypass.
- Password cracking.
- Digital signatures.
- Redaction.
- PDF comparison.
- Office conversion.
- Cloud processing.

---

# 3. SEQUENTIAL TASK PLAN

Complete all 20 tasks in order. Each task must have a short internal completion note and relevant test evidence. Do not produce a separate user-facing report after every task; consolidate the final report.

## TASK 1 — Inspect specifications and current implementation

1. Read the full Group 1.2 section in `docs/UVORA_Stage2_File_Document_Studio_Specifications.md`.
2. Inspect the current routes, capability registry, shared file core, shared UI components, PDF dependencies, current PDF pages, current PDF engines, and verification script.
3. Identify existing PDF code that can safely be reused.
4. Identify duplicated or conflicting PDF implementations.
5. Record existing PDF routes and query parameters that must remain compatible.
6. Do not modify files during this inspection.

**Gate:** If the Stage 2 specification is missing or materially conflicts with this directive, stop and report the exact conflict before implementation.

## TASK 2 — Create a recoverable checkpoint

1. Create a full pre-Group-1.2 source checkpoint using the workspace's supported checkpoint mechanism.
2. Include all relevant source/configuration files needed to restore the current working state.
3. Create a SHA-256 manifest.
4. Verify the archive exists, is readable, and its manifest can be checked.
5. Do not include secrets or credentials in any report.
6. Preserve the checkpoint through the end of Group 1.2.

**Acceptance:** A real checkpoint and manifest exist, and their paths are included in the final report.

## TASK 3 — Define PDF shared-engine boundaries

Before implementation, decide which responsibilities belong in shared services:

- PDF file validation and intake.
- PDF.js document loading and worker lifecycle.
- PDF page rendering and thumbnail generation.
- Text extraction and search indexing.
- PDF-lib document manipulation.
- Page rotation normalization.
- Output creation and export.
- Task cancellation and cleanup.
- Typed errors and capability reporting.

Reuse Group 1.0 services (`ingestBrowserFiles`, task lifecycle, device limits, export service, capability registry) where appropriate. Do not create parallel versions of existing shared services.

## TASK 4 — Implement safe PDF validation and loading

Implement or improve a focused PDF loading engine.

Requirements:
- Verify the file's actual PDF signature rather than trusting its filename or MIME type.
- Reject empty, unsupported, and oversized files before expensive processing.
- Use configured device-tier limits from Group 1.0. Do not invent a larger limit to make tests pass.
- Handle invalid headers, truncated files, malformed cross-reference data, encrypted PDFs, and PDF.js exceptions.
- Do not execute embedded scripts, launch external content, or automatically follow embedded links.
- Keep all processing local to the browser.
- Use typed errors that map to understandable UI messages.
- Ensure cancellation and unmount cleanup.
- Do not log document text or contents.

## TASK 5 — Implement PDF.js worker lifecycle correctly

Inspect the existing `pdfjs-dist` integration.

Requirements:
- Use a compatible worker matching the installed PDF.js version.
- Avoid fetching a worker from an untrusted or arbitrary remote URL.
- Follow the existing Vite asset strategy if valid.
- Do not duplicate large PDF.js bundles in the main entry chunk.
- Correctly destroy loading tasks and documents.
- Avoid stale asynchronous results replacing a newer document.
- Prevent worker or canvas leaks when users rapidly open and close files.
- Verify production build output, not only development mode.

Do not upgrade PDF.js or add a worker package without a demonstrated need and license review.

## TASK 6 — Implement PDF page rendering service

Create reusable page rendering logic for both products.

Requirements:
- Render one page or a controlled number of visible pages at a time.
- Avoid rendering every page at full resolution simultaneously.
- Use device-aware scale and pixel limits to prevent excessive canvas allocation.
- Reuse or release canvases appropriately.
- Support zoom and viewport changes without accumulating canvases.
- Handle page rotation.
- Handle rendering cancellation and stale render tasks.
- Provide clear errors for pages that cannot render.
- Ensure rendering does not block navigation unnecessarily.

## TASK 7 — Build PDF Reader workspace

Create a dedicated reader workspace with:
- File intake.
- Document title and metadata that are actually available.
- Page navigation.
- Page number input.
- Zoom controls.
- Fit controls.
- Loading, empty, error, and unsupported-document states.
- Responsive layout for narrow mobile screens.
- Keyboard accessibility.
- Touch targets of at least 44 CSS pixels for primary interactive controls.

Do not redesign the entire UVORA application. Keep styling consistent with existing shared components and design tokens.

## TASK 8 — Implement text extraction

Requirements:
- Extract text page by page using PDF.js text content.
- Preserve sensible reading order as far as the library provides.
- Preserve Unicode characters.
- Avoid silently replacing unsupported characters with empty strings.
- Handle pages with no text layer.
- Distinguish an empty page from an image-only/scanned page where possible; otherwise use cautious wording.
- Allow extraction of the current page and the whole document.
- Do not claim OCR.
- Avoid retaining multiple unnecessary copies of large extracted text.

## TASK 9 — Implement document text search

Requirements:
- Search extracted text locally.
- Case-insensitive search by default.
- Show total matches when the count is known.
- Navigate next/previous match.
- Identify the matching page.
- Navigate to that page.
- Highlight matches in extracted text or page text layer only if the mapping is accurate.
- If reliable visual highlighting is not possible, provide a clear results list instead of inaccurate overlays.
- Handle empty queries and no-match states.
- Do not send search terms or document text to a server.

## TASK 10 — Implement text export and reader cleanup

Requirements:
- Export extracted text as UTF-8 plain text.
- Include page separators or page labels in a predictable format.
- Use the shared export service and filename sanitizer.
- Ensure the downloaded file has the correct MIME type.
- Clean up object URLs according to the shared service lifecycle.
- Verify cancellation, file replacement, route change, and component unmount.
- Do not export hidden metadata or internal diagnostics.

## TASK 11 — Implement PDF Organizer page model

Create a robust page model for organizer operations.

Requirements:
- Track original page indices separately from current display positions.
- Keep selection stable when pages are reordered.
- Support select one, select multiple, select all, and clear selection.
- Prevent invalid or duplicate page references.
- Maintain a clear distinction between source document order and output order.
- Ensure deleting a page from the working model never changes the original source file.
- Handle empty output prevention and one-page documents.
- Add deterministic unit tests for reorder, rotate, delete, extract, and range parsing.

## TASK 12 — Implement page thumbnails and organizer UI

Requirements:
- Show page number and page preview.
- Use low-resolution thumbnails and controlled rendering concurrency.
- Lazy-render or virtualize large page lists where appropriate.
- Support accessible page selection.
- Provide keyboard/touch alternatives to drag-and-drop.
- Provide move earlier/later controls.
- Clearly show selected pages.
- Do not make page actions depend exclusively on hover.
- Ensure the mobile layout remains usable without horizontal overflow.
- Keep memory bounded and release thumbnails when no longer needed.

## TASK 13 — Implement page rotation correctly

Requirements:
- Support 90-degree clockwise increments for selected pages.
- Correctly account for existing PDF page rotation.
- Verify portrait, landscape, and already-rotated pages.
- Ensure thumbnails and final exported pages agree.
- Avoid cumulative rotation errors when the user rotates a page multiple times.
- Do not modify the source PDF.
- Add tests for rotation values and exported document geometry.

## TASK 14 — Implement page deletion, extraction, and splitting

Requirements:
- Delete selected pages from the output copy.
- Extract selected pages into a new PDF.
- Split using validated page ranges.
- Define whether page ranges are 1-based in the UI and convert safely to internal indices.
- Reject invalid, reversed, empty, or out-of-range selections with helpful messages.
- Preserve selected page order.
- Handle extraction of the first page, last page, all pages, and a single page.
- Prevent accidental creation of an empty PDF unless the library explicitly supports it and the UI explains it.
- Verify exported page count and order by reopening generated files in tests.

## TASK 15 — Implement PDF merge

Requirements:
- Accept multiple PDFs through the shared intake workflow.
- Preserve the order selected by the user.
- Show each input filename and page count.
- Allow removing an input before merge.
- Validate every input independently.
- Handle one-file merge sensibly without misleading the user.
- Handle malformed or encrypted inputs without corrupting other files.
- Enforce total input and output memory limits.
- Preserve source files unchanged.
- Reopen generated output in tests and verify page count and order.

## TASK 16 — Implement output and export summaries

Every organizer operation must:
- Produce a new downloadable PDF.
- Use a sanitized filename.
- Report the actual resulting page count.
- Report output size when available.
- Explain which operation was performed.
- Use the shared export service.
- Revoke temporary URLs correctly.
- Avoid claiming success before export creation succeeds.
- Handle browser download failures honestly.

## TASK 17 — Add routes, capability records, and product identity

Register two dedicated products:
- PDF Reader & Text Extractor.
- PDF Organizer.

Requirements:
- Use stable product IDs consistent with the capability registry.
- Follow the Stage 2 dedicated-route convention under `/spaces/tools/<slug>`.
- Use lazy-loaded page components.
- Preserve `/files`, `/spaces/tools/universal-file-workspace`, all existing Group 1.1 routes, and every existing tool route.
- Do not rename existing identifiers.
- Mark only the two completed Group 1.2 products as active.
- Keep Group 1.3 and Group 1.4 products planned.
- Ensure sibling links and page labels derive from the capability registry rather than duplicated strings.
- Do not add products to the main content catalogue or global search yet; that belongs to Group 1.4 Hub Migration.

## TASK 18 — Accessibility, privacy, and mobile review

Inspect both products for:
- 44px minimum primary touch targets.
- Keyboard navigation and visible focus.
- Correct button labels and ARIA relationships.
- Screen-reader announcements for loading, errors, page changes, and completion.
- No hover-only actions.
- No hidden or misleading progress.
- No unnecessary file content in logs.
- No network upload of PDFs or extracted text.
- No unsafe HTML rendering.
- No embedded PDF JavaScript execution.
- No untrusted external navigation.
- Reduced-motion compatibility.
- Usability at narrow mobile widths.

If a physical Android device or real browser is unavailable, state that clearly. Static inspection is not device testing.

## TASK 19 — Verification and regression testing

Preserve all existing Group 1.0 and Group 1.1 tests and assertions.

Add meaningful tests for at least:

### PDF Reader
- Valid PDF loading.
- Empty and malformed files.
- Wrong extension and MIME with valid/invalid signature.
- Truncated PDF.
- Encrypted/password-protected PDF handling.
- Multi-page navigation.
- Page-number boundaries.
- Zoom and rotation rendering.
- Text extraction with Unicode.
- Image-only/no-text pages.
- Search matches, no matches, and navigation.
- UTF-8 text export.
- Cancellation and document replacement.
- Cleanup after unmount.
- Device-tier size rejection.

### PDF Organizer
- Reorder and stable selection.
- Select all and clear selection.
- Delete selected pages.
- Extract selected pages.
- Valid and invalid page ranges.
- Split output page counts.
- Merge order across multiple PDFs.
- Duplicate input names.
- Existing page rotations.
- Repeated rotation.
- Single-page and one-file edge cases.
- Malformed and encrypted input handling.
- Output reopening and page order.
- Export filename sanitization.
- Cancellation and cleanup.
- Memory/device limits.

### Final checks
- Run the complete `scripts/verify-uvora.ts` suite.
- Run `tsc --noEmit`.
- Run the production Vite build.
- Run available lint/test scripts if they already exist.
- Inspect the production bundle for accidental eager loading of PDF-only code.
- Check for leaked object URLs, workers, canvases, and event listeners through code inspection and available automated tests.
- Report every test that could not be run.

Do not reduce, delete, weaken, or rewrite old assertions merely to obtain a passing count. If an old test must change because a documented interface legitimately changed, explain the reason and preserve equivalent or stronger coverage.

## TASK 20 — Final audit, checkpoint, and stop

Create a final Group 1.2 completion report containing:

1. Exact files created, modified, and deleted.
2. Product capabilities completed.
3. Product capabilities deferred or unavailable.
4. New routes and capability IDs.
5. Checkpoint archive and SHA-256 manifest paths.
6. Test assertion count before and after.
7. Actual verification command results.
8. TypeScript result.
9. Production build result.
10. Dependency and lockfile changes, explicitly confirming none unless separately approved.
11. Mobile and browser testing actually performed.
12. Known limitations and memory constraints.
13. Confirmation that Group 1.3 and Group 1.4 remain untouched.
14. Confirmation that no Git, sync, push, commit, or deployment operation occurred.

Then STOP. Do not begin Group 1.3 or Group 1.4. Wait for explicit user approval.

---

# 4. TECHNICAL QUALITY RULES

## Architecture
- Prefer small, focused modules over large monolithic components.
- Separate PDF engine logic from React presentation.
- Keep UI state separate from PDF document internals.
- Reuse shared file infrastructure rather than duplicating it.
- Avoid circular imports.
- Use typed results and errors.
- Keep page operations deterministic and independently testable.

## Performance
- Do not render all PDF pages at full resolution at once.
- Do not retain unnecessary copies of PDF buffers.
- Enforce device-tier limits before expensive reads.
- Bound thumbnail concurrency.
- Clean up workers, canvases, object URLs, and temporary references.
- Do not claim streaming if data is buffered.

## Security and privacy
- All V1 processing remains local in the browser.
- Treat uploaded files as untrusted input.
- Do not execute scripts or embedded actions.
- Do not use `dangerouslySetInnerHTML`, `eval`, `new Function`, or unsafe HTML previews.
- Do not upload document content.
- Do not log private document text.
- Do not promise that PDF content is safe merely because it opens successfully.

## UX
- Use clear product-specific workspaces.
- Keep the interface focused on the task, not decorative cards.
- Avoid unnecessary onboarding screens.
- Provide empty, loading, success, warning, and error states.
- Use plain language for errors.
- Make primary actions obvious on mobile.
- Preserve existing UVORA design tokens and shared UI primitives.
- Do not redesign the overall website in this group.

## Licensing
- Inspect the actual installed package licenses before relying on a library.
- Prefer existing approved permissive dependencies.
- Do not introduce AGPL, GPL, SSPL, source-available, or unclear-license dependencies.
- Preserve required third-party notices.
- Do not upgrade dependencies as incidental cleanup.

---

# 5. STOP CONDITIONS

Stop implementation and report instead of improvising if:

- The Stage 2 specification cannot be found or is materially inconsistent.
- The checkpoint cannot be created or verified.
- Existing PDF implementation cannot be safely extended without breaking existing routes or data.
- A critical/high security or data-integrity issue cannot be resolved within Group 1.2.
- A new dependency or license change is genuinely required.
- A requested capability cannot be implemented reliably with the current browser libraries.
- The production build or essential regression tests fail and cannot be safely corrected.
- The implementation would require changes to Group 1.3, Group 1.4, global navigation, deployment, or unrelated tools.

If a stop condition occurs, preserve all work and the checkpoint, report the exact blocker, and wait. Do not expand scope to work around it.

---

# 6. DEFINITION OF DONE

Group 1.2 is complete only when:

- Both products have dedicated, working routes and lazy-loaded pages.
- The reader can load, navigate, render, search, extract, and export text from supported PDFs.
- The organizer can reorder, rotate, delete, extract, split, and merge pages into new PDFs.
- The original source files remain unchanged.
- All operations have honest loading, error, and completion states.
- Memory and cleanup safeguards are implemented.
- The shared Group 1.0 infrastructure is reused.
- All previous assertions remain preserved and all new tests pass.
- TypeScript check and production build pass.
- Scope boundaries are confirmed.
- A final checkpoint and detailed completion report exist.

**Final instruction:** Execute Tasks 1–20 sequentially. This is authorization for Group 1.2 only. Do not ask for approval between ordinary tasks. Do stop at any defined stop condition. After Task 20, wait for explicit approval before doing anything in Group 1.3 or Group 1.4.
