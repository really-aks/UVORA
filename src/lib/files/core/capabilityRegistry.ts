/**
 * Single-source-of-truth capability registry for UVORA V1.0 File & Document Studio.
 *
 * Powers:
 * - Homepage featured tools & category overview
 * - `/files` File & Document Studio landing page
 * - `/files/tools` Tool Directory & instant search
 * - Tool breadcrumbs, mobile titles, limitations, and related tools
 * - Device-tiered intake policy builders
 *
 * Only genuinely implemented, browser-local, verified tools carry
 * `implementationStatus: 'active'` and appear in the public catalogue.
 */

import {
  type DeviceEnvironmentProbe,
  type DeviceProfileTier,
  getDeviceFileLimits,
} from './deviceLimits';
import { type FileIntakePolicy } from './fileIntakeService';
import { type CanonicalFileFormat } from './magicBytes';

export type FileProductAcceptanceGroup = '1.1' | '1.2' | '1.3' | '1.4';

export type FileProductImplementationStatus = 'planned' | 'active';

export type FileStudioCategoryId =
  | 'sub-files-docs'
  | 'sub-files-tables'
  | 'sub-files-pdf'
  | 'sub-files-images'
  | 'sub-files-archive'
  | 'sub-files-inspect'
  | 'sub-files-structured'
  | 'sub-files-workflows';

export interface FileStudioCategoryMeta {
  id: FileStudioCategoryId;
  slug: string;
  label: string;
  shortLabel: string;
  description: string;
}

export const FILE_STUDIO_CATEGORIES: readonly FileStudioCategoryMeta[] = Object.freeze([
  {
    id: 'sub-files-docs',
    slug: 'documents',
    label: 'Documents & Text',
    shortLabel: 'Documents',
    description: 'Read, edit, clean, and inspect plain text, Markdown, sanitized HTML, and .docx documents.',
  },
  {
    id: 'sub-files-tables',
    slug: 'spreadsheets',
    label: 'Spreadsheets & Data',
    shortLabel: 'Spreadsheets',
    description: 'Inspect, filter, sort, and safely export CSV, TSV, XLSX, and ODS tables.',
  },
  {
    id: 'sub-files-pdf',
    slug: 'pdf',
    label: 'PDF Tools',
    shortLabel: 'PDF',
    description: 'Read, search, organize, merge, split, annotate, and convert PDF documents.',
  },
  {
    id: 'sub-files-images',
    slug: 'images',
    label: 'Image Files',
    shortLabel: 'Images',
    description: 'Inspect dimensions and metadata, convert formats, resize, crop, and batch-convert images.',
  },
  {
    id: 'sub-files-archive',
    slug: 'archives',
    label: 'Archives & ZIP',
    shortLabel: 'Archives',
    description: 'Browse ZIP trees safely with zip-slip/zip-bomb checks and create new ZIP archives.',
  },
  {
    id: 'sub-files-inspect',
    slug: 'utilities',
    label: 'File Information & Utilities',
    shortLabel: 'Utilities',
    description: 'Detect real magic-byte types, compute SHA-256/384/512 checksums, and compare text files.',
  },
  {
    id: 'sub-files-structured',
    slug: 'structured',
    label: 'Code & Structured Files',
    shortLabel: 'Structured',
    description: 'Validate and format JSON and XML safely, and encode/decode Base64 text or bounded files.',
  },
  {
    id: 'sub-files-workflows',
    slug: 'workflows',
    label: 'Multi-file Workflows',
    shortLabel: 'Workflows',
    description: 'Combine multiple PDFs or images, package multi-file ZIPs, inspect batches, and convert images.',
  },
]);

export type FileStudioProductId =
  | 'file-text-viewer'
  | 'file-doc-reader-convert'
  | 'file-text-utilities'
  | 'file-csv-tsv-viewer'
  | 'file-table-studio'
  | 'file-pdf-viewer'
  | 'file-pdf-organizer'
  | 'file-pdf-markup'
  | 'file-pdf-convert'
  | 'file-image-inspector'
  | 'file-image-converter'
  | 'file-archive-inspector'
  | 'file-inspector-hash'
  | 'file-text-compare'
  | 'file-json-formatter'
  | 'file-xml-formatter'
  | 'file-base64-utility';

export interface FileProductCapability {
  id: FileStudioProductId;
  title: string;
  shortTitle: string;
  summary: string;
  parentCategoryId: 'cat-files';
  subcategoryId: FileStudioCategoryId;
  acceptanceGroup: FileProductAcceptanceGroup;
  implementationStatus: FileProductImplementationStatus;
  routePath: string;
  processingMode: 'browser-local';
  acceptedFormats: readonly CanonicalFileFormat[];
  inputFormatsLabel: string;
  acceptsAnyFile: boolean;
  outputFormats: readonly string[];
  multiFile: boolean;
  supportsPreview: boolean;
  supportsCancel: boolean;
  featured: boolean;
  searchKeywords: readonly string[];
  knownLimitations: readonly string[];
  buildIntakePolicy: (
    tierOrProbe?: DeviceProfileTier | DeviceEnvironmentProbe
  ) => FileIntakePolicy;
}

export interface MultiFileWorkflowLink {
  id: string;
  title: string;
  summary: string;
  inputLabel: string;
  outputLabel: string;
  to: string;
  toolId: FileStudioProductId;
}

export const MULTI_FILE_WORKFLOWS: readonly MultiFileWorkflowLink[] = Object.freeze([
  {
    id: 'wf-merge-pdfs',
    title: 'Merge Multiple PDFs',
    summary: 'Combine multiple PDF documents in custom order without modifying source files.',
    inputLabel: 'Multiple PDF',
    outputLabel: 'Single PDF',
    to: '/spaces/tools/pdf-organizer?mode=merge',
    toolId: 'file-pdf-organizer',
  },
  {
    id: 'wf-images-to-pdf',
    title: 'Multiple Images to PDF',
    summary: 'Reorder, rotate, and compile PNG, JPEG, and WebP images into a single PDF.',
    inputLabel: 'PNG, JPG, WebP',
    outputLabel: 'Single PDF',
    to: '/spaces/tools/pdf-convert?mode=images-to-pdf',
    toolId: 'file-pdf-convert',
  },
  {
    id: 'wf-create-zip',
    title: 'Bundle Files into ZIP',
    summary: 'Select multiple files and package them into one clean, safely named ZIP archive.',
    inputLabel: 'Multiple Files',
    outputLabel: 'ZIP Archive',
    to: '/spaces/tools/zip-archive-studio?mode=create',
    toolId: 'file-archive-inspector',
  },
  {
    id: 'wf-batch-hash',
    title: 'Batch File Inspection & Hash',
    summary: 'Inspect magic-byte headers and compute SHA-256 / SHA-384 / SHA-512 across multiple files.',
    inputLabel: 'Up to 10 Files',
    outputLabel: 'TXT / JSON Receipt',
    to: '/spaces/tools/file-inspector-hash',
    toolId: 'file-inspector-hash',
  },
  {
    id: 'wf-batch-images',
    title: 'Batch Image Format Convert',
    summary: 'Convert multiple PNG, JPEG, or WebP images locally and download individually or as ZIP.',
    inputLabel: 'PNG, JPG, WebP',
    outputLabel: 'Images / ZIP',
    to: '/spaces/tools/image-converter?mode=batch',
    toolId: 'file-image-converter',
  },
]);

const RAW_FILE_STUDIO_CAPABILITY_REGISTRY: Record<
  FileStudioProductId,
  FileProductCapability
> = {
  /* ---------- 1. Documents & Text ---------- */
  'file-text-viewer': {
    id: 'file-text-viewer',
    title: 'Text, Markdown & HTML Viewer / Editor',
    shortTitle: 'Text Editor',
    summary:
      'Open, search, edit, find-and-replace, and download UTF-8 plain text, Markdown, or source HTML with sanitized preview.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-docs',
    acceptanceGroup: '1.4',
    implementationStatus: 'active',
    routePath: '/spaces/tools/text-viewer',
    processingMode: 'browser-local',
    acceptedFormats: ['txt', 'markdown', 'html'],
    inputFormatsLabel: 'TXT, MD, HTML',
    acceptsAnyFile: false,
    outputFormats: ['txt', 'md', 'html'],
    multiFile: false,
    supportsPreview: true,
    supportsCancel: false,
    featured: true,
    searchKeywords: ['txt', 'text', 'markdown', 'md', 'html', 'editor', 'viewer', 'find', 'replace', 'unicode'],
    knownLimitations: [
      'Decoded as UTF-8 with replacement markers for invalid byte sequences; RTF is not claimed here.',
      'Uploaded HTML defaults to source view. Sanitized preview strips scripts, styles, forms, event handlers, and remote images.',
    ],
    buildIntakePolicy: (tierOrProbe) => {
      const limits = getDeviceFileLimits(tierOrProbe);
      return {
        toolId: 'file-text-viewer',
        acceptAttribute: '.txt,.md,.markdown,.html,.htm,text/plain,text/markdown,text/html',
        allowedFormats: ['txt', 'markdown', 'html'],
        maxFiles: 1,
        maxSingleFileBytes: Math.min(limits.standardHardLimitBytes, 5 * 1024 * 1024),
        maxTotalBatchBytes: Math.min(limits.standardHardLimitBytes, 5 * 1024 * 1024),
        softWarningBytes: 1024 * 1024,
        requireMagicByteMatch: false,
        allowEmptyFiles: true,
      };
    },
  },

  'file-doc-reader-convert': {
    id: 'file-doc-reader-convert',
    title: 'DOCX Document Reader',
    shortTitle: 'DOCX Reader',
    summary:
      'Open .docx Word files read-only to extract readable headings, paragraphs, emphasis, lists, and tables with clean TXT or Markdown export.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-docs',
    acceptanceGroup: '1.4',
    implementationStatus: 'active',
    routePath: '/spaces/tools/document-reader',
    processingMode: 'browser-local',
    acceptedFormats: ['docx'],
    inputFormatsLabel: 'DOCX',
    acceptsAnyFile: false,
    outputFormats: ['txt', 'md'],
    multiFile: false,
    supportsPreview: true,
    supportsCancel: true,
    featured: false,
    searchKeywords: ['docx', 'word', 'document', 'reader', 'extract', 'markdown', 'text'],
    knownLimitations: [
      'Supports .docx ZIP-XML documents only. Legacy binary .doc files, macros (vbaProject.bin), and encrypted files are not supported.',
      'Extracts readable text and core structure only; complex page layout, floating objects, headers/footers, and exact pagination are not preserved.',
    ],
    buildIntakePolicy: (tierOrProbe) => {
      const limits = getDeviceFileLimits(tierOrProbe);
      return {
        toolId: 'file-doc-reader-convert',
        acceptAttribute: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        allowedFormats: ['docx'],
        maxFiles: 1,
        maxSingleFileBytes: limits.standardHardLimitBytes,
        maxTotalBatchBytes: limits.standardHardLimitBytes,
        softWarningBytes: limits.softWarningBytes,
        requireMagicByteMatch: true,
      };
    },
  },

  'file-text-utilities': {
    id: 'file-text-utilities',
    title: 'Text Utilities',
    shortTitle: 'Text Utilities',
    summary:
      'Count words, characters, lines, and paragraphs; change case; trim whitespace; normalize blank lines; sort or deduplicate lines; and export TXT.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-docs',
    acceptanceGroup: '1.4',
    implementationStatus: 'active',
    routePath: '/spaces/tools/text-utilities',
    processingMode: 'browser-local',
    acceptedFormats: ['txt', 'markdown'],
    inputFormatsLabel: 'Text / TXT / MD',
    acceptsAnyFile: false,
    outputFormats: ['txt'],
    multiFile: false,
    supportsPreview: true,
    supportsCancel: false,
    featured: false,
    searchKeywords: ['word counter', 'character count', 'sort lines', 'dedupe', 'duplicate', 'case', 'whitespace', 'find replace'],
    knownLimitations: [
      'Deterministic local string transforms only — no AI rewriting, grammar checking, or translation.',
    ],
    buildIntakePolicy: () => ({
      toolId: 'file-text-utilities',
      acceptAttribute: '.txt,.md,text/plain,text/markdown',
      allowedFormats: ['txt', 'markdown'],
      maxFiles: 1,
      maxSingleFileBytes: 2 * 1024 * 1024,
      maxTotalBatchBytes: 2 * 1024 * 1024,
      softWarningBytes: 512 * 1024,
      requireMagicByteMatch: false,
      allowEmptyFiles: true,
    }),
  },

  /* ---------- 2. Spreadsheets & Data ---------- */
  'file-csv-tsv-viewer': {
    id: 'file-csv-tsv-viewer',
    title: 'CSV / TSV Viewer & Editor',
    shortTitle: 'CSV / TSV Viewer',
    summary:
      'Parse quoted CSV and TSV data cleanly with pagination, explicit header toggle, search, sorting, cell editing, and formula-safe export.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-tables',
    acceptanceGroup: '1.4',
    implementationStatus: 'active',
    routePath: '/spaces/tools/csv-tsv-viewer',
    processingMode: 'browser-local',
    acceptedFormats: ['csv', 'tsv'],
    inputFormatsLabel: 'CSV, TSV',
    acceptsAnyFile: false,
    outputFormats: ['csv', 'tsv', 'json'],
    multiFile: false,
    supportsPreview: true,
    supportsCancel: false,
    featured: true,
    searchKeywords: ['csv', 'tsv', 'table', 'spreadsheet', 'data', 'sort', 'filter', 'formula', 'export'],
    knownLimitations: [
      'Values remain raw strings to preserve leading zeros, IDs, and dates without silent numeric coercion.',
      'Formula-injection protection (optional, enabled by default on export) prefixes cells starting with =, +, -, @, tab, or CR with an apostrophe.',
    ],
    buildIntakePolicy: (tierOrProbe) => {
      const limits = getDeviceFileLimits(tierOrProbe);
      return {
        toolId: 'file-csv-tsv-viewer',
        acceptAttribute: '.csv,.tsv,.tab,text/csv,text/tab-separated-values',
        allowedFormats: ['csv', 'tsv'],
        maxFiles: 1,
        maxSingleFileBytes: limits.tableHardLimitBytes,
        maxTotalBatchBytes: limits.tableHardLimitBytes,
        softWarningBytes: limits.softWarningBytes,
        requireMagicByteMatch: false,
      };
    },
  },

  'file-table-studio': {
    id: 'file-table-studio',
    title: 'XLSX & ODS Spreadsheet Viewer',
    shortTitle: 'XLSX / ODS Viewer',
    summary:
      'Read multi-sheet Excel (.xlsx) and OpenDocument (.ods) workbooks safely with paginated sheets, cached values, and formula-safe CSV export.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-tables',
    acceptanceGroup: '1.4',
    implementationStatus: 'active',
    routePath: '/spaces/tools/spreadsheet-viewer',
    processingMode: 'browser-local',
    acceptedFormats: ['xlsx', 'ods'],
    inputFormatsLabel: 'XLSX, ODS',
    acceptsAnyFile: false,
    outputFormats: ['csv'],
    multiFile: false,
    supportsPreview: true,
    supportsCancel: true,
    featured: false,
    searchKeywords: ['xlsx', 'ods', 'excel', 'calc', 'spreadsheet', 'sheets', 'workbook', 'csv'],
    knownLimitations: [
      'Read-only viewer for V1. Does not execute macros/VBA, render charts/pivots, or recalculate Excel formulas (displays cached stored values only).',
      'Enforces sheet (30), row (20,000), column (200), and cell (250,000) ceilings per worksheet to protect browser memory.',
    ],
    buildIntakePolicy: (tierOrProbe) => {
      const limits = getDeviceFileLimits(tierOrProbe);
      return {
        toolId: 'file-table-studio',
        acceptAttribute:
          '.xlsx,.ods,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.oasis.opendocument.spreadsheet',
        allowedFormats: ['xlsx', 'ods'],
        maxFiles: 1,
        maxSingleFileBytes: limits.tableHardLimitBytes,
        maxTotalBatchBytes: limits.tableHardLimitBytes,
        softWarningBytes: limits.softWarningBytes,
        requireMagicByteMatch: true,
      };
    },
  },

  /* ---------- 3. PDF Tools ---------- */
  'file-pdf-viewer': {
    id: 'file-pdf-viewer',
    title: 'PDF Viewer & Reader',
    shortTitle: 'PDF Viewer',
    summary:
      'Read PDF documents privately with crisp page rendering, zoom, fit-width/fit-page, rotation, text search, metadata, and TXT extraction.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-pdf',
    acceptanceGroup: '1.2',
    implementationStatus: 'active',
    routePath: '/spaces/tools/pdf-viewer',
    processingMode: 'browser-local',
    acceptedFormats: ['pdf'],
    inputFormatsLabel: 'PDF',
    acceptsAnyFile: false,
    outputFormats: ['txt'],
    multiFile: false,
    supportsPreview: true,
    supportsCancel: true,
    featured: true,
    searchKeywords: ['pdf', 'reader', 'viewer', 'search', 'extract text', 'metadata', 'rotate', 'zoom'],
    knownLimitations: [
      'Supports read-only rendering, zoom, rotation, text extraction, UTF-8 .txt export, and local search.',
      'Does not include OCR for scanned/image-only PDFs, PDF editing, or password bypass. Embedded PDF JavaScript is disabled.',
    ],
    buildIntakePolicy: (tierOrProbe) => {
      const limits = getDeviceFileLimits(tierOrProbe);
      return {
        toolId: 'file-pdf-viewer',
        acceptAttribute: '.pdf,application/pdf',
        allowedFormats: ['pdf'],
        maxFiles: 1,
        maxSingleFileBytes: limits.standardHardLimitBytes,
        maxTotalBatchBytes: limits.standardHardLimitBytes,
        softWarningBytes: limits.softWarningBytes,
        requireMagicByteMatch: true,
      };
    },
  },

  'file-pdf-organizer': {
    id: 'file-pdf-organizer',
    title: 'PDF Organizer (Merge, Split & Reorder)',
    shortTitle: 'PDF Organizer',
    summary:
      'Merge multiple PDFs, split page ranges, extract selections, and reorder, rotate, or delete pages non-destructively with live thumbnails.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-pdf',
    acceptanceGroup: '1.2',
    implementationStatus: 'active',
    routePath: '/spaces/tools/pdf-organizer',
    processingMode: 'browser-local',
    acceptedFormats: ['pdf'],
    inputFormatsLabel: 'PDF (1–20 files)',
    acceptsAnyFile: false,
    outputFormats: ['pdf', 'zip'],
    multiFile: true,
    supportsPreview: true,
    supportsCancel: true,
    featured: true,
    searchKeywords: ['pdf', 'merge', 'combine', 'split', 'extract', 'reorder', 'rotate', 'delete pages', 'organize'],
    knownLimitations: [
      'Password-encrypted PDFs must be unlocked before structural page reorganization.',
      'Keeps source files unchanged and outputs a new PDF (or ZIP for multi-range splits).',
    ],
    buildIntakePolicy: (tierOrProbe) => {
      const limits = getDeviceFileLimits(tierOrProbe);
      return {
        toolId: 'file-pdf-organizer',
        acceptAttribute: '.pdf,application/pdf',
        allowedFormats: ['pdf'],
        maxFiles: 20,
        maxSingleFileBytes: limits.standardHardLimitBytes,
        maxTotalBatchBytes: limits.totalBatchLimitBytes,
        softWarningBytes: limits.softWarningBytes,
        requireMagicByteMatch: true,
      };
    },
  },

  'file-pdf-markup': {
    id: 'file-pdf-markup',
    title: 'PDF Markup & Watermark',
    shortTitle: 'PDF Markup',
    summary:
      'Add visual highlights, freehand ink, shapes, Unicode text notes, graphical signature stamps, watermarks, page numbers, and metadata edits.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-pdf',
    acceptanceGroup: '1.3',
    implementationStatus: 'active',
    routePath: '/spaces/tools/pdf-markup',
    processingMode: 'browser-local',
    acceptedFormats: ['pdf'],
    inputFormatsLabel: 'PDF',
    acceptsAnyFile: false,
    outputFormats: ['pdf'],
    multiFile: false,
    supportsPreview: true,
    supportsCancel: true,
    featured: false,
    searchKeywords: ['pdf', 'annotate', 'markup', 'highlight', 'draw', 'watermark', 'page numbers', 'stamp', 'metadata'],
    knownLimitations: [
      'Visual overlays do NOT redact or delete underlying PDF text and are NOT cryptographic PKI digital signatures.',
      'Does not edit pre-existing paragraph text inside the source PDF.',
    ],
    buildIntakePolicy: (tierOrProbe) => {
      const limits = getDeviceFileLimits(tierOrProbe);
      return {
        toolId: 'file-pdf-markup',
        acceptAttribute: '.pdf,application/pdf',
        allowedFormats: ['pdf'],
        maxFiles: 1,
        maxSingleFileBytes: limits.standardHardLimitBytes,
        maxTotalBatchBytes: limits.standardHardLimitBytes,
        softWarningBytes: limits.softWarningBytes,
        requireMagicByteMatch: true,
      };
    },
  },

  'file-pdf-convert': {
    id: 'file-pdf-convert',
    title: 'PDF Converter',
    shortTitle: 'PDF Convert',
    summary:
      'Convert PDF pages to PNG/JPEG images (single file or ZIP), combine PNG/JPEG/WebP images to PDF, or export UTF-8 text/Markdown to PDF.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-pdf',
    acceptanceGroup: '1.3',
    implementationStatus: 'active',
    routePath: '/spaces/tools/pdf-convert',
    processingMode: 'browser-local',
    acceptedFormats: ['pdf', 'png', 'jpeg', 'webp', 'txt', 'markdown'],
    inputFormatsLabel: 'PDF, PNG, JPG, WebP, TXT, MD',
    acceptsAnyFile: false,
    outputFormats: ['pdf', 'png', 'jpeg', 'zip'],
    multiFile: true,
    supportsPreview: true,
    supportsCancel: true,
    featured: false,
    searchKeywords: ['pdf to png', 'pdf to jpg', 'images to pdf', 'webp to pdf', 'markdown to pdf', 'txt to pdf', 'convert'],
    knownLimitations: [
      'PDF-to-image batches are capped by device tier to avoid exhausting browser canvas memory.',
      'Does not perform OCR or convert PDFs into editable Word, Excel, or PowerPoint files.',
    ],
    buildIntakePolicy: (tierOrProbe) => {
      const limits = getDeviceFileLimits(tierOrProbe);
      return {
        toolId: 'file-pdf-convert',
        acceptAttribute: '.pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.markdown',
        allowedFormats: ['pdf', 'png', 'jpeg', 'webp', 'txt', 'markdown'],
        maxFiles: 30,
        maxSingleFileBytes: limits.standardHardLimitBytes,
        maxTotalBatchBytes: limits.totalBatchLimitBytes,
        softWarningBytes: limits.softWarningBytes,
        requireMagicByteMatch: true,
      };
    },
  },

  /* ---------- 4. Image Files ---------- */
  'file-image-inspector': {
    id: 'file-image-inspector',
    title: 'Image Viewer & Inspector',
    shortTitle: 'Image Inspector',
    summary:
      'Preview JPEG, PNG, WebP, GIF, BMP, and sanitized SVG files with real dimensions, aspect ratio, megapixels, transparency, and MIME checks.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-images',
    acceptanceGroup: '1.4',
    implementationStatus: 'active',
    routePath: '/spaces/tools/image-inspector',
    processingMode: 'browser-local',
    acceptedFormats: ['png', 'jpeg', 'webp', 'gif', 'bmp', 'svg'],
    inputFormatsLabel: 'PNG, JPG, WebP, GIF, BMP, SVG',
    acceptsAnyFile: false,
    outputFormats: ['txt', 'json'],
    multiFile: false,
    supportsPreview: true,
    supportsCancel: false,
    featured: false,
    searchKeywords: ['image', 'viewer', 'inspector', 'dimensions', 'aspect ratio', 'svg', 'gif', 'webp', 'png', 'jpg'],
    knownLimitations: [
      'SVG previews are strictly sanitized (scripts, DTD/ENTITY, event handlers, and external URLs stripped) and displayed safely via an isolated image frame.',
      'Detects animated GIF frame counts; full EXIF GPS/camera metadata editing is not included in V1.',
    ],
    buildIntakePolicy: (tierOrProbe) => {
      const limits = getDeviceFileLimits(tierOrProbe);
      return {
        toolId: 'file-image-inspector',
        acceptAttribute: '.png,.jpg,.jpeg,.webp,.gif,.bmp,.svg,image/*',
        allowedFormats: ['png', 'jpeg', 'webp', 'gif', 'bmp', 'svg'],
        maxFiles: 1,
        maxSingleFileBytes: limits.standardHardLimitBytes,
        maxTotalBatchBytes: limits.standardHardLimitBytes,
        softWarningBytes: limits.softWarningBytes,
        requireMagicByteMatch: true,
      };
    },
  },

  'file-image-converter': {
    id: 'file-image-converter',
    title: 'Image Converter, Resize & Crop',
    shortTitle: 'Image Convert',
    summary:
      'Convert between PNG, JPEG, and WebP (single or batch), resize by pixels or percent, crop numerically, and fill backgrounds for transparent JPEG exports.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-images',
    acceptanceGroup: '1.4',
    implementationStatus: 'active',
    routePath: '/spaces/tools/image-converter',
    processingMode: 'browser-local',
    acceptedFormats: ['png', 'jpeg', 'webp', 'gif', 'bmp'],
    inputFormatsLabel: 'PNG, JPG, WebP, GIF, BMP',
    acceptsAnyFile: false,
    outputFormats: ['png', 'jpg', 'webp', 'zip'],
    multiFile: true,
    supportsPreview: true,
    supportsCancel: true,
    featured: true,
    searchKeywords: ['image converter', 'resize', 'crop', 'png to jpg', 'webp', 'batch image', 'transparency'],
    knownLimitations: [
      'Animated GIFs export as a static first frame only (disclosed before download).',
      'Enforces device pixel-allocation caps (4096 px / 16.8 MP on mobile; 8192 px / 40 MP on desktop).',
    ],
    buildIntakePolicy: (tierOrProbe) => {
      const limits = getDeviceFileLimits(tierOrProbe);
      return {
        toolId: 'file-image-converter',
        acceptAttribute: '.png,.jpg,.jpeg,.webp,.gif,.bmp,image/png,image/jpeg,image/webp,image/gif,image/bmp',
        allowedFormats: ['png', 'jpeg', 'webp', 'gif', 'bmp'],
        maxFiles: 25,
        maxSingleFileBytes: limits.standardHardLimitBytes,
        maxTotalBatchBytes: limits.totalBatchLimitBytes,
        softWarningBytes: limits.softWarningBytes,
        requireMagicByteMatch: true,
      };
    },
  },

  /* ---------- 5. Archives & ZIP ---------- */
  'file-archive-inspector': {
    id: 'file-archive-inspector',
    title: 'ZIP Archive Inspector & Creator',
    shortTitle: 'ZIP Studio',
    summary:
      'Safely browse ZIP trees, extract verified entries with zip-slip and zip-bomb protection, or create new ZIP archives from multiple files.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-archive',
    acceptanceGroup: '1.1',
    implementationStatus: 'active',
    routePath: '/spaces/tools/zip-archive-studio',
    processingMode: 'browser-local',
    acceptedFormats: ['zip'],
    inputFormatsLabel: 'ZIP (or any files to pack)',
    acceptsAnyFile: false,
    outputFormats: ['zip', 'extracted-files'],
    multiFile: true,
    supportsPreview: true,
    supportsCancel: true,
    featured: false,
    searchKeywords: ['zip', 'archive', 'unzip', 'extract', 'compress', 'zip-slip', 'zip-bomb', 'bundle'],
    knownLimitations: [
      'Supports standard ZIP containers only (RAR, 7z, and TAR.GZ are not supported).',
      'Password-encrypted ZIP entries and archives exceeding device expanded-size ceilings are blocked.',
    ],
    buildIntakePolicy: (tierOrProbe) => {
      const limits = getDeviceFileLimits(tierOrProbe);
      return {
        toolId: 'file-archive-inspector',
        acceptAttribute: '.zip,application/zip',
        allowedFormats: ['zip'],
        maxFiles: 1,
        maxSingleFileBytes: limits.standardHardLimitBytes,
        maxTotalBatchBytes: limits.totalBatchLimitBytes,
        softWarningBytes: limits.softWarningBytes,
        requireMagicByteMatch: true,
        allowUnknownBinary: false,
        allowEmptyFiles: false,
      };
    },
  },

  /* ---------- 6. File Information & Utilities ---------- */
  'file-inspector-hash': {
    id: 'file-inspector-hash',
    title: 'File Inspector & Hash Calculator',
    shortTitle: 'Inspector & Hash',
    summary:
      'Inspect real magic-byte file headers, flag extension/MIME mismatches, and compute SHA-256, SHA-384, and SHA-512 checksums locally.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-inspect',
    acceptanceGroup: '1.1',
    implementationStatus: 'active',
    routePath: '/spaces/tools/file-inspector-hash',
    processingMode: 'browser-local',
    acceptedFormats: [],
    inputFormatsLabel: 'Any file type',
    acceptsAnyFile: true,
    outputFormats: ['txt', 'json'],
    multiFile: true,
    supportsPreview: true,
    supportsCancel: true,
    featured: true,
    searchKeywords: ['hash', 'sha-256', 'sha-384', 'sha-512', 'checksum', 'magic bytes', 'mime', 'inspector', 'verify'],
    knownLimitations: [
      'Uses Web Crypto single-buffer hashing (MD5 is omitted). Files above device checksum limits are rejected to protect RAM.',
      'Passive header inspection only — not an antivirus scan and does not prove a file is safe to run.',
    ],
    buildIntakePolicy: (tierOrProbe) => {
      const limits = getDeviceFileLimits(tierOrProbe);
      return {
        toolId: 'file-inspector-hash',
        acceptAttribute: '*/*',
        allowedFormats: [],
        maxFiles: 10,
        maxSingleFileBytes: limits.checksumHardLimitBytes,
        maxTotalBatchBytes: limits.checksumHardLimitBytes,
        softWarningBytes: limits.softWarningBytes,
        requireMagicByteMatch: false,
        allowUnknownBinary: true,
        allowEmptyFiles: true,
      };
    },
  },

  'file-text-compare': {
    id: 'file-text-compare',
    title: 'Text & File Comparison',
    shortTitle: 'File Compare',
    summary:
      'Compare two text files or pasted drafts side-by-side or unified, highlighting line and inline word changes with Unicode support.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-inspect',
    acceptanceGroup: '1.4',
    implementationStatus: 'active',
    routePath: '/spaces/tools/file-compare',
    processingMode: 'browser-local',
    acceptedFormats: ['txt', 'markdown', 'json', 'xml', 'csv', 'tsv', 'html', 'code'],
    inputFormatsLabel: 'TXT, MD, JSON, XML, CSV, Code',
    acceptsAnyFile: false,
    outputFormats: ['diff', 'txt'],
    multiFile: true,
    supportsPreview: true,
    supportsCancel: false,
    featured: false,
    searchKeywords: ['compare', 'diff', 'side by side', 'unified', 'text diff', 'changes'],
    knownLimitations: [
      'Textual line comparison only (not binary diff or visual PDF comparison).',
      'Caps LCS diff at 800 lines per input to keep mobile browsers responsive.',
    ],
    buildIntakePolicy: () => ({
      toolId: 'file-text-compare',
      acceptAttribute: '.txt,.md,.json,.xml,.csv,.tsv,.html,.css,.js,.ts,text/*',
      allowedFormats: ['txt', 'markdown', 'json', 'xml', 'csv', 'tsv', 'html', 'code'],
      maxFiles: 2,
      maxSingleFileBytes: 2 * 1024 * 1024,
      maxTotalBatchBytes: 4 * 1024 * 1024,
      softWarningBytes: 512 * 1024,
      requireMagicByteMatch: false,
      allowEmptyFiles: true,
    }),
  },

  /* ---------- 7. Code & Structured Files ---------- */
  'file-json-formatter': {
    id: 'file-json-formatter',
    title: 'JSON Formatter & Validator',
    shortTitle: 'JSON Formatter',
    summary:
      'Open .json files or paste text to validate syntax, report error locations, pretty-print, minify, sort keys, and copy or download output.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-structured',
    acceptanceGroup: '1.4',
    implementationStatus: 'active',
    routePath: '/spaces/tools/json-formatter',
    processingMode: 'browser-local',
    acceptedFormats: ['json', 'txt'],
    inputFormatsLabel: 'JSON / Text',
    acceptsAnyFile: false,
    outputFormats: ['json', 'csv', 'ts'],
    multiFile: false,
    supportsPreview: true,
    supportsCancel: false,
    featured: false,
    searchKeywords: ['json', 'formatter', 'validator', 'pretty print', 'minify', 'jsonpath', 'sort keys'],
    knownLimitations: [
      'Parses strictly with standard JSON.parse — never evaluates JavaScript expressions or comments.',
    ],
    buildIntakePolicy: () => ({
      toolId: 'file-json-formatter',
      acceptAttribute: '.json,.txt,application/json,text/plain',
      allowedFormats: ['json', 'txt'],
      maxFiles: 1,
      maxSingleFileBytes: 5 * 1024 * 1024,
      maxTotalBatchBytes: 5 * 1024 * 1024,
      softWarningBytes: 1024 * 1024,
      requireMagicByteMatch: false,
      allowEmptyFiles: true,
    }),
  },

  'file-xml-formatter': {
    id: 'file-xml-formatter',
    title: 'XML Formatter & Validator',
    shortTitle: 'XML Formatter',
    summary:
      'Validate, pretty-print, or minify XML files safely with strict DTD and ENTITY blocking to prevent external resource expansion.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-structured',
    acceptanceGroup: '1.4',
    implementationStatus: 'active',
    routePath: '/spaces/tools/xml-formatter',
    processingMode: 'browser-local',
    acceptedFormats: ['xml', 'txt'],
    inputFormatsLabel: 'XML / Text',
    acceptsAnyFile: false,
    outputFormats: ['xml'],
    multiFile: false,
    supportsPreview: true,
    supportsCancel: false,
    featured: false,
    searchKeywords: ['xml', 'formatter', 'validator', 'pretty print', 'minify', 'xxe safe'],
    knownLimitations: [
      'Rejects <!DOCTYPE> and <!ENTITY> declarations by design to block external entity and DTD expansion.',
    ],
    buildIntakePolicy: () => ({
      toolId: 'file-xml-formatter',
      acceptAttribute: '.xml,.txt,application/xml,text/xml,text/plain',
      allowedFormats: ['xml', 'txt'],
      maxFiles: 1,
      maxSingleFileBytes: 5 * 1024 * 1024,
      maxTotalBatchBytes: 5 * 1024 * 1024,
      softWarningBytes: 1024 * 1024,
      requireMagicByteMatch: false,
      allowEmptyFiles: true,
    }),
  },

  'file-base64-utility': {
    id: 'file-base64-utility',
    title: 'Base64 Text & File Utility',
    shortTitle: 'Base64 Utility',
    summary:
      'Encode or decode UTF-8 text and Base64URL safely, or convert small files to Base64 with explicit expansion and size limits.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-structured',
    acceptanceGroup: '1.4',
    implementationStatus: 'active',
    routePath: '/spaces/tools/base64-utility',
    processingMode: 'browser-local',
    acceptedFormats: [],
    inputFormatsLabel: 'UTF-8 Text / Small Files',
    acceptsAnyFile: true,
    outputFormats: ['txt'],
    multiFile: false,
    supportsPreview: true,
    supportsCancel: false,
    featured: false,
    searchKeywords: ['base64', 'base64url', 'encode', 'decode', 'utf-8', 'data'],
    knownLimitations: [
      'File-to-Base64 is capped at 2 MB because Base64 expands binary output size by roughly 33%.',
      'Base64 is an encoding format, not encryption; decoded output is never executed.',
    ],
    buildIntakePolicy: () => ({
      toolId: 'file-base64-utility',
      acceptAttribute: '*/*',
      allowedFormats: [],
      maxFiles: 1,
      maxSingleFileBytes: 2 * 1024 * 1024,
      maxTotalBatchBytes: 2 * 1024 * 1024,
      softWarningBytes: 512 * 1024,
      requireMagicByteMatch: false,
      allowUnknownBinary: true,
      allowEmptyFiles: true,
    }),
  },
};

export const FILE_STUDIO_CAPABILITY_REGISTRY: Readonly<
  Record<FileStudioProductId, FileProductCapability>
> = Object.freeze(RAW_FILE_STUDIO_CAPABILITY_REGISTRY);

export const FILE_STUDIO_PRODUCT_LIST: readonly FileProductCapability[] = Object.freeze(
  Object.values(FILE_STUDIO_CAPABILITY_REGISTRY)
);

export const ACTIVE_FILE_STUDIO_PRODUCTS: readonly FileProductCapability[] = Object.freeze(
  FILE_STUDIO_PRODUCT_LIST.filter((p) => p.implementationStatus === 'active')
);

export function getFileProductCapability(
  id: FileStudioProductId
): FileProductCapability {
  return FILE_STUDIO_CAPABILITY_REGISTRY[id];
}

export function getFileProductsByGroup(
  group: FileProductAcceptanceGroup
): FileProductCapability[] {
  return FILE_STUDIO_PRODUCT_LIST.filter((product) => product.acceptanceGroup === group);
}

export function getFileProductsByCategory(
  categoryId: FileStudioCategoryId
): FileProductCapability[] {
  return ACTIVE_FILE_STUDIO_PRODUCTS.filter((product) => product.subcategoryId === categoryId);
}

export function getFileProductsForFormat(
  format: CanonicalFileFormat
): FileProductCapability[] {
  return ACTIVE_FILE_STUDIO_PRODUCTS.filter(
    (product) => product.acceptsAnyFile || product.acceptedFormats.includes(format)
  );
}

export function getRelatedFileProducts(
  currentId: FileStudioProductId,
  limit = 3
): FileProductCapability[] {
  const current = FILE_STUDIO_CAPABILITY_REGISTRY[currentId];
  const sameCategory = ACTIVE_FILE_STUDIO_PRODUCTS.filter(
    (p) => p.id !== currentId && p.subcategoryId === current.subcategoryId
  );
  const others = ACTIVE_FILE_STUDIO_PRODUCTS.filter(
    (p) => p.id !== currentId && p.subcategoryId !== current.subcategoryId
  );
  return [...sameCategory, ...others].slice(0, limit);
}

/**
 * Looks up an active dedicated File Studio product by its normalized route path
 * (e.g., `/spaces/tools/pdf-viewer`). Planned/unimplemented entries are excluded.
 */
export function getFileProductCapabilityByRoute(
  routePath: string
): FileProductCapability | undefined {
  const normalized = routePath.replace(/\/+$/, '') || '/';
  return FILE_STUDIO_PRODUCT_LIST.find(
    (product) =>
      product.implementationStatus === 'active' &&
      product.routePath === normalized
  );
}
