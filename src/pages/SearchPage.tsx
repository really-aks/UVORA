import { ArrowRight, Check, Clock, Link2, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useSettings } from '../app/providers/SettingsContext';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/StateDisplay';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { SECTION_VISUALS } from '../components/ui/UvoraBrand';
import {
  SEARCH_SCOPES,
  getEntryPath,
  getSectionById,
  getSpacePath,
  isValidSpaceId,
} from '../data/platformData';
import { useUniversalSearch } from '../hooks/useUniversalSearch';
import { buildShareUrl, copyTextSafely } from '../lib/clipboard';
import type { AvailabilityStatus, ContentType, CoreSpaceId } from '../types/content';

const CONTENT_TYPE_OPTIONS: Array<{ id: 'all' | ContentType; label: string }> = [
  { id: 'all', label: 'All Types' },
  { id: 'tool', label: 'Interactive Tools' },
  { id: 'lesson', label: 'Education Lessons' },
  { id: 'tech-article', label: 'Tech Articles' },
  { id: 'explore-track', label: 'Explore Pathways' },
  { id: 'answer', label: 'Direct Answers' },
  { id: 'resource', label: 'Copyable Resources' },
];

const AVAILABILITY_OPTIONS: Array<{ id: 'all' | AvailabilityStatus; label: string }> = [
  { id: 'all', label: 'All Statuses' },
  { id: 'native-tool', label: 'Interactive Tools' },
  { id: 'available', label: 'Foundation Guides & Kits' },
];

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { settings } = useSettings();
  const [copiedUrl, setCopiedUrl] = useState<'idle' | 'copied' | 'failed'>('idle');

  const urlQuery = searchParams.get('q') ?? '';
  const rawSpace = searchParams.get('space') ?? undefined;
  const urlSpace: 'all' | CoreSpaceId = isValidSpaceId(rawSpace)
    ? rawSpace
    : settings.defaultSearchScope;
  const rawType = searchParams.get('type') as ContentType | null;
  const urlType: 'all' | ContentType =
    rawType && CONTENT_TYPE_OPTIONS.some((o) => o.id === rawType) ? rawType : 'all';
  const urlCategory = searchParams.get('category') ?? 'all';
  const rawAvail = searchParams.get('status') as AvailabilityStatus | null;
  const urlAvail: 'all' | AvailabilityStatus =
    rawAvail && AVAILABILITY_OPTIONS.some((o) => o.id === rawAvail) ? rawAvail : 'all';

  const {
    query,
    setQuery,
    scope,
    setScope,
    contentType,
    setContentType,
    category,
    setCategory,
    availability,
    setAvailability,
    results,
    allEntries,
    rankedEntries,
    suggestions,
    recentSearches,
    recordSearch,
    clearRecentSearches,
    resetSearch,
  } = useUniversalSearch({
    initialQuery: urlQuery,
    initialScope: urlSpace,
    initialContentType: urlType,
    initialCategory: urlCategory,
    initialAvailability: urlAvail,
    saveHistory: settings.saveSearchHistory,
    debounceMs: 0,
  });

  // Keep URL query params synced when filters change (supports Back/Forward & direct links)
  useEffect(() => {
    const next = new URLSearchParams();
    if (query.trim()) next.set('q', query.trim());
    if (scope !== 'all') next.set('space', scope);
    if (contentType !== 'all') next.set('type', contentType);
    if (category !== 'all') next.set('category', category);
    if (availability !== 'all') next.set('status', availability);
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [query, scope, contentType, category, availability, searchParams, setSearchParams]);

  // Reset category filter if it is no longer present under current Space/Type
  useEffect(() => {
    if (category !== 'all' && !results.availableCategories.includes(category)) {
      setCategory('all');
    }
  }, [category, results.availableCategories, setCategory]);

  const handleCopySearchUrl = async () => {
    const res = await copyTextSafely(buildShareUrl());
    if (res.ok) {
      setCopiedUrl('copied');
      window.setTimeout(() => setCopiedUrl('idle'), 2000);
    } else {
      setCopiedUrl('failed');
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
            Search UVORA
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Unified search across all 6 Spaces, working browser tools, lessons, answers, and copyable resources.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          className="self-start sm:self-auto rounded-full"
          onClick={handleCopySearchUrl}
        >
          {copiedUrl === 'copied' ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Search Link Copied</span>
            </>
          ) : (
            <>
              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Share Search URL</span>
            </>
          )}
        </Button>
      </div>

      {copiedUrl === 'failed' && (
        <div
          role="status"
          className="rounded-[16px] surface-subtle px-4 py-3 text-xs text-slate-700 dark:text-slate-200 flex flex-col sm:flex-row sm:items-center gap-2"
        >
          <span className="font-semibold shrink-0">Clipboard blocked — copy URL manually:</span>
          <input
            type="text"
            readOnly
            value={buildShareUrl()}
            onFocus={(e) => e.currentTarget.select()}
            aria-label="Search share URL"
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0A1020] font-mono text-xs border border-slate-900/12 dark:border-white/12"
          />
        </div>
      )}

      {/* Main Search Input + Multi-Filter Bar */}
      <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-4">
        <div className="relative flex items-center">
          <Search
            className="w-4 h-4 text-[#2563EB] dark:text-cyan-300 absolute left-4 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onBlur={() => {
              if (query.trim()) recordSearch(query.trim());
            }}
            placeholder="Search by title, topic, tag, or description…"
            aria-label="Search UVORA catalog"
            className="w-full min-h-[48px] pl-11 pr-10 rounded-2xl surface-subtle border border-slate-900/12 dark:border-white/12 text-base text-[#0A1124] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search query"
              className="absolute right-2 min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-slate-500 hover:text-[#0A1124] dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Space Tabs */}
        <div role="tablist" aria-label="Filter by Space" className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {SEARCH_SCOPES.map((item) => {
            const active = scope === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setScope(item.id)}
                className={`min-h-[38px] px-3.5 py-1 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'surface-subtle text-slate-700 dark:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Secondary Dropdown Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label htmlFor="uvora-search-type" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Content Type
            </label>
            <select
              id="uvora-search-type"
              value={contentType}
              onChange={(e) => setContentType(e.target.value as 'all' | ContentType)}
              className="w-full min-h-[40px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-xs text-[#0A1124] dark:text-white"
            >
              {CONTENT_TYPE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-white dark:bg-[#0D1324]">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="uvora-search-category" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Category
            </label>
            <select
              id="uvora-search-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full min-h-[40px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-xs text-[#0A1124] dark:text-white"
            >
              <option value="all" className="bg-white dark:bg-[#0D1324]">All Categories</option>
              {results.availableCategories.map((cat) => (
                <option key={cat} value={cat} className="bg-white dark:bg-[#0D1324]">
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="uvora-search-avail" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Availability
            </label>
            <select
              id="uvora-search-avail"
              value={availability}
              onChange={(e) => setAvailability(e.target.value as 'all' | AvailabilityStatus)}
              className="w-full min-h-[40px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-xs text-[#0A1124] dark:text-white"
            >
              {AVAILABILITY_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-white dark:bg-[#0D1324]">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </SurfaceCard>

      {/* Suggestions & Recent Searches when query is empty */}
      {!query.trim() && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SurfaceCard variant="solid" className="p-4 space-y-2.5">
            <h2 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Topic Suggestions (from catalog)
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setQuery(tag);
                    recordSearch(tag);
                  }}
                  className="min-h-[36px] px-3 rounded-xl surface-subtle surface-interactive text-xs font-medium text-[#0A1124] dark:text-slate-200 cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>
          </SurfaceCard>

          <SurfaceCard variant="solid" className="p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Recent Local Searches
              </h2>
              {recentSearches.length > 0 && (
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="text-xs font-medium text-slate-500 hover:text-[#0A1124] dark:hover:text-white cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            {recentSearches.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {settings.saveSearchHistory
                  ? 'Queries you search appear here privately in your browser.'
                  : 'Search history saving is turned off in Settings.'}
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="min-h-[36px] px-3 rounded-xl surface-subtle surface-interactive text-xs font-medium inline-flex items-center gap-1.5 text-[#0A1124] dark:text-slate-200 cursor-pointer"
                  >
                    <Clock className="w-3 h-3 text-slate-400" aria-hidden="true" />
                    <span>{term}</span>
                  </button>
                ))}
              </div>
            )}
          </SurfaceCard>
        </div>
      )}

      {/* Matching Spaces */}
      {query.trim() && results.sections.length > 0 && (
        <section aria-label="Matching Spaces" className="space-y-2.5">
          <h2 className="text-xs font-semibold text-slate-600 dark:text-slate-400">
            Matching Spaces ({results.sections.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {results.sections.map((section) => {
              const visual = SECTION_VISUALS[section.id];
              const Icon = visual.icon;
              return (
                <SurfaceCard key={section.id} variant="solid" className="p-4">
                  <Link to={getSpacePath(section.id)} className="flex items-center justify-between gap-3 group">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${visual.iconBg}`}>
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-sm font-bold text-[#0A1124] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-cyan-300">
                          {section.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {section.tagline}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  </Link>
                </SurfaceCard>
              );
            })}
          </div>
        </section>
      )}

      {/* Ranked Entry Results */}
      <section aria-label="Search results" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
            {allEntries.length} {allEntries.length === 1 ? 'matching entry' : 'matching entries'}
          </h2>
          {(query || scope !== 'all' || contentType !== 'all' || category !== 'all' || availability !== 'all') && (
            <button
              type="button"
              onClick={resetSearch}
              className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline cursor-pointer"
            >
              Reset all filters
            </button>
          )}
        </div>

        {rankedEntries.length === 0 ? (
          <EmptyState
            title="No entries matched your criteria"
            description="Try removing one of the active filters or searching with a broader term like json, units, contrast, study, or tokens."
            actionLabel="Reset All Filters"
            onAction={resetSearch}
          />
        ) : (
          <div className="space-y-2.5">
            {rankedEntries.map(({ entry, matchReasons }) => {
              const space = getSectionById(entry.spaceId);
              const visual = SECTION_VISUALS[entry.spaceId];
              return (
                <SurfaceCard key={entry.id} variant="solid" className="p-4 sm:p-5">
                  <Link
                    to={getEntryPath(entry)}
                    onClick={() => {
                      if (query.trim()) recordSearch(query.trim());
                    }}
                    className="flex items-start justify-between gap-4 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-lg"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap text-xs text-slate-500 dark:text-slate-400">
                        <span className={`font-semibold ${visual.accentText}`}>{space.title}</span>
                        <span aria-hidden="true">·</span>
                        <span>{entry.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{entry.updatedLabel}</span>
                        {matchReasons.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#2563EB] dark:text-cyan-300">
                              Matched: {matchReasons.slice(0, 2).join(', ')}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-base sm:text-lg font-bold text-[#0A1124] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 transition-colors">
                        {entry.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                        {entry.summary}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" aria-hidden="true" />
                  </Link>
                </SurfaceCard>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
