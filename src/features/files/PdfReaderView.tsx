import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Lock,
  Maximize2,
  Minimize2,
  PanelLeft,
  RotateCw,
  Search,
  ShieldCheck,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import {
  ExportActionBar,
  FileDropzoneIntake,
  FileErrorAlert,
  TaskProgressBanner,
} from '../../components/files/shared';
import { PdfPageThumbnail } from '../../components/files/preview/PdfPageThumbnail';
import {
  FileSessionStore,
  type IngestedFileRecord,
  type StructuredFileError,
  buildExportFilename,
  exportTextFile,
  formatFileBytes,
  getDeviceFileLimits,
  getFileProductCapability,
  ingestBrowserFiles,
  normalizeUnknownFileError,
  useFileTask,
} from '../../lib/files/core';
import {
  type PdfDocumentSession,
  type PdfDocumentTextExtraction,
  type PdfExtractedPageText,
  type PdfFitMode,
  computePdfFitScale,
  formatExtractedPdfTextExport,
  loadPdfDocumentSession,
  normalizePdfRotation,
  searchExtractedPdfPages,
} from '../../lib/files/engines/pdfDocumentEngine';
import { copyTextSafely } from '../../lib/clipboard';

type ReaderSideTab = 'text' | 'search';

const ZOOM_MIN = 0.25;
const ZOOM_MAX = 2.5;
const ZOOM_STEP = 0.25;

export function PdfReaderView() {
  const capability = useMemo(() => getFileProductCapability('file-pdf-viewer'), []);
  const limits = useMemo(() => getDeviceFileLimits(), []);
  const policy = useMemo(() => capability.buildIntakePolicy(), [capability]);

  const sessionStoreRef = useRef<FileSessionStore | null>(null);
  if (!sessionStoreRef.current) {
    sessionStoreRef.current = new FileSessionStore();
  }

  const pdfSessionRef = useRef<PdfDocumentSession | null>(null);
  const loadGenRef = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  const task = useFileTask<unknown>();

  const [activeRecord, setActiveRecord] = useState<IngestedFileRecord | null>(null);
  const [pdfSession, setPdfSession] = useState<PdfDocumentSession | null>(null);
  const [intakeError, setIntakeError] = useState<StructuredFileError | null>(null);
  const [renderError, setRenderError] = useState<StructuredFileError | null>(null);

  // Encrypted PDF local password prompt (strictly transient, never stored)
  const [pendingPasswordRecord, setPendingPasswordRecord] = useState<IngestedFileRecord | null>(null);
  const [passwordInput, setPasswordInput] = useState('');

  // Viewer navigation, zoom, fit, and view rotation
  const [currentPage, setCurrentPage] = useState(1);
  const [pageJumpInput, setPageJumpInput] = useState('1');
  const [fitMode, setFitMode] = useState<PdfFitMode>('fit-width');
  const [zoomScale, setZoomScale] = useState(1);
  const [viewRotation, setViewRotation] = useState<0 | 90 | 180 | 270>(0);
  const [isRenderingPage, setIsRenderingPage] = useState(false);
  const [showThumbnails, setShowThumbnails] = useState(false);
  const [containerResizeTick, setContainerResizeTick] = useState(0);
  const [pageStatusAnnouncement, setPageStatusAnnouncement] = useState('');

  // Text extraction & local search state
  const [sideTab, setSideTab] = useState<ReaderSideTab>('text');
  const [currentPageText, setCurrentPageText] = useState<PdfExtractedPageText | null>(null);
  const [fullExtraction, setFullExtraction] = useState<PdfDocumentTextExtraction | null>(null);
  const [exportScope, setExportScope] = useState<'all' | 'current'>('all');
  const [exportFileName, setExportFileName] = useState('extracted-text.txt');
  const [copiedPageText, setCopiedPageText] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);

  const releaseCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }, []);

  const destroyCurrentPdfSession = useCallback(async () => {
    const existing = pdfSessionRef.current;
    pdfSessionRef.current = null;
    setPdfSession(null);
    releaseCanvas();
    if (existing) {
      await existing.destroy();
    }
  }, [releaseCanvas]);

  // Deterministic teardown on component unmount
  useEffect(() => {
    const store = sessionStoreRef.current;
    return () => {
      loadGenRef.current += 1;
      const existing = pdfSessionRef.current;
      pdfSessionRef.current = null;
      if (existing) {
        void existing.destroy();
      }
      store?.releaseAll();
    };
  }, []);

  // Keep export filename synchronized
  useEffect(() => {
    if (!activeRecord) return;
    const suffix = exportScope === 'current' ? `page-${currentPage}-text` : 'extracted-text';
    setExportFileName(buildExportFilename(activeRecord.originalName, suffix, 'txt'));
  }, [activeRecord, exportScope, currentPage]);

  // Open a validated IngestedFileRecord inside PDF.js
  const openPdfRecord = useCallback(
    async (record: IngestedFileRecord, password?: string) => {
      const myGen = ++loadGenRef.current;
      setIntakeError(null);
      setRenderError(null);
      setCurrentPageText(null);
      setFullExtraction(null);
      setSearchQuery('');
      setActiveMatchIndex(0);

      await destroyCurrentPdfSession();
      if (myGen !== loadGenRef.current) return;

      const snap = await task.run(async (ctx) => {
        ctx.reportProgress(0, 0, `Opening "${record.originalName}" locally…`);
        const loaded = await loadPdfDocumentSession(record.file, {
          fileName: record.originalName,
          limits,
          password,
          signal: ctx.signal,
        });
        if (myGen !== loadGenRef.current || ctx.signal.aborted) {
          await loaded.destroy();
          return null;
        }
        return loaded;
      }, `Opening "${record.originalName}"…`);

      if (myGen !== loadGenRef.current) {
        if (snap.phase === 'succeeded' && snap.result) {
          await (snap.result as PdfDocumentSession).destroy();
        }
        return;
      }

      if (snap.phase === 'succeeded' && snap.result) {
        const session = snap.result as PdfDocumentSession;
        pdfSessionRef.current = session;
        setPdfSession(session);
        setActiveRecord(record);
        setPendingPasswordRecord(null);
        setPasswordInput('');
        setCurrentPage(1);
        setPageJumpInput('1');
        setFitMode('fit-width');
        setViewRotation(0);
        setPageStatusAnnouncement(`Opened ${record.originalName}, page 1 of ${session.pageCount}`);
      } else if (snap.phase === 'failed' && snap.error?.code === 'ENCRYPTED_FILE') {
        setPendingPasswordRecord(record);
        setActiveRecord(record);
      }
    },
    [destroyCurrentPdfSession, limits, task]
  );

  const handleFilesSelected = async (files: File[]) => {
    const myIntakeGen = ++loadGenRef.current;
    setIntakeError(null);
    setRenderError(null);
    setPendingPasswordRecord(null);
    setPasswordInput('');
    task.reset();

    const store = sessionStoreRef.current!;
    const batch = await ingestBrowserFiles(files, policy, { limits });
    if (myIntakeGen !== loadGenRef.current) return;

    if (batch.rejected.length > 0) {
      setIntakeError(batch.rejected[0].error);
      return;
    }

    if (batch.accepted.length > 0) {
      store.releaseAll();
      const record = batch.accepted[0];
      store.add(record);
      await openPdfRecord(record);
    }
  };

  const handleUnlockWithPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingPasswordRecord || !passwordInput) return;
    const pwd = passwordInput;
    // Clear password immediately from React state so it never lingers after submission
    setPasswordInput('');
    await openPdfRecord(pendingPasswordRecord, pwd);
  };

  const handleCloseDocument = async () => {
    loadGenRef.current += 1;
    task.cancel();
    task.reset();
    await destroyCurrentPdfSession();
    sessionStoreRef.current?.releaseAll();
    setActiveRecord(null);
    setPendingPasswordRecord(null);
    setPasswordInput('');
    setIntakeError(null);
    setRenderError(null);
    setCurrentPageText(null);
    setFullExtraction(null);
    setSearchQuery('');
    setActiveMatchIndex(0);
    setShowThumbnails(false);
    setPageStatusAnnouncement('Document closed');
  };

  const goToPage = useCallback(
    (targetPage: number) => {
      if (!pdfSession) return;
      const clamped = Math.max(1, Math.min(pdfSession.pageCount, Math.floor(targetPage)));
      setCurrentPage(clamped);
      setPageJumpInput(String(clamped));
      setPageStatusAnnouncement(`Page ${clamped} of ${pdfSession.pageCount}`);
    },
    [pdfSession]
  );

  // Re-compute fit-width / fit-page scale when viewport rotates or resizes
  useEffect(() => {
    if (!pdfSession || fitMode === 'custom') return;
    let rafId: number | null = null;
    const onResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        setContainerResizeTick((t) => t + 1);
      });
    };
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [pdfSession, fitMode]);

  // Render active page to canvas whenever page, scale, fitMode, viewRotation, or viewport size changes
  useEffect(() => {
    if (!pdfSession || pdfSession.isDestroyed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const controller = new AbortController();
    let active = true;
    setIsRenderingPage(true);
    setRenderError(null);

    const render = async () => {
      try {
        let resolvedScale = zoomScale;

        if (fitMode === 'fit-width' || fitMode === 'fit-page') {
          const dims = await pdfSession.getPageDimensions(currentPage - 1);
          if (!active || controller.signal.aborted) return;

          const totalRot = normalizePdfRotation(dims.rotation + viewRotation);
          const swap = totalRot === 90 || totalRot === 270;
          const visualW = swap ? dims.heightPt : dims.widthPt;
          const visualH = swap ? dims.widthPt : dims.heightPt;

          const container = stageContainerRef.current;
          const availW = container ? Math.max(160, container.clientWidth - 24) : 640;
          const availH =
            typeof window !== 'undefined' ? Math.max(320, window.innerHeight * 0.65) : 700;

          resolvedScale = computePdfFitScale(visualW, visualH, availW, availH, fitMode, 0.25, ZOOM_MAX);
          if (Math.abs(resolvedScale - zoomScale) > 0.01) {
            setZoomScale(resolvedScale);
          }
        }

        await pdfSession.renderPageToCanvas(currentPage - 1, canvas, {
          scale: resolvedScale,
          extraRotation: viewRotation,
          limits,
          signal: controller.signal,
        });
      } catch (err) {
        if (!active || controller.signal.aborted) return;
        setRenderError(normalizeUnknownFileError(err));
      } finally {
        if (active && !controller.signal.aborted) {
          setIsRenderingPage(false);
        }
      }
    };

    void render();

    return () => {
      active = false;
      controller.abort();
    };
  }, [pdfSession, currentPage, zoomScale, fitMode, viewRotation, limits, containerResizeTick]);

  // Extract current page text automatically when page changes (lightweight single-page read)
  useEffect(() => {
    if (!pdfSession || pdfSession.isDestroyed) {
      setCurrentPageText(null);
      return;
    }

    if (fullExtraction) {
      const cached = fullExtraction.pages[currentPage - 1] ?? null;
      setCurrentPageText(cached);
      return;
    }

    const controller = new AbortController();
    let active = true;

    pdfSession
      .extractPageText(currentPage - 1, controller.signal)
      .then((res) => {
        if (active && !controller.signal.aborted) {
          setCurrentPageText(res);
        }
      })
      .catch(() => {
        if (active && !controller.signal.aborted) {
          setCurrentPageText(null);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [pdfSession, currentPage, fullExtraction]);

  // Keyboard shortcuts for page stepping & zoom when focus is not inside form inputs
  useEffect(() => {
    if (!pdfSession) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPage(currentPage - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToPage(currentPage + 1);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setFitMode('custom');
        setZoomScale((prev) => Math.min(ZOOM_MAX, Math.round((prev + ZOOM_STEP) * 100) / 100));
      } else if (e.key === '-') {
        e.preventDefault();
        setFitMode('custom');
        setZoomScale((prev) => Math.max(ZOOM_MIN, Math.round((prev - ZOOM_STEP) * 100) / 100));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pdfSession, currentPage, goToPage]);

  const handleExtractWholeDocument = async (): Promise<PdfDocumentTextExtraction | null> => {
    if (!pdfSession || pdfSession.isDestroyed) return null;
    if (fullExtraction) return fullExtraction;

    const snap = await task.run(async (ctx) => {
      return pdfSession.extractAllText({
        signal: ctx.signal,
        onProgress: (completed, total, label) => ctx.reportProgress(completed, total, label),
      });
    }, 'Extracting text from all pages…');

    if (snap.phase === 'succeeded' && snap.result) {
      const result = snap.result as PdfDocumentTextExtraction;
      setFullExtraction(result);
      setCurrentPageText(result.pages[currentPage - 1] ?? null);
      return result;
    }
    return null;
  };

  const searchResults = useMemo(() => {
    if (!fullExtraction || !searchQuery.trim()) return null;
    return searchExtractedPdfPages(fullExtraction.pages, searchQuery, { caseSensitive });
  }, [fullExtraction, searchQuery, caseSensitive]);

  // Keep active match index bounded when search results change
  useEffect(() => {
    setActiveMatchIndex(0);
  }, [searchQuery, caseSensitive, fullExtraction]);

  const handleStepMatch = (delta: 1 | -1) => {
    if (!searchResults || searchResults.totalMatches === 0) return;
    const nextIdx =
      (activeMatchIndex + delta + searchResults.totalMatches) % searchResults.totalMatches;
    setActiveMatchIndex(nextIdx);
    const match = searchResults.matches[nextIdx];
    if (match) {
      goToPage(match.pageNumber);
    }
  };

  const handleSelectMatch = (index: number) => {
    if (!searchResults) return;
    const match = searchResults.matches[index];
    if (!match) return;
    setActiveMatchIndex(index);
    goToPage(match.pageNumber);
  };

  const handleStartSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pdfSession) return;
    const extracted = fullExtraction ?? (await handleExtractWholeDocument());
    if (extracted && searchQuery.trim()) {
      const res = searchExtractedPdfPages(extracted.pages, searchQuery, { caseSensitive });
      if (res.matches.length > 0) {
        setActiveMatchIndex(0);
        goToPage(res.matches[0].pageNumber);
      }
    }
  };

  const exportTextPayload = useMemo(() => {
    if (exportScope === 'current' && currentPageText) {
      return formatExtractedPdfTextExport([currentPageText], {
        scope: 'current',
        currentPageNumber: currentPageText.pageNumber,
        totalPages: pdfSession?.pageCount,
      });
    }
    if (fullExtraction) {
      return formatExtractedPdfTextExport(fullExtraction.pages, {
        scope: 'all',
        totalPages: pdfSession?.pageCount,
      });
    }
    return '';
  }, [exportScope, currentPageText, fullExtraction, pdfSession]);

  const exportTextBytes = useMemo(
    () => new TextEncoder().encode(exportTextPayload).byteLength,
    [exportTextPayload]
  );

  const handleCopyCurrentPageText = async () => {
    if (!currentPageText?.text) return;
    const res = await copyTextSafely(currentPageText.text);
    if (res.ok) {
      setCopiedPageText(true);
      window.setTimeout(() => setCopiedPageText(false), 1800);
    } else {
      setIntakeError({
        code: 'UNKNOWN_ERROR',
        title: 'Clipboard copy unavailable',
        detail: 'Your browser blocked clipboard access for extracted page text.',
        recoveryHint: 'Select the text directly from the preview box or use Download .TXT instead.',
      });
    }
  };

  const visibleError = task.snapshot.error ?? intakeError ?? renderError;
  const softWarnings =
    activeRecord?.warnings.filter((w) => w.code === 'LARGE_FILE_SOFT_WARNING') ?? [];

  return (
    <div className="space-y-5">
      {/* Screen-reader live announcement for page changes */}
      <div className="sr-only" role="status" aria-live="polite">
        {pageStatusAnnouncement}
      </div>

      {/* File Intake Dropzone */}
      <FileDropzoneIntake
        policy={policy}
        title="Drop a PDF to read pages, search text, and export clean UTF-8 text"
        description="Validates %PDF- headers locally before loading. Renders pages cleanly in browser memory with zero network uploads."
        acceptedFormatsLabel="PDF documents (.pdf)"
        buttonLabel={pdfSession ? 'Open another PDF' : 'Choose PDF file'}
        compact={Boolean(pdfSession)}
        disabled={task.isBusy}
        onFilesSelected={handleFilesSelected}
      />

      {/* Local-Only Privacy & Honesty Notice */}
      <div className="rounded-[16px] surface-subtle px-4 py-3 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
        <ShieldCheck
          className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
          aria-hidden="true"
        />
        <p className="leading-relaxed">
          <span className="font-semibold text-[#0A1124] dark:text-white">
            100% browser-local PDF rendering.
          </span>{' '}
          Embedded PDF scripts are disabled, files are never uploaded, and scanned image-only PDFs are clearly flagged (OCR is not included in V1).
        </p>
      </div>

      {/* Task Progress */}
      <TaskProgressBanner
        phase={task.snapshot.phase}
        progress={task.snapshot.progress}
        onCancel={task.cancel}
      />

      {/* Structured Error Alert */}
      <FileErrorAlert
        error={visibleError}
        onDismiss={() => {
          setIntakeError(null);
          setRenderError(null);
          task.reset();
        }}
      />

      {/* Password Prompt for Encrypted PDFs (Read-Only Viewing) */}
      {pendingPasswordRecord && !pdfSession && (
        <SurfaceCard variant="solid" className="p-5 space-y-3">
          <div className="flex items-start gap-2.5">
            <Lock className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-[#0A1124] dark:text-white">
                Unlock &ldquo;{pendingPasswordRecord.originalName}&rdquo; for local viewing
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Your password stays strictly in transient browser memory and is never saved or sent anywhere.
              </p>
            </div>
          </div>
          <form onSubmit={handleUnlockWithPassword} className="flex flex-col sm:flex-row gap-2">
            <label htmlFor="uvora-pdf-password" className="sr-only">
              PDF document password
            </label>
            <input
              id="uvora-pdf-password"
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Enter PDF password…"
              autoComplete="off"
              className="flex-1 min-h-[44px] rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white/80 dark:bg-slate-900/70 px-3 py-2 text-sm text-[#081022] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            />
            <Button variant="primary" size="md" type="submit" disabled={!passwordInput || task.isBusy}>
              Unlock &amp; View
            </Button>
            <Button variant="ghost" size="md" type="button" onClick={handleCloseDocument}>
              Cancel
            </Button>
          </form>
        </SurfaceCard>
      )}

      {/* Active PDF Reader Stage */}
      {pdfSession && activeRecord && (
        <div className="space-y-4">
          {/* Document Summary Header & Available Metadata */}
          <SurfaceCard variant="solid" accentEdge="blue" className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <h2 className="text-base sm:text-lg font-bold text-[#0A1124] dark:text-white break-all">
                  {pdfSession.metadata.title || activeRecord.originalName}
                </h2>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-mono tabular-nums">
                    {pdfSession.pageCount} {pdfSession.pageCount === 1 ? 'page' : 'pages'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatFileBytes(pdfSession.sizeBytes)}</span>
                  {pdfSession.metadata.title && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="truncate max-w-[220px]">{activeRecord.originalName}</span>
                    </>
                  )}
                  {pdfSession.metadata.author && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Author: {pdfSession.metadata.author}</span>
                    </>
                  )}
                  {pdfSession.metadata.pdfFormatVersion && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">PDF {pdfSession.metadata.pdfFormatVersion}</span>
                    </>
                  )}
                </div>
              </div>

              <Button variant="ghost" size="sm" onClick={handleCloseDocument}>
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Close PDF
              </Button>
            </div>

            {softWarnings.map((w, idx) => (
              <div
                key={idx}
                role="status"
                className="rounded-[12px] border border-blue-400/35 bg-blue-50/80 dark:bg-blue-950/35 px-3.5 py-2.5 text-xs text-blue-950 dark:text-blue-100"
              >
                {w.message}
              </div>
            ))}

            {/* Reading Controls Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/75 dark:border-slate-800/75">
              {/* Page Navigation */}
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowThumbnails((prev) => !prev)}
                  aria-pressed={showThumbnails}
                  aria-label="Toggle page thumbnails"
                >
                  <PanelLeft className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Pages</span>
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={currentPage <= 1}
                  onClick={() => goToPage(currentPage - 1)}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Prev</span>
                </Button>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const parsed = Number.parseInt(pageJumpInput, 10);
                    if (Number.isFinite(parsed)) {
                      goToPage(parsed);
                    } else {
                      setPageJumpInput(String(currentPage));
                    }
                  }}
                  className="inline-flex items-center gap-1.5"
                >
                  <label htmlFor="uvora-reader-page-jump" className="sr-only">
                    Jump to page number
                  </label>
                  <input
                    id="uvora-reader-page-jump"
                    type="number"
                    min={1}
                    max={pdfSession.pageCount}
                    value={pageJumpInput}
                    onChange={(e) => setPageJumpInput(e.target.value)}
                    onBlur={() => {
                      const parsed = Number.parseInt(pageJumpInput, 10);
                      if (Number.isFinite(parsed)) {
                        goToPage(parsed);
                      } else {
                        setPageJumpInput(String(currentPage));
                      }
                    }}
                    className="w-14 min-h-[44px] sm:min-h-[38px] rounded-[10px] border border-slate-300/85 dark:border-slate-700/85 bg-white/85 dark:bg-slate-900/80 px-2 text-center font-mono text-xs tabular-nums text-[#081022] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                  />
                  <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    / {pdfSession.pageCount}
                  </span>
                </form>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={currentPage >= pdfSession.pageCount}
                  onClick={() => goToPage(currentPage + 1)}
                  aria-label="Next page"
                >
                  <span className="sr-only sm:not-sr-only">Next</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </div>

              {/* Zoom, Fit & View Rotation */}
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={zoomScale <= ZOOM_MIN}
                  onClick={() => {
                    setFitMode('custom');
                    setZoomScale((prev) => Math.max(ZOOM_MIN, Math.round((prev - ZOOM_STEP) * 100) / 100));
                  }}
                  aria-label="Zoom out"
                >
                  <ZoomOut className="w-4 h-4" aria-hidden="true" />
                </Button>

                <span className="min-w-[52px] text-center font-mono text-xs font-semibold tabular-nums text-[#0A1124] dark:text-slate-100">
                  {Math.round(zoomScale * 100)}%
                </span>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={zoomScale >= ZOOM_MAX}
                  onClick={() => {
                    setFitMode('custom');
                    setZoomScale((prev) => Math.min(ZOOM_MAX, Math.round((prev + ZOOM_STEP) * 100) / 100));
                  }}
                  aria-label="Zoom in"
                >
                  <ZoomIn className="w-4 h-4" aria-hidden="true" />
                </Button>

                <Button
                  variant={fitMode === 'fit-width' ? 'tinted' : 'secondary'}
                  size="sm"
                  aria-pressed={fitMode === 'fit-width'}
                  onClick={() => setFitMode('fit-width')}
                >
                  <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Fit width</span>
                </Button>

                <Button
                  variant={fitMode === 'fit-page' ? 'tinted' : 'secondary'}
                  size="sm"
                  aria-pressed={fitMode === 'fit-page'}
                  onClick={() => setFitMode('fit-page')}
                >
                  <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Fit page</span>
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setViewRotation((prev) => normalizePdfRotation(prev + 90))
                  }
                  aria-label="Rotate view 90 degrees clockwise"
                >
                  <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Rotate</span>
                </Button>
              </div>
            </div>
          </SurfaceCard>

          {/* Main Reader Layout: Optional Lazy Thumbnail Rail + Page Canvas + Text/Search Drawer */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            {/* Optional Lazy Thumbnail Rail */}
            {showThumbnails && (
              <SurfaceCard
                variant="solid"
                className="xl:col-span-2 p-3 max-h-[70vh] overflow-y-auto space-y-2.5"
              >
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 px-1">
                  Pages ({pdfSession.pageCount})
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-5 xl:grid-cols-1 gap-2">
                  {Array.from({ length: pdfSession.pageCount }, (_, idx) => {
                    const pageNum = idx + 1;
                    const active = pageNum === currentPage;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => goToPage(pageNum)}
                        aria-current={active ? 'page' : undefined}
                        className={`min-h-[44px] p-1.5 rounded-[12px] border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                          active
                            ? 'border-[#3B82F6] bg-blue-500/12'
                            : 'border-slate-200/80 dark:border-slate-800/80 hover:border-slate-400/70'
                        }`}
                      >
                        <PdfPageThumbnail
                          session={pdfSession}
                          sourcePageIndex={idx}
                          extraRotation={viewRotation}
                          maxWidth={128}
                          label={`Thumbnail of page ${pageNum}`}
                        />
                        <p className="mt-1 text-center font-mono text-[11px] font-semibold tabular-nums text-[#0A1124] dark:text-slate-200">
                          {pageNum}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </SurfaceCard>
            )}

            {/* Page Canvas Viewport */}
            <SurfaceCard
              variant="solid"
              className={`${
                showThumbnails ? 'xl:col-span-6' : 'xl:col-span-7'
              } p-3 sm:p-4 space-y-2.5`}
            >
              <div
                ref={stageContainerRef}
                className="relative w-full min-h-[280px] overflow-x-auto rounded-[12px] bg-slate-200/70 dark:bg-slate-950/70 p-3 flex justify-center items-start"
              >
                <canvas
                  ref={canvasRef}
                  aria-label={`Rendered page ${currentPage} of ${pdfSession.pageCount}`}
                  className="shadow-md rounded-[4px] bg-white max-w-none"
                />
                {isRenderingPage && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="absolute top-3 right-3 rounded-[10px] bg-slate-900/80 text-white px-2.5 py-1 text-xs font-medium"
                  >
                    Rendering page {currentPage}…
                  </div>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                Page {currentPage} of {pdfSession.pageCount} · View rotation {viewRotation}° · Keyboard: ← / → for pages, + / - for zoom
              </p>
            </SurfaceCard>

            {/* Right Panel: Text Extraction & Local Search */}
            <SurfaceCard
              variant="solid"
              className={`${
                showThumbnails ? 'xl:col-span-4' : 'xl:col-span-5'
              } p-4 space-y-4`}
            >
              {/* Tabs */}
              <div
                role="tablist"
                aria-label="PDF text and search tools"
                className="inline-flex rounded-[12px] surface-subtle p-1 gap-1"
              >
                <button
                  id="pdf-reader-tab-text"
                  type="button"
                  role="tab"
                  aria-selected={sideTab === 'text'}
                  aria-controls="pdf-reader-panel-text"
                  onClick={() => setSideTab('text')}
                  className={`min-h-[44px] sm:min-h-[38px] px-3 rounded-[9px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                    sideTab === 'text'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Text Extractor</span>
                </button>

                <button
                  id="pdf-reader-tab-search"
                  type="button"
                  role="tab"
                  aria-selected={sideTab === 'search'}
                  aria-controls="pdf-reader-panel-search"
                  onClick={() => setSideTab('search')}
                  className={`min-h-[44px] sm:min-h-[38px] px-3 rounded-[9px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                    sideTab === 'search'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Search className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Search Text</span>
                </button>
              </div>

              {/* TAB 1: EXTRACTED TEXT */}
              {sideTab === 'text' && (
                <div
                  id="pdf-reader-panel-text"
                  role="tabpanel"
                  aria-labelledby="pdf-reader-tab-text"
                  className="space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#0A1124] dark:text-white">
                      Page {currentPage} Text Layer
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {currentPageText?.text && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={handleCopyCurrentPageText}
                        >
                          {copiedPageText ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              Copy page
                            </>
                          )}
                        </Button>
                      )}
                      {!fullExtraction && (
                        <Button
                          variant="tinted"
                          size="sm"
                          disabled={task.isBusy}
                          onClick={() => void handleExtractWholeDocument()}
                        >
                          Extract all {pdfSession.pageCount} pages
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Honest Scanned / Empty Page Detection */}
                  {currentPageText && currentPageText.kind === 'image-only-likely' && (
                    <div
                      role="status"
                      className="rounded-[12px] border border-amber-500/45 bg-amber-50/90 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100 flex items-start gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                      <span>
                        No selectable text was found on page {currentPage}. This page contains image content and looks like a scanned PDF. OCR is not available in V1.
                      </span>
                    </div>
                  )}

                  {currentPageText && currentPageText.kind === 'empty' && (
                    <div
                      role="status"
                      className="rounded-[12px] surface-subtle px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-400"
                    >
                      Page {currentPage} has no extractable text layer.
                    </div>
                  )}

                  {currentPageText && currentPageText.kind === 'has-text' && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {currentPageText.charCount.toLocaleString()} characters on page {currentPage}
                      </p>
                      <textarea
                        readOnly
                        aria-label={`Extracted text from page ${currentPage}`}
                        value={currentPageText.text}
                        rows={11}
                        className="w-full rounded-[12px] border border-slate-200/80 dark:border-slate-800/80 surface-subtle p-3 font-mono text-xs text-[#081022] dark:text-slate-100 leading-relaxed resize-y focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                      />
                    </div>
                  )}

                  {/* Full Document Extraction Summary */}
                  {fullExtraction && (
                    <div className="rounded-[12px] surface-subtle p-3 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      <p className="font-semibold text-[#0A1124] dark:text-white">
                        Full Document Text Indexed
                      </p>
                      <p className="font-mono tabular-nums text-[11px]">
                        {fullExtraction.totalChars.toLocaleString()} chars · {fullExtraction.textPageCount}/{pdfSession.pageCount} pages with text
                        {fullExtraction.likelyScannedPageCount > 0
                          ? ` · ${fullExtraction.likelyScannedPageCount} likely image-only`
                          : ''}
                      </p>
                      {!fullExtraction.hasAnyText && (
                        <p className="text-amber-800 dark:text-amber-200 pt-1">
                          This PDF contains no extractable text layer (likely a scanned document). OCR is not available in V1.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Export UTF-8 Plain Text Controls */}
                  <div className="pt-2 border-t border-slate-200/75 dark:border-slate-800/75 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        UTF-8 Text Export Scope
                      </span>
                      <div className="inline-flex rounded-[10px] surface-subtle p-1 gap-1">
                        <button
                          type="button"
                          aria-pressed={exportScope === 'current'}
                          onClick={() => setExportScope('current')}
                          className={`min-h-[44px] sm:min-h-[34px] px-2.5 rounded-[8px] text-xs font-semibold cursor-pointer ${
                            exportScope === 'current'
                              ? 'bg-[#2563EB] text-white'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          Current Page
                        </button>
                        <button
                          type="button"
                          aria-pressed={exportScope === 'all'}
                          onClick={() => {
                            setExportScope('all');
                            if (!fullExtraction) {
                              void handleExtractWholeDocument();
                            }
                          }}
                          className={`min-h-[44px] sm:min-h-[34px] px-2.5 rounded-[8px] text-xs font-semibold cursor-pointer ${
                            exportScope === 'all'
                              ? 'bg-[#2563EB] text-white'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          Whole PDF
                        </button>
                      </div>
                    </div>

                    {exportScope === 'all' && !fullExtraction ? (
                      <Button
                        variant="primary"
                        size="md"
                        disabled={task.isBusy}
                        onClick={() => void handleExtractWholeDocument()}
                      >
                        Extract All Pages to Enable .TXT Export
                      </Button>
                    ) : (
                      <ExportActionBar
                        fileName={exportFileName}
                        onFileNameChange={setExportFileName}
                        outputBytes={exportTextBytes}
                        primaryLabel="Download .TXT"
                        copyLabel="Copy Text"
                        disabled={!exportTextPayload || task.isBusy}
                        onCopy={async () => {
                          const res = await copyTextSafely(exportTextPayload);
                          if (!res.ok) {
                            setIntakeError({
                              code: 'UNKNOWN_ERROR',
                              title: 'Clipboard copy unavailable',
                              detail: 'Your browser blocked clipboard access for extracted text.',
                              recoveryHint: 'Use Download .TXT to save the extracted text locally instead.',
                            });
                          }
                          return res.ok;
                        }}
                        onExport={(sanitizedName) => {
                          const finalName = sanitizedName.toLowerCase().endsWith('.txt')
                            ? sanitizedName
                            : `${sanitizedName}.txt`;
                          exportTextFile(
                            exportTextPayload,
                            finalName,
                            'text/plain;charset=utf-8'
                          );
                        }}
                      />
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: LOCAL DOCUMENT TEXT SEARCH */}
              {sideTab === 'search' && (
                <div
                  id="pdf-reader-panel-search"
                  role="tabpanel"
                  aria-labelledby="pdf-reader-tab-search"
                  className="space-y-3"
                >
                  <form onSubmit={handleStartSearch} className="space-y-2">
                    <label
                      htmlFor="uvora-pdf-search-input"
                      className="block text-xs font-semibold text-[#0A1124] dark:text-white"
                    >
                      Search extracted PDF text locally
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="uvora-pdf-search-input"
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Find keyword or phrase…"
                        className="flex-1 min-h-[44px] rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white/80 dark:bg-slate-900/70 px-3 text-xs sm:text-sm text-[#081022] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                      />
                      <Button variant="primary" size="md" type="submit" disabled={task.isBusy}>
                        Search
                      </Button>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer min-h-[36px]">
                      <input
                        type="checkbox"
                        checked={caseSensitive}
                        onChange={(e) => setCaseSensitive(e.target.checked)}
                        className="w-4 h-4 rounded accent-[#2563EB]"
                      />
                      <span>Match case</span>
                    </label>
                  </form>

                  {!fullExtraction && (
                    <div className="rounded-[12px] surface-subtle p-3 space-y-2 text-xs text-slate-600 dark:text-slate-400">
                      <p>
                        Press Search or click below to index all {pdfSession.pageCount} pages locally in browser memory.
                      </p>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={task.isBusy}
                        onClick={() => void handleExtractWholeDocument()}
                      >
                        Index Document Text Now
                      </Button>
                    </div>
                  )}

                  {fullExtraction && !fullExtraction.hasAnyText && (
                    <div
                      role="status"
                      className="rounded-[12px] border border-amber-500/45 bg-amber-50/90 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100"
                    >
                      This PDF has no extractable text layer to search (likely a scanned image PDF; OCR is not included in V1).
                    </div>
                  )}

                  {fullExtraction && fullExtraction.hasAnyText && searchQuery.trim() && searchResults && (
                    <div className="space-y-2.5">
                      <div
                        role="status"
                        aria-live="polite"
                        className="flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-mono tabular-nums font-semibold text-[#0A1124] dark:text-white">
                          {searchResults.totalMatches === 0
                            ? 'No matches found'
                            : `Match ${activeMatchIndex + 1} of ${searchResults.totalMatches} (${searchResults.matchingPageCount} ${searchResults.matchingPageCount === 1 ? 'page' : 'pages'})`}
                        </span>

                        {searchResults.totalMatches > 0 && (
                          <div className="flex items-center gap-1.5">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => handleStepMatch(-1)}
                              aria-label="Previous search match"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                              Prev
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => handleStepMatch(1)}
                              aria-label="Next search match"
                            >
                              Next
                              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </Button>
                          </div>
                        )}
                      </div>

                      {searchResults.matches.length > 0 && (
                        <div className="max-h-72 overflow-y-auto divide-y divide-slate-200/75 dark:divide-slate-800/75 border border-slate-200/75 dark:border-slate-800/75 rounded-[12px]">
                          {searchResults.matches.map((m, idx) => {
                            const active = idx === activeMatchIndex;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => handleSelectMatch(idx)}
                                aria-current={active ? 'true' : undefined}
                                className={`w-full text-left px-3 py-2.5 min-h-[44px] text-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] ${
                                  active
                                    ? 'bg-blue-500/12 dark:bg-blue-400/15'
                                    : 'hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
                                }`}
                              >
                                <p className="font-mono text-[11px] font-semibold text-[#1D4ED8] dark:text-cyan-300 tabular-nums">
                                  Page {m.pageNumber}
                                </p>
                                <p className="mt-0.5 text-slate-700 dark:text-slate-200 break-words leading-relaxed">
                                  {m.snippetBefore}
                                  <mark className="rounded px-0.5 bg-amber-300/80 dark:bg-amber-500/40 text-[#081022] dark:text-white font-semibold">
                                    {m.matchText}
                                  </mark>
                                  {m.snippetAfter}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </SurfaceCard>
          </div>
        </div>
      )}
    </div>
  );
}
