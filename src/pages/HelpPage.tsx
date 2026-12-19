import { useMemo, useState } from 'react';
import { ChevronDown, HelpCircle, Keyboard, Search, Settings } from 'lucide-react';
import { Link } from 'react-router';
import { SurfaceCard } from '../components/ui/SurfaceCard';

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
    <div className="w-full max-w-3xl space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-cyan-300">
          <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Help Centre</span>
        </div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
          Help &amp; Troubleshooting
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Practical answers on supported formats, browser-local processing, device limits, file
          safety, and downloads.
        </p>
      </div>

      <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-3">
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
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-300/85 dark:border-slate-700/85 bg-white/90 dark:bg-slate-950/75 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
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
                className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'surface-subtle text-slate-700 dark:text-slate-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </SurfaceCard>

      <section aria-label="Frequently asked questions" className="space-y-2.5">
        {filteredFaqs.length === 0 ? (
          <SurfaceCard variant="solid" className="p-6 text-center space-y-2">
            <p className="text-sm font-semibold text-[#0A1124] dark:text-white">
              No help topics matched “{query}”
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('All');
              }}
              className="mt-2 min-h-[40px] px-3.5 rounded-xl surface-subtle text-xs font-semibold cursor-pointer"
            >
              Reset filter
            </button>
          </SurfaceCard>
        ) : (
          filteredFaqs.map((faq) => {
            const expanded = openFaqId === faq.id;
            return (
              <SurfaceCard key={faq.id} variant="solid" className="overflow-hidden">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpenFaqId(expanded ? null : faq.id)}
                  className="w-full min-h-[56px] px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-900/[0.02] dark:hover:bg-white/[0.03] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6]"
                >
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {faq.category}
                    </span>
                    <h2 className="mt-0.5 text-sm sm:text-base font-semibold text-[#0A1124] dark:text-white">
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
                  <div className="px-5 pb-4 pt-1 border-t border-slate-900/8 dark:border-white/8 space-y-3">
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {faq.answer}
                    </p>
                    {faq.link && (
                      <Link
                        to={faq.link.to}
                        className="inline-flex items-center text-xs font-semibold text-[#1D4ED8] dark:text-cyan-300 hover:underline"
                      >
                        {faq.link.label} →
                      </Link>
                    )}
                  </div>
                )}
              </SurfaceCard>
            );
          })
        )}
      </section>

      <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Keyboard className="w-4 h-4 text-[#1D4ED8] dark:text-cyan-300" aria-hidden="true" />
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
            Keyboard Shortcuts
          </h2>
        </div>

        <dl className="divide-y divide-slate-900/8 dark:divide-white/8">
          {SHORTCUTS.map((item) => (
            <div
              key={item.keys}
              className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
            >
              <dt className="font-mono text-xs font-semibold text-[#0A1124] dark:text-white">
                <kbd className="px-2 py-1 rounded-lg surface-subtle border border-slate-900/10 dark:border-white/10">
                  {item.keys}
                </kbd>
              </dt>
              <dd className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {item.action}
              </dd>
            </div>
          ))}
        </dl>
      </SurfaceCard>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <SurfaceCard variant="solid" className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#0A1124] dark:text-white">
              Report an issue or question
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Prepare a local support message draft.
            </p>
          </div>
          <Link
            to="/contact?from=/help"
            className="min-h-[40px] px-3.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center shrink-0"
          >
            Contact
          </Link>
        </SurfaceCard>

        <SurfaceCard variant="solid" className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#0A1124] dark:text-white">
              Theme &amp; local storage
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Adjust display or clear browser data.
            </p>
          </div>
          <Link
            to="/settings"
            className="min-h-[40px] px-3.5 rounded-xl surface-subtle text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Settings</span>
          </Link>
        </SurfaceCard>
      </div>
    </div>
  );
}
