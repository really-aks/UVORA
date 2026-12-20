import { useMemo, useState } from 'react';
import { ChevronDown, Keyboard, Search, Settings } from 'lucide-react';
import { Link } from 'react-router';

interface FaqItem {
  id: string;
  category: 'Getting Started' | 'Formats & Limits' | 'Privacy & Security' | 'Troubleshooting' | 'Accessibility';
  question: string;
  answer: string;
  link?: { label: string; to: string };
}

const FAQ_CATEGORIES = [
  'All',
  'Getting Started',
  'Formats & Limits',
  'Privacy & Security',
  'Troubleshooting',
  'Accessibility',
] as const;

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'start-using',
    category: 'Getting Started',
    question: 'How do I start using UVORA File & Document Studio?',
    answer:
      'Open File Studio or browse the Tool Directory, search by tool name or file extension (for example csv, docx, pdf, webp, or zip), select a tool, and drop or choose a file from your device. No account or sign-up is needed.',
    link: { label: 'Open Tool Directory', to: '/files/tools' },
  },
  {
    id: 'supported-formats',
    category: 'Formats & Limits',
    question: 'Which file formats are supported in V1.0?',
    answer:
      'V1.0 covers TXT, Markdown, and sanitized HTML; read-only DOCX documents; CSV, TSV, XLSX, and ODS spreadsheets; PDF viewing, organizing, merging, splitting, markup, and conversion; PNG, JPEG, WebP, GIF, BMP, and sanitized SVG images; standard ZIP archives; magic-byte inspection and SHA-256/384/512 hashing; text file comparison; JSON and XXE-safe XML formatting; and Base64 encoding/decoding.',
  },
  {
    id: 'deferred-formats',
    category: 'Formats & Limits',
    question: 'Which formats or features are intentionally not included in V1.0?',
    answer:
      'Legacy binary Office files (.doc, .xls, .ppt), RAR/7z/TAR.GZ archives, YAML formatting, OCR for scanned PDFs, PDF-to-Word editing, true PDF redaction, PKI digital signatures, password bypass/cracking, audio/video transcoding, and AI rewriting are not part of V1.0.',
  },
  {
    id: 'size-limits',
    category: 'Formats & Limits',
    question: 'Why are there different file size limits on mobile vs desktop?',
    answer:
      'All processing runs in your browser’s RAM. Mobile browsers enforce stricter tab memory limits than desktop computers, so UVORA sets conservative ceilings on mobile (for example 25 MB standard files / 15 MB tables / 4096 px images) and higher ceilings on desktop (50 MB standard files / 30 MB tables / 8192 px images).',
  },
  {
    id: 'privacy-local',
    category: 'Privacy & Security',
    question: 'Are my uploaded files sent to a server?',
    answer:
      'No. Files are read, inspected, edited, and converted strictly inside your local browser session and never transmitted to a UVORA server. Your original file on disk is never overwritten; exports always download as a new file copy.',
    link: { label: 'Read Privacy Policy', to: '/privacy' },
  },
  {
    id: 'zip-safety',
    category: 'Privacy & Security',
    question: 'How does UVORA handle ZIP archives safely?',
    answer:
      'ZIP Archive Studio inspects the central directory first without auto-extracting files. Traversal paths (zip-slip such as ../), encrypted entries, and archives exceeding device uncompressed-size or entry-count ceilings are blocked or flagged before download.',
    link: { label: 'Open ZIP Archive Studio', to: '/spaces/tools/zip-archive-studio' },
  },
  {
    id: 'html-svg-xml-safety',
    category: 'Privacy & Security',
    question: 'Is it safe to preview HTML, SVG, or XML files?',
    answer:
      'Uploaded HTML defaults to source view and uses a strict allowlist sanitizer inside a sandboxed iframe when previewed. SVGs strip scripts, DTD/ENTITY blocks, event handlers, and external URLs before rendering inside an isolated image frame. XML formatting blocks <!DOCTYPE> and <!ENTITY> declarations to prevent XXE expansion.',
  },
  {
    id: 'csv-formula-injection',
    category: 'Privacy & Security',
    question: 'What is formula-injection protection in CSV / TSV exports?',
    answer:
      'When enabled (default on export), cells beginning with =, +, -, @, tab, or carriage return are prefixed with a leading apostrophe so spreadsheet programs treat them as literal text rather than executable formulas.',
  },
  {
    id: 'corrupt-password',
    category: 'Troubleshooting',
    question: 'Why did my PDF, DOCX, XLSX, or ZIP fail to open?',
    answer:
      'Common causes include a renamed file whose real magic-byte header does not match its extension, a password-encrypted archive or PDF (ZIP decryption and PDF organizer edits on locked files are unsupported), a legacy binary .doc/.xls file, or a corrupted/truncated upload.',
  },
  {
    id: 'mobile-downloads',
    category: 'Troubleshooting',
    question: 'What if a download does not start on my phone?',
    answer:
      'UVORA keeps download links alive for 10 seconds to give mobile download managers time to start. If a browser blocks multiple sequential downloads, export them together as a single ZIP bundle where offered, or check your browser’s Downloads permission.',
  },
  {
    id: 'keyboard-a11y',
    category: 'Accessibility',
    question: 'Can I navigate UVORA using a keyboard or adjust readability?',
    answer:
      'Yes. All buttons, dropzones, tabs, and links support keyboard navigation with visible focus indicators. Press Cmd+K / Ctrl+K from anywhere to search tools, and open Settings to switch Light/Dark themes, text scaling, or reduced motion.',
    link: { label: 'Open Settings', to: '/settings' },
  },
];

const SHORTCUTS = [
  { keys: '⌘ K / Ctrl K', action: 'Open quick search from any page' },
  { keys: 'Enter / Space', action: 'Activate focused file dropzone or button' },
  { keys: 'Tab / Shift + Tab', action: 'Move focus across interactive controls' },
  { keys: 'Esc', action: 'Close search modal or dialog overlays' },
];

export default function HelpPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof FAQ_CATEGORIES)[number]>('All');
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return `${item.question} ${item.answer} ${item.category}`.toLowerCase().includes(q);
    });
  }, [query, category]);

  return (
    <div className="w-full max-w-4xl space-y-8 pb-14 uv-enter">
      <header className="border-t-2 border-[#6D28D9] dark:border-[#A78BFA] border-b border-b-slate-200 dark:border-b-white/10 pt-5 pb-6 space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6D28D9] dark:text-[#A78BFA]">
          Help Centre
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0F141E] dark:text-[#F4F6F9]">
          Help &amp; Troubleshooting
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl">
          Practical answers on supported formats, browser-local processing, device limits, file
          safety, and downloads.
        </p>
      </header>

      <section className="rounded-[10px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11151E] p-4 sm:p-5 space-y-3.5">
        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search help topics (e.g. mobile, password, zip, csv, size limit)…"
            aria-label="Search Help Centre"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-[10px] border border-slate-300 dark:border-white/15 bg-[#F6F7F9] dark:bg-[#090B10] text-sm text-[#0F141E] dark:text-[#F4F6F9] placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#6D28D9] dark:focus:ring-[#A78BFA]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {FAQ_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat)}
                className={`min-h-[36px] px-3 py-1 rounded-[8px] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#6D28D9] dark:bg-[#A78BFA] text-white dark:text-[#090B10]'
                    : 'border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-slate-400 dark:hover:border-white/25'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      <section aria-label="Frequently asked questions">
        {filteredFaqs.length === 0 ? (
          <div className="rounded-[10px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11151E] p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-[#0F141E] dark:text-[#F4F6F9]">
              No help topics matched “{query}”
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('All');
              }}
              className="min-h-[40px] px-4 rounded-[8px] border border-slate-300 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-[#F4F6F9] cursor-pointer hover:border-slate-500"
            >
              Reset filter
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-white/10 border-t border-b border-slate-200 dark:border-white/10">
            {filteredFaqs.map((faq) => {
              const expanded = openFaqId === faq.id;
              return (
                <div key={faq.id}>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpenFaqId(expanded ? null : faq.id)}
                    className="w-full min-h-[60px] py-4 px-1 flex items-center justify-between gap-4 text-left hover:bg-slate-900/[0.02] dark:hover:bg-white/[0.02] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6D28D9]"
                  >
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                        {faq.category}
                      </span>
                      <h2 className="mt-0.5 font-display text-base font-bold text-[#0F141E] dark:text-[#F4F6F9]">
                        {faq.question}
                      </h2>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                        expanded ? 'rotate-180' : 'rotate-0'
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {expanded && (
                    <div className="pb-5 px-1 space-y-3 max-w-prose">
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {faq.answer}
                      </p>
                      {faq.link && (
                        <Link
                          to={faq.link.to}
                          className="inline-flex items-center text-xs font-semibold text-[#6D28D9] dark:text-[#A78BFA] hover:underline underline-offset-4"
                        >
                          {faq.link.label} →
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-[10px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11151E] p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Keyboard className="w-4 h-4 text-[#6D28D9] dark:text-[#A78BFA]" aria-hidden="true" />
          <h2 className="font-display text-base font-bold text-[#0F141E] dark:text-[#F4F6F9]">
            Keyboard Shortcuts
          </h2>
        </div>

        <dl className="divide-y divide-slate-200 dark:divide-white/10">
          {SHORTCUTS.map((item) => (
            <div
              key={item.keys}
              className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
            >
              <dt className="font-mono text-xs font-semibold text-[#0F141E] dark:text-[#F4F6F9]">
                <kbd className="px-2 py-1 rounded-[6px] bg-[#F6F7F9] dark:bg-[#090B10] border border-slate-200 dark:border-white/10">
                  {item.keys}
                </kbd>
              </dt>
              <dd className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {item.action}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-[10px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11151E] p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#0F141E] dark:text-[#F4F6F9]">
              Report an issue or question
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Prepare a local support message draft.
            </p>
          </div>
          <Link
            to="/contact?from=/help"
            className="min-h-[40px] px-3.5 rounded-[8px] bg-[#6D28D9] dark:bg-[#A78BFA] text-white dark:text-[#090B10] text-xs font-semibold inline-flex items-center shrink-0 hover:opacity-92"
          >
            Contact
          </Link>
        </div>

        <div className="rounded-[10px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11151E] p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#0F141E] dark:text-[#F4F6F9]">
              Theme &amp; local storage
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Adjust display or clear browser data.
            </p>
          </div>
          <Link
            to="/settings"
            className="min-h-[40px] px-3.5 rounded-[8px] border border-slate-300 dark:border-white/15 text-xs font-semibold text-[#0F141E] dark:text-[#F4F6F9] inline-flex items-center gap-1.5 shrink-0 hover:border-slate-500"
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Settings</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
