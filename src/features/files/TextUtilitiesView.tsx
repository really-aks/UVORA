import { useMemo, useState } from 'react';
import { Replace, Trash2, Undo2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import {
  ExportActionBar,
  FileDropzoneIntake,
  FileErrorAlert,
} from '../../components/files/shared';
import {
  type StructuredFileError,
  exportTextFile,
  getFileProductCapability,
  ingestBrowserFiles,
} from '../../lib/files/core';
import {
  type TextTransformKind,
  analyzeText,
  applyTextTransform,
  dedupeLines,
  findAndReplaceText,
  sortLines,
} from '../../lib/tools/textTools';

export function TextUtilitiesView() {
  const capability = useMemo(() => getFileProductCapability('file-text-utilities'), []);
  const policy = useMemo(() => capability.buildIntakePolicy(), [capability]);

  const [text, setText] = useState('');
  const [previousText, setPreviousText] = useState<string | null>(null);
  const [fileName, setFileName] = useState('cleaned-text.txt');
  const [sourceBytes, setSourceBytes] = useState<number | null>(null);
  const [error, setError] = useState<StructuredFileError | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [findTerm, setFindTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [preserveAcronyms, setPreserveAcronyms] = useState(true);
  const [dedupeCaseInsensitive, setDedupeCaseInsensitive] = useState(false);
  const [sortRemoveDupes, setSortRemoveDupes] = useState(false);

  const metrics = useMemo(() => analyzeText(text), [text]);
  const outputBytes = useMemo(() => new TextEncoder().encode(text).byteLength, [text]);

  const handleFilesSelected = async (files: File[]) => {
    setError(null);
    const batch = await ingestBrowserFiles(files, policy);
    if (batch.rejected.length > 0 && batch.accepted.length === 0) {
      setError(batch.rejected[0].error);
      return;
    }
    const record = batch.accepted[0];
    if (!record) return;
    const raw = new TextDecoder('utf-8', { fatal: false }).decode(await record.file.arrayBuffer());
    setPreviousText(text || null);
    setText(raw);
    setSourceBytes(record.sizeBytes);
    setFileName(record.sanitizedName.replace(/\.[^.]+$/, '') + '-cleaned.txt');
    setStatusMessage(`Loaded ${record.originalName}.`);
  };

  const runTransform = (kind: TextTransformKind, label: string) => {
    if (!text) return;
    setPreviousText(text);
    const next = applyTextTransform(text, kind, { preserveAcronyms });
    setText(next);
    setStatusMessage(`Applied: ${label}.`);
  };

  const handleDedupe = () => {
    if (!text) return;
    setPreviousText(text);
    const before = text.replace(/\r\n?/g, '\n').split('\n').length;
    const next = dedupeLines(text, dedupeCaseInsensitive);
    const after = next.split('\n').length;
    setText(next);
    setStatusMessage(`Removed ${before - after} duplicate line(s).`);
  };

  const handleSort = (dir: 'asc' | 'desc') => {
    if (!text) return;
    setPreviousText(text);
    let next = sortLines(text, dir);
    if (sortRemoveDupes) {
      next = dedupeLines(next, dedupeCaseInsensitive);
    }
    setText(next);
    setStatusMessage(
      `Sorted lines ${dir === 'asc' ? 'A–Z' : 'Z–A'}${sortRemoveDupes ? ' (duplicates removed)' : ''}.`
    );
  };

  const handleReplace = () => {
    if (!text || !findTerm) return;
    setPreviousText(text);
    const res = findAndReplaceText(text, findTerm, replaceTerm, caseSensitive);
    setText(res.output);
    setStatusMessage(`Replaced ${res.replacements} occurrence(s).`);
  };

  const handleUndo = () => {
    if (previousText === null) return;
    setText(previousText);
    setPreviousText(null);
    setStatusMessage('Reverted last transform.');
  };

  const handleClear = () => {
    setText('');
    setPreviousText(null);
    setSourceBytes(null);
    setStatusMessage(null);
    setError(null);
  };

  return (
    <div className="space-y-5">
      <FileDropzoneIntake
        policy={policy}
        compact
        title="Open a TXT or Markdown file — or paste text below"
        acceptedFormatsLabel="TXT, MD"
        buttonLabel="Open text file"
        onFilesSelected={handleFilesSelected}
      />

      <FileErrorAlert error={error} onDismiss={() => setError(null)} />

      <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          {[
            { label: 'Words', value: metrics.words },
            { label: 'Characters', value: metrics.characters },
            { label: 'Lines', value: metrics.lines },
            { label: 'Paragraphs', value: metrics.paragraphs },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-[12px] border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 py-2.5 px-3"
            >
              <p className="text-lg font-semibold font-mono text-[#081022] dark:text-slate-100">
                {stat.value.toLocaleString()}
              </p>
              <p className="text-[11px] uppercase tracking-wide text-slate-600 dark:text-slate-400">
                {stat.label}
              </p>
            </div>
          ))}
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="text-utils-input"
              className="text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Working text
            </label>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleUndo}
                disabled={previousText === null}
              >
                <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                Undo last
              </Button>
              <Button variant="ghost" size="sm" onClick={handleClear} disabled={!text}>
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Clear
              </Button>
            </div>
          </div>

          <textarea
            id="text-utils-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste or type text to count, normalize case, trim whitespace, sort, or deduplicate…"
            className="w-full min-h-[240px] rounded-[14px] border border-slate-300/85 dark:border-slate-700/85 bg-white/90 dark:bg-slate-950/75 p-4 text-sm leading-relaxed font-mono text-[#081022] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] resize-y"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-2.5 items-end">
          <div className="space-y-1">
            <label htmlFor="tu-find" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Find
            </label>
            <input
              id="tu-find"
              type="text"
              value={findTerm}
              onChange={(e) => setFindTerm(e.target.value)}
              placeholder="Text to find…"
              className="w-full min-h-[44px] rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white/85 dark:bg-slate-900/75 px-3 text-sm text-[#081022] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="tu-replace" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Replace with
            </label>
            <input
              id="tu-replace"
              type="text"
              value={replaceTerm}
              onChange={(e) => setReplaceTerm(e.target.value)}
              placeholder="Replacement…"
              className="w-full min-h-[44px] rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white/85 dark:bg-slate-900/75 px-3 text-sm text-[#081022] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-[44px] items-center gap-2 px-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={caseSensitive}
                onChange={(e) => setCaseSensitive(e.target.checked)}
                className="h-4 w-4 rounded accent-[#2563EB]"
              />
              Match case
            </label>
            <Button variant="secondary" size="sm" disabled={!text || !findTerm} onClick={handleReplace}>
              <Replace className="w-3.5 h-3.5" aria-hidden="true" />
              Replace all
            </Button>
          </div>
        </div>

        <div className="space-y-3 border-t border-slate-200/75 dark:border-slate-800/75 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" disabled={!text} onClick={() => runTransform('uppercase', 'UPPERCASE')}>
              UPPERCASE
            </Button>
            <Button variant="secondary" size="sm" disabled={!text} onClick={() => runTransform('lowercase', 'lowercase')}>
              lowercase
            </Button>
            <Button variant="secondary" size="sm" disabled={!text} onClick={() => runTransform('title', 'Title Case')}>
              Title Case
            </Button>
            <Button variant="secondary" size="sm" disabled={!text} onClick={() => runTransform('sentence', 'Sentence case')}>
              Sentence case
            </Button>
            <Button variant="secondary" size="sm" disabled={!text} onClick={() => runTransform('trim-whitespace', 'Trim whitespace')}>
              Trim whitespace
            </Button>
            <Button variant="secondary" size="sm" disabled={!text} onClick={() => runTransform('remove-blank-lines', 'Remove blank lines')}>
              Remove blank lines
            </Button>
            <Button variant="secondary" size="sm" disabled={!text} onClick={() => handleSort('asc')}>
              Sort A–Z
            </Button>
            <Button variant="secondary" size="sm" disabled={!text} onClick={() => handleSort('desc')}>
              Sort Z–A
            </Button>
            <Button variant="secondary" size="sm" disabled={!text} onClick={handleDedupe}>
              Deduplicate lines
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-700 dark:text-slate-300">
            <label className="inline-flex min-h-[36px] items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={preserveAcronyms}
                onChange={(e) => setPreserveAcronyms(e.target.checked)}
                className="h-4 w-4 rounded accent-[#2563EB]"
              />
              Preserve acronyms in sentence case
            </label>
            <label className="inline-flex min-h-[36px] items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={dedupeCaseInsensitive}
                onChange={(e) => setDedupeCaseInsensitive(e.target.checked)}
                className="h-4 w-4 rounded accent-[#2563EB]"
              />
              Ignore case when deduplicating
            </label>
            <label className="inline-flex min-h-[36px] items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={sortRemoveDupes}
                onChange={(e) => setSortRemoveDupes(e.target.checked)}
                className="h-4 w-4 rounded accent-[#2563EB]"
              />
              Remove duplicates while sorting
            </label>
          </div>
        </div>

        {statusMessage && (
          <p role="status" className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
            {statusMessage}
          </p>
        )}
      </SurfaceCard>

      <ExportActionBar
        fileName={fileName}
        onFileNameChange={setFileName}
        outputBytes={outputBytes}
        sourceBytes={sourceBytes}
        primaryLabel="Download .txt"
        disabled={!text}
        onExport={(name) => exportTextFile(text, name, 'text/plain;charset=utf-8', { sourceBytes })}
        onCopy={
          text
            ? async () => {
                try {
                  await navigator.clipboard.writeText(text);
                  return true;
                } catch {
                  return false;
                }
              }
            : undefined
        }
      />
    </div>
  );
}
