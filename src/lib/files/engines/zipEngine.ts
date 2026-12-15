/**
 * Browser-local ZIP Archive Inspection, Safe Single-Entry Extraction & Creation Engine
 * for UVORA `file-archive-inspector` (Group 1.1).
 *
 * Security & Memory Guarantees:
 * - Inspects ZIP central directory without inflating arbitrary payloads.
 * - Blocks zip-slip traversal paths (`..`, leading `/`, drive letters, NUL bytes).
 * - Enforces device-tier entry-count & uncompressed-size ceilings (both declared AND actual inflated bytes).
 * - Flags suspicious compression ratios (>100x) and password-encrypted entries cleanly.
 * - Never executes extracted content or renders untrusted HTML/SVG/JS in DOM.
 * - Reuses Group 1.0 `buildMultiFileZip`, `evaluateZipSafety`, `validateZipEntryPath`, and `getDeviceFileLimits`.
 */

import {
  type BuiltMultiFileZip,
  type DeviceFileLimits,
  type ZipExportEntry,
  type ZipSafetyEntryStat,
  UvoraFileError,
  buildMultiFileZip,
  createStructuredFileError,
  evaluateZipSafety,
  formatFileBytes,
  getDeviceFileLimits,
  inspectMagicBytesSync,
  sanitizeDownloadFilename,
  throwIfAborted,
  validateZipEntryPath,
  yieldToMainThread,
} from '../core';

export const MAX_SAFE_TEXT_PREVIEW_BYTES = 512 * 1024; // 512 KB cap for read-only text preview
export const MAX_ZIP_CREATE_FILES = 50;

export type ZipCompressionPreset = 'store' | 'fast' | 'balanced';

export const ZIP_COMPRESSION_PRESETS: Readonly<
  Record<ZipCompressionPreset, { label: string; level: number; note: string }>
> = Object.freeze({
  store: {
    label: 'Store (No compression)',
    level: 0,
    note: 'Fastest. Best for already-compressed files like JPG, PNG, MP4, or PDF.',
  },
  fast: {
    label: 'Fast',
    level: 3,
    note: 'Quick deflate pass with light size savings.',
  },
  balanced: {
    label: 'Balanced (Default)',
    level: 6,
    note: 'Good compression ratio for text, CSV, JSON, and documents.',
  },
});

/**
 * Only strictly passive plain-text extensions may be shown in the read-only `<pre>` preview.
 * HTML, SVG, JS, and executables are intentionally excluded from inline preview.
 */
const SAFE_PLAIN_TEXT_PREVIEW_EXTS = new Set([
  'txt',
  'md',
  'markdown',
  'json',
  'csv',
  'tsv',
  'xml',
  'yaml',
  'yml',
  'log',
  'ini',
  'toml',
]);

export interface ZipArchiveEntryInfo {
  path: string;
  name: string;
  directoryPath: string;
  sanitizedFlatName: string;
  isDirectory: boolean;
  compressedBytes: number;
  uncompressedBytes: number;
  compressionRatio: number | null;
  lastModifiedIso: string | null;
  isSafePath: boolean;
  blockedReason: string | null;
  isEncrypted: boolean;
  canPreviewSafeText: boolean;
}

export interface ZipArchiveInspection {
  archiveName: string;
  archiveSizeBytes: number;
  fileCount: number;
  folderCount: number;
  totalCompressedBytes: number;
  totalUncompressedBytes: number;
  overallSavingsPercent: number | null;
  isEmptyArchive: boolean;
  suspiciousRatioWarning: boolean;
  unsafeEntryCount: number;
  encryptedEntryCount: number;
  duplicatePathCount: number;
  entries: ZipArchiveEntryInfo[];
}

export interface InspectZipArchiveOptions {
  limits?: Readonly<DeviceFileLimits>;
  signal?: AbortSignal;
  onProgress?: (completed: number, total: number, stageLabel: string) => void;
}

interface JSZipInternalData {
  compressedSize?: number;
  uncompressedSize?: number;
  bitFlag?: number;
  crc32?: number;
}

const CRC32_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function updateCrc32(current: number, chunk: Uint8Array): number {
  let crc = current;
  for (let i = 0; i < chunk.byteLength; i += 1) {
    crc = CRC32_TABLE[(crc ^ chunk[i]) & 0xff] ^ (crc >>> 8);
  }
  return crc;
}

interface JSZipInternalStream {
  on: (event: string, cb: (...args: unknown[]) => void) => JSZipInternalStream;
  pause: () => JSZipInternalStream;
  resume: () => JSZipInternalStream;
}

interface JSZipObjectWithInternal {
  name: string;
  unsafeOriginalName?: string;
  dir: boolean;
  date?: Date;
  _data?: JSZipInternalData;
  async: (type: 'uint8array' | 'string') => Promise<Uint8Array | string>;
  internalStream?: (type: 'uint8array') => JSZipInternalStream;
}

function readZipEntryStats(entry: JSZipObjectWithInternal): {
  compressedBytes: number;
  uncompressedBytes: number;
  isEncrypted: boolean;
} {
  const internal = entry._data;
  const compressedBytes =
    typeof internal?.compressedSize === 'number' && internal.compressedSize >= 0
      ? internal.compressedSize
      : 0;
  const uncompressedBytes =
    typeof internal?.uncompressedSize === 'number' && internal.uncompressedSize >= 0
      ? internal.uncompressedSize
      : 0;
  // ZIP general purpose bit flag bit 0 (0x0001) indicates traditional/AES encryption
  const isEncrypted =
    typeof internal?.bitFlag === 'number' ? (internal.bitFlag & 0x0001) !== 0 : false;
  return { compressedBytes, uncompressedBytes, isEncrypted };
}

function splitEntryPathParts(entryPath: string): { directoryPath: string; name: string } {
  const normalized = entryPath.replace(/\\/g, '/').replace(/\/+$/, '');
  const slash = normalized.lastIndexOf('/');
  if (slash < 0) {
    return { directoryPath: '', name: normalized || entryPath };
  }
  return {
    directoryPath: normalized.slice(0, slash),
    name: normalized.slice(slash + 1) || normalized,
  };
}

function getLowerExtension(name: string): string {
  const dot = name.lastIndexOf('.');
  if (dot <= 0 || dot === name.length - 1) return '';
  return name.slice(dot + 1).toLowerCase();
}

/**
 * Inspects a ZIP archive central directory locally WITHOUT inflating entry payloads.
 * Enforces device-tier entry count & uncompressed-size caps and flags zip-slip / suspicious ratios.
 */
export async function inspectZipArchive(
  blob: Blob,
  archiveName: string,
  options: InspectZipArchiveOptions = {}
): Promise<ZipArchiveInspection> {
  const limits = options.limits ?? getDeviceFileLimits();
  throwIfAborted(options.signal, 'Starting ZIP inspection');

  if (blob.size === 0) {
    throw new UvoraFileError(
      createStructuredFileError(
        'EMPTY_FILE',
        `"${archiveName}" is 0 bytes and is not a valid ZIP archive.`
      )
    );
  }

  if (blob.size > limits.standardHardLimitBytes) {
    throw new UvoraFileError(
      createStructuredFileError(
        'SIZE_EXCEEDED',
        `"${archiveName}" (${formatFileBytes(blob.size)}) exceeds the ${formatFileBytes(limits.standardHardLimitBytes)} ${limits.tier} archive limit.`
      )
    );
  }

  options.onProgress?.(0, 3, 'Reading ZIP central directory…');
  const buffer = await blob.arrayBuffer();
  throwIfAborted(options.signal, 'Loading ZIP archive');

  const { default: JSZip } = await import('jszip');
  let zip: InstanceType<typeof JSZip>;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const lower = msg.toLowerCase();
    if (lower.includes('encrypted') || lower.includes('password')) {
      throw new UvoraFileError(
        createStructuredFileError(
          'ENCRYPTED_FILE',
          'Password-protected ZIP archives are not supported in V1.',
          {
            recoveryHint: 'Decrypt or re-pack the archive without a password first.',
          }
        )
      );
    }
    throw new UvoraFileError(
      createStructuredFileError(
        'CORRUPT_INPUT',
        `Could not parse "${archiveName}" as a valid ZIP archive (${msg}).`
      )
    );
  }

  throwIfAborted(options.signal, 'Analyzing archive entries');
  options.onProgress?.(1, 3, 'Checking archive safety limits…');

  const rawEntries = Object.values(zip.files) as unknown as JSZipObjectWithInternal[];
  const safetyStats: ZipSafetyEntryStat[] = rawEntries.map((item) => {
    const stats = readZipEntryStats(item);
    const rawArchivePath = item.unsafeOriginalName ?? item.name;
    return {
      path: rawArchivePath,
      compressedBytes: stats.compressedBytes,
      uncompressedBytes: stats.uncompressedBytes,
      isDirectory: item.dir,
    };
  });

  const safety = evaluateZipSafety(safetyStats, limits);
  if (!safety.ok && safety.error) {
    throw new UvoraFileError(safety.error);
  }

  options.onProgress?.(2, 3, `Indexing ${rawEntries.length} archive entries…`);

  const entries: ZipArchiveEntryInfo[] = [];
  const seenNormalizedPaths = new Set<string>();
  let fileCount = 0;
  let folderCount = 0;
  let unsafeEntryCount = 0;
  let encryptedEntryCount = 0;
  let duplicatePathCount = 0;
  let singleEntrySuspiciousRatio = false;

  for (let i = 0; i < rawEntries.length; i += 1) {
    const item = rawEntries[i];
    const rawArchivePath = item.unsafeOriginalName ?? item.name;
    const normalizedKey = rawArchivePath.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
    if (seenNormalizedPaths.has(normalizedKey)) {
      duplicatePathCount += 1;
    } else {
      seenNormalizedPaths.add(normalizedKey);
    }
    const stats = readZipEntryStats(item);
    const pathCheck = validateZipEntryPath(rawArchivePath);
    const parts = splitEntryPathParts(rawArchivePath);

    if (item.dir) {
      folderCount += 1;
    } else {
      fileCount += 1;
    }

    if (!pathCheck.safe) {
      unsafeEntryCount += 1;
    }
    if (stats.isEncrypted) {
      encryptedEntryCount += 1;
    }

    const ratio =
      !item.dir && stats.compressedBytes > 0
        ? Math.round((stats.uncompressedBytes / stats.compressedBytes) * 10) / 10
        : null;

    if (ratio !== null && ratio > 100 && stats.uncompressedBytes > 1024 * 1024) {
      singleEntrySuspiciousRatio = true;
    }

    const ext = getLowerExtension(parts.name);
    const canPreviewSafeText =
      !item.dir &&
      pathCheck.safe &&
      !stats.isEncrypted &&
      SAFE_PLAIN_TEXT_PREVIEW_EXTS.has(ext) &&
      stats.uncompressedBytes <= MAX_SAFE_TEXT_PREVIEW_BYTES;

    const blockedReason = !pathCheck.safe
      ? pathCheck.reason ?? 'Unsafe archive path blocked.'
      : stats.isEncrypted
        ? 'Encrypted entry — password-protected ZIP entries are not supported in V1.'
        : null;

    entries.push({
      path: rawArchivePath,
      name: parts.name,
      directoryPath: parts.directoryPath,
      sanitizedFlatName: sanitizeDownloadFilename(pathCheck.sanitizedFlatName, 'extracted-file'),
      isDirectory: item.dir,
      compressedBytes: stats.compressedBytes,
      uncompressedBytes: stats.uncompressedBytes,
      compressionRatio: ratio,
      lastModifiedIso:
        item.date instanceof Date && !Number.isNaN(item.date.getTime())
          ? item.date.toISOString()
          : null,
      isSafePath: pathCheck.safe,
      blockedReason,
      isEncrypted: stats.isEncrypted,
      canPreviewSafeText,
    });

    if ((i + 1) % 250 === 0) {
      throwIfAborted(options.signal, `Indexing entry ${i + 1} of ${rawEntries.length}`);
      await yieldToMainThread();
    }
  }

  // Sort folders first, then alphabetically by path for predictable browsing
  entries.sort((a, b) => {
    if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
    return a.path.localeCompare(b.path);
  });

  const overallSavingsPercent =
    safety.totalUncompressedBytes > 0
      ? Math.round(
          ((safety.totalUncompressedBytes - safety.totalCompressedBytes) /
            safety.totalUncompressedBytes) *
            100
        )
      : null;

  options.onProgress?.(3, 3, 'Archive indexed');

  return {
    archiveName,
    archiveSizeBytes: blob.size,
    fileCount,
    folderCount,
    totalCompressedBytes: safety.totalCompressedBytes,
    totalUncompressedBytes: safety.totalUncompressedBytes,
    overallSavingsPercent,
    isEmptyArchive: entries.length === 0,
    suspiciousRatioWarning: safety.suspiciousRatioWarning || singleEntrySuspiciousRatio,
    unsafeEntryCount,
    encryptedEntryCount,
    duplicatePathCount,
    entries,
  };
}

export interface ExtractedZipEntryResult {
  originalPath: string;
  safeDownloadName: string;
  bytes: Uint8Array;
  blob: Blob;
  actualBytes: number;
  detectedLabel: string;
  isExecutable: boolean;
}

export interface ExtractZipEntryOptions {
  limits?: Readonly<DeviceFileLimits>;
  maxExtractBytes?: number;
  signal?: AbortSignal;
}

/**
 * Safely extracts ONE verified file entry from a ZIP archive into an isolated in-memory Blob.
 * - Blocks traversal paths (`ZIP_SLIP_BLOCKED`).
 * - Blocks encrypted entries (`ENCRYPTED_FILE`).
 * - Verifies BOTH declared and actual inflated byte counts against `maxExtractBytes` (`ZIP_BOMB_GUARD`).
 * - Flattens & sanitizes the download filename so output can never escape the intended virtual output.
 * - Never executes extracted content.
 */
export async function extractZipEntrySafely(
  archiveBlob: Blob,
  entryPath: string,
  options: ExtractZipEntryOptions = {}
): Promise<ExtractedZipEntryResult> {
  const limits = options.limits ?? getDeviceFileLimits();
  const maxBytes = options.maxExtractBytes ?? limits.maxZipUncompressedBytes;

  throwIfAborted(options.signal, `Preparing to extract ${entryPath}`);

  const pathCheck = validateZipEntryPath(entryPath);
  if (!pathCheck.safe) {
    throw new UvoraFileError(
      createStructuredFileError(
        'ZIP_SLIP_BLOCKED',
        `Blocked unsafe archive path "${entryPath}": ${pathCheck.reason ?? 'path traversal detected'}.`
      )
    );
  }

  const buffer = await archiveBlob.arrayBuffer();
  throwIfAborted(options.signal, `Reading archive for ${entryPath}`);

  const { default: JSZip } = await import('jszip');
  let zip: InstanceType<typeof JSZip>;
  try {
    // Keep checkCRC32 disabled during loadAsync because JSZip's checkCRC32 eagerly inflates
    // every entry in the archive before per-entry zip-bomb guards can run. We verify CRC-32
    // incrementally on ONLY the requested entry during bounded extraction below.
    zip = await JSZip.loadAsync(buffer);
  } catch (err) {
    throw new UvoraFileError(
      createStructuredFileError(
        'CORRUPT_INPUT',
        err instanceof Error ? err.message : 'Archive could not be opened for extraction.'
      )
    );
  }

  const rawEntry = zip.files[entryPath] as unknown as JSZipObjectWithInternal | undefined;
  if (!rawEntry || rawEntry.dir) {
    throw new UvoraFileError(
      createStructuredFileError(
        'CORRUPT_INPUT',
        `Entry "${entryPath}" was not found as a file inside this archive.`
      )
    );
  }

  // Re-validate JSZip's original unnormalized path so traversal entries like
  // `../../evil.txt` cannot be extracted even via their JSZip-normalized key `evil.txt`.
  const originalArchivePath = rawEntry.unsafeOriginalName ?? rawEntry.name;
  const originalPathCheck = validateZipEntryPath(originalArchivePath);
  if (!originalPathCheck.safe) {
    throw new UvoraFileError(
      createStructuredFileError(
        'ZIP_SLIP_BLOCKED',
        `Blocked unsafe archive path "${originalArchivePath}": ${originalPathCheck.reason ?? 'path traversal detected'}.`
      )
    );
  }

  const stats = readZipEntryStats(rawEntry);
  if (stats.isEncrypted) {
    throw new UvoraFileError(
      createStructuredFileError(
        'ENCRYPTED_FILE',
        `"${entryPath}" is password-protected and cannot be extracted in V1.`
      )
    );
  }

  if (stats.uncompressedBytes > maxBytes) {
    throw new UvoraFileError(
      createStructuredFileError(
        'ZIP_BOMB_GUARD',
        `"${entryPath}" declares ${formatFileBytes(stats.uncompressedBytes)}, exceeding the ${formatFileBytes(maxBytes)} safe extraction ceiling.`
      )
    );
  }

  // Inflate incrementally via internalStream when available so forged-header bombs
  // trigger ZIP_BOMB_GUARD and drop chunk references BEFORE allocating a giant contiguous Uint8Array.
  let bytes: Uint8Array;
  let runningCrc = 0xffffffff;
  try {
    if (typeof rawEntry.internalStream === 'function') {
      bytes = await new Promise<Uint8Array>((resolve, reject) => {
        const chunks: Uint8Array[] = [];
        let receivedBytes = 0;
        let settled = false;
        const stream = rawEntry.internalStream!('uint8array');

        const failWith = (err: Error) => {
          if (settled) return;
          settled = true;
          chunks.length = 0;
          try {
            stream.pause();
          } catch {
            // Ignore pause errors
          }
          reject(err);
        };

        const onAbort = () => {
          failWith(
            new UvoraFileError(
              createStructuredFileError('CANCELLED', `Cancelled while extracting "${entryPath}".`)
            )
          );
        };

        if (options.signal) {
          if (options.signal.aborted) {
            onAbort();
            return;
          }
          options.signal.addEventListener('abort', onAbort, { once: true });
        }

        const detachAbort = () => {
          options.signal?.removeEventListener('abort', onAbort);
        };

        stream
          .on('data', (chunkUnknown: unknown) => {
            if (settled) return;
            if (options.signal?.aborted) {
              detachAbort();
              onAbort();
              return;
            }
            const chunk = chunkUnknown as Uint8Array;
            receivedBytes += chunk.byteLength;
            if (receivedBytes > maxBytes) {
              detachAbort();
              failWith(
                new UvoraFileError(
                  createStructuredFileError(
                    'ZIP_BOMB_GUARD',
                    `"${entryPath}" inflated beyond ${formatFileBytes(maxBytes)}, exceeding the safe extraction ceiling.`
                  )
                )
              );
              return;
            }
            runningCrc = updateCrc32(runningCrc, chunk);
            chunks.push(chunk);
          })
          .on('error', (errUnknown: unknown) => {
            detachAbort();
            failWith(errUnknown instanceof Error ? errUnknown : new Error(String(errUnknown)));
          })
          .on('end', () => {
            detachAbort();
            if (settled) return;
            settled = true;
            const merged = new Uint8Array(receivedBytes);
            let offset = 0;
            for (const c of chunks) {
              merged.set(c, offset);
              offset += c.byteLength;
            }
            chunks.length = 0;
            resolve(merged);
          })
          .resume();
      });
    } else {
      bytes = (await rawEntry.async('uint8array')) as Uint8Array;
      runningCrc = updateCrc32(runningCrc, bytes);
    }
  } catch (err) {
    if (err instanceof UvoraFileError) {
      throw err;
    }
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes('encrypted') || msg.toLowerCase().includes('password')) {
      throw new UvoraFileError(
        createStructuredFileError(
          'ENCRYPTED_FILE',
          `"${entryPath}" is password-protected and cannot be extracted in V1.`
        )
      );
    }
    throw new UvoraFileError(
      createStructuredFileError(
        'CORRUPT_INPUT',
        `Failed to inflate "${entryPath}": ${msg}`
      )
    );
  }

  throwIfAborted(options.signal, `Validating extracted bytes for ${entryPath}`);

  // Final verification of actual inflated byte length
  if (bytes.byteLength > maxBytes) {
    throw new UvoraFileError(
      createStructuredFileError(
        'ZIP_BOMB_GUARD',
        `"${entryPath}" inflated to ${formatFileBytes(bytes.byteLength)}, exceeding the ${formatFileBytes(maxBytes)} safe extraction ceiling.`
      )
    );
  }

  // Verify IEEE 802.3 CRC-32 against Central Directory header to catch silent payload bit-rot
  if (typeof rawEntry._data?.crc32 === 'number') {
    const actualCrc32 = (runningCrc ^ 0xffffffff) >>> 0;
    const expectedCrc32 = rawEntry._data.crc32 >>> 0;
    if (actualCrc32 !== expectedCrc32) {
      throw new UvoraFileError(
        createStructuredFileError(
          'CORRUPT_INPUT',
          `CRC-32 integrity check failed for "${entryPath}" (expected 0x${expectedCrc32.toString(16).padStart(8, '0')}, got 0x${actualCrc32.toString(16).padStart(8, '0')}).`
        )
      );
    }
  }

  const safeDownloadName = sanitizeDownloadFilename(pathCheck.sanitizedFlatName, 'extracted-file');
  const magic = inspectMagicBytesSync(
    bytes.subarray(0, Math.min(bytes.byteLength, 8192)),
    safeDownloadName,
    bytes.byteLength
  );

  // Use neutral application/octet-stream for executables or active web files so
  // downloaded blobs are strictly treated as passive files, never inline executed.
  const passiveMime =
    magic.isExecutable ||
    magic.detectedFormat === 'html' ||
    magic.detectedFormat === 'svg'
      ? 'application/octet-stream'
      : magic.detectedMime;

  const blob = new Blob(
    [bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer],
    { type: passiveMime }
  );

  return {
    originalPath: entryPath,
    safeDownloadName,
    bytes,
    blob,
    actualBytes: bytes.byteLength,
    detectedLabel: magic.detectedLabel,
    isExecutable: magic.isExecutable,
  };
}

/**
 * Extracts a safe plain-text preview string (<=512 KB, strictly passive formats only).
 */
export async function previewSafeZipTextEntry(
  archiveBlob: Blob,
  entryPath: string,
  options: { signal?: AbortSignal } = {}
): Promise<{ text: string; truncated: boolean; byteLength: number }> {
  const parts = splitEntryPathParts(entryPath);
  const ext = getLowerExtension(parts.name);
  if (!SAFE_PLAIN_TEXT_PREVIEW_EXTS.has(ext)) {
    throw new UvoraFileError(
      createStructuredFileError(
        'UNSUPPORTED_FORMAT',
        `Inline text preview is disabled for .${ext || 'unknown'} entries for safety. Extract the file instead.`
      )
    );
  }

  const extracted = await extractZipEntrySafely(archiveBlob, entryPath, {
    maxExtractBytes: MAX_SAFE_TEXT_PREVIEW_BYTES,
    signal: options.signal,
  });

  const decoded = new TextDecoder('utf-8', { fatal: false }).decode(extracted.bytes);
  const maxChars = 60_000;
  const truncated = decoded.length > maxChars;
  return {
    text: truncated ? decoded.slice(0, maxChars) : decoded,
    truncated,
    byteLength: extracted.actualBytes,
  };
}

export interface CreateZipArchiveOptions {
  archiveFileName: string;
  preset?: ZipCompressionPreset;
  limits?: Readonly<DeviceFileLimits>;
  signal?: AbortSignal;
  onProgress?: (completed: number, total: number, stageLabel: string) => void;
}

/**
 * Creates a clean ZIP archive from local entries via Group 1.0 `buildMultiFileZip`,
 * enforcing mobile/desktop batch limits, deduplication, zip-slip sanitization,
 * real progress reporting, and AbortSignal cancellation.
 */
export async function createZipArchive(
  entries: readonly ZipExportEntry[],
  options: CreateZipArchiveOptions
): Promise<BuiltMultiFileZip> {
  const limits = options.limits ?? getDeviceFileLimits();
  const preset = options.preset ?? 'balanced';
  const presetMeta = ZIP_COMPRESSION_PRESETS[preset];

  if (entries.length === 0) {
    throw new UvoraFileError(
      createStructuredFileError(
        'EMPTY_FILE',
        'Add at least one file before building a ZIP archive.'
      )
    );
  }

  if (entries.length > MAX_ZIP_CREATE_FILES) {
    throw new UvoraFileError(
      createStructuredFileError(
        'BATCH_LIMIT_EXCEEDED',
        `You selected ${entries.length} files, exceeding the ${MAX_ZIP_CREATE_FILES}-file creation limit.`
      )
    );
  }

  let totalSourceBytes = 0;
  for (const entry of entries) {
    if (entry.data instanceof Blob) {
      totalSourceBytes += entry.data.size;
    } else if (typeof entry.data === 'string') {
      totalSourceBytes += new TextEncoder().encode(entry.data).byteLength;
    } else {
      totalSourceBytes += entry.data.byteLength;
    }
  }

  if (totalSourceBytes > limits.totalBatchLimitBytes) {
    throw new UvoraFileError(
      createStructuredFileError(
        'BATCH_LIMIT_EXCEEDED',
        `Combined input size (${formatFileBytes(totalSourceBytes)}) exceeds the ${formatFileBytes(limits.totalBatchLimitBytes)} ${limits.tier} ZIP builder limit.`
      )
    );
  }

  const normalizedArchiveName = options.archiveFileName.toLowerCase().endsWith('.zip')
    ? options.archiveFileName
    : `${options.archiveFileName}.zip`;

  return buildMultiFileZip(entries, {
    archiveFileName: normalizedArchiveName,
    compressionLevel: presetMeta.level,
    sourceBytes: totalSourceBytes,
    signal: options.signal,
    onProgress: options.onProgress,
  });
}

/**
 * Generates a small clean 3-file sample ZIP archive locally so users can
 * test inspection, filtering, safe preview, and single-file extraction immediately.
 */
export async function createSampleDemoZip(): Promise<File> {
  const built = await createZipArchive(
    [
      {
        name: 'docs/readme.txt',
        data: 'UVORA Sample ZIP Archive\n========================\nGenerated locally in your browser.\nTry searching entries, previewing plain text, or extracting individual files safely.\n',
      },
      {
        name: 'data/project-summary.json',
        data: JSON.stringify(
          {
            workspace: 'UVORA',
            module: 'ZIP Archive Inspector & Builder',
            processing: 'browser-local',
            files: 3,
          },
          null,
          2
        ),
      },
      {
        name: 'notes/checklist.md',
        data: '# Archive Safety Checklist\n\n- Central directory inspected without auto-extracting\n- Zip-slip paths blocked\n- Zip-bomb limits enforced\n',
      },
    ],
    {
      archiveFileName: 'uvora-sample-archive.zip',
      preset: 'balanced',
    }
  );

  return new File([built.blob], 'uvora-sample-archive.zip', {
    type: 'application/zip',
    lastModified: Date.now(),
  });
}
