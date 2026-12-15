/**
 * Browser-local File Type, Discrepancy & Cryptographic Checksum Engine
 * for UVORA `file-inspector-hash` (Group 1.1).
 *
 * - Strictly read-only byte inspection (never executes or renders active file content).
 * - Reads the file ArrayBuffer ONCE per digest run to avoid memory duplication.
 * - Uses native Web Crypto API (`crypto.subtle.digest`) with zero external dependencies.
 */

import {
  type IngestedFileRecord,
  type MagicByteInspectionResult,
  UvoraFileError,
  createStructuredFileError,
  formatFileBytes,
  throwIfAborted,
  yieldToMainThread,
} from '../core';

export type SupportedHashAlgorithm = 'SHA-256' | 'SHA-512' | 'SHA-384' | 'SHA-1';

export interface HashAlgorithmMeta {
  id: SupportedHashAlgorithm;
  label: string;
  hexLength: number;
  isLegacy: boolean;
  securityNote: string;
}

export const HASH_ALGORITHM_CATALOG: Readonly<
  Record<SupportedHashAlgorithm, HashAlgorithmMeta>
> = Object.freeze({
  'SHA-256': {
    id: 'SHA-256',
    label: 'SHA-256',
    hexLength: 64,
    isLegacy: false,
    securityNote: 'Recommended standard for verifying software downloads and file integrity.',
  },
  'SHA-512': {
    id: 'SHA-512',
    label: 'SHA-512',
    hexLength: 128,
    isLegacy: false,
    securityNote: 'High-strength 512-bit cryptographic digest for integrity verification.',
  },
  'SHA-384': {
    id: 'SHA-384',
    label: 'SHA-384',
    hexLength: 96,
    isLegacy: false,
    securityNote: 'Truncated SHA-512 family digest commonly used in TLS and release manifests.',
  },
  'SHA-1': {
    id: 'SHA-1',
    label: 'SHA-1 (Legacy)',
    hexLength: 40,
    isLegacy: true,
    securityNote: 'Legacy compatibility only — not collision-resistant. Prefer SHA-256 or SHA-512.',
  },
});

export const DEFAULT_HASH_ALGORITHMS: readonly SupportedHashAlgorithm[] = Object.freeze([
  'SHA-256',
  'SHA-512',
]);

export interface FileDigestEntry {
  algorithm: SupportedHashAlgorithm;
  hex: string;
  durationMs: number;
  isLegacy: boolean;
}

export interface ComputeFileDigestsOptions {
  signal?: AbortSignal;
  onProgress?: (completed: number, total: number, stageLabel: string) => void;
}

function bytesToLowerHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function getSubtleCrypto(): SubtleCrypto {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle || typeof subtle.digest !== 'function') {
    throw new UvoraFileError(
      createStructuredFileError(
        'UNKNOWN_ERROR',
        'Web Crypto API (crypto.subtle) is unavailable in this browser context.',
        {
          title: 'Web Crypto unavailable',
          recoveryHint:
            'Open UVORA over HTTPS (or localhost) in a modern browser to compute cryptographic checksums.',
        }
      )
    );
  }
  return subtle;
}

/**
 * Computes one or more cryptographic digests for a Blob/File using a single
 * `arrayBuffer()` read so large files are never duplicated across algorithms.
 */
export async function computeFileDigests(
  blob: Blob,
  algorithms: readonly SupportedHashAlgorithm[] = DEFAULT_HASH_ALGORITHMS,
  options: ComputeFileDigestsOptions = {}
): Promise<Record<SupportedHashAlgorithm, FileDigestEntry | undefined>> {
  const uniqueAlgos = Array.from(new Set(algorithms));
  if (uniqueAlgos.length === 0) {
    return {
      'SHA-256': undefined,
      'SHA-512': undefined,
      'SHA-384': undefined,
      'SHA-1': undefined,
    };
  }

  throwIfAborted(options.signal, 'Preparing checksum calculation');
  const subtle = getSubtleCrypto();

  const totalSteps = uniqueAlgos.length + 1;
  options.onProgress?.(0, totalSteps, 'Reading file bytes into local memory…');

  let buffer: ArrayBuffer | null = null;
  try {
    buffer = await blob.arrayBuffer();
  } catch (err) {
    throw new UvoraFileError(
      createStructuredFileError(
        'CORRUPT_INPUT',
        err instanceof Error
          ? `Could not read file bytes: ${err.message}`
          : 'Could not read file bytes from your device.'
      )
    );
  }

  throwIfAborted(options.signal, 'Reading file bytes');
  options.onProgress?.(1, totalSteps, `Loaded ${formatFileBytes(buffer.byteLength)} — hashing…`);

  const results: Record<SupportedHashAlgorithm, FileDigestEntry | undefined> = {
    'SHA-256': undefined,
    'SHA-512': undefined,
    'SHA-384': undefined,
    'SHA-1': undefined,
  };

  try {
    for (let i = 0; i < uniqueAlgos.length; i += 1) {
      const algo = uniqueAlgos[i];
      throwIfAborted(options.signal, `Computing ${algo}`);
      options.onProgress?.(i + 1, totalSteps, `Computing ${algo}…`);

      const started = performance.now();
      const digestBuf = await subtle.digest(algo, buffer);
      const durationMs = Math.max(0, Math.round(performance.now() - started));

      throwIfAborted(options.signal, `Finishing ${algo}`);

      results[algo] = {
        algorithm: algo,
        hex: bytesToLowerHex(new Uint8Array(digestBuf)),
        durationMs,
        isLegacy: HASH_ALGORITHM_CATALOG[algo].isLegacy,
      };

      options.onProgress?.(i + 2, totalSteps, `Computed ${algo}`);
      if (i < uniqueAlgos.length - 1) {
        await yieldToMainThread();
      }
    }
  } finally {
    // Release local strong reference promptly after hashing completes or cancels
    buffer = null;
  }

  return results;
}

export interface ChecksumComparisonResult {
  status: 'empty' | 'invalid-format' | 'match' | 'mismatch';
  normalizedExpected: string;
  matchedAlgorithm: SupportedHashAlgorithm | null;
  targetAlgorithm: SupportedHashAlgorithm | null;
  message: string;
}

/**
 * Compares a user-pasted expected checksum against computed digests.
 * Trims surrounding whitespace, normalizes case, and validates hex syntax.
 */
export function compareExpectedChecksum(
  expectedInput: string,
  digests: Partial<Record<SupportedHashAlgorithm, FileDigestEntry | undefined>>,
  preferredAlgorithm?: SupportedHashAlgorithm
): ChecksumComparisonResult {
  const normalized = expectedInput.trim().toLowerCase().replace(/\s+/g, '');
  if (!normalized) {
    return {
      status: 'empty',
      normalizedExpected: '',
      matchedAlgorithm: null,
      targetAlgorithm: preferredAlgorithm ?? null,
      message: 'Paste an expected SHA-256, SHA-512, SHA-384, or SHA-1 checksum to verify.',
    };
  }

  if (!/^[0-9a-f]+$/.test(normalized)) {
    return {
      status: 'invalid-format',
      normalizedExpected: normalized,
      matchedAlgorithm: null,
      targetAlgorithm: preferredAlgorithm ?? null,
      message: 'Expected checksum contains non-hexadecimal characters (only 0–9 and A–F are valid).',
    };
  }

  const algosToCheck: SupportedHashAlgorithm[] = preferredAlgorithm
    ? [
        preferredAlgorithm,
        ...(['SHA-256', 'SHA-512', 'SHA-384', 'SHA-1'] as const).filter(
          (a) => a !== preferredAlgorithm
        ),
      ]
    : ['SHA-256', 'SHA-512', 'SHA-384', 'SHA-1'];

  // First try exact match against any computed digest
  for (const algo of algosToCheck) {
    const entry = digests[algo];
    if (entry && entry.hex === normalized) {
      return {
        status: 'match',
        normalizedExpected: normalized,
        matchedAlgorithm: algo,
        targetAlgorithm: algo,
        message: `Exact Match (${algo}). The file digest matches your expected checksum byte-for-byte.`,
      };
    }
  }

  // Identify likely target algorithm by hex length for helpful mismatch messaging
  const byLength = (['SHA-256', 'SHA-512', 'SHA-384', 'SHA-1'] as const).find(
    (algo) => HASH_ALGORITHM_CATALOG[algo].hexLength === normalized.length
  );

  if (byLength && !digests[byLength]) {
    return {
      status: 'mismatch',
      normalizedExpected: normalized,
      matchedAlgorithm: null,
      targetAlgorithm: byLength,
      message: `Expected checksum looks like ${byLength} (${normalized.length} hex chars), which has not been computed yet. Compute ${byLength} to compare.`,
    };
  }

  return {
    status: 'mismatch',
    normalizedExpected: normalized,
    matchedAlgorithm: null,
    targetAlgorithm: byLength ?? preferredAlgorithm ?? null,
    message: byLength
      ? `Does Not Match (${byLength}). The computed file checksum differs from the expected value.`
      : `Does Not Match. Expected string (${normalized.length} hex chars) does not match any computed digest.`,
  };
}

export interface TwoFileComparisonResult {
  comparable: boolean;
  identical: boolean;
  algorithm: SupportedHashAlgorithm | null;
  leftName: string;
  rightName: string;
  summary: string;
}

/**
 * Compares two inspected files using a shared cryptographic digest (prefers SHA-256, then SHA-512).
 */
export function compareTwoFileDigests(
  left: { fileName: string; sizeBytes: number; digests: Partial<Record<SupportedHashAlgorithm, FileDigestEntry | undefined>> },
  right: { fileName: string; sizeBytes: number; digests: Partial<Record<SupportedHashAlgorithm, FileDigestEntry | undefined>> }
): TwoFileComparisonResult {
  const priority: readonly SupportedHashAlgorithm[] = ['SHA-256', 'SHA-512', 'SHA-384', 'SHA-1'];
  for (const algo of priority) {
    const l = left.digests[algo];
    const r = right.digests[algo];
    if (l && r) {
      const identical = l.hex === r.hex;
      return {
        comparable: true,
        identical,
        algorithm: algo,
        leftName: left.fileName,
        rightName: right.fileName,
        summary: identical
          ? `Byte-for-byte identical (${algo} hashes match exactly).`
          : `Files differ (${algo} hashes do not match${left.sizeBytes !== right.sizeBytes ? '; byte sizes also differ' : '; same size but different contents'}).`,
      };
    }
  }

  return {
    comparable: false,
    identical: false,
    algorithm: null,
    leftName: left.fileName,
    rightName: right.fileName,
    summary: 'Compute a common hash algorithm (such as SHA-256) on both files to compare them.',
  };
}

export interface FileDiscrepancyReport {
  declaredExtensionLabel: string;
  browserMimeLabel: string;
  detectedTypeLabel: string;
  detectedMimeLabel: string;
  hasExtensionMismatch: boolean;
  hasMimeMismatch: boolean;
  mimeMismatchDetail: string | null;
  extensionMismatchDetail: string | null;
  severity: 'clean' | 'advisory' | 'danger';
  summaryHeadline: string;
}

function normalizeBaseMime(raw: string): string {
  return raw.split(';')[0].trim().toLowerCase();
}

/**
 * Produces a crystal-clear comparison between:
 *  1) Filename extension
 *  2) Browser-declared MIME type
 *  3) Detected real type from magic bytes / ZIP container
 */
export function analyzeFileDiscrepancies(
  fileName: string,
  browserDeclaredMime: string,
  inspection: MagicByteInspectionResult
): FileDiscrepancyReport {
  const extLabel = inspection.declaredExtension
    ? `.${inspection.declaredExtension}`
    : 'No extension';
  const rawMime = browserDeclaredMime.trim();
  const normBrowserMime = rawMime ? normalizeBaseMime(rawMime) : '';
  const normDetectedMime = normalizeBaseMime(inspection.detectedMime);

  const genericMimes = new Set(['', 'application/octet-stream', 'binary/octet-stream']);
  const textFamilyCompatible =
    normBrowserMime.startsWith('text/') &&
    inspection.isTextBased &&
    normDetectedMime.startsWith('text/');

  const hasMimeMismatch =
    !inspection.isEmpty &&
    !genericMimes.has(normBrowserMime) &&
    normBrowserMime !== normDetectedMime &&
    !textFamilyCompatible &&
    // Allow image/jpg alias for image/jpeg
    !(normBrowserMime === 'image/jpg' && normDetectedMime === 'image/jpeg');

  const mimeMismatchDetail = hasMimeMismatch
    ? `Browser/OS reported MIME "${normBrowserMime}", but magic-byte inspection detected "${normDetectedMime}" (${inspection.detectedLabel}).`
    : null;

  const hasExtensionMismatch = inspection.extensionMismatch;
  const extensionMismatchDetail = inspection.mismatchExplanation;

  let severity: 'clean' | 'advisory' | 'danger' = 'clean';
  let summaryHeadline = `Consistent: "${fileName}" matches ${inspection.detectedLabel}.`;

  if (inspection.isExecutable) {
    severity = 'danger';
    summaryHeadline = hasExtensionMismatch
      ? `Executable header disguised as ${extLabel} (${inspection.detectedLabel})`
      : `Executable binary header detected (${inspection.detectedLabel})`;
  } else if (hasExtensionMismatch) {
    severity = 'advisory';
    summaryHeadline = `Extension mismatch: named ${extLabel}, detected as ${inspection.detectedLabel}`;
  } else if (hasMimeMismatch) {
    severity = 'advisory';
    summaryHeadline = `MIME mismatch: declared ${normBrowserMime}, detected as ${inspection.detectedLabel}`;
  } else if (inspection.isEmpty) {
    severity = 'advisory';
    summaryHeadline = 'Empty file (0 bytes) — no magic-byte header present.';
  }

  return {
    declaredExtensionLabel: extLabel,
    browserMimeLabel: rawMime || 'Not reported by browser',
    detectedTypeLabel: inspection.detectedLabel,
    detectedMimeLabel: inspection.detectedMime,
    hasExtensionMismatch,
    hasMimeMismatch,
    mimeMismatchDetail,
    extensionMismatchDetail,
    severity,
    summaryHeadline,
  };
}

/**
 * Formats a hex preview string (`4D 5A 90 00 ...`) into safe printable ASCII
 * (0x20..0x7E kept, all control/non-ASCII bytes rendered as `.`).
 */
export function formatHexToSafeAscii(headerHexPreview: string): string {
  const trimmed = headerHexPreview.trim();
  if (!trimmed) return '(empty — 0 bytes)';
  const parts = trimmed.split(/\s+/);
  let out = '';
  for (const hex of parts) {
    const val = Number.parseInt(hex, 16);
    if (Number.isFinite(val) && val >= 0x20 && val <= 0x7e) {
      out += String.fromCharCode(val);
    } else {
      out += '.';
    }
  }
  return out;
}

export function buildInspectionReceiptText(
  record: IngestedFileRecord,
  discrepancy: FileDiscrepancyReport,
  digests: Partial<Record<SupportedHashAlgorithm, FileDigestEntry | undefined>>,
  comparison?: ChecksumComparisonResult | null
): string {
  const lines = [
    'UVORA FILE TYPE & CHECKSUM VERIFICATION RECEIPT',
    '===============================================',
    `Generated: ${new Date().toISOString()}`,
    'Processing: 100% browser-local (no file upload; passive inspection only — not an antivirus scan)',
    '',
    `Filename: ${record.originalName}`,
    `Size: ${record.sizeBytes.toLocaleString()} bytes (${record.sizeFormatted})`,
    `Declared Extension: ${discrepancy.declaredExtensionLabel}`,
    `Browser MIME Type: ${discrepancy.browserMimeLabel}`,
    `Detected File Type: ${discrepancy.detectedTypeLabel} (${discrepancy.detectedMimeLabel})`,
    `Detection Confidence: ${record.inspection.confidence}`,
    `Executable Header: ${record.inspection.isExecutable ? 'YES' : 'No'}`,
    `Extension Mismatch: ${discrepancy.hasExtensionMismatch ? 'YES' : 'No'}`,
    `MIME Mismatch: ${discrepancy.hasMimeMismatch ? 'YES' : 'No'}`,
  ];

  if (discrepancy.extensionMismatchDetail) {
    lines.push(`Extension Note: ${discrepancy.extensionMismatchDetail}`);
  }
  if (discrepancy.mimeMismatchDetail) {
    lines.push(`MIME Note: ${discrepancy.mimeMismatchDetail}`);
  }

  lines.push('', 'CRYPTOGRAPHIC DIGESTS:');
  for (const algo of ['SHA-256', 'SHA-512', 'SHA-384', 'SHA-1'] as const) {
    const entry = digests[algo];
    if (entry) {
      lines.push(`  ${algo}${entry.isLegacy ? ' (LEGACY)' : ''}: ${entry.hex}`);
    }
  }

  if (comparison && comparison.status !== 'empty') {
    lines.push(
      '',
      'EXPECTED CHECKSUM VERIFICATION:',
      `  Status: ${comparison.status.toUpperCase()}`,
      `  Expected: ${comparison.normalizedExpected}`,
      `  Verdict: ${comparison.message}`
    );
  }

  lines.push(
    '',
    'HEADER PREVIEW (FIRST 64 BYTES):',
    `  HEX:   ${record.inspection.headerHexPreview || '(empty)'}`,
    `  ASCII: ${formatHexToSafeAscii(record.inspection.headerHexPreview)}`
  );

  return lines.join('\n');
}

export function buildInspectionReceiptJson(
  record: IngestedFileRecord,
  discrepancy: FileDiscrepancyReport,
  digests: Partial<Record<SupportedHashAlgorithm, FileDigestEntry | undefined>>,
  comparison?: ChecksumComparisonResult | null
): string {
  const payload = {
    schema: 'uvora.file-inspection-receipt.v1',
    generatedAt: new Date().toISOString(),
    processingMode: 'browser-local',
    disclaimer: 'Passive magic-byte inspection and Web Crypto hashing only — not an antivirus scan.',
    file: {
      originalName: record.originalName,
      sizeBytes: record.sizeBytes,
      sizeFormatted: record.sizeFormatted,
      lastModifiedIso: new Date(record.lastModified).toISOString(),
      declaredExtension: discrepancy.declaredExtensionLabel,
      browserMime: discrepancy.browserMimeLabel,
    },
    detection: {
      format: record.inspection.detectedFormat,
      label: record.inspection.detectedLabel,
      mime: record.inspection.detectedMime,
      confidence: record.inspection.confidence,
      isExecutable: record.inspection.isExecutable,
      isZipContainer: record.inspection.isZipContainer,
      isEmpty: record.inspection.isEmpty,
      hasExtensionMismatch: discrepancy.hasExtensionMismatch,
      hasMimeMismatch: discrepancy.hasMimeMismatch,
      extensionMismatchDetail: discrepancy.extensionMismatchDetail,
      mimeMismatchDetail: discrepancy.mimeMismatchDetail,
      headerHexPreview: record.inspection.headerHexPreview,
      headerAsciiPreview: formatHexToSafeAscii(record.inspection.headerHexPreview),
    },
    digests: Object.fromEntries(
      (['SHA-256', 'SHA-512', 'SHA-384', 'SHA-1'] as const)
        .filter((algo) => Boolean(digests[algo]))
        .map((algo) => [
          algo,
          {
            hex: digests[algo]!.hex,
            durationMs: digests[algo]!.durationMs,
            isLegacy: digests[algo]!.isLegacy,
          },
        ])
    ),
    expectedComparison:
      comparison && comparison.status !== 'empty'
        ? {
            status: comparison.status,
            expected: comparison.normalizedExpected,
            matchedAlgorithm: comparison.matchedAlgorithm,
            message: comparison.message,
          }
        : null,
  };

  return JSON.stringify(payload, null, 2);
}

/**
 * Generates a small deterministic sample File so users can test inspection and
 * SHA-256/SHA-512 verification immediately without uploading personal files.
 */
export function createSampleInspectorFile(): File {
  const body = [
    'UVORA Local Integrity Verification Sample',
    '=========================================',
    'This sample text file was generated locally inside your browser.',
    'You can inspect its magic-byte detection, header bytes, and SHA-256 / SHA-512 digests.',
    '',
  ].join('\n');
  return new File([body], 'uvora-integrity-sample.txt', {
    type: 'text/plain;charset=utf-8',
    lastModified: Date.now(),
  });
}
