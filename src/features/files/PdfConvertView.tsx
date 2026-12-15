import {
  ArrowDown,
  ArrowUp,
  Download,
  FileCode2,
  FileImage,
  FileText,
  Image as ImageIcon,
  RotateCw,
  Trash2,
} from 'lucide-react';
import {
  type ChangeEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ExportActionBar,
  FileDropzoneIntake,
  FileErrorAlert,
  TaskProgressBanner,
} from '../../components/files/shared';
import { Button } from '../../components/ui/Button';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import {
  ObjectUrlRegistry,
  type StructuredFileError,
  buildExportFilename,
  createStructuredFileError,
  exportSingleBlob,
  formatFileBytes,
  getDeviceFileLimits,
  getFileProductCapability,
  inspectMagicBytesSync,
  normalizeUnknownFileError,
  useFileTask,
} from '../../lib/files/core';
import {
  type ImageToPdfInputItem,
  type ImagesToPdfMargin,
  type ImagesToPdfOrientation,
  type ImagesToPdfPageSize,
  type ImagesToPdfResult,
  MAX_IMAGES_TO_PDF_COUNT,
  MAX_TEXT_TO_PDF_BYTES,
  type PdfImageExportFormat,
  type PdfImageExportScale,
  type PdfToImagesResult,
  type TextToPdfMargin,
  type TextToPdfMode,
  type TextToPdfPageSize,
  type TextToPdfResult,
  getPdfToImagesPageCap,
  imagesToPdf,
  pdfPagesToImages,
  reorderImageQueue,
  textMarkdownToPdf,
  validateAndReadImageFilesPreRead,
  validateTextFilePreRead,
} from '../../lib/files/engines/pdfConvertEngine';
import {
  loadPdfDocumentSession,
  validatePdfInputPreRead,
} from '../../lib/files/engines/pdfDocumentEngine';
import {
  type PdfQuarterRotation,
  normalizeQuarterRotation,
} from '../../lib/files/engines/pdfGeometryEngine';
import { LOCAL_NOTO_SANS_LICENSE_URL } from '../../lib/files/engines/pdfUnicodeFont';

type ConvertStudioMode = 'pdf-to-images' | 'images-to-pdf' | 'text-to-pdf';

interface QueuedImageCard extends ImageToPdfInputItem {
  format: 'png' | 'jpeg' | 'webp';
  previewUrl: string;
  rotation: PdfQuarterRotation;
}

interface LoadedConvertPdf {
  fileName: string;
  bytes: Uint8Array;
  pageCount: number;
}

let convertImgUid = 0;
function nextImageId(): string {
  convertImgUid += 1;
  return `img-${Date.now()}-${convertImgUid}`;
}

const SAMPLE_UNICODE_MARKDOWN = `# UVORA Browser-Local Report

This PDF was generated 100% locally using **Noto Sans Regular** (subset embedded).

## Multilingual & Currency Verification
- Accented Latin: Café, naïve, über, señor, façade
- Latin-Extended: Łódź, Gdańsk, Kraków
- Currencies: €49.90, ₹1,250.00, £32.00, $99.00
- Greek: Αθήνα, Ωμέγα, βήτα
- Cyrillic: Привет мир, локальный PDF

> Original text stays in your browser RAM and is never sent to any remote server.

### Notes
1. Clean headings, paragraphs, lists, quotes, and code blocks paginate automatically.
2. Unsupported scripts (such as CJK, Devanagari, Arabic, or emoji) trigger a clear error rather than being silently stripped.
`;

async function buildSampleThreePagePdf(): Promise<{ bytes: Uint8Array; fileName: string }> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const body = await doc.embedFont(StandardFonts.Helvetica);

  const accents = [
    rgb(0.15, 0.39, 0.92),
    rgb(0.02, 0.59, 0.65),
    rgb(0.06, 0.63, 0.45),
  ];

  for (let i = 0; i < 3; i += 1) {
    const page = doc.addPage([595.28, 841.89]);
    page.drawRectangle({
      x: 42,
      y: 720,
      width: 511,
      height: 76,
      color: accents[i],
    });
    page.drawText(`UVORA Sample PDF — Page ${i + 1} of 3`, {
      x: 62,
      y: 752,
      size: 20,
      font,
      color: rgb(1, 1, 1),
    });
    page.drawText(
      `Local rasterization verification sheet #${i + 1}. Export as PNG or JPEG at 1x, 1.5x, or 2x.`,
      {
        x: 48,
        y: 660,
        size: 12,
        font: body,
        color: rgb(0.15, 0.2, 0.3),
      }
    );
  }

  const bytes = await doc.save();
  return { bytes, fileName: 'uvora-convert-sample-3pages.pdf' };
}

async function buildSampleImageBlobs(): Promise<Array<{ fileName: string; bytes: Uint8Array }>> {
  if (typeof document === 'undefined') return [];
  const specs = [
    { fileName: 'sample-slide-01.png', bg: '#1D4ED8', title: 'Sample Photo 1', sub: 'Portrait / A4 Test' },
    { fileName: 'sample-slide-02.png', bg: '#0F766E', title: 'Sample Photo 2', sub: 'Reorder & Rotate Test' },
  ];
  const outputs: Array<{ fileName: string; bytes: Uint8Array }> = [];

  for (const spec of specs) {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = spec.bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(spec.title, 44, 190);
      ctx.font = '20px sans-serif';
      ctx.fillText(spec.sub, 44, 236);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      canvas.width = 0;
      canvas.height = 0;
      if (blob) {
        outputs.push({
          fileName: spec.fileName,
          bytes: new Uint8Array(await blob.arrayBuffer()),
        });
      }
    }
  }
  return outputs;
}

export function PdfConvertView() {
  const capability = useMemo(() => getFileProductCapability('file-pdf-convert'), []);
  const limits = useMemo(() => getDeviceFileLimits(), []);

  const [mode, setMode] = useState<ConvertStudioMode>('pdf-to-images');

  // Managed Blob URL registries (always revoked on clear/unmount)
  const imageQueueUrlRegRef = useRef<ObjectUrlRegistry | null>(null);
  const renderedPreviewUrlRegRef = useRef<ObjectUrlRegistry | null>(null);
  if (!imageQueueUrlRegRef.current) imageQueueUrlRegRef.current = new ObjectUrlRegistry();
  if (!renderedPreviewUrlRegRef.current) renderedPreviewUrlRegRef.current = new ObjectUrlRegistry();

  useEffect(() => {
    const qReg = imageQueueUrlRegRef.current;
    const rReg = renderedPreviewUrlRegRef.current;
    return () => {
      qReg?.revokeAll();
      rReg?.revokeAll();
    };
  }, []);

  // --- Mode 1: PDF -> Images state ---
  const [sourcePdf, setSourcePdf] = useState<LoadedConvertPdf | null>(null);
  const [pdfLoadError, setPdfLoadError] = useState<StructuredFileError | null>(null);
  const [imgFormat, setImgFormat] = useState<PdfImageExportFormat>('png');
  const [imgScale, setImgScale] = useState<PdfImageExportScale>(1.5);
  const [jpegQuality, setJpegQuality] = useState(0.88);
  const [pageRangeExpr, setPageRangeExpr] = useState('');
  const [pdfExportFilename, setPdfExportFilename] = useState('pages-png.zip');
  const [renderedPreviewUrls, setRenderedPreviewUrls] = useState<string[]>([]);
  const pdfToImagesTask = useFileTask<PdfToImagesResult>();

  const pdfIntakePolicy = useMemo(
    () => ({
      toolId: capability.id,
      acceptAttribute: '.pdf,application/pdf',
      allowedFormats: ['pdf' as const],
      maxFiles: 1,
      maxSingleFileBytes: limits.standardHardLimitBytes,
      maxTotalBatchBytes: limits.standardHardLimitBytes,
      softWarningBytes: limits.softWarningBytes,
      requireMagicByteMatch: true,
    }),
    [capability.id, limits]
  );

  // --- Mode 2: Images -> PDF state ---
  const [imageQueue, setImageQueue] = useState<QueuedImageCard[]>([]);
  const [imageQueueError, setImageQueueError] = useState<StructuredFileError | null>(null);
  const [imgPageSize, setImgPageSize] = useState<ImagesToPdfPageSize>('a4');
  const [imgOrientation, setImgOrientation] = useState<ImagesToPdfOrientation>('auto');
  const [imgMargin, setImgMargin] = useState<ImagesToPdfMargin>('standard');
  const [imagesPdfFilename, setImagesPdfFilename] = useState('images-combined.pdf');
  const imagesToPdfTask = useFileTask<ImagesToPdfResult>();

  const imageIntakePolicy = useMemo(
    () => ({
      toolId: capability.id,
      acceptAttribute: '.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp',
      allowedFormats: ['png' as const, 'jpeg' as const, 'webp' as const],
      maxFiles: MAX_IMAGES_TO_PDF_COUNT,
      maxSingleFileBytes: limits.standardHardLimitBytes,
      maxTotalBatchBytes: limits.totalBatchLimitBytes,
      softWarningBytes: limits.softWarningBytes,
      requireMagicByteMatch: true,
    }),
    [capability.id, limits]
  );

  // --- Mode 3: Text/Markdown -> PDF state ---
  const [docText, setDocText] = useState('');
  const [textMode, setTextMode] = useState<TextToPdfMode>('markdown');
  const [textPageSize, setTextPageSize] = useState<TextToPdfPageSize>('a4');
  const [textMargin, setTextMargin] = useState<TextToPdfMargin>('standard');
  const [textFontSize, setTextFontSize] = useState(11);
  const [textTitle, setTextTitle] = useState('');
  const [textPageNumbers, setTextPageNumbers] = useState(true);
  const [textPdfFilename, setTextPdfFilename] = useState('document.pdf');
  const [textLoadError, setTextLoadError] = useState<StructuredFileError | null>(null);
  const textFileInputRef = useRef<HTMLInputElement | null>(null);
  const textToPdfTask = useFileTask<TextToPdfResult>();

  // --- Mode 1 Handlers ---
  const loadConvertPdfBytes = useCallback(
    async (bytes: Uint8Array, fileName: string) => {
      setPdfLoadError(null);
      pdfToImagesTask.reset();
      renderedPreviewUrlRegRef.current?.revokeAll();
      setRenderedPreviewUrls([]);

      try {
        await validatePdfInputPreRead(bytes, fileName, limits);
        const handle = await loadPdfDocumentSession(bytes, { fileName, limits });
        const pageCount = handle.pageCount;
        await handle.destroy();

        setSourcePdf({ fileName, bytes, pageCount });
        setPageRangeExpr('');
        setPdfExportFilename(
          buildExportFilename(
            fileName,
            pageCount > 1 ? `pages-${imgFormat}` : 'page-001',
            pageCount > 1 ? 'zip' : imgFormat === 'jpeg' ? 'jpg' : 'png'
          )
        );
      } catch (err) {
        setPdfLoadError(normalizeUnknownFileError(err));
      }
    },
    [imgFormat, limits, pdfToImagesTask]
  );

  const handlePdfSelected = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      await loadConvertPdfBytes(bytes, file.name);
    } catch (err) {
      setPdfLoadError(normalizeUnknownFileError(err));
    }
  };

  const handleLoadSamplePdf = async () => {
    try {
      const sample = await buildSampleThreePagePdf();
      await loadConvertPdfBytes(sample.bytes, sample.fileName);
    } catch (err) {
      setPdfLoadError(normalizeUnknownFileError(err));
    }
  };

  const handleRunPdfToImages = async () => {
    if (!sourcePdf) return;
    renderedPreviewUrlRegRef.current?.revokeAll();
    setRenderedPreviewUrls([]);

    const snapshot = await pdfToImagesTask.run(
      async (ctx) => {
        return pdfPagesToImages({
          sourceBytes: sourcePdf.bytes,
          sourceFileName: sourcePdf.fileName,
          format: imgFormat,
          scale: imgScale,
          jpegQuality,
          pageRangeExpression: pageRangeExpr,
          limits,
          signal: ctx.signal,
          onProgress: ctx.reportProgress,
        });
      },
      'Preparing PDF rasterization…'
    );

    if (snapshot.phase === 'succeeded' && snapshot.result) {
      const reg = renderedPreviewUrlRegRef.current!;
      const urls = snapshot.result.images.map((item) => reg.create(item.blob));
      setRenderedPreviewUrls(urls);
      setPdfExportFilename(snapshot.result.summary.fileName);
    }
  };

  // --- Mode 2 Handlers ---
  const appendImageBytesList = useCallback(
    (
      entries: Array<{ fileName: string; bytes: Uint8Array }>,
      preReadError: StructuredFileError | null = null
    ) => {
      setImageQueueError(preReadError);
      imagesToPdfTask.reset();
      if (entries.length === 0) return;
      const reg = imageQueueUrlRegRef.current!;

      setImageQueue((prev) => {
        const next = [...prev];
        for (const entry of entries) {
          if (next.length >= MAX_IMAGES_TO_PDF_COUNT) {
            setImageQueueError(
              createStructuredFileError(
                'BATCH_LIMIT_EXCEEDED',
                `Up to ${MAX_IMAGES_TO_PDF_COUNT} images can be combined in one batch.`
              )
            );
            break;
          }
          const magic = inspectMagicBytesSync(entry.bytes, entry.fileName);
          if (
            magic.detectedFormat !== 'png' &&
            magic.detectedFormat !== 'jpeg' &&
            magic.detectedFormat !== 'webp'
          ) {
            setImageQueueError({
              code: 'UNSUPPORTED_FORMAT',
              title: 'Unsupported image format',
              detail: `"${entry.fileName}" is not a valid PNG, JPEG, or WebP file (detected: ${magic.detectedFormat}).`,
              recoveryHint: 'Select valid PNG, JPEG, or WebP images only.',
            });
            continue;
          }
          const mime =
            magic.detectedFormat === 'png'
              ? 'image/png'
              : magic.detectedFormat === 'jpeg'
                ? 'image/jpeg'
                : 'image/webp';
          const copyBuf = entry.bytes.buffer.slice(
            entry.bytes.byteOffset,
            entry.bytes.byteOffset + entry.bytes.byteLength
          ) as ArrayBuffer;
          const previewUrl = reg.create(new Blob([copyBuf], { type: mime }));
          next.push({
            id: nextImageId(),
            fileName: entry.fileName,
            bytes: entry.bytes,
            format: magic.detectedFormat,
            previewUrl,
            rotation: 0,
          });
        }
        return next;
      });
    },
    [imagesToPdfTask]
  );

  const handleImagesSelected = async (files: File[]) => {
    try {
      const existingBytes = imageQueue.reduce((sum, item) => sum + item.bytes.byteLength, 0);
      const { loaded, rejectedError } = await validateAndReadImageFilesPreRead(files, {
        existingCount: imageQueue.length,
        existingTotalBytes: existingBytes,
        limits,
      });
      appendImageBytesList(loaded, rejectedError);
    } catch (err) {
      setImageQueueError(normalizeUnknownFileError(err));
    }
  };

  const handleLoadSampleImages = async () => {
    const samples = await buildSampleImageBlobs();
    appendImageBytesList(samples);
  };

  const handleRemoveQueuedImage = (id: string) => {
    setImageQueue((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        imageQueueUrlRegRef.current?.revoke(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
    imagesToPdfTask.reset();
  };

  const handleClearImageQueue = () => {
    imageQueueUrlRegRef.current?.revokeAll();
    setImageQueue([]);
    setImageQueueError(null);
    imagesToPdfTask.reset();
  };

  const handleRunImagesToPdf = async (sanitizedName: string) => {
    if (imageQueue.length === 0) return;
    const snapshot = await imagesToPdfTask.run(
      async (ctx) => {
        return imagesToPdf({
          images: imageQueue,
          pageSize: imgPageSize,
          orientation: imgOrientation,
          margin: imgMargin,
          outputFileName: sanitizedName,
          limits,
          signal: ctx.signal,
          onProgress: ctx.reportProgress,
        });
      },
      'Building PDF from images…'
    );

    if (snapshot.phase === 'succeeded' && snapshot.result) {
      exportSingleBlob(snapshot.result.blob, snapshot.result.summary.fileName, {
        sourceBytes: snapshot.result.sourceTotalBytes,
        lossyNotice: snapshot.result.summary.lossyNotice,
      });
    }
  };

  // --- Mode 3 Handlers ---
  const handleLoadTextFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const preReadError = validateTextFilePreRead(file);
    if (preReadError) {
      setTextLoadError(preReadError);
      return;
    }
    try {
      const content = await file.text();
      setTextLoadError(null);
      setDocText(content);
      setTextMode(file.name.toLowerCase().endsWith('.md') ? 'markdown' : 'plain');
      setTextPdfFilename(buildExportFilename(file.name, 'pdf', 'pdf'));
      textToPdfTask.reset();
    } catch (err) {
      setTextLoadError(normalizeUnknownFileError(err));
    }
  };

  const handleRunTextToPdf = async (sanitizedName: string) => {
    const snapshot = await textToPdfTask.run(
      async (ctx) => {
        return textMarkdownToPdf({
          text: docText,
          mode: textMode,
          pageSize: textPageSize,
          margin: textMargin,
          fontSizePt: textFontSize,
          documentTitle: textTitle,
          includePageNumbers: textPageNumbers,
          outputFileName: sanitizedName,
          signal: ctx.signal,
          onProgress: ctx.reportProgress,
        });
      },
      'Generating paginated Unicode PDF…'
    );

    if (snapshot.phase === 'succeeded' && snapshot.result) {
      exportSingleBlob(snapshot.result.blob, snapshot.result.summary.fileName, {
        sourceBytes: snapshot.result.summary.sourceBytes,
        lossyNotice: snapshot.result.summary.lossyNotice,
      });
    }
  };

  const activePageCap = getPdfToImagesPageCap(imgScale, limits);
  const textByteSize = useMemo(() => new TextEncoder().encode(docText).byteLength, [docText]);
  const oversizeEditorTextError = useMemo<StructuredFileError | null>(
    () =>
      textByteSize > MAX_TEXT_TO_PDF_BYTES
        ? createStructuredFileError(
            'SIZE_EXCEEDED',
            `Document text (${formatFileBytes(textByteSize)}) exceeds the ${formatFileBytes(MAX_TEXT_TO_PDF_BYTES)} text/Markdown PDF limit.`,
            {
              title: 'Text input exceeds 500 KB limit',
              recoveryHint: `Trim or split the text below ${formatFileBytes(MAX_TEXT_TO_PDF_BYTES)} before generating the PDF.`,
            }
          )
        : null,
    [textByteSize]
  );
  const totalQueuedImageBytes = useMemo(
    () => imageQueue.reduce((sum, item) => sum + item.bytes.byteLength, 0),
    [imageQueue]
  );

  return (
    <div className="space-y-5">
      {/* Conversion Mode Switcher */}
      <div
        role="tablist"
        aria-label="PDF conversion direction"
        className="grid grid-cols-1 sm:grid-cols-3 gap-2"
      >
        {(
          [
            {
              id: 'pdf-to-images',
              label: 'PDF → Images',
              sub: 'Export pages as PNG / JPEG / ZIP',
              icon: FileImage,
            },
            {
              id: 'images-to-pdf',
              label: 'Images → PDF',
              sub: 'Combine PNG / JPG / WebP photos',
              icon: ImageIcon,
            },
            {
              id: 'text-to-pdf',
              label: 'Text / Markdown → PDF',
              sub: 'Paginated UTF-8 printable PDF',
              icon: FileCode2,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const selected = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setMode(tab.id)}
              className={`min-h-[56px] px-4 py-2.5 rounded-[14px] border text-left flex items-center gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                selected
                  ? 'border-[#2563EB] bg-[#2563EB]/10 dark:bg-[#2563EB]/20 text-[#081022] dark:text-white'
                  : 'border-slate-200/90 dark:border-slate-800 bg-white/65 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-[10px] inline-flex items-center justify-center shrink-0 ${
                  selected
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold truncate">{tab.label}</span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {tab.sub}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* MODE 1: PDF -> IMAGES */}
      {mode === 'pdf-to-images' && (
        <div className="space-y-4">
          {!sourcePdf ? (
            <>
              <FileDropzoneIntake
                policy={pdfIntakePolicy}
                title="Drop a PDF to export pages as PNG or JPEG images"
                description={`Pages rasterize strictly one canvas at a time (${limits.tier} cap: up to ${activePageCap} pages at ${imgScale}×).`}
                acceptedFormatsLabel="PDF (.pdf)"
                sampleLabel="Load 3-page sample PDF"
                onFilesSelected={handlePdfSelected}
                onLoadSample={handleLoadSamplePdf}
              />
              {pdfLoadError && (
                <FileErrorAlert error={pdfLoadError} onDismiss={() => setPdfLoadError(null)} />
              )}
            </>
          ) : (
            <div className="space-y-4">
              <SurfaceCard variant="subtle" className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#081022] dark:text-white truncate">
                      {sourcePdf.fileName}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {sourcePdf.pageCount} {sourcePdf.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                      {formatFileBytes(sourcePdf.bytes.byteLength)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSourcePdf(null);
                    pdfToImagesTask.reset();
                    renderedPreviewUrlRegRef.current?.revokeAll();
                    setRenderedPreviewUrls([]);
                  }}
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  Replace PDF
                </Button>
              </SurfaceCard>

              <SurfaceCard variant="solid" className="p-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <label className="space-y-1.5">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">Output Format</span>
                    <select
                      value={imgFormat}
                      onChange={(e) => setImgFormat(e.target.value as PdfImageExportFormat)}
                      className="w-full min-h-[44px] rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3"
                    >
                      <option value="png">PNG (Lossless graphic)</option>
                      <option value="jpeg">JPEG (Smaller file size)</option>
                    </select>
                  </label>

                  <label className="space-y-1.5">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">Resolution Scale</span>
                    <select
                      value={imgScale}
                      onChange={(e) => setImgScale(Number(e.target.value) as PdfImageExportScale)}
                      className="w-full min-h-[44px] rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3"
                    >
                      <option value={1}>1× Standard (faster, up to {limits.maxPdfImageExportPagesStandardDpi} pages)</option>
                      <option value={1.5}>1.5× Crisp (up to {limits.maxPdfImageExportPagesHighDpi} pages)</option>
                      <option value={2}>2× High DPI (up to {limits.maxPdfImageExportPagesHighDpi} pages)</option>
                    </select>
                  </label>

                  <label className="space-y-1.5">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Page Range (optional)
                    </span>
                    <input
                      type="text"
                      value={pageRangeExpr}
                      onChange={(e) => setPageRangeExpr(e.target.value)}
                      placeholder={`All (1-${sourcePdf.pageCount}) or e.g. 1-3, 5`}
                      className="w-full min-h-[44px] rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3"
                    />
                  </label>

                  {imgFormat === 'jpeg' && (
                    <label className="space-y-1.5">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        JPEG Quality ({Math.round(jpegQuality * 100)}%)
                      </span>
                      <input
                        type="range"
                        min={0.55}
                        max={0.96}
                        step={0.03}
                        value={jpegQuality}
                        onChange={(e) => setJpegQuality(Number(e.target.value))}
                        className="w-full mt-3"
                      />
                    </label>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/75 dark:border-slate-800">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Active {limits.tier} batch cap at {imgScale}× scale:{' '}
                    <strong>{activePageCap} pages</strong> (max 4096×4096 px per page).
                  </p>
                  <Button
                    variant="primary"
                    size="md"
                    disabled={pdfToImagesTask.isBusy}
                    onClick={() => void handleRunPdfToImages()}
                  >
                    {pdfToImagesTask.isBusy ? 'Rasterizing…' : 'Convert PDF to Images'}
                  </Button>
                </div>
              </SurfaceCard>

              <TaskProgressBanner
                phase={pdfToImagesTask.snapshot.phase}
                progress={pdfToImagesTask.snapshot.progress}
                onCancel={pdfToImagesTask.cancel}
              />

              {pdfToImagesTask.snapshot.error && (
                <FileErrorAlert
                  error={pdfToImagesTask.snapshot.error}
                  onDismiss={pdfToImagesTask.reset}
                />
              )}

              {pdfToImagesTask.snapshot.result && (
                <div className="space-y-4">
                  <ExportActionBar
                    fileName={pdfExportFilename}
                    onFileNameChange={setPdfExportFilename}
                    outputBytes={pdfToImagesTask.snapshot.result.summary.outputBytes}
                    sourceBytes={sourcePdf.bytes.byteLength}
                    isZipExport={Boolean(pdfToImagesTask.snapshot.result.zipBundle)}
                    primaryLabel={
                      pdfToImagesTask.snapshot.result.zipBundle
                        ? `Download All (${pdfToImagesTask.snapshot.result.exportedPageCount} images) as ZIP`
                        : 'Download Image'
                    }
                    lossyNotice={pdfToImagesTask.snapshot.result.summary.lossyNotice}
                    onExport={(safeName) => {
                      const res = pdfToImagesTask.snapshot.result;
                      if (!res) return;
                      if (res.zipBundle) {
                        exportSingleBlob(res.zipBundle.blob, safeName, {
                          sourceBytes: sourcePdf.bytes.byteLength,
                        });
                      } else if (res.images[0]) {
                        exportSingleBlob(res.images[0].blob, safeName, {
                          sourceBytes: sourcePdf.bytes.byteLength,
                        });
                      }
                    }}
                  />

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {pdfToImagesTask.snapshot.result.images.map((item, idx) => (
                      <SurfaceCard key={item.fileName} variant="subtle" className="p-2.5 space-y-2">
                        {renderedPreviewUrls[idx] && (
                          <img
                            src={renderedPreviewUrls[idx]}
                            alt={`Rendered page ${item.pageNumber}`}
                            className="w-full h-36 object-contain rounded-[8px] bg-white border border-slate-200 dark:border-slate-700"
                          />
                        )}
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-semibold truncate text-[#081022] dark:text-white">
                              {item.fileName}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {item.widthPx}×{item.heightPx} · {formatFileBytes(item.bytes.byteLength)}
                            </p>
                          </div>
                          <button
                            type="button"
                            aria-label={`Download ${item.fileName}`}
                            onClick={() => exportSingleBlob(item.blob, item.fileName)}
                            className="min-w-[40px] min-h-[40px] rounded-[10px] border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </SurfaceCard>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODE 2: IMAGES -> PDF */}
      {mode === 'images-to-pdf' && (
        <div className="space-y-4">
          <FileDropzoneIntake
            policy={imageIntakePolicy}
            title="Drop PNG, JPEG, or WebP images to combine into one PDF"
            description={`Up to ${MAX_IMAGES_TO_PDF_COUNT} images (${formatFileBytes(limits.totalBatchLimitBytes)} max batch). WebP images convert locally in browser RAM.`}
            acceptedFormatsLabel="PNG, JPEG, WebP"
            sampleLabel="Add 2 sample images"
            compact={imageQueue.length > 0}
            onFilesSelected={handleImagesSelected}
            onLoadSample={handleLoadSampleImages}
          />

          {imageQueueError && (
            <FileErrorAlert error={imageQueueError} onDismiss={() => setImageQueueError(null)} />
          )}

          {imageQueue.length > 0 && (
            <div className="space-y-4">
              <SurfaceCard variant="solid" className="p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#081022] dark:text-white">
                    Image Queue ({imageQueue.length} {imageQueue.length === 1 ? 'image' : 'images'} ·{' '}
                    {formatFileBytes(totalQueuedImageBytes)})
                  </p>
                  <Button variant="ghost" size="sm" onClick={handleClearImageQueue}>
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    Clear All
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">Page Size</span>
                    <select
                      value={imgPageSize}
                      onChange={(e) => setImgPageSize(e.target.value as ImagesToPdfPageSize)}
                      className="w-full min-h-[44px] rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3"
                    >
                      <option value="a4">A4 (210 × 297 mm)</option>
                      <option value="letter">US Letter (8.5 × 11 in)</option>
                      <option value="fit-image">Fit to Image Aspect Ratio</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">Orientation</span>
                    <select
                      value={imgOrientation}
                      disabled={imgPageSize === 'fit-image'}
                      onChange={(e) => setImgOrientation(e.target.value as ImagesToPdfOrientation)}
                      className="w-full min-h-[44px] rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 disabled:opacity-50"
                    >
                      <option value="auto">Auto (match each image)</option>
                      <option value="portrait">Portrait</option>
                      <option value="landscape">Landscape</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">Page Margin</span>
                    <select
                      value={imgMargin}
                      onChange={(e) => setImgMargin(e.target.value as ImagesToPdfMargin)}
                      className="w-full min-h-[44px] rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3"
                    >
                      <option value="standard">Standard (36 pt)</option>
                      <option value="small">Small (18 pt)</option>
                      <option value="none">None (Full bleed)</option>
                    </select>
                  </label>
                </div>

                {/* Accessible Reorderable Image List */}
                <ul className="space-y-2" aria-label="Queued images for PDF conversion">
                  {imageQueue.map((item, idx) => (
                    <li
                      key={item.id}
                      className="rounded-[12px] border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-2.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xs font-mono font-bold text-slate-500 w-5 text-center">
                          {idx + 1}
                        </span>
                        <img
                          src={item.previewUrl}
                          alt={item.fileName}
                          style={{ transform: `rotate(${item.rotation}deg)` }}
                          className="w-12 h-12 rounded-[8px] object-cover bg-white border border-slate-200 dark:border-slate-700 shrink-0 transition-transform"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#081022] dark:text-white truncate">
                            {item.fileName}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {item.format.toUpperCase()} · {formatFileBytes(item.bytes.byteLength)}
                            {item.rotation > 0 ? ` · Rotated ${item.rotation}°` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Move ${item.fileName} up`}
                          disabled={idx === 0}
                          onClick={() => setImageQueue((prev) => reorderImageQueue(prev, idx, idx - 1))}
                          className="min-w-[44px] min-h-[44px] rounded-[10px] border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${item.fileName} down`}
                          disabled={idx === imageQueue.length - 1}
                          onClick={() => setImageQueue((prev) => reorderImageQueue(prev, idx, idx + 1))}
                          className="min-w-[44px] min-h-[44px] rounded-[10px] border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Rotate ${item.fileName} 90 degrees clockwise`}
                          onClick={() =>
                            setImageQueue((prev) =>
                              prev.map((card) =>
                                card.id === item.id
                                  ? {
                                      ...card,
                                      rotation: normalizeQuarterRotation(card.rotation + 90),
                                    }
                                  : card
                              )
                            )
                          }
                          className="min-w-[44px] min-h-[44px] rounded-[10px] border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center hover:bg-white dark:hover:bg-slate-800"
                        >
                          <RotateCw className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${item.fileName}`}
                          onClick={() => handleRemoveQueuedImage(item.id)}
                          className="min-w-[44px] min-h-[44px] rounded-[10px] border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 inline-flex items-center justify-center hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </SurfaceCard>

              <TaskProgressBanner
                phase={imagesToPdfTask.snapshot.phase}
                progress={imagesToPdfTask.snapshot.progress}
                onCancel={imagesToPdfTask.cancel}
              />

              {imagesToPdfTask.snapshot.error && (
                <FileErrorAlert
                  error={imagesToPdfTask.snapshot.error}
                  onDismiss={imagesToPdfTask.reset}
                />
              )}

              <ExportActionBar
                fileName={imagesPdfFilename}
                onFileNameChange={setImagesPdfFilename}
                outputBytes={
                  imagesToPdfTask.snapshot.result?.bytes.byteLength ?? totalQueuedImageBytes
                }
                sourceBytes={totalQueuedImageBytes}
                primaryLabel={`Create ${imageQueue.length}-Page PDF`}
                busy={imagesToPdfTask.isBusy}
                onExport={(safeName) => void handleRunImagesToPdf(safeName)}
              />
            </div>
          )}
        </div>
      )}

      {/* MODE 3: TEXT / MARKDOWN -> PDF */}
      {mode === 'text-to-pdf' && (
        <div className="space-y-4">
          <SurfaceCard variant="solid" className="p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={textFileInputRef}
                  type="file"
                  accept=".txt,.md,.markdown,text/plain,text/markdown"
                  onChange={handleLoadTextFile}
                  className="hidden"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => textFileInputRef.current?.click()}
                >
                  Load .txt / .md File
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setTextLoadError(null);
                    setDocText(SAMPLE_UNICODE_MARKDOWN);
                    setTextMode('markdown');
                    setTextTitle('UVORA Unicode Sample');
                    setTextPdfFilename('uvora-unicode-sample.pdf');
                    textToPdfTask.reset();
                  }}
                >
                  Load Unicode Markdown Sample
                </Button>
              </div>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {formatFileBytes(textByteSize)} / {formatFileBytes(MAX_TEXT_TO_PDF_BYTES)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Input Mode</span>
                <select
                  value={textMode}
                  onChange={(e) => setTextMode(e.target.value as TextToPdfMode)}
                  className="w-full min-h-[44px] rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3"
                >
                  <option value="markdown">Markdown (Headings, lists, quotes, code)</option>
                  <option value="plain">Plain Text (Exact line paragraphs)</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Page Size</span>
                <select
                  value={textPageSize}
                  onChange={(e) => setTextPageSize(e.target.value as TextToPdfPageSize)}
                  className="w-full min-h-[44px] rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3"
                >
                  <option value="a4">A4</option>
                  <option value="letter">US Letter</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Margins</span>
                <select
                  value={textMargin}
                  onChange={(e) => setTextMargin(e.target.value as TextToPdfMargin)}
                  className="w-full min-h-[44px] rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3"
                >
                  <option value="standard">Standard (52 pt)</option>
                  <option value="small">Compact (36 pt)</option>
                  <option value="wide">Wide (72 pt)</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Font Size (pt)</span>
                <input
                  type="number"
                  min={8}
                  max={18}
                  value={textFontSize}
                  onChange={(e) =>
                    setTextFontSize(Math.max(8, Math.min(18, Number(e.target.value) || 11)))
                  }
                  className="w-full min-h-[44px] rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs items-center">
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Document Title (optional header)
                </span>
                <input
                  type="text"
                  value={textTitle}
                  onChange={(e) => setTextTitle(e.target.value)}
                  placeholder="Optional title on page 1"
                  className="w-full min-h-[44px] rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3"
                />
              </label>

              <label className="flex items-center gap-2.5 pt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={textPageNumbers}
                  onChange={(e) => setTextPageNumbers(e.target.checked)}
                  className="w-5 h-5 accent-[#2563EB]"
                />
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Include bottom page numbers (Page 1 / N)
                </span>
              </label>
            </div>

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Document Content (UTF-8)
              </span>
              <textarea
                rows={11}
                value={docText}
                onChange={(e) => setDocText(e.target.value)}
                placeholder="Write or paste UTF-8 text or Markdown here…"
                className="w-full rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-sm font-mono leading-relaxed text-[#081022] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
              />
            </label>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Uses local subset-embedded Noto Sans Regular (
              <a
                href={LOCAL_NOTO_SANS_LICENSE_URL}
                target="_blank"
                rel="noreferrer"
                className="underline text-blue-600 dark:text-blue-400"
              >
                SIL OFL 1.1
              </a>
              ): supports Latin, accented Latin/Latin-Extended (Ł, Café), Greek, Cyrillic, and currency symbols (₹, €, £, $). Unsupported scripts raise a clear error without silently dropping characters.
            </p>
          </SurfaceCard>

          <TaskProgressBanner
            phase={textToPdfTask.snapshot.phase}
            progress={textToPdfTask.snapshot.progress}
            onCancel={textToPdfTask.cancel}
          />

          {textLoadError && (
            <FileErrorAlert
              error={textLoadError}
              onDismiss={() => setTextLoadError(null)}
            />
          )}

          {!textLoadError && oversizeEditorTextError && (
            <FileErrorAlert error={oversizeEditorTextError} />
          )}

          {textToPdfTask.snapshot.error && (
            <FileErrorAlert
              error={textToPdfTask.snapshot.error}
              onDismiss={textToPdfTask.reset}
            />
          )}

          <ExportActionBar
            fileName={textPdfFilename}
            onFileNameChange={setTextPdfFilename}
            outputBytes={textToPdfTask.snapshot.result?.bytes.byteLength ?? textByteSize}
            sourceBytes={textByteSize}
            primaryLabel="Generate Printable PDF"
            disabled={docText.trim().length === 0 || textByteSize > MAX_TEXT_TO_PDF_BYTES}
            busy={textToPdfTask.isBusy}
            onExport={(safeName) => void handleRunTextToPdf(safeName)}
          />
        </div>
      )}
    </div>
  );
}
