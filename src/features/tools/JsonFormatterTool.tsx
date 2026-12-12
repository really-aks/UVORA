import {
  AlertCircle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  Minimize2,
  RotateCcw,
  Search,
  Sparkles,
  Table,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { copyTextSafely } from '../../lib/clipboard';
import {
  buildExportFilename,
  formatFileBytes,
  triggerTextDownload,
} from '../../lib/files/downloadHelper';
import {
  escapeJsonAsString,
  jsonToCsvText,
  jsonToTypeScript,
  processJson,
  queryJsonByPath,
  unescapeJsonString,
} from '../../lib/tools/jsonTools';

const SAMPLE_JSON = `{
  "platform": "UVORA",
  "spaces": ["tools", "education", "technology", "explore", "answers", "resources"],
  "localFirst": true,
  "navigation": { "expandedTabs": 5, "compressedSearch": true }
}`;

const SAMPLE_TABLE_JSON = `[
  { "tool": "JSON Studio", "category": "Developer", "offline": true },
  { "tool": "Regex Workbench", "category": "Developer", "offline": true },
  { "tool": "Color & WCAG", "category": "Design", "offline": true }
]`;

type JsonOutputView = 'json' | 'typescript' | 'csv' | 'escape';

export default function JsonFormatterTool() {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<'format' | 'minify'>('format');
  const [indent, setIndent] = useState<2 | 4>(2);
  const [sortKeys, setSortKeys] = useState(false);
  const [outputView, setOutputView] = useState<JsonOutputView>('json');
  const [escapeDir, setEscapeDir] = useState<'escape' | 'unescape'>('escape');
  const [tsRootName, setTsRootName] = useState('RootData');
  const [pathQuery, setPathQuery] = useState('');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [queryCopied, setQueryCopied] = useState(false);
  const [fileNote, setFileNote] = useState<string | null>(null);
  const [sourceFileName, setSourceFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const result = useMemo(
    () => processJson(input, { mode, indent, sortKeys }),
    [input, mode, indent, sortKeys]
  );

  const pathResult = useMemo(() => {
    if (!result.ok || result.parsed === undefined || !pathQuery.trim()) return null;
    return queryJsonByPath(result.parsed, pathQuery);
  }, [result.ok, result.parsed, pathQuery]);

  const activeOutput = useMemo((): {
    ok: boolean;
    text: string;
    error?: string;
    ext: string;
    mime: string;
    label: string;
  } => {
    if (outputView === 'escape') {
      if (escapeDir === 'escape') {
        return {
          ok: true,
          text: input ? escapeJsonAsString(input) : '',
          ext: 'txt',
          mime: 'text/plain;charset=utf-8',
          label: 'Escaped JSON String',
        };
      }
      const unescaped = unescapeJsonString(input);
      return {
        ok: unescaped.ok,
        text: unescaped.ok ? unescaped.output : '',
        error: unescaped.ok ? undefined : unescaped.error,
        ext: 'json',
        mime: 'application/json;charset=utf-8',
        label: 'Unescaped Output',
      };
    }

    if (!result.ok || result.parsed === undefined) {
      return {
        ok: false,
        text: '',
        error: result.error,
        ext: 'json',
        mime: 'application/json;charset=utf-8',
        label: 'Output',
      };
    }

    if (outputView === 'typescript') {
      return {
        ok: true,
        text: jsonToTypeScript(result.parsed, tsRootName || 'RootData'),
        ext: 'ts',
        mime: 'text/typescript;charset=utf-8',
        label: 'TypeScript Interfaces',
      };
    }

    if (outputView === 'csv') {
      const csvRes = jsonToCsvText(result.parsed);
      return {
        ok: csvRes.ok,
        text: csvRes.ok ? csvRes.csv : '',
        error: csvRes.ok ? undefined : csvRes.error,
        ext: 'csv',
        mime: 'text/csv;charset=utf-8',
        label: csvRes.ok ? `CSV Table (${csvRes.rowCount} rows)` : 'CSV Table',
      };
    }

    return {
      ok: true,
      text: result.output ?? '',
      ext: 'json',
      mime: 'application/json;charset=utf-8',
      label: mode === 'minify' ? 'Minified JSON' : `Formatted JSON (${indent} spaces)`,
    };
  }, [outputView, escapeDir, input, result, tsRootName, mode, indent]);

  const handleCopyOutput = async () => {
    if (!activeOutput.ok || !activeOutput.text) return;
    const copied = await copyTextSafely(activeOutput.text);
    setCopyState(copied.ok ? 'copied' : 'failed');
    if (copied.ok) {
      window.setTimeout(() => setCopyState('idle'), 2000);
    }
  };

  const handleCopyQuery = async () => {
    if (!pathResult || !pathResult.ok) return;
    const formatted =
      typeof pathResult.value === 'string'
        ? pathResult.value
        : JSON.stringify(pathResult.value, null, 2);
    const copied = await copyTextSafely(formatted);
    if (copied.ok) {
      setQueryCopied(true);
      window.setTimeout(() => setQueryCopied(false), 1800);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.txt"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) {
                const text = await file.text();
                setInput(text);
                setSourceFileName(file.name);
                setFileNote(`Imported “${file.name}” (${formatFileBytes(file.size)}).`);
                setCopyState('idle');
              }
              e.target.value = '';
            }}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Import .json</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setInput(SAMPLE_JSON);
              setSourceFileName('uvora-sample.json');
              setPathQuery('navigation.expandedTabs');
              setFileNote(null);
              setCopyState('idle');
            }}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Object Sample</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setInput(SAMPLE_TABLE_JSON);
              setSourceFileName('uvora-tools.json');
              setPathQuery('[0].tool');
              setFileNote(null);
              setCopyState('idle');
            }}
          >
            <Table className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Array Sample</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setInput('');
              setPathQuery('');
              setSourceFileName(null);
              setFileNote(null);
              setCopyState('idle');
            }}
            disabled={!input}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear</span>
          </Button>
        </div>

        {/* Output View Tabs */}
        <div
          role="tablist"
          aria-label="JSON output transformation view"
          className="inline-flex flex-wrap rounded-xl surface-subtle p-1 gap-0.5"
        >
          {(
            [
              { id: 'json', label: 'JSON' },
              { id: 'typescript', label: 'TypeScript' },
              { id: 'csv', label: 'CSV' },
              { id: 'escape', label: 'Escape / Unescape' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={outputView === item.id}
              onClick={() => {
                setOutputView(item.id);
                setCopyState('idle');
              }}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                outputView === item.id
                  ? 'uv-accent-bg'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {fileNote && (
        <p role="status" className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
          {fileNote}
        </p>
      )}

      {/* Contextual Formatting Options */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
        {outputView === 'json' && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-xl surface-subtle p-1">
              <button
                type="button"
                onClick={() => setMode('format')}
                className={`min-h-[32px] px-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  mode === 'format'
                    ? 'uv-accent-bg'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Pretty
              </button>
              <button
                type="button"
                onClick={() => setMode('minify')}
                className={`min-h-[32px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                  mode === 'minify'
                    ? 'uv-accent-bg'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Minimize2 className="w-3 h-3" aria-hidden="true" />
                <span>Minify</span>
              </button>
            </div>

            {mode === 'format' && (
              <div className="inline-flex items-center gap-1.5">
                <span className="font-semibold">Indent:</span>
                {([2, 4] as const).map((spaces) => (
                  <button
                    key={spaces}
                    type="button"
                    onClick={() => setIndent(spaces)}
                    className={`min-h-[32px] px-2.5 rounded-lg font-mono cursor-pointer ${
                      indent === spaces
                        ? 'bg-blue-500/15 text-[#2563EB] dark:text-cyan-300 font-semibold'
                        : 'surface-subtle'
                    }`}
                  >
                    {spaces}sp
                  </button>
                ))}
              </div>
            )}

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={sortKeys}
                onChange={(e) => setSortKeys(e.target.checked)}
                className="w-4 h-4 rounded accent-[#2563EB]"
              />
              <span>Sort keys alphabetically</span>
            </label>
          </div>
        )}

        {outputView === 'typescript' && (
          <div className="flex items-center gap-2">
            <Code2 className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <label htmlFor="uvora-ts-root" className="font-semibold">
              Root interface name:
            </label>
            <input
              id="uvora-ts-root"
              type="text"
              value={tsRootName}
              onChange={(e) => setTsRootName(e.target.value)}
              className="min-h-[34px] px-2.5 rounded-lg bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono text-xs text-[#0A1124] dark:text-white"
            />
          </div>
        )}

        {outputView === 'escape' && (
          <div className="inline-flex rounded-xl surface-subtle p-1">
            {(['escape', 'unescape'] as const).map((dir) => (
              <button
                key={dir}
                type="button"
                onClick={() => setEscapeDir(dir)}
                className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                  escapeDir === dir
                    ? 'uv-accent-bg'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {dir === 'escape' ? 'Escape as JSON String' : 'Unescape JSON String'}
              </button>
            ))}
          </div>
        )}

        {outputView === 'csv' && (
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Converts a JSON object or array of objects into RFC-4180 CSV columns.
          </span>
        )}
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="uvora-json-input"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            {outputView === 'escape' ? 'Source Text / Escaped String' : 'JSON Input'}
          </label>
          <textarea
            id="uvora-json-input"
            rows={12}
            spellCheck={false}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setCopyState('idle');
            }}
            placeholder='Paste JSON here, e.g. {"name": "UVORA", "active": true}'
            className="w-full rounded-[16px] p-4 font-mono text-xs sm:text-sm leading-relaxed surface-subtle text-[#0A1124] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 border border-slate-900/10 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
        </div>

        <div className="space-y-1.5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {activeOutput.label}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={!activeOutput.ok || !activeOutput.text}
                onClick={() => {
                  if (!activeOutput.ok || !activeOutput.text) return;
                  const name = buildExportFilename(
                    sourceFileName ?? 'uvora-data.json',
                    outputView === 'json' ? (mode === 'minify' ? 'min' : 'formatted') : outputView,
                    activeOutput.ext
                  );
                  const bytes = triggerTextDownload(activeOutput.text, name, activeOutput.mime);
                  setFileNote(`Downloaded “${name}” (${formatFileBytes(bytes)}).`);
                }}
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>.{activeOutput.ext}</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleCopyOutput}
                disabled={!activeOutput.ok || !activeOutput.text}
              >
                {copyState === 'copied' ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {input.trim() === '' ? (
            <div className="flex-1 min-h-[268px] p-4 rounded-[16px] surface-subtle border border-slate-900/10 dark:border-white/10 font-mono text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center text-center">
              Paste JSON on the left or click Object Sample / Array Sample to inspect, query, and export.
            </div>
          ) : activeOutput.ok ? (
            <pre className="flex-1 min-h-[268px] max-h-[380px] p-4 rounded-[16px] surface-subtle border border-slate-900/10 dark:border-white/10 font-mono text-xs text-slate-800 dark:text-slate-100 whitespace-pre-wrap break-words overflow-auto">
              {activeOutput.text}
            </pre>
          ) : (
            <div
              role="alert"
              className="flex-1 min-h-[160px] rounded-[16px] p-4 border border-red-500/25 bg-red-500/[0.08] flex items-start gap-3 text-xs sm:text-sm text-red-700 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1 min-w-0">
                <p className="font-semibold">
                  {outputView === 'json' || outputView === 'typescript'
                    ? `Invalid JSON syntax${
                        result.errorLine
                          ? ` (around line ${result.errorLine}, column ${result.errorColumn ?? 1})`
                          : ''
                      }`
                    : 'Conversion notice'}
                </p>
                <p className="font-mono text-xs break-words">{activeOutput.error}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Structural Status + Live JSONPath Query Bar */}
      {input.trim() !== '' && result.ok && result.stats && (
        <div className="space-y-3">
          <div className="rounded-[14px] px-4 py-2.5 border border-emerald-500/25 bg-emerald-500/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Valid JSON ({result.stats.rootType})</span>
            </span>
            <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
              {result.stats.keyCount} keys · {result.stats.arrayItems} items · depth {result.stats.maxDepth} · {result.stats.byteSize} B
            </span>
          </div>

          <div className="rounded-[16px] surface-subtle border border-slate-900/10 dark:border-white/10 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="uvora-json-path"
                className="text-xs font-semibold text-[#0A1124] dark:text-white inline-flex items-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                <span>JSON Path Query</span>
              </label>
              {pathResult?.ok && (
                <button
                  type="button"
                  onClick={handleCopyQuery}
                  className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {queryCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                      <span>Copied Value</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy Match</span>
                    </>
                  )}
                </button>
              )}
            </div>
            <input
              id="uvora-json-path"
              type="text"
              value={pathQuery}
              onChange={(e) => setPathQuery(e.target.value)}
              placeholder="e.g. navigation.expandedTabs, spaces[0], $.items[1].name"
              className="w-full min-h-[38px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono text-xs text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
            />
            {pathResult && (
              pathResult.ok ? (
                <pre className="p-3 rounded-xl bg-white/85 dark:bg-[#0A1020] font-mono text-xs text-[#0A1124] dark:text-cyan-200 whitespace-pre-wrap break-all max-h-[160px] overflow-auto">
                  {JSON.stringify(pathResult.value, null, 2)}
                </pre>
              ) : (
                <p className="text-xs text-amber-700 dark:text-amber-300 font-mono">
                  {pathResult.error}
                </p>
              )
            )}
          </div>
        </div>
      )}

      {copyState === 'failed' && (
        <p role="alert" className="text-xs text-amber-700 dark:text-amber-300">
          Clipboard access was denied. Select the formatted output above to copy manually.
        </p>
      )}

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        Uses native browser JSON.parse and JSON.stringify only (strict RFC 8259 JSON). JSONPath queries, TypeScript inference, CSV export, and escaping run 100% locally.
      </p>
    </div>
  );
}
