import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FilePlus2,
  History,
  Redo2,
  RotateCcw,
  Sparkles,
  Trash2,
  Undo2,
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
  applySessionTransform,
  createEmptyTextSession,
  editWorkingText,
  promoteWorkingToOriginal,
  redoTextSession,
  restoreOriginalText,
  startNewSourceSession,
  undoTextSession,
} from '../../lib/tools/textSession';
import {
  type TextTransformKind,
  analyzeText,
  applyTextTransform,
  findAndReplaceText,
} from '../../lib/tools/textTools';

const SAMPLE_TEXT = `HeLLo WoRLD. THIS is UVORA.

   real-time browser utilities don't send your text to any server.
   real-time browser utilities don't send your text to any server.
   building fast, mobile-first tools for Café & Résumé drafts!`;

const CASE_ACTIONS: { kind: TextTransformKind; label: string; hint: string }[] = [
  { kind: 'sentence', label: 'Sentence case', hint: 'Capitalize sentence starts' },
  { kind: 'title', label: 'Title Case', hint: 'Headline capitalization' },
  { kind: 'uppercase', label: 'UPPERCASE', hint: 'All capital letters' },
  { kind: 'lowercase', label: 'lowercase', hint: 'All small letters' },
  { kind: 'alternating', label: 'aLtErNaTiNg', hint: 'Alternating letter case' },
  { kind: 'inverse', label: 'iNVERSE cASE', hint: 'Flip upper & lower letters' },
];

const DEV_CASE_ACTIONS: { kind: TextTransformKind; label: string; hint: string }[] = [
  { kind: 'camel', label: 'camelCase', hint: 'JS/TS variable naming' },
  { kind: 'pascal', label: 'PascalCase', hint: 'Component & class names' },
  { kind: 'snake', label: 'snake_case', hint: 'Python & SQL identifiers' },
  { kind: 'constant', label: 'CONSTANT_CASE', hint: 'Env vars & constants' },
  { kind: 'kebab', label: 'kebab-case', hint: 'CSS classes & filenames' },
  { kind: 'slug', label: 'url-slug', hint: 'ASCII-normalized URL slug' },
];

const CLEAN_ACTIONS: { kind: TextTransformKind; label: string }[] = [
  { kind: 'trim-whitespace', label: 'Trim & Normalize Spaces' },
  { kind: 'remove-blank-lines', label: 'Remove Blank Lines' },
  { kind: 'dedupe-lines-ci', label: 'Deduplicate Lines' },
  { kind: 'sort-asc', label: 'Sort A → Z' },
  { kind: 'sort-desc', label: 'Sort Z → A' },
  { kind: 'reverse-lines', label: 'Reverse Line Order' },
  { kind: 'number-lines', label: 'Number Lines' },
  { kind: 'strip-html', label: 'Strip HTML Tags' },
  { kind: 'extract-emails', label: 'Extract Emails' },
  { kind: 'extract-urls', label: 'Extract URLs' },
];

export default function TextFormatterTool() {
  const [session, setSession] = useState(createEmptyTextSession);
  const [preserveAcronyms, setPreserveAcronyms] = useState(false);

  const [showOriginalPanel, setShowOriginalPanel] = useState(false);
  const [showNewSourceModal, setShowNewSourceModal] = useState(false);
  const [newSourceDraft, setNewSourceDraft] = useState('');

  const [findTerm, setFindTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [showFindReplace, setShowFindReplace] = useState(false);

  const [confirmClear, setConfirmClear] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [importedFileName, setImportedFileName] = useState<string | null>(null);

  const editorRef = useRef<HTMLTextAreaElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const metrics = useMemo(() => analyzeText(session.workingText), [session.workingText]);

  const hasText = session.workingText.length > 0 || session.originalText.length > 0;
  const isModifiedFromOriginal = session.workingText !== session.originalText;
  const canUndo = session.past.length > 0;
  const canRedo = session.future.length > 0;
  const canRestoreOriginal = session.originalText.length > 0 && isModifiedFromOriginal;

  const feedbackText = statusNote ?? session.lastActionLabel;

  const handleWorkingChange = (nextValue: string) => {
    setSession((prev) => editWorkingText(prev, nextValue));
    setCopyState('idle');
    setStatusNote(null);
    setConfirmClear(false);
  };

  const handleTransform = (kind: TextTransformKind, label: string) => {
    if (!session.workingText) {
      setStatusNote('Enter or paste text before applying a transformation.');
      return;
    }
    setSession((prev) =>
      applySessionTransform(
        prev,
        (current) => applyTextTransform(current, kind, { preserveAcronyms }),
        `Applied ${label}.`
      )
    );
    setCopyState('idle');
    setStatusNote(null);
    setConfirmClear(false);
  };

  const handleUndo = () => {
    setSession((prev) => undoTextSession(prev));
    setCopyState('idle');
    setStatusNote(null);
  };

  const handleRedo = () => {
    setSession((prev) => redoTextSession(prev));
    setCopyState('idle');
    setStatusNote(null);
  };

  const handleRestoreOriginal = () => {
    setSession((prev) => restoreOriginalText(prev));
    setCopyState('idle');
    setStatusNote(null);
  };

  const handlePromoteToOriginal = () => {
    if (!session.workingText) return;
    setSession((prev) => promoteWorkingToOriginal(prev));
    setCopyState('idle');
    setStatusNote(null);
  };

  const handleStartNewSourceSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setSession(startNewSourceSession(newSourceDraft, 'Started new source text session.'));
    setNewSourceDraft('');
    setShowNewSourceModal(false);
    setCopyState('idle');
    setStatusNote(null);
    setConfirmClear(false);
  };

  const handleLoadSample = () => {
    setSession(startNewSourceSession(SAMPLE_TEXT, 'Loaded sample source text.'));
    setCopyState('idle');
    setStatusNote(null);
    setConfirmClear(false);
  };

  const handleClearClick = () => {
    const isSubstantial =
      session.workingText.length > 40 || session.originalText.length > 40;
    if (isSubstantial && !confirmClear) {
      setConfirmClear(true);
      return;
    }
    setSession(createEmptyTextSession());
    setFindTerm('');
    setReplaceTerm('');
    setConfirmClear(false);
    setCopyState('idle');
    setStatusNote('Cleared editor and original snapshot.');
  };

  const handleFindReplace = () => {
    if (!session.workingText) {
      setStatusNote('Enter text first to run find and replace.');
      return;
    }
    if (!findTerm) {
      setStatusNote('Enter a search phrase in the Find field.');
      return;
    }
    let count = 0;
    setSession((prev) =>
      applySessionTransform(
        prev,
        (current) => {
          const res = findAndReplaceText(current, findTerm, replaceTerm, caseSensitive);
          count = res.replacements;
          return res.output;
        },
        `Find & Replace`
      )
    );
    setCopyState('idle');
    setStatusNote(
      count === 0
        ? `No matches found for “${findTerm}”.`
        : `Replaced ${count} ${count === 1 ? 'occurrence' : 'occurrences'} of “${findTerm}”.`
    );
  };

  const handleCopy = async () => {
    if (!session.workingText) return;
    const result = await copyTextSafely(session.workingText);
    if (result.ok) {
      setCopyState('copied');
      setStatusNote('Copied current working result to clipboard.');
      window.setTimeout(() => setCopyState('idle'), 2200);
    } else {
      setCopyState('failed');
      setStatusNote('Clipboard access was blocked — your working result is selected below to copy manually.');
      editorRef.current?.focus();
      editorRef.current?.select();
    }
  };

  const handleImportTextFile = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      setStatusNote('Files larger than 5 MB should be opened in the Universal File Workspace.');
      return;
    }
    const content = await file.text();
    setImportedFileName(file.name);
    setSession(
      startNewSourceSession(
        content,
        `Imported “${file.name}” (${formatFileBytes(file.size)}) as preserved original.`
      )
    );
    setCopyState('idle');
    setStatusNote(null);
    setConfirmClear(false);
  };

  const handleDownloadResult = () => {
    if (!session.workingText) return;
    const filename = buildExportFilename(importedFileName ?? 'uvora-formatted.txt', 'formatted', 'txt');
    const bytes = triggerTextDownload(session.workingText, filename);
    setStatusNote(`Exported separate copy “${filename}” (${formatFileBytes(bytes)}).`);
  };

  return (
    <div className="space-y-5">
      {/* 1. Primary Action Bar: History, Restore Original, Copy Result */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo}
            aria-label="Undo last change"
            className="min-h-[44px] px-3 rounded-xl surface-subtle surface-interactive inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1124] dark:text-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <Undo2 className="w-4 h-4" aria-hidden="true" />
            <span>Undo</span>
          </button>

          <button
            type="button"
            onClick={handleRedo}
            disabled={!canRedo}
            aria-label="Redo undone change"
            className="min-h-[44px] px-3 rounded-xl surface-subtle surface-interactive inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1124] dark:text-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <Redo2 className="w-4 h-4" aria-hidden="true" />
            <span>Redo</span>
          </button>

          <button
            type="button"
            onClick={handleRestoreOriginal}
            disabled={!canRestoreOriginal}
            className={`min-h-[44px] px-3.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
              canRestoreOriginal
                ? 'glass-tinted text-[#1D4ED8] dark:text-cyan-200'
                : 'surface-subtle text-slate-600 dark:text-slate-300'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restore Original</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="md"
            onClick={handleDownloadResult}
            disabled={!session.workingText}
            className="min-h-[44px]"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download .txt</span>
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={handleCopy}
            disabled={!session.workingText}
            className="min-h-[44px]"
          >
            {copyState === 'copied' ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Copied Result</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Copy Result</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* 2. Working Text Editor with Clear Session Status & Compact Live Counts */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <label
            htmlFor="uvora-text-tool-input"
            className="text-xs font-semibold text-[#0A1124] dark:text-white"
          >
            Working Result{' '}
            <span className="font-normal text-slate-500 dark:text-slate-400">
              {!hasText
                ? '· Empty'
                : isModifiedFromOriginal
                  ? '· Modified (original snapshot preserved)'
                  : session.isOriginalLocked
                    ? '· Matches original snapshot'
                    : '· Capturing original snapshot'}
            </span>
          </label>

          <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
            {metrics.words} {metrics.words === 1 ? 'word' : 'words'} · {metrics.characters} chars · {metrics.lines} {metrics.lines === 1 ? 'line' : 'lines'}
          </p>
        </div>

        <textarea
          ref={editorRef}
          id="uvora-text-tool-input"
          rows={7}
          value={session.workingText}
          onChange={(e) => handleWorkingChange(e.target.value)}
          placeholder="Type or paste your text here. Your exact original capitalization is automatically preserved when you transform it…"
          className="w-full min-h-[190px] rounded-[18px] p-4 text-base font-sans leading-relaxed bg-white dark:bg-[#090E1C] text-[#0A1124] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-900/12 dark:border-white/14 focus:outline-none focus:ring-2 focus:ring-[#3B82F6] resize-y"
        />

        {/* Secondary Session Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <input
              ref={importInputRef}
              type="file"
              accept=".txt,.md,.csv,.log,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImportTextFile(file);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="min-h-[38px] inline-flex items-center gap-1.5 font-semibold uv-accent-text hover:underline cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Import File</span>
            </button>

            <button
              type="button"
              onClick={handleLoadSample}
              className="min-h-[38px] inline-flex items-center gap-1.5 font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Load Sample</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNewSourceDraft('');
                setShowNewSourceModal((prev) => !prev);
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 hover:text-[#2563EB] dark:hover:text-cyan-300 cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New Source Session</span>
            </button>

            {isModifiedFromOriginal && session.workingText.length > 0 && (
              <button
                type="button"
                onClick={handlePromoteToOriginal}
                className="min-h-[38px] inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 hover:text-[#2563EB] dark:hover:text-cyan-300 cursor-pointer"
              >
                <span>Set Current as New Original</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {confirmClear ? (
              <>
                <button
                  type="button"
                  onClick={handleClearClick}
                  className="min-h-[38px] px-3 rounded-xl bg-red-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[38px] px-2.5 rounded-xl surface-subtle text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleClearClick}
                disabled={!hasText}
                className="min-h-[38px] px-2.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Inline Start New Source Session Panel */}
      {showNewSourceModal && (
        <form
          onSubmit={handleStartNewSourceSubmit}
          className="rounded-[18px] surface-subtle p-4 space-y-3 border border-[#3B82F6]/30"
        >
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="uvora-new-source-input"
              className="text-xs font-semibold text-[#0A1124] dark:text-white"
            >
              Start a New Source Text Session
            </label>
            <button
              type="button"
              onClick={() => setShowNewSourceModal(false)}
              className="text-xs text-slate-500 hover:text-[#0A1124] dark:hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <textarea
            id="uvora-new-source-input"
            rows={4}
            value={newSourceDraft}
            onChange={(e) => setNewSourceDraft(e.target.value)}
            placeholder="Paste or type new source text. Restore Original will point to this text…"
            className="w-full rounded-xl p-3 text-base sm:text-sm bg-white dark:bg-[#090E1C] text-[#0A1124] dark:text-white border border-slate-900/12 dark:border-white/12 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
          <div className="flex justify-end gap-2">
            <Button type="submit" variant="primary" size="sm" disabled={!newSourceDraft}>
              Load as New Original
            </Button>
          </div>
        </form>
      )}

      {/* Preserved Original Snapshot Inspector */}
      {session.originalText.length > 0 && (
        <div className="rounded-[16px] surface-subtle overflow-hidden">
          <button
            type="button"
            aria-expanded={showOriginalPanel}
            onClick={() => setShowOriginalPanel((prev) => !prev)}
            className="w-full min-h-[46px] px-4 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6]"
          >
            <span className="flex items-center gap-2 min-w-0">
              <History className="w-4 h-4 text-[#2563EB] dark:text-cyan-300 shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold text-[#0A1124] dark:text-white truncate">
                Preserved Original Snapshot
              </span>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                ({Array.from(session.originalText).length} chars)
              </span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                showOriginalPanel ? 'rotate-180' : 'rotate-0'
              }`}
              aria-hidden="true"
            />
          </button>

          {showOriginalPanel && (
            <div className="px-4 pb-4 pt-1 border-t border-slate-900/8 dark:border-white/8 space-y-2.5">
              <pre className="whitespace-pre-wrap break-words font-sans text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed max-h-[160px] overflow-y-auto rounded-xl bg-white/70 dark:bg-[#090E1C]/70 p-3 border border-slate-900/8 dark:border-white/8">
                {session.originalText}
              </pre>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Protected while you chain transforms or manually edit the working result.
                </span>
                {canRestoreOriginal && (
                  <button
                    type="button"
                    onClick={handleRestoreOriginal}
                    className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline cursor-pointer"
                  >
                    Restore into editor →
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Live Action Status Feedback */}
      {feedbackText && (
        <p
          role="status"
          aria-live="polite"
          className={`text-xs font-medium ${
            copyState === 'failed'
              ? 'text-amber-700 dark:text-amber-300'
              : 'text-emerald-700 dark:text-emerald-400'
          }`}
        >
          {feedbackText}
        </p>
      )}

      {/* 3. Case Conversion Controls (Responsive Grid — No Cramped Horizontal Scroll) */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[#0A1124] dark:text-white">
            Case &amp; Format Transformations
          </h3>
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={preserveAcronyms}
              onChange={(e) => setPreserveAcronyms(e.target.checked)}
              className="w-4 h-4 rounded accent-[#2563EB]"
            />
            <span>Preserve ALL-CAPS acronyms in Sentence case</span>
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {CASE_ACTIONS.map((action) => (
            <button
              key={action.kind}
              type="button"
              onClick={() => handleTransform(action.kind, action.label)}
              disabled={!session.workingText}
              className="min-h-[52px] px-3.5 py-2 rounded-[14px] surface-subtle surface-interactive text-left disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              <span className="block text-xs sm:text-sm font-semibold text-[#0A1124] dark:text-white">
                {action.label}
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {action.hint}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 3b. Developer Identifier Cases */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-[#0A1124] dark:text-white">
          Developer &amp; Identifier Cases
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {DEV_CASE_ACTIONS.map((action) => (
            <button
              key={action.kind}
              type="button"
              onClick={() => handleTransform(action.kind, action.label)}
              disabled={!session.workingText}
              className="min-h-[50px] px-3 py-2 rounded-[14px] surface-subtle surface-interactive text-left disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              <span className="block font-mono text-xs font-semibold text-[#0A1124] dark:text-white truncate">
                {action.label}
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {action.hint}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 4. Whitespace, Line & Extraction Tools */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-[#0A1124] dark:text-white">
          Whitespace, Line &amp; Extraction Tools
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {CLEAN_ACTIONS.map((action) => (
            <button
              key={action.kind}
              type="button"
              onClick={() => handleTransform(action.kind, action.label)}
              disabled={!session.workingText}
              className="min-h-[42px] px-3 py-2 rounded-xl surface-subtle surface-interactive text-xs font-semibold text-[#0A1124] dark:text-slate-100 text-left disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5. Collapsible Find & Replace */}
      <div className="rounded-[16px] surface-subtle overflow-hidden">
        <button
          type="button"
          aria-expanded={showFindReplace}
          onClick={() => setShowFindReplace((prev) => !prev)}
          className="w-full min-h-[46px] px-4 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6]"
        >
          <span className="text-xs font-semibold text-[#0A1124] dark:text-white">
            Find &amp; Replace (literal match)
          </span>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform duration-150 ${
              showFindReplace ? 'rotate-180' : 'rotate-0'
            }`}
            aria-hidden="true"
          />
        </button>

        {showFindReplace && (
          <div className="px-4 pb-4 pt-2 border-t border-slate-900/8 dark:border-white/8 space-y-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={caseSensitive}
                onChange={(e) => setCaseSensitive(e.target.checked)}
                className="w-4 h-4 rounded accent-[#2563EB]"
              />
              <span>Match exact capitalization</span>
            </label>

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
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#090E1C] border border-slate-900/12 dark:border-white/12 text-base sm:text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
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
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#090E1C] border border-slate-900/12 dark:border-white/12 text-base sm:text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
                />
              </div>
              <div className="sm:col-span-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full min-h-[44px]"
                  onClick={handleFindReplace}
                  disabled={!session.workingText || !findTerm}
                >
                  Replace
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Honest Linguistic & Privacy Note */}
      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        Notes: Case conversions preserve your spacing and line breaks. Title Case follows standard English minor-word rules and Sentence case cannot automatically identify every proper noun — use <strong>Restore Original</strong> or <strong>Undo</strong> anytime. All text stays locally in browser memory.
      </p>
    </div>
  );
}
