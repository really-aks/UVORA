import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Columns3,
  ExternalLink,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { MetaLine } from '../components/knowledge/KnowledgeShared';
import {
  ACCOUNT_REQUIREMENT_LABELS,
  DISCOVER_CATEGORIES,
  DISCOVER_COLLECTIONS,
  DISCOVER_TOOLS,
  KNOWLEDGE_VERIFIED_DATE,
  PRICING_MODEL_LABELS,
  getDiscoverCategory,
  getDiscoverToolBySlug,
} from '../data/knowledge';
import type {
  AccountRequirement,
  DiscoverCategoryId,
  DiscoverTool,
  PricingModel,
  ProductPlatform,
} from '../types/knowledge';

const SHORTLIST_STORAGE_KEY = 'uvora_discover_shortlist_v1';
const MAX_COMPARE = 3;

type DiscoverSort = 'curated' | 'alpha' | 'verified';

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

function readShortlist(): string[] {
  try {
    const raw = window.localStorage.getItem(SHORTLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export default function DiscoverPage() {
  const [category, setCategory] = useState<'all' | DiscoverCategoryId>('all');
  const [pricing, setPricing] = useState<'all' | PricingModel>('all');
  const [platform, setPlatform] = useState<'all' | ProductPlatform>('all');
  const [account, setAccount] = useState<'all' | AccountRequirement>('all');
  const [openSourceOnly, setOpenSourceOnly] = useState(false);
  const [shortlistOnly, setShortlistOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<DiscoverSort>('curated');
  const [shortlist, setShortlist] = useState<string[]>(() =>
    typeof window !== 'undefined' ? readShortlist() : []
  );
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(shortlist));
    } catch {
      // Storage disabled or full
    }
  }, [shortlist]);

  const toggleShortlist = (slug: string) => {
    setShortlist((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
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
    <div className="w-full space-y-10 pb-10">
      {/* Header — Teal / Emerald directory visual world */}
      <header className="border-b border-slate-200 dark:border-slate-800 pb-6 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal-700 dark:text-teal-300">
          Discover Directory · Verified {KNOWLEDGE_VERIFIED_DATE}
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
              Independent Digital Product Directory
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {DISCOVER_TOOLS.length} real-world software tools and open-source utilities indexed across {DISCOVER_CATEGORIES.length} categories with official links, honest limitations, pricing models, and verification dates. Zero sponsored rankings or fabricated ratings.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600 dark:text-slate-400">
            <span>{shortlist.length} shortlisted locally</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setShortlistOnly((prev) => !prev)}
              className="text-teal-700 dark:text-teal-300 font-semibold hover:underline cursor-pointer"
            >
              {shortlistOnly ? 'Show all entries' : 'View shortlist'}
            </button>
          </div>
        </div>
      </header>

      {/* Search & Filters */}
      <section aria-label="Search and filter directory" className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-5 relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products, formats, tasks, or makers…"
              aria-label="Search Discover directory"
              className="w-full min-h-[44px] pl-10 pr-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 dark:focus:ring-teal-400"
            />
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <select
              aria-label="Filter by pricing model"
              value={pricing}
              onChange={(e) => setPricing(e.target.value as 'all' | PricingModel)}
              className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 dark:focus:ring-teal-400"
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
              className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 dark:focus:ring-teal-400"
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
              className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 dark:focus:ring-teal-400"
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
              className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600 dark:focus:ring-teal-400"
            >
              <option value="curated">Curated order</option>
              <option value="alpha">A–Z</option>
              <option value="verified">Recently checked</option>
            </select>
          </div>
        </div>

        {/* Category filter bar */}
        <div
          role="tablist"
          aria-label="Filter by category"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={category === 'all'}
            onClick={() => setCategory('all')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
              category === 'all'
                ? 'bg-teal-700 dark:bg-teal-400 text-white dark:text-slate-950 border-teal-700 dark:border-teal-400'
                : 'bg-transparent text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-teal-600/50 dark:hover:border-teal-400/50'
            }`}
          >
            All ({DISCOVER_TOOLS.length})
          </button>
          {DISCOVER_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={category === cat.id}
              onClick={() => setCategory(cat.id)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                category === cat.id
                  ? 'bg-teal-700 dark:bg-teal-400 text-white dark:text-slate-950 border-teal-700 dark:border-teal-400'
                  : 'bg-transparent text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-teal-600/50 dark:hover:border-teal-400/50'
              }`}
            >
              {cat.shortLabel}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={openSourceOnly}
                onChange={(e) => setOpenSourceOnly(e.target.checked)}
                className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span>Open-source licence only</span>
            </label>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-teal-700 dark:text-teal-300 hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
          <span className="font-mono tabular-nums">
            Showing {filteredTools.length} of {DISCOVER_TOOLS.length} products
          </span>
        </div>
      </section>

      {/* Active Comparison Bar */}
      {compareTools.length > 0 && (
        <section
          aria-label="Comparison tray"
          className="rounded-xl border border-teal-700/30 dark:border-teal-400/30 bg-teal-50/70 dark:bg-teal-950/30 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="font-semibold text-teal-900 dark:text-teal-200 inline-flex items-center gap-1.5">
              <Columns3 className="w-4 h-4" aria-hidden="true" />
              Compare ({compareTools.length}/{MAX_COMPARE}):
            </span>
            {compareTools.map((tool) => (
              <button
                key={tool.slug}
                type="button"
                onClick={() => toggleCompare(tool.slug)}
                className="inline-flex items-center gap-1 font-medium text-slate-800 dark:text-slate-100 hover:underline cursor-pointer"
              >
                <span>{tool.name}</span>
                <X className="w-3 h-3 text-slate-500" aria-hidden="true" />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCompareSlugs([])}
              className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:underline cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setCompareOpen((prev) => !prev)}
              className="min-h-[36px] px-3.5 rounded-lg bg-teal-700 dark:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer hover:opacity-95"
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
          className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
        >
          <table className="w-full min-w-[600px] text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
                <th className="p-3.5 font-semibold text-slate-500 dark:text-slate-400 w-36">
                  Attribute
                </th>
                {compareTools.map((tool) => (
                  <th key={tool.slug} className="p-3.5 font-display text-sm font-bold text-slate-900 dark:text-white">
                    <Link to={`/discover/${tool.slug}`} className="hover:underline">
                      {tool.name}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              <tr>
                <th className="p-3.5 font-semibold text-slate-500 dark:text-slate-400">Maker</th>
                {compareTools.map((t) => <td key={t.slug} className="p-3.5">{t.company}</td>)}
              </tr>
              <tr>
                <th className="p-3.5 font-semibold text-slate-500 dark:text-slate-400">Pricing</th>
                {compareTools.map((t) => (
                  <td key={t.slug} className="p-3.5">
                    {PRICING_MODEL_LABELS[t.pricingModel]}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="p-3.5 font-semibold text-slate-500 dark:text-slate-400">Account</th>
                {compareTools.map((t) => (
                  <td key={t.slug} className="p-3.5">
                    {ACCOUNT_REQUIREMENT_LABELS[t.accountRequired]}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="p-3.5 font-semibold text-slate-500 dark:text-slate-400">Offline</th>
                {compareTools.map((t) => <td key={t.slug} className="p-3.5 capitalize">{t.offlineSupport}</td>)}
              </tr>
              <tr>
                <th className="p-3.5 font-semibold text-slate-500 dark:text-slate-400">Licence</th>
                {compareTools.map((t) => <td key={t.slug} className="p-3.5">{t.openSourceLicense ?? 'Proprietary / see terms'}</td>)}
              </tr>
              <tr>
                <th className="p-3.5 font-semibold text-slate-500 dark:text-slate-400">Platforms</th>
                {compareTools.map((t) => <td key={t.slug} className="p-3.5">{t.platforms.join(', ')}</td>)}
              </tr>
              <tr>
                <th className="p-3.5 font-semibold text-slate-500 dark:text-slate-400">Best fit</th>
                {compareTools.map((t) => <td key={t.slug} className="p-3.5">{t.bestFit}</td>)}
              </tr>
            </tbody>
          </table>
        </section>
      )}

      {/* Main Directory Grid */}
      <section aria-label="Product directory results" className="space-y-4">
        {filteredTools.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              No matching products
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Adjust your search keyword, pricing, platform, or shortlist filter to view directory entries.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[40px] px-4 rounded-lg bg-teal-700 dark:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredTools.map((tool) => {
              const cat = getDiscoverCategory(tool.primaryCategory);
              const saved = shortlist.includes(tool.slug);
              const compared = compareSlugs.includes(tool.slug);
              return (
                <article
                  key={tool.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/70 p-5 flex flex-col justify-between gap-4 hover:border-teal-600/45 dark:hover:border-teal-400/45 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <MetaLine
                        items={[cat.shortLabel, PRICING_MODEL_LABELS[tool.pricingModel]]}
                      />
                      <div className="flex items-center gap-1 shrink-0 -mt-1 -mr-1">
                        <button
                          type="button"
                          onClick={() => toggleCompare(tool.slug)}
                          aria-pressed={compared}
                          aria-label={compared ? `Remove ${tool.name} from compare` : `Compare ${tool.name}`}
                          title={compared ? 'Remove from comparison' : 'Add to comparison (max 3)'}
                          className={`min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                            compared
                              ? 'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50'
                              : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {compared ? <Check className="w-4 h-4" aria-hidden="true" /> : <Columns3 className="w-4 h-4" aria-hidden="true" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleShortlist(tool.slug)}
                          aria-pressed={saved}
                          aria-label={saved ? `Remove ${tool.name} from shortlist` : `Save ${tool.name} to shortlist`}
                          className={`min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                            saved
                              ? 'text-teal-700 dark:text-teal-300'
                              : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {saved ? (
                            <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Bookmark className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white leading-snug">
                        <Link
                          to={`/discover/${tool.slug}`}
                          className="hover:text-teal-700 dark:hover:text-teal-300 transition-colors"
                        >
                          {tool.name}
                        </Link>
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {tool.company}
                      </p>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                      {tool.tagline}
                    </p>

                    <MetaLine
                      items={[
                        tool.platforms.slice(0, 3).join(', ') +
                          (tool.platforms.length > 3 ? ` +${tool.platforms.length - 3}` : ''),
                        ACCOUNT_REQUIREMENT_LABELS[tool.accountRequired],
                      ]}
                    />
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs">
                    <Link
                      to={`/discover/${tool.slug}`}
                      className="font-semibold text-teal-700 dark:text-teal-300 inline-flex items-center gap-1 hover:underline underline-offset-4"
                    >
                      <span>View profile</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                    <a
                      href={tool.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    >
                      <span>Official site</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Curated Collections */}
      <section aria-labelledby="discover-collections-heading" className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-5">
        <div className="space-y-1">
          <h2
            id="discover-collections-heading"
            className="font-display text-2xl font-bold text-slate-950 dark:text-white"
          >
            Curated Starter Collections
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Task-focused groupings linking related tools side by side.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {DISCOVER_COLLECTIONS.map((col) => {
            const members = col.toolSlugs
              .map((s) => getDiscoverToolBySlug(s))
              .filter((t): t is DiscoverTool => Boolean(t));
            return (
              <div
                key={col.id}
                className="space-y-2.5 border-t border-slate-200 dark:border-slate-800 pt-4"
              >
                <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
                  {col.audience}
                </p>
                <h3 className="font-display text-base font-bold text-slate-950 dark:text-white">
                  {col.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {col.summary}
                </p>
                <ul className="pt-1 space-y-1.5 text-xs">
                  {members.map((m) => (
                    <li key={m.slug} className="flex items-center justify-between gap-2">
                      <Link
                        to={`/discover/${m.slug}`}
                        className="font-medium text-slate-900 dark:text-slate-100 hover:text-teal-700 dark:hover:text-teal-300 hover:underline underline-offset-4"
                      >
                        {m.name}
                      </Link>
                      <span className="text-slate-500 dark:text-slate-400">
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

      {/* Editorial Transparency Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 pt-5 text-xs text-slate-500 dark:text-slate-400 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <p>
          All descriptions are independently written by UVORA. Third-party product names belong to their respective owners.
        </p>
        <div className="flex items-center gap-4 shrink-0">
          <Link to="/editorial-policy" className="hover:text-slate-900 dark:hover:text-white underline underline-offset-4">
            Editorial Policy
          </Link>
          <Link to="/copyright" className="hover:text-slate-900 dark:hover:text-white underline underline-offset-4">
            Copyright
          </Link>
          <Link to="/contact?from=/discover" className="hover:text-slate-900 dark:hover:text-white underline underline-offset-4">
            Suggest correction
          </Link>
        </div>
      </footer>
    </div>
  );
}
