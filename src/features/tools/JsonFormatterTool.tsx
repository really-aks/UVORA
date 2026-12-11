import { AlertCircle, Check, CheckCircle2, Copy, Minimize2, RotateCcw, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { copyTextSafely } from '../../lib/clipboard';
import { processJson } from '../../lib/tools/jsonTools';

const SAMPLE_JSON = `{
  "platform": "UVORA",
  "spaces": ["tools", "education", "technology", "explore", "answers", "resources"],
  "localFirst": true,
  "navigation": { "expandedTabs": 5, "compressedSearch": true }
}`;

export default function JsonFormatterTool() {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<'format' | 'minify'>('format');
  const [indent, setIndent] = useState<2 | 4>(2);
  const [sortKeys, setSortKeys] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  const result = useMemo(
    () => processJson(input, { mode, indent, sortKeys }),
    [input, mode, indent, sortKeys]
  );

  const handleCopyOutput = async () => {
    if (!result.ok || !result.output) return;
    const copied = await copyTextSafely(result.output);
    setCopyState(copied.ok ? 'copied' : 'failed');
    if (copied.ok) {
      window.setTimeout(() => setCopyState('idle'), 2000);
    }
  };

  return (
    <div className="space-y-5">
      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setInput(SAMPLE_JSON);
              setCopyState('idle');
            }}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Load Sample</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setInput('');
              setCopyState('idle');
            }}
            disabled={!input}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl surface-subtle p-1">
            <button
              type="button"
              onClick={() => setMode('format')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                mode === 'format'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Pretty ({indent} spaces)
            </button>
            <button
              type="button"
              onClick={() => setMode('minify')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                mode === 'minify'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Minimize2 className="w-3 h-3" aria-hidden="true" />
              <span>Minify</span>
            </button>
          </div>
        </div>
      </div>

      {/* Secondary Formatting Options */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
        {mode === 'format' && (
          <div className="inline-flex items-center gap-2">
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
          <span>Sort object keys alphabetically</span>
        </label>
      </div>

      {/* Input Area */}
      <div>
        <label
          htmlFor="uvora-json-input"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
        >
          JSON Input
        </label>
        <textarea
          id="uvora-json-input"
          rows={7}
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

      {/* Validation Status & Stats */}
      {input.trim() !== '' && (
        result.ok && result.stats ? (
          <div className="space-y-3">
            <div className="rounded-[14px] px-4 py-3 border border-emerald-500/25 bg-emerald-500/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Valid JSON ({result.stats.rootType})</span>
              </span>
              <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                {result.stats.keyCount} keys · {result.stats.arrayItems} items · depth {result.stats.maxDepth} · {result.stats.byteSize} B
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Formatted Output
              </p>
              <Button variant="primary" size="sm" onClick={handleCopyOutput}>
                {copyState === 'copied' ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy JSON</span>
                  </>
                )}
              </Button>
            </div>

            <pre className="p-4 rounded-[16px] surface-subtle font-mono text-xs text-slate-800 dark:text-slate-100 whitespace-pre-wrap break-words overflow-x-auto max-h-[360px] overflow-y-auto">
              {result.output}
            </pre>
            {copyState === 'failed' && (
              <p role="alert" className="text-xs text-amber-700 dark:text-amber-300">
                Clipboard access was denied. Select the formatted output above to copy manually.
              </p>
            )}
          </div>
        ) : (
          <div
            role="alert"
            className="rounded-[16px] p-4 border border-red-500/25 bg-red-500/[0.08] flex items-start gap-3 text-xs sm:text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1 min-w-0">
              <p className="font-semibold">
                Invalid JSON syntax
                {result.errorLine
                  ? ` (around line ${result.errorLine}, column ${result.errorColumn ?? 1})`
                  : ''}
              </p>
              <p className="font-mono text-xs break-words">{result.error}</p>
            </div>
          </div>
        )
      )}

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        Uses native browser JSON.parse and JSON.stringify only (strict RFC 8259 JSON — trailing commas and comments are flagged as invalid). Data is never stored or transmitted.
      </p>
    </div>
  );
}
