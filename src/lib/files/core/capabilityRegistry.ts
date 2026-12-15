/**
 * Typed capability manifest for the 8 approved P0 File & Document Studio products.
 * Preserves exact Stage 1/2 stable product IDs, taxonomy links, acceptance groups,
 * dedicated route targets, and device-tiered intake policy builders.
 *
 * NOTE: Groups 1.1 (`file-inspector-hash`, `file-archive-inspector`), 1.2
 * (`file-pdf-viewer`, `file-pdf-organizer`), and 1.3 (`file-pdf-markup`, `file-pdf-convert`)
 * products are active. Group 1.4 remains `implementationStatus: 'planned'` until approved.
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

export type FileStudioProductId =
  | 'file-inspector-hash'
  | 'file-archive-inspector'
  | 'file-pdf-viewer'
  | 'file-pdf-organizer'
  | 'file-pdf-markup'
  | 'file-pdf-convert'
  | 'file-doc-reader-convert'
  | 'file-table-studio';

export interface FileProductCapability {
  id: FileStudioProductId;
  title: string;
  shortTitle: string;
  summary: string;
  parentCategoryId: 'cat-files';
  subcategoryId:
    | 'sub-files-inspect'
    | 'sub-files-archive'
    | 'sub-files-pdf'
    | 'sub-files-docs'
    | 'sub-files-tables';
  acceptanceGroup: FileProductAcceptanceGroup;
  implementationStatus: FileProductImplementationStatus;
  routePath: string;
  processingMode: 'browser-local';
  acceptedFormats: readonly CanonicalFileFormat[];
  acceptsAnyFile: boolean;
  outputFormats: readonly string[];
  knownLimitations: readonly string[];
  buildIntakePolicy: (
    tierOrProbe?: DeviceProfileTier | DeviceEnvironmentProbe
  ) => FileIntakePolicy;
}

const INSPECTOR_LIMITATIONS = [
  'Hashing computes SHA-256 and SHA-512 locally using Web Crypto; legacy MD5 is intentionally omitted for security.',
  'Files are read locally in-memory without uploading; files above the device checksum ceiling are rejected to protect browser RAM.',
] as const;

const ARCHIVE_LIMITATIONS = [
  'Supports standard ZIP containers only (not RAR, 7z, or TAR.GZ).',
  'Password-encrypted ZIP entries and archives exceeding safe browser uncompressed ceilings are blocked with clear messages.',
] as const;

const PDF_VIEWER_LIMITATIONS = [
  'Supports read-only page rendering, zoom, fit-width/fit-page, view rotation, plain-text extraction, UTF-8 .txt export, and local text search.',
  'Does not include OCR for scanned PDFs, canvas text-overlay selection, outline/bookmark trees, PDF editing, or password removal.',
] as const;

const PDF_ORGANIZER_LIMITATIONS = [
  'Operates non-destructively on PDF page structure (merge, split, extract, reorder, rotate, soft-delete, restore) without altering embedded text.',
  'Password-encrypted PDFs must be unlocked before structural page reorganization; page duplication and annotations are not included in V1.',
] as const;

const PDF_MARKUP_LIMITATIONS = [
  'Applies burned-in visual overlays (highlights, freehand ink, boxes, Unicode text notes, graphical visual signature stamps, watermarks, rotation-safe page numbers, headers/footers, and metadata edits) onto a separate PDF copy.',
  'Does not redact underlying PDF text, edit pre-existing paragraph text, or create cryptographic PKI digital signatures.',
] as const;

const PDF_CONVERT_LIMITATIONS = [
  'Converts PDF pages sequentially to PNG/JPEG images (single or ZIP, bounded by device page ceilings) and combines PNG/JPEG/WebP images or UTF-8 text/Markdown into clean PDFs.',
  'Does not perform OCR on scanned PDFs or convert PDFs into editable Word, Excel, or PowerPoint files.',
] as const;

const DOC_READER_LIMITATIONS = [
  'Extracts structured readable content from DOCX, ODT, RTF, TXT, and Markdown locally for reading and clean export.',
  'Complex Word layouts (tracked changes, macros, multi-column pagination) are simplified; legacy binary .doc files are not supported.',
] as const;

const TABLE_STUDIO_LIMITATIONS = [
  'Reads and edits CSV, TSV, and XLSX tabular data locally with paginated rendering and clean CSV/TSV/JSON/XLSX export.',
  'Does not evaluate live Excel formula recalculations, macros, charts, or pivot tables.',
] as const;

export const FILE_STUDIO_CAPABILITY_REGISTRY: Readonly<
  Record<FileStudioProductId, FileProductCapability>
> = Object.freeze({
  'file-inspector-hash': {
    id: 'file-inspector-hash',
    title: 'File Type & Checksum Inspector',
    shortTitle: 'Inspector & Hash',
    summary:
      'Inspect real magic-byte file headers, detect spoofed extensions, and verify SHA-256 / SHA-512 checksums locally.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-inspect',
    acceptanceGroup: '1.1',
    implementationStatus: 'active',
    routePath: '/spaces/tools/file-inspector-hash',
    processingMode: 'browser-local',
    acceptedFormats: [],
    acceptsAnyFile: true,
    outputFormats: ['txt', 'json'],
    knownLimitations: INSPECTOR_LIMITATIONS,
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

  'file-archive-inspector': {
    id: 'file-archive-inspector',
    title: 'ZIP Archive Inspector & Builder',
    shortTitle: 'ZIP Studio',
    summary:
      'Safely browse ZIP trees, extract verified entries with zip-slip/zip-bomb protection, or bundle multiple files into a clean ZIP.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-archive',
    acceptanceGroup: '1.1',
    implementationStatus: 'active',
    routePath: '/spaces/tools/zip-archive-studio',
    processingMode: 'browser-local',
    acceptedFormats: ['zip'],
    acceptsAnyFile: false,
    outputFormats: ['zip', 'extracted-files'],
    knownLimitations: ARCHIVE_LIMITATIONS,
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

  'file-pdf-viewer': {
    id: 'file-pdf-viewer',
    title: 'PDF Viewer & Reader',
    shortTitle: 'PDF Viewer',
    summary:
      'Read PDF documents privately with crisp page rendering, zoom, rotation, text search, and metadata inspection.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-pdf',
    acceptanceGroup: '1.2',
    implementationStatus: 'active',
    routePath: '/spaces/tools/pdf-viewer',
    processingMode: 'browser-local',
    acceptedFormats: ['pdf'],
    acceptsAnyFile: false,
    outputFormats: ['txt'],
    knownLimitations: PDF_VIEWER_LIMITATIONS,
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
      'Merge multiple PDFs, split page ranges, extract selections, and reorder, rotate, or delete pages with live thumbnails.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-pdf',
    acceptanceGroup: '1.2',
    implementationStatus: 'active',
    routePath: '/spaces/tools/pdf-organizer',
    processingMode: 'browser-local',
    acceptedFormats: ['pdf'],
    acceptsAnyFile: false,
    outputFormats: ['pdf', 'zip'],
    knownLimitations: PDF_ORGANIZER_LIMITATIONS,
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
    title: 'PDF Annotate, Stamp, Watermark & Page Numbers',
    shortTitle: 'PDF Markup',
    summary:
      'Highlight, sketch, add Unicode text notes, place visual signature stamps, apply diagonal watermarks, rotation-safe page numbers, and edit clean PDF metadata locally.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-pdf',
    acceptanceGroup: '1.3',
    implementationStatus: 'active',
    routePath: '/spaces/tools/pdf-markup',
    processingMode: 'browser-local',
    acceptedFormats: ['pdf'],
    acceptsAnyFile: false,
    outputFormats: ['pdf'],
    knownLimitations: PDF_MARKUP_LIMITATIONS,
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
    title: 'PDF ↔ Images & Text/Markdown Converter',
    shortTitle: 'PDF Convert',
    summary:
      'Rasterize PDF pages to crisp PNG/JPEG exports (single or ZIP) or combine PNG/JPEG/WebP images and UTF-8 plain text/Markdown into clean local PDFs.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-pdf',
    acceptanceGroup: '1.3',
    implementationStatus: 'active',
    routePath: '/spaces/tools/pdf-convert',
    processingMode: 'browser-local',
    acceptedFormats: ['pdf', 'png', 'jpeg', 'webp', 'txt', 'markdown'],
    acceptsAnyFile: false,
    outputFormats: ['pdf', 'png', 'jpeg', 'zip'],
    knownLimitations: PDF_CONVERT_LIMITATIONS,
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

  'file-doc-reader-convert': {
    id: 'file-doc-reader-convert',
    title: 'Document Reader & Clean Exporter',
    shortTitle: 'Document Reader',
    summary:
      'Open DOCX, ODT, RTF, TXT, and Markdown locally for clean reading, text extraction, and plain text / Markdown / PDF export.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-docs',
    acceptanceGroup: '1.4',
    implementationStatus: 'planned',
    routePath: '/spaces/tools/document-reader',
    processingMode: 'browser-local',
    acceptedFormats: ['docx', 'odt', 'rtf', 'txt', 'markdown'],
    acceptsAnyFile: false,
    outputFormats: ['txt', 'markdown', 'html', 'pdf'],
    knownLimitations: DOC_READER_LIMITATIONS,
    buildIntakePolicy: (tierOrProbe) => {
      const limits = getDeviceFileLimits(tierOrProbe);
      return {
        toolId: 'file-doc-reader-convert',
        acceptAttribute: '.docx,.odt,.rtf,.txt,.md,.markdown',
        allowedFormats: ['docx', 'odt', 'rtf', 'txt', 'markdown'],
        maxFiles: 1,
        maxSingleFileBytes: limits.standardHardLimitBytes,
        maxTotalBatchBytes: limits.standardHardLimitBytes,
        softWarningBytes: limits.softWarningBytes,
        requireMagicByteMatch: true,
      };
    },
  },

  'file-table-studio': {
    id: 'file-table-studio',
    title: 'Spreadsheet & CSV Table Studio',
    shortTitle: 'Table Studio',
    summary:
      'Inspect, filter, sort, edit cells, and cleanly convert CSV, TSV, and XLSX spreadsheets locally with paginated performance.',
    parentCategoryId: 'cat-files',
    subcategoryId: 'sub-files-tables',
    acceptanceGroup: '1.4',
    implementationStatus: 'planned',
    routePath: '/spaces/tools/table-studio',
    processingMode: 'browser-local',
    acceptedFormats: ['csv', 'tsv', 'xlsx'],
    acceptsAnyFile: false,
    outputFormats: ['csv', 'tsv', 'json', 'xlsx'],
    knownLimitations: TABLE_STUDIO_LIMITATIONS,
    buildIntakePolicy: (tierOrProbe) => {
      const limits = getDeviceFileLimits(tierOrProbe);
      return {
        toolId: 'file-table-studio',
        acceptAttribute: '.csv,.tsv,.xlsx,text/csv,text/tab-separated-values',
        allowedFormats: ['csv', 'tsv', 'xlsx'],
        maxFiles: 1,
        maxSingleFileBytes: limits.tableHardLimitBytes,
        maxTotalBatchBytes: limits.tableHardLimitBytes,
        softWarningBytes: limits.softWarningBytes,
        requireMagicByteMatch: true,
      };
    },
  },
});

export const FILE_STUDIO_PRODUCT_LIST: readonly FileProductCapability[] = Object.freeze(
  Object.values(FILE_STUDIO_CAPABILITY_REGISTRY)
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

export function getFileProductsForFormat(
  format: CanonicalFileFormat
): FileProductCapability[] {
  return FILE_STUDIO_PRODUCT_LIST.filter(
    (product) => product.acceptsAnyFile || product.acceptedFormats.includes(format)
  );
}

/**
 * Looks up an active dedicated File Studio product by its normalized route path
 * (e.g., `/spaces/tools/pdf-viewer`). Planned (unimplemented) Group 1.4 products
 * are intentionally excluded so they do not masquerade as live routes.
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
