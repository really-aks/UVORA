/**
 * Three-layer pure magic-byte & container validation engine for UVORA File & Document Studio.
 * - Layer 1: Reads ONLY the first 8,192 bytes for fast binary/text/executable signature sniffing.
 * - Layer 2: Safe ZIP central-directory sub-type detection (DOCX/XLSX/PPTX/ODT/ODS/ODP/ZIP)
 *            without inflating arbitrary payloads.
 * - Layer 3: Extension-spoofing analysis, zip-slip path blocking, and zip-bomb preflight guards.
 */

import { type DeviceFileLimits, getDeviceFileLimits } from './deviceLimits';
import { type StructuredFileError, createStructuredFileError } from './taskLifecycle';

export const MAGIC_BYTE_PEEK_BYTES = 8192;

export type CanonicalFileFormat =
  | 'pdf'
  | 'png'
  | 'jpeg'
  | 'webp'
  | 'gif'
  | 'bmp'
  | 'svg'
  | 'zip'
  | 'docx'
  | 'xlsx'
  | 'pptx'
  | 'odt'
  | 'ods'
  | 'odp'
  | 'rtf'
  | 'txt'
  | 'markdown'
  | 'html'
  | 'csv'
  | 'tsv'
  | 'json'
  | 'xml'
  | 'code'
  | 'legacy-ole2'
  | 'gzip'
  | 'executable-pe'
  | 'executable-elf'
  | 'executable-macho'
  | 'executable-script'
  | 'unknown-binary';

export type MagicDetectionConfidence = 'signature' | 'container' | 'heuristic' | 'unknown';

export interface MagicByteInspectionResult {
  detectedFormat: CanonicalFileFormat;
  detectedLabel: string;
  detectedMime: string;
  confidence: MagicDetectionConfidence;
  isExecutable: boolean;
  isTextBased: boolean;
  isZipContainer: boolean;
  isEmpty: boolean;
  declaredExtension: string;
  extensionMismatch: boolean;
  mismatchExplanation: string | null;
  /** First up to 64 bytes formatted as uppercase spaced hex for read-only inspection */
  headerHexPreview: string;
}

const FORMAT_LABELS: Record<CanonicalFileFormat, { label: string; mime: string }> = {
  pdf: { label: 'PDF Document', mime: 'application/pdf' },
  png: { label: 'PNG Image', mime: 'image/png' },
  jpeg: { label: 'JPEG Image', mime: 'image/jpeg' },
  webp: { label: 'WebP Image', mime: 'image/webp' },
  gif: { label: 'GIF Image', mime: 'image/gif' },
  bmp: { label: 'BMP Image', mime: 'image/bmp' },
  svg: { label: 'SVG Vector Image', mime: 'image/svg+xml' },
  zip: { label: 'ZIP Archive', mime: 'application/zip' },
  docx: {
    label: 'Word Document (DOCX)',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  },
  xlsx: {
    label: 'Excel Workbook (XLSX)',
    mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  },
  pptx: {
    label: 'PowerPoint Deck (PPTX)',
    mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  },
  odt: { label: 'OpenDocument Text (ODT)', mime: 'application/vnd.oasis.opendocument.text' },
  ods: {
    label: 'OpenDocument Spreadsheet (ODS)',
    mime: 'application/vnd.oasis.opendocument.spreadsheet',
  },
  odp: {
    label: 'OpenDocument Presentation (ODP)',
    mime: 'application/vnd.oasis.opendocument.presentation',
  },
  rtf: { label: 'Rich Text Document (RTF)', mime: 'application/rtf' },
  txt: { label: 'Plain Text', mime: 'text/plain' },
  markdown: { label: 'Markdown Document', mime: 'text/markdown' },
  html: { label: 'HTML Web Page', mime: 'text/html' },
  csv: { label: 'CSV Table', mime: 'text/csv' },
  tsv: { label: 'TSV Table', mime: 'text/tab-separated-values' },
  json: { label: 'JSON Data', mime: 'application/json' },
  xml: { label: 'XML Document', mime: 'application/xml' },
  code: { label: 'Source Code', mime: 'text/plain' },
  'legacy-ole2': {
    label: 'Legacy Binary Office Document (.doc/.xls/.ppt)',
    mime: 'application/x-ole-storage',
  },
  gzip: { label: 'GZIP Archive', mime: 'application/gzip' },
  'executable-pe': { label: 'Windows Executable (PE/MZ)', mime: 'application/vnd.microsoft.portable-executable' },
  'executable-elf': { label: 'Linux/Unix Executable (ELF)', mime: 'application/x-elf' },
  'executable-macho': { label: 'macOS Executable (Mach-O)', mime: 'application/x-mach-binary' },
  'executable-script': { label: 'Executable Shell Script (#!)', mime: 'text/x-shellscript' },
  'unknown-binary': { label: 'Unknown Binary File', mime: 'application/octet-stream' },
};

const EXTENSION_TO_FORMAT: Record<string, CanonicalFileFormat> = {
  pdf: 'pdf',
  png: 'png',
  jpg: 'jpeg',
  jpeg: 'jpeg',
  webp: 'webp',
  gif: 'gif',
  bmp: 'bmp',
  svg: 'svg',
  zip: 'zip',
  docx: 'docx',
  xlsx: 'xlsx',
  pptx: 'pptx',
  odt: 'odt',
  ods: 'ods',
  odp: 'odp',
  rtf: 'rtf',
  txt: 'txt',
  md: 'markdown',
  markdown: 'markdown',
  html: 'html',
  htm: 'html',
  csv: 'csv',
  tsv: 'tsv',
  json: 'json',
  xml: 'xml',
  css: 'code',
  js: 'code',
  mjs: 'code',
  ts: 'code',
  jsx: 'code',
  tsx: 'code',
  doc: 'legacy-ole2',
  xls: 'legacy-ole2',
  ppt: 'legacy-ole2',
  gz: 'gzip',
  exe: 'executable-pe',
  dll: 'executable-pe',
};

const TEXT_BASED_FORMATS = new Set<CanonicalFileFormat>([
  'txt',
  'markdown',
  'html',
  'svg',
  'csv',
  'tsv',
  'json',
  'xml',
  'code',
  'rtf',
]);

const EXECUTABLE_FORMATS = new Set<CanonicalFileFormat>([
  'executable-pe',
  'executable-elf',
  'executable-macho',
  'executable-script',
]);

const BINARY_ONLY_EXTENSIONS = new Set([
  'pdf',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'gif',
  'bmp',
  'zip',
  'docx',
  'xlsx',
  'pptx',
  'odt',
  'ods',
  'odp',
  'doc',
  'xls',
  'ppt',
]);

function startsWithBytes(bytes: Uint8Array, sig: readonly number[], offset = 0): boolean {
  if (bytes.length < offset + sig.length) return false;
  for (let i = 0; i < sig.length; i += 1) {
    if (bytes[offset + i] !== sig[i]) return false;
  }
  return true;
}

function findAsciiWithin(bytes: Uint8Array, token: string, maxOffset: number): boolean {
  const limit = Math.min(bytes.length, maxOffset + token.length);
  const target = Array.from(token, (ch) => ch.charCodeAt(0));
  for (let i = 0; i <= limit - target.length; i += 1) {
    let matched = true;
    for (let j = 0; j < target.length; j += 1) {
      if (bytes[i + j] !== target[j]) {
        matched = false;
        break;
      }
    }
    if (matched) return true;
  }
  return false;
}

export function formatHeaderHexPreview(bytes: Uint8Array, maxBytes = 64): string {
  const slice = bytes.subarray(0, Math.min(bytes.length, maxBytes));
  return Array.from(slice, (b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
}

export function extractNormalizedExtension(fileName: string): string {
  const trimmed = fileName.trim();
  const dot = trimmed.lastIndexOf('.');
  if (dot <= 0 || dot === trimmed.length - 1) return '';
  return trimmed.slice(dot + 1).toLowerCase();
}

function isLikelyPlainTextBuffer(bytes: Uint8Array): { ok: boolean; sampleText: string } {
  if (bytes.length === 0) return { ok: true, sampleText: '' };

  // UTF-16 BOMs are valid text files
  if (
    (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) ||
    (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff)
  ) {
    const encoding = bytes[0] === 0xff ? 'utf-16le' : 'utf-16be';
    try {
      const sampleText = new TextDecoder(encoding).decode(bytes.subarray(0, 4096));
      return { ok: true, sampleText };
    } catch {
      return { ok: false, sampleText: '' };
    }
  }

  // NUL bytes or excessive non-printable control characters indicate binary data
  let suspiciousControls = 0;
  const checkLen = Math.min(bytes.length, 4096);
  for (let i = 0; i < checkLen; i += 1) {
    const b = bytes[i];
    if (b === 0x00) return { ok: false, sampleText: '' };
    if (b < 0x09 || (b > 0x0d && b < 0x20)) {
      suspiciousControls += 1;
    }
  }
  if (suspiciousControls / checkLen > 0.05) {
    return { ok: false, sampleText: '' };
  }

  // Strip possible UTF-8 BOM and decode sample
  const start =
    bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? 3 : 0;
  // Avoid trailing split multi-byte UTF-8 sequence when reading a truncated 8 KB peek
  let end = checkLen;
  while (end > start && (bytes[end - 1] & 0xc0) === 0x80 && checkLen - end < 4) {
    end -= 1;
  }
  if (end > start && (bytes[end - 1] & 0x80) !== 0 && end < bytes.length) {
    end -= 1;
  }

  try {
    const sampleText = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(start, end));
    return { ok: true, sampleText };
  } catch {
    return { ok: false, sampleText: '' };
  }
}

function refineTextFormat(
  sampleText: string,
  declaredExt: string
): { format: CanonicalFileFormat; confidence: MagicDetectionConfidence } {
  const trimmed = sampleText.trimStart();
  const lower = trimmed.slice(0, 512).toLowerCase();

  if (trimmed.startsWith('{\\rtf')) {
    return { format: 'rtf', confidence: 'signature' };
  }
  if (lower.startsWith('<svg') || (lower.startsWith('<?xml') && lower.includes('<svg'))) {
    return { format: 'svg', confidence: 'signature' };
  }
  if (
    lower.startsWith('<!doctype html') ||
    lower.startsWith('<html') ||
    lower.startsWith('<head') ||
    lower.startsWith('<body')
  ) {
    return { format: 'html', confidence: 'signature' };
  }
  if (lower.startsWith('<?xml')) {
    return { format: 'xml', confidence: 'signature' };
  }
  if (trimmed.startsWith('#!') && BINARY_ONLY_EXTENSIONS.has(declaredExt)) {
    return { format: 'executable-script', confidence: 'signature' };
  }

  const expectedByExt = EXTENSION_TO_FORMAT[declaredExt];
  if (expectedByExt && TEXT_BASED_FORMATS.has(expectedByExt)) {
    return { format: expectedByExt, confidence: 'heuristic' };
  }

  if (
    (trimmed.startsWith('{') || trimmed.startsWith('[')) &&
    (declaredExt === 'json' || declaredExt === '')
  ) {
    return { format: 'json', confidence: 'heuristic' };
  }

  return { format: 'txt', confidence: 'heuristic' };
}

function buildMismatchAnalysis(
  detectedFormat: CanonicalFileFormat,
  declaredExt: string
): { extensionMismatch: boolean; mismatchExplanation: string | null } {
  if (!declaredExt) {
    return { extensionMismatch: false, mismatchExplanation: null };
  }

  const expected = EXTENSION_TO_FORMAT[declaredExt];
  if (!expected) {
    return { extensionMismatch: false, mismatchExplanation: null };
  }

  if (expected === detectedFormat) {
    return { extensionMismatch: false, mismatchExplanation: null };
  }

  // Compatible text extensions (e.g. .md or .csv detected as plain text) are NOT mismatches
  if (TEXT_BASED_FORMATS.has(expected) && detectedFormat === 'txt') {
    return { extensionMismatch: false, mismatchExplanation: null };
  }

  // Special case: .pdf or binary doc that is actually HTML (very common download error)
  if (expected === 'pdf' && detectedFormat === 'html') {
    return {
      extensionMismatch: true,
      mismatchExplanation:
        'This file is named .pdf, but its contents appear to be an HTML web page — often caused by saving a login or error page instead of the actual PDF.',
    };
  }

  if (EXECUTABLE_FORMATS.has(detectedFormat)) {
    return {
      extensionMismatch: true,
      mismatchExplanation: `This file is named .${declaredExt}, but its binary header matches ${FORMAT_LABELS[detectedFormat].label}.`,
    };
  }

  return {
    extensionMismatch: true,
    mismatchExplanation: `Extension says .${declaredExt} (${FORMAT_LABELS[expected].label}), but the file header matches ${FORMAT_LABELS[detectedFormat].label}.`,
  };
}

/**
 * Layer 1 pure synchronous byte inspection over the leading peek buffer (<= 8 KB).
 */
export function inspectMagicBytesSync(
  peekBytes: Uint8Array,
  fileName: string,
  totalSizeBytes = peekBytes.length
): MagicByteInspectionResult {
  const declaredExtension = extractNormalizedExtension(fileName);
  const headerHexPreview = formatHeaderHexPreview(peekBytes, 64);

  if (totalSizeBytes === 0 || peekBytes.length === 0) {
    const fallbackFormat = EXTENSION_TO_FORMAT[declaredExtension] ?? 'txt';
    const meta = FORMAT_LABELS[fallbackFormat];
    return {
      detectedFormat: fallbackFormat,
      detectedLabel: meta.label,
      detectedMime: meta.mime,
      confidence: 'unknown',
      isExecutable: false,
      isTextBased: TEXT_BASED_FORMATS.has(fallbackFormat),
      isZipContainer: false,
      isEmpty: true,
      declaredExtension,
      extensionMismatch: false,
      mismatchExplanation: null,
      headerHexPreview,
    };
  }

  let detectedFormat: CanonicalFileFormat = 'unknown-binary';
  let confidence: MagicDetectionConfidence = 'unknown';
  let isZipContainer = false;

  // Binary executables first (security priority)
  if (startsWithBytes(peekBytes, [0x4d, 0x5a])) {
    detectedFormat = 'executable-pe';
    confidence = 'signature';
  } else if (startsWithBytes(peekBytes, [0x7f, 0x45, 0x4c, 0x46])) {
    detectedFormat = 'executable-elf';
    confidence = 'signature';
  } else if (
    startsWithBytes(peekBytes, [0xfe, 0xed, 0xfa, 0xce]) ||
    startsWithBytes(peekBytes, [0xce, 0xfa, 0xed, 0xfe]) ||
    startsWithBytes(peekBytes, [0xfe, 0xed, 0xfa, 0xcf]) ||
    startsWithBytes(peekBytes, [0xcf, 0xfa, 0xed, 0xfe]) ||
    startsWithBytes(peekBytes, [0xca, 0xfe, 0xba, 0xbe])
  ) {
    detectedFormat = 'executable-macho';
    confidence = 'signature';
  } else if (findAsciiWithin(peekBytes, '%PDF-', 1024)) {
    detectedFormat = 'pdf';
    confidence = 'signature';
  } else if (startsWithBytes(peekBytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    detectedFormat = 'png';
    confidence = 'signature';
  } else if (startsWithBytes(peekBytes, [0xff, 0xd8, 0xff])) {
    detectedFormat = 'jpeg';
    confidence = 'signature';
  } else if (
    startsWithBytes(peekBytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWithBytes(peekBytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    detectedFormat = 'webp';
    confidence = 'signature';
  } else if (
    startsWithBytes(peekBytes, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) ||
    startsWithBytes(peekBytes, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61])
  ) {
    detectedFormat = 'gif';
    confidence = 'signature';
  } else if (startsWithBytes(peekBytes, [0x42, 0x4d])) {
    detectedFormat = 'bmp';
    confidence = 'signature';
  } else if (startsWithBytes(peekBytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) {
    detectedFormat = 'legacy-ole2';
    confidence = 'signature';
  } else if (startsWithBytes(peekBytes, [0x1f, 0x8b])) {
    detectedFormat = 'gzip';
    confidence = 'signature';
  } else if (
    startsWithBytes(peekBytes, [0x50, 0x4b, 0x03, 0x04]) ||
    startsWithBytes(peekBytes, [0x50, 0x4b, 0x05, 0x06]) ||
    startsWithBytes(peekBytes, [0x50, 0x4b, 0x07, 0x08])
  ) {
    detectedFormat = 'zip';
    confidence = 'signature';
    isZipContainer = true;
  } else {
    const textCheck = isLikelyPlainTextBuffer(peekBytes);
    if (textCheck.ok) {
      const refined = refineTextFormat(textCheck.sampleText, declaredExtension);
      detectedFormat = refined.format;
      confidence = refined.confidence;
    }
  }

  const meta = FORMAT_LABELS[detectedFormat];
  const { extensionMismatch, mismatchExplanation } = buildMismatchAnalysis(
    detectedFormat,
    declaredExtension
  );

  return {
    detectedFormat,
    detectedLabel: meta.label,
    detectedMime: meta.mime,
    confidence,
    isExecutable: EXECUTABLE_FORMATS.has(detectedFormat),
    isTextBased: TEXT_BASED_FORMATS.has(detectedFormat),
    isZipContainer,
    isEmpty: false,
    declaredExtension,
    extensionMismatch,
    mismatchExplanation,
    headerHexPreview,
  };
}

/**
 * Layer 2 safe ZIP container sub-type inspection.
 * Inspects central directory entry names WITHOUT inflating arbitrary payloads
 * (only reads tiny ODF `mimetype` entry <= 128 bytes when present).
 */
export async function refineZipContainerFormat(
  buffer: ArrayBuffer,
  baseResult: MagicByteInspectionResult
): Promise<MagicByteInspectionResult> {
  if (!baseResult.isZipContainer) return baseResult;

  try {
    const { default: JSZip } = await import('jszip');
    const zip = await JSZip.loadAsync(buffer);
    const names = new Set(Object.keys(zip.files));

    let subFormat: CanonicalFileFormat = 'zip';

    if (names.has('word/document.xml')) {
      subFormat = 'docx';
    } else if (
      names.has('xl/workbook.xml') ||
      Array.from(names).some((n) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(n))
    ) {
      subFormat = 'xlsx';
    } else if (
      names.has('ppt/presentation.xml') ||
      Array.from(names).some((n) => /^ppt\/slides\/slide\d+\.xml$/i.test(n))
    ) {
      subFormat = 'pptx';
    } else if (names.has('mimetype')) {
      const mimeEntry = zip.file('mimetype');
      if (mimeEntry) {
        const rawMime = (await mimeEntry.async('string')).slice(0, 128).trim();
        if (rawMime === 'application/vnd.oasis.opendocument.text') {
          subFormat = 'odt';
        } else if (rawMime === 'application/vnd.oasis.opendocument.spreadsheet') {
          subFormat = 'ods';
        } else if (rawMime === 'application/vnd.oasis.opendocument.presentation') {
          subFormat = 'odp';
        }
      }
    }

    const meta = FORMAT_LABELS[subFormat];
    const { extensionMismatch, mismatchExplanation } = buildMismatchAnalysis(
      subFormat,
      baseResult.declaredExtension
    );

    return {
      ...baseResult,
      detectedFormat: subFormat,
      detectedLabel: meta.label,
      detectedMime: meta.mime,
      confidence: subFormat === 'zip' ? 'signature' : 'container',
      extensionMismatch,
      mismatchExplanation,
    };
  } catch {
    return baseResult;
  }
}

/**
 * Full Layer 1 + Layer 2 inspection for any File/Blob.
 * Reads ONLY 8 KB unless Layer 1 detects a ZIP container (OOXML/ODF/ZIP),
 * in which case it safely peeks the ZIP central directory when within size limits.
 */
export async function inspectBlobMagicBytes(
  blob: Blob,
  fileName: string,
  maxContainerPeekBytes = 50 * 1024 * 1024
): Promise<MagicByteInspectionResult> {
  const peekBuf = await blob.slice(0, MAGIC_BYTE_PEEK_BYTES).arrayBuffer();
  const layer1 = inspectMagicBytesSync(new Uint8Array(peekBuf), fileName, blob.size);

  if (layer1.isZipContainer && blob.size > 0 && blob.size <= maxContainerPeekBytes) {
    const fullBuf = await blob.arrayBuffer();
    return refineZipContainerFormat(fullBuf, layer1);
  }

  return layer1;
}

/* ---------- Layer 3: Archive Zip-Slip & Zip-Bomb Guards ---------- */

export interface ZipPathValidationResult {
  safe: boolean;
  sanitizedFlatName: string;
  reason?: string;
}

export const MAX_ZIP_ENTRY_PATH_LENGTH = 512;
export const MAX_ZIP_ENTRY_DEPTH = 32;

const BIDI_OR_CONTROL_RE = /[\x00-\x1F\x7F\u200E\u200F\u202A-\u202E\u2066-\u2069]/;
const ENCODED_TRAVERSAL_RE = /(%2e%2e|(?:\.\.|%2e%2e)(?:%2f|%5c)|(?:%2f|%5c)(?:\.\.|%2e%2e))/i;

/**
 * Validates an archive entry path against zip-slip path traversal, encoded traversal,
 * Unicode BiDi filename spoofing, excessive nesting depth, and control characters.
 */
export function validateZipEntryPath(entryPath: string): ZipPathValidationResult {
  if (!entryPath || entryPath.includes('\0')) {
    return { safe: false, sanitizedFlatName: 'entry', reason: 'Contains empty path or NUL byte.' };
  }

  if (entryPath.length > MAX_ZIP_ENTRY_PATH_LENGTH) {
    return {
      safe: false,
      sanitizedFlatName: 'entry',
      reason: `Archive entry path exceeds ${MAX_ZIP_ENTRY_PATH_LENGTH} characters.`,
    };
  }

  if (BIDI_OR_CONTROL_RE.test(entryPath)) {
    return {
      safe: false,
      sanitizedFlatName: 'entry',
      reason: 'Contains hidden control or Unicode BiDi override characters (filename spoofing risk).',
    };
  }

  if (ENCODED_TRAVERSAL_RE.test(entryPath)) {
    return {
      safe: false,
      sanitizedFlatName: 'entry',
      reason: 'Contains percent-encoded path traversal sequence.',
    };
  }

  const normalized = entryPath.replace(/\\/g, '/');

  if (normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized)) {
    return {
      safe: false,
      sanitizedFlatName: 'entry',
      reason: 'Absolute path or drive prefix is forbidden.',
    };
  }

  const segments = normalized.split('/').filter((s) => s.length > 0);
  if (segments.length > MAX_ZIP_ENTRY_DEPTH) {
    return {
      safe: false,
      sanitizedFlatName: 'entry',
      reason: `Archive path nesting exceeds ${MAX_ZIP_ENTRY_DEPTH} directory levels.`,
    };
  }

  if (segments.some((seg) => seg === '..' || /^[a-zA-Z]:$/.test(seg))) {
    return {
      safe: false,
      sanitizedFlatName: 'entry',
      reason: 'Parent directory traversal ("..") or drive segment is blocked for safety.',
    };
  }

  const leaf = segments[segments.length - 1] ?? 'entry';
  const sanitizedFlatName =
    leaf
      .replace(/[<>:"/\\|?*\x00-\x1F\x7F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '-')
      .trim() || 'entry';

  return { safe: true, sanitizedFlatName };
}

export interface ZipSafetyEntryStat {
  path: string;
  compressedBytes: number;
  uncompressedBytes: number;
  isDirectory?: boolean;
}

export interface ZipSafetyReport {
  ok: boolean;
  entryCount: number;
  totalCompressedBytes: number;
  totalUncompressedBytes: number;
  unsafePaths: string[];
  suspiciousRatioWarning: boolean;
  error?: StructuredFileError;
}

/**
 * Layer 3 preflight zip-bomb and zip-slip check over archive metadata before extraction.
 */
export function evaluateZipSafety(
  entries: readonly ZipSafetyEntryStat[],
  limits: Readonly<DeviceFileLimits> = getDeviceFileLimits()
): ZipSafetyReport {
  const unsafePaths: string[] = [];
  let totalCompressedBytes = 0;
  let totalUncompressedBytes = 0;

  if (entries.length > limits.maxZipEntryCount) {
    return {
      ok: false,
      entryCount: entries.length,
      totalCompressedBytes: 0,
      totalUncompressedBytes: 0,
      unsafePaths: [],
      suspiciousRatioWarning: false,
      error: createStructuredFileError(
        'ZIP_BOMB_GUARD',
        `Archive contains ${entries.length.toLocaleString()} entries, exceeding the safe ${limits.tier} limit of ${limits.maxZipEntryCount.toLocaleString()}.`
      ),
    };
  }

  for (const entry of entries) {
    const pathCheck = validateZipEntryPath(entry.path);
    if (!pathCheck.safe) {
      unsafePaths.push(entry.path);
    }
    if (!entry.isDirectory) {
      totalCompressedBytes += Math.max(0, entry.compressedBytes);
      totalUncompressedBytes += Math.max(0, entry.uncompressedBytes);
    }
  }

  const suspiciousRatioWarning =
    totalUncompressedBytes > 10 * 1024 * 1024 &&
    totalCompressedBytes > 0 &&
    totalUncompressedBytes / totalCompressedBytes > 100;

  if (totalUncompressedBytes > limits.maxZipUncompressedBytes) {
    const maxMb = Math.round(limits.maxZipUncompressedBytes / (1024 * 1024));
    const actualMb = (totalUncompressedBytes / (1024 * 1024)).toFixed(1);
    return {
      ok: false,
      entryCount: entries.length,
      totalCompressedBytes,
      totalUncompressedBytes,
      unsafePaths,
      suspiciousRatioWarning,
      error: createStructuredFileError(
        'ZIP_BOMB_GUARD',
        `Archive expands to ${actualMb} MB, exceeding the ${maxMb} MB safe ${limits.tier} extraction ceiling.`
      ),
    };
  }

  return {
    ok: true,
    entryCount: entries.length,
    totalCompressedBytes,
    totalUncompressedBytes,
    unsafePaths,
    suspiciousRatioWarning,
  };
}
