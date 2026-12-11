import {
  ChevronDown,
  HelpCircle,
  Keyboard,
  MessageSquarePlus,
  Search,
  Settings,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { usePageContextualAction } from '../app/providers/ContextualActionContext';
import { SurfaceCard } from '../components/ui/SurfaceCard';

interface FaqItem {
  id: string;
  category: 'Navigation' | 'Tools' | 'Library' | 'Search' | 'Settings & Privacy';
  question: string;
  answer: string;
  link?: { label: string; to: string };
}

const FAQ_CATEGORIES = [
  'All',
  'Navigation',
  'Tools',
  'Library',
  'Search',
  'Settings & Privacy',
] as const;

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'nav-five-destinations',
    category: 'Navigation',
    question: 'How is UVORA organized across the five primary destinations?',
    answer:
      'UVORA keeps navigation predictable with five primary areas: Home (quick launch and recent history), Discover (editorial highlights, curated collections, and full catalog browsing), Spaces (the six domain hubs: Tools, Education, Technology, Explore, Answers, and Resources), Library (your locally saved bookmarks, collections, and reading history), and More (Settings, Help, Feedback, updates, and platform notes).',
    link: { label: 'Open Spaces Overview', to: '/spaces' },
  },
  {
    id: 'nav-adaptive-dock',
    category: 'Navigation',
    question: 'How does the Adaptive Liquid Glass Dock work on mobile screens?',
    answer:
      'At the top of a page, the floating dock shows all five primary destinations and supports both tapping and continuous drag-to-scrub across tabs. As you scroll down, the dock smoothly compresses into a compact layout showing your active destination circle on the left, a Universal Search pill in the centre, and—only when the current page has a genuine quick action—a contextual action button on the right. Tap the left circle or scroll back up to expand, or lock it to Always Expanded in Settings.',
    link: { label: 'Configure Dock in Settings', to: '/settings' },
  },
  {
    id: 'tools-local-execution',
    category: 'Tools',
    question: 'Do UVORA tools upload my text, JSON, or calculations to a server?',
    answer:
      'No. All seven interactive utilities in the Tools Space—Text Formatter, Unit Converter, JSON Inspector & Formatter, Base64/URL/HTML/UUID Toolkit, Color Converter & WCAG Contrast Checker, Percentage/Ratio/Date Calculator, and Safe Markdown Preview—run entirely inside your browser.',
    link: { label: 'Open Tools Space', to: '/spaces/tools' },
  },
  {
    id: 'tools-uuid-crypto',
    category: 'Tools',
    question: 'How are UUIDs generated in the Encoding & UUID Toolkit?',
    answer:
      'UUID v4 values are generated using your browser’s Web Crypto API (crypto.randomUUID or crypto.getRandomValues) rather than predictable Math.random fallbacks. If a restricted browser environment lacks Web Crypto, the tool displays a clear error instead of generating weak identifiers.',
  },
  {
    id: 'library-local-storage',
    category: 'Library',
    question: 'Where are my saved bookmarks, collections, and reading history stored?',
    answer:
      'Your Library is stored strictly in local browser storage on this device (key: uvora_library_v1). UVORA does not require an account and does not automatically sync your bookmarks or collections to other devices or browsers.',
    link: { label: 'Open Library', to: '/library' },
  },
  {
    id: 'library-collections',
    category: 'Library',
    question: 'How do I group entries into a custom collection?',
    answer:
      'Create a collection from the Collections tab in Library, or open any entry detail page and use the Add to Collection button in the top action bar. Entries can belong to multiple collections without creating duplicates inside the same collection.',
  },
  {
    id: 'search-ranking',
    category: 'Search',
    question: 'How can I search across all six Spaces and share a filtered search link?',
    answer:
      'Press Cmd+K (Mac) or Ctrl+K (Windows/Linux), tap Search in the top bar, or tap the Search pill in the compressed mobile dock for instant modal search. For multi-filter browsing (Space, Entry Type, Category, Status) and shareable URLs (?q=&space=), open the dedicated Full Search page.',
    link: { label: 'Open Full Search', to: '/search' },
  },
  {
    id: 'settings-accessibility',
    category: 'Settings & Privacy',
    question: 'Which accessibility and visual comfort settings are available?',
    answer:
      'Settings provides live controls for Light/Dark/System theme, accent palette, layout density, text size scaling (Small, Default, Large), reduced motion, reduced Liquid Glass transparency, high contrast surfaces, enhanced keyboard focus rings, and always-expanded mobile dock mode.',
    link: { label: 'Open Settings', to: '/settings' },
  },
  {
    id: 'settings-clear-data',
    category: 'Settings & Privacy',
    question: 'How do I inspect or clear the data UVORA saves in my browser?',
    answer:
      'Go to Settings → Privacy & Storage to view measured byte usage across Library, Settings, and Search History. You can clear individual areas or clear all UVORA keys at once without affecting unrelated websites.',
    link: { label: 'Open Privacy & Storage', to: '/settings' },
  },
];

const SHORTCUTS = [
  { keys: '⌘ K / Ctrl K', action: 'Open Universal Search from any page' },
  { keys: '↑ / ↓', action: 'Move through ranked search results in the Search modal' },
  { keys: 'Enter', action: 'Open the highlighted search result' },
  { keys: 'Esc', action: 'Close Universal Search, slide drawer, or popovers' },
  { keys: 'Tab / Shift + Tab', action: 'Navigate interactive controls with keyboard focus rings' },
];

export default function HelpPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof FAQ_CATEGORIES)[number]>('All');
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  usePageContextualAction({
    id: 'help-report-problem',
    icon: MessageSquarePlus,
    label: 'Draft feedback or report an issue',
    onAction: () => navigate('/feedback?from=/help'),
  });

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
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB] dark:text-cyan-300">
          <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Support</span>
        </div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
          Help Centre &amp; FAQs
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Practical guidance on UVORA’s navigation, client-side tools, local Library, search, and accessibility controls.
        </p>
      </div>

      {/* Search & Category Filter */}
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
            placeholder="Search help topics (e.g. dock, storage, UUID, shortcuts)…"
            aria-label="Search Help Centre FAQs"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {FAQ_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat)}
                className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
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

      {/* Accordion FAQ List */}
      <section aria-label="Frequently asked questions" className="space-y-2.5">
        {filteredFaqs.length === 0 ? (
          <SurfaceCard variant="solid" className="p-6 text-center space-y-2">
            <p className="text-sm font-semibold text-[#0A1124] dark:text-white">
              No help topics matched “{query}”
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Try a broader term or search across the full UVORA catalog.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('All');
                }}
                className="min-h-[40px] px-3.5 rounded-xl surface-subtle text-xs font-semibold cursor-pointer"
              >
                Reset Help Filter
              </button>
              <Link
                to={`/search?q=${encodeURIComponent(query)}`}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center"
              >
                Search Full Catalog
              </Link>
            </div>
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
                        className="inline-flex items-center text-xs font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline"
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

      {/* Keyboard Shortcuts */}
      <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Keyboard className="w-4 h-4 text-[#2563EB] dark:text-cyan-300" aria-hidden="true" />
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

      {/* Quick Support Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <SurfaceCard variant="solid" className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#0A1124] dark:text-white">
              Need to report a bug or suggestion?
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Prepare a structured report draft locally.
            </p>
          </div>
          <Link
            to="/feedback?from=/help"
            className="min-h-[40px] px-3.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center shrink-0"
          >
            Open Builder
          </Link>
        </SurfaceCard>

        <SurfaceCard variant="solid" className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#0A1124] dark:text-white">
              Adjust display or storage
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Customize theme, dock behavior, and data.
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
