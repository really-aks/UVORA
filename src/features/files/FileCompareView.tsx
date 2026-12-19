import { useMemo, useState } from 'react';
import { ArrowLeftRight, FileUp, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import { ExportActionBar, FileErrorAlert } from '../../components/files/shared';
import {
  type StructuredFileError,
  createStructuredFileError,
  exportTextFile,
  getFileProductCapability,
  ingestBrowserFiles,
} from '../../lib/files/core';
import {
  buildSideBySideRows,
  computeLineDiff,
  formatUnifiedDiffText,
} from '../../lib/tools/diffEngine';

export function FileCompareView() {
  const capability = useMemo(() => getFileProductCapability('file-text-compare'), []);
  const policy = useMemo(() => ({ ...capability.buildIntakePolicy(), maxFiles: 1 }), [capability]);

  const [leftText, setLeftText] = useState('');
  const [rightText, setRightText] = useState('');
  const [leftName, setLeftName] = useState('original.txt');
  const [rightName, setRightName] = useState('revised.txt');
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [viewMode, setViewMode] = useState<'side-by-side' | 'unified'>('side-by-side');
  const [error, setError] = useState<StructuredFileError | null>(null);

  const loadSide = async (side: 'left' | 'right', fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    const batch = await ingestBrowserFiles(fileList, policy);
    if (batch.rejected.length > 0) {
      setError(batch.rejected[0].error);
      return;
    }
    const record = batch.accepted[0];
    if (!record) return;
    try {
      const content = new TextDecoder('utf-8', { fatal: false }).decode(
        await record.file.arrayBuffer()
      );
      if (side === 'left') {
        setLeftText(content);
        setLeftName(record.sanitizedName);
      } else {
        setRightText(content);
        setRightName(record.sanitizedName);
      }
    } catch {
      setError(createStructuredFileError('CORRUPT_INPUT', 'Could not read text from the selected file.'));
    }
  };

  const diff = useMemo(
    () =>
      computeLineDiff(leftText, rightText, {
        ignoreCase,
        ignoreWhitespace,
      }),
    [leftText, rightText, ignoreCase, ignoreWhitespace]
  );

  const sideBySideRows = useMemo(
    () => (viewMode === 'side-by-side' ? buildSideBySideRows(diff) : []),
    [diff, viewMode]
  );

  const unifiedText = useMemo(() => formatUnifiedDiffText(diff), [diff]);
  const hasAnyInput = leftText.length > 0 || rightText.length > 0;

  const handleSwap = () => {
    setLeftText(rightText);
    setRightText(leftText);
    setLeftName(rightName);
    setRightName(leftName);
  };

  const handleClear = () => {
    setLeftText('');
    setRightText('');
    setLeftName('original.txt');
    setRightName('revised.txt');
    setError(null);
  };

  return (
    <div className="space-y-5">
      <FileErrorAlert error={error} onDismiss={() => setError(null)} />

      <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Textual line-by-line comparison only (not binary diff or visual PDF comparison).
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={handleSwap} disabled={!hasAnyInput}>
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
              Swap
            </Button>
            <Button variant="ghost" size="sm" onClick={handleClear} disabled={!hasAnyInput}>
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Clear
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="cmp-left" className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                Original ({leftName})
              </label>
              <label className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium text-[#081022] dark:text-slate-100 hover:border-[#3B82F6] cursor-pointer">
                <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
                Open file
                <input
                  type="file"
                  accept={policy.acceptAttribute}
                  onChange={(e) => {
                    void loadSide('left', e.target.files);
                    e.target.value = '';
                  }}
                  className="sr-only"
                />
              </label>
            </div>
            <textarea
              id="cmp-left"
              value={leftText}
              onChange={(e) => setLeftText(e.target.value)}
              placeholder="Paste original text or open a text file…"
              className="w-full min-h-[200px] rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white/90 dark:bg-slate-950/75 p-3 text-xs sm:text-sm font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="cmp-right" className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                Revised ({rightName})
              </label>
              <label className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium text-[#081022] dark:text-slate-100 hover:border-[#3B82F6] cursor-pointer">
                <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
                Open file
                <input
                  type="file"
                  accept={policy.acceptAttribute}
                  onChange={(e) => {
                    void loadSide('right', e.target.files);
                    e.target.value = '';
                  }}
                  className="sr-only"
                />
              </label>
            </div>
            <textarea
              id="cmp-right"
              value={rightText}
              onChange={(e) => setRightText(e.target.value)}
              placeholder="Paste revised text or open a text file…"
              className="w-full min-h-[200px] rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white/90 dark:bg-slate-950/75 p-3 text-xs sm:text-sm font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/75 dark:border-slate-800/75 pt-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
            <label className="inline-flex min-h-[36px] items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ignoreCase}
                onChange={(e) => setIgnoreCase(e.target.checked)}
                className="h-4 w-4 rounded accent-[#2563EB]"
              />
              Ignore case
            </label>
            <label className="inline-flex min-h-[36px] items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={ignoreWhitespace}
                onChange={(e) => setIgnoreWhitespace(e.target.checked)}
                className="h-4 w-4 rounded accent-[#2563EB]"
              />
              Ignore whitespace
            </label>
          </div>

          <div className="flex items-center gap-2" role="group" aria-label="Diff layout">
            <Button
              variant={viewMode === 'side-by-side' ? 'tinted' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('side-by-side')}
              aria-pressed={viewMode === 'side-by-side'}
            >
              Side-by-side
            </Button>
            <Button
              variant={viewMode === 'unified' ? 'tinted' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('unified')}
              aria-pressed={viewMode === 'unified'}
            >
              Unified
            </Button>
          </div>
        </div>
      </SurfaceCard>

      {hasAnyInput && (
        <>
          <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium">
              <span className="text-emerald-700 dark:text-emerald-300">
                +{diff.addedCount} added
              </span>
              <span className="text-rose-700 dark:text-rose-300">
                −{diff.removedCount} removed
              </span>
              <span className="text-slate-600 dark:text-slate-400">
                {diff.unchangedCount} unchanged
              </span>
              <span className="text-slate-600 dark:text-slate-400">
                {diff.similarityPercent}% similarity
              </span>
            </div>

            {diff.truncated && (
              <p className="text-xs text-amber-800 dark:text-amber-200">
                Comparison capped at 800 lines per input to keep your browser responsive.
              </p>
            )}

            {viewMode === 'side-by-side' ? (
              <div className="overflow-x-auto rounded-[12px] border border-slate-200 dark:border-slate-800">
                <table className="w-full min-w-[600px] border-collapse font-mono text-xs">
                  <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                    {sideBySideRows.map((row, idx) => (
                      <tr key={idx}>
                        <td className="w-10 select-none bg-slate-100/70 dark:bg-slate-900/70 px-2 py-1 text-right text-slate-500">
                          {row.leftNumber ?? ''}
                        </td>
                        <td
                          className={`w-1/2 whitespace-pre-wrap break-words px-2.5 py-1 ${
                            row.leftType === 'removed'
                              ? 'bg-rose-500/12 text-rose-950 dark:text-rose-100'
                              : row.leftType === 'empty'
                                ? 'bg-slate-100/50 dark:bg-slate-900/35'
                                : ''
                          }`}
                        >
                          {row.leftSegments
                            ? row.leftSegments.map((seg, si) => (
                                <span
                                  key={si}
                                  className={
                                    seg.type === 'removed'
                                      ? 'bg-rose-500/28 rounded-sm'
                                      : ''
                                  }
                                >
                                  {seg.text}
                                </span>
                              ))
                            : row.leftText}
                        </td>
                        <td className="w-10 select-none border-l border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/70 px-2 py-1 text-right text-slate-500">
                          {row.rightNumber ?? ''}
                        </td>
                        <td
                          className={`w-1/2 whitespace-pre-wrap break-words px-2.5 py-1 ${
                            row.rightType === 'added'
                              ? 'bg-emerald-500/12 text-emerald-950 dark:text-emerald-100'
                              : row.rightType === 'empty'
                                ? 'bg-slate-100/50 dark:bg-slate-900/35'
                                : ''
                          }`}
                        >
                          {row.rightSegments
                            ? row.rightSegments.map((seg, si) => (
                                <span
                                  key={si}
                                  className={
                                    seg.type === 'added'
                                      ? 'bg-emerald-500/28 rounded-sm'
                                      : ''
                                  }
                                >
                                  {seg.text}
                                </span>
                              ))
                            : row.rightText}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <pre className="rounded-[12px] border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 p-3 font-mono text-xs overflow-x-auto max-h-[500px] overflow-y-auto">
                {diff.lines.map((line, idx) => (
                  <div
                    key={idx}
                    className={`px-2 py-0.5 whitespace-pre-wrap break-words ${
                      line.type === 'added'
                        ? 'bg-emerald-500/15 text-emerald-950 dark:text-emerald-100'
                        : line.type === 'removed'
                          ? 'bg-rose-500/15 text-rose-950 dark:text-rose-100'
                          : ''
                    }`}
                  >
                    {line.type === 'added' ? '+ ' : line.type === 'removed' ? '- ' : '  '}
                    {line.text}
                  </div>
                ))}
              </pre>
            )}
          </SurfaceCard>

          <ExportActionBar
            fileName="comparison.diff"
            outputBytes={new TextEncoder().encode(unifiedText).byteLength}
            primaryLabel="Download .diff"
            onExport={(name) => exportTextFile(unifiedText, name, 'text/plain;charset=utf-8')}
            onCopy={async () => {
              try {
                await navigator.clipboard.writeText(unifiedText);
                return true;
              } catch {
                return false;
              }
            }}
          />
        </>
      )}
    </div>
  );
}
