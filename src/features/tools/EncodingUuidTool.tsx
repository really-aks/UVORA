import { Check, Copy, RefreshCw, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { copyTextSafely } from '../../lib/clipboard';
import {
  decodeBase64Utf8,
  decodeHtmlEntities,
  decodeUrlComponentSafe,
  encodeBase64Utf8,
  encodeHtmlEntities,
  encodeUrlComponentSafe,
  generateSecureUuids,
} from '../../lib/tools/developerTools';

type DevUtilityTab = 'base64' | 'url' | 'html' | 'uuid';

export default function EncodingUuidTool() {
  const [tab, setTab] = useState<DevUtilityTab>('base64');
  const [direction, setDirection] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState('');
  const [uuidCount, setUuidCount] = useState(5);
  const [uuidUppercase, setUuidUppercase] = useState(false);
  const [uuidNonce, setUuidNonce] = useState(0);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  const transformResult = useMemo(() => {
    if (tab === 'uuid') return null;
    if (!input) return { ok: true, output: '' };

    if (tab === 'base64') {
      return direction === 'encode'
        ? encodeBase64Utf8(input)
        : decodeBase64Utf8(input);
    }
    if (tab === 'url') {
      return direction === 'encode'
        ? encodeUrlComponentSafe(input)
        : decodeUrlComponentSafe(input);
    }
    return {
      ok: true,
      output:
        direction === 'encode'
          ? encodeHtmlEntities(input)
          : decodeHtmlEntities(input),
    };
  }, [tab, direction, input]);

  const uuidResult = useMemo(() => {
    if (tab !== 'uuid') return null;
    // Reference uuidNonce so Regenerate generates a fresh cryptographic batch
    void uuidNonce;
    return generateSecureUuids(uuidCount, uuidUppercase);
  }, [tab, uuidCount, uuidUppercase, uuidNonce]);

  const outputText =
    tab === 'uuid'
      ? uuidResult?.ok
        ? uuidResult.uuids.join('\n')
        : ''
      : transformResult?.ok
        ? transformResult.output ?? ''
        : '';

  const handleCopy = async () => {
    if (!outputText) return;
    const res = await copyTextSafely(outputText);
    setCopyState(res.ok ? 'copied' : 'failed');
    if (res.ok) window.setTimeout(() => setCopyState('idle'), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Mode Tabs */}
      <div role="tablist" aria-label="Developer utility mode" className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'base64', label: 'Base64 (UTF-8)' },
            { id: 'url', label: 'URL Encode / Decode' },
            { id: 'html', label: 'HTML Entities' },
            { id: 'uuid', label: 'UUID v4 Generator' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => {
              setTab(item.id);
              setCopyState('idle');
            }}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
              tab === item.id
                ? 'bg-[#2563EB] text-white'
                : 'surface-subtle text-slate-700 dark:text-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'uuid' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] surface-subtle p-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <label htmlFor="uvora-uuid-count" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Count (1–25):
                </label>
                <input
                  id="uvora-uuid-count"
                  type="number"
                  min={1}
                  max={25}
                  value={uuidCount}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (Number.isFinite(n)) setUuidCount(Math.min(25, Math.max(1, Math.floor(n))));
                  }}
                  className="w-20 min-h-[38px] px-2.5 rounded-lg bg-white dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono text-sm tabular-nums text-[#0A1124] dark:text-white"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={uuidUppercase}
                  onChange={(e) => setUuidUppercase(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#2563EB]"
                />
                <span>Uppercase</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setUuidNonce((n) => n + 1);
                  setCopyState('idle');
                }}
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Generate New</span>
              </Button>
              <Button variant="primary" size="sm" onClick={handleCopy} disabled={!outputText}>
                {copyState === 'copied' ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy All</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {uuidResult && !uuidResult.ok ? (
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              {uuidResult.error}
            </p>
          ) : (
            <pre className="p-4 rounded-[16px] surface-subtle font-mono text-xs sm:text-sm leading-relaxed text-[#0A1124] dark:text-slate-100 overflow-x-auto">
              {outputText}
            </pre>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Direction & Quick Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl surface-subtle p-1">
              {(['encode', 'decode'] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => {
                    setDirection(dir);
                    setCopyState('idle');
                  }}
                  className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                    direction === dir
                      ? 'bg-[#2563EB] text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {dir}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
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
              <Button
                variant="primary"
                size="sm"
                onClick={handleCopy}
                disabled={!outputText}
              >
                {copyState === 'copied' ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Output</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          <div>
            <label
              htmlFor="uvora-dev-tool-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Input text
            </label>
            <textarea
              id="uvora-dev-tool-input"
              rows={4}
              spellCheck={false}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setCopyState('idle');
              }}
              placeholder={
                tab === 'base64'
                  ? direction === 'encode'
                    ? 'Type UTF-8 text to encode to Base64…'
                    : 'Paste Base64 string to decode…'
                  : tab === 'url'
                    ? direction === 'encode'
                      ? 'Enter query text or URL parameter to encode…'
                      : 'Paste percent-encoded text (e.g. hello%20world)…'
                    : 'Enter HTML snippet or entity-encoded text…'
              }
              className="w-full rounded-[16px] p-4 font-mono text-xs sm:text-sm surface-subtle text-[#0A1124] dark:text-white border border-slate-900/10 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
            />
          </div>

          {transformResult && !transformResult.ok ? (
            <p
              role="alert"
              className="rounded-[14px] p-3.5 border border-red-500/25 bg-red-500/[0.08] text-xs sm:text-sm text-red-700 dark:text-red-300"
            >
              {transformResult.error}
            </p>
          ) : (
            <div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Result
              </p>
              <pre className="min-h-[84px] p-4 rounded-[16px] surface-subtle font-mono text-xs sm:text-sm text-[#0A1124] dark:text-slate-100 whitespace-pre-wrap break-all">
                {outputText || 'Output appears live as you type.'}
              </pre>
            </div>
          )}
        </div>
      )}

      {copyState === 'failed' && (
        <p role="alert" className="text-xs text-amber-700 dark:text-amber-300">
          Clipboard access failed. Select the output text manually to copy.
        </p>
      )}

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        UUID v4 values use Web Crypto randomness (`crypto.randomUUID` / `crypto.getRandomValues`). All encoding and decoding stays entirely inside your browser.
      </p>
    </div>
  );
}
