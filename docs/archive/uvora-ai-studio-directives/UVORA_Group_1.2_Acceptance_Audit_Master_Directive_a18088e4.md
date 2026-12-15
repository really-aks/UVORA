# UVORA GROUP 1.2 — INDEPENDENT ACCEPTANCE AUDIT
## PDF Reader & Text Extractor + PDF Organizer

**Project:** UVORA  
**Target environment:** Existing Google AI Studio workspace  
**Audit stage:** Post-implementation acceptance review  
**Current reported state:** Group 1.2 implemented; 772 assertions reported passing  
**Authorization:** Audit Group 1.2. Correct confirmed Critical/High defects only within Group 1.2. Do not begin Group 1.3 or Group 1.4.

---

# 0. EXECUTION RULES

Execute Tasks 1–20 in order and consolidate findings into one final report. First independently audit the actual implementation; do not trust or simply repeat the previous completion report.

Strict boundaries:
1. Do not begin Group 1.3 or Group 1.4.
2. Do not add features outside Group 1.2.
3. Do not redesign the homepage, global navigation, dock, sidebar, theme, or overall UVORA interface.
4. Do not modify `src/data/platformData.ts`, global search/catalogue integration, or unrelated products.
5. Do not remove or replace existing tools, routes, aliases, content, or user data.
6. Do not add, remove, or upgrade dependencies.
7. Do not modify `package.json`, `package-lock.json`, `bun.lock`, or package-manager configuration.
8. Do not perform Git operations, sync, commit, push, publish, or deploy.
9. Preserve the pre-Group-1.2 and post-Group-1.2 checkpoints.
10. Create a separate pre-audit checkpoint before corrective source changes.
11. Correct only confirmed Critical or High issues directly affecting Group 1.2. Document Medium/Low issues without expanding scope.
12. Never claim physical Android or interactive browser testing unless it actually occurred.
13. Never claim a test ran unless it actually ran and its result was observed.
14. Do not weaken, delete, or bypass tests merely to obtain a passing result.
15. After this audit, stop and wait for explicit approval. No Group 1.3 implementation is authorised.

If a critical/high issue cannot be safely fixed within these boundaries, preserve the work and report the blocker.

---

# 1. REPORTED IMPLEMENTATION TO VERIFY

The previous report claims these files were created:
- `src/lib/files/engines/pdfDocumentEngine.ts`
- `src/lib/files/engines/pdfOrganizerEngine.ts`
- `src/components/files/preview/PdfPageThumbnail.tsx`
- `src/features/files/PdfReaderView.tsx`
- `src/pages/spaces/PdfViewerPage.tsx`
- `src/features/files/PdfOrganizerView.tsx`
- `src/pages/spaces/PdfOrganizerPage.tsx`

Reported modifications:
- `src/lib/files/core/capabilityRegistry.ts`
- `src/app/routes.tsx`
- `scripts/verify-uvora.ts`

Reported routes:
- `/spaces/tools/pdf-viewer` → `file-pdf-viewer`
- `/spaces/tools/pdf-organizer` → `file-pdf-organizer`

Reported verification:
- Before Group 1.2: 761 assertions.
- After Group 1.2: 772 assertions.
- TypeScript check: passed.
- Production Vite build: passed.
- No dependency or lockfile changes.
- Pre- and post-Group-1.2 checkpoints exist.
- No Git or deployment operations occurred.

Treat these as claims to verify from the current workspace.

---

# 2. TASK 1 — CREATE PRE-AUDIT CHECKPOINT

Before source modification:
1. Inspect the existing pre-Group-1.2 checkpoint and manifest.
2. Confirm both are present and readable.
3. Create a separate pre-acceptance-audit checkpoint using the supported AI Studio checkpoint mechanism.
4. Generate a SHA-256 manifest.
5. Verify the new checkpoint and manifest.
6. Record exact paths and verification results.
7. Do not overwrite or delete either original Group 1.2 checkpoint.

If checkpoint creation or verification fails, perform read-only inspection only and report the failure.

# 3. TASK 2 — VERIFY EXACT SOURCE SCOPE

Inspect every reported Group 1.2 file and relevant imports/callers.

Confirm:
- The seven reported files exist and contain the claimed implementation.
- Only the three reported existing files were modified for Group 1.2, unless checkpoint comparison demonstrates another necessary change.
- No unrelated files were silently changed.
- No Group 1.0 or Group 1.1 engine was unintentionally modified.
- No Group 1.3 or Group 1.4 implementation has started.
- The source tree agrees with the completion report.

Compare against the pre-Group-1.2 checkpoint where possible. Report discrepancies.

# 4. TASK 3 — VERIFY PDF LIBRARY AND WORKER INTEGRATION

Inspect installed versions and actual use of `pdfjs-dist`, `pdf-lib`, and `jszip`.

Verify:
- The PDF.js worker exactly matches the installed PDF.js version.
- The worker is bundled locally and no runtime CDN dependency exists.
- The worker URL resolves in the production build.
- Lazy loading keeps PDF-only code out of the initial application chunk.
- No duplicate PDF.js versions or unexpected bundles are introduced.
- License notices are preserved.
- The application does not load arbitrary external resources from PDF content.
- Worker tasks are destroyed when the document changes or component unmounts.
- Failed worker initialization produces a useful error and does not leave the UI stuck.

Do not upgrade or replace libraries.

# 5. TASK 4 — PDF INPUT VALIDATION AND MALFORMED FILES

Independently inspect and test the PDF pre-read validator.

Verify:
- Empty files are rejected.
- A misleading `.pdf` extension does not bypass signature validation.
- A misleading MIME type does not bypass signature validation.
- HTML, SVG, executable, text, and unrelated binary files are rejected as PDFs.
- A valid PDF with unusual extension or MIME is handled according to the documented signature policy.
- Truncated and malformed PDFs produce structured errors.
- Size limits are enforced before expensive reads.
- Device-tier limits are consistent with Group 1.0.
- Encrypted files are distinguished from corrupt files where possible.
- Errors do not expose stack traces, file contents, or secrets.

Use safe synthetic fixtures. Do not download or execute untrusted files.

# 6. TASK 5 — PDF READER RENDERING AND NAVIGATION

Inspect the actual Reader UI and engine.

Verify:
- Previous/next navigation.
- Direct 1-based page entry.
- First/last page boundaries.
- Invalid, empty, decimal, negative, and out-of-range page input.
- Zoom in/out.
- Fit-to-width and fit-to-page.
- View-only rotation.
- Existing page rotation handling.
- Canvas dimensions and device-pixel-ratio caps.
- Rapid page changes do not display stale renders.
- Rapid document replacement does not let the previous document overwrite the new one.
- Rendering failures leave the Reader recoverable.
- Canvas dimensions are reset or canvases released when no longer needed.
- No unbounded full-document high-resolution rendering occurs.

Confirm keyboard shortcuts do not interfere with text inputs or other interactive controls.

# 7. TASK 6 — PDF TEXT EXTRACTION AND UNICODE

Inspect `assembleTextFromPdfItems`, `extractPageText`, and `extractAllText`.

Test controlled PDFs containing:
- Basic Latin text.
- Accented characters.
- Non-Latin scripts.
- Emoji or unsupported glyph cases where feasible.
- Multiple text blocks.
- Multi-column content.
- Text split across multiple PDF text items.
- Empty pages.
- Image-only/scanned pages.
- Pages containing both text and images.

Verify:
- Text is not silently discarded.
- Unicode is preserved as far as PDF.js exposes it.
- Reading order is described honestly.
- The implementation does not claim perfect layout reconstruction.
- Scanned/image-only detection is cautious and does not mislabel every empty page.
- Current-page and full-document extraction work.
- Cancellation stops further processing where supported.
- Replacing a document clears stale extracted text.

Document limitations in reading order and unusual font encodings.

# 8. TASK 7 — PDF TEXT SEARCH AND EXPORT

Verify:
- Case-insensitive search.
- Case-sensitive search if offered.
- Match count correctness.
- Next/previous result navigation.
- Page identification and click-to-jump.
- No-match and empty-query states.
- Unicode search.
- Search does not send document contents or queries to a server.
- Search snippets do not expose stale text from a previous document.
- UTF-8 `.txt` export preserves Unicode.
- Page separators and page labels are consistent.
- Export filename sanitization works.
- The shared export service is used.
- Object URLs are cleaned up.
- Copy and export actions report failure honestly.

If visual highlighting is offered, verify positions correspond to actual text. If not, prefer accurate result navigation over inaccurate overlays.

# 9. TASK 8 — ENCRYPTED PDF HANDLING

Use controlled password-protected test PDFs.

Reader:
- Verify password prompt appears only when needed.
- Verify a correct password opens the document.
- Verify an incorrect password produces a clear recoverable error.
- Verify the password is not logged, persisted, placed in a URL, or included in telemetry.
- Verify replacing/closing the document clears password-related state.
- Verify cancellation and cleanup.

Organizer:
- Verify encrypted input is rejected with a structured explanation if password support is not implemented.
- Verify one encrypted input does not corrupt or silently alter other files in a merge queue.
- Verify no password-removal or bypass behaviour exists.

Do not implement password cracking, bypass, or removal.

# 10. TASK 9 — ORGANIZER PAGE MODEL AND SELECTION

Inspect pure page-model functions.

Verify:
- Original page identity is separate from current display position.
- Reordering preserves stable page identity.
- Moving pages earlier/later works at boundaries.
- Selection remains correct after reordering.
- Select all and clear selection work.
- Deleting selected pages does not mutate the original source PDF.
- Restore and reset behaviour is correct.
- Deleted pages cannot accidentally reappear in output.
- Empty output is prevented.
- One-page documents work.
- Repeated operations do not duplicate or lose page references.
- Invalid state cannot produce duplicate output page indices.

Test pure functions independently, not only through React rendering.

# 11. TASK 10 — ROTATION AND OUTPUT GEOMETRY

This is a high-priority audit.

Create or use controlled PDFs with:
- Portrait pages with zero rotation.
- Landscape pages with zero rotation.
- Portrait pages with existing 90-degree rotation.
- Pages with existing 180-degree and 270-degree rotation.
- Mixed page orientations in one document.

Verify:
- Clockwise and counter-clockwise operations.
- Repeated rotations.
- Effective rotation normalization.
- No cumulative drift.
- Thumbnail orientation matches final exported orientation.
- Final exported page geometry and displayed orientation agree.
- Page dimensions and content placement remain valid after rotation.

Do not accept a rotation test that checks only an internal integer. Reopen the exported PDF and inspect page rotation and geometry through the available PDF library. If visual verification is unavailable, state that limitation explicitly.

Fix confirmed Critical/High rotation defects within Group 1.2 only.

# 12. TASK 11 — DELETE, EXTRACT, AND SPLIT OUTPUTS

Test:
- Delete one page.
- Delete multiple pages.
- Delete first and last pages.
- Delete all pages and verify empty output is blocked.
- Extract one page.
- Extract non-contiguous pages.
- Extract all pages.
- Split into valid custom ranges.
- Split into multiple groups.
- Fixed-interval split.
- Invalid, reversed, duplicate, empty, negative, zero, and out-of-range ranges.
- First-page and last-page boundaries.
- Correct output ordering.

For every successful output:
1. Reopen the generated PDF.
2. Verify its page count.
3. Verify page order using identifiable synthetic page content or another reliable method.
4. Verify original input bytes remain unchanged.

# 13. TASK 12 — MERGE WORKFLOW

Test:
- Two PDFs with distinct identifiable pages.
- Multiple PDFs.
- Different page counts.
- Mixed page sizes and orientations.
- Duplicate filenames.
- Removing a queued input.
- Reordering queued inputs.
- One-file merge.
- Invalid input among valid inputs.
- Encrypted input among valid inputs.
- Combined batch-size limits.
- Cancellation.
- Output reopening and page-order verification.

Verify:
- Merge order matches the visible queue.
- Invalid input does not silently disappear.
- The user receives a clear explanation of partial/failed operations.
- Source bytes remain unchanged.
- Output filenames are sanitized.
- Export success is not shown before a valid output Blob exists.

# 14. TASK 13 — MEMORY, CANCELLATION, AND CLEANUP

The report states PDF.js and pdf-lib buffer full PDF byte arrays. Do not claim streaming.

Inspect:
- Maximum per-file and combined batch limits.
- Whether limits are checked before expensive reads.
- Whether multiple copies of source bytes are retained.
- Thumbnail concurrency.
- Canvas allocation and release.
- PDF.js loading task destruction.
- Document cleanup.
- Object URL creation and revocation.
- Stale promises after document replacement.
- Component unmount cleanup.
- AbortSignal propagation.
- ZIP creation and multi-part split cleanup.
- Recovery after a failed operation.

Check whether stated limits of 25 MB mobile / 50 MB desktop per PDF and 40 MB mobile / 100 MB desktop combined batch are actually enforced at every relevant entry point.

Do not increase limits to make a test pass. Do not claim low-RAM streaming support.

# 15. TASK 14 — UI, ACCESSIBILITY, AND MOBILE STATIC REVIEW

Inspect both product workspaces at narrow mobile widths and desktop widths.

Verify:
- Primary controls have at least 44 CSS pixel touch targets.
- No essential action is hover-only.
- Page navigation is usable on mobile.
- Organizer page cards do not create unavoidable horizontal overflow.
- Merge queue ordering is accessible without drag-and-drop.
- Page selection is accessible.
- Buttons have meaningful accessible names.
- Tabs, dialogs, inputs, and status messages have correct ARIA relationships.
- Focus is visible.
- Keyboard navigation works.
- Loading and completion states are announced appropriately.
- Reduced-motion preferences are respected.
- Errors are understandable.
- The workspace remains recoverable after failures.
- Empty, loading, success, warning, and error states are present.

If no interactive browser or physical Android device is available, do not claim visual or physical testing. State that this is static code review only.

# 16. TASK 15 — SECURITY AND PRIVACY REVIEW

Inspect all Group 1.2 code and relevant shared helpers.

Verify:
- No PDF is uploaded to a server.
- No document text or password is logged.
- No unsafe HTML rendering.
- No `eval`, `new Function`, or script execution.
- Embedded PDF JavaScript/actions are not executed by the application.
- External links/actions are not automatically followed.
- File names are sanitized for exports.
- PDF metadata is treated as untrusted input.
- Errors do not reveal document contents.
- No hidden analytics or network transmission of document content.
- No secrets or credentials are included in checkpoints or reports.

A static search alone is not enough. Inspect relevant data flows and imports.

# 17. TASK 16 — TEST QUALITY AND REGRESSION VERIFICATION

Independently inspect the actual test code in `scripts/verify-uvora.ts`.

Determine:
- What each of the 11 new Group 1.2 assertions actually tests.
- Whether assertions are meaningful and capable of failing when behaviour is broken.
- Whether tests use real PDF fixtures or only mock values.
- Whether generated output PDFs are reopened and inspected.
- Whether rotation, encrypted PDFs, Unicode, search, memory caps, cancellation, and cleanup are meaningfully covered.
- Whether the 760 other baseline assertions remain intact.
- Whether the single documented baseline capability-status adjustment is justified.

Run:
1. `npx tsx scripts/verify-uvora.ts`
2. `tsc --noEmit` or the existing equivalent.
3. The production Vite build.
4. Existing lint/test scripts where available.
5. Relevant focused probes for confirmed gaps.

Record actual exit codes and outputs.

Do not rewrite tests merely to preserve the reported count. If a test is incorrect, explain it and replace it with equivalent or stronger coverage.

# 18. TASK 17 — FIX CONFIRMED CRITICAL/HIGH ISSUES AND RE-VERIFY

First classify findings:
- Critical
- High
- Medium
- Low
- No issue

Only fix confirmed Critical or High issues directly affecting Group 1.2.

For every fix:
- Explain the defect.
- Identify exact file and function.
- Make the smallest safe correction.
- Add a regression test.
- Preserve unrelated behaviour.
- Re-run the relevant focused test.
- Re-run the full verification suite, TypeScript check, and production build.

Do not silently fix Medium/Low findings in this audit. List them for later prioritization.

If a Critical/High issue requires a new dependency, lockfile change, unrelated architecture change, or expansion into Group 1.3/1.4, stop and report it instead.

# 19. TASK 18 — FINAL ACCEPTANCE REPORT AND STOP

Produce one consolidated report with:
1. Overall verdict: Accepted, Accepted with limitations, or Not accepted.
2. Exact source files inspected.
3. Exact source files changed during the audit, if any.
4. Findings grouped by severity.
5. Evidence for each finding.
6. Exact corrective changes and regression tests.
7. Actual assertion count and comparison with the 761 baseline.
8. TypeScript result.
9. Production build result.
10. PDF worker and lazy-bundle verification.
11. PDF output-level verification performed.
12. Encrypted PDF test results.
13. Memory and cleanup findings.
14. Mobile/browser testing actually performed.
15. Known limitations.
16. Pre-audit checkpoint and manifest paths.
17. Confirmation that original Group 1.2 checkpoints remain preserved.
18. Confirmation that Groups 1.3 and 1.4 remain untouched.
19. Confirmation that no dependencies, lockfiles, Git, sync, commit, push, or deployment operations changed.

Then STOP. Do not begin Group 1.3. Wait for explicit approval.

# 20. ACCEPTANCE STANDARD

Group 1.2 may be accepted if:
- Both products exist and their dedicated routes work in the actual source.
- Core reader and organizer workflows are implemented.
- Original source PDFs remain unchanged.
- Output PDFs are valid and their page order/rotation is correct.
- Critical/High safety and data-integrity issues are resolved.
- Regression tests, TypeScript check, and production build pass.
- Memory limitations are honestly disclosed.
- No unrelated scope was changed.

A successful build alone is not acceptance. A large assertion count alone is not acceptance. The actual implementation and output behaviour must support the claims.

**Final authorization:** Audit Group 1.2 only. Correct confirmed Critical/High Group 1.2 issues only. Do not implement Group 1.3 or Group 1.4. Stop after the final report and await approval.
