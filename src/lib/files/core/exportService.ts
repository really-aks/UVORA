/**
 * Standardized browser-local export, download, ZIP bundling, and blob URL lifecycle
 * service for UVORA File & Document Studio.
 * Reuses existing filename & byte formatting helpers from `../downloadHelper` without altering them.
 */

import {
  buildExportFilename,
  formatFileBytes,
  sanitizeFilename,
} from '../downloadHelper';
import {
  UvoraFileError,
  createStructuredFileError,
  throwIfAborted,
  yieldToMainThread,
} from './taskLifecycle';

export { buildExportFilename, formatFileBytes, sanitizeFilename };

/**
 * 10-second mobile-safe revocation delay (Stage 2 §5.2) so Android Chrome and iOS Safari
 * have ample time to hand off the Blob URL to the system download manager.
 */
export const SAFE_MOBILE_REVOKE_DELAY_MS = 10_000;

export interface ObjectUrlAdapter {
  createObjectURL: (blob: Blob) => string;
  revokeObjectURL: (url: string) => void;
}

const DEFAULT_URL_ADAPTER: ObjectUrlAdapter = {
  createObjectURL: (blob: Blob) => URL.createObjectURL(blob),
  revokeObjectURL: (url: string) => URL.revokeObjectURL(url),
};

/**
 * Tracks created `blob:` URLs so components and session stores can revoke them
 * deterministically on file replace, session clear, or component unmount.
 */
export class ObjectUrlRegistry {
  private readonly activeUrls = new Set<string>();
  private readonly adapter: ObjectUrlAdapter;

  constructor(adapter: ObjectUrlAdapter = DEFAULT_URL_ADAPTER) {
    this.adapter = adapter;
  }

  public create(blob: Blob): string {
    const url = this.adapter.createObjectURL(blob);
    this.activeUrls.add(url);
    return url;
  }

  public has(url: string): boolean {
    return this.activeUrls.has(url);
  }

  public get size(): number {
    return this.activeUrls.size;
  }

  public revoke(url: string): boolean {
    if (!this.activeUrls.has(url)) return false;
    this.activeUrls.delete(url);
    try {
      this.adapter.revokeObjectURL(url);
    } catch {
      // Ignore host-level revoke exceptions during teardown
    }
    return true;
  }

  public revokeAll(): number {
    const count = this.activeUrls.size;
    for (const url of this.activeUrls) {
      try {
        this.adapter.revokeObjectURL(url);
      } catch {
        // Ignore teardown exceptions
      }
    }
    this.activeUrls.clear();
    return count;
  }
}

export interface ExportSummaryInput {
  fileName: string;
  outputBytes: number;
  sourceBytes?: number | null;
  lossyNotice?: string | null;
}

export interface ExportSummary {
  fileName: string;
  outputBytes: number;
  outputSizeFormatted: string;
  sourceBytes: number | null;
  sourceSizeFormatted: string | null;
  byteDelta: number | null;
  percentDelta: number | null;
  signedDeltaLabel: string | null;
  lossyNotice: string | null;
}

export function computeExportSummary(input: ExportSummaryInput): ExportSummary {
  const safeOutputBytes = Math.max(0, Math.round(input.outputBytes));
  const hasSource =
    typeof input.sourceBytes === 'number' &&
    Number.isFinite(input.sourceBytes) &&
    input.sourceBytes >= 0;
  const safeSourceBytes = hasSource ? Math.round(input.sourceBytes as number) : null;

  let byteDelta: number | null = null;
  let percentDelta: number | null = null;
  let signedDeltaLabel: string | null = null;

  if (safeSourceBytes !== null) {
    byteDelta = safeOutputBytes - safeSourceBytes;
    if (safeSourceBytes > 0) {
      percentDelta = Math.round((byteDelta / safeSourceBytes) * 100);
      const sign = percentDelta > 0 ? '+' : '';
      signedDeltaLabel = `${sign}${percentDelta}%`;
    } else if (safeOutputBytes === 0) {
      percentDelta = 0;
      signedDeltaLabel = '0%';
    } else {
      percentDelta = null;
      signedDeltaLabel = `+${formatFileBytes(safeOutputBytes)}`;
    }
  }

  return {
    fileName: input.fileName,
    outputBytes: safeOutputBytes,
    outputSizeFormatted: formatFileBytes(safeOutputBytes),
    sourceBytes: safeSourceBytes,
    sourceSizeFormatted: safeSourceBytes !== null ? formatFileBytes(safeSourceBytes) : null,
    byteDelta,
    percentDelta,
    signedDeltaLabel,
    lossyNotice: input.lossyNotice ?? null,
  };
}

/**
 * Sanitizes a full filename (base + extension) safely for cross-OS downloads.
 */
export function sanitizeDownloadFilename(rawName: string, fallback = 'uvora-export.bin'): string {
  const trimmed = rawName
    .replace(/[\x00-\x1F\x7F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .trim();
  if (!trimmed) return fallback;

  const dot = trimmed.lastIndexOf('.');
  if (dot > 0 && dot < trimmed.length - 1) {
    const rawBase = trimmed.slice(0, dot);
    const rawExt = trimmed.slice(dot + 1);
    const safeBase = sanitizeFilename(rawBase, 'uvora-export');
    const safeExt = rawExt.replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase();
    return safeExt ? `${safeBase}.${safeExt}` : safeBase;
  }

  return sanitizeFilename(trimmed, fallback);
}

/**
 * Sanitizes an entry path placed inside a newly generated ZIP archive so
 * output archives never contain traversal segments, drive prefixes, or control chars.
 */
export function sanitizeZipEntryName(rawPath: string, fallback = 'file.bin'): string {
  const normalized = rawPath.replace(/\\/g, '/').replace(/^[a-zA-Z]:/, '');
  const segments = normalized
    .split('/')
    .map((segment) => segment.trim())
    .filter(
      (segment) =>
        segment.length > 0 &&
        segment !== '.' &&
        segment !== '..' &&
        !/^[a-zA-Z]:$/.test(segment)
    )
    .map((segment, index, arr) => {
      const isLeaf = index === arr.length - 1;
      return isLeaf
        ? sanitizeDownloadFilename(segment, fallback)
        : sanitizeFilename(segment, 'folder');
    });

  return segments.length > 0 ? segments.join('/') : fallback;
}

/**
 * Deduplicates entry names case-insensitively while preserving original casing and extensions
 * (e.g. `notes.txt`, `notes (2).txt`, `pages/p1 (2).png`).
 */
export function deduplicateEntryNames(names: readonly string[]): string[] {
  const usedLower = new Set<string>();
  const resolved: string[] = [];

  for (const rawName of names) {
    const clean = sanitizeZipEntryName(rawName, 'file');
    if (!usedLower.has(clean.toLowerCase())) {
      usedLower.add(clean.toLowerCase());
      resolved.push(clean);
      continue;
    }

    const slash = clean.lastIndexOf('/');
    const dir = slash >= 0 ? clean.slice(0, slash + 1) : '';
    const leaf = slash >= 0 ? clean.slice(slash + 1) : clean;
    const dot = leaf.lastIndexOf('.');
    const base = dot > 0 ? leaf.slice(0, dot) : leaf;
    const ext = dot > 0 ? leaf.slice(dot) : '';

    let counter = 2;
    let candidate = `${dir}${base} (${counter})${ext}`;
    while (usedLower.has(candidate.toLowerCase())) {
      counter += 1;
      candidate = `${dir}${base} (${counter})${ext}`;
    }

    usedLower.add(candidate.toLowerCase());
    resolved.push(candidate);
  }

  return resolved;
}

export interface ExportSingleBlobOptions {
  sourceBytes?: number | null;
  lossyNotice?: string | null;
  revokeDelayMs?: number;
}

/**
 * Triggers a browser download for a Blob with a mobile-safe 10-second URL revoke delay
 * and returns a structured ExportSummary (size + before/after delta).
 */
export function exportSingleBlob(
  blob: Blob,
  fileName: string,
  options: ExportSingleBlobOptions = {}
): ExportSummary {
  const safeName = sanitizeDownloadFilename(fileName);
  const revokeDelayMs = options.revokeDelayMs ?? SAFE_MOBILE_REVOKE_DELAY_MS;

  if (typeof document !== 'undefined' && typeof URL !== 'undefined') {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = safeName;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore teardown errors
      }
    }, revokeDelayMs);
  }

  return computeExportSummary({
    fileName: safeName,
    outputBytes: blob.size,
    sourceBytes: options.sourceBytes ?? null,
    lossyNotice: options.lossyNotice ?? null,
  });
}

export function exportTextFile(
  content: string,
  fileName: string,
  mimeType = 'text/plain;charset=utf-8',
  options: ExportSingleBlobOptions = {}
): ExportSummary {
  const blob = new Blob([content], { type: mimeType });
  return exportSingleBlob(blob, fileName, options);
}

export interface ZipExportEntry {
  name: string;
  data: Uint8Array | ArrayBuffer | Blob | string;
}

export interface BuildMultiFileZipOptions {
  archiveFileName?: string;
  compressionLevel?: number;
  sourceBytes?: number | null;
  lossyNotice?: string | null;
  signal?: AbortSignal;
  onProgress?: (completed: number, total: number, stageLabel: string) => void;
}

export interface BuiltMultiFileZip {
  bytes: Uint8Array;
  blob: Blob;
  entryNames: string[];
  entryCount: number;
  summary: ExportSummary;
}

/**
 * Builds a multi-file ZIP archive lazily via JSZip with sanitized & deduplicated entry paths,
 * AbortSignal cancellation checks, and real step progress reporting.
 */
export async function buildMultiFileZip(
  entries: readonly ZipExportEntry[],
  options: BuildMultiFileZipOptions = {}
): Promise<BuiltMultiFileZip> {
  throwIfAborted(options.signal, 'Starting ZIP bundle');

  if (entries.length === 0) {
    throw new UvoraFileError(
      createStructuredFileError(
        'EMPTY_FILE',
        'Cannot build a ZIP archive with zero entries.'
      )
    );
  }

  const archiveFileName = sanitizeDownloadFilename(
    options.archiveFileName ?? 'uvora-bundle.zip',
    'uvora-bundle.zip'
  );
  const safeNames = deduplicateEntryNames(entries.map((entry) => entry.name));
  const level =
    typeof options.compressionLevel === 'number'
      ? Math.max(0, Math.min(9, Math.round(options.compressionLevel)))
      : 6;

  const { default: JSZip } = await import('jszip');
  throwIfAborted(options.signal, 'Loading ZIP engine');

  const zip = new JSZip();
  const totalSteps = entries.length + 1;

  for (let i = 0; i < entries.length; i += 1) {
    throwIfAborted(options.signal, `Adding ${safeNames[i]}`);
    const entry = entries[i];
    const entryName = safeNames[i];

    if (entry.data instanceof Blob) {
      const buf = await entry.data.arrayBuffer();
      throwIfAborted(options.signal, `Adding ${entryName}`);
      zip.file(entryName, buf);
    } else {
      zip.file(entryName, entry.data);
    }

    options.onProgress?.(i + 1, totalSteps, `Added ${i + 1} of ${entries.length} files to archive…`);
    if ((i + 1) % 4 === 0) {
      await yieldToMainThread();
    }
  }

  throwIfAborted(options.signal, 'Compressing ZIP archive');
  options.onProgress?.(entries.length, totalSteps, 'Compressing ZIP archive…');

  const bytes = await zip.generateAsync({
    type: 'uint8array',
    compression: level > 0 ? 'DEFLATE' : 'STORE',
    compressionOptions: { level },
  });

  throwIfAborted(options.signal, 'Finalizing ZIP archive');
  options.onProgress?.(totalSteps, totalSteps, 'Archive ready');

  const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: 'application/zip',
  });

  const summary = computeExportSummary({
    fileName: archiveFileName,
    outputBytes: bytes.byteLength,
    sourceBytes: options.sourceBytes ?? null,
    lossyNotice: options.lossyNotice ?? null,
  });

  return {
    bytes,
    blob,
    entryNames: safeNames,
    entryCount: entries.length,
    summary,
  };
}

export async function exportMultiFileZip(
  entries: readonly ZipExportEntry[],
  archiveFileName: string,
  options: Omit<BuildMultiFileZipOptions, 'archiveFileName'> = {}
): Promise<BuiltMultiFileZip> {
  const built = await buildMultiFileZip(entries, {
    ...options,
    archiveFileName,
  });
  exportSingleBlob(built.blob, built.summary.fileName, {
    sourceBytes: options.sourceBytes ?? null,
    lossyNotice: options.lossyNotice ?? null,
  });
  return built;
}
