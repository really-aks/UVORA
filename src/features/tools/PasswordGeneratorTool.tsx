import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { copyTextSafely } from '../../lib/clipboard';
import { triggerTextDownload } from '../../lib/files/downloadHelper';
import {
  type StrengthAssessment,
  analyzeExistingPassword,
  generateSecurePassphrase,
  generateSecurePassword,
  generateSecurePin,
} from '../../lib/tools/passwordEngine';

type GeneratorTab = 'password' | 'passphrase' | 'pin' | 'audit';

export default function PasswordGeneratorTool() {
  const [tab, setTab] = useState<GeneratorTab>('password');

  // Password controls
  const [length, setLength] = useState(20);
  const [uppercase, setUppercase] = useState(true);
  const [lowercase, setLowercase] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(true);

  // Passphrase controls
  const [wordCount, setWordCount] = useState(5);
  const [separator, setSeparator] = useState<'-' | '_' | '.' | ' '>('-');
  const [capitalize, setCapitalize] = useState(true);
  const [includeNumber, setIncludeNumber] = useState(true);

  // PIN controls
  const [pinLength, setPinLength] = useState(6);

  // Audit controls
  const [auditCandidate, setAuditCandidate] = useState('');
  const [showAuditText, setShowAuditText] = useState(false);

  // Batch count
  const [batchCount, setBatchCount] = useState(1);

  const [results, setResults] = useState<string[]>([]);
  const [assessment, setAssessment] = useState<StrengthAssessment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | 'all' | null>(null);

  const regenerate = useCallback(() => {
    if (tab === 'audit') return;
    const generated: string[] = [];
    let latestAssessment: StrengthAssessment | null = null;
    for (let i = 0; i < batchCount; i += 1) {
      const outcome =
        tab === 'password'
          ? generateSecurePassword({
              length,
              uppercase,
              lowercase,
              digits,
              symbols,
              excludeAmbiguous,
            })
          : tab === 'passphrase'
            ? generateSecurePassphrase({
                wordCount,
                separator,
                capitalize,
                includeNumber,
              })
            : generateSecurePin(pinLength);
      if (!outcome.ok) {
        setError(outcome.error);
        setResults([]);
        setAssessment(null);
        return;
      }
      generated.push(outcome.value);
      latestAssessment = outcome.assessment;
    }
    setError(null);
    setResults(generated);
    setAssessment(latestAssessment);
    setCopiedIdx(null);
  }, [
    tab,
    length,
    uppercase,
    lowercase,
    digits,
    symbols,
    excludeAmbiguous,
    wordCount,
    separator,
    capitalize,
    includeNumber,
    pinLength,
    batchCount,
  ]);

  useEffect(() => {
    regenerate();
  }, [regenerate]);

  const auditReport = useMemo(
    () => analyzeExistingPassword(auditCandidate),
    [auditCandidate]
  );

  const handleCopy = async (text: string, key: number | 'all') => {
    const res = await copyTextSafely(text);
    if (res.ok) {
      setCopiedIdx(key);
      window.setTimeout(() => setCopiedIdx((prev) => (prev === key ? null : prev)), 1800);
    }
  };

  const activeAssessment = tab === 'audit' ? auditReport.assessment : assessment;

  const strengthColor =
    activeAssessment?.tone === 'emerald'
      ? 'bg-emerald-500'
      : activeAssessment?.tone === 'blue'
        ? 'bg-blue-500'
        : activeAssessment?.tone === 'amber'
          ? 'bg-amber-500'
          : 'bg-red-500';

  const strengthPct = activeAssessment
    ? Math.min(100, Math.max(8, Math.round((activeAssessment.entropyBits / 128) * 100)))
    : 0;

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div role="tablist" aria-label="Password studio mode" className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'password', label: 'Random Password' },
              { id: 'passphrase', label: 'Memorable Passphrase' },
              { id: 'pin', label: 'PIN Code' },
              { id: 'audit', label: 'Audit Strength (Local)' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? 'uv-accent-bg'
                  : 'surface-subtle text-slate-700 dark:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          <span>Web Crypto CSPRNG · Zero network calls</span>
        </span>
      </div>

      {tab === 'audit' ? (
        <div className="rounded-2xl surface-subtle border border-slate-900/10 dark:border-white/10 p-4 sm:p-5 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="uvora-audit-pw"
              className="block text-xs font-semibold text-[#0A1124] dark:text-white"
            >
              Test a Password Locally (never stored or transmitted)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="uvora-audit-pw"
                type={showAuditText ? 'text' : 'password'}
                value={auditCandidate}
                onChange={(e) => setAuditCandidate(e.target.value)}
                autoComplete="off"
                placeholder="Type or paste a password to estimate entropy and weaknesses…"
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowAuditText((v) => !v)}
                aria-label={showAuditText ? 'Hide password' : 'Show password'}
              >
                {showAuditText ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#0A1124] dark:text-white">
                Assessment: {auditReport.assessment.label} · {auditReport.length} chars
              </span>
              <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                ~{auditReport.assessment.entropyBits} effective bits · Est. offline crack: {auditReport.crackTimeOffline}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-200 ${strengthColor}`}
                style={{ width: `${auditCandidate ? strengthPct : 0}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {[
              { label: 'Lowercase (a–z)', ok: auditReport.hasLower },
              { label: 'Uppercase (A–Z)', ok: auditReport.hasUpper },
              { label: 'Numbers (0–9)', ok: auditReport.hasDigits },
              { label: 'Symbols (!@#…)', ok: auditReport.hasSymbols },
            ].map((chk) => (
              <div
                key={chk.label}
                className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                  chk.ok
                    ? 'border-emerald-500/25 bg-emerald-500/[0.08] text-emerald-800 dark:text-emerald-300'
                    : 'border-slate-900/10 dark:border-white/10 bg-white/60 dark:bg-white/[0.02] text-slate-500 dark:text-slate-400'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="font-medium">{chk.label}</span>
              </div>
            ))}
          </div>

          {!auditCandidate ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enter a password above to run a local strength and pattern check.
            </p>
          ) : auditReport.warnings.length > 0 ? (
            <div className="space-y-1.5">
              {auditReport.warnings.map((w) => (
                <p
                  key={w}
                  className="text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{w}</span>
                </p>
              ))}
            </div>
          ) : (
            <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
              No common patterns, repeats, or dictionary shortcuts detected.
            </p>
          )}
        </div>
      ) : (
        <>
          {/* Output Box + Strength Meter */}
          <div className="rounded-2xl surface-subtle border border-slate-900/10 dark:border-white/10 p-4 sm:p-5 space-y-4">
            {error ? (
              <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                {error}
              </p>
            ) : (
              <div className="space-y-2">
                {results.map((val, idx) => (
                  <div
                    key={`${idx}-${val.slice(0, 6)}`}
                    className="p-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/10 dark:border-white/10 flex items-center justify-between gap-3"
                  >
                    <code className="font-mono text-sm sm:text-base font-semibold text-[#0A1124] dark:text-white break-all select-all">
                      {val}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopy(val, idx)}
                      aria-label="Copy generated secret"
                      className="min-h-[36px] px-3 rounded-lg surface-subtle text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      {copiedIdx === idx ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {assessment && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0A1124] dark:text-white">
                    Strength: {assessment.label}
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    ~{assessment.entropyBits} bits of entropy
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width] duration-200 ${strengthColor}`}
                    style={{ width: `${strengthPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <label htmlFor="pw-batch">Generate:</label>
                <select
                  id="pw-batch"
                  value={batchCount}
                  onChange={(e) => setBatchCount(Number(e.target.value))}
                  className="min-h-[36px] px-2.5 rounded-lg bg-white/85 dark:bg-[#0D1324] border border-slate-900/12 dark:border-white/12 text-xs font-mono text-[#0A1124] dark:text-white"
                >
                  {[1, 3, 5, 10].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'item' : 'items'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {results.length > 0 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      triggerTextDownload(
                        results.join('\n'),
                        `uvora-${tab}s.txt`,
                        'text/plain;charset=utf-8'
                      )
                    }
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>.txt</span>
                  </Button>
                )}
                {results.length > 1 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCopy(results.join('\n'), 'all')}
                  >
                    {copiedIdx === 'all' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                        <span>Copied All</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy All</span>
                      </>
                    )}
                  </Button>
                )}
                <Button variant="primary" size="sm" onClick={regenerate}>
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Regenerate</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Options Panel */}
          <div className="rounded-2xl surface-subtle border border-slate-900/10 dark:border-white/10 p-4 sm:p-5 space-y-4">
            {tab === 'password' ? (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#0A1124] dark:text-white">
                    <label htmlFor="pw-length">Character Length</label>
                    <span className="font-mono tabular-nums">{length} chars</span>
                  </div>
                  <input
                    id="pw-length"
                    type="range"
                    min={8}
                    max={64}
                    value={length}
                    onChange={(e) => setLength(Number(e.target.value))}
                    className="w-full accent-[var(--uvora-accent)]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#0A1124] dark:text-slate-200">
                  <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/70 dark:bg-white/[0.03] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={uppercase}
                      onChange={(e) => setUppercase(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#2563EB]"
                    />
                    <span>Uppercase (A–Z)</span>
                  </label>
                  <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/70 dark:bg-white/[0.03] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={lowercase}
                      onChange={(e) => setLowercase(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#2563EB]"
                    />
                    <span>Lowercase (a–z)</span>
                  </label>
                  <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/70 dark:bg-white/[0.03] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={digits}
                      onChange={(e) => setDigits(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#2563EB]"
                    />
                    <span>Numbers (0–9)</span>
                  </label>
                  <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/70 dark:bg-white/[0.03] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={symbols}
                      onChange={(e) => setSymbols(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#2563EB]"
                    />
                    <span>Symbols (!@#$…)</span>
                  </label>
                  <label className="sm:col-span-2 flex items-center gap-2.5 p-2.5 rounded-xl bg-white/70 dark:bg-white/[0.03] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={excludeAmbiguous}
                      onChange={(e) => setExcludeAmbiguous(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#2563EB]"
                    />
                    <span>Exclude visually ambiguous characters (0, O, 1, l, I, |)</span>
                  </label>
                </div>
              </>
            ) : tab === 'passphrase' ? (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#0A1124] dark:text-white">
                    <label htmlFor="pp-words">Word Count</label>
                    <span className="font-mono tabular-nums">{wordCount} words</span>
                  </div>
                  <input
                    id="pp-words"
                    type="range"
                    min={3}
                    max={8}
                    value={wordCount}
                    onChange={(e) => setWordCount(Number(e.target.value))}
                    className="w-full accent-[var(--uvora-accent)]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs text-[#0A1124] dark:text-slate-200">
                  <div className="space-y-1">
                    <label htmlFor="pp-sep" className="block font-semibold">
                      Separator
                    </label>
                    <select
                      id="pp-sep"
                      value={separator}
                      onChange={(e) => setSeparator(e.target.value as '-' | '_' | '.' | ' ')}
                      className="w-full min-h-[38px] px-2.5 rounded-xl bg-white/85 dark:bg-[#0D1324] border border-slate-900/12 dark:border-white/12 text-xs text-[#0A1124] dark:text-white"
                    >
                      <option value="-">Hyphen (-)</option>
                      <option value="_">Underscore (_)</option>
                      <option value=".">Period (.)</option>
                      <option value=" ">Space ( )</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/70 dark:bg-white/[0.03] cursor-pointer self-end min-h-[38px]">
                    <input
                      type="checkbox"
                      checked={capitalize}
                      onChange={(e) => setCapitalize(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#2563EB]"
                    />
                    <span>Capitalize Words</span>
                  </label>
                  <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/70 dark:bg-white/[0.03] cursor-pointer self-end min-h-[38px]">
                    <input
                      type="checkbox"
                      checked={includeNumber}
                      onChange={(e) => setIncludeNumber(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#2563EB]"
                    />
                    <span>Include Number</span>
                  </label>
                </div>
              </>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#0A1124] dark:text-white">
                  <label htmlFor="pin-length">PIN Digits</label>
                  <span className="font-mono tabular-nums">{pinLength} digits</span>
                </div>
                <input
                  id="pin-length"
                  type="range"
                  min={4}
                  max={12}
                  value={pinLength}
                  onChange={(e) => setPinLength(Number(e.target.value))}
                  className="w-full accent-[var(--uvora-accent)]"
                />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
