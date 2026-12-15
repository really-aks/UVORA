/**
 * Pure, browser-local PDF Conversion Engine for UVORA `file-pdf-convert` (Group 1.3):
 *  1. Images → PDF (PNG, JPEG, WebP magic-byte verified; A4 / US Letter / Fit-to-Image;
 *     Auto / Portrait / Landscape; margins; reorder & rotate).
 *  2. PDF → Images (PNG / JPEG at 1× / 1.5× / 2×; page-range filter; strict sequential
 *     single-canvas rasterization; device-tier page ceilings; single or ZIP export).
 *  3. Plain Text / Markdown → Clean Paginated PDF (UTF-8 via lazy `@pdf-lib/fontkit` +
 *     local `NotoSans-Regular.ttf` subset embedding; strict unsupported-glyph reporting).
 *
 * Security, Privacy & Memory Guarantees:
 * - 100% browser-local RAM-only processing; zero uploads, zero external CDN requests.
 * - Magic-byte verification before decoding any PDF or image input.
 * - Caps canvas dimensions at `limits.maxCanvasEdgePx` (4096×4096) and zeros offscreen
 *   canvases immediately after `toBlob` to prevent Android/iOS GPU OOM crashes.
 * - Never performs OCR or claims PDF→Word/Excel/PowerPoint conversion.
 */

import {
  type BuiltMultiFileZip,
  type DeviceFileLimits,
  type ExportSummary,
  type StructuredFileError,
  UvoraFileError,
  buildExportFilename,
  buildMultiFileZip,
  computeExportSummary,
  createStructuredFileError,
  formatFileBytes,
  getDeviceFileLimits,
  inspectMagicBytesSync,
  sanitizeDownloadFilename,
  sanitizeZipEntryName,
  throwIfAborted,
  yieldToMainThread,
} from '../core';
import {
  loadPdfDocumentSession,
  validatePdfInputPreRead,
} from './pdfDocumentEngine';
import {
  type PdfQuarterRotation,
  normalizeQuarterRotation,
} from './pdfGeometryEngine';
import { parseStrictOrganizerRange } from './pdfOrganizerEngine';
import { embedLocalUnicodeFont } from './pdfUnicodeFont';

export const MAX_IMAGES_TO_PDF_COUNT = 30;
export const MAX_TEXT_TO_PDF_BYTES = 500 * 1024; // 500 KB per §7.6

export const PDF_PAGE_SIZES = Object.freeze({
  a4: { widthPt: 595.28, heightPt: 841.89, label: 'A4 (210 × 297 mm)' },
  letter: { widthPt: 612, heightPt: 792, label: 'US Letter (8.5 × 11 in)' },
});

export type ImagesToPdfPageSize = 'fit-image' | 'a4' | 'letter';
export type ImagesToPdfOrientation = 'auto' | 'portrait' | 'landscape';
export type ImagesToPdfMargin = 'none' | 'small' | 'standard';

export interface ImageToPdfInputItem {
  id: string;
  fileName: string;
  bytes: Uint8Array;
  rotation?: PdfQuarterRotation;
}

export interface ImagesToPdfRequest {
  images: readonly ImageToPdfInputItem[];
  pageSize: ImagesToPdfPageSize;
  orientation: ImagesToPdfOrientation;
  margin: ImagesToPdfMargin;
  outputFileName?: string;
  limits?: Readonly<DeviceFileLimits>;
  signal?: AbortSignal;
  onProgress?: (completed: number, total: number, stageLabel: string) => void;
  /** Optional WebP→PNG transcoder override (defaults to bounded browser Offscreen/HTMLCanvas) */
  transcodeWebpToPng?: (
    webpBytes: Uint8Array,
    maxEdgePx: number
  ) => Promise<Uint8Array>;
}

export interface ImagesToPdfResult {
  bytes: Uint8Array;
  blob: Blob;
  pageCount: number;
  sourceTotalBytes: number;
  transcodedWebpCount: number;
  summary: ExportSummary;
}

export type PdfImageExportFormat = 'png' | 'jpeg';
export type PdfImageExportScale = 1 | 1.5 | 2;

export interface PdfToImagesRequest {
  sourceBytes: Uint8Array;
  sourceFileName: string;
  format: PdfImageExportFormat;
  scale: PdfImageExportScale;
  /** 0.5 – 0.98 (used only when format === 'jpeg') */
  jpegQuality?: number;
  /** Optional 1-based page range string such as "1-5, 8"; empty means all pages */
  pageRangeExpression?: string;
  /** Password if the source PDF requires one to render */
  password?: string;
  /** Whether to bundle multi-page output into a single ZIP archive (defaults to true only when >1 image) */
  buildZip?: boolean;
  limits?: Readonly<DeviceFileLimits>;
  signal?: AbortSignal;
  onProgress?: (completed: number, total: number, stageLabel: string) => void;
  /** Optional page rasterizer override for deterministic headless verification */
  rasterizePageOverride?: (params: {
    pageIndex: number;
    pageNumber: number;
    scale: PdfImageExportScale;
    format: PdfImageExportFormat;
    jpegQuality: number;
  }) => Promise<{ bytes: Uint8Array; widthPx: number; heightPx: number }>;
}

export interface PdfExportedImageItem {
  pageNumber: number; // 1-based
  fileName: string;
  mimeType: 'image/png' | 'image/jpeg';
  widthPx: number;
  heightPx: number;
  bytes: Uint8Array;
  blob: Blob;
}

export interface PdfToImagesResult {
  images: PdfExportedImageItem[];
  zipBundle: BuiltMultiFileZip | null;
  totalSourcePages: number;
  exportedPageCount: number;
  summary: ExportSummary;
}

export type TextToPdfMode = 'plain' | 'markdown';
export type TextToPdfPageSize = 'a4' | 'letter';
export type TextToPdfMargin = 'small' | 'standard' | 'wide';

export interface TextToPdfRequest {
  text: string;
  mode: TextToPdfMode;
  pageSize: TextToPdfPageSize;
  margin: TextToPdfMargin;
  fontSizePt?: number;
  documentTitle?: string;
  includePageNumbers?: boolean;
  outputFileName?: string;
  signal?: AbortSignal;
  onProgress?: (completed: number, total: number, stageLabel: string) => void;
  /** Optional local font bytes override for deterministic testing */
  fontBytesOverride?: Uint8Array;
}

export interface TextToPdfResult {
  bytes: Uint8Array;
  blob: Blob;
  pageCount: number;
  lineCount: number;
  embeddedFontFamily: string;
  usedSubsetEmbedding: boolean;
  summary: ExportSummary;
}

/**
 * Pure helper to reorder an image queue cleanly without mutating the input array.
 */
export function reorderImageQueue<T>(
  items: readonly T[],
  fromIndex: number,
  toIndex: number
): T[] {
  if (
    fromIndex < 0 ||
    fromIndex >= items.length ||
    toIndex < 0 ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Returns true when PDF-to-image output should be packaged into a ZIP archive.
 * Single-page exports download the image directly; multi-page exports bundle as ZIP.
 */
export function shouldBundlePdfImagesAsZip(
  exportedPageCount: number,
  explicitBuildZip?: boolean
): boolean {
  return explicitBuildZip ?? exportedPageCount > 1;
}

/**
 * Validates a `.txt` / `.md` file's byte size BEFORE calling `file.text()`.
 * Returns a structured `SIZE_EXCEEDED` error when the input exceeds `maxBytes` (default 500 KB).
 */
export function validateTextFilePreRead(
  file: { readonly name: string; readonly size: number },
  maxBytes: number = MAX_TEXT_TO_PDF_BYTES
): StructuredFileError | null {
  const sizeBytes = Number.isFinite(file.size) && file.size >= 0 ? file.size : 0;
  if (sizeBytes > maxBytes) {
    return createStructuredFileError(
      'SIZE_EXCEEDED',
      `"${file.name || 'document.txt'}" (${formatFileBytes(sizeBytes)}) exceeds the ${formatFileBytes(maxBytes)} text/Markdown PDF limit.`,
      {
        title: 'Text file exceeds 500 KB limit',
        recoveryHint: `Split the text into smaller files under ${formatFileBytes(maxBytes)} before converting to PDF.`,
      }
    );
  }
  return null;
}

export interface PreReadImageFileLike {
  readonly name: string;
  readonly size: number;
  arrayBuffer: () => Promise<ArrayBuffer>;
}

export interface PreReadImageBatchValidationOptions {
  existingCount?: number;
  existingTotalBytes?: number;
  limits?: Readonly<DeviceFileLimits>;
}

export interface PreReadImageBatchValidationResult<T extends PreReadImageFileLike> {
  accepted: T[];
  rejected: Array<{ file: T; error: StructuredFileError }>;
  firstError: StructuredFileError | null;
  projectedTotalCount: number;
  projectedTotalBytes: number;
}

/**
 * Pure pre-read validator for Images → PDF intake.
 * Checks empty files, max image count, single-file hard limit, and cumulative batch limit
 * strictly from `file.size` BEFORE any `file.arrayBuffer()` read occurs.
 */
export function validateImageFilesPreRead<T extends PreReadImageFileLike>(
  files: readonly T[],
  options: PreReadImageBatchValidationOptions = {}
): PreReadImageBatchValidationResult<T> {
  const limits = options.limits ?? getDeviceFileLimits();
  let runningCount = Math.max(0, options.existingCount ?? 0);
  let runningBytes = Math.max(0, options.existingTotalBytes ?? 0);

  const accepted: T[] = [];
  const rejected: Array<{ file: T; error: StructuredFileError }> = [];

  for (const file of files) {
    const fileName = file.name || 'image';
    const sizeBytes = Number.isFinite(file.size) && file.size >= 0 ? file.size : 0;

    if (sizeBytes === 0) {
      rejected.push({
        file,
        error: createStructuredFileError(
          'EMPTY_FILE',
          `Image "${fileName}" is empty (0 bytes) and was skipped before reading.`
        ),
      });
      continue;
    }

    if (runningCount >= MAX_IMAGES_TO_PDF_COUNT) {
      rejected.push({
        file,
        error: createStructuredFileError(
          'BATCH_LIMIT_EXCEEDED',
          `"${fileName}" was skipped because up to ${MAX_IMAGES_TO_PDF_COUNT} images can be combined in one PDF batch.`
        ),
      });
      continue;
    }

    if (sizeBytes > limits.standardHardLimitBytes) {
      rejected.push({
        file,
        error: createStructuredFileError(
          'SIZE_EXCEEDED',
          `Image "${fileName}" (${formatFileBytes(sizeBytes)}) exceeds the ${limits.tier} single-file limit of ${formatFileBytes(limits.standardHardLimitBytes)} and was rejected before reading.`
        ),
      });
      continue;
    }

    if (runningBytes + sizeBytes > limits.totalBatchLimitBytes) {
      rejected.push({
        file,
        error: createStructuredFileError(
          'BATCH_LIMIT_EXCEEDED',
          `Adding "${fileName}" (${formatFileBytes(sizeBytes)}) would exceed the ${limits.tier} combined batch limit of ${formatFileBytes(limits.totalBatchLimitBytes)} and was rejected before reading.`
        ),
      });
      continue;
    }

    accepted.push(file);
    runningCount += 1;
    runningBytes += sizeBytes;
  }

  return {
    accepted,
    rejected,
    firstError: rejected[0]?.error ?? null,
    projectedTotalCount: runningCount,
    projectedTotalBytes: runningBytes,
  };
}

/**
 * Validates selected image files against single-file and cumulative batch limits BEFORE calling
 * `file.arrayBuffer()`. Oversized or over-batch files are rejected without reading their bytes.
 */
export async function validateAndReadImageFilesPreRead<T extends PreReadImageFileLike>(
  files: readonly T[],
  options: PreReadImageBatchValidationOptions = {}
): Promise<{
  loaded: Array<{ fileName: string; bytes: Uint8Array }>;
  rejectedError: StructuredFileError | null;
  rejectedCount: number;
}> {
  const preCheck = validateImageFilesPreRead(files, options);
  const loaded: Array<{ fileName: string; bytes: Uint8Array }> = [];

  for (const file of preCheck.accepted) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    loaded.push({ fileName: file.name, bytes });
  }

  return {
    loaded,
    rejectedError: preCheck.firstError,
    rejectedCount: preCheck.rejected.length,
  };
}

/**
 * Resolves the device-aware maximum page cap for PDF → Images based on chosen raster scale.
 */
export function getPdfToImagesPageCap(
  scale: PdfImageExportScale,
  limits: Readonly<DeviceFileLimits> = getDeviceFileLimits()
): number {
  return scale > 1.25
    ? limits.maxPdfImageExportPagesHighDpi
    : limits.maxPdfImageExportPagesStandardDpi;
}

/**
 * Resolves exact 0-based page indices for PDF → Images and enforces device-tier page caps
 * before any heavy rasterization starts.
 */
export function resolveAndValidatePdfImagePageIndices(
  totalPages: number,
  pageRangeExpression: string | undefined,
  scale: PdfImageExportScale,
  limits: Readonly<DeviceFileLimits> = getDeviceFileLimits()
): number[] {
  if (totalPages <= 0) {
    throw new UvoraFileError(
      createStructuredFileError('CORRUPT_INPUT', 'PDF contains 0 renderable pages.')
    );
  }

  let indices: number[];
  const trimmed = pageRangeExpression?.trim() ?? '';
  if (!trimmed) {
    indices = Array.from({ length: totalPages }, (_, i) => i);
  } else {
    const parsed = parseStrictOrganizerRange(trimmed, totalPages);
    if (!parsed.ok) {
      throw new UvoraFileError(
        createStructuredFileError('UNSUPPORTED_FORMAT', parsed.error, {
          title: 'Invalid page range',
          recoveryHint: `Enter 1-based page numbers or ranges within 1–${totalPages} (for example: "1-3, 5").`,
        })
      );
    }
    indices = parsed.indices;
  }

  const maxAllowed = getPdfToImagesPageCap(scale, limits);
  if (indices.length > maxAllowed) {
    throw new UvoraFileError(
      createStructuredFileError(
        'MEMORY_LIMIT',
        `Selected ${indices.length} pages at ${scale}× scale exceeds the ${limits.tier} safety cap of ${maxAllowed} pages per batch.`,
        {
          title: 'Page export limit exceeded for this device',
          recoveryHint:
            scale > 1
              ? `Narrow your page range (e.g., "1-${maxAllowed}") or lower the export scale to 1× (up to ${limits.maxPdfImageExportPagesStandardDpi} pages).`
              : `Export in smaller page ranges (up to ${maxAllowed} pages at a time) so your browser stays responsive.`,
        }
      )
    );
  }

  return indices;
}

function getMarginPoints(margin: ImagesToPdfMargin): number {
  switch (margin) {
    case 'none':
      return 0;
    case 'small':
      return 18;
    case 'standard':
    default:
      return 36;
  }
}

/**
 * Browser-local WebP → PNG transcoding via bounded offscreen `<canvas>` (max 4096×4096).
 * Releases canvas backing memory immediately after `toBlob`.
 */
async function defaultTranscodeWebpToPngBrowser(
  webpBytes: Uint8Array,
  maxEdgePx: number
): Promise<Uint8Array> {
  if (typeof document === 'undefined' || typeof createImageBitmap !== 'function') {
    throw new UvoraFileError(
      createStructuredFileError(
        'UNSUPPORTED_FORMAT',
        'WebP image transcoding requires a browser canvas environment.'
      )
    );
  }

  const copyBuf = webpBytes.buffer.slice(
    webpBytes.byteOffset,
    webpBytes.byteOffset + webpBytes.byteLength
  ) as ArrayBuffer;
  const blob = new Blob([copyBuf], { type: 'image/webp' });
  let bitmap: ImageBitmap | null = null;
  const canvas = document.createElement('canvas');

  try {
    bitmap = await createImageBitmap(blob);
    const scale = Math.min(
      1,
      maxEdgePx / Math.max(1, bitmap.width),
      maxEdgePx / Math.max(1, bitmap.height)
    );
    const targetW = Math.max(1, Math.round(bitmap.width * scale));
    const targetH = Math.max(1, Math.round(bitmap.height * scale));
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new UvoraFileError(
        createStructuredFileError('MEMORY_LIMIT', 'Could not allocate 2D canvas for WebP conversion.')
      );
    }
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);

    const pngBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/png');
    });
    if (!pngBlob) {
      throw new UvoraFileError(
        createStructuredFileError('CORRUPT_INPUT', 'Failed to encode WebP image to PNG.')
      );
    }
    const pngBuf = await pngBlob.arrayBuffer();
    return new Uint8Array(pngBuf);
  } finally {
    if (bitmap) {
      try {
        bitmap.close();
      } catch {
        // ignore
      }
    }
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * 1. Combines 1–30 PNG, JPEG, or WebP images into a clean, multi-page browser-local PDF.
 */
export async function imagesToPdf(
  request: ImagesToPdfRequest
): Promise<ImagesToPdfResult> {
  const limits = request.limits ?? getDeviceFileLimits();
  throwIfAborted(request.signal, 'Validating images');

  if (request.images.length === 0) {
    throw new UvoraFileError(
      createStructuredFileError('EMPTY_FILE', 'Add at least one PNG, JPEG, or WebP image to create a PDF.')
    );
  }

  if (request.images.length > MAX_IMAGES_TO_PDF_COUNT) {
    throw new UvoraFileError(
      createStructuredFileError(
        'BATCH_LIMIT_EXCEEDED',
        `You selected ${request.images.length} images. Up to ${MAX_IMAGES_TO_PDF_COUNT} images can be combined in one batch.`
      )
    );
  }

  let totalBytes = 0;
  const verifiedItems: Array<{
    item: ImageToPdfInputItem;
    format: 'png' | 'jpeg' | 'webp';
    rotation: PdfQuarterRotation;
  }> = [];

  for (const img of request.images) {
    if (img.bytes.byteLength === 0) {
      throw new UvoraFileError(
        createStructuredFileError('EMPTY_FILE', `Image "${img.fileName}" is empty (0 bytes).`)
      );
    }
    if (img.bytes.byteLength > limits.standardHardLimitBytes) {
      throw new UvoraFileError(
        createStructuredFileError(
          'SIZE_EXCEEDED',
          `Image "${img.fileName}" (${formatFileBytes(img.bytes.byteLength)}) exceeds the ${limits.tier} single-file limit of ${formatFileBytes(limits.standardHardLimitBytes)}.`
        )
      );
    }
    totalBytes += img.bytes.byteLength;
    if (totalBytes > limits.totalBatchLimitBytes) {
      throw new UvoraFileError(
        createStructuredFileError(
          'BATCH_LIMIT_EXCEEDED',
          `Combined image size (${formatFileBytes(totalBytes)}) exceeds the ${limits.tier} batch ceiling of ${formatFileBytes(limits.totalBatchLimitBytes)}.`
        )
      );
    }

    const magic = inspectMagicBytesSync(img.bytes, img.fileName);
    if (
      magic.detectedFormat !== 'png' &&
      magic.detectedFormat !== 'jpeg' &&
      magic.detectedFormat !== 'webp'
    ) {
      throw new UvoraFileError(
        createStructuredFileError(
          'UNSUPPORTED_FORMAT',
          `"${img.fileName}" is not a valid PNG, JPEG, or WebP image (detected: ${magic.detectedFormat}).`
        )
      );
    }

    verifiedItems.push({
      item: img,
      format: magic.detectedFormat,
      rotation: normalizeQuarterRotation(img.rotation ?? 0),
    });
  }

  const totalSteps = verifiedItems.length + 2;
  request.onProgress?.(0, totalSteps, 'Loading PDF builder…');

  const { PDFDocument, degrees } = await import('pdf-lib');
  throwIfAborted(request.signal, 'Initializing PDF');

  const pdfDoc = await PDFDocument.create();
  const marginPt = getMarginPoints(request.margin);
  const transcodeWebp = request.transcodeWebpToPng ?? defaultTranscodeWebpToPngBrowser;
  let transcodedWebpCount = 0;

  for (let i = 0; i < verifiedItems.length; i += 1) {
    const { item, format, rotation } = verifiedItems[i];
    throwIfAborted(request.signal, `Embedding image ${i + 1} of ${verifiedItems.length}`);

    let embeddedImg: Awaited<ReturnType<typeof pdfDoc.embedPng>>;
    try {
      if (format === 'webp') {
        const pngBytes = await transcodeWebp(item.bytes, limits.maxCanvasEdgePx);
        throwIfAborted(request.signal, `Embedding converted WebP "${item.fileName}"`);
        embeddedImg = await pdfDoc.embedPng(pngBytes);
        transcodedWebpCount += 1;
      } else if (format === 'png') {
        embeddedImg = await pdfDoc.embedPng(item.bytes);
      } else {
        embeddedImg = await pdfDoc.embedJpg(item.bytes);
      }
    } catch (err) {
      if (err instanceof UvoraFileError) throw err;
      const msg = err instanceof Error ? err.message : String(err);
      throw new UvoraFileError(
        createStructuredFileError(
          'CORRUPT_INPUT',
          `Could not decode image "${item.fileName}" (${msg}).`
        )
      );
    }

    const rawW = Math.max(1, embeddedImg.width);
    const rawH = Math.max(1, embeddedImg.height);
    const visualImgW = rotation === 90 || rotation === 270 ? rawH : rawW;
    const visualImgH = rotation === 90 || rotation === 270 ? rawW : rawH;

    let pageWidth: number;
    let pageHeight: number;

    if (request.pageSize === 'fit-image') {
      // Scale image proportionally into a sensible PDF point ceiling (72 pt/in, capped at 1440 pt)
      const maxFitEdge = 1440;
      const fitScale = Math.min(1, maxFitEdge / Math.max(visualImgW, visualImgH));
      pageWidth = Math.max(72, visualImgW * fitScale + marginPt * 2);
      pageHeight = Math.max(72, visualImgH * fitScale + marginPt * 2);
    } else {
      const preset = PDF_PAGE_SIZES[request.pageSize];
      const isLandscape =
        request.orientation === 'landscape' ||
        (request.orientation === 'auto' && visualImgW > visualImgH);
      pageWidth = isLandscape ? preset.heightPt : preset.widthPt;
      pageHeight = isLandscape ? preset.widthPt : preset.heightPt;
    }

    const page = pdfDoc.addPage([pageWidth, pageHeight]);

    const availW = Math.max(10, pageWidth - marginPt * 2);
    const availH = Math.max(10, pageHeight - marginPt * 2);
    const drawScale = Math.min(availW / visualImgW, availH / visualImgH);
    const drawnVisualW = visualImgW * drawScale;
    const drawnVisualH = visualImgH * drawScale;
    const boxLeft = (pageWidth - drawnVisualW) / 2;
    const boxBottom = (pageHeight - drawnVisualH) / 2;

    // Raw unrotated image draw dimensions
    const drawW = rawW * drawScale;
    const drawH = rawH * drawScale;

    // Position the image anchor cleanly for clockwise user rotation (0/90/180/270)
    // In pdf-lib, positive `rotate: degrees(a)` rotates counter-clockwise around `(x, y)`.
    // Clockwise rotation by `R` corresponds to CCW angle `(360 - R) % 360`.
    let x = boxLeft;
    let y = boxBottom;
    let ccwDeg = 0;

    if (rotation === 90) {
      // 90° clockwise = 270° CCW (-90°): image origin `(0,0)` sits at top-left of visual box
      ccwDeg = 270;
      x = boxLeft;
      y = boxBottom + drawnVisualH;
    } else if (rotation === 180) {
      ccwDeg = 180;
      x = boxLeft + drawnVisualW;
      y = boxBottom + drawnVisualH;
    } else if (rotation === 270) {
      // 270° clockwise = 90° CCW: image origin `(0,0)` sits at bottom-right of visual box
      ccwDeg = 90;
      x = boxLeft + drawnVisualW;
      y = boxBottom;
    }

    page.drawImage(embeddedImg, {
      x,
      y,
      width: drawW,
      height: drawH,
      rotate: degrees(ccwDeg),
    });

    request.onProgress?.(
      i + 1,
      totalSteps,
      `Added image ${i + 1} of ${verifiedItems.length} (${item.fileName})…`
    );

    if ((i + 1) % 3 === 0) {
      await yieldToMainThread();
    }
  }

  throwIfAborted(request.signal, 'Saving PDF document');
  request.onProgress?.(verifiedItems.length + 1, totalSteps, 'Generating PDF…');

  const pdfBytes = await pdfDoc.save();
  throwIfAborted(request.signal, 'Finalizing PDF');

  const defaultName =
    verifiedItems.length === 1
      ? buildExportFilename(verifiedItems[0].item.fileName, 'converted', 'pdf')
      : 'images-combined.pdf';
  const safeName = sanitizeDownloadFilename(
    request.outputFileName ?? defaultName,
    'images-combined.pdf'
  );

  const outBuf = pdfBytes.buffer.slice(
    pdfBytes.byteOffset,
    pdfBytes.byteOffset + pdfBytes.byteLength
  ) as ArrayBuffer;
  const blob = new Blob([outBuf], { type: 'application/pdf' });

  const summary = computeExportSummary({
    fileName: safeName,
    outputBytes: pdfBytes.byteLength,
    sourceBytes: totalBytes,
    lossyNotice:
      transcodedWebpCount > 0
        ? `${transcodedWebpCount} WebP ${transcodedWebpCount === 1 ? 'image was' : 'images were'} locally converted to PNG for PDF embedding.`
        : null,
  });

  request.onProgress?.(totalSteps, totalSteps, 'PDF ready');

  return {
    bytes: pdfBytes,
    blob,
    pageCount: verifiedItems.length,
    sourceTotalBytes: totalBytes,
    transcodedWebpCount,
    summary,
  };
}

/**
 * 2. Sequentially renders selected PDF pages to PNG or JPEG images using a single bounded
 *    offscreen `<canvas>` (zeroed after every page) and optionally bundles them into a `.zip`.
 */
export async function pdfPagesToImages(
  request: PdfToImagesRequest
): Promise<PdfToImagesResult> {
  const limits = request.limits ?? getDeviceFileLimits();
  throwIfAborted(request.signal, 'Validating PDF');

  await validatePdfInputPreRead(request.sourceBytes, request.sourceFileName, limits);

  if (!request.rasterizePageOverride && typeof document === 'undefined') {
    throw new UvoraFileError(
      createStructuredFileError(
        'UNSUPPORTED_FORMAT',
        'PDF-to-image rasterization requires a browser canvas runtime.'
      )
    );
  }

  request.onProgress?.(0, 2, 'Opening PDF document…');

  const handle = await loadPdfDocumentSession(request.sourceBytes, {
    fileName: request.sourceFileName,
    password: request.password,
    limits,
    signal: request.signal,
  });

  const canvas = request.rasterizePageOverride ? null : document.createElement('canvas');

  try {
    const targetIndices = resolveAndValidatePdfImagePageIndices(
      handle.pageCount,
      request.pageRangeExpression,
      request.scale,
      limits
    );

    const ext = request.format === 'jpeg' ? 'jpg' : 'png';
    const mimeType: 'image/png' | 'image/jpeg' =
      request.format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const jpegQuality = Math.max(
      0.5,
      Math.min(0.98, request.jpegQuality ?? 0.88)
    );

    const padWidth = Math.max(3, String(handle.pageCount).length);
    const shouldBuildZip = shouldBundlePdfImagesAsZip(targetIndices.length, request.buildZip);
    const totalSteps = targetIndices.length + (shouldBuildZip ? 1 : 0);

    const images: PdfExportedImageItem[] = [];

    for (let i = 0; i < targetIndices.length; i += 1) {
      const pageIndex = targetIndices[i];
      const pageNumber = pageIndex + 1;
      throwIfAborted(
        request.signal,
        `Rendering page ${pageNumber} (${i + 1} of ${targetIndices.length})`
      );

      let bytes: Uint8Array;
      let imgBlob: Blob;
      let widthPx: number;
      let heightPx: number;

      if (request.rasterizePageOverride) {
        const overridden = await request.rasterizePageOverride({
          pageIndex,
          pageNumber,
          scale: request.scale,
          format: request.format,
          jpegQuality,
        });
        throwIfAborted(request.signal, `Encoding page ${pageNumber}`);
        bytes = overridden.bytes;
        widthPx = overridden.widthPx;
        heightPx = overridden.heightPx;
        const copyBuf = bytes.buffer.slice(
          bytes.byteOffset,
          bytes.byteOffset + bytes.byteLength
        ) as ArrayBuffer;
        imgBlob = new Blob([copyBuf], { type: mimeType });
      } else {
        const activeCanvas = canvas!;
        const rendered = await handle.renderPageToCanvas(pageIndex, activeCanvas, {
          scale: request.scale,
          extraRotation: 0,
          limits,
          signal: request.signal,
        });

        throwIfAborted(request.signal, `Encoding page ${pageNumber}`);

        if (!rendered) {
          throwIfAborted(request.signal, `Rendering page ${pageNumber}`);
          throw new UvoraFileError(
            createStructuredFileError(
              'CANCELLED',
              `Rendering of page ${pageNumber} was interrupted.`
            )
          );
        }

        const encodedBlob = await new Promise<Blob | null>((resolve) => {
          activeCanvas.toBlob(
            resolve,
            mimeType,
            request.format === 'jpeg' ? jpegQuality : undefined
          );
        });

        // Immediately release GPU/RAM backing store before moving to next page
        activeCanvas.width = 0;
        activeCanvas.height = 0;

        if (!encodedBlob) {
          throw new UvoraFileError(
            createStructuredFileError(
              'MEMORY_LIMIT',
              `Browser could not encode page ${pageNumber} as ${request.format.toUpperCase()}. Try a lower scale or fewer pages.`
            )
          );
        }

        const buf = await encodedBlob.arrayBuffer();
        bytes = new Uint8Array(buf);
        imgBlob = encodedBlob;
        widthPx = rendered.pixelWidth;
        heightPx = rendered.pixelHeight;
      }

      const padded = String(pageNumber).padStart(padWidth, '0');
      const fileName = sanitizeZipEntryName(`page-${padded}.${ext}`, `page-${padded}.${ext}`);

      images.push({
        pageNumber,
        fileName,
        mimeType,
        widthPx,
        heightPx,
        bytes,
        blob: imgBlob,
      });

      request.onProgress?.(
        i + 1,
        totalSteps,
        `Rendered page ${pageNumber} (${i + 1} of ${targetIndices.length})…`
      );
      await yieldToMainThread();
    }

    let zipBundle: BuiltMultiFileZip | null = null;
    if (shouldBuildZip && images.length > 0) {
      throwIfAborted(request.signal, 'Packaging image ZIP bundle');
      request.onProgress?.(
        targetIndices.length,
        totalSteps,
        'Packaging images into ZIP archive…'
      );

      const zipFileName = buildExportFilename(
        request.sourceFileName,
        `pages-${ext}`,
        'zip'
      );

      zipBundle = await buildMultiFileZip(
        images.map((img) => ({
          name: img.fileName,
          data: img.bytes,
        })),
        {
          archiveFileName: zipFileName,
          compressionLevel: request.format === 'jpeg' ? 1 : 6,
          sourceBytes: request.sourceBytes.byteLength,
          signal: request.signal,
        }
      );
    }

    const totalOutputBytes = zipBundle
      ? zipBundle.bytes.byteLength
      : images.reduce((acc, item) => acc + item.bytes.byteLength, 0);

    const singleImageExportName =
      images.length === 1
        ? buildExportFilename(
            request.sourceFileName,
            `page-${String(images[0].pageNumber).padStart(padWidth, '0')}`,
            ext
          )
        : undefined;

    const summary = computeExportSummary({
      fileName:
        zipBundle?.summary.fileName ??
        singleImageExportName ??
        images[0]?.fileName ??
        buildExportFilename(request.sourceFileName, 'page', ext),
      outputBytes: totalOutputBytes,
      sourceBytes: request.sourceBytes.byteLength,
      lossyNotice:
        request.format === 'jpeg'
          ? `Exported as JPEG (quality ${Math.round(jpegQuality * 100)}%, ${request.scale}× scale). Rasterized images are not searchable text.`
          : `Exported as PNG (${request.scale}× scale). Rasterized images are not searchable text.`,
    });

    request.onProgress?.(totalSteps, totalSteps, 'Image export ready');

    return {
      images,
      zipBundle,
      totalSourcePages: handle.pageCount,
      exportedPageCount: images.length,
      summary,
    };
  } finally {
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
    await handle.destroy();
  }
}

interface ParsedDocumentBlock {
  kind: 'h1' | 'h2' | 'h3' | 'paragraph' | 'bullet' | 'numbered' | 'quote' | 'code' | 'hr' | 'spacer';
  text: string;
  prefix?: string;
}

/**
 * Strips simple Markdown inline syntax markers (`**bold**`, `*italic*`, `` `code` ``, `[label](url)`)
 * while preserving 100% of actual UTF-8 text characters (never strips Unicode!).
 */
function cleanMarkdownInlineText(raw: string): string {
  return raw
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, (_, alt: string) => alt || '[Image]')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/(^|\s)\*([^*]+)\*(?=\s|$|[.,;:!?])/g, '$1$2')
    .replace(/(^|\s)_([^_]+)_(?=\s|$|[.,;:!?])/g, '$1$2')
    .replace(/~~([^~]+)~~/g, '$1');
}

function parseTextToBlocks(text: string, mode: TextToPdfMode): ParsedDocumentBlock[] {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rawLines = normalized.split('\n');

  if (mode === 'plain') {
    return rawLines.map((line) =>
      line.trim().length === 0
        ? { kind: 'spacer', text: '' }
        : { kind: 'paragraph', text: line }
    );
  }

  const blocks: ParsedDocumentBlock[] = [];
  let inCodeFence = false;

  for (const line of rawLines) {
    const trimmed = line.trim();

    if (/^```/.test(trimmed)) {
      inCodeFence = !inCodeFence;
      if (!inCodeFence) {
        blocks.push({ kind: 'spacer', text: '' });
      }
      continue;
    }

    if (inCodeFence) {
      blocks.push({ kind: 'code', text: line.replace(/\t/g, '  ') });
      continue;
    }

    if (trimmed.length === 0) {
      blocks.push({ kind: 'spacer', text: '' });
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ kind: 'hr', text: '' });
      continue;
    }

    const h1 = /^#\s+(.+)$/.exec(trimmed);
    if (h1) {
      blocks.push({ kind: 'h1', text: cleanMarkdownInlineText(h1[1].trim()) });
      continue;
    }

    const h2 = /^##\s+(.+)$/.exec(trimmed);
    if (h2) {
      blocks.push({ kind: 'h2', text: cleanMarkdownInlineText(h2[1].trim()) });
      continue;
    }

    const h3 = /^#{3,6}\s+(.+)$/.exec(trimmed);
    if (h3) {
      blocks.push({ kind: 'h3', text: cleanMarkdownInlineText(h3[1].trim()) });
      continue;
    }

    const bullet = /^[-*+]\s+(.+)$/.exec(trimmed);
    if (bullet) {
      blocks.push({
        kind: 'bullet',
        prefix: '•',
        text: cleanMarkdownInlineText(bullet[1].trim()),
      });
      continue;
    }

    const numbered = /^(\d+[.)])\s+(.+)$/.exec(trimmed);
    if (numbered) {
      blocks.push({
        kind: 'numbered',
        prefix: numbered[1],
        text: cleanMarkdownInlineText(numbered[2].trim()),
      });
      continue;
    }

    const quote = /^>\s?(.*)$/.exec(trimmed);
    if (quote) {
      blocks.push({
        kind: 'quote',
        text: cleanMarkdownInlineText(quote[1].trim()),
      });
      continue;
    }

    blocks.push({ kind: 'paragraph', text: cleanMarkdownInlineText(line) });
  }

  return blocks;
}

function wrapSingleParagraph(
  text: string,
  maxWidthPt: number,
  fontSizePt: number,
  measure: (str: string, sz: number) => number
): string[] {
  const safeMax = Math.max(fontSizePt * 2, maxWidthPt);
  if (!text) return [''];
  if (measure(text, fontSizePt) <= safeMax) return [text];

  const words = text.split(/(\s+)/);
  const lines: string[] = [];
  let current = '';

  for (const token of words) {
    if (!token) continue;
    const candidate = current + token;
    if (current && measure(candidate, fontSizePt) > safeMax) {
      lines.push(current.trimEnd());
      const trimmedToken = token.trimStart();
      if (!trimmedToken) {
        current = '';
      } else if (measure(trimmedToken, fontSizePt) <= safeMax) {
        current = trimmedToken;
      } else {
        // Hard-break oversized word cleanly by code point
        let chunk = '';
        for (const ch of trimmedToken) {
          const nextChunk = chunk + ch;
          if (chunk && measure(nextChunk, fontSizePt) > safeMax) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk = nextChunk;
          }
        }
        current = chunk;
      }
    } else {
      current = candidate;
    }
  }

  if (current.trimEnd().length > 0) {
    lines.push(current.trimEnd());
  }

  return lines.length > 0 ? lines : [''];
}

/**
 * 3. Converts UTF-8 plain text or Markdown into a clean, well-margined, paginated local PDF
 *    with lazy `@pdf-lib/fontkit` + local `NotoSans-Regular.ttf` subset embedding.
 */
export async function textMarkdownToPdf(
  request: TextToPdfRequest
): Promise<TextToPdfResult> {
  throwIfAborted(request.signal, 'Validating text input');

  const byteLength = new TextEncoder().encode(request.text).byteLength;
  if (request.text.trim().length === 0) {
    throw new UvoraFileError(
      createStructuredFileError('EMPTY_FILE', 'Enter or load non-empty text or Markdown before generating a PDF.')
    );
  }
  if (byteLength > MAX_TEXT_TO_PDF_BYTES) {
    throw new UvoraFileError(
      createStructuredFileError(
        'SIZE_EXCEEDED',
        `Text input (${formatFileBytes(byteLength)}) exceeds the ${formatFileBytes(MAX_TEXT_TO_PDF_BYTES)} limit.`
      )
    );
  }

  const blocks = parseTextToBlocks(request.text, request.mode);
  const textsToValidate: string[] = [];
  if (request.documentTitle?.trim()) {
    textsToValidate.push(request.documentTitle.trim());
  }
  for (const block of blocks) {
    if (block.prefix) textsToValidate.push(block.prefix);
    if (block.text) textsToValidate.push(block.text);
  }
  if (request.includePageNumbers) {
    textsToValidate.push('Page 1 / 1');
  }

  request.onProgress?.(0, 4, 'Loading PDF engine & local Unicode font…');
  const { PDFDocument, rgb } = await import('pdf-lib');
  throwIfAborted(request.signal, 'Creating PDF document');

  const pdfDoc = await PDFDocument.create();
  if (request.documentTitle?.trim()) {
    pdfDoc.setTitle(request.documentTitle.trim());
  }

  const { font, familyName, subsetEmbedded } = await embedLocalUnicodeFont(
    pdfDoc,
    textsToValidate,
    {
      signal: request.signal,
      fontBytesOverride: request.fontBytesOverride,
      contextLabel: 'Document text',
      subset: true,
    }
  );

  const preset = PDF_PAGE_SIZES[request.pageSize];
  const marginPt =
    request.margin === 'small' ? 36 : request.margin === 'wide' ? 72 : 52;
  const baseFontSize = Math.max(8, Math.min(20, request.fontSizePt ?? 11));
  const contentWidth = preset.widthPt - marginPt * 2;
  const footerReservePt = request.includePageNumbers ? 28 : 0;
  const bottomLimitY = marginPt + footerReservePt;

  let page = pdfDoc.addPage([preset.widthPt, preset.heightPt]);
  let cursorY = preset.heightPt - marginPt;
  let totalLinesDrawn = 0;

  const ensureSpace = (neededPt: number) => {
    if (cursorY - neededPt < bottomLimitY) {
      page = pdfDoc.addPage([preset.widthPt, preset.heightPt]);
      cursorY = preset.heightPt - marginPt;
    }
  };

  // Optional title banner on page 1
  if (request.documentTitle?.trim()) {
    const titleSize = Math.min(24, baseFontSize * 1.7);
    const titleLines = wrapSingleParagraph(
      request.documentTitle.trim(),
      contentWidth,
      titleSize,
      (s, sz) => font.widthOfTextAtSize(s, sz)
    );
    for (const tl of titleLines) {
      ensureSpace(titleSize * 1.35);
      cursorY -= titleSize;
      page.drawText(tl, {
        x: marginPt,
        y: cursorY,
        size: titleSize,
        font,
        color: rgb(0.04, 0.07, 0.14),
      });
      cursorY -= titleSize * 0.35;
      totalLinesDrawn += 1;
    }
    page.drawLine({
      start: { x: marginPt, y: cursorY - 2 },
      end: { x: preset.widthPt - marginPt, y: cursorY - 2 },
      thickness: 0.75,
      color: rgb(0.8, 0.84, 0.9),
    });
    cursorY -= 14;
  }

  request.onProgress?.(1, 4, 'Paginating document blocks…');

  for (let i = 0; i < blocks.length; i += 1) {
    throwIfAborted(request.signal, `Laying out block ${i + 1} of ${blocks.length}`);
    const block = blocks[i];

    if (block.kind === 'spacer') {
      cursorY -= baseFontSize * 0.75;
      if (cursorY < bottomLimitY) {
        page = pdfDoc.addPage([preset.widthPt, preset.heightPt]);
        cursorY = preset.heightPt - marginPt;
      }
      continue;
    }

    if (block.kind === 'hr') {
      ensureSpace(14);
      cursorY -= 6;
      page.drawLine({
        start: { x: marginPt, y: cursorY },
        end: { x: preset.widthPt - marginPt, y: cursorY },
        thickness: 0.75,
        color: rgb(0.75, 0.79, 0.85),
      });
      cursorY -= 10;
      continue;
    }

    let size = baseFontSize;
    let indentX = 0;
    let extraSpaceBefore = 0;
    let extraSpaceAfter = baseFontSize * 0.35;
    let textColor = rgb(0.08, 0.11, 0.18);

    if (block.kind === 'h1') {
      size = Math.min(22, baseFontSize * 1.55);
      extraSpaceBefore = baseFontSize * 0.7;
      extraSpaceAfter = baseFontSize * 0.45;
      textColor = rgb(0.03, 0.06, 0.14);
    } else if (block.kind === 'h2') {
      size = Math.min(18, baseFontSize * 1.32);
      extraSpaceBefore = baseFontSize * 0.55;
      extraSpaceAfter = baseFontSize * 0.35;
      textColor = rgb(0.05, 0.09, 0.19);
    } else if (block.kind === 'h3') {
      size = Math.min(15, baseFontSize * 1.15);
      extraSpaceBefore = baseFontSize * 0.4;
      extraSpaceAfter = baseFontSize * 0.25;
      textColor = rgb(0.08, 0.13, 0.24);
    } else if (block.kind === 'bullet' || block.kind === 'numbered') {
      indentX = 18;
      extraSpaceAfter = baseFontSize * 0.22;
    } else if (block.kind === 'quote') {
      indentX = 16;
      textColor = rgb(0.24, 0.31, 0.42);
      extraSpaceAfter = baseFontSize * 0.3;
    } else if (block.kind === 'code') {
      size = Math.max(8, baseFontSize - 1);
      indentX = 12;
      extraSpaceAfter = baseFontSize * 0.15;
      textColor = rgb(0.11, 0.18, 0.28);
    }

    if (extraSpaceBefore > 0 && cursorY < preset.heightPt - marginPt - 4) {
      cursorY -= extraSpaceBefore;
    }

    const lineHeight = size * 1.42;
    const wrapped = wrapSingleParagraph(
      block.text,
      contentWidth - indentX,
      size,
      (s, sz) => font.widthOfTextAtSize(s, sz)
    );

    for (let li = 0; li < wrapped.length; li += 1) {
      ensureSpace(lineHeight);
      const drawY = cursorY - size;

      if (block.kind === 'quote') {
        page.drawLine({
          start: { x: marginPt + 4, y: drawY - 2 },
          end: { x: marginPt + 4, y: drawY + size + 1 },
          thickness: 2,
          color: rgb(0.55, 0.68, 0.86),
        });
      } else if (block.kind === 'code') {
        page.drawRectangle({
          x: marginPt + 4,
          y: drawY - 3,
          width: contentWidth - 8,
          height: lineHeight,
          color: rgb(0.95, 0.96, 0.98),
        });
      }

      if (li === 0 && (block.kind === 'bullet' || block.kind === 'numbered') && block.prefix) {
        page.drawText(block.prefix, {
          x: marginPt + 2,
          y: drawY,
          size,
          font,
          color: rgb(0.18, 0.35, 0.65),
        });
      }

      page.drawText(wrapped[li], {
        x: marginPt + indentX,
        y: drawY,
        size,
        font,
        color: textColor,
      });

      cursorY -= lineHeight;
      totalLinesDrawn += 1;
    }

    cursorY -= extraSpaceAfter;

    if ((i + 1) % 40 === 0) {
      await yieldToMainThread();
    }
  }

  const pages = pdfDoc.getPages();
  if (request.includePageNumbers) {
    const pnSize = 9;
    for (let idx = 0; idx < pages.length; idx += 1) {
      const label = `Page ${idx + 1} / ${pages.length}`;
      const labelW = font.widthOfTextAtSize(label, pnSize);
      pages[idx].drawText(label, {
        x: (preset.widthPt - labelW) / 2,
        y: Math.max(18, marginPt * 0.55),
        size: pnSize,
        font,
        color: rgb(0.4, 0.46, 0.55),
      });
    }
  }

  throwIfAborted(request.signal, 'Saving PDF document');
  request.onProgress?.(3, 4, 'Serializing PDF…');

  const pdfBytes = await pdfDoc.save();
  throwIfAborted(request.signal, 'Finalizing PDF');

  const safeName = sanitizeDownloadFilename(
    request.outputFileName ??
      (request.documentTitle?.trim()
        ? `${request.documentTitle.trim()}.pdf`
        : 'document.pdf'),
    'document.pdf'
  );

  const outBuf = pdfBytes.buffer.slice(
    pdfBytes.byteOffset,
    pdfBytes.byteOffset + pdfBytes.byteLength
  ) as ArrayBuffer;
  const blob = new Blob([outBuf], { type: 'application/pdf' });

  const summary = computeExportSummary({
    fileName: safeName,
    outputBytes: pdfBytes.byteLength,
    sourceBytes: byteLength,
    lossyNotice:
      request.mode === 'markdown'
        ? 'Clean local Markdown-to-PDF layout supports headings, paragraphs, lists, quotes, and code blocks (not complex CSS/GFM tables).'
        : null,
  });

  request.onProgress?.(4, 4, 'PDF ready');

  return {
    bytes: pdfBytes,
    blob,
    pageCount: pages.length,
    lineCount: totalLinesDrawn,
    embeddedFontFamily: familyName,
    usedSubsetEmbedding: subsetEmbedded,
    summary,
  };
}
