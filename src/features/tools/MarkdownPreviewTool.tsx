import {
  Check,
  Copy,
  Download,
  FileText,
  ListTree,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Fragment, useMemo, useRef, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { copyTextSafely } from '../../lib/clipboard';
import {
  buildExportFilename,
  formatFileBytes,
  triggerTextDownload,
} from '../../lib/files/downloadHelper';
import {
  type MarkdownInlineNode,
  extractMarkdownHeadings,
  markdownToPlainText,
  parseMarkdownDocument,
} from '../../lib/tools/markdownParser';
import { analyzeText } from '../../lib/tools/textTools';

const SAMPLE_MARKDOWN = `# UVORA Release Notes

Draft structured notes with **bold emphasis**, *italics*, ~~strikethrough~~, and \`inline code\`.

## Core Checklist
- [x] Runs 100% locally in your browser
- [x] Renders via safe React nodes (zero raw HTML injection)
- [ ] Export finished draft as Markdown or plain text

## Tool Capabilities

| Studio | Engine | Offline |
| --- | --- | --- |
| JSON Formatter | Path + TypeScript + CSV | Yes |
| Markdown Editor | GFM Tables + Tasks | Yes |

> Keep documentation concise, scannable, and honest.

\`\`\`ts
const status = "ready";
\`\`\`
`;

const TOOLBAR_SNIPPETS: Array<{ label: string; snippet: string }> = [
  { label: 'H2', snippet: '\n## Section Heading\n' },
  { label: 'Bold', snippet: '**bold text**' },
  { label: 'Italic', snippet: '*italic text*' },
  { label: 'Strike', snippet: '~~strikethrough~~' },
  { label: 'Code', snippet: '`inlineCode`' },
  { label: 'Link', snippet: '[Link Label](https://example.com)' },
  { label: 'Quote', snippet: '\n> Key takeaway note.\n' },
  { label: 'Checklist', snippet: '\n- [ ] First task\n- [x] Completed item\n' },
  {
    label: 'Table',
    snippet: '\n| Column A | Column B |\n| --- | --- |\n| Value 1 | Value 2 |\n',
  },
];

function renderInlineNodes(nodes: MarkdownInlineNode[]) {
  return nodes.map((node, idx) => {
    switch (node.type) {
      case 'strong':
        return (
          <strong key={idx} className="font-semibold text-[#0A1124] dark:text-white">
            {node.value}
          </strong>
        );
      case 'em':
        return (
          <em key={idx} className="italic">
            {node.value}
          </em>
        );
      case 'del':
        return (
          <del key={idx} className="line-through opacity-75">
            {node.value}
          </del>
        );
      case 'code':
        return (
          <code
            key={idx}
            className="px-1.5 py-0.5 rounded-md bg-slate-900/8 dark:bg-white/10 font-mono text-[12px]"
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
            rel="noopener noreferrer"
            className="text-[#2563EB] dark:text-cyan-300 underline underline-offset-2"
          >
            {node.label}
          </a>
        );
      case 'text':
      default:
        return <Fragment key={idx}>{node.value}</Fragment>;
    }
  });
}

export default function MarkdownPreviewTool() {
  const [source, setSource] = useState(SAMPLE_MARKDOWN);
  const [mobilePane, setMobilePane] = useState<'write' | 'preview'>('write');
  const [copyState, setCopyState] = useState<'idle' | 'md' | 'plain' | 'failed'>('idle');
  const [fileNote, setFileNote] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const blocks = useMemo(() => parseMarkdownDocument(source), [source]);
  const headings = useMemo(() => extractMarkdownHeadings(blocks), [blocks]);
  const metrics = useMemo(() => analyzeText(source), [source]);

  const insertSnippet = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      setSource((prev) => `${prev}${snippet}`);
      return;
    }
    const start = el.selectionStart ?? source.length;
    const end = el.selectionEnd ?? source.length;
    const next = `${source.slice(0, start)}${snippet}${source.slice(end)}`;
    setSource(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleCopy = async (kind: 'md' | 'plain') => {
    if (!source) return;
    const payload = kind === 'md' ? source : markdownToPlainText(source);
    const res = await copyTextSafely(payload);
    setCopyState(res.ok ? kind : 'failed');
    if (res.ok) window.setTimeout(() => setCopyState('idle'), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".md,.markdown,.txt"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) {
                setSource(await f.text());
                setFileName(f.name);
                setFileNote(`Imported “${f.name}” (${formatFileBytes(f.size)}).`);
                setCopyState('idle');
              }
              e.target.value = '';
            }}
          />
          <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Import .md</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSource(SAMPLE_MARKDOWN);
              setFileName('uvora-notes.md');
              setFileNote(null);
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
              setSource('');
              setFileName(null);
              setFileNote(null);
              setCopyState('idle');
            }}
            disabled={!source}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {metrics.words} words · ~{metrics.estimatedReadingMinutes} min read
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={!source}
            onClick={() => handleCopy('plain')}
          >
            {copyState === 'plain' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                <span>Copied Text</span>
              </>
            ) : (
              <>
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Plain Text</span>
              </>
            )}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!source}
            onClick={() => {
              const name = buildExportFilename(fileName ?? 'uvora-draft.md', 'edited', 'md');
              const bytes = triggerTextDownload(source, name, 'text/markdown;charset=utf-8');
              setFileNote(`Downloaded “${name}” (${formatFileBytes(bytes)}).`);
            }}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export .md</span>
          </Button>
          <Button variant="primary" size="sm" onClick={() => handleCopy('md')} disabled={!source}>
            {copyState === 'md' ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy .md</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Quick Formatting Bar */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl surface-subtle px-3 py-2">
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
          Insert:
        </span>
        {TOOLBAR_SNIPPETS.map((btn) => (
          <button
            key={btn.label}
            type="button"
            onClick={() => insertSnippet(btn.snippet)}
            className="min-h-[30px] px-2.5 rounded-lg bg-white/80 dark:bg-[#0A1020] border border-slate-900/10 dark:border-white/10 text-xs font-medium text-[#0A1124] dark:text-slate-200 hover:border-[#2563EB] dark:hover:border-cyan-400 transition-colors cursor-pointer"
          >
            {btn.label}
          </button>
        ))}
      </div>

      {fileNote && (
        <p role="status" className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
          {fileNote}
        </p>
      )}

      {/* Mobile Pane Toggle */}
      <div className="sm:hidden inline-flex rounded-xl surface-subtle p-1">
        {(['write', 'preview'] as const).map((pane) => (
          <button
            key={pane}
            type="button"
            onClick={() => setMobilePane(pane)}
            className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
              mobilePane === pane
                ? 'uv-accent-bg'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {pane}
          </button>
        ))}
      </div>

      {/* Split Editor + Safe React Preview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className={mobilePane === 'preview' ? 'hidden sm:block' : 'block'}>
          <label
            htmlFor="uvora-md-editor"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
          >
            Markdown Source
          </label>
          <textarea
            ref={textareaRef}
            id="uvora-md-editor"
            rows={14}
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setCopyState('idle');
            }}
            placeholder="Write Markdown headings, checklists, tables, blockquotes, links, or code blocks…"
            className="w-full rounded-[16px] p-4 font-mono text-xs sm:text-sm leading-relaxed surface-subtle text-[#0A1124] dark:text-white border border-slate-900/12 dark:border-white/12 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
        </div>

        <div className={mobilePane === 'write' ? 'hidden sm:block' : 'block'}>
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
            Live Safe Preview
          </p>
          <div className="min-h-[300px] rounded-[16px] p-4 sm:p-5 surface-subtle border border-slate-900/10 dark:border-white/10 space-y-3 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            {blocks.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Preview appears here as you type Markdown.
              </p>
            ) : (
              blocks.map((block, idx) => {
                if (block.type === 'heading') {
                  if (block.level === 1) {
                    return (
                      <h2 key={idx} className="font-display text-xl font-bold text-[#0A1124] dark:text-white">
                        {renderInlineNodes(block.children)}
                      </h2>
                    );
                  }
                  if (block.level === 2) {
                    return (
                      <h3 key={idx} className="font-display text-lg font-bold text-[#0A1124] dark:text-white">
                        {renderInlineNodes(block.children)}
                      </h3>
                    );
                  }
                  return (
                    <h4 key={idx} className="font-display text-base font-bold text-[#0A1124] dark:text-white">
                      {renderInlineNodes(block.children)}
                    </h4>
                  );
                }
                if (block.type === 'paragraph') {
                  return <p key={idx}>{renderInlineNodes(block.children)}</p>;
                }
                if (block.type === 'blockquote') {
                  return (
                    <blockquote
                      key={idx}
                      className="rounded-xl px-4 py-2.5 bg-slate-900/[0.04] dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 italic"
                    >
                      {renderInlineNodes(block.children)}
                    </blockquote>
                  );
                }
                if (block.type === 'list') {
                  if (block.taskStates) {
                    return (
                      <ul key={idx} className="space-y-1.5">
                        {block.items.map((itemNodes, itemIdx) => {
                          const checked = block.taskStates?.[itemIdx];
                          return (
                            <li key={itemIdx} className="flex items-start gap-2">
                              {checked !== null && checked !== undefined ? (
                                <input
                                  type="checkbox"
                                  readOnly
                                  checked={checked}
                                  aria-label={checked ? 'Completed task' : 'Open task'}
                                  className="mt-1 w-4 h-4 rounded accent-[#2563EB] shrink-0"
                                />
                              ) : (
                                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                              )}
                              <span className={checked ? 'line-through opacity-75' : undefined}>
                                {renderInlineNodes(itemNodes)}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    );
                  }
                  const ListTag = block.ordered ? 'ol' : 'ul';
                  return (
                    <ListTag
                      key={idx}
                      className={`pl-5 space-y-1 ${block.ordered ? 'list-decimal' : 'list-disc'}`}
                    >
                      {block.items.map((itemNodes, itemIdx) => (
                        <li key={itemIdx}>{renderInlineNodes(itemNodes)}</li>
                      ))}
                    </ListTag>
                  );
                }
                if (block.type === 'table') {
                  return (
                    <div key={idx} className="overflow-x-auto rounded-xl border border-slate-900/10 dark:border-white/10">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-slate-900/[0.04] dark:bg-white/[0.05]">
                          <tr>
                            {block.headers.map((h, hi) => (
                              <th
                                key={hi}
                                className="px-3 py-2 font-semibold text-[#0A1124] dark:text-white border-b border-slate-900/10 dark:border-white/10"
                              >
                                {renderInlineNodes(h)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900/8 dark:divide-white/8">
                          {block.rows.map((row, ri) => (
                            <tr key={ri}>
                              {row.map((cell, ci) => (
                                <td key={ci} className="px-3 py-2 text-slate-700 dark:text-slate-200">
                                  {renderInlineNodes(cell)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                }
                if (block.type === 'codeblock') {
                  return (
                    <pre
                      key={idx}
                      className="p-3.5 rounded-xl bg-slate-900/90 text-slate-100 font-mono text-xs overflow-x-auto"
                    >
                      <code>{block.code}</code>
                    </pre>
                  );
                }
                return <hr key={idx} className="border-slate-900/12 dark:border-white/12" />;
              })
            )}
          </div>
        </div>
      </div>

      {/* Live Outline (Table of Contents) */}
      {headings.length > 0 && (
        <div className="rounded-[14px] surface-subtle px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
          <span className="font-semibold text-[#0A1124] dark:text-white inline-flex items-center gap-1.5">
            <ListTree className="w-3.5 h-3.5 text-[#2563EB] dark:text-cyan-300" aria-hidden="true" />
            <span>Outline:</span>
          </span>
          {headings.map((h, i) => (
            <span
              key={`${h.text}-${i}`}
              className={`text-slate-600 dark:text-slate-300 ${
                h.level === 1 ? 'font-semibold text-[#0A1124] dark:text-white' : ''
              }`}
            >
              {h.level > 1 ? `${'·'.repeat(h.level - 1)} ` : ''}
              {h.text}
            </span>
          ))}
        </div>
      )}

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        Supports headings (H1–H3), bold, italics, strikethrough, inline code, fenced code blocks, task checklists, GFM tables, blockquotes, and safe links. Raw HTML is intentionally neutralized.
      </p>
    </div>
  );
}
