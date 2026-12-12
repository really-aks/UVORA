import {
  AlertCircle,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  Copy,
  Download,
  FileCode2,
  FileImage,
  FileSpreadsheet,
  FileText,
  FlipHorizontal2,
  FlipVertical2,
  FolderOpen,
  Layers,
  Plus,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useLibrary } from '../../app/providers/LibraryContext';
import { Button } from '../../components/ui/Button';
import { copyTextSafely } from '../../lib/clipboard';
import {
  type ParsedCsvTable,
  csvTableToJsonObjects,
  parseCsvText,
  serializeCsvTable,
} from '../../lib/files/csvEngine';
import {
  type ClassifiedFileInfo,
  SUPPORTED_FORMAT_GROUPS,
  SUPPORTED_UPLOAD_ACCEPT,
  buildExportFilename,
  classifySupportedFile,
  formatFileBytes,
  triggerBlobDownload,
  triggerTextDownload,
  validateIncomingFile,
} from '../../lib/files/downloadHelper';
import {
  extractDocxFromBuffer,
  extractPlainTextFromRtf,
  extractPptxFromBuffer,
  extractXlsxFromBuffer,
} from '../../lib/files/officeEngine';
import {
  type PdfInspectionSummary,
  buildTransformedPdf,
  inspectPdfBuffer,
} from '../../lib/files/pdfEngine';
import { processJson } from '../../lib/tools/jsonTools';
import { analyzeText, findAndReplaceText } from '../../lib/tools/textTools';

interface WorkspaceItem {
  id: string;
  fileName: string;
  sizeBytes: number;
  info: ClassifiedFileInfo;
  // Text / code / json / svg / extracted office drafts
  originalText?: string;
  workingText?: string;
  // CSV / XLSX tabular state
  originalTable?: ParsedCsvTable;
  table?: ParsedCsvTable;
  // Binary / media
  rawBuffer?: ArrayBuffer;
  objectUrl?: string;
  // PDF inspection
  pdfSummary?: PdfInspectionSummary;
  // Office metadata note
  extractionNote?: string;
  // Persistence link
  libraryFileId?: string;
  savedSnapshot?: boolean;
}

const SAMPLE_CSV = `Project,Owner,Status,Priority,Target Date
UVORA Mobile Dock,Design Team,Verified,High,2026-12-10
File Workspace Studio,Core Engineering,Active,High,2026-12-11
WCAG Contrast Audit,Accessibility,Complete,Medium,2026-12-11
Markdown Safe Renderer,Docs Team,Verified,Medium,2026-12-09`;

const SAMPLE_JSON = `{
  "workspace": "UVORA Local Studio",
  "privacy": "zero-upload-in-browser",
  "supportedFamilies": ["documents", "tables", "pdf", "images", "code"],
  "exportPolicy": {
    "overwriteOriginal": false,
    "preserveSnapshot": true
  }
}`;

const SAMPLE_MD = `# Quarterly Planning Brief

## Objective
Prepare a clean, readable summary without relying on cloud document converters.

## Action Items
- Review uploaded CSV data for missing cells
- Export a separate clean copy with a descriptive filename
- Keep sensitive drafts strictly inside local browser memory`;

type ImageCropPreset = 'original' | '1:1' | '16:9' | '4:3';
type ImageOutputFormat = 'image/png' | 'image/jpeg' | 'image/webp';

function categoryIcon(category: ClassifiedFileInfo['category']) {
  if (category === 'image' || category === 'svg') return FileImage;
  if (category === 'csv' || category === 'xlsx') return FileSpreadsheet;
  if (category === 'code' || category === 'json') return FileCode2;
  return FileText;
}

export default function UniversalFileWorkspaceTool() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { recordWorkspaceFile, getWorkspaceFileById } = useLibrary();

  const [items, setItems] = useState<WorkspaceItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [exportFilenameInput, setExportFilenameInput] = useState('');

  // Text / Code options
  const [wrapLines, setWrapLines] = useState(true);
  const [findTerm, setFindTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [copyState, setCopyState] = useState<'idle' | 'copied'>('idle');

  // JSON options
  const [jsonIndent, setJsonIndent] = useState<2 | 4>(2);
  const [jsonSortKeys, setJsonSortKeys] = useState(false);

  // Table filter
  const [tableFilter, setTableFilter] = useState('');

  // PDF studio options
  const [pdfRangeExpr, setPdfRangeExpr] = useState('');
  const [pdfRotate, setPdfRotate] = useState<0 | 90 | 180 | 270>(0);
  const [pdfPageNumbers, setPdfPageNumbers] = useState(false);
  const [pdfWatermark, setPdfWatermark] = useState('');
  const [pdfMergeIds, setPdfMergeIds] = useState<string[]>([]);

  // Image studio options
  const [imgNatural, setImgNatural] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [imgWidth, setImgWidth] = useState<number>(0);
  const [imgHeight, setImgHeight] = useState<number>(0);
  const [imgLockAspect, setImgLockAspect] = useState(true);
  const [imgRotation, setImgRotation] = useState<0 | 90 | 180 | 270>(0);
  const [imgFlipH, setImgFlipH] = useState(false);
  const [imgFlipV, setImgFlipV] = useState(false);
  const [imgCrop, setImgCrop] = useState<ImageCropPreset>('original');
  const [imgFormat, setImgFormat] = useState<ImageOutputFormat>('image/png');
  const [imgQuality, setImgQuality] = useState(90);
  const [imgPreviewBytes, setImgPreviewBytes] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const itemsRef = useRef<WorkspaceItem[]>(items);
  itemsRef.current = items;

  const activeItem = useMemo(
    () => items.find((item) => item.id === activeId) ?? null,
    [items, activeId]
  );

  // Revoke all object URLs cleanly on unmount
  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => {
        if (item.objectUrl) URL.revokeObjectURL(item.objectUrl);
      });
    };
  }, []);

  // Reopen saved snapshot if navigated from Library (?snapshot=<id>)
  const snapshotParam = searchParams.get('snapshot');
  useEffect(() => {
    if (!snapshotParam) return;
    const saved = getWorkspaceFileById(snapshotParam);
    if (!saved || typeof saved.snapshotText !== 'string') return;

    const alreadyOpen = itemsRef.current.find((i) => i.libraryFileId === saved.id);
    if (alreadyOpen) {
      setActiveId(alreadyOpen.id);
      return;
    }

    const info = classifySupportedFile(saved.fileName);
    const id = `ws-snap-${saved.id}`;
    const nextItem: WorkspaceItem = {
      id,
      fileName: saved.fileName,
      sizeBytes: saved.sizeBytes,
      info,
      originalText: saved.snapshotText,
      workingText: saved.snapshotText,
      table: info.category === 'csv' ? parseCsvText(saved.snapshotText) : undefined,
      originalTable: info.category === 'csv' ? parseCsvText(saved.snapshotText) : undefined,
      libraryFileId: saved.id,
      savedSnapshot: true,
    };
    setItems((prev) => [nextItem, ...prev]);
    setActiveId(id);
    setStatusMsg(`Reopened saved local snapshot “${saved.fileName}” from Library.`);
    setSearchParams({}, { replace: true });
  }, [snapshotParam, getWorkspaceFileById, setSearchParams]);

  // Reset per-file controls when active file changes
  useEffect(() => {
    if (!activeItem) {
      setExportFilenameInput('');
      return;
    }
    const defaultExt =
      activeItem.info.category === 'docx' || activeItem.info.category === 'pptx'
        ? 'md'
        : activeItem.info.category === 'rtf'
          ? 'txt'
          : activeItem.info.category === 'xlsx'
            ? 'csv'
            : activeItem.info.extension;
    setExportFilenameInput(buildExportFilename(activeItem.fileName, 'edited', defaultExt));
    setTableFilter('');
    setPdfRangeExpr(
      activeItem.pdfSummary ? `1-${activeItem.pdfSummary.pageCount}` : ''
    );
    setPdfRotate(0);
    setPdfPageNumbers(false);
    setPdfWatermark('');
    setPdfMergeIds([]);
    setImgRotation(0);
    setImgFlipH(false);
    setImgFlipV(false);
    setImgCrop('original');
    setImgPreviewBytes(null);
    if (activeItem.info.category === 'image') {
      const fmt: ImageOutputFormat =
        activeItem.info.extension === 'webp'
          ? 'image/webp'
          : activeItem.info.extension === 'jpg' || activeItem.info.extension === 'jpeg'
            ? 'image/jpeg'
            : 'image/png';
      setImgFormat(fmt);
    }
  }, [activeItem?.id]);

  // Load raster image into memory when active image changes
  useEffect(() => {
    if (!activeItem || activeItem.info.category !== 'image' || !activeItem.objectUrl) {
      loadedImageRef.current = null;
      setImgNatural({ w: 0, h: 0 });
      return;
    }
    const img = new Image();
    img.onload = () => {
      loadedImageRef.current = img;
      setImgNatural({ w: img.naturalWidth, h: img.naturalHeight });
      setImgWidth(img.naturalWidth);
      setImgHeight(img.naturalHeight);
    };
    img.onerror = () => {
      setErrorMsg(`Could not decode image “${activeItem.fileName}”. The file may be corrupted.`);
    };
    img.src = activeItem.objectUrl;
  }, [activeItem?.id, activeItem?.objectUrl, activeItem?.info.category, activeItem?.fileName]);

  // Re-render Canvas preview whenever image transform controls change
  const renderImageCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = loadedImageRef.current;
    if (!canvas || !img || imgNatural.w === 0 || imgNatural.h === 0) return;

    // 1. Determine source crop rectangle
    let sx = 0;
    let sy = 0;
    let sw = imgNatural.w;
    let sh = imgNatural.h;

    if (imgCrop !== 'original') {
      const targetRatio =
        imgCrop === '1:1' ? 1 : imgCrop === '16:9' ? 16 / 9 : 4 / 3;
      const srcRatio = sw / sh;
      if (srcRatio > targetRatio) {
        const nextW = Math.round(sh * targetRatio);
        sx = Math.round((sw - nextW) / 2);
        sw = nextW;
      } else {
        const nextH = Math.round(sw / targetRatio);
        sy = Math.round((sh - nextH) / 2);
        sh = nextH;
      }
    }

    const baseOutW = Math.max(16, Math.min(4096, Math.round(imgWidth || sw)));
    const baseOutH = Math.max(16, Math.min(4096, Math.round(imgHeight || sh)));
    const swapped = imgRotation === 90 || imgRotation === 270;
    const canvasW = swapped ? baseOutH : baseOutW;
    const canvasH = swapped ? baseOutW : baseOutH;

    canvas.width = canvasW;
    canvas.height = canvasH;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasW, canvasH);
    if (imgFormat === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    ctx.save();
    ctx.translate(canvasW / 2, canvasH / 2);
    ctx.rotate((imgRotation * Math.PI) / 180);
    ctx.scale(imgFlipH ? -1 : 1, imgFlipV ? -1 : 1);
    ctx.drawImage(img, sx, sy, sw, sh, -baseOutW / 2, -baseOutH / 2, baseOutW, baseOutH);
    ctx.restore();

    canvas.toBlob(
      (blob) => {
        if (blob) setImgPreviewBytes(blob.size);
      },
      imgFormat,
      imgQuality / 100
    );
  }, [imgNatural, imgWidth, imgHeight, imgRotation, imgFlipH, imgFlipV, imgCrop, imgFormat, imgQuality]);

  useEffect(() => {
    if (activeItem?.info.category === 'image') {
      renderImageCanvas();
    }
  }, [activeItem?.info.category, renderImageCanvas]);

  const ingestFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      setErrorMsg(null);
      setStatusMsg(null);
      setIsBusy(true);

      const addedItems: WorkspaceItem[] = [];
      const errors: string[] = [];

      for (const file of files) {
        const validation = validateIncomingFile({
          name: file.name,
          size: file.size,
          type: file.type,
        });
        if (!validation.ok) {
          errors.push(validation.error ?? `Could not open ${file.name}.`);
          continue;
        }

        const { info } = validation;
        const id = `ws-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

        try {
          if (
            info.category === 'text' ||
            info.category === 'markdown' ||
            info.category === 'code' ||
            info.category === 'json' ||
            info.category === 'svg'
          ) {
            const text = await file.text();
            const objectUrl =
              info.category === 'svg'
                ? URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' }))
                : undefined;
            addedItems.push({
              id,
              fileName: file.name,
              sizeBytes: file.size,
              info,
              originalText: text,
              workingText: text,
              objectUrl,
            });
          } else if (info.category === 'csv') {
            const text = await file.text();
            const table = parseCsvText(text);
            addedItems.push({
              id,
              fileName: file.name,
              sizeBytes: file.size,
              info,
              originalText: text,
              workingText: text,
              originalTable: table,
              table,
            });
          } else if (info.category === 'image') {
            const objectUrl = URL.createObjectURL(file);
            addedItems.push({
              id,
              fileName: file.name,
              sizeBytes: file.size,
              info,
              objectUrl,
            });
          } else if (info.category === 'pdf') {
            const buffer = await file.arrayBuffer();
            const summary = await inspectPdfBuffer(buffer.slice(0));
            const objectUrl = URL.createObjectURL(
              new Blob([buffer], { type: 'application/pdf' })
            );
            addedItems.push({
              id,
              fileName: file.name,
              sizeBytes: file.size,
              info,
              rawBuffer: buffer,
              objectUrl,
              pdfSummary: summary,
            });
          } else if (info.category === 'docx') {
            const buffer = await file.arrayBuffer();
            const extracted = await extractDocxFromBuffer(buffer);
            addedItems.push({
              id,
              fileName: file.name,
              sizeBytes: file.size,
              info,
              originalText: extracted.markdown,
              workingText: extracted.markdown,
              extractionNote: `Extracted ${extracted.paragraphs.length} paragraphs (${extracted.wordCount} words) locally from word/document.xml. Complex styles, headers, and embedded images are omitted; export cleanly as Markdown or Plain Text.`,
            });
          } else if (info.category === 'xlsx') {
            const buffer = await file.arrayBuffer();
            const extracted = await extractXlsxFromBuffer(buffer);
            addedItems.push({
              id,
              fileName: file.name,
              sizeBytes: file.size,
              info,
              originalTable: extracted.table,
              table: extracted.table,
              extractionNote: `Loaded ${extracted.sheetName} (${extracted.sheetCount} ${extracted.sheetCount === 1 ? 'sheet' : 'sheets'} detected). Cell values are editable locally and export cleanly as CSV or JSON; Excel formulas and styling are not rewritten.`,
            });
          } else if (info.category === 'pptx') {
            const buffer = await file.arrayBuffer();
            const extracted = await extractPptxFromBuffer(buffer);
            addedItems.push({
              id,
              fileName: file.name,
              sizeBytes: file.size,
              info,
              originalText: extracted.markdown,
              workingText: extracted.markdown,
              extractionNote: `Extracted text across ${extracted.slides.length} ${extracted.slides.length === 1 ? 'slide' : 'slides'} locally. Edit the outline below and export cleanly as Markdown or Plain Text.`,
            });
          } else if (info.category === 'rtf') {
            const raw = await file.text();
            const plain = extractPlainTextFromRtf(raw);
            addedItems.push({
              id,
              fileName: file.name,
              sizeBytes: file.size,
              info,
              originalText: plain,
              workingText: plain,
              extractionNote:
                'Stripped RTF control tokens locally into clean plain text. Edit below and export as a separate .txt or .md file.',
            });
          }

          // Record lightweight metadata in Library recent files (no binary content stored in localStorage)
          recordWorkspaceFile({
            fileName: file.name,
            extension: info.extension,
            category: info.category,
            sizeBytes: file.size,
          });
        } catch (err) {
          const message =
            err instanceof Error ? err.message : `Failed to inspect “${file.name}”.`;
          errors.push(`“${file.name}”: ${message}`);
        }
      }

      if (addedItems.length > 0) {
        setItems((prev) => [...addedItems, ...prev]);
        setActiveId(addedItems[0].id);
        setStatusMsg(
          addedItems.length === 1
            ? `Loaded “${addedItems[0].fileName}” locally in browser memory.`
            : `Loaded ${addedItems.length} files locally in browser memory.`
        );
      }

      if (errors.length > 0) {
        setErrorMsg(errors.join(' '));
      }

      setIsBusy(false);
    },
    [recordWorkspaceFile]
  );

  const loadSampleFile = (kind: 'csv' | 'json' | 'md') => {
    setErrorMsg(null);
    const id = `ws-sample-${kind}-${Date.now().toString(36)}`;
    if (kind === 'csv') {
      const info = classifySupportedFile('uvora-project-tracker.csv');
      const table = parseCsvText(SAMPLE_CSV);
      const item: WorkspaceItem = {
        id,
        fileName: 'uvora-project-tracker.csv',
        sizeBytes: new Blob([SAMPLE_CSV]).size,
        info,
        originalText: SAMPLE_CSV,
        workingText: SAMPLE_CSV,
        originalTable: table,
        table,
      };
      setItems((prev) => [item, ...prev]);
      setActiveId(id);
      setStatusMsg('Loaded sample CSV table locally.');
    } else if (kind === 'json') {
      const info = classifySupportedFile('uvora-workspace-config.json');
      const item: WorkspaceItem = {
        id,
        fileName: 'uvora-workspace-config.json',
        sizeBytes: new Blob([SAMPLE_JSON]).size,
        info,
        originalText: SAMPLE_JSON,
        workingText: SAMPLE_JSON,
      };
      setItems((prev) => [item, ...prev]);
      setActiveId(id);
      setStatusMsg('Loaded sample JSON file locally.');
    } else {
      const info = classifySupportedFile('quarterly-planning-brief.md');
      const item: WorkspaceItem = {
        id,
        fileName: 'quarterly-planning-brief.md',
        sizeBytes: new Blob([SAMPLE_MD]).size,
        info,
        originalText: SAMPLE_MD,
        workingText: SAMPLE_MD,
      };
      setItems((prev) => [item, ...prev]);
      setActiveId(id);
      setStatusMsg('Loaded sample Markdown draft locally.');
    }
  };

  const updateActiveItem = (updater: (item: WorkspaceItem) => WorkspaceItem) => {
    if (!activeId) return;
    setItems((prev) => prev.map((it) => (it.id === activeId ? updater(it) : it)));
  };

  const removeItem = (id: string) => {
    const target = items.find((i) => i.id === id);
    if (target?.objectUrl) URL.revokeObjectURL(target.objectUrl);
    const remaining = items.filter((i) => i.id !== id);
    setItems(remaining);
    if (activeId === id) {
      setActiveId(remaining[0]?.id ?? null);
    }
  };

  const handleSaveSnapshotToLibrary = () => {
    if (!activeItem) return;
    const textPayload =
      activeItem.table
        ? serializeCsvTable(activeItem.table)
        : activeItem.workingText;

    if (typeof textPayload !== 'string') return;

    const outcome = recordWorkspaceFile({
      id: activeItem.libraryFileId,
      fileName: activeItem.fileName,
      extension: activeItem.table ? 'csv' : activeItem.info.extension,
      category: activeItem.table ? 'csv' : activeItem.info.category,
      sizeBytes: new Blob([textPayload]).size,
      snapshotText: textPayload,
    });

    if (outcome.snapshotTruncated) {
      setErrorMsg(
        'This file exceeds the 60 KB localStorage snapshot cap. Export a separate file directly to your device instead.'
      );
      return;
    }

    updateActiveItem((it) => ({
      ...it,
      libraryFileId: outcome.record.id,
      savedSnapshot: true,
    }));
    setErrorMsg(null);
    setStatusMsg(
      `Saved editable text snapshot of “${activeItem.fileName}” in your Library (browser localStorage only).`
    );
  };

  const handleExportText = (overrideExt?: string) => {
    if (!activeItem || typeof activeItem.workingText !== 'string') return;
    const filename = overrideExt
      ? buildExportFilename(activeItem.fileName, 'edited', overrideExt)
      : exportFilenameInput.trim() ||
        buildExportFilename(activeItem.fileName, 'edited', activeItem.info.extension);
    const mime =
      overrideExt === 'md'
        ? 'text/markdown;charset=utf-8'
        : overrideExt === 'txt'
          ? 'text/plain;charset=utf-8'
          : activeItem.info.mimeType;
    const bytes = triggerTextDownload(activeItem.workingText, filename, mime);
    setStatusMsg(`Exported separate copy “${filename}” (${formatFileBytes(bytes)}). Original file untouched.`);
  };

  const handleExportTable = (format: 'csv' | 'json') => {
    if (!activeItem?.table) return;
    const content =
      format === 'csv'
        ? serializeCsvTable(activeItem.table)
        : JSON.stringify(csvTableToJsonObjects(activeItem.table), null, 2);
    const filename = buildExportFilename(activeItem.fileName, 'edited', format);
    const mime =
      format === 'csv'
        ? 'text/csv;charset=utf-8'
        : 'application/json;charset=utf-8';
    const bytes = triggerTextDownload(content, filename, mime);
    setStatusMsg(`Exported “${filename}” (${formatFileBytes(bytes)}).`);
  };

  const handleExportImage = () => {
    const canvas = canvasRef.current;
    if (!canvas || !activeItem) return;
    const ext =
      imgFormat === 'image/png' ? 'png' : imgFormat === 'image/webp' ? 'webp' : 'jpg';
    const filename = buildExportFilename(activeItem.fileName, 'edited', ext);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setErrorMsg('Could not encode output image in this browser.');
          return;
        }
        triggerBlobDownload(blob, filename);
        setStatusMsg(
          `Exported “${filename}” (${canvas.width}×${canvas.height}px · ${formatFileBytes(blob.size)}).`
        );
      },
      imgFormat,
      imgQuality / 100
    );
  };

  const handleExportPdf = async () => {
    if (!activeItem?.rawBuffer) return;
    setIsBusy(true);
    setErrorMsg(null);
    try {
      const mergeBuffers = items
        .filter((it) => pdfMergeIds.includes(it.id) && it.rawBuffer)
        .map((it) => it.rawBuffer!.slice(0));

      const { bytes, pageCount } = await buildTransformedPdf(
        activeItem.rawBuffer.slice(0),
        {
          pageRangeExpr: pdfRangeExpr,
          rotateDegrees: pdfRotate,
          addPageNumbers: pdfPageNumbers,
          watermarkText: pdfWatermark,
          extraMergeBuffers: mergeBuffers,
        }
      );

      const filename =
        exportFilenameInput.trim().endsWith('.pdf')
          ? exportFilenameInput.trim()
          : buildExportFilename(activeItem.fileName, 'edited', 'pdf');

      const copyBuffer = new Uint8Array(bytes.byteLength);
      copyBuffer.set(bytes);
      const blob = new Blob([copyBuffer.buffer], { type: 'application/pdf' });
      triggerBlobDownload(blob, filename);
      setStatusMsg(
        `Exported new PDF “${filename}” (${pageCount} ${pageCount === 1 ? 'page' : 'pages'} · ${formatFileBytes(blob.size)}).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PDF export failed.');
    } finally {
      setIsBusy(false);
    }
  };

  const jsonValidation = useMemo(() => {
    if (activeItem?.info.category !== 'json') return null;
    return processJson(activeItem.workingText ?? '', {
      mode: 'format',
      indent: jsonIndent,
      sortKeys: jsonSortKeys,
    });
  }, [activeItem?.info.category, activeItem?.workingText, jsonIndent, jsonSortKeys]);

  const textMetrics = useMemo(() => {
    if (!activeItem || typeof activeItem.workingText !== 'string') return null;
    return analyzeText(activeItem.workingText);
  }, [activeItem?.workingText]);

  const otherPdfItems = useMemo(
    () =>
      items.filter(
        (it) => it.info.category === 'pdf' && it.id !== activeItem?.id
      ),
    [items, activeItem?.id]
  );

  const filteredTableRows = useMemo(() => {
    if (!activeItem?.table) return [];
    const q = tableFilter.trim().toLowerCase();
    return activeItem.table.rows
      .map((cells, rowIdx) => ({ cells, rowIdx }))
      .filter(({ cells }) =>
        !q ? true : cells.some((cell) => cell.toLowerCase().includes(q))
      );
  }, [activeItem?.table, tableFilter]);

  return (
    <div className="space-y-5">
      {/* Privacy & Local Processing Strip */}
      <div className="rounded-[16px] surface-subtle px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-2 font-semibold text-[#0A1124] dark:text-white">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          <span>100% Local In-Browser File Studio</span>
        </span>
        <span className="text-slate-600 dark:text-slate-300">
          Files stay in temporary browser memory · Originals never overwritten · Scripts &amp; macros never executed
        </span>
      </div>

      {/* Upload Dropzone & Quick Sample Triggers */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files?.length) {
            void ingestFiles(e.dataTransfer.files);
          }
        }}
        className={`rounded-[20px] border-2 border-dashed p-5 sm:p-6 transition-colors ${
          isDragging
            ? 'border-[#3B82F6] bg-blue-500/[0.08]'
            : 'border-slate-900/14 dark:border-white/15 bg-slate-900/[0.02] dark:bg-white/[0.02]'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={SUPPORTED_UPLOAD_ACCEPT}
          onChange={(e) => {
            if (e.target.files?.length) {
              void ingestFiles(e.target.files);
              e.target.value = '';
            }
          }}
          className="hidden"
          aria-label="Choose files to inspect and edit locally"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-display text-base font-bold text-[#0A1124] dark:text-white">
              Drop files here or pick from your device
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Supports PDF, CSV, XLSX, DOCX, PPTX, RTF, PNG, JPG, WEBP, SVG, TXT, MD, JSON, and web code up to 25 MB each.
            </p>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={() => fileInputRef.current?.click()}
            disabled={isBusy}
            className="min-h-[48px] shrink-0"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>{isBusy ? 'Processing…' : 'Choose Files'}</span>
          </Button>
        </div>

        {/* Instant Sample Launchers */}
        <div className="mt-4 pt-3.5 border-t border-slate-900/8 dark:border-white/8 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Try without uploading:
          </span>
          <button
            type="button"
            onClick={() => loadSampleFile('csv')}
            className="min-h-[34px] px-3 rounded-lg surface-subtle surface-interactive font-semibold text-[#0A1124] dark:text-slate-100 cursor-pointer"
          >
            Sample CSV Table
          </button>
          <button
            type="button"
            onClick={() => loadSampleFile('json')}
            className="min-h-[34px] px-3 rounded-lg surface-subtle surface-interactive font-semibold text-[#0A1124] dark:text-slate-100 cursor-pointer"
          >
            Sample JSON Config
          </button>
          <button
            type="button"
            onClick={() => loadSampleFile('md')}
            className="min-h-[34px] px-3 rounded-lg surface-subtle surface-interactive font-semibold text-[#0A1124] dark:text-slate-100 cursor-pointer"
          >
            Sample Markdown Draft
          </button>
        </div>
      </div>

      {/* Feedback Alerts */}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-[14px] p-3.5 border border-red-500/30 bg-red-500/[0.08] flex items-start gap-2.5 text-xs sm:text-sm text-red-700 dark:text-red-300"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">{errorMsg}</p>
        </div>
      )}

      {statusMsg && (
        <p
          role="status"
          aria-live="polite"
          className="text-xs font-medium text-emerald-700 dark:text-emerald-400"
        >
          {statusMsg}
        </p>
      )}

      {/* Open File Queue Strip */}
      {items.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Open Session Files ({items.length})
            </p>
            <button
              type="button"
              onClick={() => {
                items.forEach((i) => {
                  if (i.objectUrl) URL.revokeObjectURL(i.objectUrl);
                });
                setItems([]);
                setActiveId(null);
                setStatusMsg('Cleared active session files from memory.');
              }}
              className="text-xs font-medium text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
            >
              Clear Session
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {items.map((item) => {
              const Icon = categoryIcon(item.info.category);
              const isActive = item.id === activeItem?.id;
              return (
                <div
                  key={item.id}
                  className={`shrink-0 flex items-center gap-2 rounded-xl border px-3 py-2 transition-colors ${
                    isActive
                      ? 'uv-accent-bg border-transparent'
                      : 'surface-subtle border-slate-900/10 dark:border-white/10 text-[#0A1124] dark:text-slate-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveId(item.id)}
                    className="flex items-center gap-2 text-left cursor-pointer"
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="max-w-[160px] truncate text-xs font-semibold">
                      {item.fileName}
                    </span>
                    <span
                      className={`font-mono text-[10px] ${
                        isActive ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {formatFileBytes(item.sizeBytes)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Close ${item.fileName}`}
                    className={`p-0.5 rounded-md cursor-pointer ${
                      isActive
                        ? 'hover:bg-white/20 text-white'
                        : 'hover:bg-slate-900/10 dark:hover:bg-white/10 text-slate-400'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Specialized Workspace */}
      {activeItem ? (
        <div className="rounded-[20px] surface-subtle p-4 sm:p-5 space-y-4 border border-slate-900/10 dark:border-white/10">
          {/* Active File Inspector Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-900/8 dark:border-white/8">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <span className="uv-accent-text">{activeItem.info.label}</span>
                <span aria-hidden="true">·</span>
                <span>{activeItem.info.capability}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {formatFileBytes(activeItem.sizeBytes)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-700 dark:text-emerald-400">
                  {activeItem.savedSnapshot ? 'Saved Snapshot in Library' : 'Temporary RAM Only'}
                </span>
              </div>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0A1124] dark:text-white truncate mt-0.5">
                {activeItem.fileName}
              </h3>
            </div>

            {(typeof activeItem.workingText === 'string' || activeItem.table) && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleSaveSnapshotToLibrary}
                className="min-h-[38px]"
              >
                {activeItem.savedSnapshot ? (
                  <>
                    <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Update Snapshot</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Save Snapshot to Library</span>
                  </>
                )}
              </Button>
            )}
          </div>

          {activeItem.extractionNote && (
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed rounded-xl bg-white/70 dark:bg-[#090E1C]/60 px-3.5 py-2.5 border border-slate-900/8 dark:border-white/8">
              {activeItem.extractionNote}
            </p>
          )}

          {/* 1. TEXT / MARKDOWN / CODE / JSON / SVG / DOCX / PPTX / RTF EDITOR */}
          {(activeItem.info.category === 'text' ||
            activeItem.info.category === 'markdown' ||
            activeItem.info.category === 'code' ||
            activeItem.info.category === 'json' ||
            activeItem.info.category === 'svg' ||
            activeItem.info.category === 'docx' ||
            activeItem.info.category === 'pptx' ||
            activeItem.info.category === 'rtf') && (
            <div className="space-y-4">
              {/* Safe SVG Sandboxed Preview */}
              {activeItem.info.category === 'svg' && activeItem.objectUrl && (
                <div className="rounded-2xl bg-white dark:bg-[#070B14] border border-slate-900/10 dark:border-white/10 p-4 flex flex-col items-center justify-center gap-2">
                  <img
                    src={activeItem.objectUrl}
                    alt={`Sandboxed preview of ${activeItem.fileName}`}
                    className="max-h-[240px] max-w-full object-contain"
                  />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Rendered via sandboxed &lt;img&gt; only — embedded SVG scripts are never executed.
                  </p>
                </div>
              )}

              {/* JSON Quick Actions */}
              {activeItem.info.category === 'json' && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (jsonValidation?.ok && jsonValidation.output) {
                          updateActiveItem((it) => ({
                            ...it,
                            workingText: jsonValidation.output,
                          }));
                          setStatusMsg(`Formatted JSON with ${jsonIndent}-space indentation.`);
                        }
                      }}
                      disabled={!jsonValidation?.ok}
                      className="min-h-[36px] px-3 rounded-lg surface-interactive bg-white dark:bg-[#090E1C] border border-slate-900/10 dark:border-white/10 font-semibold cursor-pointer disabled:opacity-40"
                    >
                      Pretty Format ({jsonIndent}sp)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = processJson(activeItem.workingText ?? '', {
                          mode: 'minify',
                          indent: 2,
                          sortKeys: jsonSortKeys,
                        });
                        if (res.ok && res.output) {
                          updateActiveItem((it) => ({ ...it, workingText: res.output }));
                          setStatusMsg('Minified JSON.');
                        }
                      }}
                      disabled={!jsonValidation?.ok}
                      className="min-h-[36px] px-3 rounded-lg surface-interactive bg-white dark:bg-[#090E1C] border border-slate-900/10 dark:border-white/10 font-semibold cursor-pointer disabled:opacity-40"
                    >
                      Minify
                    </button>
                    <button
                      type="button"
                      onClick={() => setJsonIndent((n) => (n === 2 ? 4 : 2))}
                      className="min-h-[36px] px-2.5 rounded-lg bg-white dark:bg-[#090E1C] border border-slate-900/10 dark:border-white/10 font-mono cursor-pointer"
                    >
                      Indent: {jsonIndent}
                    </button>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={jsonSortKeys}
                        onChange={(e) => setJsonSortKeys(e.target.checked)}
                        className="w-4 h-4 rounded"
                      />
                      <span>Sort keys</span>
                    </label>
                  </div>

                  {jsonValidation && (
                    <span
                      className={`font-semibold ${
                        jsonValidation.ok
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {jsonValidation.ok && jsonValidation.stats
                        ? `Valid JSON · ${jsonValidation.stats.keyCount} keys · depth ${jsonValidation.stats.maxDepth}`
                        : `Invalid JSON: ${jsonValidation.error}`}
                    </span>
                  )}
                </div>
              )}

              {/* Editor Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={activeItem.workingText === activeItem.originalText}
                    onClick={() => {
                      updateActiveItem((it) => ({
                        ...it,
                        workingText: it.originalText ?? '',
                      }));
                      setStatusMsg('Restored untouched original file content.');
                    }}
                    className="min-h-[36px] px-3 rounded-lg bg-white dark:bg-[#090E1C] border border-slate-900/10 dark:border-white/10 inline-flex items-center gap-1.5 font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Restore Original</span>
                  </button>

                  <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wrapLines}
                      onChange={(e) => setWrapLines(e.target.checked)}
                      className="w-4 h-4 rounded"
                    />
                    <span>Wrap lines</span>
                  </label>
                </div>

                {textMetrics && (
                  <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    {textMetrics.lines} lines · {textMetrics.words} words · {textMetrics.characters} chars
                  </span>
                )}
              </div>

              <textarea
                aria-label={`Editor for ${activeItem.fileName}`}
                rows={12}
                spellCheck={activeItem.info.category === 'text' || activeItem.info.category === 'markdown'}
                wrap={wrapLines ? 'soft' : 'off'}
                value={activeItem.workingText ?? ''}
                onChange={(e) =>
                  updateActiveItem((it) => ({ ...it, workingText: e.target.value }))
                }
                className="w-full rounded-[16px] p-4 font-mono text-xs sm:text-sm leading-relaxed bg-white dark:bg-[#090E1C] text-[#0A1124] dark:text-slate-100 border border-slate-900/12 dark:border-white/14 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              />

              {/* Quick Find & Replace */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={findTerm}
                  onChange={(e) => setFindTerm(e.target.value)}
                  placeholder="Find text…"
                  aria-label="Find text in file"
                  className="sm:col-span-5 min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#090E1C] border border-slate-900/12 dark:border-white/12 text-xs sm:text-sm"
                />
                <input
                  type="text"
                  value={replaceTerm}
                  onChange={(e) => setReplaceTerm(e.target.value)}
                  placeholder="Replace with…"
                  aria-label="Replace text in file"
                  className="sm:col-span-5 min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#090E1C] border border-slate-900/12 dark:border-white/12 text-xs sm:text-sm"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  className="sm:col-span-2 min-h-[40px]"
                  disabled={!findTerm}
                  onClick={() => {
                    const res = findAndReplaceText(
                      activeItem.workingText ?? '',
                      findTerm,
                      replaceTerm,
                      false
                    );
                    updateActiveItem((it) => ({ ...it, workingText: res.output }));
                    setStatusMsg(`Replaced ${res.replacements} matches locally.`);
                  }}
                >
                  Replace
                </Button>
              </div>

              {/* Clean Separate Export Row */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-900/8 dark:border-white/8">
                <div className="flex-1 min-w-[200px]">
                  <label htmlFor="uvora-export-name" className="sr-only">
                    Export filename
                  </label>
                  <input
                    id="uvora-export-name"
                    type="text"
                    value={exportFilenameInput}
                    onChange={(e) => setExportFilenameInput(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#090E1C] border border-slate-900/12 dark:border-white/12 font-mono text-xs"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="min-h-[40px]"
                    onClick={async () => {
                      const res = await copyTextSafely(activeItem.workingText ?? '');
                      if (res.ok) {
                        setCopyState('copied');
                        window.setTimeout(() => setCopyState('idle'), 1800);
                      }
                    }}
                  >
                    {copyState === 'copied' ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </Button>

                  {(activeItem.info.category === 'docx' ||
                    activeItem.info.category === 'pptx' ||
                    activeItem.info.category === 'rtf') && (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="min-h-[40px]"
                      onClick={() => handleExportText('txt')}
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Export .txt</span>
                    </Button>
                  )}

                  <Button
                    variant="primary"
                    size="sm"
                    className="min-h-[40px]"
                    onClick={() => handleExportText()}
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Download Copy</span>
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* 2. CSV & XLSX INTERACTIVE SPREADSHEET EDITOR */}
          {(activeItem.info.category === 'csv' || activeItem.info.category === 'xlsx') &&
            activeItem.table && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={tableFilter}
                      onChange={(e) => setTableFilter(e.target.value)}
                      placeholder="Filter rows…"
                      aria-label="Filter table rows"
                      className="min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#090E1C] border border-slate-900/12 dark:border-white/12 text-xs"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        updateActiveItem((it) => {
                          if (!it.table) return it;
                          return {
                            ...it,
                            table: {
                              ...it.table,
                              rows: [...it.table.rows, it.table.headers.map(() => '')],
                            },
                          };
                        })
                      }
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add Row</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        updateActiveItem((it) => {
                          if (!it.table) return it;
                          return {
                            ...it,
                            table: {
                              headers: [
                                ...it.table.headers,
                                `Column ${it.table.headers.length + 1}`,
                              ],
                              rows: it.table.rows.map((r) => [...r, '']),
                            },
                          };
                        })
                      }
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add Column</span>
                    </Button>
                  </div>

                  <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    {activeItem.table.rows.length} rows × {activeItem.table.headers.length} cols
                  </span>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-900/10 dark:border-white/10 bg-white dark:bg-[#090E1C] max-h-[380px] overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-100 dark:bg-[#11192E] border-b border-slate-900/10 dark:border-white/10">
                      <tr>
                        <th className="px-2.5 py-2 font-mono text-[10px] text-slate-400 w-10">#</th>
                        {activeItem.table.headers.map((header, colIdx) => (
                          <th key={colIdx} className="p-1.5 min-w-[130px]">
                            <input
                              type="text"
                              value={header}
                              aria-label={`Column ${colIdx + 1} header`}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateActiveItem((it) => {
                                  if (!it.table) return it;
                                  const nextHeaders = [...it.table.headers];
                                  nextHeaders[colIdx] = val;
                                  return {
                                    ...it,
                                    table: { ...it.table, headers: nextHeaders },
                                  };
                                });
                              }}
                              className="w-full px-2 py-1 rounded-md bg-transparent font-semibold text-[#0A1124] dark:text-white focus:bg-white dark:focus:bg-[#090E1C] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
                            />
                          </th>
                        ))}
                        <th className="w-10" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900/8 dark:divide-white/8">
                      {filteredTableRows.map(({ cells, rowIdx }) => (
                        <tr key={rowIdx}>
                          <td className="px-2.5 py-1.5 font-mono text-[10px] tabular-nums text-slate-400">
                            {rowIdx + 1}
                          </td>
                          {cells.map((cell, colIdx) => (
                            <td key={colIdx} className="p-1">
                              <input
                                type="text"
                                value={cell}
                                aria-label={`Row ${rowIdx + 1} column ${colIdx + 1}`}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  updateActiveItem((it) => {
                                    if (!it.table) return it;
                                    const nextRows = it.table.rows.map((r, rI) =>
                                      rI === rowIdx
                                        ? r.map((c, cI) => (cI === colIdx ? val : c))
                                        : r
                                    );
                                    return {
                                      ...it,
                                      table: { ...it.table, rows: nextRows },
                                    };
                                  });
                                }}
                                className="w-full px-2 py-1.5 rounded-md bg-transparent text-slate-800 dark:text-slate-200 focus:bg-slate-50 dark:focus:bg-[#11192E] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
                              />
                            </td>
                          ))}
                          <td className="p-1 text-center">
                            <button
                              type="button"
                              aria-label={`Delete row ${rowIdx + 1}`}
                              onClick={() =>
                                updateActiveItem((it) => {
                                  if (!it.table) return it;
                                  return {
                                    ...it,
                                    table: {
                                      ...it.table,
                                      rows: it.table.rows.filter((_, idx) => idx !== rowIdx),
                                    },
                                  };
                                })
                              }
                              className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-900/8 dark:border-white/8">
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveItem((it) => ({
                        ...it,
                        table: it.originalTable
                          ? {
                              headers: [...it.originalTable.headers],
                              rows: it.originalTable.rows.map((r) => [...r]),
                            }
                          : it.table,
                      }))
                    }
                    className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                  >
                    Reset Table to Original
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleExportTable('json')}
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Export JSON</span>
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleExportTable('csv')}
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Export CSV</span>
                    </Button>
                  </div>
                </div>
              </div>
            )}

          {/* 3. RASTER IMAGE STUDIO (CANVAS RESIZE, ROTATE, FLIP, CROP, FORMAT, QUALITY) */}
          {activeItem.info.category === 'image' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 rounded-2xl bg-slate-900/[0.06] dark:bg-[#060A14] border border-slate-900/10 dark:border-white/10 p-4 flex flex-col items-center justify-center min-h-[260px]">
                <canvas
                  ref={canvasRef}
                  className="max-w-full max-h-[340px] rounded-xl object-contain shadow-sm"
                />
                {imgNatural.w > 0 && (
                  <p className="mt-3 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                    Original: {imgNatural.w}×{imgNatural.h}px · Output: {canvasRef.current?.width ?? imgWidth}×{canvasRef.current?.height ?? imgHeight}px
                    {imgPreviewBytes !== null ? ` · Est. ${formatFileBytes(imgPreviewBytes)}` : ''}
                  </p>
                )}
              </div>

              <div className="lg:col-span-5 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="uvora-img-w" className="block font-semibold mb-1">
                      Width (px)
                    </label>
                    <input
                      id="uvora-img-w"
                      type="number"
                      min={16}
                      max={4096}
                      value={imgWidth || ''}
                      onChange={(e) => {
                        const nextW = Number(e.target.value);
                        setImgWidth(nextW);
                        if (imgLockAspect && imgNatural.w > 0 && nextW > 0) {
                          setImgHeight(Math.round((nextW * imgNatural.h) / imgNatural.w));
                        }
                      }}
                      className="w-full min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-[#090E1C] border border-slate-900/12 dark:border-white/12 font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="uvora-img-h" className="block font-semibold mb-1">
                      Height (px)
                    </label>
                    <input
                      id="uvora-img-h"
                      type="number"
                      min={16}
                      max={4096}
                      value={imgHeight || ''}
                      onChange={(e) => {
                        const nextH = Number(e.target.value);
                        setImgHeight(nextH);
                        if (imgLockAspect && imgNatural.h > 0 && nextH > 0) {
                          setImgWidth(Math.round((nextH * imgNatural.w) / imgNatural.h));
                        }
                      }}
                      className="w-full min-h-[38px] px-2.5 rounded-xl bg-white dark:bg-[#090E1C] border border-slate-900/12 dark:border-white/12 font-mono"
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={imgLockAspect}
                    onChange={(e) => setImgLockAspect(e.target.checked)}
                    className="w-4 h-4 rounded"
                  />
                  <span>Lock aspect ratio</span>
                </label>

                <div className="space-y-1.5">
                  <p className="font-semibold">Orientation</p>
                  <div className="grid grid-cols-4 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setImgRotation((r) => (((r + 270) % 360) as 0 | 90 | 180 | 270))
                      }
                      className="min-h-[38px] rounded-xl bg-white dark:bg-[#090E1C] border border-slate-900/10 dark:border-white/10 inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>-90°</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setImgRotation((r) => (((r + 90) % 360) as 0 | 90 | 180 | 270))
                      }
                      className="min-h-[38px] rounded-xl bg-white dark:bg-[#090E1C] border border-slate-900/10 dark:border-white/10 inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>+90°</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setImgFlipH((f) => !f)}
                      className={`min-h-[38px] rounded-xl border inline-flex items-center justify-center gap-1 cursor-pointer ${
                        imgFlipH
                          ? 'uv-accent-bg border-transparent'
                          : 'bg-white dark:bg-[#090E1C] border-slate-900/10 dark:border-white/10'
                      }`}
                    >
                      <FlipHorizontal2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Flip H</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setImgFlipV((f) => !f)}
                      className={`min-h-[38px] rounded-xl border inline-flex items-center justify-center gap-1 cursor-pointer ${
                        imgFlipV
                          ? 'uv-accent-bg border-transparent'
                          : 'bg-white dark:bg-[#090E1C] border-slate-900/10 dark:border-white/10'
                      }`}
                    >
                      <FlipVertical2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Flip V</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="font-semibold">Center Aspect Crop</p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['original', '1:1', '16:9', '4:3'] as const).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setImgCrop(preset)}
                        className={`min-h-[36px] rounded-xl border font-semibold capitalize cursor-pointer ${
                          imgCrop === preset
                            ? 'uv-accent-bg border-transparent'
                            : 'bg-white dark:bg-[#090E1C] border-slate-900/10 dark:border-white/10'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="font-semibold">Export Format</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'image/png', label: 'PNG' },
                        { id: 'image/jpeg', label: 'JPEG' },
                        { id: 'image/webp', label: 'WEBP' },
                      ] as const
                    ).map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setImgFormat(fmt.id)}
                        className={`min-h-[36px] rounded-xl border font-semibold cursor-pointer ${
                          imgFormat === fmt.id
                            ? 'uv-accent-bg border-transparent'
                            : 'bg-white dark:bg-[#090E1C] border-slate-900/10 dark:border-white/10'
                        }`}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {imgFormat !== 'image/png' && (
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <label htmlFor="uvora-img-q" className="font-semibold">
                        Compression Quality
                      </label>
                      <span className="font-mono tabular-nums">{imgQuality}%</span>
                    </div>
                    <input
                      id="uvora-img-q"
                      type="range"
                      min={50}
                      max={100}
                      value={imgQuality}
                      onChange={(e) => setImgQuality(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                )}

                <Button
                  variant="primary"
                  size="md"
                  className="w-full min-h-[44px]"
                  onClick={handleExportImage}
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Export Separate Image</span>
                </Button>
              </div>
            </div>
          )}

          {/* 4. PDF STUDIO (INSPECT, SPLIT/EXTRACT, ROTATE, MERGE, PAGE NUMBERS, WATERMARK) */}
          {activeItem.info.category === 'pdf' && activeItem.pdfSummary && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-6 space-y-3">
                <div className="rounded-xl bg-white dark:bg-[#090E1C] p-3.5 border border-slate-900/10 dark:border-white/10 space-y-1 text-xs">
                  <p className="font-semibold text-[#0A1124] dark:text-white">
                    {activeItem.pdfSummary.pageCount}{' '}
                    {activeItem.pdfSummary.pageCount === 1 ? 'Page' : 'Pages'} Detected
                    {activeItem.pdfSummary.title ? ` · ${activeItem.pdfSummary.title}` : ''}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    First page: {activeItem.pdfSummary.pages[0]?.widthPt ?? 0} ×{' '}
                    {activeItem.pdfSummary.pages[0]?.heightPt ?? 0} pt (rotation{' '}
                    {activeItem.pdfSummary.pages[0]?.rotation ?? 0}°)
                  </p>
                </div>

                {activeItem.objectUrl && (
                  <div className="rounded-2xl overflow-hidden border border-slate-900/10 dark:border-white/10 bg-white dark:bg-[#060A14]">
                    <iframe
                      title={`Preview of ${activeItem.fileName}`}
                      src={activeItem.objectUrl}
                      className="w-full h-[300px]"
                    />
                    <p className="px-3 py-2 text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-900/8 dark:border-white/8">
                      Some mobile browsers hide embedded PDF frames — all page inspection and export operations still run locally.
                    </p>
                  </div>
                )}
              </div>

              <div className="lg:col-span-6 space-y-4 text-xs">
                <div>
                  <label htmlFor="uvora-pdf-range" className="block font-semibold mb-1">
                    Extract / Split Page Range (1–{activeItem.pdfSummary.pageCount})
                  </label>
                  <input
                    id="uvora-pdf-range"
                    type="text"
                    value={pdfRangeExpr}
                    onChange={(e) => setPdfRangeExpr(e.target.value)}
                    placeholder={`e.g. 1-${activeItem.pdfSummary.pageCount} or 1, 3-4`}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#090E1C] border border-slate-900/12 dark:border-white/12 font-mono"
                  />
                </div>

                <div>
                  <p className="font-semibold mb-1.5">Rotate Output Pages</p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([0, 90, 180, 270] as const).map((deg) => (
                      <button
                        key={deg}
                        type="button"
                        onClick={() => setPdfRotate(deg)}
                        className={`min-h-[36px] rounded-xl border font-mono font-semibold cursor-pointer ${
                          pdfRotate === deg
                            ? 'uv-accent-bg border-transparent'
                            : 'bg-white dark:bg-[#090E1C] border-slate-900/10 dark:border-white/10'
                        }`}
                      >
                        {deg}°
                      </button>
                    ))}
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pdfPageNumbers}
                    onChange={(e) => setPdfPageNumbers(e.target.checked)}
                    className="w-4 h-4 rounded"
                  />
                  <span>Stamp bottom-center page numbers (1 / N)</span>
                </label>

                <div>
                  <label htmlFor="uvora-pdf-watermark" className="block font-semibold mb-1">
                    Optional Diagonal Watermark Text
                  </label>
                  <input
                    id="uvora-pdf-watermark"
                    type="text"
                    value={pdfWatermark}
                    onChange={(e) => setPdfWatermark(e.target.value)}
                    placeholder="e.g. DRAFT or CONFIDENTIAL"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#090E1C] border border-slate-900/12 dark:border-white/12"
                  />
                </div>

                {otherPdfItems.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="font-semibold inline-flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Append Additional Open PDFs (Merge)</span>
                    </p>
                    <div className="space-y-1">
                      {otherPdfItems.map((other) => {
                        const checked = pdfMergeIds.includes(other.id);
                        return (
                          <label
                            key={other.id}
                            className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-[#090E1C] border border-slate-900/8 dark:border-white/8 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setPdfMergeIds((prev) =>
                                  checked
                                    ? prev.filter((id) => id !== other.id)
                                    : [...prev, other.id]
                                )
                              }
                              className="w-4 h-4 rounded"
                            />
                            <span className="truncate flex-1 font-medium">{other.fileName}</span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {other.pdfSummary?.pageCount ?? 0}p
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                <Button
                  variant="primary"
                  size="md"
                  disabled={isBusy}
                  onClick={() => void handleExportPdf()}
                  className="w-full min-h-[44px]"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>{isBusy ? 'Building PDF…' : 'Export New PDF Copy'}</span>
                </Button>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Honest PDF scope: Supports local page inspection, range extraction/splitting, rotation, merging multiple PDFs, page numbering, and text watermarking. Arbitrary inline paragraph reflow inside existing PDFs is intentionally not claimed.
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Clear Supported Format Capability Matrix when Empty */
        <div className="rounded-[20px] surface-subtle p-5 space-y-3">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 uv-accent-text shrink-0" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
              What You Can Do Locally in UVORA File Workspace
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SUPPORTED_FORMAT_GROUPS.map((group) => (
              <div
                key={group.group}
                className="rounded-xl bg-white/75 dark:bg-[#090E1C]/60 p-3.5 border border-slate-900/8 dark:border-white/8 space-y-1"
              >
                <p className="text-xs font-bold text-[#0A1124] dark:text-white">{group.group}</p>
                <p className="font-mono text-[11px] uv-accent-text">{group.formats}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {group.capability}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
