import { Check, Copy, RotateCcw, Sparkles } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { copyTextSafely } from '../../lib/clipboard';
import {
  type MarkdownInlineNode,
  parseMarkdownDocument,
} from '../../lib/tools/markdownParser';
import { analyzeText } from '../../lib/tools/textTools';

const SAMPLE_MARKDOWN = `# UVORA Release Notes

Draft structured notes with **bold emphasis**, *italics*, and \`inline code\`.

## Core Checklist
- Runs 100% locally in your browser
- Renders via safe React nodes (zero raw HTML injection)
- Blocks unsafe link schemes automatically

> Keep documentation concise, scannable, and honest.

\`\`\`ts
const status = "ready";
\`\`\`
`;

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
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  const blocks = useMemo(() => parseMarkdownDocument(source), [source]);
  const metrics = useMemo(() => analyzeText(source), [source]);

  const handleCopy = async () => {
    if (!source) return;
    const res = await copyTextSafely(source);
    setCopyState(res.ok ? 'copied' : 'failed');
    if (res.ok) window.setTimeout(() => setCopyState('idle'), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSource(SAMPLE_MARKDOWN);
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
              setCopyState('idle');
            }}
            disabled={!source}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear</span>
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {metrics.words} words
          </span>
          <Button variant="primary" size="sm" onClick={handleCopy} disabled={!source}>
            {copyState === 'copied' ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Markdown</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Mobile Pane Toggle */}
      <div className="sm:hidden inline-flex rounded-xl surface-subtle p-1">
        {(['write', 'preview'] as const).map((pane) => (
          <button
            key={pane}
            type="button"
            onClick={() => setMobilePane(pane)}
            className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
              mobilePane === pane
                ? 'bg-[#2563EB] text-white'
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
            id="uvora-md-editor"
            rows={12}
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setCopyState('idle');
            }}
            placeholder="Write Markdown headings, lists, blockquotes, links, or code blocks…"
            className="w-full rounded-[16px] p-4 font-mono text-xs sm:text-sm leading-relaxed surface-subtle text-[#0A1124] dark:text-white border border-slate-900/12 dark:border-white/12 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
        </div>

        <div className={mobilePane === 'write' ? 'hidden sm:block' : 'block'}>
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
            Live Safe Preview
          </p>
          <div className="min-h-[260px] rounded-[16px] p-4 sm:p-5 surface-subtle border border-slate-900/10 dark:border-white/10 space-y-3 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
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

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        Supports headings (H1–H3), bold, italics, inline code, fenced code blocks, lists, blockquotes, horizontal rules, and safe HTTP/HTTPS/mailto links. Raw HTML tags are intentionally treated as plain text.
      </p>
    </div>
  );
}
