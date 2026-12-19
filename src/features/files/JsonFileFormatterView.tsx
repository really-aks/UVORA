import { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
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
import { processJson } from '../../lib/tools/jsonTools';

export function JsonFileFormatterView() {
  const capability = useMemo(() => getFileProductCapability('file-json-formatter'), []);
  const policy = useMemo(() => capability.buildIntakePolicy(), [capability]);

  const [input, setInput] = useState('');
  const [mode, setMode] = useState<'format' | 'minify'>('format');
  const [indent, setIndent] = useState<2 | 4>(2);
  const [sortKeys, setSortKeys] = useState(false);
  const [fileName, setFileName] = useState('formatted.json');
  const [sourceBytes, setSourceBytes] = useState<number | null>(null);
  const [error, setError] = useState<StructuredFileError | null>(null);

  const handleFilesSelected = async (files: File[]) => {
    setError(null);
    const batch = await ingestBrowserFiles(files, policy);
    if (batch.rejected.length > 0) {
      setError(batch.rejected[0].error);
      return;
    }
    const record = batch.accepted[0];
    if (!record) return;
    const raw = new TextDecoder('utf-8', { fatal: false }).decode(await record.file.arrayBuffer());
    setInput(raw);
    setSourceBytes(record.sizeBytes);
    setFileName(record.sanitizedName.replace(/\.[^.]+$/, '') + '.json');
  };

  const result = useMemo(() => {
    if (!input.trim()) return null;
    return processJson(input, { mode, indent, sortKeys });
  }, [input, mode, indent, sortKeys]);

  const output = result?.ok && result.output ? result.output : '';

  return (
    <div className="space-y-5">
      <FileDropzoneIntake
        policy={policy}
        compact={input.length > 0}
        title="Open a .json file — or paste JSON below"
        description="Parses strictly with native JSON.parse (never eval). Validates syntax, reports error locations, formats, minifies, and sorts keys."
        acceptedFormatsLabel="JSON, TXT"
        buttonLabel="Open JSON file"
        onFilesSelected={handleFilesSelected}
      />

      <FileErrorAlert error={error} onDismiss={() => setError(null)} />

      <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={mode === 'format' && indent === 2 ? 'tinted' : 'secondary'}
              size="sm"
              onClick={() => {
                setMode('format');
                setIndent(2);
              }}
            >
              Pretty (2 spaces)
            </Button>
            <Button
              variant={mode === 'format' && indent === 4 ? 'tinted' : 'secondary'}
              size="sm"
              onClick={() => {
                setMode('format');
                setIndent(4);
              }}
            >
              Pretty (4 spaces)
            </Button>
            <Button
              variant={mode === 'minify' ? 'tinted' : 'secondary'}
              size="sm"
              onClick={() => setMode('minify')}
            >
              Minify
            </Button>
            <label className="inline-flex min-h-[38px] items-center gap-2 px-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={sortKeys}
                onChange={(e) => setSortKeys(e.target.checked)}
                className="h-4 w-4 rounded accent-[#2563EB]"
              />
              Sort keys
            </label>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setInput('');
              setSourceBytes(null);
            }}
            disabled={!input}
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            Clear
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="json-in" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Input JSON
            </label>
            <textarea
              id="json-in"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Paste JSON text or open a .json file above…'
              spellCheck={false}
              className="w-full min-h-[280px] rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white/90 dark:bg-slate-950/75 p-3 font-mono text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="json-out" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Formatted output
            </label>
            <textarea
              id="json-out"
              readOnly
              value={output}
              placeholder="Valid formatted JSON appears here…"
              className="w-full min-h-[280px] rounded-[12px] border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 p-3 font-mono text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            />
          </div>
        </div>

        {result && !result.ok && (
          <div
            role="alert"
            className="rounded-[12px] border border-rose-400/50 bg-rose-50/90 dark:bg-rose-950/40 px-4 py-3 text-xs sm:text-sm text-rose-950 dark:text-rose-100"
          >
            <p className="font-semibold">
              Invalid JSON
              {result.errorLine ? ` (line ${result.errorLine}${result.errorColumn ? `, column ${result.errorColumn}` : ''})` : ''}
            </p>
            <p className="mt-0.5">{result.error}</p>
          </div>
        )}

        {result?.ok && result.stats && (
          <p className="text-xs text-emerald-700 dark:text-emerald-300">
            Valid JSON · Root: {result.stats.rootType} · {result.stats.keyCount.toLocaleString()} keys ·{' '}
            {result.stats.arrayItems.toLocaleString()} array items · Depth {result.stats.maxDepth}
          </p>
        )}
      </SurfaceCard>

      <ExportActionBar
        fileName={fileName}
        onFileNameChange={setFileName}
        outputBytes={new TextEncoder().encode(output).byteLength}
        sourceBytes={sourceBytes}
        primaryLabel="Download .json"
        disabled={!output}
        onExport={(name) => exportTextFile(output, name, 'application/json;charset=utf-8', { sourceBytes })}
        onCopy={
          output
            ? async () => {
                try {
                  await navigator.clipboard.writeText(output);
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
