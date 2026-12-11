import { Check, Copy, RotateCcw, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { copyTextSafely } from '../../lib/clipboard';
import {
  type TextTransformKind,
  analyzeText,
  applyTextTransform,
  findAndReplaceText,
} from '../../lib/tools/textTools';

const SAMPLE_TEXT = `   UVORA   brings  tools,  guides, and   answers together.

   this line has   extra   spacing.
   this line has   extra   spacing.
   building fast, mobile-first web utilities in 2026!   `;

const CASE_ACTIONS: { kind: TextTransformKind; label: string }[] = [
  { kind: 'sentence', label: 'Sentence case' },
  { kind: 'title', label: 'Title Case' },
  { kind: 'uppercase', label: 'UPPERCASE' },
  { kind: 'lowercase', label: 'lowercase' },
  { kind: 'slug', label: 'url-slug' },
];

const CLEAN_ACTIONS: { kind: TextTransformKind; label: string }[] = [
  { kind: 'trim-whitespace', label: 'Trim & Normalize Spaces' },
  { kind: 'remove-blank-lines', label: 'Remove Blank Lines' },
  { kind: 'dedupe-lines-ci', label: 'Deduplicate Lines' },
  { kind: 'sort-asc', label: 'Sort A → Z' },
  { kind: 'sort-desc', label: 'Sort Z → A' },
];

export default function TextFormatterTool() {
  const [text, setText] = useState('');
  const [findTerm, setFindTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  const metrics = useMemo(() => analyzeText(text), [text]);

  const handleTransform = (kind: TextTransformKind, label: string) => {
    if (!text.trim()) {
      setStatusMessage('Enter or paste text before applying a transformation.');
      return;
    }
    const next = applyTextTransform(text, kind);
    setText(next);
    setCopyState('idle');
    setStatusMessage(`Applied ${label}.`);
  };

  const handleFindReplace = () => {
    if (!text) {
      setStatusMessage('Enter text first to run find and replace.');
      return;
    }
    if (!findTerm) {
      setStatusMessage('Enter a search phrase in the Find field.');
      return;
    }
    const result = findAndReplaceText(text, findTerm, replaceTerm, caseSensitive);
    setText(result.output);
    setCopyState('idle');
    setStatusMessage(
      result.replacements === 0
        ? `No matches found for “${findTerm}”.`
        : `Replaced ${result.replacements} ${result.replacements === 1 ? 'occurrence' : 'occurrences'}.`
    );
  };

  const handleCopy = async () => {
    if (!text) return;
    const result = await copyTextSafely(text);
    if (result.ok) {
      setCopyState('copied');
      setStatusMessage('Copied transformed text to clipboard.');
      window.setTimeout(() => setCopyState('idle'), 2000);
    } else {
      setCopyState('failed');
      setStatusMessage('Clipboard blocked by browser — select the text box manually to copy.');
    }
  };

  const handleReset = () => {
    setText('');
    setFindTerm('');
    setReplaceTerm('');
    setStatusMessage('Cleared editor.');
    setCopyState('idle');
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setText(SAMPLE_TEXT);
              setStatusMessage('Loaded sample draft.');
              setCopyState('idle');
            }}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Load Sample</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            disabled={!text && !findTerm && !replaceTerm}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear</span>
          </Button>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={handleCopy}
          disabled={!text}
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

      {/* Live Metrics Strip */}
      <dl className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
        {[
          { label: 'Words', value: metrics.words },
          { label: 'Characters', value: metrics.characters },
          { label: 'No spaces', value: metrics.charactersNoSpaces },
          { label: 'Lines', value: metrics.lines },
          { label: 'Paragraphs', value: metrics.paragraphs },
          {
            label: 'Read time',
            value: metrics.estimatedReadingMinutes === 0 ? '0m' : `${metrics.estimatedReadingMinutes}m`,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-[14px] surface-subtle px-3 py-2.5"
          >
            <dt className="text-[11px] text-slate-500 dark:text-slate-400">
              {stat.label}
            </dt>
            <dd className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#0A1124] dark:text-white">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      {/* Text Editor */}
      <div>
        <label
          htmlFor="uvora-text-tool-input"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
        >
          Working text (processed locally in your browser)
        </label>
        <textarea
          id="uvora-text-tool-input"
          rows={7}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setCopyState('idle');
          }}
          placeholder="Paste or type text here to count words, convert casing, clean extra spaces, remove duplicate lines, or run find & replace…"
          className="w-full rounded-[16px] p-4 text-sm font-sans leading-relaxed surface-subtle text-[#0A1124] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 border border-slate-900/10 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
        />
      </div>

      {/* Case Conversion Controls */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Case & Slug Conversion
        </p>
        <div className="flex flex-wrap gap-2">
          {CASE_ACTIONS.map((action) => (
            <button
              key={action.kind}
              type="button"
              onClick={() => handleTransform(action.kind, action.label)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold surface-subtle surface-interactive text-[#0A1124] dark:text-slate-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>

      {/* Line & Whitespace Cleanup Controls */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Cleanup & Line Ordering
        </p>
        <div className="flex flex-wrap gap-2">
          {CLEAN_ACTIONS.map((action) => (
            <button
              key={action.kind}
              type="button"
              onClick={() => handleTransform(action.kind, action.label)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold surface-subtle surface-interactive text-[#0A1124] dark:text-slate-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>

      {/* Find & Replace */}
      <div className="rounded-[16px] surface-subtle p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="text-xs font-semibold text-[#0A1124] dark:text-white">
            Find & Replace (literal match)
          </p>
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={caseSensitive}
              onChange={(e) => setCaseSensitive(e.target.checked)}
              className="w-4 h-4 rounded accent-[#2563EB]"
            />
            <span>Match case</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-5">
            <label htmlFor="uvora-find-input" className="sr-only">
              Find text
            </label>
            <input
              id="uvora-find-input"
              type="text"
              value={findTerm}
              onChange={(e) => setFindTerm(e.target.value)}
              placeholder="Find…"
              className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
            />
          </div>
          <div className="sm:col-span-5">
            <label htmlFor="uvora-replace-input" className="sr-only">
              Replace with
            </label>
            <input
              id="uvora-replace-input"
              type="text"
              value={replaceTerm}
              onChange={(e) => setReplaceTerm(e.target.value)}
              placeholder="Replace with…"
              className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
            />
          </div>
          <div className="sm:col-span-2">
            <Button
              variant="secondary"
              size="sm"
              className="w-full min-h-[42px]"
              onClick={handleFindReplace}
            >
              Replace
            </Button>
          </div>
        </div>
      </div>

      {/* Accessible Live Feedback & Honest Limitations */}
      {statusMessage && (
        <p
          role="status"
          aria-live="polite"
          className={`text-xs font-medium ${
            copyState === 'failed'
              ? 'text-amber-700 dark:text-amber-300'
              : 'text-emerald-700 dark:text-emerald-400'
          }`}
        >
          {statusMessage}
        </p>
      )}

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        Limitations: Word counts split on whitespace (so hyphenated compounds count as one word, and languages without spaces between words are counted by whitespace blocks). Text stays in memory only and is never stored or uploaded.
      </p>
    </div>
  );
}
