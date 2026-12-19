import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Folder,
  FolderArchive,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import {
  ExportActionBar,
  FileDropzoneIntake,
  FileErrorAlert,
  TaskProgressBanner,
} from '../../components/files/shared';
import {
  type BuiltMultiFileZip,
  type FileIntakePolicy,
  FileSessionStore,
  type IngestedFileRecord,
  type StructuredFileError,
  deduplicateEntryNames,
  exportSingleBlob,
  formatFileBytes,
  getDeviceFileLimits,
  getFileProductCapability,
  ingestBrowserFiles,
  useFileTask,
} from '../../lib/files/core';
import {
  MAX_ZIP_CREATE_FILES,
  ZIP_COMPRESSION_PRESETS,
  type ZipArchiveEntryInfo,
  type ZipArchiveInspection,
  type ZipCompressionPreset,
  createZipArchive,
  extractZipEntrySafely,
  inspectZipArchive,
  previewSafeZipTextEntry,
} from '../../lib/files/engines/zipEngine';

type ZipStudioMode = 'inspect' | 'create';
type EntryFilterMode = 'all' | 'files' | 'blocked';

interface QueuedCreateItem {
  record: IngestedFileRecord;
  virtualPath: string;
}

export function ZipArchiveStudioView() {
  const capability = useMemo(() => getFileProductCapability('file-archive-inspector'), []);
  const limits = useMemo(() => getDeviceFileLimits(), []);
  const inspectPolicy = useMemo(() => capability.buildIntakePolicy(), [capability]);

  // Create Mode accepts arbitrary user files safely (up to 50 files, device-tiered batch cap)
  const createPolicy = useMemo<FileIntakePolicy>(
    () => ({
      toolId: 'file-archive-creator',
      acceptAttribute: '*/*',
      allowedFormats: [],
      maxFiles: MAX_ZIP_CREATE_FILES,
      maxSingleFileBytes: limits.standardHardLimitBytes,
      maxTotalBatchBytes: limits.totalBatchLimitBytes,
      softWarningBytes: limits.softWarningBytes,
      requireMagicByteMatch: false,
      allowUnknownBinary: true,
      allowEmptyFiles: true,
    }),
    [limits]
  );

  const inspectStoreRef = useRef<FileSessionStore | null>(null);
  const createStoreRef = useRef<FileSessionStore | null>(null);
  if (!inspectStoreRef.current) inspectStoreRef.current = new FileSessionStore();
  if (!createStoreRef.current) createStoreRef.current = new FileSessionStore();

  const task = useFileTask<unknown>();

  const [searchParams] = useSearchParams();
  const initialMode: ZipStudioMode =
    searchParams.get('mode') === 'create' ? 'create' : 'inspect';
  const [mode, setMode] = useState<ZipStudioMode>(initialMode);
  useEffect(() => {
    const requested = searchParams.get('mode');
    if (requested === 'create' || requested === 'inspect') {
      setMode(requested);
    }
  }, [searchParams]);
  const [intakeError, setIntakeError] = useState<StructuredFileError | null>(null);

  // Inspect / Extract State
  const [activeArchiveRecord, setActiveArchiveRecord] = useState<IngestedFileRecord | null>(null);
  const [inspection, setInspection] = useState<ZipArchiveInspection | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [entryFilter, setEntryFilter] = useState<EntryFilterMode>('all');
  const [extractingPath, setExtractingPath] = useState<string | null>(null);
  const [lastExtractedNotice, setLastExtractedNotice] = useState<string | null>(null);
  const [textPreview, setTextPreview] = useState<{
    path: string;
    text: string;
    truncated: boolean;
    byteLength: number;
  } | null>(null);

  // Create ZIP State
  const [queuedItems, setQueuedItems] = useState<QueuedCreateItem[]>([]);
  const [archiveFileName, setArchiveFileName] = useState('uvora-bundle.zip');
  const [preset, setPreset] = useState<ZipCompressionPreset>('balanced');
  const [builtZip, setBuiltZip] = useState<BuiltMultiFileZip | null>(null);

  useEffect(() => {
    const inspectStore = inspectStoreRef.current;
    const createStore = createStoreRef.current;
    return () => {
      inspectStore?.releaseAll();
      createStore?.releaseAll();
    };
  }, []);

  const filteredEntries = useMemo(() => {
    if (!inspection) return [];
    const q = searchQuery.trim().toLowerCase();
    return inspection.entries.filter((entry) => {
      if (entryFilter === 'files' && entry.isDirectory) return false;
      if (entryFilter === 'blocked' && entry.isSafePath && !entry.isEncrypted) return false;
      if (q && !entry.path.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [inspection, searchQuery, entryFilter]);

  const resolvedCreateNames = useMemo(
    () => deduplicateEntryNames(queuedItems.map((item) => item.virtualPath)),
    [queuedItems]
  );

  const totalCreateInputBytes = useMemo(
    () => queuedItems.reduce((sum, item) => sum + item.record.sizeBytes, 0),
    [queuedItems]
  );

  const runInspectArchive = async (record: IngestedFileRecord) => {
    setIntakeError(null);
    setTextPreview(null);
    setLastExtractedNotice(null);

    const snap = await task.run(async (ctx) => {
      return inspectZipArchive(record.file, record.originalName, {
        limits,
        signal: ctx.signal,
        onProgress: (completed, total, label) => ctx.reportProgress(completed, total, label),
      });
    }, 'Inspecting ZIP central directory…');

    if (snap.phase === 'succeeded' && snap.result) {
      setInspection(snap.result as ZipArchiveInspection);
    } else if (snap.phase === 'failed') {
      setInspection(null);
    }
  };

  const handleInspectFilesSelected = async (files: File[]) => {
    setIntakeError(null);
    task.reset();
    const store = inspectStoreRef.current!;

    const batch = await ingestBrowserFiles(files, inspectPolicy, { limits });
    if (batch.rejected.length > 0) {
      setIntakeError(batch.rejected[0].error);
      return;
    }

    if (batch.accepted.length > 0) {
      store.releaseAll();
      const record = batch.accepted[0];
      store.add(record);
      setActiveArchiveRecord(record);
      setSearchQuery('');
      setEntryFilter('all');
      await runInspectArchive(record);
    }
  };

  const handleExtractEntry = async (entry: ZipArchiveEntryInfo) => {
    if (!activeArchiveRecord || entry.isDirectory || !entry.isSafePath || entry.isEncrypted) {
      return;
    }
    setIntakeError(null);
    setExtractingPath(entry.path);

    try {
      const snap = await task.run(async (ctx) => {
        ctx.reportProgress(0, 0, `Extracting ${entry.name} safely…`);
        const extracted = await extractZipEntrySafely(activeArchiveRecord.file, entry.path, {
          limits,
          signal: ctx.signal,
        });
        exportSingleBlob(extracted.blob, extracted.safeDownloadName, {
          sourceBytes: entry.compressedBytes,
        });
        return extracted;
      }, `Extracting ${entry.name}…`);

      if (snap.phase === 'succeeded' && snap.result) {
        const res = snap.result as Awaited<ReturnType<typeof extractZipEntrySafely>>;
        setLastExtractedNotice(
          `Downloaded "${res.safeDownloadName}" (${formatFileBytes(res.actualBytes)} · ${res.detectedLabel}).`
        );
      }
    } finally {
      setExtractingPath(null);
    }
  };

  const handlePreviewEntry = async (entry: ZipArchiveEntryInfo) => {
    if (!activeArchiveRecord || !entry.canPreviewSafeText) return;
    setIntakeError(null);
    const snap = await task.run(async (ctx) => {
      ctx.reportProgress(0, 0, `Reading safe text preview for ${entry.name}…`);
      return previewSafeZipTextEntry(activeArchiveRecord.file, entry.path, {
        signal: ctx.signal,
      });
    }, `Previewing ${entry.name}…`);

    if (snap.phase === 'succeeded' && snap.result) {
      const res = snap.result as { text: string; truncated: boolean; byteLength: number };
      setTextPreview({
        path: entry.path,
        text: res.text,
        truncated: res.truncated,
        byteLength: res.byteLength,
      });
    }
  };

  const handleClearInspect = () => {
    task.cancel();
    task.reset();
    inspectStoreRef.current?.releaseAll();
    setActiveArchiveRecord(null);
    setInspection(null);
    setTextPreview(null);
    setLastExtractedNotice(null);
    setIntakeError(null);
  };

  // --- CREATE MODE HANDLERS ---
  const handleCreateFilesSelected = async (files: File[]) => {
    setIntakeError(null);
    setBuiltZip(null);
    const store = createStoreRef.current!;

    const batch = await ingestBrowserFiles(files, createPolicy, {
      existingCount: store.count(),
      existingBatchBytes: store.totalBytes(),
      limits,
    });

    if (batch.rejected.length > 0) {
      setIntakeError(batch.rejected[0].error);
    }

    if (batch.accepted.length > 0) {
      store.addMany(batch.accepted);
      setQueuedItems((prev) => [
        ...prev,
        ...batch.accepted.map((record) => ({
          record,
          virtualPath: record.originalName,
        })),
      ]);
    }
  };

  const handleUpdateVirtualPath = (id: string, nextPath: string) => {
    setBuiltZip(null);
    setQueuedItems((prev) =>
      prev.map((item) => (item.record.id === id ? { ...item, virtualPath: nextPath } : item))
    );
  };

  const handleRemoveQueuedItem = (id: string) => {
    createStoreRef.current?.release(id);
    setBuiltZip(null);
    setQueuedItems((prev) => prev.filter((item) => item.record.id !== id));
  };

  const handleClearCreateQueue = () => {
    task.cancel();
    task.reset();
    createStoreRef.current?.releaseAll();
    setQueuedItems([]);
    setBuiltZip(null);
    setIntakeError(null);
  };

  const handleBuildZip = async () => {
    if (queuedItems.length === 0) return;
    setIntakeError(null);
    setBuiltZip(null);

    const snap = await task.run(async (ctx) => {
      return createZipArchive(
        queuedItems.map((item) => ({
          name: item.virtualPath || item.record.originalName,
          data: item.record.file,
        })),
        {
          archiveFileName,
          preset,
          limits,
          signal: ctx.signal,
          onProgress: (completed, total, label) => ctx.reportProgress(completed, total, label),
        }
      );
    }, 'Building ZIP archive…');

    if (snap.phase === 'succeeded' && snap.result) {
      setBuiltZip(snap.result as BuiltMultiFileZip);
    }
  };

  const handleInspectBuiltZip = async () => {
    if (!builtZip) return;
    const generatedFile = new File([builtZip.blob], builtZip.summary.fileName, {
      type: 'application/zip',
      lastModified: Date.now(),
    });
    setMode('inspect');
    await handleInspectFilesSelected([generatedFile]);
  };

  const visibleError = task.snapshot.error ?? intakeError;

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label="ZIP Archive Studio mode"
        className="inline-flex flex-wrap rounded-[16px] surface-subtle p-1.5 gap-1.5"
      >
        <button
          id="zip-tab-inspect"
          type="button"
          role="tab"
          aria-selected={mode === 'inspect'}
          aria-controls="zip-panel-inspect"
          onClick={() => {
            setMode('inspect');
            setIntakeError(null);
            if (!task.isBusy) task.reset();
          }}
          className={`min-h-[44px] px-4 py-2 rounded-[12px] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
            mode === 'inspect'
              ? 'aurora-cta text-white'
              : 'text-slate-700 dark:text-slate-300 hover:text-[#0A1124] dark:hover:text-white'
          }`}
        >
          <FolderArchive className="w-4 h-4" aria-hidden="true" />
          <span>Inspect &amp; Extract ZIP</span>
        </button>

        <button
          id="zip-tab-create"
          type="button"
          role="tab"
          aria-selected={mode === 'create'}
          aria-controls="zip-panel-create"
          onClick={() => {
            setMode('create');
            setIntakeError(null);
            if (!task.isBusy) task.reset();
          }}
          className={`min-h-[44px] px-4 py-2 rounded-[12px] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
            mode === 'create'
              ? 'aurora-cta text-white'
              : 'text-slate-700 dark:text-slate-300 hover:text-[#0A1124] dark:hover:text-white'
          }`}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Create ZIP Archive</span>
        </button>
      </div>

      {/* Live Task Progress */}
      <TaskProgressBanner
        phase={task.snapshot.phase}
        progress={task.snapshot.progress}
        onCancel={task.cancel}
      />

      {/* Structured Error Alert */}
      <FileErrorAlert
        error={visibleError}
        onRetry={
          mode === 'inspect' && activeArchiveRecord && task.snapshot.error
            ? () => runInspectArchive(activeArchiveRecord)
            : mode === 'create' && queuedItems.length > 0 && task.snapshot.error
              ? handleBuildZip
              : undefined
        }
        onDismiss={() => {
          setIntakeError(null);
          task.reset();
        }}
      />

      {/* ================= MODE 1: INSPECT & EXTRACT ZIP ================= */}
      {mode === 'inspect' && (
        <div
          id="zip-panel-inspect"
          role="tabpanel"
          aria-labelledby="zip-tab-inspect"
          className="space-y-5"
        >
          <FileDropzoneIntake
            policy={inspectPolicy}
            title="Drop a .zip archive to inspect safely before extracting"
            description="Reads the central directory without auto-extracting payloads. Blocks zip-slip traversal paths and enforces device memory safety limits."
            acceptedFormatsLabel="Standard unencrypted .ZIP archives (RAR/7z not supported)"
            buttonLabel={inspection ? 'Open another ZIP' : 'Choose ZIP file'}
            compact={Boolean(inspection)}
            disabled={task.isBusy}
            onFilesSelected={handleInspectFilesSelected}
          />

          <div className="rounded-[16px] surface-subtle px-4 py-3 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
            <ShieldCheck
              className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              Extracted files are downloaded with sanitized flat names and are never executed or rendered as active HTML/scripts. Limit on this {limits.tier} device: {limits.maxZipEntryCount.toLocaleString()} entries / {formatFileBytes(limits.maxZipUncompressedBytes)} uncompressed.
            </p>
          </div>

          {inspection && (
            <div className="space-y-4">
              {/* Archive Overview Metrics */}
              <SurfaceCard variant="solid" accentEdge="blue" className="p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Archive Overview
                    </p>
                    <h2 className="text-base sm:text-lg font-bold text-[#0A1124] dark:text-white break-all">
                      {inspection.archiveName}
                    </h2>
                  </div>
                  <Button variant="ghost" size="sm" onClick={handleClearInspect}>
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Close archive
                  </Button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-[12px] surface-subtle p-3">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Files / Folders</p>
                    <p className="text-sm font-bold font-mono text-[#0A1124] dark:text-white">
                      {inspection.fileCount} / {inspection.folderCount}
                    </p>
                  </div>
                  <div className="rounded-[12px] surface-subtle p-3">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Archive Size</p>
                    <p className="text-sm font-bold font-mono text-[#0A1124] dark:text-white">
                      {formatFileBytes(inspection.archiveSizeBytes)}
                    </p>
                  </div>
                  <div className="rounded-[12px] surface-subtle p-3">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Uncompressed</p>
                    <p className="text-sm font-bold font-mono text-[#0A1124] dark:text-white">
                      {formatFileBytes(inspection.totalUncompressedBytes)}
                    </p>
                  </div>
                  <div className="rounded-[12px] surface-subtle p-3">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Space Saved</p>
                    <p className="text-sm font-bold font-mono text-[#0A1124] dark:text-white">
                      {inspection.overallSavingsPercent !== null
                        ? `${inspection.overallSavingsPercent}%`
                        : '—'}
                    </p>
                  </div>
                </div>

                {/* Security, Duplicate & Memory Warnings */}
                {(inspection.unsafeEntryCount > 0 ||
                  inspection.suspiciousRatioWarning ||
                  inspection.encryptedEntryCount > 0 ||
                  inspection.duplicatePathCount > 0 ||
                  Boolean(
                    activeArchiveRecord?.warnings.some((w) => w.code === 'LARGE_FILE_SOFT_WARNING')
                  )) && (
                  <div className="space-y-2">
                    {activeArchiveRecord?.warnings
                      .filter((w) => w.code === 'LARGE_FILE_SOFT_WARNING')
                      .map((w, idx) => (
                        <div
                          key={`inspect-warn-${idx}`}
                          role="status"
                          className="rounded-[12px] border border-blue-400/35 bg-blue-50/80 dark:bg-blue-950/35 px-3.5 py-2.5 text-xs text-blue-950 dark:text-blue-100"
                        >
                          {w.message}
                        </div>
                      ))}
                    {inspection.unsafeEntryCount > 0 && (
                      <div
                        role="alert"
                        className="rounded-[12px] border border-rose-500/45 bg-rose-50/90 dark:bg-rose-950/45 px-3.5 py-2.5 text-xs text-rose-950 dark:text-rose-100 flex items-start gap-2"
                      >
                        <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                        <span>
                          <strong>{inspection.unsafeEntryCount} unsafe path(s) blocked (Zip-Slip):</strong>{' '}
                          Entries containing traversal sequences, absolute paths, or spoofed control characters are quarantined and cannot be extracted.
                        </span>
                      </div>
                    )}
                    {inspection.duplicatePathCount > 0 && (
                      <div
                        role="status"
                        className="rounded-[12px] border border-amber-500/45 bg-amber-50/90 dark:bg-amber-950/45 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100 flex items-start gap-2"
                      >
                        <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                        <span>
                          <strong>
                            {inspection.duplicatePathCount} case-insensitive duplicate path collision(s) detected:
                          </strong>{' '}
                          This archive contains multiple entries that differ only by letter case or separators.
                        </span>
                      </div>
                    )}
                    {inspection.suspiciousRatioWarning && (
                      <div
                        role="status"
                        className="rounded-[12px] border border-amber-500/45 bg-amber-50/90 dark:bg-amber-950/45 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100 flex items-start gap-2"
                      >
                        <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                        <span>
                          <strong>Suspicious compression ratio (&gt;100×):</strong> This archive expands dramatically relative to its compressed size. Extract only entries you trust.
                        </span>
                      </div>
                    )}
                    {inspection.encryptedEntryCount > 0 && (
                      <div
                        role="status"
                        className="rounded-[12px] border border-amber-500/45 bg-amber-50/90 dark:bg-amber-950/45 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100 flex items-start gap-2"
                      >
                        <Lock className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                        <span>
                          <strong>{inspection.encryptedEntryCount} encrypted entry(ies):</strong>{' '}
                          Password-protected ZIP entries are not supported in V1.
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {lastExtractedNotice && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="rounded-[12px] border border-emerald-500/40 bg-emerald-50/90 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-950 dark:text-emerald-100 flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>{lastExtractedNotice}</span>
                  </div>
                )}
              </SurfaceCard>

              {/* Safe Read-Only Plain Text Preview Drawer */}
              {textPreview && (
                <SurfaceCard variant="solid" className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0A1124] dark:text-white truncate">
                        Read-Only Text Preview: {textPreview.path}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {formatFileBytes(textPreview.byteLength)}
                        {textPreview.truncated ? ' (truncated to 60,000 chars)' : ''}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setTextPreview(null)}>
                      <X className="w-4 h-4" aria-hidden="true" />
                      Close preview
                    </Button>
                  </div>
                  <pre className="max-h-72 overflow-auto rounded-[12px] surface-subtle p-3.5 font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
                    {textPreview.text}
                  </pre>
                </SurfaceCard>
              )}

              {/* Entries Browser */}
              <SurfaceCard variant="solid" className="p-5 space-y-4">
                {inspection.isEmptyArchive ? (
                  <div className="py-8 text-center space-y-1.5">
                    <Archive className="w-8 h-8 mx-auto text-slate-400" aria-hidden="true" />
                    <p className="text-sm font-semibold text-[#0A1124] dark:text-white">
                      This ZIP archive is valid but empty (0 entries)
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Switch to Create ZIP Archive if you want to bundle files into a new archive.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="relative flex-1 min-w-0">
                        <Search
                          className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                          aria-hidden="true"
                        />
                        <label htmlFor="uvora-zip-search" className="sr-only">
                          Filter archive entries
                        </label>
                        <input
                          id="uvora-zip-search"
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search archive paths or filenames…"
                          className="w-full min-h-[44px] pl-9 pr-3 rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white/80 dark:bg-slate-900/70 text-xs sm:text-sm text-[#081022] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                        />
                      </div>

                      <div className="inline-flex rounded-[12px] surface-subtle p-1 gap-1 self-start">
                        {(
                          [
                            ['all', 'All'],
                            ['files', 'Files'],
                            ['blocked', `Blocked (${inspection.unsafeEntryCount + inspection.encryptedEntryCount})`],
                          ] as const
                        ).map(([key, label]) => (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={entryFilter === key}
                            onClick={() => setEntryFilter(key)}
                            className={`min-h-[44px] min-w-[44px] sm:min-h-[38px] px-3 rounded-[9px] text-xs font-semibold cursor-pointer transition-colors ${
                              entryFilter === key
                                ? 'bg-[#2563EB] text-white'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Showing {filteredEntries.length} of {inspection.entries.length} entries
                    </p>

                    <div className="divide-y divide-slate-200/75 dark:divide-slate-800/75 border border-slate-200/75 dark:border-slate-800/75 rounded-[14px] overflow-hidden">
                      {filteredEntries.length === 0 ? (
                        <p className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                          No entries match your filter.
                        </p>
                      ) : (
                        filteredEntries.map((entry, entryIdx) => {
                          const blocked = !entry.isSafePath || entry.isEncrypted;
                          return (
                            <div
                              key={`${entry.path}::${entryIdx}`}
                              className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                blocked
                                  ? 'bg-rose-50/60 dark:bg-rose-950/25'
                                  : 'bg-transparent'
                              }`}
                            >
                              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                {entry.isDirectory ? (
                                  <Folder
                                    className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
                                    aria-hidden="true"
                                  />
                                ) : blocked ? (
                                  <ShieldAlert
                                    className="w-4 h-4 mt-0.5 shrink-0 text-rose-600 dark:text-rose-400"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <FileText
                                    className="w-4 h-4 mt-0.5 shrink-0 text-slate-500 dark:text-slate-400"
                                    aria-hidden="true"
                                  />
                                )}

                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <p className="text-xs sm:text-sm font-mono font-medium text-[#0A1124] dark:text-slate-100 break-all">
                                    {entry.path}
                                  </p>
                                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                                    {entry.isDirectory ? (
                                      'Folder'
                                    ) : (
                                      <>
                                        Uncompressed: {formatFileBytes(entry.uncompressedBytes)} · Compressed:{' '}
                                        {formatFileBytes(entry.compressedBytes)}
                                        {entry.compressionRatio !== null
                                          ? ` · Ratio: ${entry.compressionRatio}×`
                                          : ''}
                                      </>
                                    )}
                                  </p>
                                  {entry.blockedReason && (
                                    <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                                      Blocked: {entry.blockedReason}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {!entry.isDirectory && !blocked && (
                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                  {entry.canPreviewSafeText && (
                                    <Button
                                      variant="secondary"
                                      size="sm"
                                      disabled={task.isBusy}
                                      onClick={() => handlePreviewEntry(entry)}
                                      aria-label={`Preview ${entry.name} as plain text`}
                                    >
                                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                      Preview
                                    </Button>
                                  )}
                                  <Button
                                    variant="tinted"
                                    size="sm"
                                    disabled={task.isBusy}
                                    onClick={() => handleExtractEntry(entry)}
                                    aria-label={`Extract ${entry.name} safely`}
                                  >
                                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                    {extractingPath === entry.path ? 'Extracting…' : 'Extract'}
                                  </Button>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </>
                )}
              </SurfaceCard>
            </div>
          )}
        </div>
      )}

      {/* ================= MODE 2: CREATE ZIP ARCHIVE ================= */}
      {mode === 'create' && (
        <div
          id="zip-panel-create"
          role="tabpanel"
          aria-labelledby="zip-tab-create"
          className="space-y-5"
        >
          <FileDropzoneIntake
            policy={createPolicy}
            title="Drop files to bundle into a clean local ZIP archive"
            description="Duplicate filenames are auto-deduplicated safely (never overwritten), and you can organize entries into virtual subfolders before building."
            acceptedFormatsLabel={`Any local files (up to ${MAX_ZIP_CREATE_FILES} files)`}
            buttonLabel={queuedItems.length > 0 ? 'Add more files' : 'Choose files to zip'}
            compact={queuedItems.length > 0}
            disabled={task.isBusy}
            onFilesSelected={handleCreateFilesSelected}
          />

          {queuedItems.length > 0 && (
            <div className="space-y-4">
              <SurfaceCard variant="solid" className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-[#0A1124] dark:text-white">
                      Files to Bundle ({queuedItems.length}/{MAX_ZIP_CREATE_FILES})
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Combined input: {formatFileBytes(totalCreateInputBytes)} /{' '}
                      {formatFileBytes(limits.totalBatchLimitBytes)} ({limits.tier} limit)
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={handleClearCreateQueue}>
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Clear queue
                  </Button>
                </div>

                {queuedItems.some((item) =>
                  item.record.warnings.some((w) => w.code === 'LARGE_FILE_SOFT_WARNING')
                ) && (
                  <div
                    role="status"
                    className="rounded-[12px] border border-blue-400/35 bg-blue-50/80 dark:bg-blue-950/35 px-3.5 py-2.5 text-xs text-blue-950 dark:text-blue-100"
                  >
                    One or more queued files exceed the soft memory advisory ({formatFileBytes(limits.softWarningBytes)}) for this {limits.tier} device. Use &ldquo;Store (No compression)&rdquo; for faster, lower-RAM packaging.
                  </div>
                )}

                {/* Compression Preset */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Compression Level
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(['store', 'fast', 'balanced'] as const).map((key) => {
                      const info = ZIP_COMPRESSION_PRESETS[key];
                      const active = preset === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={active}
                          disabled={task.isBusy}
                          onClick={() => {
                            setPreset(key);
                            setBuiltZip(null);
                          }}
                          className={`min-h-[44px] rounded-[12px] border p-3 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                            active
                              ? 'border-[#3B82F6] bg-blue-500/10 dark:bg-blue-400/15'
                              : 'border-slate-300/75 dark:border-slate-700/75 surface-subtle'
                          }`}
                        >
                          <p className="text-xs font-semibold text-[#0A1124] dark:text-white">
                            {info.label}
                          </p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                            {info.note}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* File Queue with Editable Virtual Paths + Auto-Deduplication Preview */}
                <div className="divide-y divide-slate-200/75 dark:divide-slate-800/75 border border-slate-200/75 dark:border-slate-800/75 rounded-[14px] overflow-hidden">
                  {queuedItems.map((item, index) => {
                    const resolvedPath = resolvedCreateNames[index];
                    const wasAdjusted = resolvedPath !== item.virtualPath;
                    return (
                      <div
                        key={item.record.id}
                        className="p-3.5 flex flex-col sm:flex-row sm:items-center gap-3"
                      >
                        <div className="flex-1 min-w-0 space-y-1">
                          <label
                            htmlFor={`zip-path-${item.record.id}`}
                            className="sr-only"
                          >
                            Archive path for {item.record.originalName}
                          </label>
                          <input
                            id={`zip-path-${item.record.id}`}
                            type="text"
                            value={item.virtualPath}
                            disabled={task.isBusy}
                            onChange={(e) =>
                              handleUpdateVirtualPath(item.record.id, e.target.value)
                            }
                            className="w-full min-h-[44px] rounded-[10px] border border-slate-300/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/70 px-3 font-mono text-xs text-[#081022] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                          />
                          <p className="text-[11px] text-slate-600 dark:text-slate-400">
                            {item.record.sizeFormatted} · {item.record.inspection.detectedLabel}
                            {wasAdjusted && (
                              <span className="ml-2 font-mono text-[#1D4ED8] dark:text-cyan-300">
                                → Saved in ZIP as: {resolvedPath}
                              </span>
                            )}
                          </p>
                        </div>

                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={task.isBusy}
                          onClick={() => handleRemoveQueuedItem(item.record.id)}
                          aria-label={`Remove ${item.record.originalName} from ZIP queue`}
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                          Remove
                        </Button>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Button
                    variant="primary"
                    size="md"
                    disabled={task.isBusy || queuedItems.length === 0}
                    onClick={handleBuildZip}
                  >
                    <Archive className="w-4 h-4" aria-hidden="true" />
                    {builtZip ? 'Rebuild ZIP Archive' : 'Build ZIP Archive'}
                  </Button>

                  {builtZip && (
                    <Button
                      variant="secondary"
                      size="md"
                      disabled={task.isBusy}
                      onClick={handleInspectBuiltZip}
                    >
                      <FolderArchive className="w-4 h-4" aria-hidden="true" />
                      Verify &amp; Inspect Built ZIP
                    </Button>
                  )}
                </div>
              </SurfaceCard>

              {/* Export Action Bar once built */}
              {builtZip && (
                <ExportActionBar
                  fileName={archiveFileName}
                  onFileNameChange={setArchiveFileName}
                  outputBytes={builtZip.summary.outputBytes}
                  sourceBytes={builtZip.summary.sourceBytes}
                  isZipExport
                  primaryLabel="Download ZIP Archive"
                  disabled={task.isBusy}
                  onExport={(sanitizedName) => {
                    const finalName = sanitizedName.toLowerCase().endsWith('.zip')
                      ? sanitizedName
                      : `${sanitizedName}.zip`;
                    exportSingleBlob(builtZip.blob, finalName, {
                      sourceBytes: builtZip.summary.sourceBytes,
                    });
                  }}
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
