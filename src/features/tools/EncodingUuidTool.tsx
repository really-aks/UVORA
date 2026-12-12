import {
  ArrowUpDown,
  Check,
  CheckCircle2,
  Copy,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { copyTextSafely } from '../../lib/clipboard';
import {
  type SupportedHashAlgorithm,
  computeShaDigest,
  decodeBase64Utf8,
  decodeHexUtf8,
  decodeHtmlEntities,
  decodeUrlComponentSafe,
  encodeBase64Utf8,
  encodeHexUtf8,
  encodeHtmlEntities,
  encodeUrlComponentSafe,
  generateSecureUuids,
  inspectJwtToken,
} from '../../lib/tools/developerTools';

type DevUtilityTab = 'base64' | 'url' | 'html' | 'hex' | 'jwt' | 'hash' | 'uuid';

// Standard non-secret example JWT (alg: HS256, sub: uvora-demo, exp: 2030-01-01)
const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1dm9yYS1kZW1vIiwibmFtZSI6IlVWT1JBIFdvcmtzcGFjZSIsInJvbGUiOiJlZGl0b3IiLCJpYXQiOjE3NjAwMDAwMDAsImV4cCI6MTg5MzQ1NjAwMH0.demo-signature-placeholder';

export default function EncodingUuidTool() {
  const [tab, setTab] = useState<DevUtilityTab>('base64');
  const [direction, setDirection] = useState<'encode' | 'decode'>('encode');
  const [base64UrlSafe, setBase64UrlSafe] = useState(false);
  const [input, setInput] = useState('');
  const [hashAlgo, setHashAlgo] = useState<SupportedHashAlgorithm>('SHA-256');
  const [expectedHash, setExpectedHash] = useState('');
  const [hashOutput, setHashOutput] = useState<{ ok: boolean; output?: string; error?: string }>({
    ok: true,
    output: '',
  });
  const [uuidCount, setUuidCount] = useState(5);
  const [uuidUppercase, setUuidUppercase] = useState(false);
  const [uuidNonce, setUuidNonce] = useState(0);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    if (tab !== 'hash') return;
    if (!input) {
      setHashOutput({ ok: true, output: '' });
      return;
    }
    let cancelled = false;
    void computeShaDigest(input, hashAlgo).then((res) => {
      if (!cancelled) setHashOutput(res);
    });
    return () => {
      cancelled = true;
    };
  }, [tab, input, hashAlgo]);

  const transformResult = useMemo(() => {
    if (tab === 'uuid' || tab === 'hash' || tab === 'jwt') return null;
    if (!input) return { ok: true, output: '' };

    if (tab === 'base64') {
      return direction === 'encode'
        ? encodeBase64Utf8(input, base64UrlSafe)
        : decodeBase64Utf8(input);
    }
    if (tab === 'hex') {
      return direction === 'encode' ? encodeHexUtf8(input) : decodeHexUtf8(input);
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
  }, [tab, direction, input, base64UrlSafe]);

  const jwtResult = useMemo(() => {
    if (tab !== 'jwt' || !input.trim()) return null;
    return inspectJwtToken(input);
  }, [tab, input]);

  const uuidResult = useMemo(() => {
    if (tab !== 'uuid') return null;
    void uuidNonce;
    return generateSecureUuids(uuidCount, uuidUppercase);
  }, [tab, uuidCount, uuidUppercase, uuidNonce]);

  const outputText =
    tab === 'uuid'
      ? uuidResult?.ok
        ? uuidResult.uuids.join('\n')
        : ''
      : tab === 'hash'
        ? hashOutput.ok
          ? hashOutput.output ?? ''
          : ''
        : tab === 'jwt'
          ? jwtResult?.ok
            ? `${jwtResult.headerJson}\n\n${jwtResult.payloadJson}`
            : ''
          : transformResult?.ok
            ? transformResult.output ?? ''
            : '';

  const checksumMatch = useMemo(() => {
    if (tab !== 'hash' || !expectedHash.trim() || !hashOutput.ok || !hashOutput.output) {
      return null;
    }
    return expectedHash.trim().toLowerCase() === hashOutput.output.toLowerCase();
  }, [tab, expectedHash, hashOutput]);

  const handleCopy = async () => {
    if (!outputText) return;
    const res = await copyTextSafely(outputText);
    setCopyState(res.ok ? 'copied' : 'failed');
    if (res.ok) window.setTimeout(() => setCopyState('idle'), 2000);
  };

  const handleSwapOutputToInput = () => {
    if (!outputText || tab === 'hash' || tab === 'uuid' || tab === 'jwt') return;
    setInput(outputText);
    setDirection((prev) => (prev === 'encode' ? 'decode' : 'encode'));
    setCopyState('idle');
  };

  return (
    <div className="space-y-5">
      {/* Mode Tabs */}
      <div role="tablist" aria-label="Developer utility mode" className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'base64', label: 'Base64 / URL' },
            { id: 'url', label: 'URL Encode' },
            { id: 'html', label: 'HTML Entities' },
            { id: 'hex', label: 'Hex (UTF-8)' },
            { id: 'jwt', label: 'JWT Inspector' },
            { id: 'hash', label: 'SHA Hash & Verify' },
            { id: 'uuid', label: 'UUID v4' },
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
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
              tab === item.id
                ? 'uv-accent-bg'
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
          {/* Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {tab === 'hash' ? (
              <div className="inline-flex flex-wrap rounded-xl surface-subtle p-1">
                {(['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const).map((algo) => (
                  <button
                    key={algo}
                    type="button"
                    onClick={() => {
                      setHashAlgo(algo);
                      setCopyState('idle');
                    }}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                      hashAlgo === algo
                        ? 'uv-accent-bg'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {algo}
                  </button>
                ))}
              </div>
            ) : tab === 'jwt' ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setInput(SAMPLE_JWT);
                    setCopyState('idle');
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Load Sample JWT</span>
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex rounded-xl surface-subtle p-1">
                  {(['encode', 'decode'] as const).map((dir) => (
                    <button
                      key={dir}
                      type="button"
                      onClick={() => {
                        setDirection(dir);
                        setCopyState('idle');
                      }}
                      className={`min-h-[34px] px-3.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                        direction === dir
                          ? 'uv-accent-bg'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {dir}
                    </button>
                  ))}
                </div>

                {tab === 'base64' && direction === 'encode' && (
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={base64UrlSafe}
                      onChange={(e) => setBase64UrlSafe(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#2563EB]"
                    />
                    <span>URL-safe Base64URL (RFC 4648)</span>
                  </label>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {tab !== 'hash' && tab !== 'jwt' && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleSwapOutputToInput}
                  disabled={!outputText}
                >
                  <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Swap</span>
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setInput('');
                  setExpectedHash('');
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

          {/* Input */}
          <div>
            <label
              htmlFor="uvora-dev-tool-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
            >
              {tab === 'jwt' ? 'Encoded JWT Token (Bearer prefix auto-stripped)' : 'Input text'}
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
                tab === 'hash'
                  ? `Type or paste text to compute its ${hashAlgo} hexadecimal digest…`
                  : tab === 'jwt'
                    ? 'Paste a JWT token (eyJhbGciOi...) to decode header, claims, and expiry timestamps locally…'
                    : tab === 'hex'
                      ? direction === 'encode'
                        ? 'Type UTF-8 text to convert to hex bytes…'
                        : 'Paste hex bytes (e.g. 55 56 4f 52 41 or 0x55564f5241)…'
                      : tab === 'base64'
                        ? direction === 'encode'
                          ? 'Type UTF-8 text to encode to Base64 or Base64URL…'
                          : 'Paste Base64 or Base64URL string to decode…'
                        : tab === 'url'
                          ? direction === 'encode'
                            ? 'Enter query text or URL parameter to encode…'
                            : 'Paste percent-encoded text (e.g. hello%20world)…'
                          : 'Enter HTML snippet or entity-encoded text…'
              }
              className="w-full rounded-[16px] p-4 font-mono text-xs sm:text-sm surface-subtle text-[#0A1124] dark:text-white border border-slate-900/10 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
            />
          </div>

          {/* Output Views */}
          {tab === 'jwt' ? (
            jwtResult ? (
              jwtResult.ok ? (
                <div className="space-y-3">
                  <div className="rounded-[14px] surface-subtle border border-slate-900/10 dark:border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[#0A1124] dark:text-white font-semibold">
                      alg: {jwtResult.algorithm}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                      {jwtResult.issuedAt ? `iat: ${jwtResult.issuedAt.slice(0, 19).replace('T', ' ')}Z` : 'No iat'}
                      {' · '}
                      {jwtResult.expiresAt
                        ? `exp: ${jwtResult.expiresAt.slice(0, 19).replace('T', ' ')}Z`
                        : 'No exp'}
                    </span>
                    {jwtResult.isExpired !== undefined && (
                      <span
                        className={`font-semibold ${
                          jwtResult.isExpired
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {jwtResult.isExpired ? 'Expired' : 'Active (Unexpired)'}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Header
                      </p>
                      <pre className="p-3.5 rounded-[14px] surface-subtle font-mono text-xs text-[#0A1124] dark:text-cyan-200 whitespace-pre-wrap break-all">
                        {jwtResult.headerJson}
                      </pre>
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Payload Claims
                      </p>
                      <pre className="p-3.5 rounded-[14px] surface-subtle font-mono text-xs text-[#0A1124] dark:text-emerald-200 whitespace-pre-wrap break-all">
                        {jwtResult.payloadJson}
                      </pre>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Signature segment decoded locally for inspection only — cryptographic signature verification requires the issuer secret or public key.
                    </span>
                  </p>
                </div>
              ) : (
                <p
                  role="alert"
                  className="rounded-[14px] p-3.5 border border-red-500/25 bg-red-500/[0.08] text-xs sm:text-sm text-red-700 dark:text-red-300"
                >
                  {jwtResult.error}
                </p>
              )
            ) : (
              <div className="min-h-[84px] p-4 rounded-[16px] surface-subtle font-mono text-xs text-slate-500 dark:text-slate-400 flex items-center">
                Paste a JWT token above or click Load Sample JWT to inspect its claims locally.
              </div>
            )
          ) : (tab === 'hash' ? !hashOutput.ok : transformResult && !transformResult.ok) ? (
            <p
              role="alert"
              className="rounded-[14px] p-3.5 border border-red-500/25 bg-red-500/[0.08] text-xs sm:text-sm text-red-700 dark:text-red-300"
            >
              {tab === 'hash' ? hashOutput.error : transformResult?.error}
            </p>
          ) : (
            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  {tab === 'hash' ? `${hashAlgo} Hex Digest` : 'Result'}
                </p>
                <pre className="min-h-[84px] p-4 rounded-[16px] surface-subtle font-mono text-xs sm:text-sm text-[#0A1124] dark:text-slate-100 whitespace-pre-wrap break-all">
                  {outputText || 'Output appears live as you type.'}
                </pre>
              </div>

              {tab === 'hash' && (
                <div className="rounded-[14px] surface-subtle border border-slate-900/10 dark:border-white/10 p-3.5 space-y-2">
                  <label
                    htmlFor="uvora-expected-hash"
                    className="block text-xs font-semibold text-[#0A1124] dark:text-white"
                  >
                    Verify Expected Checksum (optional)
                  </label>
                  <input
                    id="uvora-expected-hash"
                    type="text"
                    value={expectedHash}
                    onChange={(e) => setExpectedHash(e.target.value)}
                    placeholder={`Paste expected ${hashAlgo} hex digest to verify match…`}
                    className="w-full min-h-[38px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono text-xs text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
                  />
                  {checksumMatch !== null && (
                    <p
                      role="status"
                      className={`text-xs font-semibold inline-flex items-center gap-1.5 ${
                        checksumMatch
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {checksumMatch ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          <span>Exact match — computed digest equals expected checksum.</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" aria-hidden="true" />
                          <span>Mismatch — computed digest does not match expected checksum.</span>
                        </>
                      )}
                    </p>
                  )}
                </div>
              )}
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
        UUID v4 and SHA digests use browser Web Crypto APIs directly. All encoding, JWT inspection, and checksum verification stay strictly on your device.
      </p>
    </div>
  );
}
