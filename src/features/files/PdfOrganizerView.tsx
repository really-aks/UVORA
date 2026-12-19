import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckSquare,
  Download,
  FileOutput,
  Layers,
  RotateCcw,
  RotateCw,
  Scissors,
  ShieldCheck,
  Square,
  Trash2,
  Undo2,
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
  exportSingleBlob,
  formatFileBytes,
  getDeviceFileLimits,
  getFileProductCapability,
  ingestBrowserFiles,
  normalizeUnknownFileError,
  useFileTask,
} from '../../lib/files/core';
import {
  type PdfDocumentSession,
  loadPdfDocumentSession,
} from '../../lib/files/engines/pdfDocumentEngine';
import {
  type OrganizerExportResult,
  type OrganizerPageItem,
  type OrganizerSourceDocument,
  type OrganizerSplitResult,
  buildFixedIntervalSplitGroups,
  buildOrganizedPdf,
  clearOrganizerSelection,
  computeEffectivePdfRotation,
  createOrganizerPagesForSource,
  loadOrganizerPdfSource,
  moveOrganizerPageById,
  parseOrganizerSplitGroups,
  pruneOrganizerSelection,
  restoreAllOrganizerPages,
  rotateOrganizerPages,
  selectAllActiveOrganizerPages,
  softDeleteOrganizerPages,
  splitOrganizedPdfIntoParts,
  toggleDeleteOrganizerPage,
} from '../../lib/files/engines/pdfOrganizerEngine';

interface LoadedOrganizerSource {
  record: IngestedFileRecord;
  sourceDoc: OrganizerSourceDocument;
  previewSession: PdfDocumentSession | null;
}

type SplitMode = 'ranges' | 'interval';

export function PdfOrganizerView() {
  const capability = useMemo(() => getFileProductCapability('file-pdf-organizer'), []);
  const limits = useMemo(() => getDeviceFileLimits(), []);
  const policy = useMemo(() => capability.buildIntakePolicy(), [capability]);

  const sessionStoreRef = useRef<FileSessionStore | null>(null);
  if (!sessionStoreRef.current) {
    sessionStoreRef.current = new FileSessionStore();
  }
  const previewSessionsRef = useRef<Map<string, PdfDocumentSession>>(new Map());

  const task = useFileTask<unknown>();

  const [sources, setSources] = useState<LoadedOrganizerSource[]>([]);
  const [pages, setPages] = useState<OrganizerPageItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [intakeError, setIntakeError] = useState<StructuredFileError | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Split configuration
  const [splitMode, setSplitMode] = useState<SplitMode>('ranges');
  const [rangeExpression, setRangeExpression] = useState('');
  const [pagesPerChunk, setPagesPerChunk] = useState('1');
  const [splitValidationError, setSplitValidationError] = useState<string | null>(null);

  // Latest generated output (cleared whenever plan mutates so summary is always truthful)
  const [lastPdfOutput, setLastPdfOutput] = useState<OrganizerExportResult | null>(null);
  const [pdfOutputFileName, setPdfOutputFileName] = useState('organized.pdf');
  const [lastSplitOutput, setLastSplitOutput] = useState<OrganizerSplitResult | null>(null);
  const [splitZipFileName, setSplitZipFileName] = useState('split-pages.zip');

  const destroyAllPreviewSessions = useCallback(async () => {
    const entries = Array.from(previewSessionsRef.current.values());
    previewSessionsRef.current.clear();
    await Promise.all(entries.map((s) => s.destroy().catch(() => undefined)));
  }, []);

  // Deterministic cleanup on unmount
  useEffect(() => {
    const store = sessionStoreRef.current;
    return () => {
      const entries = Array.from(previewSessionsRef.current.values());
      previewSessionsRef.current.clear();
      for (const s of entries) {
        void s.destroy();
      }
      store?.releaseAll();
    };
  }, []);

  const sourcesById = useMemo(() => {
    const map = new Map<string, OrganizerSourceDocument>();
    for (const s of sources) {
      map.set(s.sourceDoc.sourceDocId, s.sourceDoc);
    }
    return map;
  }, [sources]);

  const activePages = useMemo(() => pages.filter((p) => !p.deleted), [pages]);
  const deletedCount = pages.length - activePages.length;
  const totalInputBytes = useMemo(
    () => sources.reduce((sum, s) => sum + s.sourceDoc.sizeBytes, 0),
    [sources]
  );

  const invalidateOutputs = useCallback(() => {
    setLastPdfOutput(null);
    setLastSplitOutput(null);
    setSplitValidationError(null);
  }, []);

  const handleFilesSelected = async (files: File[]) => {
    setIntakeError(null);
    setStatusNotice(null);
    task.reset();
    const store = sessionStoreRef.current!;

    const batch = await ingestBrowserFiles(files, policy, {
      existingCount: store.count(),
      existingBatchBytes: store.totalBytes(),
      limits,
    });

    const intakeErrors: StructuredFileError[] = batch.rejected.map((r) => r.error);

    if (batch.accepted.length === 0) {
      if (intakeErrors.length > 0) {
        const primary = intakeErrors[0];
        setIntakeError(
          intakeErrors.length > 1
            ? {
                ...primary,
                detail: `${primary.detail} (${intakeErrors.length - 1} additional ${intakeErrors.length - 1 === 1 ? 'file was' : 'files were'} also skipped.)`,
              }
            : primary
        );
      }
      return;
    }

    const snap = await task.run(async (ctx) => {
      const addedSources: LoadedOrganizerSource[] = [];
      const loadErrors: StructuredFileError[] = [];

      for (let i = 0; i < batch.accepted.length; i += 1) {
        const record = batch.accepted[i];
        ctx.reportProgress(
          i,
          batch.accepted.length,
          `Loading "${record.originalName}" (${i + 1} of ${batch.accepted.length})…`
        );

        try {
          // Validate & load structurally with pdf-lib first (rejects encrypted/malformed independently)
          const sourceDoc = await loadOrganizerPdfSource(record.file, record.originalName, {
            limits,
            signal: ctx.signal,
            sourceDocId: record.id,
          });

          // Load lightweight PDF.js session for lazy thumbnails
          let previewSession: PdfDocumentSession | null = null;
          try {
            previewSession = await loadPdfDocumentSession(sourceDoc.bytes, {
              fileName: record.originalName,
              limits,
              signal: ctx.signal,
            });
            previewSessionsRef.current.set(sourceDoc.sourceDocId, previewSession);
          } catch {
            // Structural pdf-lib succeeded; thumbnail fallback displays cleanly if preview unavailable
            previewSession = null;
          }

          store.add(record);
          addedSources.push({ record, sourceDoc, previewSession });
        } catch (err) {
          const normalized = normalizeUnknownFileError(err);
          if (normalized.code === 'CANCELLED') {
            for (const added of addedSources) {
              if (added.previewSession) {
                previewSessionsRef.current.delete(added.sourceDoc.sourceDocId);
                await added.previewSession.destroy();
              }
              store.release(added.record.id);
            }
            throw err;
          }
          loadErrors.push(normalized);
        }

        ctx.reportProgress(
          i + 1,
          batch.accepted.length,
          `Loaded ${i + 1} of ${batch.accepted.length} PDF(s)`
        );
      }

      return { addedSources, loadErrors };
    }, 'Validating and loading PDFs…');

    if (snap.phase === 'succeeded' && snap.result) {
      const { addedSources, loadErrors } = snap.result as {
        addedSources: LoadedOrganizerSource[];
        loadErrors: StructuredFileError[];
      };
      const allErrors = [...intakeErrors, ...loadErrors];
      if (allErrors.length > 0) {
        const primary = allErrors[0];
        setIntakeError(
          allErrors.length > 1
            ? {
                ...primary,
                detail: `${primary.detail} (${allErrors.length - 1} additional ${allErrors.length - 1 === 1 ? 'file was' : 'files were'} also skipped.)`,
              }
            : primary
        );
      }
      if (addedSources.length > 0) {
        invalidateOutputs();
        setSources((prev) => [...prev, ...addedSources]);
        const newPages = addedSources.flatMap((s) => createOrganizerPagesForSource(s.sourceDoc));
        setPages((prev) => [...prev, ...newPages]);
        const skippedNote =
          allErrors.length > 0
            ? ` ${allErrors.length} ${allErrors.length === 1 ? 'file was' : 'files were'} skipped — see error details above.`
            : '';
        setStatusNotice(
          `Added ${addedSources.length} PDF ${addedSources.length === 1 ? 'file' : 'files'} (${newPages.length} ${newPages.length === 1 ? 'page' : 'pages'}).${skippedNote}`
        );
      }
    }
  };

  const handleRemoveSource = async (sourceDocId: string) => {
    invalidateOutputs();
    const preview = previewSessionsRef.current.get(sourceDocId);
    if (preview) {
      previewSessionsRef.current.delete(sourceDocId);
      await preview.destroy();
    }
    sessionStoreRef.current?.release(sourceDocId);

    setSources((prev) => prev.filter((s) => s.sourceDoc.sourceDocId !== sourceDocId));
    setPages((prev) => {
      const next = prev.filter((p) => p.sourceDocId !== sourceDocId);
      setSelectedIds((sel) => pruneOrganizerSelection(next, sel));
      return next;
    });
  };

  const handleReorderSource = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= sources.length) return;
    invalidateOutputs();
    const nextSources = [...sources];
    const [moved] = nextSources.splice(index, 1);
    nextSources.splice(target, 0, moved);
    setSources(nextSources);

    // Rebuild page order by source document order while keeping per-page rotations & deleted flags
    const pagesBySource = new Map<string, OrganizerPageItem[]>();
    for (const p of pages) {
      const list = pagesBySource.get(p.sourceDocId) ?? [];
      list.push(p);
      pagesBySource.set(p.sourceDocId, list);
    }
    const reorderedPages = nextSources.flatMap(
      (s) => pagesBySource.get(s.sourceDoc.sourceDocId) ?? []
    );
    setPages(reorderedPages);
  };

  const handleClearAll = async () => {
    task.cancel();
    task.reset();
    await destroyAllPreviewSessions();
    sessionStoreRef.current?.releaseAll();
    setSources([]);
    setPages([]);
    setSelectedIds(new Set());
    setIntakeError(null);
    setStatusNotice(null);
    invalidateOutputs();
  };

  // --- PAGE MODEL ACTIONS ---
  const handleToggleSelect = (pageId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(pageId)) next.delete(pageId);
      else next.add(pageId);
      return next;
    });
  };

  const handleMovePage = (pageId: string, dir: 'earlier' | 'later') => {
    invalidateOutputs();
    setPages((prev) => moveOrganizerPageById(prev, pageId, dir));
  };

  const handleRotateSingle = (pageId: string, delta: 90 | -90 = 90) => {
    invalidateOutputs();
    setPages((prev) => rotateOrganizerPages(prev, new Set([pageId]), delta));
  };

  const handleRotateSelected = (delta: 90 | -90 = 90) => {
    if (selectedIds.size === 0) return;
    invalidateOutputs();
    setPages((prev) => rotateOrganizerPages(prev, selectedIds, delta));
    setStatusNotice(`Rotated ${selectedIds.size} selected page(s) by ${delta > 0 ? '+90°' : '-90°'}.`);
  };

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0) return;
    invalidateOutputs();
    setPages((prev) => {
      const next = softDeleteOrganizerPages(prev, selectedIds);
      setSelectedIds(pruneOrganizerSelection(next, selectedIds));
      return next;
    });
    setStatusNotice('Selected page(s) marked for removal from the exported copy (source PDF unchanged).');
  };

  const handleToggleDeleteSingle = (pageId: string) => {
    invalidateOutputs();
    setPages((prev) => {
      const next = toggleDeleteOrganizerPage(prev, pageId);
      setSelectedIds((sel) => pruneOrganizerSelection(next, sel));
      return next;
    });
  };

  const handleRestoreAllDeleted = () => {
    invalidateOutputs();
    setPages((prev) => restoreAllOrganizerPages(prev));
    setStatusNotice('Restored all deleted pages.');
  };

  const handleResetPlan = () => {
    invalidateOutputs();
    const freshPages = sources.flatMap((s) => createOrganizerPagesForSource(s.sourceDoc));
    setPages(freshPages);
    setSelectedIds(clearOrganizerSelection());
    setStatusNotice('Reset page order, rotations, and deletions back to original input order.');
  };

  // --- EXPORT / EXTRACT / SPLIT ACTIONS ---
  const handleBuildFullOrMergedPdf = async () => {
    if (activePages.length === 0) {
      setIntakeError({
        code: 'EMPTY_FILE',
        title: 'No active pages left to export',
        detail: 'Restore at least one page before building an output PDF.',
        recoveryHint: 'Click "Restore deleted" to bring back removed pages.',
      });
      return;
    }

    setIntakeError(null);
    setLastSplitOutput(null);
    const primaryName = sources[0]?.sourceDoc.fileName ?? 'document.pdf';
    const defaultName = buildExportFilename(
      primaryName,
      sources.length > 1 ? 'merged' : 'organized',
      'pdf'
    );

    const opLabel =
      sources.length > 1
        ? `Merged ${sources.length} PDFs (${activePages.length} pages)`
        : `Organized PDF copy (${activePages.length} of ${pages.length} pages kept)`;

    const snap = await task.run(async (ctx) => {
      return buildOrganizedPdf(sourcesById, pages, {
        outputFileName: defaultName,
        operationLabel: opLabel,
        limits,
        signal: ctx.signal,
        onProgress: (completed, total, label) => ctx.reportProgress(completed, total, label),
      });
    }, 'Building new PDF…');

    if (snap.phase === 'succeeded' && snap.result) {
      const res = snap.result as OrganizerExportResult;
      setLastPdfOutput(res);
      setPdfOutputFileName(res.summary.fileName);
      setStatusNotice(`${res.operationLabel} ready (${formatFileBytes(res.summary.outputBytes)}).`);
    }
  };

  const handleExtractSelectedPdf = async () => {
    const selectedPages = pages.filter((p) => !p.deleted && selectedIds.has(p.id));
    if (selectedPages.length === 0) {
      setIntakeError({
        code: 'EMPTY_FILE',
        title: 'No pages selected for extraction',
        detail: 'Select one or more pages first to extract them into a separate PDF.',
        recoveryHint: 'Tap page checkboxes or click "Select all", then try Extract Selected.',
      });
      return;
    }

    setIntakeError(null);
    setLastSplitOutput(null);
    const primaryName = sources[0]?.sourceDoc.fileName ?? 'document.pdf';
    const defaultName = buildExportFilename(primaryName, 'extracted', 'pdf');

    const snap = await task.run(async (ctx) => {
      return buildOrganizedPdf(sourcesById, selectedPages, {
        outputFileName: defaultName,
        operationLabel: `Extracted ${selectedPages.length} selected ${selectedPages.length === 1 ? 'page' : 'pages'}`,
        limits,
        signal: ctx.signal,
        onProgress: (completed, total, label) => ctx.reportProgress(completed, total, label),
      });
    }, 'Extracting selected pages…');

    if (snap.phase === 'succeeded' && snap.result) {
      const res = snap.result as OrganizerExportResult;
      setLastPdfOutput(res);
      setPdfOutputFileName(res.summary.fileName);
      setStatusNotice(`${res.operationLabel} ready (${formatFileBytes(res.summary.outputBytes)}).`);
    }
  };

  const handleRunSplit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSplitValidationError(null);
    setIntakeError(null);
    setLastPdfOutput(null);

    if (activePages.length === 0) {
      setSplitValidationError('Restore at least one active page before splitting.');
      return;
    }

    const parsed =
      splitMode === 'ranges'
        ? parseOrganizerSplitGroups(rangeExpression, activePages.length)
        : buildFixedIntervalSplitGroups(activePages.length, Number.parseInt(pagesPerChunk, 10));

    if (!parsed.ok) {
      setSplitValidationError(parsed.error);
      return;
    }

    const baseName = sources[0]?.sourceDoc.fileName ?? 'document.pdf';
    const snap = await task.run(async (ctx) => {
      return splitOrganizedPdfIntoParts(sourcesById, activePages, parsed.groups, {
        baseFileName: baseName,
        limits,
        signal: ctx.signal,
        onProgress: (completed, total, label) => ctx.reportProgress(completed, total, label),
      });
    }, 'Splitting PDF…');

    if (snap.phase === 'succeeded' && snap.result) {
      const res = snap.result as OrganizerSplitResult;
      setLastSplitOutput(res);
      setSplitZipFileName(res.summary.fileName);
      setStatusNotice(res.operationLabel);
    }
  };

  const handleTriggerDownload = (blob: Blob, fileName: string, sourceBytes?: number | null) => {
    try {
      exportSingleBlob(blob, fileName, { sourceBytes: sourceBytes ?? null });
    } catch (err) {
      setIntakeError(normalizeUnknownFileError(err));
    }
  };

  const visibleError = task.snapshot.error ?? intakeError;
  const hasSoftWarning = sources.some((s) =>
    s.record.warnings.some((w) => w.code === 'LARGE_FILE_SOFT_WARNING')
  );

  return (
    <div className="space-y-5">
      {/* Intake Dropzone (supports 1 or multiple PDFs for organizing or merging) */}
      <FileDropzoneIntake
        policy={policy}
        title="Drop one or more PDFs to reorder, rotate, delete, extract, split, or merge"
        description="Your original PDF files are never altered. Add multiple PDFs to merge them in your exact chosen order."
        acceptedFormatsLabel={`Unencrypted PDFs (.pdf, up to ${policy.maxFiles} files)`}
        buttonLabel={sources.length > 0 ? 'Add more PDFs (merge)' : 'Choose PDF file(s)'}
        compact={sources.length > 0}
        disabled={task.isBusy}
        onFilesSelected={handleFilesSelected}
      />

      {/* Local Privacy Notice */}
      <div className="rounded-[16px] surface-subtle px-4 py-3 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
        <ShieldCheck
          className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
          aria-hidden="true"
        />
        <p className="leading-relaxed">
          <span className="font-semibold text-[#0A1124] dark:text-white">
            Non-destructive &amp; browser-local.
          </span>{' '}
          Every export creates a brand-new PDF file without touching your originals. Batch memory limit on this {limits.tier} device: {formatFileBytes(limits.totalBatchLimitBytes)}.
        </p>
      </div>

      {/* Live Progress */}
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
          task.reset();
        }}
      />

      {/* Status Confirmation */}
      {statusNotice && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[12px] border border-emerald-500/40 bg-emerald-50/85 dark:bg-emerald-950/35 px-3.5 py-2.5 text-xs text-emerald-950 dark:text-emerald-100"
        >
          {statusNotice}
        </div>
      )}

      {/* Loaded Source PDFs Strip (Controls Merge Order & File Removal) */}
      {sources.length > 0 && (
        <SurfaceCard variant="solid" accentEdge="blue" className="p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#0A1124] dark:text-white">
                Source PDF Files ({sources.length}/{policy.maxFiles})
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                Combined input: {formatFileBytes(totalInputBytes)} /{' '}
                {formatFileBytes(limits.totalBatchLimitBytes)} · Active output pages: {activePages.length}
                {deletedCount > 0 ? ` (${deletedCount} removed)` : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="ghost" size="sm" onClick={handleResetPlan} disabled={task.isBusy}>
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset edits
              </Button>
              <Button variant="ghost" size="sm" onClick={() => void handleClearAll()}>
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Clear all
              </Button>
            </div>
          </div>

          {hasSoftWarning && (
            <div
              role="status"
              className="rounded-[12px] border border-blue-400/35 bg-blue-50/80 dark:bg-blue-950/35 px-3.5 py-2.5 text-xs text-blue-950 dark:text-blue-100"
            >
              One or more PDFs exceed the soft memory advisory ({formatFileBytes(limits.softWarningBytes)}) for this {limits.tier} device. Exports may take a few extra seconds.
            </div>
          )}

          <div className="divide-y divide-slate-200/75 dark:divide-slate-800/75 border border-slate-200/75 dark:border-slate-800/75 rounded-[12px] overflow-hidden">
            {sources.map((src, idx) => (
              <div
                key={src.sourceDoc.sourceDocId}
                className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-[#0A1124] dark:text-white break-all">
                    <span className="font-mono text-slate-500 dark:text-slate-400 mr-1.5 tabular-nums">
                      {idx + 1}.
                    </span>
                    {src.sourceDoc.fileName}
                  </p>
                  <p className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {src.sourceDoc.pageCount}{' '}
                    {src.sourceDoc.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                    {formatFileBytes(src.sourceDoc.sizeBytes)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {sources.length > 1 && (
                    <>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={idx === 0 || task.isBusy}
                        onClick={() => handleReorderSource(idx, -1)}
                        aria-label={`Move ${src.sourceDoc.fileName} earlier in merge order`}
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={idx === sources.length - 1 || task.isBusy}
                        onClick={() => handleReorderSource(idx, 1)}
                        aria-label={`Move ${src.sourceDoc.fileName} later in merge order`}
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={task.isBusy}
                    onClick={() => void handleRemoveSource(src.sourceDoc.sourceDocId)}
                    aria-label={`Remove ${src.sourceDoc.fileName}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </SurfaceCard>
      )}

      {/* Visual Page Board & Selection Toolbar */}
      {pages.length > 0 && (
        <div className="space-y-4">
          <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-4">
            {/* Selection & Batch Actions Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200/75 dark:border-slate-800/75">
              <div className="space-y-0.5">
                <h2 className="text-sm sm:text-base font-bold text-[#0A1124] dark:text-white">
                  Page Order &amp; Selection
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                  {selectedIds.size} selected · {activePages.length} active
                  {deletedCount > 0 ? ` · ${deletedCount} deleted` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={activePages.length === 0 || task.isBusy}
                  onClick={() => setSelectedIds(selectAllActiveOrganizerPages(pages))}
                >
                  <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
                  Select all
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={selectedIds.size === 0 || task.isBusy}
                  onClick={() => setSelectedIds(clearOrganizerSelection())}
                >
                  <Square className="w-3.5 h-3.5" aria-hidden="true" />
                  Clear
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={selectedIds.size === 0 || task.isBusy}
                  onClick={() => handleRotateSelected(90)}
                >
                  <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Rotate +90°
                </Button>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={selectedIds.size === 0 || task.isBusy}
                  onClick={handleDeleteSelected}
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Delete selected
                </Button>

                {deletedCount > 0 && (
                  <Button
                    variant="tinted"
                    size="sm"
                    disabled={task.isBusy}
                    onClick={handleRestoreAllDeleted}
                  >
                    <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Restore ({deletedCount})
                  </Button>
                )}
              </div>
            </div>

            {/* Responsive Thumbnail Grid (Accessible Buttons — Never Hover-Only) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {pages.map((item, idx) => {
                const isSelected = selectedIds.has(item.id);
                const sourceEntry = sources.find(
                  (s) => s.sourceDoc.sourceDocId === item.sourceDocId
                );
                const effectiveRot = computeEffectivePdfRotation(
                  item.baseRotation,
                  item.extraRotation
                );
                const activePos = item.deleted
                  ? null
                  : activePages.findIndex((p) => p.id === item.id) + 1;

                return (
                  <div
                    key={item.id}
                    className={`rounded-[14px] border p-3 flex flex-col gap-2.5 transition-colors ${
                      item.deleted
                        ? 'border-rose-400/45 bg-rose-50/45 dark:bg-rose-950/20 opacity-75'
                        : isSelected
                          ? 'border-[#3B82F6] bg-blue-500/8 dark:bg-blue-400/12'
                          : 'border-slate-200/85 dark:border-slate-800/85 surface-subtle'
                    }`}
                  >
                    {/* Header Row: Checkbox + Position + Rotation */}
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 min-h-[44px] cursor-pointer text-xs font-semibold text-[#0A1124] dark:text-white">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={item.deleted || task.isBusy}
                          onChange={() => handleToggleSelect(item.id)}
                          aria-label={`Select page ${activePos ?? idx + 1} from ${item.sourceFileName}`}
                          className="w-4 h-4 rounded accent-[#2563EB]"
                        />
                        <span className="font-mono tabular-nums">
                          {item.deleted ? 'Removed' : `Page ${activePos}`}
                        </span>
                      </label>

                      <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {effectiveRot}°
                      </span>
                    </div>

                    {/* Lazy Low-Res Thumbnail */}
                    <div className="w-full max-w-[180px] sm:max-w-none mx-auto">
                      <PdfPageThumbnail
                        session={sourceEntry?.previewSession ?? null}
                        sourcePageIndex={item.sourcePageIndex}
                        extraRotation={item.extraRotation}
                        maxWidth={168}
                        label={`Page ${item.sourcePageIndex + 1} of ${item.sourceFileName}, rotated ${effectiveRot} degrees`}
                      />
                    </div>

                    {/* Source Reference */}
                    <p
                      className="text-[11px] text-slate-600 dark:text-slate-400 truncate font-mono tabular-nums"
                      title={`${item.sourceFileName} · Source page ${item.sourcePageIndex + 1}`}
                    >
                      {sources.length > 1
                        ? `${item.sourceFileName} · p.${item.sourcePageIndex + 1}`
                        : `Original page ${item.sourcePageIndex + 1}`}
                    </p>

                    {/* Accessible Touch/Keyboard Controls */}
                    <div className="grid grid-cols-4 gap-1.5 pt-1">
                      <button
                        type="button"
                        disabled={idx === 0 || task.isBusy}
                        onClick={() => handleMovePage(item.id, 'earlier')}
                        aria-label={`Move page ${idx + 1} earlier`}
                        className="min-h-[44px] rounded-[10px] border border-slate-300/80 dark:border-slate-700/80 bg-white/75 dark:bg-slate-900/70 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                      >
                        <ArrowUp className="w-4 h-4 sm:hidden" aria-hidden="true" />
                        <ArrowLeft className="w-4 h-4 hidden sm:block" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        disabled={idx === pages.length - 1 || task.isBusy}
                        onClick={() => handleMovePage(item.id, 'later')}
                        aria-label={`Move page ${idx + 1} later`}
                        className="min-h-[44px] rounded-[10px] border border-slate-300/80 dark:border-slate-700/80 bg-white/75 dark:bg-slate-900/70 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                      >
                        <ArrowDown className="w-4 h-4 sm:hidden" aria-hidden="true" />
                        <ArrowRight className="w-4 h-4 hidden sm:block" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        disabled={item.deleted || task.isBusy}
                        onClick={() => handleRotateSingle(item.id, 90)}
                        aria-label={`Rotate page ${idx + 1} clockwise by 90 degrees`}
                        className="min-h-[44px] rounded-[10px] border border-slate-300/80 dark:border-slate-700/80 bg-white/75 dark:bg-slate-900/70 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                      >
                        <RotateCw className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        disabled={task.isBusy}
                        onClick={() => handleToggleDeleteSingle(item.id)}
                        aria-label={
                          item.deleted
                            ? `Restore page ${idx + 1}`
                            : `Delete page ${idx + 1} from export`
                        }
                        className={`min-h-[44px] rounded-[10px] border inline-flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                          item.deleted
                            ? 'border-emerald-500/45 bg-emerald-50/80 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300'
                            : 'border-slate-300/80 dark:border-slate-700/80 bg-white/75 dark:bg-slate-900/70 text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {item.deleted ? (
                          <Undo2 className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Primary Build Actions: Export Organized/Merged PDF & Extract Selected */}
            <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-200/75 dark:border-slate-800/75">
              <Button
                variant="primary"
                size="md"
                disabled={activePages.length === 0 || task.isBusy}
                onClick={() => void handleBuildFullOrMergedPdf()}
              >
                <Layers className="w-4 h-4" aria-hidden="true" />
                {sources.length > 1
                  ? `Build Merged PDF (${activePages.length} pages)`
                  : `Build Organized PDF (${activePages.length} ${activePages.length === 1 ? 'page' : 'pages'})`}
              </Button>

              <Button
                variant="secondary"
                size="md"
                disabled={selectedIds.size === 0 || task.isBusy}
                onClick={() => void handleExtractSelectedPdf()}
              >
                <FileOutput className="w-4 h-4" aria-hidden="true" />
                Extract Selected ({selectedIds.size})
              </Button>
            </div>
          </SurfaceCard>

          {/* Split by 1-Based Page Ranges or Every N Pages */}
          <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scissors className="w-4 h-4 text-[#1D4ED8] dark:text-cyan-300" aria-hidden="true" />
                <h2 className="text-sm sm:text-base font-bold text-[#0A1124] dark:text-white">
                  Split Active Pages into Separate PDFs
                </h2>
              </div>

              <div className="inline-flex rounded-[10px] surface-subtle p-1 gap-1">
                <button
                  type="button"
                  aria-pressed={splitMode === 'ranges'}
                  onClick={() => {
                    setSplitMode('ranges');
                    setSplitValidationError(null);
                  }}
                  className={`min-h-[44px] sm:min-h-[36px] px-3 rounded-[8px] text-xs font-semibold cursor-pointer ${
                    splitMode === 'ranges'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Custom Ranges
                </button>
                <button
                  type="button"
                  aria-pressed={splitMode === 'interval'}
                  onClick={() => {
                    setSplitMode('interval');
                    setSplitValidationError(null);
                  }}
                  className={`min-h-[44px] sm:min-h-[36px] px-3 rounded-[8px] text-xs font-semibold cursor-pointer ${
                    splitMode === 'interval'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Every N Pages
                </button>
              </div>
            </div>

            <form onSubmit={handleRunSplit} className="space-y-2.5">
              {splitMode === 'ranges' ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="uvora-split-ranges"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    1-based active page ranges (1–{activePages.length}). Separate multiple output PDFs with semicolons, e.g. <span className="font-mono">1-2; 3</span>
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="uvora-split-ranges"
                      type="text"
                      value={rangeExpression}
                      onChange={(e) => {
                        setRangeExpression(e.target.value);
                        setSplitValidationError(null);
                      }}
                      placeholder={
                        activePages.length >= 2
                          ? `e.g. 1-${Math.ceil(activePages.length / 2)}; ${Math.ceil(activePages.length / 2) + 1}-${activePages.length}`
                          : '1'
                      }
                      spellCheck={false}
                      className="flex-1 min-h-[44px] rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white/80 dark:bg-slate-900/70 px-3 font-mono text-xs sm:text-sm text-[#081022] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                    />
                    <Button
                      variant="secondary"
                      size="md"
                      type="submit"
                      disabled={activePages.length === 0 || task.isBusy}
                    >
                      <Scissors className="w-4 h-4" aria-hidden="true" />
                      Split PDF
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="uvora-split-interval"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                    >
                      Pages per output PDF (1–{Math.max(1, activePages.length)})
                    </label>
                    <input
                      id="uvora-split-interval"
                      type="number"
                      min={1}
                      max={Math.max(1, activePages.length)}
                      value={pagesPerChunk}
                      onChange={(e) => {
                        setPagesPerChunk(e.target.value);
                        setSplitValidationError(null);
                      }}
                      className="w-32 min-h-[44px] rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white/80 dark:bg-slate-900/70 px-3 font-mono text-sm tabular-nums text-[#081022] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                    />
                  </div>
                  <Button
                    variant="secondary"
                    size="md"
                    type="submit"
                    disabled={activePages.length === 0 || task.isBusy}
                  >
                    <Scissors className="w-4 h-4" aria-hidden="true" />
                    Split Every {pagesPerChunk || '1'} Page(s)
                  </Button>
                </div>
              )}

              {splitValidationError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-rose-700 dark:text-rose-300"
                >
                  {splitValidationError}
                </p>
              )}
            </form>
          </SurfaceCard>

          {/* Output Summary & Download Bar — Single Organized / Extracted / Merged PDF */}
          {lastPdfOutput && (
            <div className="space-y-2.5">
              <SurfaceCard variant="subtle" className="p-3.5 text-xs text-slate-700 dark:text-slate-200 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="text-[#0A1124] dark:text-white">
                    {lastPdfOutput.operationLabel}
                  </strong>{' '}
                  · {lastPdfOutput.sourceFileCount} source{' '}
                  {lastPdfOutput.sourceFileCount === 1 ? 'file' : 'files'} →{' '}
                  <span className="font-mono tabular-nums font-semibold">
                    {lastPdfOutput.pageCount}{' '}
                    {lastPdfOutput.pageCount === 1 ? 'page' : 'pages'}
                  </span>
                </span>
                <span className="font-mono tabular-nums">
                  {formatFileBytes(lastPdfOutput.summary.outputBytes)}
                </span>
              </SurfaceCard>

              <ExportActionBar
                fileName={pdfOutputFileName}
                onFileNameChange={setPdfOutputFileName}
                outputBytes={lastPdfOutput.summary.outputBytes}
                sourceBytes={lastPdfOutput.summary.sourceBytes}
                primaryLabel="Download New PDF"
                disabled={task.isBusy}
                onExport={(sanitizedName) => {
                  const finalName = sanitizedName.toLowerCase().endsWith('.pdf')
                    ? sanitizedName
                    : `${sanitizedName}.pdf`;
                  handleTriggerDownload(
                    lastPdfOutput.blob,
                    finalName,
                    lastPdfOutput.summary.sourceBytes
                  );
                }}
              />
            </div>
          )}

          {/* Output Summary & Download List — Split PDFs (+ ZIP Bundle when >=2 parts) */}
          {lastSplitOutput && (
            <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#0A1124] dark:text-white">
                    {lastSplitOutput.operationLabel}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                    {lastSplitOutput.parts.length} output{' '}
                    {lastSplitOutput.parts.length === 1 ? 'PDF' : 'PDFs'} ·{' '}
                    {lastSplitOutput.totalOutputPages} total pages
                  </p>
                </div>

                {lastSplitOutput.zipBundle && (
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() =>
                      handleTriggerDownload(
                        lastSplitOutput.zipBundle!.blob,
                        splitZipFileName
                      )
                    }
                  >
                    <Archive className="w-4 h-4" aria-hidden="true" />
                    Download All as .ZIP ({formatFileBytes(lastSplitOutput.zipBundle.summary.outputBytes)})
                  </Button>
                )}
              </div>

              <div className="divide-y divide-slate-200/75 dark:divide-slate-800/75 border border-slate-200/75 dark:border-slate-800/75 rounded-[12px] overflow-hidden">
                {lastSplitOutput.parts.map((part) => (
                  <div
                    key={part.fileName}
                    className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-mono font-semibold text-[#0A1124] dark:text-white break-all">
                        {part.fileName}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        Range {part.label} · {part.pageCount}{' '}
                        {part.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                        {formatFileBytes(part.bytes.byteLength)}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleTriggerDownload(part.blob, part.fileName)}
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      Download
                    </Button>
                  </div>
                ))}
              </div>
            </SurfaceCard>
          )}
        </div>
      )}
    </div>
  );
}
