import {
  ArrowLeftRight,
  Check,
  Columns2,
  Copy,
  Download,
  List,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { copyTextSafely } from '../../lib/clipboard';
import { formatFileBytes, triggerTextDownload } from '../../lib/files/downloadHelper';
import {
  type WordDiffSegment,
  buildSideBySideRows,
  computeLineDiff,
  formatUnifiedDiffText,
} from '../../lib/tools/diffEngine';

const SAMPLE_LEFT = `UVORA Workspace Notes — Draft v1

1. Run file edits directly inside browser memory.
2. Keep original documents untouched.
3. Export a clean separate copy when finished.
4. Show clear feedback for large files.`;

const SAMPLE_RIGHT = `UVORA Workspace Notes — Draft v2

1. Run file edits 100% locally inside browser memory.
2. Keep original documents untouched and easy to restore.
3. Export a clean separate copy with custom filenames.
4. Show clear feedback for large or unsupported files.
5. Save lightweight text snapshots to Library when needed.`;

function renderWordSegments(segments: WordDiffSegment[], side: 'left' | 'right') {
  return segments.map((seg, idx) => {
    if (seg.type === 'unchanged') {
      return <span key={idx}>{seg.text}</span>;
    }
    const highlightClass =
      side === 'left'
        ? 'bg-rose-500/30 dark:bg-rose-500/40 rounded px-0.5 font-semibold'
        : 'bg-emerald-500/30 dark:bg-emerald-500/40 rounded px-0.5 font-semibold';
    return (
      <mark key={idx} className={`${highlightClass} text-inherit`}>
        {seg.text}
      </mark>
    );
  });
}

export default function TextDiffTool() {
  const [leftText, setLeftText] = useState(SAMPLE_LEFT);
  const [rightText, setRightText] = useState(SAMPLE_RIGHT);
  const [viewMode, setViewMode] = useState<'split' | 'unified'>('split');
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [onlyChanges, setOnlyChanges] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied'>('idle');
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const leftFileRef = useRef<HTMLInputElement | null>(null);
  const rightFileRef = useRef<HTMLInputElement | null>(null);

  const diff = useMemo(
    () => computeLineDiff(leftText, rightText, { ignoreCase, ignoreWhitespace }),
    [leftText, rightText, ignoreCase, ignoreWhitespace]
  );

  const visibleLines = useMemo(
    () => (onlyChanges ? diff.lines.filter((l) => l.type !== 'unchanged') : diff.lines),
    [diff.lines, onlyChanges]
  );

  const splitRows = useMemo(() => {
    const rows = buildSideBySideRows(diff);
    return onlyChanges
      ? rows.filter((r) => r.leftType !== 'unchanged' || r.rightType !== 'unchanged')
      : rows;
  }, [diff, onlyChanges]);

  const handleLoadFile = async (side: 'left' | 'right', file: File) => {
    if (file.size > 2 * 1024 * 1024) {
      setStatusNote('Text compare supports files up to 2 MB for instant responsive diffing.');
      return;
    }
    const content = await file.text();
    if (side === 'left') setLeftText(content);
    else setRightText(content);
    setStatusNote(`Loaded “${file.name}” (${formatFileBytes(file.size)}) into ${side === 'left' ? 'Original' : 'Revised'} side.`);
  };

  const handleCopyDiff = async () => {
    const unified = formatUnifiedDiffText(diff);
    const res = await copyTextSafely(unified);
    if (res.ok) {
      setCopyState('copied');
      setStatusNote('Copied unified diff text to clipboard.');
      window.setTimeout(() => setCopyState('idle'), 2000);
    }
  };

  const handleDownloadDiff = () => {
    const unified = formatUnifiedDiffText(diff);
    const bytes = triggerTextDownload(unified, 'uvora-draft-compare.diff.txt');
    setStatusNote(`Downloaded uvora-draft-compare.diff.txt (${formatFileBytes(bytes)}).`);
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setLeftText(SAMPLE_LEFT);
              setRightText(SAMPLE_RIGHT);
              setStatusNote('Loaded sample v1 vs v2 drafts.');
            }}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Load Sample</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              const prevLeft = leftText;
              setLeftText(rightText);
              setRightText(prevLeft);
              setStatusNote('Swapped Original and Revised sides.');
            }}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Swap Sides</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setLeftText('');
              setRightText('');
              setStatusNote('Cleared both drafts.');
            }}
            disabled={!leftText && !rightText}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl surface-subtle p-1">
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`min-h-[32px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                viewMode === 'split'
                  ? 'uv-accent-bg'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Side-by-Side</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('unified')}
              className={`min-h-[32px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                viewMode === 'unified'
                  ? 'uv-accent-bg'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Unified</span>
            </button>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleDownloadDiff}
            disabled={!leftText && !rightText}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Diff</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleCopyDiff}
            disabled={!leftText && !rightText}
          >
            {copyState === 'copied' ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Diff</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Compare Options */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={ignoreCase}
            onChange={(e) => setIgnoreCase(e.target.checked)}
            className="w-4 h-4 rounded accent-[#2563EB]"
          />
          <span>Ignore capitalization</span>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={ignoreWhitespace}
            onChange={(e) => setIgnoreWhitespace(e.target.checked)}
            className="w-4 h-4 rounded accent-[#2563EB]"
          />
          <span>Ignore extra spaces</span>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyChanges}
            onChange={(e) => setOnlyChanges(e.target.checked)}
            className="w-4 h-4 rounded accent-[#2563EB]"
          />
          <span>Show changed lines only</span>
        </label>
      </div>

      {/* Side-by-Side Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="uvora-diff-left"
              className="text-xs font-semibold text-[#0A1124] dark:text-white"
            >
              Original Draft (A)
            </label>
            <input
              ref={leftFileRef}
              type="file"
              accept=".txt,.md,.json,.csv,.js,.ts,.css,.html,.xml"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleLoadFile('left', file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => leftFileRef.current?.click()}
              className="inline-flex items-center gap-1 text-xs font-semibold uv-accent-text hover:underline cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Import File</span>
            </button>
          </div>
          <textarea
            id="uvora-diff-left"
            rows={7}
            value={leftText}
            onChange={(e) => setLeftText(e.target.value)}
            placeholder="Paste original text or import a local file…"
            className="w-full rounded-[16px] p-3.5 font-mono text-xs leading-relaxed bg-white dark:bg-[#090E1C] text-[#0A1124] dark:text-slate-100 border border-slate-900/12 dark:border-white/14 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="uvora-diff-right"
              className="text-xs font-semibold text-[#0A1124] dark:text-white"
            >
              Revised Draft (B)
            </label>
            <input
              ref={rightFileRef}
              type="file"
              accept=".txt,.md,.json,.csv,.js,.ts,.css,.html,.xml"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleLoadFile('right', file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => rightFileRef.current?.click()}
              className="inline-flex items-center gap-1 text-xs font-semibold uv-accent-text hover:underline cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Import File</span>
            </button>
          </div>
          <textarea
            id="uvora-diff-right"
            rows={7}
            value={rightText}
            onChange={(e) => setRightText(e.target.value)}
            placeholder="Paste revised text or import a local file…"
            className="w-full rounded-[16px] p-3.5 font-mono text-xs leading-relaxed bg-white dark:bg-[#090E1C] text-[#0A1124] dark:text-slate-100 border border-slate-900/12 dark:border-white/14 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
        </div>
      </div>

      {/* Diff Summary Bar */}
      <div className="rounded-[14px] surface-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#0A1124] dark:text-white">
          Comparison Summary ·{' '}
          <span className="font-mono tabular-nums text-[#2563EB] dark:text-cyan-300">
            {!leftText && !rightText ? 'Waiting for input' : `${diff.similarityPercent}% match`}
          </span>
        </span>
        <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
            + {diff.addedCount} added
          </span>
          <span className="text-rose-700 dark:text-rose-400 font-semibold">
            − {diff.removedCount} removed
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            = {diff.unchangedCount} unchanged
          </span>
        </div>
      </div>

      {statusNote && (
        <p role="status" aria-live="polite" className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
          {statusNote}
        </p>
      )}

      {diff.truncated && (
        <p className="text-xs text-amber-700 dark:text-amber-300">
          Showing the first 800 lines per side to keep mobile rendering smooth.
        </p>
      )}

      {/* Diff Output */}
      <div className="rounded-[16px] border border-slate-900/10 dark:border-white/10 overflow-hidden bg-white dark:bg-[#090E1C]">
        {(viewMode === 'unified' ? visibleLines.length : splitRows.length) === 0 ? (
          <p className="p-5 text-xs text-slate-500 dark:text-slate-400">
            {diff.lines.length === 0
              ? 'Paste or import two drafts above to compare them line by line.'
              : 'No differences detected under the active comparison rules.'}
          </p>
        ) : viewMode === 'split' ? (
          <div className="overflow-x-auto max-h-[420px] overflow-y-auto divide-y divide-slate-900/5 dark:divide-white/5 font-mono text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 bg-slate-900/[0.03] dark:bg-white/[0.03] text-[11px] font-sans font-semibold text-slate-500 dark:text-slate-400">
              <div className="px-3 py-1.5 border-b md:border-b-0 md:border-r border-slate-900/8 dark:border-white/8">
                Original (A)
              </div>
              <div className="px-3 py-1.5">Revised (B) — word-level highlights</div>
            </div>
            {splitRows.map((row, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-2">
                <div
                  className={`flex items-baseline gap-2 px-3 py-1.5 md:border-r border-slate-900/8 dark:border-white/8 ${
                    row.leftType === 'removed'
                      ? 'bg-rose-500/[0.1] text-rose-950 dark:text-rose-100'
                      : row.leftType === 'empty'
                        ? 'bg-slate-900/[0.02] dark:bg-white/[0.015] text-slate-400'
                        : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className="w-7 shrink-0 text-right tabular-nums text-[10px] opacity-60 select-none">
                    {row.leftNumber ?? ''}
                  </span>
                  <span className="w-3 shrink-0 font-bold select-none" aria-hidden="true">
                    {row.leftType === 'removed' ? '−' : ' '}
                  </span>
                  <span className="whitespace-pre-wrap break-words flex-1">
                    {row.leftSegments
                      ? renderWordSegments(row.leftSegments, 'left')
                      : row.leftText || ' '}
                  </span>
                </div>

                <div
                  className={`flex items-baseline gap-2 px-3 py-1.5 ${
                    row.rightType === 'added'
                      ? 'bg-emerald-500/[0.1] text-emerald-950 dark:text-emerald-100'
                      : row.rightType === 'empty'
                        ? 'bg-slate-900/[0.02] dark:bg-white/[0.015] text-slate-400'
                        : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className="w-7 shrink-0 text-right tabular-nums text-[10px] opacity-60 select-none">
                    {row.rightNumber ?? ''}
                  </span>
                  <span className="w-3 shrink-0 font-bold select-none" aria-hidden="true">
                    {row.rightType === 'added' ? '+' : ' '}
                  </span>
                  <span className="whitespace-pre-wrap break-words flex-1">
                    {row.rightSegments
                      ? renderWordSegments(row.rightSegments, 'right')
                      : row.rightText || ' '}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[420px] overflow-y-auto divide-y divide-slate-900/5 dark:divide-white/5 font-mono text-xs">
            {visibleLines.map((line, idx) => {
              const rowClass =
                line.type === 'added'
                  ? 'bg-emerald-500/[0.11] text-emerald-950 dark:text-emerald-100'
                  : line.type === 'removed'
                    ? 'bg-rose-500/[0.11] text-rose-950 dark:text-rose-100'
                    : 'text-slate-700 dark:text-slate-300';
              const marker =
                line.type === 'added' ? '+' : line.type === 'removed' ? '−' : ' ';
              return (
                <div key={idx} className={`flex items-baseline gap-2 px-3 py-1.5 ${rowClass}`}>
                  <span className="w-8 shrink-0 text-right tabular-nums text-[10px] opacity-60 select-none">
                    {line.leftLineNumber ?? ''}
                  </span>
                  <span className="w-8 shrink-0 text-right tabular-nums text-[10px] opacity-60 select-none">
                    {line.rightLineNumber ?? ''}
                  </span>
                  <span className="w-4 shrink-0 font-bold select-none" aria-hidden="true">
                    {marker}
                  </span>
                  <span className="whitespace-pre-wrap break-words flex-1">
                    {line.text || ' '}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        Uses a deterministic Longest Common Subsequence (LCS) algorithm with inline word-level highlighting directly inside your browser. Drafts are never uploaded.
      </p>
    </div>
  );
}
