import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileSearch,
  GitCompare,
  Hash,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  XCircle,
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
  FileSessionStore,
  type FileIntakeRejection,
  type IngestedFileRecord,
  type StructuredFileError,
  buildExportFilename,
  exportTextFile,
  formatFileBytes,
  getFileProductCapability,
  ingestBrowserFiles,
  useFileTask,
} from '../../lib/files/core';
import {
  DEFAULT_HASH_ALGORITHMS,
  HASH_ALGORITHM_CATALOG,
  type FileDigestEntry,
  type SupportedHashAlgorithm,
  analyzeFileDiscrepancies,
  buildInspectionReceiptJson,
  buildInspectionReceiptText,
  compareExpectedChecksum,
  compareTwoFileDigests,
  computeFileDigests,
  formatHexToSafeAscii,
} from '../../lib/files/engines/fileHashEngine';
import { copyTextSafely } from '../../lib/clipboard';

interface InspectedFileState {
  record: IngestedFileRecord;
  digests: Partial<Record<SupportedHashAlgorithm, FileDigestEntry | undefined>>;
}

const ALL_ALGORITHMS: readonly SupportedHashAlgorithm[] = [
  'SHA-256',
  'SHA-512',
  'SHA-384',
  'SHA-1',
];

export function FileInspectorHashView() {
  const capability = useMemo(() => getFileProductCapability('file-inspector-hash'), []);
  const policy = useMemo(() => capability.buildIntakePolicy(), [capability]);
  const sessionStoreRef = useRef<FileSessionStore | null>(null);
  if (!sessionStoreRef.current) {
    sessionStoreRef.current = new FileSessionStore();
  }

  const hashTask = useFileTask<void>();
  const [items, setItems] = useState<InspectedFileState[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [selectedAlgorithms, setSelectedAlgorithms] = useState<SupportedHashAlgorithm[]>([
    ...DEFAULT_HASH_ALGORITHMS,
  ]);
  const [expectedHash, setExpectedHash] = useState('');
  const [compareRightId, setCompareRightId] = useState<string>('');
  const [receiptFormat, setReceiptFormat] = useState<'txt' | 'json'>('txt');
  const [receiptFileName, setReceiptFileName] = useState('uvora-checksum-receipt.txt');
  const [intakeError, setIntakeError] = useState<StructuredFileError | null>(null);
  const [rejections, setRejections] = useState<FileIntakeRejection[]>([]);
  const [copiedAlgo, setCopiedAlgo] = useState<string | null>(null);

  // Release all session files and blob URLs deterministically on unmount
  useEffect(() => {
    const store = sessionStoreRef.current;
    return () => {
      store?.releaseAll();
    };
  }, []);

  const activeItem = useMemo(
    () => items.find((item) => item.record.id === activeId) ?? items[0] ?? null,
    [items, activeId]
  );

  // Keep receipt filename synced when active file or format changes
  useEffect(() => {
    if (!activeItem) return;
    setReceiptFileName(
      buildExportFilename(activeItem.record.originalName, 'checksum-receipt', receiptFormat)
    );
  }, [activeItem, receiptFormat]);

  // Keep secondary compare file selected when 2+ files exist
  useEffect(() => {
    if (items.length < 2) {
      setCompareRightId('');
      return;
    }
    const others = items.filter((it) => it.record.id !== activeItem?.record.id);
    if (!others.some((it) => it.record.id === compareRightId)) {
      setCompareRightId(others[0]?.record.id ?? '');
    }
  }, [items, activeItem, compareRightId]);

  const activeDiscrepancy = useMemo(() => {
    if (!activeItem) return null;
    return analyzeFileDiscrepancies(
      activeItem.record.originalName,
      activeItem.record.file.type || '',
      activeItem.record.inspection
    );
  }, [activeItem]);

  const expectedComparison = useMemo(() => {
    if (!activeItem) return null;
    return compareExpectedChecksum(expectedHash, activeItem.digests);
  }, [activeItem, expectedHash]);

  const twoFileComparison = useMemo(() => {
    if (!activeItem || !compareRightId) return null;
    const rightItem = items.find((it) => it.record.id === compareRightId);
    if (!rightItem || rightItem.record.id === activeItem.record.id) return null;
    return compareTwoFileDigests(
      {
        fileName: activeItem.record.originalName,
        sizeBytes: activeItem.record.sizeBytes,
        digests: activeItem.digests,
      },
      {
        fileName: rightItem.record.originalName,
        sizeBytes: rightItem.record.sizeBytes,
        digests: rightItem.digests,
      }
    );
  }, [activeItem, compareRightId, items]);

  const receiptContent = useMemo(() => {
    if (!activeItem || !activeDiscrepancy) return '';
    return receiptFormat === 'json'
      ? buildInspectionReceiptJson(
          activeItem.record,
          activeDiscrepancy,
          activeItem.digests,
          expectedComparison
        )
      : buildInspectionReceiptText(
          activeItem.record,
          activeDiscrepancy,
          activeItem.digests,
          expectedComparison
        );
  }, [activeItem, activeDiscrepancy, receiptFormat, expectedComparison]);

  const receiptBytes = useMemo(
    () => new TextEncoder().encode(receiptContent).byteLength,
    [receiptContent]
  );

  const computeDigestsForRecords = async (
    recordsToHash: IngestedFileRecord[],
    algorithms: readonly SupportedHashAlgorithm[]
  ) => {
    if (recordsToHash.length === 0 || algorithms.length === 0) return;

    await hashTask.run(async (ctx) => {
      const totalFiles = recordsToHash.length;
      for (let i = 0; i < totalFiles; i += 1) {
        const rec = recordsToHash[i];
        const digests = await computeFileDigests(rec.file, algorithms, {
          signal: ctx.signal,
          onProgress: (completed, total, stageLabel) => {
            const overallCompleted = i * total + completed;
            const overallTotal = totalFiles * total;
            ctx.reportProgress(
              overallCompleted,
              overallTotal,
              totalFiles > 1
                ? `[${i + 1}/${totalFiles}] ${rec.originalName}: ${stageLabel}`
                : stageLabel
            );
          },
        });

        setItems((prev) =>
          prev.map((entry) =>
            entry.record.id === rec.id
              ? { ...entry, digests: { ...entry.digests, ...digests } }
              : entry
          )
        );
      }
    }, 'Computing cryptographic checksums…');
  };

  const handleFilesSelected = async (files: File[]) => {
    setIntakeError(null);
    setRejections([]);
    const store = sessionStoreRef.current!;

    const batch = await ingestBrowserFiles(files, policy, {
      existingCount: store.count(),
      existingBatchBytes: store.totalBytes(),
    });

    if (batch.rejected.length > 0) {
      setRejections(batch.rejected);
      setIntakeError(batch.rejected[0].error);
    }

    if (batch.accepted.length > 0) {
      store.addMany(batch.accepted);
      const newStates: InspectedFileState[] = batch.accepted.map((record) => ({
        record,
        digests: {},
      }));
      setItems((prev) => [...prev, ...newStates]);
      setActiveId(batch.accepted[0].id);
      await computeDigestsForRecords(batch.accepted, selectedAlgorithms);
    }
  };

  const handleToggleAlgorithm = async (algo: SupportedHashAlgorithm) => {
    const isCurrentlySelected = selectedAlgorithms.includes(algo);
    const next = isCurrentlySelected
      ? selectedAlgorithms.filter((a) => a !== algo)
      : [...selectedAlgorithms, algo];

    if (next.length === 0) return;
    setSelectedAlgorithms(next);

    // If newly enabled and active file doesn't have this digest yet, compute it immediately
    if (!isCurrentlySelected && activeItem && !activeItem.digests[algo]) {
      await computeDigestsForRecords([activeItem.record], [algo]);
    }
  };

  const handleRecomputeActive = async () => {
    if (!activeItem) return;
    await computeDigestsForRecords([activeItem.record], selectedAlgorithms);
  };

  const handleRemoveFile = (id: string) => {
    sessionStoreRef.current?.release(id);
    setItems((prev) => {
      const next = prev.filter((item) => item.record.id !== id);
      if (next.length === 0) {
        hashTask.cancel();
        hashTask.reset();
        setActiveId(null);
      } else if (activeId === id) {
        setActiveId(next[0]?.record.id ?? null);
      }
      return next;
    });
  };

  const handleClearAll = () => {
    hashTask.cancel();
    hashTask.reset();
    sessionStoreRef.current?.releaseAll();
    setItems([]);
    setActiveId(null);
    setExpectedHash('');
    setIntakeError(null);
    setRejections([]);
  };

  const handleCopyHash = async (algo: SupportedHashAlgorithm, hex: string) => {
    const res = await copyTextSafely(hex);
    if (res.ok) {
      setCopiedAlgo(algo);
      window.setTimeout(() => setCopiedAlgo(null), 1800);
    }
  };

  const visibleError = hashTask.snapshot.error ?? intakeError;

  return (
    <div className="space-y-5">
      {/* Intake Dropzone */}
      <FileDropzoneIntake
        policy={policy}
        title="Drop any file to inspect headers & verify checksums"
        description="Checks real magic bytes, container sub-types (DOCX/XLSX/ODT/ZIP), extension & MIME mismatches, and SHA-256 / SHA-512 hashes locally."
        acceptedFormatsLabel="Any file type (0 B empty files supported; read passively without execution)"
        buttonLabel={items.length > 0 ? 'Add more files' : 'Choose file(s)'}
        compact={items.length > 0}
        disabled={hashTask.isBusy}
        onFilesSelected={handleFilesSelected}
      />

      {/* Explicit Scope Honesty Notice */}
      <div className="rounded-[16px] surface-subtle px-4 py-3 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
        <ShieldCheck
          className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
          aria-hidden="true"
        />
        <p className="leading-relaxed">
          <span className="font-semibold text-[#0A1124] dark:text-white">
            Passive inspection only — not an antivirus scanner.
          </span>{' '}
          Files are read locally as raw bytes and never executed, rendered as HTML/scripts, or uploaded.
        </p>
      </div>

      {/* Live Task Progress */}
      <TaskProgressBanner
        phase={hashTask.snapshot.phase}
        progress={hashTask.snapshot.progress}
        onCancel={hashTask.cancel}
      />

      {/* Structured Error Alert */}
      <FileErrorAlert
        error={visibleError}
        onRetry={activeItem && hashTask.snapshot.error ? handleRecomputeActive : undefined}
        onDismiss={() => {
          setIntakeError(null);
          setRejections([]);
          hashTask.reset();
        }}
      />

      {/* Additional batch rejections summary if >1 file rejected */}
      {rejections.length > 1 && (
        <SurfaceCard variant="subtle" className="p-4 space-y-2">
          <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
            {rejections.length} files were skipped during intake:
          </p>
          <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
            {rejections.map((rej, idx) => (
              <li key={`${rej.fileName}-${idx}`} className="font-mono break-all">
                {rej.fileName} — {rej.error.code}: {rej.error.detail}
              </li>
            ))}
          </ul>
        </SurfaceCard>
      )}

      {/* Active Session File Strip */}
      {items.length > 0 && (
        <SurfaceCard variant="solid" className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#0A1124] dark:text-white">
                Inspected Session ({items.length}/{policy.maxFiles})
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Total in local memory: {formatFileBytes(sessionStoreRef.current?.totalBytes() ?? 0)}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={handleClearAll}>
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Clear all
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {items.map(({ record }) => {
              const isSelected = record.id === activeItem?.record.id;
              const disc = analyzeFileDiscrepancies(
                record.originalName,
                record.file.type || '',
                record.inspection
              );
              return (
                <div
                  key={record.id}
                  className={`inline-flex items-center rounded-[12px] border transition-colors ${
                    isSelected
                      ? 'border-[#3B82F6] bg-blue-500/10 dark:bg-blue-400/15'
                      : 'border-slate-300/75 dark:border-slate-700/75 surface-subtle'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveId(record.id)}
                    aria-pressed={isSelected}
                    className="min-h-[44px] px-3 py-1.5 text-left inline-flex items-center gap-2 text-xs font-medium text-[#0A1124] dark:text-slate-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-l-[12px]"
                  >
                    <FileSearch className="w-3.5 h-3.5 shrink-0 opacity-75" aria-hidden="true" />
                    <span className="max-w-[180px] truncate">{record.originalName}</span>
                    <span className="font-mono text-[11px] opacity-70">
                      {record.sizeFormatted}
                    </span>
                    {disc.severity === 'danger' && (
                      <ShieldAlert
                        className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0"
                        aria-label="Executable header detected"
                      />
                    )}
                    {disc.severity === 'advisory' && (
                      <AlertTriangle
                        className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0"
                        aria-label="Mismatch or empty advisory"
                      />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(record.id)}
                    aria-label={`Remove ${record.originalName}`}
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-r-[12px]"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </SurfaceCard>
      )}

      {/* Active File Full Inspection Workspace */}
      {activeItem && activeDiscrepancy && (
        <div className="space-y-5">
          {/* Identity & Discrepancy Breakdown (Clearly Separates Extension vs MIME vs Magic Bytes) */}
          <SurfaceCard
            variant="solid"
            accentEdge={activeDiscrepancy.severity === 'danger' ? 'violet' : 'blue'}
            className="p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  File Signature & Identity Analysis
                </p>
                <h2 className="text-base sm:text-lg font-bold text-[#0A1124] dark:text-white break-all">
                  {activeItem.record.originalName}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Exact size:{' '}
                  <span className="font-mono font-semibold">
                    {activeItem.record.sizeBytes.toLocaleString()} bytes
                  </span>{' '}
                  ({activeItem.record.sizeFormatted}) · Confidence:{' '}
                  <span className="font-mono uppercase">
                    {activeItem.record.inspection.confidence}
                  </span>
                </p>
              </div>

              <div
                className={`inline-flex items-center gap-2 rounded-[12px] px-3 py-2 text-xs font-semibold border self-start ${
                  activeDiscrepancy.severity === 'danger'
                    ? 'border-rose-500/45 bg-rose-500/12 text-rose-800 dark:text-rose-200'
                    : activeDiscrepancy.severity === 'advisory'
                      ? 'border-amber-500/45 bg-amber-500/12 text-amber-900 dark:text-amber-200'
                      : 'border-emerald-500/40 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200'
                }`}
              >
                {activeDiscrepancy.severity === 'danger' ? (
                  <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : activeDiscrepancy.severity === 'advisory' ? (
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{activeDiscrepancy.summaryHeadline}</span>
              </div>
            </div>

            {/* 3-Column Explicit Separation: Extension vs Browser MIME vs Detected Magic Bytes */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-[14px] surface-subtle p-3.5 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  1. Filename Extension (Untrusted)
                </p>
                <p className="text-sm font-mono font-semibold text-[#0A1124] dark:text-white">
                  {activeDiscrepancy.declaredExtensionLabel}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Taken strictly from the filename string.
                </p>
              </div>

              <div className="rounded-[14px] surface-subtle p-3.5 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  2. Browser / OS MIME Hint
                </p>
                <p className="text-sm font-mono font-semibold text-[#0A1124] dark:text-white break-all">
                  {activeDiscrepancy.browserMimeLabel}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {activeDiscrepancy.hasMimeMismatch
                    ? 'Conflicts with detected binary header.'
                    : 'Reported by your browser file picker.'}
                </p>
              </div>

              <div className="rounded-[14px] border border-[#3B82F6]/35 bg-blue-500/[0.06] dark:bg-blue-400/[0.1] p-3.5 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#1D4ED8] dark:text-cyan-300">
                  3. Detected File Type (Magic Bytes)
                </p>
                <p className="text-sm font-semibold text-[#0A1124] dark:text-white">
                  {activeDiscrepancy.detectedTypeLabel}
                </p>
                <p className="text-xs font-mono text-slate-600 dark:text-slate-300 break-all">
                  {activeDiscrepancy.detectedMimeLabel}
                </p>
              </div>
            </div>

            {/* Detailed Discrepancy Warnings */}
            {(activeDiscrepancy.extensionMismatchDetail ||
              activeDiscrepancy.mimeMismatchDetail ||
              activeItem.record.warnings.length > 0) && (
              <div className="space-y-2">
                {activeDiscrepancy.extensionMismatchDetail && (
                  <div
                    role="status"
                    className="rounded-[12px] border border-amber-400/45 bg-amber-50/85 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100"
                  >
                    <span className="font-semibold">Extension Mismatch:</span>{' '}
                    {activeDiscrepancy.extensionMismatchDetail}
                  </div>
                )}
                {activeDiscrepancy.mimeMismatchDetail && (
                  <div
                    role="status"
                    className="rounded-[12px] border border-amber-400/45 bg-amber-50/85 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100"
                  >
                    <span className="font-semibold">MIME Mismatch:</span>{' '}
                    {activeDiscrepancy.mimeMismatchDetail}
                  </div>
                )}
                {activeItem.record.warnings
                  .filter((w) => w.code === 'LARGE_FILE_SOFT_WARNING')
                  .map((w, idx) => (
                    <div
                      key={idx}
                      className="rounded-[12px] border border-blue-400/35 bg-blue-50/80 dark:bg-blue-950/35 px-3.5 py-2.5 text-xs text-blue-950 dark:text-blue-100"
                    >
                      {w.message}
                    </div>
                  ))}
              </div>
            )}
          </SurfaceCard>

          {/* Cryptographic Checksums & Expected Hash Verification */}
          <SurfaceCard variant="solid" className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Hash className="w-4 h-4 text-[#1D4ED8] dark:text-cyan-300" aria-hidden="true" />
                <h2 className="text-sm sm:text-base font-bold text-[#0A1124] dark:text-white">
                  Cryptographic Checksums (Web Crypto)
                </h2>
              </div>

              {/* Algorithm Selector & Explicit Compute / Recompute Trigger */}
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Hash algorithms">
                  {ALL_ALGORITHMS.map((algo) => {
                    const selected = selectedAlgorithms.includes(algo);
                    const meta = HASH_ALGORITHM_CATALOG[algo];
                    return (
                      <button
                        key={algo}
                        type="button"
                        aria-pressed={selected}
                        disabled={hashTask.isBusy}
                        onClick={() => handleToggleAlgorithm(algo)}
                        className={`min-h-[44px] sm:min-h-[38px] px-3 py-1.5 rounded-[12px] text-xs font-semibold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                          selected
                            ? 'border-[#3B82F6] bg-blue-500/15 text-[#1D4ED8] dark:text-cyan-200'
                            : 'border-slate-300/80 dark:border-slate-700/80 surface-subtle text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={hashTask.isBusy}
                  onClick={handleRecomputeActive}
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  {selectedAlgorithms.some((algo) => !activeItem.digests[algo])
                    ? 'Compute'
                    : 'Recompute'}
                </Button>
              </div>
            </div>

            {/* Digest Output Rows */}
            <div className="space-y-2.5">
              {selectedAlgorithms.map((algo) => {
                const entry = activeItem.digests[algo];
                const meta = HASH_ALGORITHM_CATALOG[algo];
                return (
                  <div
                    key={algo}
                    className="rounded-[14px] surface-subtle p-3.5 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#0A1124] dark:text-white">
                          {meta.label}
                        </span>
                        {meta.isLegacy && (
                          <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            Legacy compatibility only — prefer SHA-256 / SHA-512
                          </span>
                        )}
                      </div>

                      {entry && (
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {entry.durationMs} ms
                          </span>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleCopyHash(algo, entry.hex)}
                          >
                            {copiedAlgo === algo ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                Copy
                              </>
                            )}
                          </Button>
                        </div>
                      )}
                    </div>

                    <p className="font-mono text-xs sm:text-[13px] text-slate-800 dark:text-slate-100 break-all select-all leading-relaxed">
                      {entry ? entry.hex : 'Not computed yet — click Compute or wait for hashing…'}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Paste Expected Checksum Verifier */}
            <div className="pt-3 border-t border-slate-200/75 dark:border-slate-800/75 space-y-2.5">
              <label
                htmlFor="uvora-expected-checksum"
                className="block text-xs font-semibold text-[#0A1124] dark:text-white"
              >
                Verify against an expected checksum (case-insensitive, trims spaces)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="uvora-expected-checksum"
                  type="text"
                  value={expectedHash}
                  onChange={(e) => setExpectedHash(e.target.value)}
                  placeholder="Paste published SHA-256, SHA-384, or SHA-512 hash (legacy SHA-1 optional)…"
                  spellCheck={false}
                  autoComplete="off"
                  className="flex-1 min-h-[44px] rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white/80 dark:bg-slate-900/70 px-3 py-2 font-mono text-xs sm:text-sm text-[#081022] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                />
                {expectedHash && (
                  <Button variant="secondary" size="md" onClick={() => setExpectedHash('')}>
                    Clear
                  </Button>
                )}
              </div>

              {expectedComparison && expectedComparison.status !== 'empty' && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`rounded-[12px] border px-3.5 py-2.5 text-xs font-medium flex items-start gap-2 ${
                    expectedComparison.status === 'match'
                      ? 'border-emerald-500/45 bg-emerald-50/90 text-emerald-950 dark:bg-emerald-950/45 dark:text-emerald-100'
                      : expectedComparison.status === 'invalid-format'
                        ? 'border-amber-500/45 bg-amber-50/90 text-amber-950 dark:bg-amber-950/45 dark:text-amber-100'
                        : 'border-rose-500/45 bg-rose-50/90 text-rose-950 dark:bg-rose-950/45 dark:text-rose-100'
                  }`}
                >
                  {expectedComparison.status === 'match' ? (
                    <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  ) : expectedComparison.status === 'invalid-format' ? (
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  ) : (
                    <XCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                  )}
                  <span>{expectedComparison.message}</span>
                </div>
              )}
            </div>
          </SurfaceCard>

          {/* Direct 2-File Hash Comparison (when 2+ files are loaded) */}
          {items.length >= 2 && (
            <SurfaceCard variant="solid" className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <GitCompare className="w-4 h-4 text-[#1D4ED8] dark:text-cyan-300" aria-hidden="true" />
                  <h2 className="text-sm font-bold text-[#0A1124] dark:text-white">
                    Compare Two Session Files
                  </h2>
                </div>

                <label className="w-full sm:w-auto flex flex-col sm:flex-row sm:items-center gap-2 text-xs text-slate-600 dark:text-slate-300 min-w-0">
                  <span className="shrink-0">Compare against:</span>
                  <select
                    value={compareRightId}
                    onChange={(e) => setCompareRightId(e.target.value)}
                    className="w-full sm:w-auto sm:max-w-[280px] min-w-0 max-w-full min-h-[44px] sm:min-h-[38px] rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-[#081022] dark:text-slate-100"
                  >
                    {items
                      .filter((it) => it.record.id !== activeItem.record.id)
                      .map((it) => (
                        <option key={it.record.id} value={it.record.id}>
                          {it.record.originalName} ({it.record.sizeFormatted})
                        </option>
                      ))}
                  </select>
                </label>
              </div>

              {twoFileComparison && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`rounded-[12px] border px-3.5 py-2.5 text-xs font-medium flex items-start gap-2 ${
                    !twoFileComparison.comparable
                      ? 'border-slate-300/70 dark:border-slate-700/70 surface-subtle text-slate-700 dark:text-slate-200'
                      : twoFileComparison.identical
                        ? 'border-emerald-500/45 bg-emerald-50/90 text-emerald-950 dark:bg-emerald-950/45 dark:text-emerald-100'
                        : 'border-amber-500/45 bg-amber-50/90 text-amber-950 dark:bg-amber-950/45 dark:text-amber-100'
                  }`}
                >
                  {twoFileComparison.identical ? (
                    <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  )}
                  <span>{twoFileComparison.summary}</span>
                </div>
              )}
            </SurfaceCard>
          )}

          {/* Read-Only Header Bytes Preview (First 64 Bytes) */}
          <SurfaceCard variant="solid" className="p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#0A1124] dark:text-white">
              Leading Header Bytes (Read-Only, First 64 Bytes)
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="rounded-[12px] surface-subtle p-3 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Hexadecimal
                </p>
                <pre className="font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-all leading-relaxed">
                  {activeItem.record.inspection.headerHexPreview || '(empty — 0 bytes)'}
                </pre>
              </div>
              <div className="rounded-[12px] surface-subtle p-3 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Safe Printable ASCII
                </p>
                <pre className="font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-all leading-relaxed">
                  {formatHexToSafeAscii(activeItem.record.inspection.headerHexPreview)}
                </pre>
              </div>
            </div>
          </SurfaceCard>

          {/* Export Verification Receipt */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Verification Receipt Format
              </p>
              <div className="inline-flex rounded-[12px] surface-subtle p-1 gap-1">
                {(['txt', 'json'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    aria-pressed={receiptFormat === fmt}
                    onClick={() => setReceiptFormat(fmt)}
                    className={`min-h-[44px] sm:min-h-[38px] px-3 rounded-[9px] text-xs font-semibold cursor-pointer transition-colors ${
                      receiptFormat === fmt
                        ? 'bg-[#2563EB] text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    .{fmt.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <ExportActionBar
              fileName={receiptFileName}
              onFileNameChange={setReceiptFileName}
              outputBytes={receiptBytes}
              primaryLabel={`Download .${receiptFormat.toUpperCase()} Receipt`}
              copyLabel="Copy Receipt"
              disabled={!receiptContent || hashTask.isBusy}
              onCopy={async () => {
                const res = await copyTextSafely(receiptContent);
                return res.ok;
              }}
              onExport={(sanitizedName) => {
                exportTextFile(
                  receiptContent,
                  sanitizedName,
                  receiptFormat === 'json'
                    ? 'application/json;charset=utf-8'
                    : 'text/plain;charset=utf-8'
                );
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
