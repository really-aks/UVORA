/**
 * Shared browser-local PDF validation, PDF.js worker lifecycle, bounded canvas rendering,
 * Unicode text extraction, scanned-page detection, and local search engine for UVORA Group 1.2.
 *
 * Security, Privacy & Memory Guarantees:
 * - Validates actual `%PDF-` magic bytes & device-tier size caps before full buffer reads.
 * - Configures local Vite-bundled `pdf.worker.min.mjs` (zero external CDN requests).
 * - Disables XFA dynamic forms (`enableXfa: false`); `pdfjs-dist` v6 removed `isEvalSupported` and dynamic `new Function` evaluation upstream, reinforced by CSP `script-src 'self'`.
 * - Enforces device-aware DPR & max canvas edge ceilings (`limits.maxCanvasEdgePx`) to prevent mobile GPU OOM.
 * - Cancels stale render tasks per canvas (`WeakMap`) and tears down PDF.js workers cleanly on `destroy()`.
 * - Never logs private document text or sends data over the network.
 */

import {
  type DeviceFileLimits,
  UvoraFileError,
  createStructuredFileError,
  formatFileBytes,
  getDeviceFileLimits,
  inspectMagicBytesSync,
  throwIfAborted,
  yieldToMainThread,
} from '../core';

export type PdfFitMode = 'fit-width' | 'fit-page' | 'custom';

export interface PdfDocumentMetadata {
  pageCount: number;
  title: string | null;
  author: string | null;
  subject: string | null;
  creator: string | null;
  producer: string | null;
  pdfFormatVersion: string | null;
  isEncrypted: boolean;
}

export interface PdfPageDimensions {
  widthPt: number;
  heightPt: number;
  rotation: number;
}

export interface PdfCanvasRenderResult {
  cssWidth: number;
  cssHeight: number;
  pixelWidth: number;
  pixelHeight: number;
  effectiveScale: number;
  totalRotation: number;
}

export type PdfPageTextKind = 'has-text' | 'image-only-likely' | 'empty';

export interface PdfExtractedPageText {
  pageNumber: number; // 1-based
  text: string;
  charCount: number;
  kind: PdfPageTextKind;
  imageOpCount: number;
}

export interface PdfDocumentTextExtraction {
  pages: PdfExtractedPageText[];
  totalChars: number;
  textPageCount: number;
  likelyScannedPageCount: number;
  emptyPageCount: number;
  hasAnyText: boolean;
}

export interface PdfTextSearchMatch {
  id: string;
  pageNumber: number; // 1-based
  matchIndexInPage: number;
  startIndex: number;
  endIndex: number;
  snippetBefore: string;
  matchText: string;
  snippetAfter: string;
}

export interface PdfTextSearchResult {
  query: string;
  totalMatches: number;
  matchingPageCount: number;
  matches: PdfTextSearchMatch[];
}

export interface LoadPdfDocumentOptions {
  fileName?: string;
  limits?: Readonly<DeviceFileLimits>;
  password?: string;
  signal?: AbortSignal;
}

export interface RenderPdfPageOptions {
  scale: number;
  extraRotation?: number;
  limits?: Readonly<DeviceFileLimits>;
  signal?: AbortSignal;
}

export interface RenderThumbnailOptions {
  maxWidth?: number;
  extraRotation?: number;
  limits?: Readonly<DeviceFileLimits>;
  signal?: AbortSignal;
}

export interface PdfDocumentSession {
  readonly sessionId: string;
  readonly fileName: string;
  readonly sizeBytes: number;
  readonly pageCount: number;
  readonly metadata: PdfDocumentMetadata;
  readonly isDestroyed: boolean;
  getPageDimensions: (pageIndex: number) => Promise<PdfPageDimensions>;
  renderPageToCanvas: (
    pageIndex: number,
    canvas: HTMLCanvasElement,
    options: RenderPdfPageOptions
  ) => Promise<PdfCanvasRenderResult | null>;
  renderThumbnailDataUrl: (
    pageIndex: number,
    options?: RenderThumbnailOptions
  ) => Promise<string | null>;
  extractPageText: (pageIndex: number, signal?: AbortSignal) => Promise<PdfExtractedPageText>;
  extractAllText: (options?: {
    signal?: AbortSignal;
    onProgress?: (completed: number, total: number, stageLabel: string) => void;
  }) => Promise<PdfDocumentTextExtraction>;
  cancelActiveRenders: () => void;
  destroy: () => Promise<void>;
}

const IMAGE_OPERATOR_IDS = new Set([
  82, // paintImageMaskXObject
  83, // paintImageMaskXObjectGroup
  85, // paintImageXObject
  86, // paintInlineImageXObject
  87, // paintInlineImageXObjectGroup
  88, // paintImageXObjectRepeat
  89, // paintImageMaskXObjectRepeat
]);

let workerConfigured = false;
let sessionSeq = 0;

/**
 * Normalizes any degree angle to one of `0 | 90 | 180 | 270`.
 */
export function normalizePdfRotation(angle: number): 0 | 90 | 180 | 270 {
  const snapped = Math.round(angle / 90) * 90;
  const mod = ((snapped % 360) + 360) % 360;
  if (mod === 90 || mod === 180 || mod === 270) return mod;
  return 0;
}

/**
 * Pure deterministic calculator for Fit-to-Width and Fit-to-Page zoom scales.
 */
export function computePdfFitScale(
  pageWidthPt: number,
  pageHeightPt: number,
  containerWidthPx: number,
  containerHeightPx: number,
  mode: 'fit-width' | 'fit-page',
  minScale = 0.4,
  maxScale = 2.5
): number {
  const safeW = Math.max(1, pageWidthPt);
  const safeH = Math.max(1, pageHeightPt);
  const availW = Math.max(120, containerWidthPx);
  const availH = Math.max(120, containerHeightPx);

  const widthScale = availW / safeW;
  const heightScale = availH / safeH;
  const raw = mode === 'fit-page' ? Math.min(widthScale, heightScale) : widthScale;
  const clamped = Math.max(minScale, Math.min(maxScale, raw));
  return Math.floor(clamped * 100) / 100;
}

/**
 * Pure deterministic calculator that caps canvas backing pixels to device-safe limits
 * (`limits.maxCanvasDpr` and `limits.maxCanvasEdgePx`) so mobile GPUs never allocate OOM buffers.
 */
export function computeSafeCanvasRenderMetrics(
  baseWidthPt: number,
  baseHeightPt: number,
  requestedScale: number,
  devicePixelRatio: number,
  limits: Readonly<DeviceFileLimits> = getDeviceFileLimits()
): {
  cssWidth: number;
  cssHeight: number;
  pixelWidth: number;
  pixelHeight: number;
  effectiveDpr: number;
  effectiveScale: number;
} {
  const safeW = Math.max(1, baseWidthPt);
  const safeH = Math.max(1, baseHeightPt);
  const safeScale = Math.max(0.2, Math.min(4, requestedScale));
  const targetCssW = safeW * safeScale;
  const targetCssH = safeH * safeScale;

  const clampedDpr = Math.max(1, Math.min(devicePixelRatio || 1, limits.maxCanvasDpr));
  let pixelW = targetCssW * clampedDpr;
  let pixelH = targetCssH * clampedDpr;

  const maxEdge = limits.maxCanvasEdgePx;
  let effectiveDpr = clampedDpr;
  if (pixelW > maxEdge || pixelH > maxEdge) {
    const downFactor = maxEdge / Math.max(pixelW, pixelH);
    pixelW *= downFactor;
    pixelH *= downFactor;
    effectiveDpr = clampedDpr * downFactor;
  }

  return {
    cssWidth: Math.max(1, Math.floor(targetCssW)),
    cssHeight: Math.max(1, Math.floor(targetCssH)),
    pixelWidth: Math.max(1, Math.floor(pixelW)),
    pixelHeight: Math.max(1, Math.floor(pixelH)),
    effectiveDpr,
    effectiveScale: safeScale,
  };
}

function isBlobLike(source: Blob | Uint8Array | ArrayBuffer): source is Blob {
  if (source instanceof Blob) return true;
  if (typeof source !== 'object' || source === null) return false;
  const candidate = source as unknown as Partial<Blob>;
  return (
    typeof candidate.size === 'number' &&
    typeof candidate.slice === 'function' &&
    typeof candidate.arrayBuffer === 'function'
  );
}

/**
 * Validates a Blob/File or Uint8Array as a real PDF (header signature `%PDF-` and device size limits)
 * BEFORE allocating a full ArrayBuffer or invoking PDF.js.
 */
export async function validatePdfInputPreRead(
  source: Blob | Uint8Array | ArrayBuffer,
  fileName: string,
  limits: Readonly<DeviceFileLimits> = getDeviceFileLimits()
): Promise<void> {
  const blobLike = isBlobLike(source);
  const totalBytes = blobLike
    ? source.size
    : source instanceof Uint8Array
      ? source.byteLength
      : source.byteLength;

  if (totalBytes === 0) {
    throw new UvoraFileError(
      createStructuredFileError(
        'EMPTY_FILE',
        `"${fileName}" is 0 bytes and cannot be opened as a PDF.`
      )
    );
  }

  if (totalBytes > limits.standardHardLimitBytes) {
    throw new UvoraFileError(
      createStructuredFileError(
        'SIZE_EXCEEDED',
        `"${fileName}" (${formatFileBytes(totalBytes)}) exceeds the ${formatFileBytes(limits.standardHardLimitBytes)} ${limits.tier} PDF limit.`
      )
    );
  }

  let headBytes: Uint8Array;
  if (blobLike) {
    const sliceBuf = await source.slice(0, Math.min(8192, totalBytes)).arrayBuffer();
    headBytes = new Uint8Array(sliceBuf);
  } else if (source instanceof Uint8Array) {
    headBytes = source.subarray(0, Math.min(8192, source.byteLength));
  } else {
    headBytes = new Uint8Array(source, 0, Math.min(8192, source.byteLength));
  }

  const magic = inspectMagicBytesSync(headBytes, fileName, totalBytes);
  if (magic.isExecutable) {
    throw new UvoraFileError(
      createStructuredFileError(
        'BLOCKED_EXECUTABLE_SIGNATURE',
        `"${fileName}" contains executable binary headers (${magic.detectedLabel}) and was blocked.`
      )
    );
  }

  if (magic.detectedFormat !== 'pdf') {
    const looksHtml = magic.detectedFormat === 'html';
    throw new UvoraFileError(
      createStructuredFileError(
        'FORMAT_MISMATCH',
        looksHtml
          ? `"${fileName}" appears to be an HTML web page rather than a valid PDF document (missing %PDF- signature).`
          : `"${fileName}" does not contain a valid %PDF- file header (detected: ${magic.detectedLabel}).`
      )
    );
  }
}

function mapPdfJsError(err: unknown, fileName: string): UvoraFileError {
  if (err instanceof UvoraFileError) return err;

  const name = err instanceof Error ? err.name : '';
  const msg = err instanceof Error ? err.message : String(err);
  const lower = `${name} ${msg}`.toLowerCase();

  if (lower.includes('password') || lower.includes('encrypted')) {
    const isIncorrectPassword = lower.includes('incorrect password');
    return new UvoraFileError(
      createStructuredFileError(
        'ENCRYPTED_FILE',
        isIncorrectPassword
          ? `The password entered for "${fileName}" was incorrect.`
          : `"${fileName}" is password-protected or encrypted.`,
        {
          title: isIncorrectPassword ? 'Incorrect PDF password' : 'Password-protected PDF',
          recoveryHint:
            'Enter the document password to view it locally, or unlock the PDF before organizing pages.',
        }
      )
    );
  }

  if (lower.includes('abort') || lower.includes('cancel')) {
    return new UvoraFileError(
      createStructuredFileError('CANCELLED', `Cancelled opening "${fileName}".`)
    );
  }

  if (lower.includes('out of memory') || lower.includes('allocation failed') || lower.includes('oom')) {
    return new UvoraFileError(
      createStructuredFileError(
        'MEMORY_LIMIT',
        `Browser ran out of memory while processing "${fileName}".`
      )
    );
  }

  return new UvoraFileError(
    createStructuredFileError(
      'CORRUPT_INPUT',
      `Could not open "${fileName}" as a valid PDF (${msg || 'malformed or truncated PDF structure'}).`
    )
  );
}

/**
 * Reconstructs readable plain text from PDF.js `getTextContent()` items while preserving
 * line breaks, paragraph spacing, and all Unicode characters intact.
 */
export function assembleTextFromPdfItems(
  items: ReadonlyArray<{
    str?: string;
    hasEOL?: boolean;
    width?: number;
    transform?: ReadonlyArray<number>;
  }>
): string {
  const lines: string[] = [];
  let currentLine = '';
  let lastY: number | null = null;
  let lastEndX: number | null = null;
  let lastFontSize = 10;

  for (const item of items) {
    if (typeof item.str !== 'string') continue;

    const hasTransform = Array.isArray(item.transform) && item.transform.length >= 6;
    const x = hasTransform && typeof item.transform![4] === 'number' ? item.transform![4] : null;
    const y = hasTransform && typeof item.transform![5] === 'number' ? item.transform![5] : null;
    const fontSize =
      hasTransform && typeof item.transform![0] === 'number' && typeof item.transform![1] === 'number'
        ? Math.max(
            4,
            Math.hypot(item.transform![0], item.transform![1]) ||
              Math.abs(item.transform![3] ?? 0) ||
              10
          )
        : lastFontSize;

    if (lastY !== null && y !== null && Math.abs(y - lastY) > 4.5 && currentLine.length > 0) {
      lines.push(currentLine.trimEnd());
      currentLine = '';
      lastEndX = null;
    }

    if (currentLine.length > 0 && item.str.length > 0) {
      const prevChar = currentLine[currentLine.length - 1];
      const nextChar = item.str[0];
      if (!/\s/.test(prevChar) && !/\s/.test(nextChar)) {
        // When PDF.js provides horizontal geometry, avoid splitting kerned/accented words
        // whose adjacent glyphs touch (gap <= ~16% of font size).
        if (lastEndX !== null && x !== null) {
          const gap = x - lastEndX;
          const spaceThreshold = Math.max(1.2, Math.min(lastFontSize, fontSize) * 0.16);
          if (gap > spaceThreshold || gap < -fontSize * 0.5) {
            currentLine += ' ';
          }
        } else {
          currentLine += ' ';
        }
      }
    }

    currentLine += item.str;
    if (y !== null) {
      lastY = y;
    }
    if (x !== null && typeof item.width === 'number' && Number.isFinite(item.width)) {
      lastEndX = x + item.width;
    } else {
      lastEndX = null;
    }
    lastFontSize = fontSize;

    if (item.hasEOL) {
      lines.push(currentLine.trimEnd());
      currentLine = '';
      lastEndX = null;
    }
  }

  if (currentLine.trim().length > 0) {
    lines.push(currentLine.trimEnd());
  }

  return lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Pure local text search across extracted PDF pages.
 * Case-insensitive by default; never transmits queries or document text anywhere.
 */
export function searchExtractedPdfPages(
  pages: readonly PdfExtractedPageText[],
  rawQuery: string,
  options: { caseSensitive?: boolean; maxMatches?: number } = {}
): PdfTextSearchResult {
  const query = rawQuery.trim();
  if (!query) {
    return {
      query: '',
      totalMatches: 0,
      matchingPageCount: 0,
      matches: [],
    };
  }

  const caseSensitive = options.caseSensitive ?? false;
  const maxMatches = options.maxMatches ?? 500;
  const needle = caseSensitive ? query : query.toLocaleLowerCase();
  const matches: PdfTextSearchMatch[] = [];
  const matchingPages = new Set<number>();

  for (const page of pages) {
    if (!page.text) continue;
    const haystack = caseSensitive ? page.text : page.text.toLocaleLowerCase();
    let searchFrom = 0;
    let matchIndexInPage = 0;

    while (searchFrom < haystack.length && matches.length < maxMatches) {
      const idx = haystack.indexOf(needle, searchFrom);
      if (idx === -1) break;

      const endIndex = idx + query.length;
      const snippetStart = Math.max(0, idx - 42);
      const snippetEnd = Math.min(page.text.length, endIndex + 56);
      const rawBefore = page.text.slice(snippetStart, idx).replace(/\s+/g, ' ');
      const rawAfter = page.text.slice(endIndex, snippetEnd).replace(/\s+/g, ' ');

      matches.push({
        id: `p${page.pageNumber}-m${matchIndexInPage}-${idx}`,
        pageNumber: page.pageNumber,
        matchIndexInPage,
        startIndex: idx,
        endIndex,
        snippetBefore: snippetStart > 0 ? `…${rawBefore}` : rawBefore,
        matchText: page.text.slice(idx, endIndex),
        snippetAfter: snippetEnd < page.text.length ? `${rawAfter}…` : rawAfter,
      });
      matchingPages.add(page.pageNumber);
      matchIndexInPage += 1;
      searchFrom = idx + Math.max(1, needle.length);
    }

    if (matches.length >= maxMatches) break;
  }

  return {
    query,
    totalMatches: matches.length,
    matchingPageCount: matchingPages.size,
    matches,
  };
}

/**
 * Formats extracted text into a predictable UTF-8 plain-text export without hidden metadata.
 */
export function formatExtractedPdfTextExport(
  pages: readonly PdfExtractedPageText[],
  options: {
    scope: 'all' | 'current';
    currentPageNumber?: number;
    totalPages?: number;
  } = { scope: 'all' }
): string {
  const totalPages =
    typeof options.totalPages === 'number' && options.totalPages > 0
      ? options.totalPages
      : pages.length;
  const selected =
    options.scope === 'current' && typeof options.currentPageNumber === 'number'
      ? pages.filter((p) => p.pageNumber === options.currentPageNumber)
      : pages;

  return selected
    .map((page) => {
      const header = `--- Page ${page.pageNumber} of ${totalPages} ---`;
      if (page.kind === 'has-text') {
        return `${header}\n${page.text}`;
      }
      if (page.kind === 'image-only-likely') {
        return `${header}\n[No selectable text found on this page — likely a scanned or image-only page]`;
      }
      return `${header}\n[No text content on this page]`;
    })
    .join('\n\n')
    .trimEnd()
    .concat('\n');
}

/**
 * Bounded concurrency queue for low-resolution thumbnail generation so mobile devices
 * never run dozens of simultaneous PDF.js page renders.
 */
export function createBoundedTaskQueue(maxConcurrent = 2) {
  const limit = Math.max(1, maxConcurrent);
  let active = 0;
  const pending: Array<() => void> = [];

  const pump = () => {
    while (active < limit && pending.length > 0) {
      const next = pending.shift();
      if (next) next();
    }
  };

  return {
    enqueue<T>(work: () => Promise<T>): Promise<T> {
      return new Promise<T>((resolve, reject) => {
        const run = () => {
          active += 1;
          work()
            .then(resolve, reject)
            .finally(() => {
              active = Math.max(0, active - 1);
              pump();
            });
        };
        pending.push(run);
        pump();
      });
    },
    get activeCount() {
      return active;
    },
    get queuedCount() {
      return pending.length;
    },
  };
}

async function loadPdfJsRuntime() {
  const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
  // Use the official legacy build of pdfjs-dist@6.5.438 paired with its matching local worker
  // so Android/Safari browsers without ES2025 Promise.try (and Node verification) run reliably.
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');

  if (isBrowser && !workerConfigured) {
    const workerModule = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url');
    pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;
    workerConfigured = true;
  }

  return pdfjs;
}

/**
 * Loads a validated PDF document into an isolated, cleanly destructible PDF.js session.
 * Never mutates the caller's source buffer, never executes PDF JS, and enforces device caps.
 */
export async function loadPdfDocumentSession(
  source: Blob | Uint8Array | ArrayBuffer,
  options: LoadPdfDocumentOptions = {}
): Promise<PdfDocumentSession> {
  const fileName = options.fileName ?? 'document.pdf';
  const limits = options.limits ?? getDeviceFileLimits();

  throwIfAborted(options.signal, `Validating "${fileName}"`);
  await validatePdfInputPreRead(source, fileName, limits);
  throwIfAborted(options.signal, `Reading "${fileName}"`);

  let rawBytes: Uint8Array;
  if (isBlobLike(source)) {
    rawBytes = new Uint8Array(await source.arrayBuffer());
  } else if (source instanceof Uint8Array) {
    rawBytes = new Uint8Array(source.slice(0));
  } else {
    rawBytes = new Uint8Array(source.slice(0));
  }
  const sizeBytes = rawBytes.byteLength;

  throwIfAborted(options.signal, `Initializing PDF engine for "${fileName}"`);

  const pdfjs = await loadPdfJsRuntime();
  throwIfAborted(options.signal, `Parsing "${fileName}"`);

  const loadingTask = pdfjs.getDocument({
    data: rawBytes,
    password: options.password,
    useSystemFonts: true,
    enableXfa: false,
  });

  const onAbortDuringLoad = () => {
    loadingTask.destroy().catch(() => {
      // ignore destroy race
    });
  };
  if (options.signal) {
    if (options.signal.aborted) {
      onAbortDuringLoad();
      throwIfAborted(options.signal, `Loading "${fileName}"`);
    }
    options.signal.addEventListener('abort', onAbortDuringLoad, { once: true });
  }

  let pdfDoc: Awaited<typeof loadingTask.promise>;
  try {
    pdfDoc = await loadingTask.promise;
  } catch (err) {
    try {
      await loadingTask.destroy();
    } catch {
      // ignore cleanup error
    }
    if (options.signal?.aborted) {
      throwIfAborted(options.signal, `Loading "${fileName}"`);
    }
    throw mapPdfJsError(err, fileName);
  } finally {
    options.signal?.removeEventListener('abort', onAbortDuringLoad);
  }

  if (options.signal?.aborted) {
    try {
      await pdfDoc.cleanup();
      await loadingTask.destroy();
    } catch {
      // ignore
    }
    throwIfAborted(options.signal, `Opening "${fileName}"`);
  }

  // Read available document metadata safely (never throws if absent)
  let infoObj: Record<string, unknown> = {};
  try {
    const meta = await pdfDoc.getMetadata();
    if (meta && meta.info && typeof meta.info === 'object') {
      infoObj = meta.info as Record<string, unknown>;
    }
  } catch {
    // Metadata dictionary optional
  }

  const readStringField = (key: string): string | null => {
    const val = infoObj[key];
    if (typeof val !== 'string') return null;
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  };

  const metadata: PdfDocumentMetadata = {
    pageCount: pdfDoc.numPages,
    title: readStringField('Title'),
    author: readStringField('Author'),
    subject: readStringField('Subject'),
    creator: readStringField('Creator'),
    producer: readStringField('Producer'),
    pdfFormatVersion: readStringField('PDFFormatVersion'),
    isEncrypted: Boolean(options.password),
  };

  let destroyed = false;
  let canvasRenderSeq = 0;
  const canvasRenderEpochs = new WeakMap<HTMLCanvasElement, number>();
  const activeCanvasTasks = new WeakMap<HTMLCanvasElement, { cancel: () => void }>();
  const activeTasksSet = new Set<{ cancel: () => void }>();
  const sessionId = `pdf-session-${++sessionSeq}`;

  const ensureAlive = () => {
    if (destroyed) {
      throw new UvoraFileError(
        createStructuredFileError('CANCELLED', 'PDF document session was closed.')
      );
    }
  };

  const cancelAllActive = () => {
    for (const t of activeTasksSet) {
      try {
        t.cancel();
      } catch {
        // ignore cancellation race
      }
    }
    activeTasksSet.clear();
  };

  const session: PdfDocumentSession = {
    sessionId,
    fileName,
    sizeBytes,
    pageCount: pdfDoc.numPages,
    metadata,
    get isDestroyed() {
      return destroyed;
    },

    async getPageDimensions(pageIndex: number): Promise<PdfPageDimensions> {
      ensureAlive();
      if (pageIndex < 0 || pageIndex >= pdfDoc.numPages) {
        throw new UvoraFileError(
          createStructuredFileError(
            'CORRUPT_INPUT',
            `Page ${pageIndex + 1} is out of bounds (1–${pdfDoc.numPages}).`
          )
        );
      }
      const page = await pdfDoc.getPage(pageIndex + 1);
      const vp = page.getViewport({ scale: 1 });
      return {
        widthPt: Math.round(vp.width),
        heightPt: Math.round(vp.height),
        rotation: normalizePdfRotation(page.rotate || 0),
      };
    },

    async renderPageToCanvas(
      pageIndex: number,
      canvas: HTMLCanvasElement,
      renderOpts: RenderPdfPageOptions
    ): Promise<PdfCanvasRenderResult | null> {
      if (destroyed || renderOpts.signal?.aborted) return null;
      if (pageIndex < 0 || pageIndex >= pdfDoc.numPages) {
        throw new UvoraFileError(
          createStructuredFileError(
            'CORRUPT_INPUT',
            `Cannot render page ${pageIndex + 1}: document has ${pdfDoc.numPages} page(s).`
          )
        );
      }

      const myEpoch = ++canvasRenderSeq;
      canvasRenderEpochs.set(canvas, myEpoch);

      const prevTask = activeCanvasTasks.get(canvas);
      if (prevTask) {
        try {
          prevTask.cancel();
        } catch {
          // ignore cancellation race
        }
        activeTasksSet.delete(prevTask);
      }

      const renderLimits = renderOpts.limits ?? limits;
      const page = await pdfDoc.getPage(pageIndex + 1);
      if (destroyed || renderOpts.signal?.aborted || canvasRenderEpochs.get(canvas) !== myEpoch) {
        return null;
      }

      const totalRotation = normalizePdfRotation((page.rotate || 0) + (renderOpts.extraRotation ?? 0));
      const baseViewport = page.getViewport({ scale: 1, rotation: totalRotation });
      const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
      const metrics = computeSafeCanvasRenderMetrics(
        baseViewport.width,
        baseViewport.height,
        renderOpts.scale,
        dpr,
        renderLimits
      );

      const viewport = page.getViewport({
        scale: metrics.effectiveScale,
        rotation: totalRotation,
      });

      canvas.width = metrics.pixelWidth;
      canvas.height = metrics.pixelHeight;
      canvas.style.width = `${metrics.cssWidth}px`;
      canvas.style.height = `${metrics.cssHeight}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new UvoraFileError(
          createStructuredFileError(
            'MEMORY_LIMIT',
            'Browser could not allocate a 2D canvas context for this PDF page.'
          )
        );
      }

      ctx.setTransform(metrics.effectiveDpr, 0, 0, metrics.effectiveDpr, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, viewport.width, viewport.height);

      const renderTask = page.render({
        canvas,
        canvasContext: ctx,
        viewport,
      });

      activeCanvasTasks.set(canvas, renderTask);
      activeTasksSet.add(renderTask);

      const onAbort = () => {
        try {
          renderTask.cancel();
        } catch {
          // ignore
        }
      };
      renderOpts.signal?.addEventListener('abort', onAbort, { once: true });

      try {
        await renderTask.promise;
      } catch (err) {
        const errName = err instanceof Error ? err.name : '';
        if (errName === 'RenderingCancelledException' || destroyed || renderOpts.signal?.aborted) {
          return null;
        }
        throw mapPdfJsError(err, `${fileName} (page ${pageIndex + 1})`);
      } finally {
        renderOpts.signal?.removeEventListener('abort', onAbort);
        if (activeCanvasTasks.get(canvas) === renderTask) {
          activeCanvasTasks.delete(canvas);
        }
        activeTasksSet.delete(renderTask);
      }

      if (destroyed || renderOpts.signal?.aborted || canvasRenderEpochs.get(canvas) !== myEpoch) {
        return null;
      }

      return {
        cssWidth: metrics.cssWidth,
        cssHeight: metrics.cssHeight,
        pixelWidth: metrics.pixelWidth,
        pixelHeight: metrics.pixelHeight,
        effectiveScale: metrics.effectiveScale,
        totalRotation,
      };
    },

    async renderThumbnailDataUrl(
      pageIndex: number,
      thumbOpts: RenderThumbnailOptions = {}
    ): Promise<string | null> {
      if (destroyed || thumbOpts.signal?.aborted) return null;
      if (typeof document === 'undefined') return null;
      if (pageIndex < 0 || pageIndex >= pdfDoc.numPages) return null;

      const maxWidth = Math.max(72, Math.min(240, thumbOpts.maxWidth ?? 160));
      const page = await pdfDoc.getPage(pageIndex + 1);
      if (destroyed || thumbOpts.signal?.aborted) return null;

      const totalRotation = normalizePdfRotation((page.rotate || 0) + (thumbOpts.extraRotation ?? 0));
      const baseViewport = page.getViewport({ scale: 1, rotation: totalRotation });
      const thumbScale = Math.max(0.12, Math.min(0.6, maxWidth / Math.max(1, baseViewport.width)));
      const viewport = page.getViewport({ scale: thumbScale, rotation: totalRotation });

      const offscreen = document.createElement('canvas');
      offscreen.width = Math.max(1, Math.floor(viewport.width));
      offscreen.height = Math.max(1, Math.floor(viewport.height));

      const ctx = offscreen.getContext('2d');
      if (!ctx) {
        offscreen.width = 0;
        offscreen.height = 0;
        return null;
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, offscreen.width, offscreen.height);

      const renderTask = page.render({
        canvas: offscreen,
        canvasContext: ctx,
        viewport,
      });
      activeTasksSet.add(renderTask);

      const onAbort = () => {
        try {
          renderTask.cancel();
        } catch {
          // ignore
        }
      };
      thumbOpts.signal?.addEventListener('abort', onAbort, { once: true });

      try {
        await renderTask.promise;
        if (destroyed || thumbOpts.signal?.aborted) return null;
        return offscreen.toDataURL('image/jpeg', 0.82);
      } catch (err) {
        const errName = err instanceof Error ? err.name : '';
        if (errName === 'RenderingCancelledException' || destroyed || thumbOpts.signal?.aborted) {
          return null;
        }
        return null;
      } finally {
        thumbOpts.signal?.removeEventListener('abort', onAbort);
        activeTasksSet.delete(renderTask);
        // Always release offscreen canvas GPU backing store immediately
        offscreen.width = 0;
        offscreen.height = 0;
      }
    },

    async extractPageText(pageIndex: number, signal?: AbortSignal): Promise<PdfExtractedPageText> {
      ensureAlive();
      throwIfAborted(signal, `Extracting page ${pageIndex + 1}`);
      if (pageIndex < 0 || pageIndex >= pdfDoc.numPages) {
        throw new UvoraFileError(
          createStructuredFileError(
            'CORRUPT_INPUT',
            `Page ${pageIndex + 1} is out of bounds (1–${pdfDoc.numPages}).`
          )
        );
      }

      const page = await pdfDoc.getPage(pageIndex + 1);
      throwIfAborted(signal, `Extracting text on page ${pageIndex + 1}`);

      const content = await page.getTextContent();
      const text = assembleTextFromPdfItems(
        content.items as ReadonlyArray<{
          str?: string;
          hasEOL?: boolean;
          width?: number;
          transform?: ReadonlyArray<number>;
        }>
      );

      let imageOpCount = 0;
      if (text.length === 0) {
        try {
          const opList = await page.getOperatorList();
          if (opList && Array.isArray(opList.fnArray)) {
            for (let i = 0; i < opList.fnArray.length; i += 1) {
              if (IMAGE_OPERATOR_IDS.has(opList.fnArray[i])) {
                imageOpCount += 1;
              }
            }
          }
        } catch {
          // Operator list inspection is best-effort
        }
      }

      const kind: PdfPageTextKind =
        text.length > 0
          ? 'has-text'
          : imageOpCount > 0
            ? 'image-only-likely'
            : 'empty';

      return {
        pageNumber: pageIndex + 1,
        text,
        charCount: text.length,
        kind,
        imageOpCount,
      };
    },

    async extractAllText(extractOpts = {}): Promise<PdfDocumentTextExtraction> {
      ensureAlive();
      const total = pdfDoc.numPages;
      const pages: PdfExtractedPageText[] = [];
      let totalChars = 0;
      let textPageCount = 0;
      let likelyScannedPageCount = 0;
      let emptyPageCount = 0;

      for (let i = 0; i < total; i += 1) {
        ensureAlive();
        throwIfAborted(extractOpts.signal, `Extracting text from page ${i + 1} of ${total}`);
        extractOpts.onProgress?.(i, total, `Extracting text from page ${i + 1} of ${total}…`);

        const extracted = await session.extractPageText(i, extractOpts.signal);
        pages.push(extracted);
        totalChars += extracted.charCount;
        if (extracted.kind === 'has-text') textPageCount += 1;
        else if (extracted.kind === 'image-only-likely') likelyScannedPageCount += 1;
        else emptyPageCount += 1;

        extractOpts.onProgress?.(i + 1, total, `Extracted page ${i + 1} of ${total}`);
        if ((i + 1) % 3 === 0) {
          await yieldToMainThread();
        }
      }

      return {
        pages,
        totalChars,
        textPageCount,
        likelyScannedPageCount,
        emptyPageCount,
        hasAnyText: totalChars > 0,
      };
    },

    cancelActiveRenders: cancelAllActive,

    async destroy(): Promise<void> {
      if (destroyed) return;
      destroyed = true;
      cancelAllActive();
      try {
        await pdfDoc.cleanup();
      } catch {
        // ignore cleanup race
      }
      try {
        await loadingTask.destroy();
      } catch {
        // ignore destroy race
      }
    },
  };

  return session;
}

/**
 * Generates a 3-page sample PDF locally as a browser `File` so users can immediately test
 * reading, zooming, page jumping, text extraction, Unicode search, and organizer tools.
 */
export async function createSampleReaderPdfFile(): Promise<File> {
  const { createSampleDemoPdf } = await import('../pdfEngine');
  const demo = await createSampleDemoPdf();
  return new File(
    [demo.bytes.buffer.slice(demo.bytes.byteOffset, demo.bytes.byteOffset + demo.bytes.byteLength) as ArrayBuffer],
    demo.fileName,
    {
      type: 'application/pdf',
      lastModified: Date.now(),
    }
  );
}
