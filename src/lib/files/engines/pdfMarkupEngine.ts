/**
 * Pure, browser-local PDF Markup, Annotation, Visual Signature Stamp, Watermark, Page Numbering,
 * Header/Footer, and Clean Metadata Engine for UVORA `file-pdf-markup` (Group 1.3).
 *
 * Security, Honesty & Quality Guarantees:
 * - Source PDF bytes are NEVER mutated; every export generates an independent copy.
 * - Uses lazy-loaded `pdf-lib` + lazy-loaded `@pdf-lib/fontkit` + local `NotoSans-Regular.ttf`
 *   (subset-embedded) for Unicode text notes, watermarks, page numbers, and headers/footers.
 * - NEVER silently strips or replaces unsupported Unicode characters (throws `FONT_ENCODING_ERROR`).
 * - Visual Signature Stamps are strictly validated PNG/JPEG images (<= 2 MB) embedded as graphical
 *   overlays — NEVER claimed to be cryptographic/PKI digital signatures.
 * - Rectangle/ink overlays are visual markup ONLY — NEVER labeled or represented as PDF redaction.
 * - Coordinate transforms honor `0°`, `90°`, `180°`, and `270°` page rotations plus CropBox offsets.
 */

import {
  type DeviceFileLimits,
  type ExportSummary,
  UvoraFileError,
  buildExportFilename,
  computeExportSummary,
  createStructuredFileError,
  formatFileBytes,
  getDeviceFileLimits,
  inspectMagicBytesSync,
  sanitizeDownloadFilename,
  throwIfAborted,
  yieldToMainThread,
} from '../core';
import { validatePdfInputPreRead } from './pdfDocumentEngine';
import {
  type NormalizedPoint,
  type NormalizedRect,
  type OverlayAnchorPosition,
  type PdfPageBox,
  clamp01,
  computeCenteredRotatedTextPlacement,
  computeOverlayAnchorTextPlacement,
  getVisualPageDimensions,
  normalizeQuarterRotation,
  simplifyNormalizedStroke,
  visualBaselineToPdfTextPlacement,
  visualNormalizedToPdfPoint,
  visualRectToPdfImagePlacement,
  visualRectToPdfRect,
} from './pdfGeometryEngine';
import { embedLocalUnicodeFont } from './pdfUnicodeFont';

export const MAX_SIGNATURE_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB per §7.5
export const MAX_ANNOTATIONS_PER_EXPORT = 1_500;

export type PdfMarkupTool =
  | 'view'
  | 'highlight'
  | 'freehand'
  | 'rect'
  | 'text'
  | 'signature';

export interface PdfHighlightAnnotation {
  id: string;
  kind: 'highlight';
  /** 0-based page index */
  pageIndex: number;
  rect: NormalizedRect;
  colorHex: string;
  opacity?: number;
}

export interface PdfRectAnnotation {
  id: string;
  kind: 'rect';
  /** 0-based page index */
  pageIndex: number;
  rect: NormalizedRect;
  colorHex: string;
  strokeWidthPt: number;
  opacity?: number;
}

export interface PdfFreehandAnnotation {
  id: string;
  kind: 'freehand';
  /** 0-based page index */
  pageIndex: number;
  points: NormalizedPoint[];
  colorHex: string;
  strokeWidthPt: number;
  opacity?: number;
}

export interface PdfTextNoteAnnotation {
  id: string;
  kind: 'text';
  /** 0-based page index */
  pageIndex: number;
  /** Top-left visual normalized anchor */
  x: number;
  y: number;
  text: string;
  colorHex: string;
  fontSizePt: number;
  maxWidthNormalized?: number;
}

/**
 * Visual Signature Stamp (graphical PNG/JPEG image overlay — NOT a cryptographic PKI signature).
 */
export interface PdfSignatureStampAnnotation {
  id: string;
  kind: 'signature';
  /** 0-based page index */
  pageIndex: number;
  rect: NormalizedRect;
  imageBytes: Uint8Array;
  imageFormat: 'png' | 'jpeg';
  label?: string;
}

export type PdfMarkupAnnotation =
  | PdfHighlightAnnotation
  | PdfRectAnnotation
  | PdfFreehandAnnotation
  | PdfTextNoteAnnotation
  | PdfSignatureStampAnnotation;

export type PageNumberFormat = 'slash' | 'page-only' | 'page-of' | 'plain';

export interface PdfPageNumberConfig {
  enabled: boolean;
  position: OverlayAnchorPosition;
  format: PageNumberFormat;
  startNumber: number;
  fontSizePt: number;
  colorHex: string;
  opacity: number;
  marginPt?: number;
  /** Optional 0-based page indices; omit or empty for all pages */
  pageIndices?: number[];
}

export type WatermarkLayoutMode = 'diagonal-center' | 'tiled-grid';

export interface PdfWatermarkConfig {
  enabled: boolean;
  text: string;
  fontSizePt: number;
  colorHex: string;
  opacity: number;
  /** Visual counter-clockwise tilt in degrees (e.g. 35 = diagonal bottom-left to top-right) */
  angleDegrees: number;
  layout: WatermarkLayoutMode;
  /** Optional 0-based page indices; omit or empty for all pages */
  pageIndices?: number[];
}

export interface PdfHeaderFooterConfig {
  enabled: boolean;
  headerText?: string;
  footerText?: string;
  headerPosition?: 'top-left' | 'top-center' | 'top-right';
  footerPosition?: 'bottom-left' | 'bottom-center' | 'bottom-right';
  fontSizePt: number;
  colorHex: string;
  opacity: number;
  marginPt?: number;
  /** Optional 0-based page indices; omit or empty for all pages */
  pageIndices?: number[];
}

export interface PdfMetadataUpdate {
  title?: string;
  author?: string;
  subject?: string;
  keywords?: string;
}

export interface PdfMarkupExportRequest {
  sourceBytes: Uint8Array;
  sourceFileName: string;
  outputFileName?: string;
  annotations?: readonly PdfMarkupAnnotation[];
  pageNumbers?: PdfPageNumberConfig;
  watermark?: PdfWatermarkConfig;
  headerFooter?: PdfHeaderFooterConfig;
  metadata?: PdfMetadataUpdate;
  limits?: Readonly<DeviceFileLimits>;
  signal?: AbortSignal;
  onProgress?: (completed: number, total: number, stageLabel: string) => void;
  /** Optional local font bytes override for deterministic testing */
  fontBytesOverride?: Uint8Array;
}

export interface PdfMarkupExportResult {
  bytes: Uint8Array;
  blob: Blob;
  pageCount: number;
  appliedAnnotationCount: number;
  appliedOverlayPages: number;
  embeddedUnicodeFont: boolean;
  usedSubsetEmbedding: boolean;
  embeddedFontFamily: string | null;
  warnings: string[];
  summary: ExportSummary;
}

/**
 * Pure per-page Undo helper: removes ONLY the most recently added annotation belonging to `pageIndex`,
 * leaving all other pages untouched.
 */
export function undoLastAnnotationOnPage(
  annotations: readonly PdfMarkupAnnotation[],
  pageIndex: number
): PdfMarkupAnnotation[] {
  for (let i = annotations.length - 1; i >= 0; i -= 1) {
    if (annotations[i].pageIndex === pageIndex) {
      return [...annotations.slice(0, i), ...annotations.slice(i + 1)];
    }
  }
  return [...annotations];
}

/**
 * Pure per-page Clear helper: removes ALL annotations on `pageIndex` without touching other pages.
 */
export function clearAnnotationsOnPage(
  annotations: readonly PdfMarkupAnnotation[],
  pageIndex: number
): PdfMarkupAnnotation[] {
  return annotations.filter((item) => item.pageIndex !== pageIndex);
}

/**
 * Exact normalized visual center points used for `tiled-grid` watermark export and live preview
 * so the interactive preview matches the exported PDF layout 1:1.
 */
export const TILED_WATERMARK_CENTERS: ReadonlyArray<readonly [number, number]> = Object.freeze([
  [0.25, 0.25],
  [0.75, 0.25],
  [0.5, 0.5],
  [0.25, 0.75],
  [0.75, 0.75],
]);

export const DIAGONAL_CENTER_WATERMARK_CENTERS: ReadonlyArray<readonly [number, number]> =
  Object.freeze([[0.5, 0.5]]);

/**
 * Returns the exact normalized visual `(u, v)` center coordinates for the selected watermark layout.
 */
export function getWatermarkPreviewCenters(
  layout: WatermarkLayoutMode
): ReadonlyArray<readonly [number, number]> {
  return layout === 'tiled-grid'
    ? TILED_WATERMARK_CENTERS
    : DIAGONAL_CENTER_WATERMARK_CENTERS;
}

/**
 * Computes consistent non-scaling SVG preview stroke width (in CSS pixels) matching exported
 * PDF point thickness scaled by the current viewer zoom factor (1.0 zoom = 1 CSS px per PDF pt).
 * Does not affect exported PDF geometry (which uses `item.strokeWidthPt` directly).
 */
export function computePreviewStrokeWidthPx(strokeWidthPt: number, zoom: number): number {
  const safePt = Number.isFinite(strokeWidthPt) ? Math.max(0.75, Math.min(14, strokeWidthPt)) : 2;
  const safeZoom = Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
  return Math.max(1.5, safePt * safeZoom);
}

export interface ClampedPopoverInput {
  /** Preferred anchor X in pixels relative to the visible stage container */
  anchorX: number;
  /** Preferred anchor Y in pixels relative to the visible stage container */
  anchorY: number;
  /** Available visible stage width in CSS pixels */
  containerWidth: number;
  /** Available visible stage height in CSS pixels */
  containerHeight: number;
  /** Desired popover width in CSS pixels (default 260) */
  desiredWidth?: number;
  /** Estimated popover height in CSS pixels (default 210) */
  estimatedHeight?: number;
  /** Minimum inner edge clearance in CSS pixels (default 8) */
  padding?: number;
}

export interface ClampedPopoverPlacement {
  left: number;
  top: number;
  width: number;
}

/**
 * Clamps the inline Text Note popover strictly inside the visible stage bounds so narrow
 * mobile viewports (320px–412px) and edge taps never clip or overflow the popover offscreen.
 */
export function computeClampedTextPopoverPosition(
  input: ClampedPopoverInput
): ClampedPopoverPlacement {
  const padding = Math.max(0, input.padding ?? 8);
  const desiredWidth = Math.max(160, input.desiredWidth ?? 260);
  const estimatedHeight = Math.max(120, input.estimatedHeight ?? 210);
  const containerWidth = Number.isFinite(input.containerWidth) ? Math.max(0, input.containerWidth) : 0;
  const containerHeight = Number.isFinite(input.containerHeight)
    ? Math.max(0, input.containerHeight)
    : 0;

  if (containerWidth <= 0) {
    return { left: padding, top: padding, width: desiredWidth };
  }

  const maxAvailWidth = Math.max(0, containerWidth - padding * 2);
  const width = Math.min(desiredWidth, maxAvailWidth);
  const maxLeft = Math.max(padding, containerWidth - width - padding);
  const rawX = Number.isFinite(input.anchorX) ? input.anchorX : padding;
  const left = Math.max(padding, Math.min(maxLeft, rawX));

  let top = padding;
  if (containerHeight > 0) {
    const maxTop = Math.max(padding, containerHeight - estimatedHeight - padding);
    const rawY = Number.isFinite(input.anchorY) ? input.anchorY : padding;
    top = Math.max(padding, Math.min(maxTop, rawY));
  }

  return {
    left: Math.round(left),
    top: Math.round(top),
    width: Math.round(width),
  };
}

/**
 * Formats a 1-based page label according to the user's chosen page-numbering template.
 */
export function formatPageNumberLabel(
  pageOrdinal: number,
  totalPages: number,
  format: PageNumberFormat
): string {
  switch (format) {
    case 'page-only':
      return `Page ${pageOrdinal}`;
    case 'page-of':
      return `Page ${pageOrdinal} of ${totalPages}`;
    case 'plain':
      return `${pageOrdinal}`;
    case 'slash':
    default:
      return `${pageOrdinal} / ${totalPages}`;
  }
}

/**
 * Validates an uploaded or drawn Visual Signature Stamp image buffer using magic bytes and a 2 MB cap.
 */
export function validateSignatureImageBytes(
  bytes: Uint8Array,
  fileName = 'signature.png'
): 'png' | 'jpeg' {
  if (bytes.byteLength === 0) {
    throw new UvoraFileError(
      createStructuredFileError(
        'EMPTY_FILE',
        `Signature image "${fileName}" is empty.`
      )
    );
  }
  if (bytes.byteLength > MAX_SIGNATURE_IMAGE_BYTES) {
    throw new UvoraFileError(
      createStructuredFileError(
        'SIZE_EXCEEDED',
        `Signature image "${fileName}" (${formatFileBytes(bytes.byteLength)}) exceeds the ${formatFileBytes(MAX_SIGNATURE_IMAGE_BYTES)} limit.`
      )
    );
  }
  const magic = inspectMagicBytesSync(bytes, fileName);
  if (magic.detectedFormat === 'png') return 'png';
  if (magic.detectedFormat === 'jpeg') return 'jpeg';

  throw new UvoraFileError(
    createStructuredFileError(
      'UNSUPPORTED_FORMAT',
      `Signature stamp "${fileName}" must be a valid PNG or JPEG image (detected: ${magic.detectedFormat}).`
    )
  );
}

/**
 * Parses a hex color (`#RGB` or `#RRGGBB`) into normalized `[0..1]` RGB channels.
 */
export function parseHexColorRgb(hex: string): { r: number; g: number; b: number } {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = parseInt(cleaned[0] + cleaned[0], 16) / 255;
    const g = parseInt(cleaned[1] + cleaned[1], 16) / 255;
    const b = parseInt(cleaned[2] + cleaned[2], 16) / 255;
    return { r, g, b };
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16) / 255;
    const g = parseInt(cleaned.slice(2, 4), 16) / 255;
    const b = parseInt(cleaned.slice(4, 6), 16) / 255;
    return { r, g, b };
  }
  return { r: 0.06, g: 0.09, b: 0.16 };
}

/**
 * Wraps multiline text to fit within `maxWidthPt` using exact font width measurements.
 */
function wrapTextLinesByWidth(
  text: string,
  maxWidthPt: number,
  fontSizePt: number,
  measureWidth: (str: string, size: number) => number
): string[] {
  const safeMaxWidth = Math.max(fontSizePt * 2, maxWidthPt);
  const rawParagraphs = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const lines: string[] = [];

  for (const para of rawParagraphs) {
    if (para.trim().length === 0) {
      lines.push('');
      continue;
    }

    const words = para.split(/\s+/);
    let current = '';

    for (const word of words) {
      if (!current) {
        if (measureWidth(word, fontSizePt) <= safeMaxWidth) {
          current = word;
        } else {
          // Break single oversized token by code point cleanly without dropping chars
          let chunk = '';
          for (const ch of word) {
            const candidate = chunk + ch;
            if (chunk && measureWidth(candidate, fontSizePt) > safeMaxWidth) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk = candidate;
            }
          }
          current = chunk;
        }
      } else {
        const candidate = `${current} ${word}`;
        if (measureWidth(candidate, fontSizePt) <= safeMaxWidth) {
          current = candidate;
        } else {
          lines.push(current);
          if (measureWidth(word, fontSizePt) <= safeMaxWidth) {
            current = word;
          } else {
            let chunk = '';
            for (const ch of word) {
              const nextChunk = chunk + ch;
              if (chunk && measureWidth(nextChunk, fontSizePt) > safeMaxWidth) {
                lines.push(chunk);
                chunk = ch;
              } else {
                chunk = nextChunk;
              }
            }
            current = chunk;
          }
        }
      }
    }

    if (current) {
      lines.push(current);
    }
  }

  return lines.length > 0 ? lines : [''];
}

function getEffectivePageBox(page: {
  getCropBox?: () => { x: number; y: number; width: number; height: number };
  getMediaBox: () => { x: number; y: number; width: number; height: number };
  getRotation: () => { angle: number };
}): PdfPageBox {
  const crop = typeof page.getCropBox === 'function' ? page.getCropBox() : null;
  const media = page.getMediaBox();
  const active =
    crop && crop.width > 0 && crop.height > 0 ? crop : media;

  return {
    originX: active.x,
    originY: active.y,
    width: active.width,
    height: active.height,
    rotation: normalizeQuarterRotation(page.getRotation().angle),
  };
}

function resolveTargetPageSet(
  pageIndices: readonly number[] | undefined,
  pageCount: number
): Set<number> {
  if (!pageIndices || pageIndices.length === 0) {
    const all = new Set<number>();
    for (let i = 0; i < pageCount; i += 1) all.add(i);
    return all;
  }
  const set = new Set<number>();
  for (const idx of pageIndices) {
    if (Number.isInteger(idx) && idx >= 0 && idx < pageCount) {
      set.add(idx);
    }
  }
  return set;
}

/**
 * Applies annotations, visual signature stamps, rotation-safe page numbers, watermarks,
 * headers/footers, and optional metadata updates onto a fresh non-destructive PDF copy.
 */
export async function exportMarkedUpPdf(
  request: PdfMarkupExportRequest
): Promise<PdfMarkupExportResult> {
  const limits = request.limits ?? getDeviceFileLimits();
  throwIfAborted(request.signal, 'Validating source PDF');

  // Layer 1-2 validation (magic bytes + device size ceiling)
  await validatePdfInputPreRead(request.sourceBytes, request.sourceFileName, limits);

  const annotations = request.annotations ?? [];
  if (annotations.length > MAX_ANNOTATIONS_PER_EXPORT) {
    throw new UvoraFileError(
      createStructuredFileError(
        'BATCH_LIMIT_EXCEEDED',
        `Too many annotations (${annotations.length}). Keep exports under ${MAX_ANNOTATIONS_PER_EXPORT} markup items.`
      )
    );
  }

  // Validate signature stamp buffers up front before loading PDF
  for (const item of annotations) {
    if (item.kind === 'signature') {
      validateSignatureImageBytes(item.imageBytes, item.label ?? 'signature-stamp');
    }
  }

  // Collect all text strings that will be drawn into the PDF so Unicode font validation runs cleanly
  const textsToDraw: string[] = [];
  for (const item of annotations) {
    if (item.kind === 'text' && item.text.trim().length > 0) {
      textsToDraw.push(item.text);
    }
  }
  if (request.watermark?.enabled && request.watermark.text.trim().length > 0) {
    textsToDraw.push(request.watermark.text.trim());
  }
  if (request.headerFooter?.enabled) {
    if (request.headerFooter.headerText?.trim()) {
      textsToDraw.push(request.headerFooter.headerText.trim());
    }
    if (request.headerFooter.footerText?.trim()) {
      textsToDraw.push(request.headerFooter.footerText.trim());
    }
  }

  request.onProgress?.(0, 4, 'Loading PDF engine…');
  const { PDFDocument, degrees, rgb } = await import('pdf-lib');
  throwIfAborted(request.signal, 'Loading PDF document');

  // Always copy input bytes so source ArrayBuffer/Uint8Array is never mutated
  const sourceCopy = new Uint8Array(request.sourceBytes.byteLength);
  sourceCopy.set(request.sourceBytes);

  let pdfDoc: Awaited<ReturnType<typeof PDFDocument.load>>;
  try {
    pdfDoc = await PDFDocument.load(sourceCopy, {
      ignoreEncryption: false,
      updateMetadata: false,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const lower = msg.toLowerCase();
    if (lower.includes('encrypted') || lower.includes('password')) {
      throw new UvoraFileError(
        createStructuredFileError(
          'ENCRYPTED_FILE',
          'Password-protected PDFs cannot be annotated or modified locally without first unlocking them.'
        )
      );
    }
    throw new UvoraFileError(
      createStructuredFileError(
        'CORRUPT_INPUT',
        `Could not parse "${request.sourceFileName}" as a valid PDF (${msg}).`
      )
    );
  }

  const pages = pdfDoc.getPages();
  const pageCount = pages.length;
  if (pageCount === 0) {
    throw new UvoraFileError(
      createStructuredFileError('CORRUPT_INPUT', 'Source PDF contains 0 pages.')
    );
  }

  if (request.pageNumbers?.enabled) {
    const startNum = Number.isFinite(request.pageNumbers.startNumber)
      ? Math.max(0, Math.floor(request.pageNumbers.startNumber))
      : 1;
    const totalNum = startNum + pageCount - 1;
    textsToDraw.push(formatPageNumberLabel(startNum, totalNum, request.pageNumbers.format));
    textsToDraw.push(formatPageNumberLabel(totalNum, totalNum, request.pageNumbers.format));
  }

  // Embed local Unicode Noto Sans font with subsetting whenever any text is drawn
  let unicodeFont: Awaited<ReturnType<typeof embedLocalUnicodeFont>>['font'] | null = null;
  let embeddedFontFamily: string | null = null;
  let usedSubsetEmbedding = false;

  if (textsToDraw.length > 0) {
    request.onProgress?.(1, pageCount + 3, 'Preparing local Unicode font…');
    const embedded = await embedLocalUnicodeFont(pdfDoc, textsToDraw, {
      signal: request.signal,
      fontBytesOverride: request.fontBytesOverride,
      contextLabel: 'PDF markup text',
      subset: true,
    });
    unicodeFont = embedded.font;
    embeddedFontFamily = embedded.familyName;
    usedSubsetEmbedding = embedded.subsetEmbedded;
  }

  // Pre-embed unique signature images (deduplicated by byte identity to avoid bloating PDF)
  const embeddedSignatureImages = new Map<
    Uint8Array,
    Awaited<ReturnType<typeof pdfDoc.embedPng>>
  >();
  for (const item of annotations) {
    if (item.kind !== 'signature') continue;
    throwIfAborted(request.signal, 'Embedding visual signature stamp');
    if (embeddedSignatureImages.has(item.imageBytes)) continue;
    const detectedFmt = validateSignatureImageBytes(
      item.imageBytes,
      item.label ?? 'signature-stamp'
    );
    const embeddedImg =
      detectedFmt === 'png'
        ? await pdfDoc.embedPng(item.imageBytes)
        : await pdfDoc.embedJpg(item.imageBytes);
    embeddedSignatureImages.set(item.imageBytes, embeddedImg);
  }

  // Index annotations by page
  const annotationsByPage = new Map<number, PdfMarkupAnnotation[]>();
  for (const item of annotations) {
    if (item.pageIndex < 0 || item.pageIndex >= pageCount) continue;
    const bucket = annotationsByPage.get(item.pageIndex) ?? [];
    bucket.push(item);
    annotationsByPage.set(item.pageIndex, bucket);
  }

  const watermarkTargets =
    request.watermark?.enabled && request.watermark.text.trim().length > 0
      ? resolveTargetPageSet(request.watermark.pageIndices, pageCount)
      : new Set<number>();
  const pageNumberTargets = request.pageNumbers?.enabled
    ? resolveTargetPageSet(request.pageNumbers.pageIndices, pageCount)
    : new Set<number>();
  const headerFooterTargets =
    request.headerFooter?.enabled &&
    (Boolean(request.headerFooter.headerText?.trim()) ||
      Boolean(request.headerFooter.footerText?.trim()))
      ? resolveTargetPageSet(request.headerFooter.pageIndices, pageCount)
      : new Set<number>();

  const warnings: string[] = [];
  let appliedAnnotationCount = 0;
  let appliedOverlayPages = 0;

  const totalSteps = pageCount + 3;

  for (let pageIdx = 0; pageIdx < pageCount; pageIdx += 1) {
    throwIfAborted(request.signal, `Applying markup to page ${pageIdx + 1} of ${pageCount}`);
    const page = pages[pageIdx];
    const box = getEffectivePageBox(page);
    const { visualWidth, visualHeight } = getVisualPageDimensions(box);
    let pageHadOverlay = false;

    // 1. Watermark (drawn underneath user annotations so notes stay crisp on top)
    if (unicodeFont && request.watermark?.enabled && watermarkTargets.has(pageIdx)) {
      const wmText = request.watermark.text.trim();
      const wmFontSize = Math.max(10, Math.min(140, request.watermark.fontSizePt));
      const wmOpacity = Math.max(0.05, Math.min(0.9, request.watermark.opacity));
      const wmAngle = Number.isFinite(request.watermark.angleDegrees)
        ? request.watermark.angleDegrees
        : 35;
      const wmRgb = parseHexColorRgb(request.watermark.colorHex);
      const wmWidth = unicodeFont.widthOfTextAtSize(wmText, wmFontSize);

      if (request.watermark.layout === 'tiled-grid') {
        for (const [cu, cv] of TILED_WATERMARK_CENTERS) {
          const placement = computeCenteredRotatedTextPlacement(
            box,
            cu,
            cv,
            wmWidth,
            wmFontSize,
            wmAngle
          );
          page.drawText(wmText, {
            x: placement.x,
            y: placement.y,
            size: wmFontSize,
            font: unicodeFont,
            color: rgb(wmRgb.r, wmRgb.g, wmRgb.b),
            opacity: wmOpacity,
            rotate: degrees(placement.rotateDegrees),
          });
        }
      } else {
        const placement = computeCenteredRotatedTextPlacement(
          box,
          0.5,
          0.5,
          wmWidth,
          wmFontSize,
          wmAngle
        );
        page.drawText(wmText, {
          x: placement.x,
          y: placement.y,
          size: wmFontSize,
          font: unicodeFont,
          color: rgb(wmRgb.r, wmRgb.g, wmRgb.b),
          opacity: wmOpacity,
          rotate: degrees(placement.rotateDegrees),
        });
      }
      pageHadOverlay = true;
    }

    // 2. Per-page user annotations
    const pageItems = annotationsByPage.get(pageIdx) ?? [];
    for (const item of pageItems) {
      if (item.kind === 'highlight') {
        const pdfRect = visualRectToPdfRect(box, item.rect);
        if (pdfRect.width <= 0.5 || pdfRect.height <= 0.5) continue;
        const c = parseHexColorRgb(item.colorHex);
        page.drawRectangle({
          x: pdfRect.x,
          y: pdfRect.y,
          width: pdfRect.width,
          height: pdfRect.height,
          color: rgb(c.r, c.g, c.b),
          opacity: Math.max(0.12, Math.min(0.65, item.opacity ?? 0.34)),
          borderWidth: 0,
        });
        appliedAnnotationCount += 1;
      } else if (item.kind === 'rect') {
        const pdfRect = visualRectToPdfRect(box, item.rect);
        if (pdfRect.width <= 0.5 || pdfRect.height <= 0.5) continue;
        const c = parseHexColorRgb(item.colorHex);
        page.drawRectangle({
          x: pdfRect.x,
          y: pdfRect.y,
          width: pdfRect.width,
          height: pdfRect.height,
          borderColor: rgb(c.r, c.g, c.b),
          borderWidth: Math.max(0.75, Math.min(12, item.strokeWidthPt)),
          borderOpacity: Math.max(0.15, Math.min(1, item.opacity ?? 0.95)),
        });
        appliedAnnotationCount += 1;
      } else if (item.kind === 'freehand') {
        const simplified = simplifyNormalizedStroke(item.points);
        if (simplified.length < 2) continue;
        const c = parseHexColorRgb(item.colorHex);
        const thickness = Math.max(0.75, Math.min(14, item.strokeWidthPt));
        const opacity = Math.max(0.15, Math.min(1, item.opacity ?? 0.95));

        for (let s = 0; s < simplified.length - 1; s += 1) {
          const p0 = visualNormalizedToPdfPoint(box, simplified[s].x, simplified[s].y);
          const p1 = visualNormalizedToPdfPoint(
            box,
            simplified[s + 1].x,
            simplified[s + 1].y
          );
          page.drawLine({
            start: p0,
            end: p1,
            thickness,
            color: rgb(c.r, c.g, c.b),
            opacity,
          });
        }
        appliedAnnotationCount += 1;
      } else if (item.kind === 'text') {
        if (!unicodeFont) continue;
        const trimmed = item.text.trim();
        if (!trimmed) continue;
        const fontSize = Math.max(8, Math.min(72, item.fontSizePt));
        const c = parseHexColorRgb(item.colorHex);
        const anchorU = clamp01(item.x);
        const anchorV = clamp01(item.y);
        const startVx = anchorU * visualWidth;
        const startVyTop = anchorV * visualHeight;
        const maxWidthNorm = item.maxWidthNormalized ?? Math.max(0.25, 0.96 - anchorU);
        const maxWidthPt = Math.max(60, maxWidthNorm * visualWidth);
        const lineHeight = fontSize * 1.32;

        const lines = wrapTextLinesByWidth(
          trimmed,
          maxWidthPt,
          fontSize,
          (str, sz) => unicodeFont!.widthOfTextAtSize(str, sz)
        );

        for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
          const line = lines[lineIdx];
          if (!line) continue;
          const vyBaseline = startVyTop + fontSize * 0.88 + lineIdx * lineHeight;
          const placement = visualBaselineToPdfTextPlacement(box, startVx, vyBaseline, 0);
          page.drawText(line, {
            x: placement.x,
            y: placement.y,
            size: fontSize,
            font: unicodeFont,
            color: rgb(c.r, c.g, c.b),
            rotate: degrees(placement.rotateDegrees),
          });
        }
        appliedAnnotationCount += 1;
      } else if (item.kind === 'signature') {
        const embeddedImg = embeddedSignatureImages.get(item.imageBytes);
        if (!embeddedImg) continue;
        const placement = visualRectToPdfImagePlacement(box, item.rect);
        page.drawImage(embeddedImg, {
          x: placement.x,
          y: placement.y,
          width: placement.width,
          height: placement.height,
          rotate: degrees(placement.rotateDegrees),
        });
        appliedAnnotationCount += 1;
      }
    }

    // 3. Rotation-safe Header / Footer
    if (unicodeFont && request.headerFooter?.enabled && headerFooterTargets.has(pageIdx)) {
      const hfSize = Math.max(7, Math.min(28, request.headerFooter.fontSizePt));
      const hfOpacity = Math.max(0.15, Math.min(1, request.headerFooter.opacity));
      const hfRgb = parseHexColorRgb(request.headerFooter.colorHex);
      const hfMargin = request.headerFooter.marginPt ?? 24;

      const headerText = request.headerFooter.headerText?.trim();
      if (headerText) {
        const w = unicodeFont.widthOfTextAtSize(headerText, hfSize);
        const placement = computeOverlayAnchorTextPlacement(
          box,
          request.headerFooter.headerPosition ?? 'top-center',
          w,
          hfSize,
          hfMargin
        );
        page.drawText(headerText, {
          x: placement.x,
          y: placement.y,
          size: hfSize,
          font: unicodeFont,
          color: rgb(hfRgb.r, hfRgb.g, hfRgb.b),
          opacity: hfOpacity,
          rotate: degrees(placement.rotateDegrees),
        });
        pageHadOverlay = true;
      }

      const footerText = request.headerFooter.footerText?.trim();
      if (footerText) {
        const w = unicodeFont.widthOfTextAtSize(footerText, hfSize);
        const placement = computeOverlayAnchorTextPlacement(
          box,
          request.headerFooter.footerPosition ?? 'bottom-left',
          w,
          hfSize,
          hfMargin
        );
        page.drawText(footerText, {
          x: placement.x,
          y: placement.y,
          size: hfSize,
          font: unicodeFont,
          color: rgb(hfRgb.r, hfRgb.g, hfRgb.b),
          opacity: hfOpacity,
          rotate: degrees(placement.rotateDegrees),
        });
        pageHadOverlay = true;
      }
    }

    // 4. Rotation-safe Page Numbers
    if (unicodeFont && request.pageNumbers?.enabled && pageNumberTargets.has(pageIdx)) {
      const startNum = Number.isFinite(request.pageNumbers.startNumber)
        ? Math.max(0, Math.floor(request.pageNumbers.startNumber))
        : 1;
      const ordinal = startNum + pageIdx;
      const totalDisplay = startNum + pageCount - 1;
      const label = formatPageNumberLabel(ordinal, totalDisplay, request.pageNumbers.format);
      const pnSize = Math.max(7, Math.min(32, request.pageNumbers.fontSizePt));
      const pnOpacity = Math.max(0.15, Math.min(1, request.pageNumbers.opacity));
      const pnRgb = parseHexColorRgb(request.pageNumbers.colorHex);
      const pnMargin = request.pageNumbers.marginPt ?? 26;
      const w = unicodeFont.widthOfTextAtSize(label, pnSize);

      const placement = computeOverlayAnchorTextPlacement(
        box,
        request.pageNumbers.position,
        w,
        pnSize,
        pnMargin
      );
      page.drawText(label, {
        x: placement.x,
        y: placement.y,
        size: pnSize,
        font: unicodeFont,
        color: rgb(pnRgb.r, pnRgb.g, pnRgb.b),
        opacity: pnOpacity,
        rotate: degrees(placement.rotateDegrees),
      });
      pageHadOverlay = true;
    }

    if (pageHadOverlay) {
      appliedOverlayPages += 1;
    }

    request.onProgress?.(
      pageIdx + 2,
      totalSteps,
      `Baked markup on page ${pageIdx + 1} of ${pageCount}…`
    );

    if ((pageIdx + 1) % 4 === 0) {
      await yieldToMainThread();
    }
  }

  // 5. Optional clean metadata update
  if (request.metadata) {
    if (typeof request.metadata.title === 'string') {
      pdfDoc.setTitle(request.metadata.title.trim());
    }
    if (typeof request.metadata.author === 'string') {
      pdfDoc.setAuthor(request.metadata.author.trim());
    }
    if (typeof request.metadata.subject === 'string') {
      pdfDoc.setSubject(request.metadata.subject.trim());
    }
    if (typeof request.metadata.keywords === 'string') {
      const kwList = request.metadata.keywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      pdfDoc.setKeywords(kwList);
    }
  }

  throwIfAborted(request.signal, 'Saving annotated PDF');
  request.onProgress?.(pageCount + 2, totalSteps, 'Serializing annotated PDF…');

  const outBytes = await pdfDoc.save();
  throwIfAborted(request.signal, 'Finalizing annotated PDF');

  const safeOutName = sanitizeDownloadFilename(
    request.outputFileName ?? buildExportFilename(request.sourceFileName, 'marked', 'pdf'),
    'document-marked.pdf'
  );

  const outArrayBuffer = outBytes.buffer.slice(
    outBytes.byteOffset,
    outBytes.byteOffset + outBytes.byteLength
  ) as ArrayBuffer;
  const blob = new Blob([outArrayBuffer], { type: 'application/pdf' });

  const summary = computeExportSummary({
    fileName: safeOutName,
    outputBytes: outBytes.byteLength,
    sourceBytes: request.sourceBytes.byteLength,
    lossyNotice:
      'Annotations, stamps, watermarks, and page numbers are flattened into page graphics on a separate PDF copy. Original file is unchanged.',
  });

  request.onProgress?.(totalSteps, totalSteps, 'Annotated PDF ready');

  return {
    bytes: outBytes,
    blob,
    pageCount,
    appliedAnnotationCount,
    appliedOverlayPages,
    embeddedUnicodeFont: unicodeFont !== null,
    usedSubsetEmbedding,
    embeddedFontFamily,
    warnings,
    summary,
  };
}
