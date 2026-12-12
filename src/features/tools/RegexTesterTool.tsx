import { BookOpen, Check, Code2, Copy } from 'lucide-react';
import { type ReactNode, useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { copyTextSafely } from '../../lib/clipboard';
import {
  REGEX_CHEATSHEET,
  REGEX_PRESETS,
  type RegexMatchItem,
  evaluateRegexPattern,
  explainRegexPattern,
} from '../../lib/tools/regexEngine';

const FLAG_META: Array<{ flag: string; label: string }> = [
  { flag: 'g', label: 'g (Global)' },
  { flag: 'i', label: 'i (Ignore Case)' },
  { flag: 'm', label: 'm (Multiline)' },
  { flag: 's', label: 's (DotAll)' },
  { flag: 'u', label: 'u (Unicode)' },
];

function buildHighlightedSegments(text: string, matches: RegexMatchItem[]): ReactNode[] {
  if (matches.length === 0) return [text];
  const segments: ReactNode[] = [];
  let cursor = 0;

  matches.forEach((m, idx) => {
    if (m.index > cursor) {
      segments.push(<span key={`t-${idx}`}>{text.slice(cursor, m.index)}</span>);
    }
    if (m.endIndex > m.index) {
      segments.push(
        <mark
          key={`m-${idx}`}
          className="px-0.5 rounded bg-cyan-400/30 dark:bg-cyan-400/25 text-[#0A1124] dark:text-cyan-100 ring-1 ring-cyan-500/40"
        >
          {text.slice(m.index, m.endIndex)}
        </mark>
      );
      cursor = m.endIndex;
    }
  });

  if (cursor < text.length) {
    segments.push(<span key="tail">{text.slice(cursor)}</span>);
  }
  return segments;
}

export default function RegexTesterTool() {
  const [pattern, setPattern] = useState(REGEX_PRESETS[0].pattern);
  const [flags, setFlags] = useState<string[]>(['g']);
  const [sampleText, setSampleText] = useState(REGEX_PRESETS[0].sample);
  const [replacement, setReplacement] = useState(REGEX_PRESETS[0].replacement);
  const [copiedKey, setCopiedKey] = useState<'replace' | 'literal' | 'string' | null>(null);

  const flagString = flags.join('');

  const result = useMemo(
    () => evaluateRegexPattern(pattern, flagString, sampleText, replacement),
    [pattern, flagString, sampleText, replacement]
  );

  const explanation = useMemo(() => explainRegexPattern(pattern), [pattern]);

  const toggleFlag = (f: string) => {
    setFlags((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));
  };

  const applyPreset = (presetId: string) => {
    const preset = REGEX_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setPattern(preset.pattern);
    setFlags(Array.from(preset.flags));
    setSampleText(preset.sample);
    setReplacement(preset.replacement);
  };

  const handleCopy = async (text: string, key: 'replace' | 'literal' | 'string') => {
    const res = await copyTextSafely(text);
    if (res.ok) {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    }
  };

  return (
    <div className="space-y-4">
      {/* Everyday Pattern Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
          Presets:
        </span>
        {REGEX_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset.id)}
            className="min-h-[34px] px-2.5 rounded-lg surface-subtle surface-interactive text-xs font-medium text-[#0A1124] dark:text-slate-200 cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Pattern + Flags + Quick Copy */}
      <div className="rounded-2xl surface-subtle border border-slate-900/10 dark:border-white/10 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="flex-1 flex items-center rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 px-3 focus-within:ring-2 focus-within:ring-[#3B82F6]">
            <span className="font-mono text-sm text-slate-400 select-none">/</span>
            <input
              type="text"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              placeholder="Enter regular expression…"
              aria-label="Regular expression pattern"
              className="flex-1 min-h-[42px] px-2 bg-transparent font-mono text-sm text-[#0A1124] dark:text-white focus:outline-none"
            />
            <span className="font-mono text-sm text-slate-400 select-none">/{flagString}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              disabled={!pattern}
              onClick={() => handleCopy(`/${pattern}/${flagString}`, 'literal')}
            >
              {copiedKey === 'literal' ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              ) : (
                <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>Copy JS Regex</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={!pattern}
              onClick={() => handleCopy(JSON.stringify(pattern), 'string')}
            >
              {copiedKey === 'string' ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>Escaped</span>
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {FLAG_META.map((item) => {
              const active = flags.includes(item.flag);
              return (
                <button
                  key={item.flag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleFlag(item.flag)}
                  className={`min-h-[32px] px-2.5 rounded-lg font-mono text-xs font-semibold cursor-pointer ${
                    active
                      ? 'uv-accent-bg'
                      : 'bg-white/70 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick-Insert Cheatsheet Bar */}
        <div className="pt-2 border-t border-slate-900/8 dark:border-white/8 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
            Insert token:
          </span>
          {REGEX_CHEATSHEET.map((item) => (
            <button
              key={item.token}
              type="button"
              onClick={() => setPattern((prev) => `${prev}${item.token}`)}
              title={`Append ${item.token} (${item.label})`}
              className="min-h-[28px] px-2 rounded-md bg-white/80 dark:bg-[#0A1020] border border-slate-900/10 dark:border-white/10 text-[11px] hover:border-[#2563EB] dark:hover:border-cyan-400 transition-colors cursor-pointer"
            >
              <span className="font-mono font-semibold text-[#2563EB] dark:text-cyan-300">
                {item.token}
              </span>{' '}
              <span className="text-slate-500 dark:text-slate-400">{item.label}</span>
            </button>
          ))}
        </div>

        {!result.ok && (
          <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
            {result.error}
          </p>
        )}
      </div>

      {/* Test String + Live Highlight */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label
            htmlFor="regex-input-text"
            className="block text-xs font-semibold text-[#0A1124] dark:text-white"
          >
            Test Text
          </label>
          <textarea
            id="regex-input-text"
            rows={6}
            value={sampleText}
            onChange={(e) => setSampleText(e.target.value)}
            className="w-full p-3.5 rounded-2xl surface-subtle border border-slate-900/12 dark:border-white/12 font-mono text-xs sm:text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#0A1124] dark:text-white">
              Highlighted Matches
            </span>
            {result.ok && (
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {result.matches.length} {result.matches.length === 1 ? 'match' : 'matches'}
                {result.truncated ? ' (capped at 500)' : ''}
              </span>
            )}
          </div>
          <div className="min-h-[154px] p-3.5 rounded-2xl surface-subtle border border-slate-900/12 dark:border-white/12 font-mono text-xs sm:text-sm text-[#0A1124] dark:text-slate-100 whitespace-pre-wrap break-words leading-relaxed">
            {result.ok ? buildHighlightedSegments(sampleText, result.matches) : sampleText}
          </div>
        </div>
      </div>

      {/* Live Replace + Capture Groups + Plain-English Explainer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {result.ok && (
          <>
            <div className="lg:col-span-4 rounded-2xl surface-subtle border border-slate-900/10 dark:border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="regex-replace" className="text-xs font-semibold text-[#0A1124] dark:text-white">
                  Replace ($1, $2, $&)
                </label>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleCopy(result.replacedText, 'replace')}
                >
                  {copiedKey === 'replace' ? (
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
                </Button>
              </div>
              <input
                id="regex-replace"
                type="text"
                value={replacement}
                onChange={(e) => setReplacement(e.target.value)}
                placeholder="Replacement expression…"
                className="w-full min-h-[38px] px-3 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono text-xs text-[#0A1124] dark:text-white"
              />
              <pre className="p-3 rounded-xl bg-white/85 dark:bg-[#0A1020] font-mono text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap break-words max-h-[160px] overflow-y-auto">
                {result.replacedText}
              </pre>
            </div>

            <div className="lg:col-span-4 rounded-2xl surface-subtle border border-slate-900/10 dark:border-white/10 p-4 space-y-2.5">
              <p className="text-xs font-semibold text-[#0A1124] dark:text-white">
                Match &amp; Capture Groups
              </p>
              {result.matches.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No matches found for the current expression.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-0.5">
                  {result.matches.slice(0, 50).map((m, idx) => (
                    <div
                      key={`${idx}-${m.index}`}
                      className="p-2.5 rounded-xl bg-white/75 dark:bg-[#0A1020] text-xs font-mono space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#0A1124] dark:text-white break-all">
                          #{idx + 1}: {m.match || '(empty)'}
                        </span>
                        <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                          {m.index}–{m.endIndex}
                        </span>
                      </div>
                      {m.groups.length > 0 && (
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap gap-2">
                          {m.groups.map((g, gi) => (
                            <span key={gi}>
                              ${gi + 1}=&ldquo;{g}&rdquo;
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        <div
          className={`${
            result.ok ? 'lg:col-span-4' : 'lg:col-span-12'
          } rounded-2xl surface-subtle border border-slate-900/10 dark:border-white/10 p-4 space-y-2.5`}
        >
          <p className="text-xs font-semibold text-[#0A1124] dark:text-white inline-flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[#2563EB] dark:text-cyan-300" aria-hidden="true" />
            <span>Pattern Explainer</span>
          </p>
          {explanation.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Type a pattern above to see a plain-English token breakdown.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-0.5">
              {explanation.map((item, idx) => (
                <div
                  key={`${idx}-${item.token}`}
                  className="p-2 rounded-lg bg-white/75 dark:bg-[#0A1020] text-xs flex items-start gap-2"
                >
                  <code className="font-mono font-semibold text-[#2563EB] dark:text-cyan-300 shrink-0">
                    {item.token}
                  </code>
                  <span className="text-slate-600 dark:text-slate-300 leading-snug">
                    {item.meaning}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
