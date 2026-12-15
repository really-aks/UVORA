/**
 * Pure deterministic PDF Organizer page model + non-destructive `pdf-lib` execution engine
 * for UVORA `file-pdf-organizer` (Group 1.2).
 *
 * Guarantees:
 * - Source PDF buffers are NEVER mutated; every operation produces a fresh PDF or ZIP output.
 * - Tracks original 0-based `sourcePageIndex` and `baseRotation` separately from display order.
 * - Normalizes 90° clockwise/counter-clockwise rotations accurately against existing PDF page rotations.
 * - Strictly validates 1-based page ranges (rejects empty, reversed, zero, out-of-range, or malformed syntax).
 * - Reuses Group 1.0 `buildMultiFileZip`, `computeExportSummary`, `sanitizeDownloadFilename`, `DeviceFileLimits`,
 *   `UvoraFileError`, `throwIfAborted`, and `yieldToMainThread`.
 */

import {
  type BuiltMultiFileZip,
  type DeviceFileLimits,
  type ExportSummary,
  UvoraFileError,
  buildExportFilename,
  buildMultiFileZip,
  computeExportSummary,
  createStructuredFileError,
  deduplicateEntryNames,
  formatFileBytes,
  getDeviceFileLimits,
  sanitizeDownloadFilename,
  throwIfAborted,
  yieldToMainThread,
} from '../core';
import { normalizePdfRotation, validatePdfInputPreRead } from './pdfDocumentEngine';

export type OrganizerQuarterTurn = 0 | 90 | 180 | 270;

export interface OrganizerSourceDocument {
  sourceDocId: string;
  fileName: string;
  sizeBytes: number;
  pageCount: number;
  /** Original 0-based PDF page rotations in degrees (0/90/180/270) */
  pageRotations: OrganizerQuarterTurn[];
  /** Original page dimensions in points */
  pageSizes: Array<{ widthPt: number; heightPt: number }>;
  /** Immutable original bytes (never mutated by organizer actions) */
  bytes: Uint8Array;
}

export interface OrganizerPageItem {
  /** Stable unique tile ID (stays constant across reorder/rotate/delete so selection remains stable) */
  id: string;
  sourceDocId: string;
  sourceFileName: string;
  /** 0-indexed page index inside the source PDF */
  sourcePageIndex: number;
  /** Existing rotation angle baked into the source PDF page */
  baseRotation: OrganizerQuarterTurn;
  /** Additional clockwise rotation applied by the user (0 | 90 | 180 | 270) */
  extraRotation: OrganizerQuarterTurn;
  /** Soft-delete flag (never alters source PDF; omitted from standard export until restored) */
  deleted: boolean;
}

export interface SplitRangeGroup {
  label: string;
  /** 0-indexed positions inside the current active working page list */
  activeIndices: number[];
}

export interface OrganizerExportResult {
  bytes: Uint8Array;
  blob: Blob;
  pageCount: number;
  sourceFileCount: number;
  selectedPageCount: number;
  operationLabel: string;
  summary: ExportSummary;
}

export interface OrganizerSplitOutputItem {
  fileName: string;
  label: string;
  pageCount: number;
  bytes: Uint8Array;
  blob: Blob;
}

export interface OrganizerSplitResult {
  parts: OrganizerSplitOutputItem[];
  zipBundle: BuiltMultiFileZip | null;
  totalOutputPages: number;
  operationLabel: string;
  summary: ExportSummary;
}

let organizerPageUid = 0;

/**
 * Computes exact effective rotation (0 | 90 | 180 | 270) from a page's existing PDF rotation
 * plus user-applied clockwise rotation delta without cumulative drift.
 */
export function computeEffectivePdfRotation(
  baseRotation: number,
  extraRotation: number
): OrganizerQuarterTurn {
  return normalizePdfRotation(baseRotation + extraRotation);
}

/**
 * Creates deterministic working page items for a loaded source PDF document.
 */
export function createOrganizerPagesForSource(
  source: Pick<
    OrganizerSourceDocument,
    'sourceDocId' | 'fileName' | 'pageCount' | 'pageRotations'
  >
): OrganizerPageItem[] {
  const items: OrganizerPageItem[] = [];
  for (let i = 0; i < source.pageCount; i += 1) {
    items.push({
      id: `${source.sourceDocId}-p${i}-${++organizerPageUid}`,
      sourceDocId: source.sourceDocId,
      sourceFileName: source.fileName,
      sourcePageIndex: i,
      baseRotation: normalizePdfRotation(source.pageRotations[i] ?? 0),
      extraRotation: 0,
      deleted: false,
    });
  }
  return items;
}

/**
 * Reorders one page item from `fromIndex` to `toIndex`, returning a new array.
 * Leaves invalid or no-op moves unchanged so selection and references stay valid.
 */
export function reorderOrganizerPages(
  pages: readonly OrganizerPageItem[],
  fromIndex: number,
  toIndex: number
): OrganizerPageItem[] {
  if (
    fromIndex < 0 ||
    fromIndex >= pages.length ||
    toIndex < 0 ||
    toIndex >= pages.length ||
    fromIndex === toIndex
  ) {
    return [...pages];
  }
  const next = [...pages];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Moves a page item by ID earlier, later, to first, or to last.
 */
export function moveOrganizerPageById(
  pages: readonly OrganizerPageItem[],
  pageId: string,
  direction: 'earlier' | 'later' | 'first' | 'last'
): OrganizerPageItem[] {
  const idx = pages.findIndex((p) => p.id === pageId);
  if (idx === -1) return [...pages];
  if (direction === 'earlier') return reorderOrganizerPages(pages, idx, Math.max(0, idx - 1));
  if (direction === 'later') {
    return reorderOrganizerPages(pages, idx, Math.min(pages.length - 1, idx + 1));
  }
  if (direction === 'first') return reorderOrganizerPages(pages, idx, 0);
  return reorderOrganizerPages(pages, idx, pages.length - 1);
}

/**
 * Rotates all pages whose IDs are in `selectedIds` by `deltaDegrees` (default +90° clockwise).
 */
export function rotateOrganizerPages(
  pages: readonly OrganizerPageItem[],
  selectedIds: ReadonlySet<string>,
  deltaDegrees: 90 | -90 | 180 = 90
): OrganizerPageItem[] {
  if (selectedIds.size === 0) return [...pages];
  return pages.map((item) =>
    selectedIds.has(item.id)
      ? { ...item, extraRotation: normalizePdfRotation(item.extraRotation + deltaDegrees) }
      : item
  );
}

/**
 * Marks selected pages as soft-deleted (omitted from output PDF, source untouched).
 */
export function softDeleteOrganizerPages(
  pages: readonly OrganizerPageItem[],
  selectedIds: ReadonlySet<string>
): OrganizerPageItem[] {
  if (selectedIds.size === 0) return [...pages];
  return pages.map((item) =>
    selectedIds.has(item.id) ? { ...item, deleted: true } : item
  );
}

/**
 * Toggles soft-delete on a single page item.
 */
export function toggleDeleteOrganizerPage(
  pages: readonly OrganizerPageItem[],
  pageId: string
): OrganizerPageItem[] {
  return pages.map((item) =>
    item.id === pageId ? { ...item, deleted: !item.deleted } : item
  );
}

/**
 * Restores all soft-deleted pages.
 */
export function restoreAllOrganizerPages(
  pages: readonly OrganizerPageItem[]
): OrganizerPageItem[] {
  return pages.map((item) => (item.deleted ? { ...item, deleted: false } : item));
}

/**
 * Selection helpers that keep selection IDs strictly scoped to existing non-deleted pages.
 */
export function selectAllActiveOrganizerPages(pages: readonly OrganizerPageItem[]): Set<string> {
  return new Set(pages.filter((p) => !p.deleted).map((p) => p.id));
}

export function clearOrganizerSelection(): Set<string> {
  return new Set<string>();
}

export function pruneOrganizerSelection(
  pages: readonly OrganizerPageItem[],
  selectedIds: ReadonlySet<string>
): Set<string> {
  const valid = new Set(pages.filter((p) => !p.deleted).map((p) => p.id));
  const next = new Set<string>();
  for (const id of selectedIds) {
    if (valid.has(id)) next.add(id);
  }
  return next;
}

/**
 * Strictly validates a 1-based single page range expression like "1-3, 5, 7-8".
 * Unlike lenient parsers, explicitly REJECTS reversed ranges (e.g. "4-2"), zero,
 * negative numbers, duplicate tokens inside a single extraction, or out-of-range pages.
 */
export function parseStrictOrganizerRange(
  expr: string,
  activePageCount: number
): { ok: true; indices: number[] } | { ok: false; error: string } {
  const trimmed = expr.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Enter at least one 1-based page number or range (for example: 1-3, 5).',
    };
  }
  if (activePageCount <= 0) {
    return { ok: false, error: 'There are no active pages available to split or extract.' };
  }

  const rawTokens = trimmed.split(',');
  const seen = new Set<number>();
  const indices: number[] = [];

  for (const rawToken of rawTokens) {
    const token = rawToken.trim();
    if (!token) {
      return {
        ok: false,
        error: 'Remove trailing or empty commas from the page range expression.',
      };
    }

    if (/^\d+$/.test(token)) {
      const pageNum = Number.parseInt(token, 10);
      if (pageNum < 1 || pageNum > activePageCount) {
        return {
          ok: false,
          error: `Page ${pageNum} is out of range (active document has 1–${activePageCount}).`,
        };
      }
      const zeroIdx = pageNum - 1;
      if (seen.has(zeroIdx)) {
        return {
          ok: false,
          error: `Page ${pageNum} is listed more than once in this range. Remove duplicate page numbers.`,
        };
      }
      seen.add(zeroIdx);
      indices.push(zeroIdx);
      continue;
    }

    const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(token);
    if (!rangeMatch) {
      return {
        ok: false,
        error: `Invalid range "${token}". Use positive 1-based numbers and hyphens like "1-3, 5".`,
      };
    }

    const start = Number.parseInt(rangeMatch[1], 10);
    const end = Number.parseInt(rangeMatch[2], 10);

    if (start < 1 || end < 1 || start > activePageCount || end > activePageCount) {
      return {
        ok: false,
        error: `Range "${token}" is out of bounds (valid pages: 1–${activePageCount}).`,
      };
    }

    if (start > end) {
      return {
        ok: false,
        error: `Reversed range "${token}" is not allowed. Write ascending ranges such as "${end}-${start}".`,
      };
    }

    for (let p = start; p <= end; p += 1) {
      const zeroIdx = p - 1;
      if (seen.has(zeroIdx)) {
        return {
          ok: false,
          error: `Page ${p} appears more than once in "${trimmed}". Use non-overlapping ranges within a single PDF output.`,
        };
      }
      seen.add(zeroIdx);
      indices.push(zeroIdx);
    }
  }

  if (indices.length === 0) {
    return { ok: false, error: 'No pages matched that range.' };
  }

  return { ok: true, indices };
}

/**
 * Parses multi-part split expressions separated by semicolons or newlines
 * (e.g. `"1-2; 3-4; 5"` → 3 separate output PDFs) OR a single range (`"1-3"` → 1 output PDF).
 */
export function parseOrganizerSplitGroups(
  expr: string,
  activePageCount: number
): { ok: true; groups: SplitRangeGroup[] } | { ok: false; error: string } {
  const trimmed = expr.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Enter one or more 1-based ranges separated by semicolons (e.g. "1-2; 3-4").',
    };
  }

  const rawSegments = trimmed.split(/[;\n]+/).map((s) => s.trim());
  if (rawSegments.some((s) => s.length === 0)) {
    return {
      ok: false,
      error: 'Remove empty split segments between semicolons.',
    };
  }

  const groups: SplitRangeGroup[] = [];
  for (const segment of rawSegments) {
    const parsed = parseStrictOrganizerRange(segment, activePageCount);
    if (!parsed.ok) {
      return parsed;
    }
    groups.push({
      label: segment,
      activeIndices: parsed.indices,
    });
  }

  return { ok: true, groups };
}

/**
 * Builds deterministic fixed-size split groups (e.g., every 2 pages of a 5-page PDF → [1-2, 3-4, 5]).
 */
export function buildFixedIntervalSplitGroups(
  activePageCount: number,
  pagesPerFile: number
): { ok: true; groups: SplitRangeGroup[] } | { ok: false; error: string } {
  if (activePageCount <= 0) {
    return { ok: false, error: 'There are no active pages to split.' };
  }
  const chunk = Math.floor(pagesPerFile);
  if (!Number.isFinite(chunk) || chunk < 1 || chunk > activePageCount) {
    return {
      ok: false,
      error: `Pages per split file must be between 1 and ${activePageCount}.`,
    };
  }

  const groups: SplitRangeGroup[] = [];
  for (let start = 0; start < activePageCount; start += chunk) {
    const end = Math.min(activePageCount - 1, start + chunk - 1);
    const activeIndices: number[] = [];
    for (let i = start; i <= end; i += 1) {
      activeIndices.push(i);
    }
    groups.push({
      label: start === end ? `p${start + 1}` : `p${start + 1}-${end + 1}`,
      activeIndices,
    });
  }

  return { ok: true, groups };
}

function mapPdfLibError(err: unknown, fileName: string): UvoraFileError {
  if (err instanceof UvoraFileError) return err;
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();

  if (lower.includes('encrypted') || lower.includes('password')) {
    return new UvoraFileError(
      createStructuredFileError(
        'ENCRYPTED_FILE',
        `"${fileName}" is encrypted or password-protected and cannot be reorganized in V1.`,
        {
          title: 'Encrypted PDF cannot be reorganized',
          recoveryHint:
            'Unlock the PDF first, or open it in PDF Viewer & Reader for read-only password viewing.',
        }
      )
    );
  }

  if (lower.includes('abort') || lower.includes('cancel')) {
    return new UvoraFileError(
      createStructuredFileError('CANCELLED', `Cancelled processing "${fileName}".`)
    );
  }

  return new UvoraFileError(
    createStructuredFileError(
      'CORRUPT_INPUT',
      `"${fileName}" could not be parsed for PDF page organization (${msg || 'malformed PDF structure'}).`
    )
  );
}

let sourceDocSeq = 0;

/**
 * Validates and inspects an unencrypted PDF into an immutable `OrganizerSourceDocument`.
 * Rejects empty, oversized, spoofed, malformed, and encrypted PDFs cleanly before mutation.
 */
export async function loadOrganizerPdfSource(
  source: Blob | Uint8Array | ArrayBuffer,
  fileName: string,
  options: {
    limits?: Readonly<DeviceFileLimits>;
    signal?: AbortSignal;
    sourceDocId?: string;
  } = {}
): Promise<OrganizerSourceDocument> {
  const limits = options.limits ?? getDeviceFileLimits();
  throwIfAborted(options.signal, `Validating "${fileName}"`);
  await validatePdfInputPreRead(source, fileName, limits);
  throwIfAborted(options.signal, `Reading "${fileName}"`);

  let bytes: Uint8Array;
  const maybeBlob = source as unknown as Partial<Blob>;
  if (
    source instanceof Blob ||
    (typeof source === 'object' &&
      source !== null &&
      typeof maybeBlob.arrayBuffer === 'function')
  ) {
    bytes = new Uint8Array(await maybeBlob.arrayBuffer!());
  } else if (source instanceof Uint8Array) {
    bytes = new Uint8Array(source.slice(0));
  } else {
    bytes = new Uint8Array(source.slice(0));
  }

  throwIfAborted(options.signal, `Parsing "${fileName}"`);

  const { PDFDocument } = await import('pdf-lib');
  let pageCount = 0;
  const pageRotations: OrganizerQuarterTurn[] = [];
  const pageSizes: Array<{ widthPt: number; heightPt: number }> = [];

  try {
    const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: false });
    const pages = pdfDoc.getPages();
    pageCount = pages.length;

    if (pageCount === 0) {
      throw new UvoraFileError(
        createStructuredFileError('CORRUPT_INPUT', `"${fileName}" contains 0 pages.`)
      );
    }

    for (const page of pages) {
      pageRotations.push(normalizePdfRotation(page.getRotation().angle));
      const { width, height } = page.getSize();
      pageSizes.push({
        widthPt: Math.round(width),
        heightPt: Math.round(height),
      });
    }
  } catch (err) {
    throw mapPdfLibError(err, fileName);
  }

  return {
    sourceDocId: options.sourceDocId ?? `pdf-src-${++sourceDocSeq}`,
    fileName,
    sizeBytes: bytes.byteLength,
    pageCount,
    pageRotations,
    pageSizes,
    bytes,
  };
}

/**
 * Exports a brand-new PDF from an ordered list of `OrganizerPageItem`s across 1 or more source PDFs.
 * Never modifies source buffers. Enforces memory limits, honors `AbortSignal`, and reports real progress.
 */
export async function buildOrganizedPdf(
  sourcesById: ReadonlyMap<string, OrganizerSourceDocument>,
  pageItems: readonly OrganizerPageItem[],
  options: {
    outputFileName: string;
    operationLabel?: string;
    limits?: Readonly<DeviceFileLimits>;
    signal?: AbortSignal;
    onProgress?: (completed: number, total: number, stageLabel: string) => void;
  }
): Promise<OrganizerExportResult> {
  const limits = options.limits ?? getDeviceFileLimits();
  throwIfAborted(options.signal, 'Preparing PDF export');

  const activeItems = pageItems.filter((item) => !item.deleted);
  if (activeItems.length === 0) {
    throw new UvoraFileError(
      createStructuredFileError(
        'EMPTY_FILE',
        'At least one active page is required to export a PDF.'
      )
    );
  }

  // Validate source references & combined batch memory ceiling
  const referencedSourceIds = new Set<string>();
  let totalSourceBytes = 0;
  for (const item of activeItems) {
    const src = sourcesById.get(item.sourceDocId);
    if (!src) {
      throw new UvoraFileError(
        createStructuredFileError(
          'CORRUPT_INPUT',
          `Source document for page "${item.sourceFileName}" is no longer loaded.`
        )
      );
    }
    if (item.sourcePageIndex < 0 || item.sourcePageIndex >= src.pageCount) {
      throw new UvoraFileError(
        createStructuredFileError(
          'CORRUPT_INPUT',
          `Invalid page reference ${item.sourcePageIndex + 1} in "${src.fileName}".`
        )
      );
    }
    if (!referencedSourceIds.has(src.sourceDocId)) {
      referencedSourceIds.add(src.sourceDocId);
      totalSourceBytes += src.sizeBytes;
    }
  }

  if (totalSourceBytes > limits.totalBatchLimitBytes) {
    throw new UvoraFileError(
      createStructuredFileError(
        'BATCH_LIMIT_EXCEEDED',
        `Combined source PDFs (${formatFileBytes(totalSourceBytes)}) exceed the ${formatFileBytes(limits.totalBatchLimitBytes)} ${limits.tier} memory limit.`
      )
    );
  }

  const { PDFDocument, degrees } = await import('pdf-lib');
  throwIfAborted(options.signal, 'Loading PDF engine');

  // Load each referenced source document once for this export pass
  const loadedDocs = new Map<string, Awaited<ReturnType<typeof PDFDocument.load>>>();
  const totalSteps = activeItems.length + 1;

  for (const sourceId of referencedSourceIds) {
    throwIfAborted(options.signal, 'Loading source PDFs');
    const src = sourcesById.get(sourceId)!;
    try {
      const loaded = await PDFDocument.load(src.bytes, { ignoreEncryption: false });
      loadedDocs.set(sourceId, loaded);
    } catch (err) {
      throw mapPdfLibError(err, src.fileName);
    }
  }

  const outDoc = await PDFDocument.create();

  for (let i = 0; i < activeItems.length; i += 1) {
    throwIfAborted(options.signal, `Copying page ${i + 1} of ${activeItems.length}`);
    const item = activeItems[i];
    const srcDoc = loadedDocs.get(item.sourceDocId)!;
    const [copiedPage] = await outDoc.copyPages(srcDoc, [item.sourcePageIndex]);

    if (item.extraRotation !== 0) {
      const existingAngle = copiedPage.getRotation().angle;
      const nextAngle = computeEffectivePdfRotation(existingAngle, item.extraRotation);
      copiedPage.setRotation(degrees(nextAngle));
    }

    outDoc.addPage(copiedPage);
    options.onProgress?.(
      i + 1,
      totalSteps,
      `Assembling page ${i + 1} of ${activeItems.length}…`
    );

    if ((i + 1) % 5 === 0) {
      await yieldToMainThread();
    }
  }

  throwIfAborted(options.signal, 'Serializing output PDF');
  options.onProgress?.(activeItems.length, totalSteps, 'Building final PDF file…');

  const bytes = await outDoc.save();
  throwIfAborted(options.signal, 'Finalizing output PDF');

  const trimmedOutputName = options.outputFileName.trim();
  const ensuredName = !trimmedOutputName
    ? 'organized.pdf'
    : trimmedOutputName.toLowerCase().endsWith('.pdf')
      ? trimmedOutputName
      : `${trimmedOutputName}.pdf`;
  const safeName = sanitizeDownloadFilename(ensuredName, 'organized.pdf');

  const blob = new Blob(
    [bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer],
    { type: 'application/pdf' }
  );

  options.onProgress?.(totalSteps, totalSteps, 'PDF ready to download');

  const summary = computeExportSummary({
    fileName: safeName,
    outputBytes: bytes.byteLength,
    sourceBytes: referencedSourceIds.size === 1 ? totalSourceBytes : null,
  });

  return {
    bytes,
    blob,
    pageCount: activeItems.length,
    sourceFileCount: referencedSourceIds.size,
    selectedPageCount: activeItems.length,
    operationLabel:
      options.operationLabel ??
      (referencedSourceIds.size > 1
        ? `Merged & organized ${referencedSourceIds.size} PDFs`
        : 'Organized PDF copy'),
    summary,
  };
}

/**
 * Splits active pages into 1 or more separate PDFs according to validated `SplitRangeGroup[]`.
 * When ≥2 parts are generated, also bundles them into a clean `.zip` via Group 1.0 `buildMultiFileZip`.
 */
export async function splitOrganizedPdfIntoParts(
  sourcesById: ReadonlyMap<string, OrganizerSourceDocument>,
  activePages: readonly OrganizerPageItem[],
  groups: readonly SplitRangeGroup[],
  options: {
    baseFileName: string;
    limits?: Readonly<DeviceFileLimits>;
    signal?: AbortSignal;
    onProgress?: (completed: number, total: number, stageLabel: string) => void;
  }
): Promise<OrganizerSplitResult> {
  const limits = options.limits ?? getDeviceFileLimits();
  throwIfAborted(options.signal, 'Preparing PDF split');

  const nonDeleted = activePages.filter((p) => !p.deleted);
  if (nonDeleted.length === 0 || groups.length === 0) {
    throw new UvoraFileError(
      createStructuredFileError('EMPTY_FILE', 'No valid pages or split ranges provided.')
    );
  }

  const rawPartNames = groups.map((group, idx) =>
    buildExportFilename(options.baseFileName, `part-${idx + 1}-${group.label}`, 'pdf')
  );
  const dedupedNames = deduplicateEntryNames(rawPartNames);

  const parts: OrganizerSplitOutputItem[] = [];
  let totalOutputPages = 0;

  for (let i = 0; i < groups.length; i += 1) {
    throwIfAborted(options.signal, `Splitting part ${i + 1} of ${groups.length}`);
    const group = groups[i];
    const groupPages = group.activeIndices.map((idx) => {
      const target = nonDeleted[idx];
      if (!target) {
        throw new UvoraFileError(
          createStructuredFileError(
            'CORRUPT_INPUT',
            `Split range "${group.label}" references an unavailable page (${idx + 1}).`
          )
        );
      }
      return target;
    });

    options.onProgress?.(
      i,
      groups.length + (groups.length > 1 ? 1 : 0),
      `Creating split PDF ${i + 1} of ${groups.length} (${group.label})…`
    );

    const built = await buildOrganizedPdf(sourcesById, groupPages, {
      outputFileName: dedupedNames[i],
      operationLabel: `Split part ${i + 1} (${group.label})`,
      limits,
      signal: options.signal,
    });

    parts.push({
      fileName: built.summary.fileName,
      label: group.label,
      pageCount: built.pageCount,
      bytes: built.bytes,
      blob: built.blob,
    });
    totalOutputPages += built.pageCount;
    await yieldToMainThread();
  }

  let zipBundle: BuiltMultiFileZip | null = null;
  if (parts.length > 1) {
    throwIfAborted(options.signal, 'Packaging split PDFs into ZIP');
    options.onProgress?.(
      groups.length,
      groups.length + 1,
      `Packaging ${parts.length} split PDFs into ZIP…`
    );
    const zipName = buildExportFilename(options.baseFileName, 'split-pages', 'zip');
    zipBundle = await buildMultiFileZip(
      parts.map((part) => ({ name: part.fileName, data: part.bytes })),
      {
        archiveFileName: zipName,
        compressionLevel: 0, // PDFs are already compressed; STORE saves mobile CPU & RAM
        signal: options.signal,
      }
    );
  }

  options.onProgress?.(
    groups.length + (groups.length > 1 ? 1 : 0),
    groups.length + (groups.length > 1 ? 1 : 0),
    'Split complete'
  );

  const summary =
    zipBundle?.summary ??
    computeExportSummary({
      fileName: parts[0].fileName,
      outputBytes: parts[0].bytes.byteLength,
    });

  return {
    parts,
    zipBundle,
    totalOutputPages,
    operationLabel:
      parts.length === 1
        ? `Extracted range (${groups[0].label}) into 1 PDF`
        : `Split into ${parts.length} PDF files (${totalOutputPages} total pages)`,
    summary,
  };
}

/**
 * Merges an ordered list of validated `OrganizerSourceDocument`s into one combined PDF,
 * preserving user input order and handling 1-file merge honestly.
 */
export async function mergeOrganizerPdfSources(
  orderedSources: readonly OrganizerSourceDocument[],
  options: {
    outputFileName: string;
    limits?: Readonly<DeviceFileLimits>;
    signal?: AbortSignal;
    onProgress?: (completed: number, total: number, stageLabel: string) => void;
  }
): Promise<OrganizerExportResult> {
  if (orderedSources.length === 0) {
    throw new UvoraFileError(
      createStructuredFileError('EMPTY_FILE', 'Add at least one PDF file to merge.')
    );
  }

  const sourcesById = new Map<string, OrganizerSourceDocument>();
  const allPages: OrganizerPageItem[] = [];

  for (const src of orderedSources) {
    sourcesById.set(src.sourceDocId, src);
    allPages.push(...createOrganizerPagesForSource(src));
  }

  const operationLabel =
    orderedSources.length === 1
      ? `Single-file PDF copy (${orderedSources[0].fileName} — add 2+ files to merge multiple PDFs)`
      : `Merged ${orderedSources.length} PDFs in chosen order`;

  return buildOrganizedPdf(sourcesById, allPages, {
    outputFileName: options.outputFileName,
    operationLabel,
    limits: options.limits,
    signal: options.signal,
    onProgress: options.onProgress,
  });
}
