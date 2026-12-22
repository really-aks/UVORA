import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Columns3,
  Copy,
  Download,
  ExternalLink,
  LayoutGrid,
  List,
  Search,
  X,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { triggerTextDownload } from '../lib/files/downloadHelper';
import { serializeSpreadsheetTable } from '../lib/files/engines/spreadsheetEngine';
import { EDITORIAL_MEDIA } from '../assets/editorial';
import { MetaLine } from '../components/knowledge/KnowledgeShared';
import { EditorialVisual } from '../components/ui/EditorialVisual';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import {
  ACCOUNT_REQUIREMENT_LABELS,
  DISCOVER_CATEGORIES,
  DISCOVER_COLLECTIONS,
  DISCOVER_TOOLS,
  PRICING_MODEL_LABELS,
  getDiscoverCategory,
  getDiscoverToolBySlug,
} from '../data/knowledge';
import {
  readDiscoverShortlist,
  subscribeDiscoverShortlist,
  writeDiscoverShortlist,
} from '../lib/storage/settingsStorage';
import type {
  AccountRequirement,
  DiscoverCategoryId,
  DiscoverTool,
  PricingModel,
  ProductPlatform,
} from '../types/knowledge';

const MAX_COMPARE = 3;

type DiscoverSort = 'curated' | 'alpha' | 'verified';
type DiscoverViewMode = 'list' | 'grid';

const ALL_PLATFORMS: ProductPlatform[] = [
  'Web',
  'Windows',
  'macOS',
  'Linux',
  'Android',
  'iOS',
  'CLI',
  'API',
];

function getFreshnessInfo(isoDate: string): { label: string; fresh: boolean } {
  const parsed = Date.parse(isoDate);
  if (!Number.isFinite(parsed)) return { label: 'Check scheduled', fresh: false };
  const days = Math.floor((Date.now() - parsed) / (1000 * 60 * 60 * 24));
  if (days <= 90) return { label: 'Verified <90d', fresh: true };
  return { label: 'Review scheduled', fresh: false };
}

export default function DiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const initialCategoryParam = searchParams.get('category') as DiscoverCategoryId | null;
  const initialValidCategory =
    initialCategoryParam && DISCOVER_CATEGORIES.some((c) => c.id === initialCategoryParam)
      ? initialCategoryParam
      : 'all';

  const initialCompareSlugs = (() => {
    const raw = searchParams.get('compare');
    if (!raw) return [];
    return Array.from(
      new Set(
        raw
          .split(',')
          .map((s) => s.trim())
          .filter((s) => Boolean(getDiscoverToolBySlug(s)))
      )
    ).slice(0, MAX_COMPARE);
  })();

  const [category, setCategory] = useState<'all' | DiscoverCategoryId>(initialValidCategory);
  const [pricing, setPricing] = useState<'all' | PricingModel>('all');
  const [platform, setPlatform] = useState<'all' | ProductPlatform>('all');
  const [account, setAccount] = useState<'all' | AccountRequirement>('all');
  const [openSourceOnly, setOpenSourceOnly] = useState(false);
  const [shortlistOnly, setShortlistOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<DiscoverSort>('curated');
  const [viewMode, setViewMode] = useState<DiscoverViewMode>('list');
  const [shortlist, setShortlist] = useState<string[]>(() =>
    typeof window !== 'undefined' ? readDiscoverShortlist() : []
  );
  const [compareSlugs, setCompareSlugs] = useState<string[]>(initialCompareSlugs);
  const [compareOpen, setCompareOpen] = useState<boolean>(initialCompareSlugs.length > 0);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  useEffect(() => {
    const paramCat = searchParams.get('category') as DiscoverCategoryId | null;
    if (paramCat && DISCOVER_CATEGORIES.some((c) => c.id === paramCat)) {
      setCategory(paramCat);
    }
  }, [searchParams]);

  // Keep ?compare= and ?category= cleanly synchronized for bookmarkable comparisons.
  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (category === 'all') next.delete('category');
    else next.set('category', category);

    if (compareSlugs.length === 0) next.delete('compare');
    else next.set('compare', compareSlugs.join(','));

    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [category, compareSlugs, searchParams, setSearchParams]);

  useEffect(() => {
    if (!statusNote) return;
    const timer = window.setTimeout(() => setStatusNote(null), 2800);
    return () => window.clearTimeout(timer);
  }, [statusNote]);

  useEffect(() => {
    return subscribeDiscoverShortlist(setShortlist);
  }, []);

  const toggleShortlist = (slug: string) => {
    setShortlist((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
      writeDiscoverShortlist(next);
      return next;
    });
  };

  const toggleCompare = (slug: string) => {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= MAX_COMPARE) return [...prev.slice(1), slug];
      return [...prev, slug];
    });
  };

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = DISCOVER_TOOLS.filter((tool) => {
      if (
        category !== 'all' &&
        tool.primaryCategory !== category &&
        !tool.secondaryCategories.includes(category)
      ) {
        return false;
      }
      if (pricing !== 'all' && tool.pricingModel !== pricing) return false;
      if (platform !== 'all' && !tool.platforms.includes(platform)) return false;
      if (account !== 'all' && tool.accountRequired !== account) return false;
      if (openSourceOnly && !tool.openSourceLicense) return false;
      if (shortlistOnly && !shortlist.includes(tool.slug)) return false;
      if (!q) return true;
      return `${tool.name} ${tool.company} ${tool.tagline} ${tool.description} ${tool.tags.join(' ')} ${tool.platforms.join(' ')}`
        .toLowerCase()
        .includes(q);
    });

    if (sortBy === 'alpha') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === 'verified') {
      return [...list].sort(
        (a, b) =>
          b.lastVerifiedAt.localeCompare(a.lastVerifiedAt) ||
          a.name.localeCompare(b.name)
      );
    }
    return list;
  }, [category, pricing, platform, account, openSourceOnly, shortlistOnly, shortlist, query, sortBy]);

  const compareTools = useMemo(
    () =>
      compareSlugs
        .map((slug) => getDiscoverToolBySlug(slug))
        .filter((t): t is DiscoverTool => Boolean(t)),
    [compareSlugs]
  );

  const shortlistedTools = useMemo(
    () =>
      shortlist
        .map((slug) => getDiscoverToolBySlug(slug))
        .filter((t): t is DiscoverTool => Boolean(t)),
    [shortlist]
  );

  const exportShortlist = (format: 'md' | 'json' | 'csv') => {
    if (shortlistedTools.length === 0) return;
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
      const payload = shortlistedTools.map((t) => ({
        name: t.name,
        company: t.company,
        category: getDiscoverCategory(t.primaryCategory).shortLabel,
        pricing: PRICING_MODEL_LABELS[t.pricingModel],
        account: ACCOUNT_REQUIREMENT_LABELS[t.accountRequired],
        offlineSupport: t.offlineSupport,
        license: t.openSourceLicense ?? 'Proprietary',
        platforms: t.platforms,
        officialUrl: t.officialUrl,
        lastVerifiedAt: t.lastVerifiedAt,
      }));
      triggerTextDownload(
        JSON.stringify(payload, null, 2),
        `uvora-discover-shortlist-${stamp}.json`,
        'application/json;charset=utf-8'
      );
    } else if (format === 'csv') {
      const headers = ['Name', 'Maker', 'Category', 'Pricing', 'Account', 'Offline', 'Licence', 'Platforms', 'Official URL', 'Verified'];
      const rows = shortlistedTools.map((t) => [
        t.name,
        t.company,
        getDiscoverCategory(t.primaryCategory).shortLabel,
        PRICING_MODEL_LABELS[t.pricingModel],
        ACCOUNT_REQUIREMENT_LABELS[t.accountRequired],
        t.offlineSupport,
        t.openSourceLicense ?? 'Proprietary',
        t.platforms.join('; '),
        t.officialUrl,
        t.lastVerifiedAt,
      ]);
      const { content: csv } = serializeSpreadsheetTable(
        { headers, rows, hasExplicitHeader: true },
        { format: 'csv', includeHeaders: true, protectFormulas: true }
      );
      triggerTextDownload(csv, `uvora-discover-shortlist-${stamp}.csv`, 'text/csv;charset=utf-8');
    } else {
      const lines = [
        `# UVORA Discover Shortlist (${stamp})`,
        '',
        '| Product | Maker | Category | Pricing | Account | Platforms | Link |',
        '| --- | --- | --- | --- | --- | --- | --- |',
        ...shortlistedTools.map(
          (t) =>
            `| ${t.name} | ${t.company} | ${getDiscoverCategory(t.primaryCategory).shortLabel} | ${PRICING_MODEL_LABELS[t.pricingModel]} | ${ACCOUNT_REQUIREMENT_LABELS[t.accountRequired]} | ${t.platforms.join(', ')} | ${t.officialUrl} |`
        ),
        '',
      ];
      triggerTextDownload(
        lines.join('\n'),
        `uvora-discover-shortlist-${stamp}.md`,
        'text/markdown;charset=utf-8'
      );
    }
    setStatusNote(`Exported ${shortlistedTools.length} shortlisted tools as ${format.toUpperCase()}.`);
  };

  const copyCompareUrl = async () => {
    if (typeof window === 'undefined' || compareSlugs.length === 0) return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatusNote('Comparison link copied to clipboard.');
    } catch {
      setStatusNote('Copy the address bar URL to share this comparison.');
    }
  };

  const hasFilters =
    category !== 'all' ||
    pricing !== 'all' ||
    platform !== 'all' ||
    account !== 'all' ||
    openSourceOnly ||
    shortlistOnly ||
    Boolean(query.trim());

  const resetFilters = () => {
    setCategory('all');
    setPricing('all');
    setPlatform('all');
    setAccount('all');
    setOpenSourceOnly(false);
    setShortlistOnly(false);
    setQuery('');
    setSortBy('curated');
  };

  return (
    <div className="w-full space-y-7 pb-10">
      {/* Open Editorial Directory Masthead — Warm Amber Identity */}
      <header className="pt-2 pb-8 border-b border-[#141821]/[0.12] dark:border-white/[0.11] grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-8 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[#B45309] dark:text-[#F59E0B]">
                Discover Directory
              </span>
              <span aria-hidden="true" className="text-[#586071]/50 dark:text-white/25">
                /
              </span>
              <span className="font-mono text-[11px] tabular-nums text-[#586071] dark:text-[#8D97A7]">
                {(() => {
                  const dates = Array.from(new Set(DISCOVER_TOOLS.map((t) => t.lastVerifiedAt))).sort();
                  if (dates.length === 0) return 'Unverified';
                  return dates.length === 1
                    ? `Verified ${dates[0]}`
                    : `Verified ${dates[0]}–${dates[dates.length - 1]}`;
                })()}
              </span>
            </div>
            <h1 className="font-display text-[clamp(2rem,4vw,3.1rem)] font-bold tracking-[-0.032em] text-[#141821] dark:text-[#F2F4F7] leading-[1.06] text-balance">
              Independent Digital Product Directory
            </h1>
            <p className="text-[15.5px] text-[#4C5565] dark:text-[#9AA5B6] leading-[1.65] max-w-[62ch]">
              {DISCOVER_TOOLS.length} real software tools across {DISCOVER_CATEGORIES.length} categories with official links, honest limitations, and transparent pricing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-medium text-[#586071] dark:text-[#939CAD]">
            <span className="tabular-nums">{shortlist.length} shortlisted locally</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setShortlistOnly((prev) => !prev)}
              className="text-[#B45309] dark:text-[#F59E0B] font-semibold uv-hairline-link cursor-pointer"
            >
              {shortlistOnly ? 'Show all entries' : 'View shortlist'}
            </button>
            {shortlistedTools.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <div className="inline-flex items-center gap-1.5" role="group" aria-label="Export shortlist">
                  <Download className="w-3.5 h-3.5 text-[#B45309] dark:text-[#F59E0B]" aria-hidden="true" />
                  <span className="sr-only">Export shortlist:</span>
                  {(['md', 'json', 'csv'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => exportShortlist(fmt)}
                      className="px-2 py-0.5 rounded-[5px] border border-[#141821]/14 dark:border-white/14 bg-white dark:bg-[#121620] text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#141821] dark:text-[#F2F4F7] hover:border-[#B45309]/50 dark:hover:border-[#F59E0B]/50 cursor-pointer transition-colors"
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </>
            )}
            {statusNote && (
              <span
                role="status"
                aria-live="polite"
                className="text-emerald-700 dark:text-emerald-300 font-medium"
              >
                {statusNote}
              </span>
            )}
          </div>
        </div>

        <figure className="hidden lg:block lg:col-span-4 space-y-1.5">
          <div className="rounded-[8px] overflow-hidden border border-[#141821]/10 dark:border-white/10">
            <EditorialVisual
              src={EDITORIAL_MEDIA.discoverEditorial}
              alt="Precision steel, matte ceramic, and smoked glass modular blocks on pale limestone"
              aspectClass="aspect-[16/10]"
              priority
            />
          </div>
          <figcaption className="text-right font-serif italic text-[11px] text-[#586071] dark:text-[#8D97A7]">
            Curated software index
          </figcaption>
        </figure>
      </header>

      {/* Compact Search, Filters & View Toggle */}
      <section aria-label="Search and filter directory" className="rounded-[16px] surface-flat p-3 space-y-3">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
          <div className="lg:col-span-5 relative">
            <Search
              className="w-4 h-4 text-[#525D70] dark:text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products, formats, tasks, or makers…"
              aria-label="Search Discover directory"
              className="w-full min-h-[42px] pl-10 pr-3 rounded-[12px] bg-white/55 dark:bg-white/[0.04] border border-[#0B1120]/10 dark:border-white/10 text-base sm:text-sm text-[#0B1120] dark:text-white placeholder:text-[#525D70] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#B45309] dark:focus:ring-[#FBBF24]"
            />
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <select
              aria-label="Filter by pricing model"
              value={pricing}
              onChange={(e) => setPricing(e.target.value as 'all' | PricingModel)}
              className="min-h-[42px] px-3 rounded-[12px] bg-white/55 dark:bg-white/[0.04] border border-[#0B1120]/10 dark:border-white/10 text-base sm:text-xs font-medium text-[#0B1120] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B45309] dark:focus:ring-[#FBBF24]"
            >
              <option value="all">All pricing</option>
              <option value="free">Free</option>
              <option value="open-source">Open source</option>
              <option value="freemium">Freemium</option>
              <option value="paid">Paid</option>
            </select>

            <select
              aria-label="Filter by platform"
              value={platform}
              onChange={(e) => setPlatform(e.target.value as 'all' | ProductPlatform)}
              className="min-h-[42px] px-3 rounded-[12px] bg-white/55 dark:bg-white/[0.04] border border-[#0B1120]/10 dark:border-white/10 text-base sm:text-xs font-medium text-[#0B1120] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B45309] dark:focus:ring-[#FBBF24]"
            >
              <option value="all">All platforms</option>
              {ALL_PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by account requirement"
              value={account}
              onChange={(e) => setAccount(e.target.value as 'all' | AccountRequirement)}
              className="min-h-[42px] px-3 rounded-[12px] bg-white/55 dark:bg-white/[0.04] border border-[#0B1120]/10 dark:border-white/10 text-base sm:text-xs font-medium text-[#0B1120] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B45309] dark:focus:ring-[#FBBF24]"
            >
              <option value="all">Account: Any</option>
              <option value="none">No account</option>
              <option value="optional">Optional</option>
              <option value="required">Required</option>
            </select>

            <select
              aria-label="Sort directory"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as DiscoverSort)}
              className="min-h-[42px] px-3 rounded-[12px] bg-white/55 dark:bg-white/[0.04] border border-[#0B1120]/10 dark:border-white/10 text-base sm:text-xs font-medium text-[#0B1120] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B45309] dark:focus:ring-[#FBBF24]"
            >
              <option value="curated">Curated order</option>
              <option value="alpha">A–Z</option>
              <option value="verified">Recently checked</option>
            </select>
          </div>
        </div>

        {/* Category filter pills */}
        <div
          role="tablist"
          aria-label="Filter by category"
          className="isolate flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={category === 'all'}
            onClick={() => setCategory('all')}
            className={`relative min-h-[34px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
              category === 'all'
                ? 'text-white dark:text-[#05070C] border-transparent'
                : 'bg-white/40 dark:bg-white/[0.03] text-[#334155] dark:text-[#CBD5E1] border-[#0B1120]/10 dark:border-white/10 hover:border-[#B45309]/50 dark:hover:border-[#FBBF24]/50'
            }`}
          >
            {category === 'all' && (
              <motion.span
                layoutId="discover-category-pill"
                transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 460, damping: 36 }}
                aria-hidden="true"
                className="absolute inset-0 z-0 rounded-full bg-[#B45309] dark:bg-[#FBBF24] shadow-sm"
              />
            )}
            <span className="relative z-10">All ({DISCOVER_TOOLS.length})</span>
          </button>
          {DISCOVER_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(cat.id)}
                className={`relative min-h-[34px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  active
                    ? 'text-white dark:text-[#05070C] border-transparent'
                    : 'bg-white/40 dark:bg-white/[0.03] text-[#334155] dark:text-[#CBD5E1] border-[#0B1120]/10 dark:border-white/10 hover:border-[#B45309]/50 dark:hover:border-[#FBBF24]/50'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="discover-category-pill"
                    transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 460, damping: 36 }}
                    aria-hidden="true"
                    className="absolute inset-0 z-0 rounded-full bg-[#B45309] dark:bg-[#FBBF24] shadow-sm"
                  />
                )}
                <span className="relative z-10">{cat.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#525D70] dark:text-[#94A3B8]">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer text-[#334155] dark:text-[#CBD5E1]">
              <input
                type="checkbox"
                checked={openSourceOnly}
                onChange={(e) => setOpenSourceOnly(e.target.checked)}
                className="rounded border-[#0B1120]/30 accent-[#B45309]"
              />
              <span>Open-source licence only</span>
            </label>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-[#B45309] dark:text-[#FBBF24] hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono tabular-nums">
              {filteredTools.length} / {DISCOVER_TOOLS.length}
            </span>
            <div
              role="group"
              aria-label="Directory layout"
              className="inline-flex items-center p-0.5 rounded-full border border-[#0B1120]/10 dark:border-white/10 bg-white/50 dark:bg-white/[0.04]"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'list'}
                aria-label="List view"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-full cursor-pointer transition-colors ${
                  viewMode === 'list'
                    ? 'bg-[#B45309]/14 dark:bg-[#FBBF24]/18 text-[#B45309] dark:text-[#FBBF24]'
                    : 'text-[#525D70] dark:text-[#94A3B8] hover:text-[#0B1120] dark:hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'grid'}
                aria-label="Grid view"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-full cursor-pointer transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[#B45309]/14 dark:bg-[#FBBF24]/18 text-[#B45309] dark:text-[#FBBF24]'
                    : 'text-[#525D70] dark:text-[#94A3B8] hover:text-[#0B1120] dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Active Comparison Tray */}
      {compareTools.length > 0 && (
        <section
          aria-label="Comparison tray"
          className="rounded-[16px] surface-flat border border-[#B45309]/40 dark:border-[#FBBF24]/40 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="font-semibold text-[#B45309] dark:text-[#FBBF24] inline-flex items-center gap-1.5 tabular-nums">
              <Columns3 className="w-4 h-4" aria-hidden="true" />
              Compare ({compareTools.length}/{MAX_COMPARE}):
            </span>
            {compareTools.map((tool) => (
              <button
                key={tool.slug}
                type="button"
                onClick={() => toggleCompare(tool.slug)}
                className="inline-flex items-center gap-1 font-medium text-[#0B1120] dark:text-white hover:underline cursor-pointer"
              >
                <span>{tool.name}</span>
                <X className="w-3 h-3 opacity-60" aria-hidden="true" />
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={copyCompareUrl}
              className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-full border border-[#0B1120]/12 dark:border-white/14 bg-white/50 dark:bg-white/[0.04] text-xs font-medium text-[#0B1120] dark:text-white hover:border-[#B45309]/45 dark:hover:border-[#FBBF24]/45 cursor-pointer transition-colors"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copy link</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCompareSlugs([]);
                setCompareOpen(false);
              }}
              className="text-xs font-medium text-[#525D70] dark:text-[#94A3B8] hover:underline cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setCompareOpen((prev) => !prev)}
              className="min-h-[36px] px-4 rounded-full bg-[#B45309] dark:bg-[#FBBF24] text-white dark:text-[#05070C] text-xs font-semibold cursor-pointer hover:opacity-95 active:scale-[0.98] transition-all"
            >
              {compareOpen ? 'Hide matrix' : 'Compare side by side'}
            </button>
          </div>
        </section>
      )}

      {/* Side-by-Side Comparison Matrix */}
      {compareOpen && compareTools.length > 0 && (
        <section
          aria-label="Side-by-side product comparison"
          className="overflow-x-auto rounded-[16px] surface-flat"
        >
          <table className="w-full min-w-[600px] text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#0B1120]/10 dark:border-white/10 bg-[#0B1120]/[0.03] dark:bg-white/[0.04]">
                <th className="p-3.5 font-semibold text-[#525D70] dark:text-[#94A3B8] w-36">
                  Attribute
                </th>
                {compareTools.map((tool) => (
                  <th
                    key={tool.slug}
                    className="p-3.5 font-display text-sm font-bold text-[#0B1120] dark:text-white"
                  >
                    <Link to={`/discover/${tool.slug}`} className="hover:underline">
                      {tool.name}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0B1120]/8 dark:divide-white/8 text-[#334155] dark:text-[#CBD5E1]">
              <tr>
                <th className="p-3.5 font-semibold text-[#525D70] dark:text-[#94A3B8]">Maker</th>
                {compareTools.map((t) => <td key={t.slug} className="p-3.5">{t.company}</td>)}
              </tr>
              <tr>
                <th className="p-3.5 font-semibold text-[#525D70] dark:text-[#94A3B8]">Pricing</th>
                {compareTools.map((t) => (
                  <td key={t.slug} className="p-3.5">{PRICING_MODEL_LABELS[t.pricingModel]}</td>
                ))}
              </tr>
              <tr>
                <th className="p-3.5 font-semibold text-[#525D70] dark:text-[#94A3B8]">Account</th>
                {compareTools.map((t) => (
                  <td key={t.slug} className="p-3.5">{ACCOUNT_REQUIREMENT_LABELS[t.accountRequired]}</td>
                ))}
              </tr>
              <tr>
                <th className="p-3.5 font-semibold text-[#525D70] dark:text-[#94A3B8]">Offline</th>
                {compareTools.map((t) => <td key={t.slug} className="p-3.5 capitalize">{t.offlineSupport}</td>)}
              </tr>
              <tr>
                <th className="p-3.5 font-semibold text-[#525D70] dark:text-[#94A3B8]">Licence</th>
                {compareTools.map((t) => (
                  <td key={t.slug} className="p-3.5">{t.openSourceLicense ?? 'Proprietary / see terms'}</td>
                ))}
              </tr>
              <tr>
                <th className="p-3.5 font-semibold text-[#525D70] dark:text-[#94A3B8]">Platforms</th>
                {compareTools.map((t) => <td key={t.slug} className="p-3.5">{t.platforms.join(', ')}</td>)}
              </tr>
              <tr>
                <th className="p-3.5 font-semibold text-[#525D70] dark:text-[#94A3B8]">Best fit</th>
                {compareTools.map((t) => <td key={t.slug} className="p-3.5">{t.bestFit}</td>)}
              </tr>
            </tbody>
          </table>
        </section>
      )}

      {/* Results — Glass Directory List (Default) or Spotlight Grid */}
      <section aria-label="Product directory results">
        {filteredTools.length === 0 ? (
          <div className="rounded-[16px] surface-flat p-10 text-center space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0B1120] dark:text-white">
              No matching products
            </h2>
            <p className="text-sm text-[#4B5565] dark:text-[#98A3B5]">
              Adjust your search keyword, pricing, platform, or shortlist filter to view directory entries.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[40px] px-5 rounded-[10px] bg-[#B45309] dark:bg-[#FBBF24] text-white dark:text-[#05070C] text-xs font-semibold cursor-pointer hover:opacity-95 active:scale-[0.98] transition-all"
            >
              Reset all filters
            </button>
          </div>
        ) : viewMode === 'list' ? (
          <div className="rounded-[16px] surface-flat divide-y divide-[#0F172A]/[0.08] dark:divide-white/[0.08] overflow-hidden">
            {filteredTools.map((tool) => {
              const cat = getDiscoverCategory(tool.primaryCategory);
              const saved = shortlist.includes(tool.slug);
              const compared = compareSlugs.includes(tool.slug);
              return (
                <article
                  key={tool.id}
                  className="p-4 sm:px-5 grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-4 items-center hover:bg-[#B45309]/[0.03] dark:hover:bg-[#FBBF24]/[0.035] transition-colors"
                >
                  <div className="lg:col-span-5 space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <h2 className="font-display text-base sm:text-lg font-bold text-[#0B1120] dark:text-white">
                        <Link
                          to={`/discover/${tool.slug}`}
                          className="hover:text-[#B45309] dark:hover:text-[#FBBF24] transition-colors"
                        >
                          {tool.name}
                        </Link>
                      </h2>
                      <span className="text-xs text-[#525D70] dark:text-[#94A3B8]">
                        {tool.company}
                      </span>
                    </div>
                    <p className="text-sm text-[#46536B] dark:text-[#94A3B8] line-clamp-1">
                      {tool.tagline}
                    </p>
                  </div>

                  <div className="lg:col-span-4 space-y-1">
                    <MetaLine
                      items={[
                        cat.shortLabel,
                        PRICING_MODEL_LABELS[tool.pricingModel],
                        tool.platforms.slice(0, 3).join(', ') +
                          (tool.platforms.length > 3 ? ` +${tool.platforms.length - 3}` : ''),
                      ]}
                    />
                    {(() => {
                      const freshness = getFreshnessInfo(tool.lastVerifiedAt);
                      return (
                        <span
                          className={`inline-block text-[10.5px] font-medium ${
                            freshness.fresh
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-[#64748B] dark:text-[#94A3B8]'
                          }`}
                        >
                          {freshness.label} · {tool.lastVerifiedAt}
                        </span>
                      );
                    })()}
                  </div>

                  <div className="lg:col-span-3 flex items-center lg:justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleCompare(tool.slug)}
                      aria-pressed={compared}
                      aria-label={compared ? `Remove ${tool.name} from compare` : `Compare ${tool.name}`}
                      className={`h-8 w-8 rounded-[8px] flex items-center justify-center cursor-pointer transition-colors ${
                        compared
                          ? 'text-[#B45309] dark:text-[#FBBF24] bg-[#B45309]/12 dark:bg-[#FBBF24]/16'
                          : 'text-[#525D70] dark:text-[#94A3B8] hover:text-[#0B1120] dark:hover:text-white hover:bg-[#0B1120]/[0.04] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      {compared ? <Check className="w-4 h-4" aria-hidden="true" /> : <Columns3 className="w-4 h-4" aria-hidden="true" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleShortlist(tool.slug)}
                      aria-pressed={saved}
                      aria-label={saved ? `Remove ${tool.name} from shortlist` : `Save ${tool.name} to shortlist`}
                      className={`h-8 w-8 rounded-[8px] flex items-center justify-center cursor-pointer transition-colors ${
                        saved
                          ? 'text-[#B45309] dark:text-[#FBBF24]'
                          : 'text-[#525D70] dark:text-[#94A3B8] hover:text-[#0B1120] dark:hover:text-white hover:bg-[#0B1120]/[0.04] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      {saved ? <BookmarkCheck className="w-4 h-4" aria-hidden="true" /> : <Bookmark className="w-4 h-4" aria-hidden="true" />}
                    </button>
                    <a
                      href={tool.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Visit ${tool.name} official website`}
                      className="h-8 w-8 rounded-[8px] flex items-center justify-center text-[#525D70] dark:text-[#94A3B8] hover:text-[#0B1120] dark:hover:text-white hover:bg-[#0B1120]/[0.04] dark:hover:bg-white/[0.06]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                    <Link
                      to={`/discover/${tool.slug}`}
                      className="text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] inline-flex items-center gap-1 hover:underline underline-offset-4 pl-1.5 whitespace-nowrap"
                    >
                      <span>Profile</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredTools.map((tool) => {
              const cat = getDiscoverCategory(tool.primaryCategory);
              const saved = shortlist.includes(tool.slug);
              const compared = compareSlugs.includes(tool.slug);
              return (
                <SpotlightCard
                  key={tool.id}
                  spotColor="rgba(251, 191, 36, 0.14)"
                  interactive
                  className="p-5"
                >
                  <article className="h-full flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <MetaLine items={[cat.shortLabel, PRICING_MODEL_LABELS[tool.pricingModel]]} />
                        <div className="flex items-center gap-1 shrink-0 -mt-1 -mr-1">
                          <button
                            type="button"
                            onClick={() => toggleCompare(tool.slug)}
                            aria-pressed={compared}
                            aria-label={compared ? `Remove ${tool.name} from compare` : `Compare ${tool.name}`}
                            className={`h-8 w-8 rounded-[8px] flex items-center justify-center cursor-pointer transition-colors ${
                              compared
                                ? 'text-[#B45309] dark:text-[#FBBF24] bg-[#B45309]/12 dark:bg-[#FBBF24]/16'
                                : 'text-[#525D70] dark:text-[#94A3B8] hover:text-[#0B1120] dark:hover:text-white'
                            }`}
                          >
                            {compared ? <Check className="w-4 h-4" aria-hidden="true" /> : <Columns3 className="w-4 h-4" aria-hidden="true" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleShortlist(tool.slug)}
                            aria-pressed={saved}
                            aria-label={saved ? `Remove ${tool.name} from shortlist` : `Save ${tool.name} to shortlist`}
                            className={`h-8 w-8 rounded-[8px] flex items-center justify-center cursor-pointer transition-colors ${
                              saved
                                ? 'text-[#B45309] dark:text-[#FBBF24]'
                                : 'text-[#525D70] dark:text-[#94A3B8] hover:text-[#0B1120] dark:hover:text-white'
                            }`}
                          >
                            {saved ? <BookmarkCheck className="w-4 h-4" aria-hidden="true" /> : <Bookmark className="w-4 h-4" aria-hidden="true" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <h2 className="font-display text-lg font-bold text-[#0B1120] dark:text-white">
                          <Link
                            to={`/discover/${tool.slug}`}
                            className="hover:text-[#B45309] dark:hover:text-[#FBBF24] transition-colors"
                          >
                            {tool.name}
                          </Link>
                        </h2>
                        <p className="text-xs text-[#525D70] dark:text-[#94A3B8] mt-0.5">
                          {tool.company}
                        </p>
                      </div>

                      <p className="text-sm text-[#46536B] dark:text-[#94A3B8] leading-relaxed line-clamp-2">
                        {tool.tagline}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#0B1120]/8 dark:border-white/8 flex items-center justify-between gap-2 text-xs">
                      <Link
                        to={`/discover/${tool.slug}`}
                        className="font-semibold text-[#B45309] dark:text-[#FBBF24] inline-flex items-center gap-1 hover:underline underline-offset-4"
                      >
                        <span>View profile</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                      <a
                        href={tool.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#525D70] dark:text-[#94A3B8] hover:text-[#0B1120] dark:hover:text-white"
                      >
                        <span>Official site</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                </SpotlightCard>
              );
            })}
          </div>
        )}
      </section>

      {/* Curated Collections */}
      <section
        aria-labelledby="discover-collections-heading"
        className="pt-6 space-y-5"
      >
        <div className="space-y-1 px-1">
          <h2
            id="discover-collections-heading"
            className="font-display text-2xl font-bold text-[#0B1120] dark:text-white"
          >
            Curated Starter Collections
          </h2>
          <p className="text-sm text-[#46536B] dark:text-[#94A3B8]">
            Task-focused groupings linking complementary tools side by side.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {DISCOVER_COLLECTIONS.map((col) => {
            const members = col.toolSlugs
              .map((s) => getDiscoverToolBySlug(s))
              .filter((t): t is DiscoverTool => Boolean(t));
            return (
              <div
                key={col.id}
                className="rounded-[16px] surface-flat p-5 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <p className="uv-spec-label text-[#B45309] dark:text-[#FBBF24]">
                    {col.audience}
                  </p>
                  <h3 className="font-display text-lg font-bold text-[#0B1120] dark:text-white">
                    {col.title}
                  </h3>
                  <p className="text-xs text-[#46536B] dark:text-[#94A3B8] leading-relaxed">
                    {col.summary}
                  </p>
                </div>
                <ul className="pt-3 border-t border-[#0B1120]/8 dark:border-white/8 space-y-1.5 text-xs">
                  {members.map((m) => (
                    <li key={m.slug} className="flex items-center justify-between gap-2">
                      <Link
                        to={`/discover/${m.slug}`}
                        className="font-medium text-[#0B1120] dark:text-[#F1F5F9] hover:text-[#B45309] dark:hover:text-[#FBBF24] hover:underline underline-offset-4"
                      >
                        {m.name}
                      </Link>
                      <span className="text-[#525D70] dark:text-[#94A3B8]">
                        {PRICING_MODEL_LABELS[m.pricingModel]}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Editorial Transparency Note */}
      <div
        role="note"
        aria-label="Editorial transparency"
        className="border-t border-[#0F141E]/10 dark:border-[#F4F6F9]/10 pt-5 text-xs text-[#5B6475] dark:text-[#8D97A8] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
      >
        <p>
          All descriptions are independently written by UVORA. Third-party product names belong to their respective owners.
        </p>
        <div className="flex items-center gap-4 shrink-0">
          <Link to="/editorial-policy" className="hover:text-[#0F141E] dark:hover:text-white underline underline-offset-4">
            Editorial Policy
          </Link>
          <Link to="/copyright" className="hover:text-[#0F141E] dark:hover:text-white underline underline-offset-4">
            Copyright
          </Link>
          <Link to="/contact?from=/discover" className="hover:text-[#0F141E] dark:hover:text-white underline underline-offset-4">
            Suggest correction
          </Link>
        </div>
      </div>
    </div>
  );
}
