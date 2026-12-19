# UVORA V1.0 --- Complete File & Document Studio + Website Master Build Specification

**Document type:** Single-pass implementation brief for Google Gemini AI
Studio Build mode\
**Product:** UVORA\
**Tagline:** One place. Endless possibilities.\
**Release target:** First public release, with File & Document Studio as
the only functional studio\
**Priority:** Build the complete approved V1.0 product in one
coordinated implementation effort. Do not split the work into
user-facing batches or stop after producing a plan.

------------------------------------------------------------------------

# 0. EXECUTIVE DIRECTIVE

You are the lead product engineer, UX architect, frontend engineer,
file-processing engineer, accessibility specialist, security reviewer,
and QA engineer responsible for implementing UVORA V1.0 in the currently
open repository/workspace.

The goal is to deliver a coherent, polished, genuinely functional
website whose only active studio at launch is **File & Document
Studio**. This is not a prototype, mockup, sample dashboard, visual-only
redesign, or PDF-only website. Build the actual product.

The owner has limited time to supervise development. Therefore, work
autonomously through the complete scope in this document. Do not ask the
owner to choose between obvious implementation details. Make sensible,
conservative engineering decisions, document genuine blockers, and
continue with independent work when one item is blocked.

**Do not respond with only a plan, audit, roadmap, or a list of
suggested files. Inspect the existing project and implement the complete
scope.** A short initial inspection is required to understand the
repository, but it must lead directly into implementation. Do not spend
the session producing another lengthy audit report.

## Non-negotiable product rules

1.  File & Document Studio is the only functional studio in V1.0.
2.  UVORA is a general-purpose file and document workspace, not a
    PDF-only product.
3.  Build a balanced first-release toolset across PDF, documents/text,
    spreadsheets/data, images as file-format operations, ZIP archives,
    file utilities, structured files, and multi-file workflows.
4.  Do not display tools that are not implemented and verified as
    working.
5.  No fake sample files, preloaded demo documents, fabricated recent
    files, fake usage counters, invented processing history, fake
    progress, fake testimonials, fake ratings, fake user counts, or
    placeholder controls.
6.  Do not create empty tool pages just to increase the tool count.
7.  Do not claim a feature works unless its complete user flow works and
    produces a valid result.
8.  Do not make the application one giant source file. Preserve and
    improve a modular, maintainable architecture.
9.  Preserve existing working functionality and routes unless a change
    is necessary and safe. Do not casually replace working engines with
    weaker substitutes.
10. Prefer browser-local processing. Never upload user files to a server
    unless a specific feature genuinely requires it and the existing
    product owner has explicitly approved that architecture. V1 should
    not require server-side file processing.
11. No paid APIs, paid conversion services, AI APIs, subscriptions, user
    file storage, or account requirement for core tools.
12. No deployment, production release, or changes to production
    configuration as part of this task. Do not push to or merge into a
    production branch unless the owner explicitly requests it.
13. Do not add the other nine studios as active products. Do not create
    their tool routes, dummy pages, nonfunctional cards, or misleading
    availability indicators.
14. The final result must be mobile-first, accessible, responsive,
    visually coherent, and usable on real files.
15. A tool may be omitted from the visible catalogue if its
    implementation cannot be made reliable within this release. Honest
    scope is better than pretend functionality.

------------------------------------------------------------------------

# 1. PRODUCT DEFINITION AND POSITIONING

## 1.1 What UVORA is

UVORA is a unified digital workspace. Its long-term ecosystem will
contain multiple studios, but the first release launches with one
complete studio:

**UVORA File & Document Studio**\
A browser-based workspace to open, inspect, organize, convert, compare,
and manage common files and documents.

The product should feel like a polished, carefully designed utility
platform rather than a collection of unrelated upload forms.

## 1.2 User promise

Users should be able to: - Find the right file tool quickly. -
Understand exactly which formats are supported. - Upload or select their
own files. - Configure an operation without confusion. - See real
processing status. - Cancel work where cancellation is supported. -
Preview results where useful. - Download valid output files. - Start
another task without refreshing the whole website. - Understand what
happens to their files and where processing occurs.

## 1.3 Product personality

-   Professional, calm, modern, precise, approachable.
-   Avoid childish illustrations, excessive gradients, decorative glass
    effects that reduce readability, and generic AI-generated dashboard
    patterns.
-   Strong typography, excellent spacing, purposeful visual hierarchy,
    clear tool names, restrained color, useful iconography.
-   Avoid copying a competitor's exact layout or branding.
-   The UI should feel like one product system, not separate pages built
    by different teams.

## 1.4 Brand

-   Name: UVORA
-   Pronunciation: Yoo-VOR-ah
-   Tagline: One place. Endless possibilities.
-   Use the existing brand assets and established visual identity if
    present and valid.
-   Do not invent a new logo if an approved logo already exists.
-   If no usable logo asset exists, create a clean text-based wordmark
    using the existing design language. Do not spend the implementation
    effort on an elaborate logo exercise.

------------------------------------------------------------------------

# 2. REQUIRED WORK METHOD

## 2.1 Inspect, then implement

First inspect: - Existing framework, build tooling, routing, source
tree, design system, CSS approach, and dependency versions. - Existing
File & Document Studio routes and tools. - Existing shared file intake,
task lifecycle, validation, worker, export, and error-handling
infrastructure. - Existing tests, scripts, lint/typecheck/build
commands, and deployment configuration. - Current git/worktree status if
available.

Use the repository's actual architecture. Do not assume file paths or
recreate existing infrastructure without checking.

## 2.2 Reuse and improve

Existing project reports indicate that the workspace may already
contain: - PDF Reader & Text Extractor. - PDF Organizer. - PDF Markup
Studio. - PDF Converter. - File Inspector & Checksum. - ZIP Archive
Studio. - Shared file task lifecycle, file intake, validation, export
helpers, and capability registry.

These reports may not match the currently open workspace. Verify every
item. Reuse sound implementations. Fix or complete them where needed. Do
not rebuild a working tool merely to make the code look different.

## 2.3 One coordinated implementation

Implement the complete V1 scope in this run: - Shared product
architecture and design system. - Studio information architecture and
tool discovery. - All approved tool experiences. - Public website
pages. - Privacy and safety controls. - Mobile and accessibility
behavior. - Tests and production build checks.

Do not stop after each category to ask for permission. Do not create
separate "Group 1", "Group 2", or "Batch A/B/C" handoff documents. Work
through the scope as one coordinated delivery.

If a feature cannot be completed reliably: 1. Do not fake it. 2. Do not
expose a broken control. 3. Record it in the final completion report as
deferred, with the technical reason. 4. Continue with the remaining
scope.

## 2.4 Change safety

-   Preserve unrelated functionality.
-   Avoid destructive rewrites.
-   Do not delete existing files or assets unless clearly obsolete and
    verified unused.
-   Do not change package versions indiscriminately.
-   Do not introduce a new framework or state-management library without
    a compelling need.
-   Do not weaken TypeScript settings, tests, validation, security
    controls, or accessibility to make the build pass.
-   Keep dependencies minimal and lazy-load heavy libraries.
-   Do not add credentials, tokens, API keys, or secrets to source code.
-   Do not create a backend just to support features that can run
    locally.
-   Do not enable analytics or tracking by default.
-   Do not modify production deployment settings or deploy.

------------------------------------------------------------------------

# 3. V1 WEBSITE INFORMATION ARCHITECTURE

The website must be complete enough to launch as a real product, not
just a tool page.

## 3.1 Primary navigation

Provide a clear, responsive navigation system with: - UVORA brand/home
link. - Home. - File & Document Studio. - Tools (directory/search). -
Help Centre. - About. - Contact. - Privacy. - Terms.

On small screens, use a usable mobile navigation drawer or compact menu
with clear focus behavior. Avoid overcrowded desktop navigation.

Do not put inactive studios in the primary navigation.

## 3.2 Required pages

### A. Homepage `/`

Purpose: Explain UVORA quickly and guide users into useful tools.

Required sections: 1. Hero with UVORA name, tagline, concise value
proposition, and a prominent action to explore or open File & Document
Studio. 2. Clear statement that File & Document Studio is the currently
available studio. 3. Tool search or "Find a tool" entry point. 4.
Featured/popular tools chosen from genuinely implemented tools only. 5.
Category navigation for the actual available File & Document Studio
categories. 6. Short explanation of browser-local processing and
privacy, but only claims supported by implementation. 7. A simple "How
it works" explanation: choose a tool, add files, configure, process,
download. 8. Help Centre link. 9. Footer with About, Contact, Help,
Privacy, Terms.

Do not include: - Fake recent files. - Fake usage statistics. - Fake
user testimonials or reviews. - Fabricated "trusted by" logos. -
Placeholder "AI-powered" claims. - Inactive studio cards presented as
available. - A large upload panel that accepts files but does not route
them to a meaningful task.

### B. File & Document Studio landing page `/files` or existing canonical route

Purpose: Provide a useful studio overview and tool discovery surface.

Must include: - Clear studio title and short description. - Search
across tool names, tasks, and supported formats. - Category filters. -
Tool cards with concise descriptions and supported input formats. -
Clear indication of what each tool outputs. - No card for an
unimplemented tool. - A useful empty search state. - A clear way back to
Home. - Responsive layout with comfortable touch targets.

### C. Tool directory

Use the existing route pattern if present. If not, establish a
consistent route such as `/files/tools`.

Directory behavior: - Search by tool name, file extension, input format,
output format, or task keyword. - Filter by category. - Sort by a
sensible default (most useful/common first) and optionally
alphabetical. - Search should be keyboard accessible. - Tool cards must
navigate to actual implemented routes. - Do not use a fake "available
soon" card to fill space.

### D. Individual tool pages

Each tool gets a stable, descriptive route. Reuse the existing route
conventions where possible.

Every tool page should contain: - Breadcrumbs. - Tool name. -
One-sentence purpose. - Supported formats and clear limitations. -
Upload/select-files surface. - Options specific to the tool. - Real
processing state. - Progress only when actual progress information is
available. Otherwise show an honest indeterminate state. - Cancel action
only if cancellation is genuinely implemented. - Output preview when
useful. - Download action with a safe filename. - Reset/new task
action. - Clear error messages and recovery guidance. - A small privacy
note explaining the actual processing mode. - Related tools that are
implemented.

### E. Help Centre `/help`

Provide useful help content: - Getting started. - Supported file
formats. - Upload and file-size limitations. - How browser-local
processing works. - Why a file might fail. - Password-protected and
corrupted files. - Download troubleshooting. - Mobile browser
limitations. - ZIP safety limits. - Privacy and file handling. -
Accessibility and keyboard use. - Contact/support route.

Use accessible accordions only if they improve navigation. Content must
be real and consistent with the implementation.

### F. About `/about`

Explain: - What UVORA is. - Why the first release focuses on File &
Document Studio. - Product principles: usefulness, clarity, privacy,
modular growth. - No unsupported claims about company size, users,
awards, or certifications. - Do not invent a registered company identity
or physical address.

### G. Contact `/contact`

Provide a usable contact experience: - If a real support email or
backend endpoint already exists, use it. - Do not invent an email
address or pretend a form submits if there is no receiving endpoint. -
If no backend/email integration exists, provide an honest contact page
with a configurable contact destination only if one is supplied in the
project. Otherwise explain that the contact channel is not configured
and provide a safe, copyable support message template or a clearly
labeled feedback mechanism that actually works locally. - Validate
fields and protect against accidental data exposure. - Never ask users
to attach sensitive files.

### H. Privacy Policy `/privacy`

Write a plain-language policy that matches the actual implementation.

It must accurately disclose: - Whether files are processed locally or
transmitted. - Whether any data is stored in browser memory, IndexedDB,
local storage, OPFS, or server storage. - Whether analytics, telemetry,
cookies, or third-party scripts are present. - What is retained and for
how long. - How users clear local data. - Any third-party
libraries/services that receive data. - Contact channel only if real. -
Effective date should be a real date at implementation time, not
fabricated historical wording.

Do not claim "we never see your files", "automatically deleted from all
systems", "military-grade security", GDPR certification, or legal
compliance unless technically and legally verified. If all V1 file
processing is local, say that for the specific local tools and explain
any exceptions.

### I. Terms of Service `/terms`

Create a clear, concise, plain-language terms page: - Acceptable use. -
User responsibility for rights to uploaded files. - No guarantee of
compatibility with every file variant. - Limitations of browser-based
processing. - No warranty language appropriate to a small utility
product. - No false corporate identity, governing-law claims, or
jurisdictional promises. - Do not pretend this is reviewed legal advice.
Mark it as a draft requiring owner/legal review before public launch.

### J. Not-found and error pages

Provide: - Helpful 404 page. - Route-level error boundary. -
Tool-specific recoverable error state. - Chunk-load recovery that does
not create reload loops. - Clear navigation back to the studio.

## 3.3 Other studios

The long-term UVORA ecosystem may include: 1. Image Studio. 2. Audio
Studio. 3. Video Studio. 4. Developer & Data Studio. 5. Text & Writing
Studio. 6. Productivity & Everyday Studio. 7. Security & Privacy Studio.
8. Design, Color & Graphics Studio. 9. Knowledge & Learning.

These are future product directions only. In V1: - Do not build their
tools. - Do not show their tool directories. - Do not create fake
routes. - Do not show disabled controls. - Do not make them appear
launched. - If the homepage needs to communicate the broader vision, use
one restrained sentence about UVORA growing over time. Do not publish a
detailed coming-soon catalogue.

------------------------------------------------------------------------

# 4. FILE & DOCUMENT STUDIO: CATEGORY STRUCTURE

Use these categories as the studio's information architecture. Only
publish the tools actually implemented and tested.

1.  Documents & Text.
2.  Spreadsheets & Data.
3.  PDF Tools.
4.  Image Files.
5.  Archives & ZIP.
6.  File Information & Utilities.
7.  Code & Structured Files.
8.  Multi-file Workflows.

Important boundary: operations on image files inside File Studio are
practical file operations such as viewing, resizing, converting,
inspecting, or packaging. Do not build a full creative image editor or
graphic design suite. Text tools are basic file viewing and utility
operations, not a writing/AI authoring studio. Structured-file tools are
format inspection/formatting, not a full IDE or data-analysis
environment. File hashing and safe metadata inspection are not a full
security/privacy suite.

------------------------------------------------------------------------

# 5. APPROVED V1 TOOL INVENTORY AND SPECIFICATIONS

Implement this as a balanced, real first-release set. The inventory
below is the target, not permission to fake support. Reuse existing
tools where they work. If a specific format or operation is not safely
supported, disclose that limitation and omit the option.

## 5.1 Documents & Text

### 5.1.1 Plain Text Viewer and Editor

Inputs: - `.txt` - `.md` / `.markdown` as source text - `.html` as
source text or sanitized preview only - `.rtf` only if a safe, reliable
parser is already available; otherwise do not claim RTF support.

Features: - Open local file. - Display readable text with preserved line
breaks. - Search within content. - Word count, character count, line
count. - Copy all or selected text. - Basic editing for plain text
formats. - Find and replace with clear case-sensitivity behavior. -
Undo/redo if editing is supported. - Download edited result with
original extension where appropriate. - Preserve Unicode, including
Indic scripts and emoji. - Do not silently alter line endings or
encoding. - Show detected encoding if reliable; otherwise identify that
decoding used UTF-8 with replacement behavior.

HTML safety: - Never execute uploaded HTML. - Default to source view. -
If a rendered preview is offered, sanitize it using a maintained
sanitizer and disable scripts, event handlers, external resource
loading, forms, and unsafe URLs. - Do not use `dangerouslySetInnerHTML`
on unsanitized input.

Markdown: - Provide source and preview modes. - Sanitize rendered
output. - Disable raw HTML or sanitize it strictly. - Do not fetch
remote images automatically.

### 5.1.2 DOCX Reader

Input: - `.docx` only.

Features: - Extract readable text and supported basic structure. -
Preserve paragraph order, headings, lists, tables, and basic emphasis
where the chosen library supports them. - Provide a clear notice that
complex page layout, floating objects, advanced tables, headers/footers,
and exact Word pagination may not be preserved. - Do not describe it as
a full Word editor or faithful DOCX-to-PDF converter. - Never execute
macros or embedded scripts. - Handle malformed files and unsupported
structures gracefully.

Implementation note: - Mammoth can be considered for DOCX-to-HTML/text
extraction, but it is not a universal document converter and does not
provide faithful page layout. - Sanitize any generated HTML before
rendering. - Verify dependency license, maintenance, security, and
bundle impact before adding.

### 5.1.3 Text Utilities

Provide: - Word counter. - Character counter, with and without spaces. -
Line and paragraph count. - Find and replace. - Case conversion:
uppercase, lowercase, sentence case only if correct and tested. - Remove
leading/trailing whitespace. - Normalize repeated blank lines. - Sort
lines, with stable behavior and an option to preserve duplicates. -
Remove duplicate lines with clear case/whitespace rules. - Download
result as TXT. - Do not advertise AI rewriting, grammar correction,
translation, or writing assistance.

## 5.2 Spreadsheets & Data

### 5.2.1 CSV / TSV Viewer

Inputs: - `.csv` - `.tsv`

Features: - Parse quoted fields, escaped quotes, commas/tabs inside
quoted fields, CRLF/LF line endings, and Unicode. - Preview as a
scrollable table. - Display row and column counts. - Header-row
detection must be explicit or clearly indicated; do not silently assume
the first row is a header without a way to change it. - Sort columns
with clear ascending/descending state. - Search/filter rows. - Resize or
wrap columns sensibly. - Handle large files with a documented limit and
avoid rendering every row at once. - Export unchanged or edited data to
CSV/TSV. - Basic cell editing may be provided if reliable. - Add/remove
rows and columns only if export preserves the data correctly. - Escape
formula-leading values on export where necessary to mitigate spreadsheet
formula injection. Explain any safety transformation. - Do not silently
coerce identifiers, leading zeros, long numeric strings, or dates.

### 5.2.2 XLSX / ODS Viewer

Inputs: - `.xlsx` - `.ods` only if the selected library genuinely
supports it and license/version are verified.

Features: - Read-only workbook viewer for V1. - List and switch between
sheets. - Display cell data in a virtualized or bounded table. - Show
row/column counts and empty-sheet states. - Preserve values as closely
as supported. - No macros or VBA execution. - No promise of Excel
formula recalculation. - Formula cells may show stored cached values
where available; explain this. - Do not claim full Excel/LibreOffice
compatibility. - Export selected sheet to CSV only if output is
correct. - Apply file size, sheet count, row, column, and cell-count
safeguards.

Dependency rule: - Do not blindly install or use a stale/vulnerable
`xlsx` package because an old report named it. Verify current package
identity, exact version, license, security advisories, and supported
formats. If acceptable safe support cannot be established, ship CSV/TSV
first and mark XLSX/ODS as deferred rather than introducing a risky
dependency.

## 5.3 PDF Tools

Existing PDF tools are a major part of the current implementation and
must be preserved/improved, not treated as the entire studio.

### 5.3.1 PDF Reader

Features: - Open multi-page PDF. - Page navigation and total page
count. - Continuous scroll and page view. - Zoom in/out, fit width, fit
page, reset zoom. - Page rotation for viewing. - Text selection and copy
where PDF text exists. - Search extracted text with match navigation. -
Page thumbnails where performance permits. - Display document metadata
where available. - Extract text to TXT where text extraction is
supported. - Show a clear message for scanned/image-only PDFs; do not
pretend OCR exists. - Handle password-protected PDFs with a password
prompt only if the underlying engine supports the flow. - Handle
malformed/unsupported PDFs with useful errors. - Print only if a real
print workflow exists and is usable on mobile and desktop. - Preserve
browser back/forward behavior and tool state where appropriate. - Do not
allow embedded PDF JavaScript/actions to execute.

### 5.3.2 PDF Organizer

Features: - Import one or more PDFs where supported. - Show page
thumbnails and page order. - Reorder pages with accessible drag-and-drop
plus keyboard alternative. - Rotate selected pages. - Delete selected
pages with confirmation and undo/restore before export. - Extract
selected pages. - Split by page ranges. - Merge documents in
user-defined order. - Export a new PDF. - Keep source files unchanged. -
Validate page ranges and empty output conditions. - Handle encrypted
PDFs and unsupported pages honestly. - Keep memory bounded and clean up
thumbnail resources.

### 5.3.3 Merge PDF

-   Add multiple PDF files.
-   Reorder input documents.
-   Show filenames and page counts where available.
-   Remove an input before processing.
-   Merge in the displayed order.
-   Validate that at least two valid input documents exist, unless a
    one-file copy flow is intentionally supported.
-   Download a valid merged PDF.
-   Never overwrite source files.

### 5.3.4 Split / Extract PDF

-   Split by explicit page ranges.
-   Extract selected pages.
-   Support multiple output files packaged in ZIP only if ZIP generation
    is reliable.
-   Explain page-range syntax with examples.
-   Reject invalid, reversed, out-of-bounds, or empty ranges.
-   Preserve the correct page order.
-   Ensure output opens as a valid PDF.

### 5.3.5 PDF Markup

Retain supported existing functions if verified: - Highlight or
annotation overlay. - Freehand drawing. - Text insertion. - Basic
shapes. - Watermark/stamp. - Page numbers. - Header/footer if genuinely
implemented. - Undo/redo or clear where supported. - Color, size,
opacity, and placement controls where implemented. - Preview before
export. - Export to a new PDF.

Critical truthfulness: - Visual overlay is not true removal of
underlying content. - Do not label an overlay as secure redaction. - Do
not claim digital signatures or PKI signatures unless actually
implemented and independently validated. - Do not claim editing existing
PDF text objects if only overlays are added. - Make coordinate scaling
and page rotation behavior reliable. - Test text placement with Unicode
fonts and ensure font licensing notices are preserved.

### 5.3.6 PDF Conversion

Retain only verified operations: - Images to PDF. - PDF pages to
PNG/JPEG. - TXT/Markdown to PDF only if output is readable and layout
behavior is clearly scoped. - Choose output format and quality where
supported. - Page range selection for PDF-to-image. - Multi-image
ordering for image-to-PDF. - Correct image orientation where metadata is
available and safely handled. - Avoid unsupported claims such as
PDF-to-Word or high-fidelity Office conversion.

### 5.3.7 PDF compression

Do not expose a generic "Compress PDF" feature unless a reliable,
measurable implementation exists. - Re-encoding images may reduce size
but can reduce quality and may not help text/vector PDFs. - Never claim
lossless compression if the operation is lossy. - If a safe, transparent
implementation cannot be delivered, omit it from V1. - Do not use
pdf-lib as if it were a general-purpose PDF compression engine.

### 5.3.8 PDF password operations

Do not implement or advertise password unlock/protect unless the exact
library and cryptographic behavior are verified. - Do not invent AES-256
support. - Do not bypass PDF permissions or DRM. - Do not log or store
passwords. - If not fully supported, show no such tool in V1.

## 5.4 Image Files

These are file-format operations, not a full Image Studio.

### 5.4.1 Image Viewer and Inspector

Inputs where browser support is reliable: - JPEG/JPG. - PNG. - WebP. -
GIF preview. - BMP only if supported. - SVG only with strict safe
rendering/sanitization.

Features: - Preview supported images. - Show actual dimensions, aspect
ratio, file size, MIME/type, and color/alpha details where available. -
EXIF metadata only if a safe parser is present. - Do not expose
sensitive metadata unexpectedly; provide a clear metadata view. - Do not
execute SVG scripts or load unsafe external references. - Unsupported
formats receive a clear explanation.

### 5.4.2 Image Converter

-   Convert among JPEG, PNG, and WebP where browser canvas support is
    available.
-   Let users choose output format.
-   Provide quality control only for lossy formats.
-   Explain that transparent pixels become a chosen background when
    converting to JPEG.
-   Preserve transparency for PNG/WebP when supported.
-   Use correct MIME types and file extensions.
-   Verify that output is not empty and can be reopened.
-   Avoid silently converting animated GIF into a single frame without
    warning. If animation preservation is not supported, state that
    output is static.

### 5.4.3 Image Resize and Crop

-   Resize by pixels or percentage.
-   Maintain aspect ratio by default, with an explicit unlock option.
-   Crop with a visible crop area and numeric controls where practical.
-   Preview before export.
-   Choose output format and quality.
-   Prevent zero/negative dimensions and unreasonable pixel allocations.
-   Handle EXIF orientation correctly where possible.
-   Batch operations only if they are actually implemented and resource
    limits are enforced.

### 5.5 Archives & ZIP

### 5.5.1 ZIP Inspector / Extractor

-   Open ZIP file.
-   Display a safe file tree with file names, folder structure, file
    sizes, and entry count.
-   Navigate folders.
-   Download individual files.
-   Extract selected entries or all entries to a downloadable ZIP/folder
    workflow only if supported.
-   Sanitize paths and never write entries directly to arbitrary
    filesystem locations.
-   Reject absolute paths, traversal paths, malformed entries, and
    unsafe names.
-   Detect suspicious compression ratios and cap total expanded bytes,
    entry count, nesting depth, and per-entry size.
-   Do not execute extracted files.
-   Clearly state that password-protected/encrypted ZIPs are unsupported
    unless genuinely supported.

### 5.5.2 ZIP Creator

-   Add multiple user-selected files.
-   Show list and allow removal/reordering if order matters.
-   Preserve folder structure only when user explicitly supplies it and
    it can be safely represented.
-   Create a ZIP and download it.
-   Use safe filenames.
-   Avoid retaining source file contents after task completion.
-   Enforce memory/resource limits.

Do not claim RAR/7z support. TAR/GZ may be deferred unless existing safe
support is already present and verified.

## 5.6 File Information & Utilities

### 5.6.1 File Inspector

-   Accept one or multiple files.
-   Display filename, extension, reported MIME, detected type where
    possible, file size, last-modified timestamp if available, and basic
    file-specific metadata.
-   Distinguish browser-provided MIME from signature-based type
    detection.
-   Do not claim magic-byte detection if only extension/MIME is used.
-   Identify mismatches between extension and detected content when
    reliable.
-   Unknown files should still show generic information.
-   Never execute file contents.

### 5.6.2 File Hash Calculator

-   SHA-256, SHA-384, SHA-512 using Web Crypto where supported.
-   Show algorithm, file name, and digest.
-   Copy digest.
-   Download a text report if useful.
-   Handle large files with a clear limitation if Web Crypto requires
    full buffering.
-   Do not offer MD5 as a security feature.
-   Do not describe a hash as encryption or proof of safety.

### 5.6.3 File Comparison

-   V1 may include text comparison only.
-   Compare two text files or pasted text.
-   Show additions, removals, and unchanged sections.
-   Handle Unicode and line-ending differences.
-   Clearly label comparison as textual, not semantic.
-   Do not claim binary or PDF visual comparison unless implemented.

## 5.7 Code & Structured Files

These tools inspect and format data; they are not an IDE.

### 5.7.1 JSON Formatter and Validator

-   Paste text or open `.json`.
-   Pretty-print/minify.
-   Validate syntax.
-   Show useful parse error location when available.
-   Copy or download result.
-   Preserve Unicode.
-   Never execute values or treat JSON as trusted configuration.

### 5.7.2 XML Formatter and Validator

-   Parse and pretty-print XML using a maintained parser.
-   Display parser errors clearly.
-   Do not resolve external entities or fetch external DTDs.
-   Prevent XXE and external-resource access.
-   Copy/download formatted result.

### 5.7.3 YAML Viewer / Formatter

-   Include only if a maintained, license-verified parser is available.
-   Parse/format safely.
-   Avoid arbitrary object construction or custom type execution.
-   Display parser errors.
-   If safe implementation cannot be confirmed, omit YAML from V1.

### 5.7.4 Base64 Utility

-   Encode/decode text only, with explicit UTF-8 behavior.
-   If file-to-Base64 is supported, enforce file-size limits and explain
    output size expansion.
-   Validate malformed Base64 input.
-   Do not treat decoded content as executable.

## 5.8 Multi-file Workflows

Provide shared multi-file support where the operation genuinely needs
it: - Multiple images to one PDF. - Multiple PDFs to one merged PDF. -
ZIP creation from multiple selected files. - Multiple-file inspection
and hash calculation. - Batch image conversion only if stable and
bounded. - Clear file ordering and removal controls. - Consistent
progress, cancellation, error, and result states. - Avoid promising a
universal converter that can convert every format to every other format.

------------------------------------------------------------------------

# 6. TOOL CATALOGUE AND CAPABILITY REGISTRY

Create or improve a single source of truth for tool metadata. Each
published tool must declare: - Stable tool ID/slug. - Display name. -
Category. - Short description. - Supported input formats. - Supported
output formats. - Whether single-file or multi-file. - Whether local
processing is verified. - Whether preview exists. - Whether cancellation
exists. - Route. - Search keywords. - Limitations. - Implementation
status.

Use that registry to generate: - Studio landing page categories. - Tool
directory. - Search results. - Related tools. - Homepage featured tools.

Do not maintain separate hand-written tool lists that drift out of sync.

Only tools marked as implemented and verified may appear in the public
catalogue. A hidden internal status can distinguish planned,
implemented, tested, and deferred, but users must not see a fake
availability state.

------------------------------------------------------------------------

# 7. SHARED FILE WORKFLOW AND UX SYSTEM

All tools should feel consistent.

## 7.1 File intake

-   File picker.
-   Drag-and-drop where appropriate.
-   Multiple-file selection where required.
-   Clear accepted-format text.
-   Validate extension, MIME, and file signature where possible.
-   Do not trust file extensions alone.
-   Reject empty files and unsupported types with useful messages.
-   Enforce per-tool and device-aware size limits.
-   Do not silently discard files.
-   Preserve file ordering when order matters.
-   Display filename and file size.
-   Allow removing an item before processing.

## 7.2 Task lifecycle

Use a consistent lifecycle such as: - Idle. - Validating. - Ready. -
Processing. - Completed. - Failed. - Cancelled.

Requirements: - State transitions must be valid. - No fake progress
percentages. - Progress is determinate only when the engine provides
real progress. - Use indeterminate progress otherwise. - Disable
duplicate submissions while a task is running. - Prevent stale results
from replacing newer task results. - Support cancellation only where the
processing engine can stop safely. - Clean up worker messages, event
listeners, object URLs, and buffers. - Reset must fully clear the
current task state.

## 7.3 Results and downloads

-   Show output filename, file type, and size.
-   Preview where useful.
-   Use correct MIME types.
-   Generate safe filenames.
-   Prevent accidental double downloads.
-   Allow retry without requiring a full page reload.
-   Keep source files unchanged.
-   Do not store completed output in persistent browser storage unless
    explicitly required and disclosed.
-   Revoke object URLs after they are no longer needed.

## 7.4 Error messages

Use plain language: - What failed. - Why it may have failed. - What the
user can try. - Whether the original file remains unchanged.

Never show raw stack traces or internal paths to end users. Log only
non-sensitive diagnostics. Never include file contents, passwords, or
personal filenames in telemetry.

## 7.5 Empty states

Every tool must have a useful first-use state: - What the tool does. -
What file types it accepts. - What happens after upload. - Any relevant
limitations. No preloaded examples or fake files.

------------------------------------------------------------------------

# 8. DESIGN SYSTEM AND VISUAL QUALITY

## 8.1 Design direction

Create a cohesive, premium-feeling utility product: - Clear hierarchy. -
Strong typography. - Restrained palette. - Consistent spacing. -
Thoughtful card and panel styles. - Subtle interaction feedback. -
Minimal decorative effects. - Good contrast in both light and dark
themes if both are implemented. - Avoid excessive glassmorphism, blurry
surfaces, neon gradients, giant empty hero sections, and ornamental UI
that competes with tools.

Use existing design tokens and assets if they are good. If the current
visual system is inconsistent, consolidate it without rewriting
unrelated application logic.

## 8.2 Responsive behavior

Test at least: - Small mobile width around 320--360 CSS px. - Common
Android width around 390--430 CSS px. - Tablet width. - Desktop width.

Requirements: - No horizontal page overflow. - No clipped tool
controls. - No tiny text. - Touch targets ideally around 44px. - Tool
settings stack logically on mobile. - Tables have deliberate horizontal
scrolling or responsive alternatives. - PDF viewer controls remain
usable on mobile. - Dialogs fit within viewport and allow scrolling. -
Navigation works with touch and keyboard.

## 8.3 Accessibility

Target WCAG 2.2 AA where practical: - Semantic landmarks and headings. -
Skip link. - Keyboard access to all actions. - Visible focus states. -
Labels for all form controls. - Accessible names for icon-only
buttons. - Dialog focus management. - Screen-reader announcements for
task status. - Color is never the only status indicator. - Sufficient
text and control contrast. - Reduced-motion preference. - Drag-and-drop
alternatives for reordering. - Table captions/headers where
appropriate. - Error messages associated with the relevant controls.

## 8.4 Interaction quality

-   Buttons must perform the action they advertise.
-   No dead controls.
-   No decorative fake sliders.
-   No fake notifications.
-   No fake progress animations.
-   No click targets that only look interactive.
-   Use consistent hover, focus, pressed, disabled, loading, and error
    states.
-   Provide confirmation for destructive actions such as deleting pages
    or clearing edited content.

## 8.5 Dark mode

Implement only if it can be completed consistently across all pages and
tools. Persist the theme preference only if the storage behavior is
clear and privacy-safe. Do not leave half the application in a different
theme.

------------------------------------------------------------------------

# 9. TECHNICAL ARCHITECTURE

## 9.1 Preserve the existing stack

The project is expected to use React, TypeScript, and Vite, but verify
before making assumptions. Continue using the existing stack unless it
is demonstrably unsuitable.

## 9.2 Modular structure

Organize by feature and responsibility. A possible structure, to adapt
to the actual repository:

-   `src/app/` --- app shell, routing, providers, error boundaries.
-   `src/components/` --- shared UI components.
-   `src/design-system/` --- tokens and reusable primitives if
    appropriate.
-   `src/features/file-intake/` --- file selection, validation, queue.
-   `src/features/task-engine/` --- task lifecycle, progress,
    cancellation.
-   `src/features/downloads/` --- output handling and object URL
    cleanup.
-   `src/features/tool-registry/` --- capability/tool metadata.
-   `src/tools/documents/`
-   `src/tools/spreadsheets/`
-   `src/tools/pdf/`
-   `src/tools/images/`
-   `src/tools/archives/`
-   `src/tools/file-utilities/`
-   `src/tools/structured-data/`
-   `src/tools/workflows/`
-   `src/pages/` --- Home, Studio, Help, About, Contact, Privacy, Terms,
    Not Found.
-   `src/workers/` --- heavy processing workers.
-   `src/lib/` --- narrowly scoped shared utilities.
-   `src/styles/` --- global styles and tokens.
-   `tests/` --- unit, integration, and end-to-end tests.

Do not force this exact structure if the current project has a sound
established pattern. The architectural goal is clear ownership and
modularity, not folder-count inflation.

## 9.3 Route architecture

-   Use the existing router if present.
-   Keep stable, descriptive tool URLs.
-   Lazy-load heavy tool routes and engines.
-   Add route-level error isolation.
-   Preserve existing URLs or add redirects when changing routes.
-   Do not put the whole application in one component or source file.
-   Avoid a single giant `App.tsx` or single-file studio implementation.

## 9.4 Shared services

Centralize only genuinely reusable logic: - File validation and type
detection. - File size and resource limits. - Task lifecycle. - Worker
coordination. - Download generation. - Object URL lifecycle. - Error
normalization. - Tool capability metadata.

Do not build a generic abstraction for every tiny operation. Keep
tool-specific logic inside its feature module.

## 9.5 Performance

-   Lazy-load PDF engines, spreadsheet parsers, DOCX parsers, and other
    heavy libraries.
-   Use workers for expensive processing when feasible.
-   Virtualize large tables or cap rendered rows.
-   Avoid reading the same file into memory repeatedly.
-   Release object URLs and large references.
-   Avoid retaining every PDF thumbnail as a base64 data URL.
-   Avoid blocking the main thread with large parsing/encoding tasks.
-   Use sensible image pixel limits.
-   Provide clear limits for low-memory mobile devices.
-   Prevent repeated rendering of large documents when only a small
    control changes.
-   Measure bundle impact before adding dependencies.

------------------------------------------------------------------------

# 10. SECURITY, PRIVACY, AND FILE SAFETY

All uploaded files are untrusted input.

## 10.1 Local-first processing

-   Prefer local browser processing.
-   Do not transmit file contents to an external service.
-   Do not add cloud storage or server-side file processing.
-   If an existing feature does make a network request with file data,
    inspect it. Remove it or clearly isolate it only if necessary and
    explicitly approved.
-   Verify local processing through network inspection where tooling
    permits.
-   Do not make a universal local-processing claim if any tool behaves
    differently.

## 10.2 File validation

-   Validate size before parsing.
-   Check extension and MIME, but do not rely on either alone.
-   Use magic-byte/signature detection where appropriate.
-   Guard parsers with error handling.
-   Reject malformed or unsupported files safely.
-   Prevent resource exhaustion through limits.

## 10.3 PDF safety

-   Do not execute embedded scripts or actions.
-   Use maintained PDF parsing/rendering libraries.
-   Bound page count, rendering resolution, and concurrent thumbnail
    generation.
-   Do not claim secure redaction when adding overlays.
-   Do not log PDF text or metadata unnecessarily.

## 10.4 ZIP safety

-   Prevent path traversal and absolute paths.
-   Bound entry count, nesting depth, individual uncompressed size, and
    total expanded size.
-   Detect suspicious compression ratios.
-   Avoid extracting directly to a user-controlled path.
-   Never execute archive contents.
-   Fail safely on encrypted or malformed archives.

## 10.5 HTML and SVG safety

-   Never execute user-supplied HTML.
-   Sanitize HTML before preview.
-   Disable scripts, event handlers, unsafe URL schemes, embedded
    objects, and remote loads.
-   Treat SVG as untrusted active content.
-   Prefer safe rasterization or strict sanitization.
-   Avoid unsafe DOM insertion.

## 10.6 Spreadsheet safety

-   Never execute macros.
-   Never evaluate formulas in a custom runtime.
-   Treat formula-like CSV output as potentially dangerous. Escape or
    neutralize formula-leading values on export where needed and
    disclose the transformation.
-   Do not silently alter source data.

## 10.7 Data retention

-   No account-based storage.
-   No server-side file history.
-   Avoid persistent storage of file contents.
-   Clear in-memory state when a task resets or the page is closed.
-   Revoke object URLs.
-   If IndexedDB, OPFS, or local storage is used, document exactly what
    is stored and provide a real clear-data control.
-   Do not claim memory can be securely wiped from browser internals.

## 10.8 Dependencies and licensing

Before adding or updating any dependency: - Verify exact package
identity. - Verify current version and maintenance. - Verify license
from authoritative package/repository metadata. - Check known security
advisories. - Review transitive dependency impact. - Prefer MIT,
Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, and appropriately licensed
fonts. - Avoid AGPL/GPL dependencies unless the owner explicitly
approves the license implications. - Do not assume package names or old
report statements prove license or security. - Do not blindly use the
old `xlsx` package recommendation. Verify the current SheetJS package
source, license, version, advisories, and ODS support. If not
satisfactory, omit XLSX/ODS support for V1. - Keep a dependency register
with package, exact version, license, purpose, and source.

## 10.9 Security headers and deployment assumptions

Inspect current deployment configuration. Recommend or configure safe
headers only when compatible with the current host and app: - Content
Security Policy appropriate to actual scripts/workers/fonts/blob
usage. - `X-Content-Type-Options: nosniff`. - `Referrer-Policy`. - Frame
restrictions through CSP `frame-ancestors`. - HSTS only when HTTPS
deployment behavior is confirmed. Do not add a CSP that breaks workers,
blob previews, PDF.js, or the app. Test the actual production build
locally. Do not deploy.

------------------------------------------------------------------------

# 11. PRIVACY AND LEGAL CONTENT ACCURACY

The Privacy Policy and Terms must describe the implemented product, not
an imagined future architecture.

Before writing claims, inspect: - Network calls. - Analytics packages. -
Cookies. - Local storage. - IndexedDB/OPFS. - Third-party embeds. - File
upload endpoints. - Support form destinations.

Do not state that UVORA is certified, legally compliant in a
jurisdiction, incorporated, or operated by a particular entity unless
evidence exists in the repository and owner-provided configuration.

Use plain language and mark Terms as a draft for owner review before
public release. Do not create a fake legal address, fake support email,
or fake business registration.

------------------------------------------------------------------------

# 12. TESTING AND ACCEPTANCE CRITERIA

Do not treat a successful build as proof that the product works.

## 12.1 Baseline checks

Run the repository's actual: - Install/lockfile validation where
appropriate. - TypeScript typecheck. - Lint. - Unit tests. - Integration
tests. - Production build.

Do not change dependency versions or regenerate lockfiles casually. If a
lockfile update is required, explain why and keep it minimal.

## 12.2 Tool-level acceptance tests

For every published tool, test: 1. Initial empty state. 2. Valid
supported input. 3. Invalid format. 4. Corrupted or malformed input. 5.
Empty file where relevant. 6. Boundary size or complexity. 7. Successful
output. 8. Output can be reopened by an appropriate reader/parser. 9.
Download filename and MIME are correct. 10. Reset/new task works. 11.
Error state is recoverable. 12. Mobile layout is usable. 13.
Keyboard-only operation is possible for core controls. 14. No source
file is mutated. 15. No file data is unexpectedly transmitted.

### PDF tests

-   Open a multi-page text PDF.
-   Search and extract text.
-   Open an image-only PDF and confirm OCR is not falsely implied.
-   Merge two PDFs and verify page count/order.
-   Split by valid and invalid ranges.
-   Reorder, rotate, and delete pages, then verify output.
-   Add markup and verify output.
-   Confirm overlay markup is not described as secure redaction.
-   Test corrupt and encrypted PDFs.

### Documents tests

-   Open TXT with Unicode.
-   Open Markdown with headings/lists and unsafe HTML payload.
-   Open DOCX with paragraphs, headings, lists, and a table.
-   Verify complex formatting limitations are communicated.
-   Test malformed DOCX.

### Spreadsheet tests

-   CSV with quoted commas and quotes.
-   TSV with tabs.
-   Unicode and leading-zero identifiers.
-   Empty cells and uneven rows.
-   Large but permitted file.
-   Malformed input.
-   XLSX/ODS only if actually supported.
-   Confirm macros are not executed.
-   Verify formula injection mitigation on CSV export.

### Image tests

-   JPEG, PNG, WebP.
-   Transparent PNG to JPEG background behavior.
-   Resize and crop.
-   Large-dimension image rejection.
-   SVG with scripts and external references.
-   Animated GIF limitation disclosure.

### ZIP tests

-   Valid ZIP with nested folders.
-   Empty ZIP.
-   Malformed ZIP.
-   Path traversal entry.
-   Excessive entry count.
-   Excessive expanded size/compression ratio.
-   Encrypted ZIP behavior.

### Utility and structured-data tests

-   SHA-256 known test vector.
-   SHA-384 and SHA-512 known test vectors.
-   Unknown binary file inspector.
-   JSON valid/invalid.
-   XML valid/invalid and external entity payload.
-   YAML only if enabled.
-   Text comparison with Unicode and line-ending differences.
-   Base64 valid/invalid input.

## 12.3 End-to-end tests

Use the existing E2E framework if present. Verify: - Home → Studio →
tool → upload → process → download. - Search and category filters. -
Browser back/forward. - Mobile navigation. - Tool reset. - Error
boundary. - Direct navigation to tool routes. - Refresh on a tool
route. - No console errors in critical flows. - No dead buttons or
broken links.

Use controlled test fixtures in the test suite only. Never show test
fixtures as user-facing sample files.

## 12.4 Accessibility checks

-   Keyboard navigation.
-   Focus visibility and order.
-   Labels and accessible names.
-   Screen-reader status for processing.
-   Dialog focus behavior.
-   Contrast.
-   Reduced motion.
-   Table semantics.
-   Reorder alternative to drag-and-drop.

## 12.5 Performance checks

-   Initial homepage bundle should not include every processing engine.
-   Heavy tools should load only when needed.
-   Large tables must not render unbounded DOM rows.
-   PDF thumbnails should be bounded and cleaned up.
-   Large image operations must enforce pixel limits.
-   No avoidable long main-thread blocking.
-   Record actual build output and bundle sizes where available. Do not
    invent performance scores.

------------------------------------------------------------------------

# 13. RELEASE READINESS

The implementation is ready for owner review only when: - The website
navigation and required pages work. - The File & Document Studio
directory reflects only real tools. - Each visible tool has a complete
working flow. - No fake content or dead controls remain. - Typecheck and
production build pass. - Relevant tests pass. - No known critical or
high-severity security issue remains unresolved. - Privacy claims match
observed implementation. - Mobile and accessibility checks are completed
to a reasonable standard. - Known limitations are documented. - No
production deployment has occurred.

Do not declare the product publicly launched. The owner decides when to
sync, merge, configure production, and deploy.

------------------------------------------------------------------------

# 14. IMPLEMENTATION PRIORITY AND TRADE-OFF RULES

This is a single coordinated delivery, not separate batches. The
following ordering is for engineering dependency management only.

## Must be complete for a credible V1

-   Shared file intake and task lifecycle.
-   Tool registry and directory/search.
-   PDF Reader.
-   PDF merge, split/extract, page organization.
-   Image-to-PDF and PDF-to-image.
-   File Inspector and SHA-256/384/512.
-   ZIP inspection/extraction and ZIP creation if safe.
-   Plain text/Markdown/HTML source viewer and basic text utilities.
-   CSV/TSV viewer with correct parsing and export.
-   Image viewer/inspector and common image conversion/resize/crop.
-   JSON formatter/validator.
-   Text comparison.
-   Complete website shell and required public pages.
-   Help, privacy, terms, error and empty states.
-   Mobile and accessibility foundation.

## Include when reliable in the existing environment

-   DOCX reader with clear fidelity limitations.
-   XLSX/ODS read-only viewer after dependency/license/security
    verification.
-   XML formatter/validator.
-   YAML formatter.
-   Base64 utility.
-   PDF markup features already present and verified.
-   Advanced batch operations.

## Defer rather than fake

-   OCR.
-   High-fidelity Office conversion.
-   PDF-to-Word.
-   Word-to-PDF with layout fidelity.
-   General PDF compression without a robust engine.
-   PDF password protection/unlock unless verified.
-   True PDF redaction.
-   Digital signatures.
-   RAR/7z.
-   Audio/video transcoding.
-   Full image editing/design.
-   Full spreadsheet editing/formula engine.
-   AI writing, summarization, translation, or generation.
-   Cloud storage, collaboration, accounts, and server-side file
    history.

If the existing repository already contains reliable implementations of
some deferred items, inspect and test them before deciding. Do not
remove a genuine working feature without a clear reason, but do not
expose it if its security or correctness is questionable.

------------------------------------------------------------------------

# 15. FINAL COMPLETION REPORT REQUIRED

After implementation, provide a concise but complete report with these
sections:

1.  **Overall result:** Complete / Partially complete / Blocked.
2.  **Website delivered:** Pages and navigation implemented.
3.  **Tools delivered:** Exact list of tools that are genuinely working.
4.  **Tools deferred:** Exact list and technical reasons.
5.  **Existing tools reused or repaired:** What was preserved and
    improved.
6.  **Architecture:** Important structural changes and where major
    modules live.
7.  **Privacy/security:** Actual processing mode, storage behavior,
    security controls, and any limitations.
8.  **Dependencies:** New packages, exact versions, licenses, and why
    they were added.
9.  **Verification:** Commands run and exact pass/fail results for
    typecheck, lint, tests, E2E, and production build.
10. **Known issues:** Remaining bugs, compatibility limitations, and
    unverified areas.
11. **Files changed:** Summarize major files/directories, not every
    generated artifact.
12. **Production status:** Explicitly state that no production
    deployment or merge was performed.

Do not inflate completion percentages. Do not claim tests passed unless
they were actually run. If a command could not run, say why.

------------------------------------------------------------------------

# 16. FINAL INSTRUCTION

Build UVORA V1.0 as one coherent product in the currently open
workspace.

Do not merely produce a plan. Do not create a sample-only prototype. Do
not build only the homepage. Do not build only PDF tools. Do not turn
the application into one giant source file. Do not add fake studios or
placeholder tools. Do not ask the owner to approve every ordinary
implementation choice. Do not deploy.

Inspect the existing code, preserve good work, implement the full
feasible scope above, verify it, and finish with the truthful completion
report.

**The goal is a complete first-release UVORA website with a balanced,
genuinely useful File & Document Studio, ready for owner review.**
