export type SupportedFileCategory =
  | 'text'
  | 'markdown'
  | 'code'
  | 'json'
  | 'csv'
  | 'xlsx'
  | 'image'
  | 'svg'
  | 'pdf'
  | 'docx'
  | 'pptx'
  | 'rtf'
  | 'unsupported';

export type WorkspaceCapabilityBadge =
  | 'Editable'
  | 'PDF Studio'
  | 'Editable Extract'
  | 'Image Studio'
  | 'Preview + Source'
  | 'Unsupported';

export interface ClassifiedFileInfo {
  extension: string;
  category: SupportedFileCategory;
  capability: WorkspaceCapabilityBadge;
  isSupported: boolean;
  label: string;
  mimeType: string;
}

export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB hard local memory cap
export const MAX_TEXT_SNAPSHOT_BYTES = 64 * 1024; // 64 KB cap per saved text snapshot in localStorage

export const SUPPORTED_UPLOAD_ACCEPT = [
  '.txt',
  '.md',
  '.markdown',
  '.rtf',
  '.docx',
  '.pdf',
  '.csv',
  '.xlsx',
  '.pptx',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.svg',
  '.json',
  '.xml',
  '.html',
  '.htm',
  '.css',
  '.js',
  '.mjs',
  '.ts',
  '.jsx',
  '.tsx',
].join(',');

export const SUPPORTED_FORMAT_GROUPS: Array<{
  group: string;
  formats: string;
  capability: string;
}> = [
  {
    group: 'Text, Markdown & Code',
    formats: 'TXT, MD, JSON, XML, HTML, CSS, JS, TS, JSX, TSX',
    capability: 'Full inspection, live editing, formatting/validation, clean separate export',
  },
  {
    group: 'Tables & Spreadsheets',
    formats: 'CSV, XLSX',
    capability: 'Interactive cell/row/column editing and clean CSV or JSON export',
  },
  {
    group: 'PDF Documents',
    formats: 'PDF',
    capability: 'Metadata inspection, extract/split ranges, rotate, merge, page numbers & watermark',
  },
  {
    group: 'Images & Vector',
    formats: 'PNG, JPG, JPEG, WEBP, SVG',
    capability: 'Canvas resize, rotate, flip, aspect crop, format & quality export (SVG safe preview + XML)',
  },
  {
    group: 'Office & Rich Text',
    formats: 'DOCX, PPTX, RTF',
    capability: 'Local archive text extraction, preview, editable plain/Markdown draft & export',
  },
];

export function extractFileExtension(fileName: string): string {
  const clean = fileName.trim();
  const dot = clean.lastIndexOf('.');
  if (dot <= 0 || dot === clean.length - 1) return '';
  return clean.slice(dot + 1).toLowerCase();
}

export function classifySupportedFile(fileName: string, mimeHint = ''): ClassifiedFileInfo {
  const ext = extractFileExtension(fileName);
  const mime = mimeHint.toLowerCase();

  if (ext === 'txt' || (!ext && mime === 'text/plain')) {
    return {
      extension: ext || 'txt',
      category: 'text',
      capability: 'Editable',
      isSupported: true,
      label: 'Plain Text',
      mimeType: 'text/plain;charset=utf-8',
    };
  }
  if (ext === 'md' || ext === 'markdown') {
    return {
      extension: ext,
      category: 'markdown',
      capability: 'Editable',
      isSupported: true,
      label: 'Markdown',
      mimeType: 'text/markdown;charset=utf-8',
    };
  }
  if (ext === 'json' || mime === 'application/json') {
    return {
      extension: 'json',
      category: 'json',
      capability: 'Editable',
      isSupported: true,
      label: 'JSON Data',
      mimeType: 'application/json;charset=utf-8',
    };
  }
  if (ext === 'csv' || mime === 'text/csv') {
    return {
      extension: 'csv',
      category: 'csv',
      capability: 'Editable',
      isSupported: true,
      label: 'CSV Spreadsheet',
      mimeType: 'text/csv;charset=utf-8',
    };
  }
  if (ext === 'xlsx') {
    return {
      extension: 'xlsx',
      category: 'xlsx',
      capability: 'Editable Extract',
      isSupported: true,
      label: 'Excel Workbook',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
  }
  if (ext === 'pdf' || mime === 'application/pdf') {
    return {
      extension: 'pdf',
      category: 'pdf',
      capability: 'PDF Studio',
      isSupported: true,
      label: 'PDF Document',
      mimeType: 'application/pdf',
    };
  }
  if (ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'webp') {
    const resolvedMime =
      ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    return {
      extension: ext,
      category: 'image',
      capability: 'Image Studio',
      isSupported: true,
      label: `${ext.toUpperCase()} Image`,
      mimeType: resolvedMime,
    };
  }
  if (ext === 'svg' || mime === 'image/svg+xml') {
    return {
      extension: 'svg',
      category: 'svg',
      capability: 'Preview + Source',
      isSupported: true,
      label: 'SVG Vector',
      mimeType: 'image/svg+xml',
    };
  }
  if (ext === 'docx') {
    return {
      extension: 'docx',
      category: 'docx',
      capability: 'Editable Extract',
      isSupported: true,
      label: 'Word Document',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    };
  }
  if (ext === 'pptx') {
    return {
      extension: 'pptx',
      category: 'pptx',
      capability: 'Editable Extract',
      isSupported: true,
      label: 'PowerPoint Deck',
      mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    };
  }
  if (ext === 'rtf') {
    return {
      extension: 'rtf',
      category: 'rtf',
      capability: 'Editable Extract',
      isSupported: true,
      label: 'Rich Text Document',
      mimeType: 'application/rtf',
    };
  }
  if (['xml', 'html', 'htm', 'css', 'js', 'mjs', 'ts', 'jsx', 'tsx'].includes(ext)) {
    return {
      extension: ext,
      category: 'code',
      capability: 'Editable',
      isSupported: true,
      label: `${ext.toUpperCase()} Source`,
      mimeType: 'text/plain;charset=utf-8',
    };
  }

  return {
    extension: ext || 'unknown',
    category: 'unsupported',
    capability: 'Unsupported',
    isSupported: false,
    label: ext ? `${ext.toUpperCase()} File` : 'Unknown File',
    mimeType: mimeHint || 'application/octet-stream',
  };
}

export function validateIncomingFile(file: {
  name: string;
  size: number;
  type?: string;
}): { ok: boolean; info: ClassifiedFileInfo; error?: string } {
  const info = classifySupportedFile(file.name, file.type);
  if (!info.isSupported) {
    return {
      ok: false,
      info,
      error: `"${file.name}" (${info.label}) is not supported in V1.0. Supported formats include TXT, MD, JSON, CSV, XLSX, PDF, DOCX, PPTX, RTF, PNG, JPG, WEBP, SVG, and common web code files.`,
    };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      ok: false,
      info,
      error: `"${file.name}" is ${formatFileBytes(file.size)}, which exceeds the 25 MB local browser safety limit.`,
    };
  }
  return { ok: true, info };
}

export function formatFileBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function sanitizeFilename(raw: string, fallback = 'uvora-export'): string {
  const cleaned = raw
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || fallback;
}

export function buildExportFilename(
  originalName: string,
  suffix = 'edited',
  newExt?: string,
): string {
  const trimmed = originalName.trim() || 'uvora-file.txt';
  const dot = trimmed.lastIndexOf('.');
  const base = dot > 0 ? trimmed.slice(0, dot) : trimmed;
  const origExt = dot > 0 ? trimmed.slice(dot + 1) : 'txt';
  const ext = (newExt || origExt).replace(/^\./, '').toLowerCase() || 'txt';
  const safeBase = sanitizeFilename(base, 'uvora-file');
  const safeSuffix = suffix ? `-${sanitizeFilename(suffix, 'copy')}` : '';
  return `${safeBase}${safeSuffix}.${ext}`;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function triggerTextDownload(
  content: string,
  filename: string,
  mimeType = 'text/plain;charset=utf-8',
): number {
  const blob = new Blob([content], { type: mimeType });
  triggerBlobDownload(blob, filename);
  return blob.size;
}
