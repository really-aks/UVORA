import { useMemo, useState } from 'react';
import { AlertTriangle, FileText, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import {
  ExportActionBar,
  FileDropzoneIntake,
  FileErrorAlert,
  TaskProgressBanner,
} from '../../components/files/shared';
import {
  type StructuredFileError,
  createStructuredFileError,
  exportTextFile,
  getFileProductCapability,
  ingestBrowserFiles,
  throwIfAborted,
  useFileTask,
} from '../../lib/files/core';
import {
  type DocxInlineRun,
  type DocxReadResult,
  readDocxSafely,
} from '../../lib/files/engines/docxEngine';

function renderRuns(runs: DocxInlineRun[]) {
  return runs.map((run, idx) => {
    let content: React.ReactNode = run.text;
    if (run.bold) content = <strong className="font-semibold">{content}</strong>;
    if (run.italic) content = <em className="italic">{content}</em>;
    if (run.underline) content = <span className="underline underline-offset-2">{content}</span>;
    return <span key={idx}>{content}</span>;
  });
}

export function DocxReaderView() {
  const capability = useMemo(() => getFileProductCapability('file-doc-reader-convert'), []);
  const policy = useMemo(() => capability.buildIntakePolicy(), [capability]);
  const task = useFileTask<DocxReadResult>();

  const [sourceName, setSourceName] = useState('');
  const [sourceBytes, setSourceBytes] = useState<number | null>(null);
  const [result, setResult] = useState<DocxReadResult | null>(null);
  const [exportFormat, setExportFormat] = useState<'txt' | 'md'>('md');
  const [exportName, setExportName] = useState('document.md');
  const [error, setError] = useState<StructuredFileError | null>(null);

  const handleFilesSelected = async (files: File[]) => {
    setError(null);
    setResult(null);

    const batch = await ingestBrowserFiles(files, policy);
    if (batch.rejected.length > 0) {
      setError(batch.rejected[0].error);
      return;
    }

    const record = batch.accepted[0];
    if (!record) return;

    const baseName = record.sanitizedName.replace(/\.docx$/i, '') || 'document';
    setSourceName(record.originalName);
    setSourceBytes(record.sizeBytes);
    setExportName(`${baseName}.${exportFormat}`);

    const outcome = await task.run(async (ctx) => {
      ctx.reportProgress(1, 3, 'Reading document bytes…');
      const buffer = await record.file.arrayBuffer();
      throwIfAborted(ctx.signal, 'Reading document bytes');
      ctx.reportProgress(2, 3, 'Parsing DOCX structure safely…');
      const parsed = await readDocxSafely(buffer);
      throwIfAborted(ctx.signal, 'Parsing DOCX structure');
      ctx.reportProgress(3, 3, 'Document ready');
      return parsed;
    });

    if (outcome.phase === 'succeeded' && outcome.result) {
      setResult(outcome.result);
    } else if (outcome.error && outcome.error.code !== 'CANCELLED') {
      setError(
        createStructuredFileError('CORRUPT_INPUT', outcome.error.detail, {
          recoveryHint:
            'Confirm the file is a valid unencrypted .docx Word document (legacy binary .doc files are not supported).',
        })
      );
    }
  };

  const handleFormatSwitch = (nextFmt: 'txt' | 'md') => {
    setExportFormat(nextFmt);
    setExportName((prev) => {
      const base = prev.replace(/\.(txt|md)$/i, '') || 'document';
      return `${base}.${nextFmt}`;
    });
  };

  const exportContent = result
    ? exportFormat === 'md'
      ? result.markdown
      : result.plainText
    : '';
  const outputBytes = useMemo(
    () => new TextEncoder().encode(exportContent).byteLength,
    [exportContent]
  );

  const handleClear = () => {
    task.cancel();
    setResult(null);
    setSourceName('');
    setSourceBytes(null);
    setError(null);
  };

  return (
    <div className="space-y-5">
      <FileDropzoneIntake
        policy={policy}
        compact={result !== null}
        title="Open a .docx Word document for safe read-only viewing"
        description="Extracts headings, paragraphs, bold/italic/underline emphasis, lists, and tables locally without executing macros or external links."
        acceptedFormatsLabel="DOCX"
        buttonLabel="Choose .docx file"
        onFilesSelected={handleFilesSelected}
      />

      <TaskProgressBanner
        phase={task.snapshot.phase}
        progress={task.snapshot.progress}
        onCancel={task.cancel}
      />

      <FileErrorAlert error={error} onDismiss={() => setError(null)} />

      {result && (
        <>
          <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/75 dark:border-slate-800/75 pb-3">
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-semibold text-[#081022] dark:text-slate-100 truncate">
                  {sourceName}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {result.wordCount.toLocaleString()} words · {result.paragraphCount} blocks ·{' '}
                  {result.tableCount} {result.tableCount === 1 ? 'table' : 'tables'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant={exportFormat === 'md' ? 'tinted' : 'ghost'}
                  size="sm"
                  onClick={() => handleFormatSwitch('md')}
                  aria-pressed={exportFormat === 'md'}
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  Markdown
                </Button>
                <Button
                  variant={exportFormat === 'txt' ? 'tinted' : 'ghost'}
                  size="sm"
                  onClick={() => handleFormatSwitch('txt')}
                  aria-pressed={exportFormat === 'txt'}
                >
                  TXT
                </Button>
                <Button variant="ghost" size="sm" onClick={handleClear}>
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  Clear
                </Button>
              </div>
            </div>

            {(result.hasMacros || result.hasImages) && (
              <div className="space-y-2">
                {result.hasMacros && (
                  <div className="flex items-start gap-2 rounded-[12px] border border-amber-400/50 bg-amber-50/90 dark:bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                    <p>
                      This document contains VBA macro data (<code>vbaProject.bin</code>). Macros
                      are never executed and are ignored during reading.
                    </p>
                  </div>
                )}
                {result.hasImages && (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Embedded media assets were detected in this document. V1 extracts readable text
                    and table structure only.
                  </p>
                )}
              </div>
            )}

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Complex page layout, headers/footers, floating shapes, and exact pagination are not
              preserved in read-only extraction mode.
            </p>

            <div className="rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/75 p-5 sm:p-6 space-y-4 text-sm text-[#081022] dark:text-slate-100 overflow-x-auto max-h-[600px] overflow-y-auto">
              {result.blocks.length === 0 ? (
                <p className="text-slate-500 dark:text-slate-400">
                  No readable body text was found in this document.
                </p>
              ) : (
                result.blocks.map((block, idx) => {
                  if (block.type === 'heading') {
                    if (block.level === 1) {
                      return (
                        <h2 key={idx} className="text-2xl font-bold tracking-tight">
                          {renderRuns(block.runs)}
                        </h2>
                      );
                    }
                    if (block.level === 2) {
                      return (
                        <h3 key={idx} className="text-xl font-semibold tracking-tight">
                          {renderRuns(block.runs)}
                        </h3>
                      );
                    }
                    return (
                      <h4 key={idx} className="text-base font-semibold">
                        {renderRuns(block.runs)}
                      </h4>
                    );
                  }
                  if (block.type === 'list-item') {
                    return (
                      <p
                        key={idx}
                        className="leading-relaxed"
                        style={{ paddingLeft: `${(block.level + 1) * 1.25}rem` }}
                      >
                        <span className="mr-2 text-slate-500" aria-hidden="true">
                          {block.ordered ? '•' : '–'}
                        </span>
                        {renderRuns(block.runs)}
                      </p>
                    );
                  }
                  if (block.type === 'table') {
                    return (
                      <div key={idx} className="overflow-x-auto">
                        <table className="w-full border-collapse text-sm">
                          <tbody>
                            {block.rows.map((row, ri) => (
                              <tr key={ri} className={ri === 0 ? 'bg-slate-100 dark:bg-slate-900 font-medium' : ''}>
                                {row.map((cell, ci) => (
                                  <td
                                    key={ci}
                                    className="border border-slate-300 dark:border-slate-700 px-3 py-2 align-top"
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  }
                  return (
                    <p key={idx} className="leading-relaxed">
                      {renderRuns(block.runs)}
                    </p>
                  );
                })
              )}
            </div>
          </SurfaceCard>

          <ExportActionBar
            fileName={exportName}
            onFileNameChange={setExportName}
            outputBytes={outputBytes}
            sourceBytes={sourceBytes}
            primaryLabel={`Download .${exportFormat}`}
            disabled={!exportContent}
            lossyNotice="Exported TXT/Markdown contains extracted text and table structure only — Word layout styling is not retained."
            onExport={(name) =>
              exportTextFile(
                exportContent,
                name,
                exportFormat === 'md'
                  ? 'text/markdown;charset=utf-8'
                  : 'text/plain;charset=utf-8',
                { sourceBytes }
              )
            }
            onCopy={
              exportContent
                ? async () => {
                    try {
                      await navigator.clipboard.writeText(exportContent);
                      return true;
                    } catch {
                      return false;
                    }
                  }
                : undefined
            }
          />
        </>
      )}
    </div>
  );
}
