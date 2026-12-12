import {
  Check,
  Copy,
  CopyPlus,
  Download,
  Eye,
  FilePlus2,
  Pin,
  PinOff,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { copyTextSafely } from '../../lib/clipboard';
import { buildExportFilename, triggerTextDownload } from '../../lib/files/downloadHelper';
import {
  type WorkspaceNote,
  loadNotesFromStorage,
  saveNotesToStorage,
} from '../../lib/storage/workspaceAppsStorage';
import {
  type MarkdownBlockNode,
  type MarkdownInlineNode,
  parseMarkdownDocument,
} from '../../lib/tools/markdownParser';

const NOTE_TAGS = ['General', 'Work', 'Study', 'Ideas', 'Personal'] as const;

const NOTE_SNIPPETS: Array<{ label: string; snippet: string }> = [
  { label: 'H2', snippet: '\n## Section\n' },
  { label: 'Bold', snippet: '**important**' },
  { label: 'Code', snippet: '`snippet`' },
  { label: 'Checklist', snippet: '\n- [ ] Action item\n' },
  { label: 'Table', snippet: '\n| Item | Status |\n| --- | --- |\n| Task | Open |\n' },
];

function renderInline(nodes: MarkdownInlineNode[]) {
  return nodes.map((node, i) => {
    if (node.type === 'text') return <span key={i}>{node.value}</span>;
    if (node.type === 'strong') return <strong key={i} className="font-semibold">{node.value}</strong>;
    if (node.type === 'em') return <em key={i} className="italic">{node.value}</em>;
    if (node.type === 'del') return <del key={i} className="line-through opacity-75">{node.value}</del>;
    if (node.type === 'code') {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded-md surface-subtle font-mono text-[0.85em] text-[#0A1124] dark:text-cyan-200"
        >
          {node.value}
        </code>
      );
    }
    return (
      <a
        key={i}
        href={node.href}
        target="_blank"
        rel="noopener noreferrer"
        className="uv-accent-text underline underline-offset-2"
      >
        {node.label}
      </a>
    );
  });
}

function SafeNotePreview({ content }: { content: string }) {
  const blocks: MarkdownBlockNode[] = useMemo(() => parseMarkdownDocument(content), [content]);
  if (blocks.length === 0) {
    return (
      <p className="text-xs text-slate-500 dark:text-slate-400 italic">
        Start writing to see a clean formatted preview here…
      </p>
    );
  }
  return (
    <div className="space-y-3 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          const cls =
            block.level === 1
              ? 'font-display text-xl font-bold text-[#0A1124] dark:text-white'
              : block.level === 2
                ? 'font-display text-lg font-bold text-[#0A1124] dark:text-white'
                : 'font-display text-base font-semibold text-[#0A1124] dark:text-white';
          return (
            <p key={idx} className={cls}>
              {renderInline(block.children)}
            </p>
          );
        }
        if (block.type === 'list') {
          if (block.taskStates) {
            return (
              <ul key={idx} className="space-y-1.5">
                {block.items.map((item, j) => {
                  const checked = block.taskStates?.[j];
                  return (
                    <li key={j} className="flex items-start gap-2">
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
                        {renderInline(item)}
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
              {block.items.map((item, j) => (
                <li key={j}>{renderInline(item)}</li>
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
                        {renderInline(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/8 dark:divide-white/8">
                  {block.rows.map((row, ri) => (
                    <tr key={ri}>
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-3 py-2">
                          {renderInline(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={idx}
              className="px-3.5 py-2 surface-subtle rounded-xl text-slate-600 dark:text-slate-300 italic"
            >
              {renderInline(block.children)}
            </blockquote>
          );
        }
        if (block.type === 'codeblock') {
          return (
            <pre
              key={idx}
              className="p-3 rounded-xl surface-subtle font-mono text-xs overflow-x-auto text-[#0A1124] dark:text-slate-100"
            >
              <code>{block.code}</code>
            </pre>
          );
        }
        if (block.type === 'hr') {
          return <hr key={idx} className="border-slate-900/10 dark:border-white/10" />;
        }
        return <p key={idx}>{renderInline(block.children)}</p>;
      })}
    </div>
  );
}

export default function QuickNotesTool() {
  const [notes, setNotes] = useState<WorkspaceNote[]>(() => loadNotesFromStorage());
  const [activeId, setActiveId] = useState<string>(() => notes[0]?.id ?? '');
  const [searchQuery, setSearchQuery] = useState('');
  const [tagFilter, setTagFilter] = useState<string>('All');
  const [previewMode, setPreviewMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const editorRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    saveNotesToStorage(notes);
  }, [notes]);

  const sortedNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...notes]
      .filter((n) => {
        if (tagFilter !== 'All' && n.tag !== tagFilter) return false;
        if (!q) return true;
        return `${n.title} ${n.content} ${n.tag}`.toLowerCase().includes(q);
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
  }, [notes, searchQuery, tagFilter]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeId) ?? sortedNotes[0] ?? null,
    [notes, activeId, sortedNotes]
  );

  const stats = useMemo(() => {
    const text = activeNote?.content.trim() ?? '';
    const words = text ? text.split(/\s+/).length : 0;
    const chars = activeNote?.content.length ?? 0;
    const readMin = Math.max(1, Math.ceil(words / 200));
    return { words, chars, readMin };
  }, [activeNote]);

  const createNewNote = () => {
    const now = Date.now();
    const fresh: WorkspaceNote = {
      id: `note-${now.toString(36)}`,
      title: 'Untitled Note',
      content: '',
      tag: tagFilter !== 'All' ? tagFilter : 'General',
      pinned: false,
      updatedAt: now,
    };
    setNotes((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setPreviewMode(false);
    setStatusMsg('Created a new local note.');
  };

  const duplicateActiveNote = () => {
    if (!activeNote) return;
    const now = Date.now();
    const copy: WorkspaceNote = {
      ...activeNote,
      id: `note-${now.toString(36)}`,
      title: `${activeNote.title || 'Untitled Note'} (Copy)`,
      pinned: false,
      updatedAt: now,
    };
    setNotes((prev) => [copy, ...prev]);
    setActiveId(copy.id);
    setStatusMsg('Duplicated note locally.');
  };

  const updateActiveNote = (patch: Partial<Pick<WorkspaceNote, 'title' | 'content' | 'tag' | 'pinned'>>) => {
    if (!activeNote) return;
    setNotes((prev) =>
      prev.map((n) =>
        n.id === activeNote.id ? { ...n, ...patch, updatedAt: Date.now() } : n
      )
    );
  };

  const insertFormattingSnippet = (snippet: string) => {
    if (!activeNote) return;
    const el = editorRef.current;
    if (!el || previewMode) {
      updateActiveNote({ content: `${activeNote.content}${snippet}` });
      return;
    }
    const start = el.selectionStart ?? activeNote.content.length;
    const end = el.selectionEnd ?? activeNote.content.length;
    const next = `${activeNote.content.slice(0, start)}${snippet}${activeNote.content.slice(end)}`;
    updateActiveNote({ content: next });
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const deleteNote = (id: string) => {
    setNotes((prev) => {
      const next = prev.filter((n) => n.id !== id);
      if (activeId === id) {
        setActiveId(next[0]?.id ?? '');
      }
      return next;
    });
    setStatusMsg('Deleted note from local storage.');
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 512 * 1024) {
      setStatusMsg('Notes import supports text/Markdown files up to 512 KB.');
      return;
    }
    const text = await file.text();
    const now = Date.now();
    const cleanTitle = file.name.replace(/\.(md|markdown|txt)$/i, '').slice(0, 100) || 'Imported Note';
    const imported: WorkspaceNote = {
      id: `note-${now.toString(36)}`,
      title: cleanTitle,
      content: text.slice(0, 100_000),
      tag: 'General',
      pinned: false,
      updatedAt: now,
    };
    setNotes((prev) => [imported, ...prev]);
    setActiveId(imported.id);
    setPreviewMode(false);
    setStatusMsg(`Imported "${file.name}" as a local note.`);
  };

  const handleCopy = async () => {
    if (!activeNote) return;
    const res = await copyTextSafely(activeNote.content);
    if (res.ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleExport = () => {
    if (!activeNote) return;
    const filename = buildExportFilename(`${activeNote.title || 'note'}.md`, '', 'md');
    triggerTextDownload(activeNote.content, filename, 'text/markdown;charset=utf-8');
    setStatusMsg(`Exported ${filename}.`);
  };

  const handleExportAll = () => {
    if (notes.length === 0) return;
    const bundle = notes
      .map(
        (n) =>
          `# ${n.title || 'Untitled Note'}\n_${n.tag} · Updated ${new Date(n.updatedAt).toISOString().slice(0, 10)}_\n\n${n.content}`
      )
      .join('\n\n---\n\n');
    triggerTextDownload(bundle, 'uvora-all-notes.md', 'text/markdown;charset=utf-8');
    setStatusMsg(`Exported all ${notes.length} notes to uvora-all-notes.md.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" onClick={createNewNote}>
            <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Note</span>
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".md,.markdown,.txt"
            onChange={handleImportFile}
            className="hidden"
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Import .md / .txt</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportAll}
            disabled={notes.length === 0}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export All (.md)</span>
          </Button>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {notes.length} {notes.length === 1 ? 'note' : 'notes'} saved locally
        </p>
      </div>

      {statusMsg && (
        <p
          role="status"
          aria-live="polite"
          className="text-xs font-medium text-emerald-700 dark:text-emerald-300"
        >
          {statusMsg}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Note List */}
        <div className="lg:col-span-4 space-y-3">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes…"
              aria-label="Search local notes"
              className="w-full min-h-[40px] pl-9 pr-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-xs text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
            {(['All', ...NOTE_TAGS] as const).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setTagFilter(tag)}
                className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  tagFilter === tag
                    ? 'uv-accent-bg'
                    : 'surface-subtle text-slate-600 dark:text-slate-300'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-0.5">
            {sortedNotes.length === 0 ? (
              <div className="rounded-xl surface-subtle p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                No matching notes. Create a new note to start writing.
              </div>
            ) : (
              sortedNotes.map((note) => {
                const selected = activeNote?.id === note.id;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setActiveId(note.id)}
                    className={`w-full text-left p-3 rounded-xl transition-colors cursor-pointer border ${
                      selected
                        ? 'uv-accent-soft border-[var(--uvora-accent)]/40'
                        : 'surface-subtle border-transparent hover:border-slate-900/12 dark:hover:border-white/12'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0A1124] dark:text-white truncate">
                        {note.title || 'Untitled Note'}
                      </span>
                      {note.pinned && (
                        <Pin className="w-3 h-3 uv-accent-text shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                      {note.content.replace(/\s+/g, ' ').trim() || 'Empty note'}
                    </p>
                    <p className="mt-1 text-[10px] font-mono text-slate-400 dark:text-slate-500">
                      {note.tag} · {new Date(note.updatedAt).toLocaleDateString()}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Editor / Safe Preview */}
        <div className="lg:col-span-8">
          {!activeNote ? (
            <div className="rounded-2xl surface-subtle p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-[#0A1124] dark:text-white">
                No note selected
              </p>
              <Button variant="primary" size="sm" onClick={createNewNote}>
                Create Your First Note
              </Button>
            </div>
          ) : (
            <div className="rounded-2xl surface-subtle border border-slate-900/10 dark:border-white/10 p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <input
                  type="text"
                  value={activeNote.title}
                  onChange={(e) => updateActiveNote({ title: e.target.value })}
                  placeholder="Note title…"
                  aria-label="Note title"
                  className="flex-1 min-h-[40px] px-3 rounded-xl bg-white/80 dark:bg-white/[0.04] border border-slate-900/10 dark:border-white/10 font-display text-base font-bold text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <select
                    aria-label="Note tag"
                    value={activeNote.tag}
                    onChange={(e) => updateActiveNote({ tag: e.target.value })}
                    className="min-h-[40px] px-2.5 rounded-xl bg-white/80 dark:bg-[#0D1324] border border-slate-900/10 dark:border-white/10 text-xs font-medium text-[#0A1124] dark:text-white"
                  >
                    {NOTE_TAGS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={duplicateActiveNote}
                    aria-label="Duplicate active note"
                    title="Duplicate note"
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-white/80 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    <CopyPlus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateActiveNote({ pinned: !activeNote.pinned })}
                    aria-label={activeNote.pinned ? 'Unpin note' : 'Pin note'}
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-white/80 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    {activeNote.pinned ? (
                      <PinOff className="w-4 h-4 uv-accent-text" aria-hidden="true" />
                    ) : (
                      <Pin className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteNote(activeNote.id)}
                    aria-label="Delete active note"
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-white/80 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/10 flex items-center justify-center text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Quick Markdown Insert Bar */}
              {!previewMode && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-0.5">
                    Format:
                  </span>
                  {NOTE_SNIPPETS.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => insertFormattingSnippet(s.snippet)}
                      className="min-h-[28px] px-2 rounded-lg bg-white/80 dark:bg-[#0A1020] border border-slate-900/10 dark:border-white/10 text-[11px] font-medium text-[#0A1124] dark:text-slate-200 hover:border-[#2563EB] cursor-pointer"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}

              {previewMode ? (
                <div className="min-h-[260px] p-4 rounded-xl bg-white/80 dark:bg-[#0A1020] border border-slate-900/10 dark:border-white/10 overflow-y-auto">
                  <SafeNotePreview content={activeNote.content} />
                </div>
              ) : (
                <textarea
                  ref={editorRef}
                  value={activeNote.content}
                  onChange={(e) => updateActiveNote({ content: e.target.value })}
                  rows={11}
                  placeholder="Write plain text or Markdown notes (tables, checklists, code)… Everything auto-saves locally."
                  aria-label="Note content"
                  className="w-full p-3.5 rounded-xl bg-white/80 dark:bg-[#0A1020] border border-slate-900/10 dark:border-white/10 font-mono text-xs sm:text-sm text-[#0A1124] dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#3B82F6] resize-y"
                />
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  {stats.words} words · {stats.chars} chars · ~{stats.readMin} min read
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setPreviewMode((p) => !p)}
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{previewMode ? 'Edit Text' : 'Preview'}</span>
                  </Button>
                  <Button variant="secondary" size="sm" onClick={handleCopy}>
                    {copied ? (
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
                  <Button variant="primary" size="sm" onClick={handleExport}>
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Export .md</span>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
