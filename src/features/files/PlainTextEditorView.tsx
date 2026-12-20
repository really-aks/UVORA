import { useMemo, useRef, useState } from 'react';
import {
  Code2,
  Eye,
  FileText,
  Redo2,
  Replace,
  Search,
  Trash2,
  Undo2,
  ShieldAlert,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import {
  ExportActionBar,
  FileDropzoneIntake,
  FileErrorAlert,
} from '../../components/files/shared';
import {
  type StructuredFileError,
  createStructuredFileError,
  exportTextFile,
  getFileProductCapability,
  ingestBrowserFiles,
} from '../../lib/files/core';
import { sanitizeUntrustedHtml } from '../../lib/files/engines/htmlSanitizer';
import {
  type MarkdownInlineNode,
  parseMarkdownDocument,
} from '../../lib/tools/markdownParser';
import { analyzeText, findAndReplaceText } from '../../lib/tools/textTools';

type DocumentMode = 'txt' | 'md' | 'html';
type ViewMode = 'edit' | 'preview';

function detectModeFromName(name: string): DocumentMode {
  const lower = name.toLowerCase();
  if (lower.endsWith('.md') || lower.endsWith('.markdown')) return 'md';
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'html';
  return 'txt';
}

function renderInlineMarkdown(nodes: MarkdownInlineNode[]) {
  return nodes.map((node, idx) => {
    switch (node.type) {
      case 'strong':
        return <strong key={idx} className="font-semibold">{node.value}</strong>;
      case 'em':
        return <em key={idx} className="italic">{node.value}</em>;
      case 'del':
        return <del key={idx} className="line-through opacity-75">{node.value}</del>;
      case 'code':
        return (
          <code
            key={idx}
            className="rounded bg-slate-200/80 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[0.9em]"
          >
            {node.value}
          </code>
        );
      case 'link':
        return (
          <a
            key={idx}
            href={node.href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="text-[#1D4ED8] dark:text-cyan-300 underline underline-offset-2"
          >
            {node.label}
          </a>
        );
      default:
        return <span key={idx}>{node.value}</span>;
    }
  });
}

function buildSandboxedPreviewDoc(safeBodyHtml: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline';" />
<style>
  body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; color: #0f172a; padding: 1rem; margin: 0; word-break: break-word; }
  h1, h2, h3, h4 { margin: 1.1em 0 0.4em; line-height: 1.25; }
  table { border-collapse: collapse; width: 100%; margin: 1em 0; }
  th, td { border: 1px solid #cbd5e1; padding: 0.45rem 0.65rem; text-align: left; }
  pre, code { background: #f1f5f9; border-radius: 4px; font-family: ui-monospace, monospace; }
  pre { padding: 0.75rem; overflow-x: auto; }
  code { padding: 0.1rem 0.3rem; }
  blockquote { border-left: 3px solid #94a3b8; margin: 0.8em 0; padding-left: 0.9rem; color: #334155; }
  a { color: #1d4ed8; }
</style>
</head>
<body>${safeBodyHtml}</body>
</html>`;
}

export function PlainTextEditorView() {
  const capability = useMemo(() => getFileProductCapability('file-text-viewer'), []);
  const policy = useMemo(() => capability.buildIntakePolicy(), [capability]);

  const [text, setText] = useState('');
  const [history, setHistory] = useState<string[]>(['']);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [docMode, setDocMode] = useState<DocumentMode>('txt');
  const [viewMode, setViewMode] = useState<ViewMode>('edit');
  const [fileName, setFileName] = useState('document.txt');
  const [sourceBytes, setSourceBytes] = useState<number | null>(null);
  const [error, setError] = useState<StructuredFileError | null>(null);
  const [replacementNotice, setReplacementNotice] = useState<string | null>(null);
  const [encodingNotice, setEncodingNotice] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const commitText = (next: string, pushHistory = true) => {
    setText(next);
    setReplacementNotice(null);
    if (!pushHistory) return;
    setHistory((prev) => {
      const sliced = prev.slice(0, historyIndex + 1);
      if (sliced[sliced.length - 1] === next) return sliced;
      const updated = [...sliced, next].slice(-50);
      setHistoryIndex(updated.length - 1);
      return updated;
    });
  };

  const handleFilesSelected = async (files: File[]) => {
    setError(null);
    setEncodingNotice(null);
    const batch = await ingestBrowserFiles(files, policy);
    if (batch.rejected.length > 0 && batch.accepted.length === 0) {
      setError(batch.rejected[0].error);
      return;
    }
    const record = batch.accepted[0];
    if (!record) return;

    try {
      const buffer = await record.file.arrayBuffer();
      const decoder = new TextDecoder('utf-8', { fatal: false });
      const decoded = decoder.decode(buffer);
      const hasReplacementChars = decoded.includes('\uFFFD');
      const detectedMode = detectModeFromName(record.originalName);

      setFileName(record.sanitizedName);
      setSourceBytes(record.sizeBytes);
      setDocMode(detectedMode);
      // Untrusted HTML always defaults to source view for transparency and safety
      setViewMode('edit');
      setText(decoded);
      setHistory([decoded]);
      setHistoryIndex(0);
      setEncodingNotice(
        hasReplacementChars
          ? 'This file contained bytes outside valid UTF-8. Unsupported characters are shown as replacement markers (U+FFFD).'
          : null
      );
    } catch {
      setError(
        createStructuredFileError(
          'CORRUPT_INPUT',
          'Could not read text bytes from the selected file.'
        )
      );
    }
  };

  const handleUndo = () => {
    if (historyIndex <= 0) return;
    const nextIdx = historyIndex - 1;
    setHistoryIndex(nextIdx);
    setText(history[nextIdx] ?? '');
  };

  const handleRedo = () => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    setText(history[nextIdx] ?? '');
  };

  const handleReplaceAll = () => {
    if (!searchQuery) return;
    const res = findAndReplaceText(text, searchQuery, replaceQuery, caseSensitive);
    if (res.replacements > 0) {
      commitText(res.output, true);
      setReplacementNotice(
        `Replaced ${res.replacements} ${res.replacements === 1 ? 'match' : 'matches'}.`
      );
    } else {
      setReplacementNotice('No matching text found.');
    }
  };

  const handleClear = () => {
    setText('');
    setHistory(['']);
    setHistoryIndex(0);
    setFileName(`document.${docMode}`);
    setSourceBytes(null);
    setEncodingNotice(null);
    setReplacementNotice(null);
    setError(null);
  };

  const handleModeChange = (nextMode: DocumentMode) => {
    setDocMode(nextMode);
    if (nextMode === 'txt') setViewMode('edit');
    setFileName((prev) => {
      const base = prev.replace(/\.(txt|md|markdown|html|htm)$/i, '') || 'document';
      return `${base}.${nextMode}`;
    });
  };

  const metrics = useMemo(() => analyzeText(text), [text]);
  const outputBytes = useMemo(() => new TextEncoder().encode(text).byteLength, [text]);

  const searchMatchCount = useMemo(() => {
    if (!searchQuery || !text) return 0;
    const escaped = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, caseSensitive ? 'g' : 'gi');
    return (text.match(regex) ?? []).length;
  }, [text, searchQuery, caseSensitive]);

  const mdBlocks = useMemo(() => {
    if (docMode !== 'md' || viewMode !== 'preview') return [];
    return parseMarkdownDocument(text);
  }, [docMode, viewMode, text]);

  const htmlSanitized = useMemo(() => {
    if (docMode !== 'html' || viewMode !== 'preview') return null;
    return sanitizeUntrustedHtml(text);
  }, [docMode, viewMode, text]);

  const handleDownload = (sanitizedName: string) => {
    const mime =
      docMode === 'md'
        ? 'text/markdown;charset=utf-8'
        : docMode === 'html'
          ? 'text/html;charset=utf-8'
          : 'text/plain;charset=utf-8';
    exportTextFile(text, sanitizedName, mime, { sourceBytes });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <div className="space-y-5">
      <FileDropzoneIntake
        policy={policy}
        compact={text.length > 0 || sourceBytes !== null}
        title="Open a TXT, Markdown, or HTML file — or start typing below"
        description="Files decode locally as UTF-8. HTML defaults to source view so nothing runs automatically."
        acceptedFormatsLabel="TXT, MD, HTML"
        buttonLabel="Open text file"
        onFilesSelected={handleFilesSelected}
      />

      <FileErrorAlert error={error} onDismiss={() => setError(null)} />

      {encodingNotice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[14px] border border-amber-400/45 bg-amber-50/90 dark:bg-amber-950/35 px-4 py-3 text-xs text-amber-950 dark:text-amber-100"
        >
          <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <p>{encodingNotice}</p>
        </div>
      )}

      <SurfaceCard variant="solid" className="overflow-hidden">
        {/* Attached Segmented Editor Toolbar */}
        <div className="px-4 py-3 border-b border-[#0B1120]/8 dark:border-white/8 bg-white/30 dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex items-center p-1 rounded-full bg-white/45 dark:bg-white/[0.05] border border-[#0B1120]/10 dark:border-white/10"
            role="group"
            aria-label="Document format"
          >
            {(['txt', 'md', 'html'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => handleModeChange(mode)}
                aria-pressed={docMode === mode}
                className={`min-h-[32px] px-3.5 rounded-full inline-flex items-center gap-1.5 font-mono text-xs font-medium cursor-pointer transition-colors ${
                  docMode === mode
                    ? 'bg-[#0F766E] dark:bg-[#2DD4BF] text-white dark:text-[#05070C] font-semibold'
                    : 'text-[#394150] dark:text-[#CBD5E1] hover:text-[#0B1120] dark:hover:text-white'
                }`}
              >
                {mode === 'txt' ? (
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {mode.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {docMode !== 'txt' && (
              <div
                className="inline-flex items-center p-0.5 rounded-full bg-white/40 dark:bg-white/[0.05] border border-[#0B1120]/8 dark:border-white/10 mr-1"
                role="group"
                aria-label="Editor view mode"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('edit')}
                  aria-pressed={viewMode === 'edit'}
                  className={`min-h-[30px] px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    viewMode === 'edit'
                      ? 'bg-[#0B1120] dark:bg-white text-white dark:text-[#05070C]'
                      : 'text-[#46536B] dark:text-[#94A3B8] hover:text-[#0B1120] dark:hover:text-white'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Source
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('preview')}
                  aria-pressed={viewMode === 'preview'}
                  className={`min-h-[30px] px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    viewMode === 'preview'
                      ? 'bg-[#0B1120] dark:bg-white text-white dark:text-[#05070C]'
                      : 'text-[#46536B] dark:text-[#94A3B8] hover:text-[#0B1120] dark:hover:text-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  {docMode === 'html' ? 'Sanitized preview' : 'Preview'}
                </button>
              </div>
            )}

            <Button
              variant="ghost"
              size="sm"
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              aria-label="Undo"
            >
              <Undo2 className="w-4 h-4" aria-hidden="true" />
              Undo
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              aria-label="Redo"
            >
              <Redo2 className="w-4 h-4" aria-hidden="true" />
              Redo
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClear}
              disabled={!text && sourceBytes === null}
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Clear
            </Button>
          </div>
        </div>

        {/* Attached Find & Replace Strip */}
        <div className="px-4 py-3 border-b border-[#0B1120]/8 dark:border-white/8 grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-2.5 items-end">
          <div className="space-y-1">
            <label
              htmlFor="pte-search"
              className="block text-[11px] font-medium text-[#525D70] dark:text-[#94A3B8]"
            >
              Find text{searchQuery ? ` (${searchMatchCount} found)` : ''}
            </label>
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="pte-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search inside document…"
                className="w-full min-h-[38px] rounded-[10px] border border-[#0B1120]/12 dark:border-white/10 bg-white/60 dark:bg-[#080C15]/70 pl-9 pr-3 text-sm text-[#0B1120] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#5EEAD4]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="pte-replace"
              className="block text-[11px] font-medium text-[#525D70] dark:text-[#94A3B8]"
            >
              Replace with
            </label>
            <input
              id="pte-replace"
              type="text"
              value={replaceQuery}
              onChange={(e) => setReplaceQuery(e.target.value)}
              placeholder="Replacement text…"
              className="w-full min-h-[38px] rounded-[10px] border border-[#0B1120]/12 dark:border-white/10 bg-white/60 dark:bg-[#080C15]/70 px-3 text-sm text-[#0B1120] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#5EEAD4]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-[38px] items-center gap-2 px-2 text-xs text-[#46536B] dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={caseSensitive}
                onChange={(e) => setCaseSensitive(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0F766E]"
              />
              Match case
            </label>
            <Button
              variant="secondary"
              size="sm"
              disabled={!searchQuery || !text}
              onClick={handleReplaceAll}
            >
              <Replace className="w-3.5 h-3.5" aria-hidden="true" />
              Replace all
            </Button>
          </div>
        </div>

        <div className="p-4 space-y-3">
          {replacementNotice && (
            <p role="status" className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {replacementNotice}
            </p>
          )}

          {viewMode === 'edit' ? (
            <div className="space-y-1.5">
              <label htmlFor="pte-editor" className="sr-only">
                Document content editor
              </label>
              <textarea
                ref={textareaRef}
                id="pte-editor"
                value={text}
                onChange={(e) => commitText(e.target.value, true)}
                placeholder="Type or paste UTF-8 text, Markdown, or HTML source here — or open a file above."
                spellCheck={docMode === 'txt'}
                className="w-full min-h-[340px] sm:min-h-[420px] rounded-[12px] border border-[#0B1120]/10 dark:border-white/8 bg-white/75 dark:bg-[#060911]/85 p-4 sm:p-5 text-sm leading-relaxed font-mono text-[#0B1120] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#5EEAD4] resize-y"
              />
            </div>
          ) : docMode === 'md' ? (
            <div
              className="min-h-[340px] rounded-[12px] border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#060911]/85 p-5 sm:p-6 space-y-4 text-sm text-[#081022] dark:text-slate-100 overflow-x-auto"
              aria-label="Safe Markdown preview"
            >
              {mdBlocks.length === 0 ? (
                <p className="text-slate-500 dark:text-slate-400">Nothing to preview yet.</p>
              ) : (
                mdBlocks.map((block, idx) => {
                  switch (block.type) {
                    case 'heading':
                      if (block.level === 1) {
                        return (
                          <h2 key={idx} className="text-2xl font-bold tracking-tight">
                            {renderInlineMarkdown(block.children)}
                          </h2>
                        );
                      }
                      if (block.level === 2) {
                        return (
                          <h3 key={idx} className="text-xl font-semibold tracking-tight">
                            {renderInlineMarkdown(block.children)}
                          </h3>
                        );
                      }
                      return (
                        <h4 key={idx} className="text-base font-semibold">
                          {renderInlineMarkdown(block.children)}
                        </h4>
                      );
                    case 'paragraph':
                      return (
                        <p key={idx} className="leading-relaxed">
                          {renderInlineMarkdown(block.children)}
                        </p>
                      );
                    case 'blockquote':
                      return (
                        <blockquote
                          key={idx}
                          className="border-l-2 border-slate-300 dark:border-slate-700 pl-4 italic text-slate-700 dark:text-slate-300"
                        >
                          {renderInlineMarkdown(block.children)}
                        </blockquote>
                      );
                    case 'list': {
                      const ListTag = block.ordered ? 'ol' : 'ul';
                      return (
                        <ListTag
                          key={idx}
                          className={`${block.ordered ? 'list-decimal' : 'list-disc'} pl-6 space-y-1`}
                        >
                          {block.items.map((item, i) => (
                            <li key={i}>{renderInlineMarkdown(item)}</li>
                          ))}
                        </ListTag>
                      );
                    }
                    case 'table':
                      return (
                        <div key={idx} className="overflow-x-auto">
                          <table className="w-full border-collapse text-sm">
                            <thead>
                              <tr className="bg-slate-100 dark:bg-slate-900">
                                {block.headers.map((h, i) => (
                                  <th
                                    key={i}
                                    className="border border-slate-300 dark:border-slate-700 px-3 py-2 text-left font-semibold"
                                  >
                                    {renderInlineMarkdown(h)}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {block.rows.map((r, ri) => (
                                <tr key={ri}>
                                  {r.map((cell, ci) => (
                                    <td
                                      key={ci}
                                      className="border border-slate-300 dark:border-slate-700 px-3 py-2"
                                    >
                                      {renderInlineMarkdown(cell)}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      );
                    case 'codeblock':
                      return (
                        <pre
                          key={idx}
                          className="rounded-[12px] bg-slate-900 text-slate-100 p-4 text-xs font-mono overflow-x-auto"
                        >
                          <code>{block.code}</code>
                        </pre>
                      );
                    case 'hr':
                      return <hr key={idx} className="border-slate-200 dark:border-slate-800" />;
                  }
                })
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {htmlSanitized && (
                <div className="rounded-[12px] border border-amber-400/45 bg-amber-50/85 dark:bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100">
                  Sandboxed preview active — scripts, styles, forms, iframes, event handlers, and
                  remote images are blocked.
                  {(htmlSanitized.removedElements > 0 ||
                    htmlSanitized.removedAttributes > 0 ||
                    htmlSanitized.blockedExternalUrls > 0) && (
                    <span className="block mt-1 font-medium">
                      Removed {htmlSanitized.removedElements} unsafe element(s),{' '}
                      {htmlSanitized.removedAttributes} attribute(s), and{' '}
                      {htmlSanitized.blockedExternalUrls} external/unsafe URL(s).
                    </span>
                  )}
                </div>
              )}
              <iframe
                title="Sanitized HTML preview"
                sandbox=""
                srcDoc={buildSandboxedPreviewDoc(htmlSanitized?.safeHtml ?? '')}
                className="w-full min-h-[340px] rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white"
              />
            </div>
          )}
        </div>

        {/* Monospace Bottom Status Bar */}
        <div className="px-4 py-2.5 border-t border-[#0B1120]/8 dark:border-white/8 bg-white/30 dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums text-[#525D70] dark:text-[#94A3B8]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
            <span>{metrics.words.toLocaleString()} words</span>
            <span aria-hidden="true">·</span>
            <span>{metrics.characters.toLocaleString()} characters</span>
            <span aria-hidden="true">·</span>
            <span>{metrics.lines.toLocaleString()} lines</span>
          </div>
          <span className="uppercase tracking-[0.08em] text-[#0F766E] dark:text-[#5EEAD4]">
            {docMode.toUpperCase()} · UTF-8
          </span>
        </div>
      </SurfaceCard>

      <ExportActionBar
        fileName={fileName}
        onFileNameChange={setFileName}
        outputBytes={outputBytes}
        sourceBytes={sourceBytes}
        primaryLabel={`Download .${docMode}`}
        disabled={!text}
        onExport={handleDownload}
        onCopy={text ? handleCopy : undefined}
      />
    </div>
  );
}
