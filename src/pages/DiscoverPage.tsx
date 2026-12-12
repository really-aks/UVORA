import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { usePageContextualAction } from '../app/providers/ContextualActionContext';
import { useLibrary } from '../app/providers/LibraryContext';
import { GlassCard } from '../components/ui/GlassCard';
import { SafeImage } from '../components/ui/SafeImage';
import { EmptyState } from '../components/ui/StateDisplay';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { SECTION_VISUALS } from '../components/ui/UvoraBrand';
import {
  CURATED_COLLECTIONS,
  EDITORIAL_HIGHLIGHTS,
  PLATFORM_ENTRIES,
  SEARCH_SCOPES,
  getEntryById,
  getEntryPath,
  getSectionById,
  getSpacePath,
} from '../data/platformData';
import { getContentDerivedSuggestions } from '../lib/search/searchEngine';
import type { ContentEntry, CoreSpaceId } from '../types/content';

type DiscoverSort = 'featured' | 'alpha' | 'space';

export default function DiscoverPage() {
  const { isSaved, toggleSaved } = useLibrary();
  const [spaceFilter, setSpaceFilter] = useState<'all' | CoreSpaceId>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<DiscoverSort>('featured');

  const filterSectionRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const jumpToFilters = useCallback(() => {
    filterSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    searchInputRef.current?.focus({ preventScroll: true });
  }, []);

  usePageContextualAction({
    id: 'discover-filters',
    icon: SlidersHorizontal,
    label: 'Filter Discover catalog',
    onAction: jumpToFilters,
    isActive:
      spaceFilter !== 'all' ||
      categoryFilter !== 'all' ||
      Boolean(activeTag) ||
      Boolean(query.trim()),
  });

  const popularCatalogTags = useMemo(() => getContentDerivedSuggestions(10), []);

  const availableCategories = useMemo(() => {
    const scoped =
      spaceFilter === 'all'
        ? PLATFORM_ENTRIES
        : PLATFORM_ENTRIES.filter((entry) => entry.spaceId === spaceFilter);
    return Array.from(new Set(scoped.map((e) => e.category))).sort((a, b) =>
      a.localeCompare(b)
    );
  }, [spaceFilter]);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = PLATFORM_ENTRIES.filter((entry) => {
      if (spaceFilter !== 'all' && entry.spaceId !== spaceFilter) return false;
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
      if (
        activeTag &&
        !entry.tags.some((t) => t.toLowerCase() === activeTag.toLowerCase())
      ) {
        return false;
      }
      if (!q) return true;
      return `${entry.title} ${entry.summary} ${entry.category} ${entry.tags.join(' ')}`
        .toLowerCase()
        .includes(q);
    });

    if (sortBy === 'alpha') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === 'space') {
      return [...list].sort(
        (a, b) => a.spaceId.localeCompare(b.spaceId) || a.title.localeCompare(b.title)
      );
    }
    return list;
  }, [spaceFilter, categoryFilter, activeTag, query, sortBy]);

  const resetFilters = () => {
    setSpaceFilter('all');
    setCategoryFilter('all');
    setActiveTag(null);
    setQuery('');
    setSortBy('featured');
  };

  return (
    <div className="w-full space-y-8">
      {/* Editorial Header */}
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider uv-accent-text">
          Editorial Discovery · {PLATFORM_ENTRIES.length} entries across 6 Spaces
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
          Discover
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Browse outcome-driven workflows, editorial highlights, and the full searchable UVORA catalog across every Space.
        </p>
      </div>

      {/* 1. Editorial Highlights with Bespoke Midnight Aurora Visuals */}
      <section aria-labelledby="discover-featured-heading" className="space-y-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="discover-featured-heading"
            className="font-display text-lg font-bold text-[#0A1124] dark:text-white"
          >
            Editorial Highlights
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Featured across Spaces
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {EDITORIAL_HIGHLIGHTS.map((item) => (
            <GlassCard
              key={item.id}
              material="frosted"
              interactive
              className="rounded-[24px] group flex flex-col overflow-hidden"
            >
              <Link
                to={getSpacePath(item.primarySection)}
                className="flex-1 flex flex-col rounded-[24px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6]"
              >
                <div className="aspect-[16/9] w-full overflow-hidden bg-[#070B16]">
                  <SafeImage
                    src={item.image}
                    alt={item.imageAlt}
                    fallbackTitle={item.eyebrow}
                    subtleDarkScrim
                    containerClassName="relative w-full h-full"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider uv-accent-text">
                      {item.eyebrow}
                    </p>
                    <h3 className="mt-1 font-display text-sm sm:text-base font-bold text-[#0A1124] dark:text-white leading-snug">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                      {item.description}
                    </p>
                  </div>
                </div>
              </Link>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* 2. Curated Outcome Workflows */}
      <section aria-labelledby="discover-collections-heading" className="space-y-3.5">
        <h2
          id="discover-collections-heading"
          className="font-display text-lg font-bold text-[#0A1124] dark:text-white"
        >
          Curated Outcome Workflows
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CURATED_COLLECTIONS.map((col) => {
            const entries = col.entryIds
              .map((id) => getEntryById(id))
              .filter((e): e is ContentEntry => Boolean(e));
            return (
              <SurfaceCard key={col.id} variant="solid" className="p-5 space-y-3.5">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold uv-accent-text">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {col.eyebrow} · {entries.length} linked entries
                    </span>
                  </p>
                  <h3 className="mt-1 font-display text-base sm:text-lg font-bold text-[#0A1124] dark:text-white">
                    {col.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {col.description}
                  </p>
                </div>

                <ul className="divide-y divide-slate-900/8 dark:divide-white/8 border-t border-slate-900/8 dark:border-white/8">
                  {entries.map((entry) => {
                    const space = getSectionById(entry.spaceId);
                    return (
                      <li key={entry.id}>
                        <Link
                          to={getEntryPath(entry)}
                          className="min-h-[44px] py-2.5 flex items-center justify-between gap-2 text-xs hover:text-[var(--uvora-accent)] transition-colors"
                        >
                          <span className="font-medium text-[#0A1124] dark:text-slate-100 truncate">
                            {entry.title}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400 shrink-0">
                            {space.title}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </SurfaceCard>
            );
          })}
        </div>
      </section>

      {/* 3. Full Catalog Browser */}
      <section
        ref={filterSectionRef}
        aria-labelledby="discover-browse-heading"
        className="space-y-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="discover-browse-heading"
            className="font-display text-lg font-bold text-[#0A1124] dark:text-white"
          >
            Browse Complete Catalog
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            Showing {filteredEntries.length} of {PLATFORM_ENTRIES.length}
          </span>
        </div>

        <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-3.5">
          <div
            role="tablist"
            aria-label="Filter by Space"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
          >
            {SEARCH_SCOPES.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={spaceFilter === item.id}
                onClick={() => {
                  setSpaceFilter(item.id);
                  setCategoryFilter('all');
                }}
                className={`min-h-[38px] px-3.5 py-1 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  spaceFilter === item.id
                    ? 'uv-accent-bg'
                    : 'surface-subtle text-slate-700 dark:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-6 relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by title, file format, tag, or topic…"
                aria-label="Filter Discover entries"
                className="w-full min-h-[42px] pl-10 pr-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              />
            </div>

            <div className="sm:col-span-3">
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-xs text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              >
                <option value="all" className="bg-white dark:bg-[#0D1324]">
                  All Categories
                </option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat} className="bg-white dark:bg-[#0D1324]">
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <select
                aria-label="Sort entries"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as DiscoverSort)}
                className="w-full min-h-[42px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-xs text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              >
                <option value="featured" className="bg-white dark:bg-[#0D1324]">
                  Editorially Featured
                </option>
                <option value="alpha" className="bg-white dark:bg-[#0D1324]">
                  Alphabetical (A–Z)
                </option>
                <option value="space" className="bg-white dark:bg-[#0D1324]">
                  Group by Space
                </option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap pt-1">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
              Tags:
            </span>
            {popularCatalogTags.map((tag) => {
              const selected = activeTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveTag(selected ? null : tag)}
                  className={`min-h-[32px] px-2.5 rounded-lg font-mono text-[11px] cursor-pointer transition-colors ${
                    selected
                      ? 'uv-accent-bg font-semibold'
                      : 'surface-subtle text-slate-600 dark:text-slate-300 hover:text-[#0A1124] dark:hover:text-white'
                  }`}
                >
                  #{tag}
                </button>
              );
            })}
            {(spaceFilter !== 'all' || categoryFilter !== 'all' || activeTag || query) && (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[32px] px-2 text-xs font-semibold uv-accent-text hover:underline cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>
        </SurfaceCard>

        {filteredEntries.length === 0 ? (
          <EmptyState
            title="No entries match these filters"
            description="Reset your Space, category, tag, or keyword filter to browse the complete UVORA catalog."
            actionLabel="Reset All Filters"
            onAction={resetFilters}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredEntries.map((entry) => {
              const space = getSectionById(entry.spaceId);
              const visual = SECTION_VISUALS[entry.spaceId];
              const saved = isSaved(entry.id);
              return (
                <SurfaceCard
                  key={entry.id}
                  variant="solid"
                  interactive
                  className="p-5 flex flex-col justify-between gap-3.5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <span className={`font-semibold ${visual.accentText}`}>
                          {space.title}
                        </span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span>{entry.category}</span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span>{entry.readingTime}</span>
                      </p>

                      <button
                        type="button"
                        aria-label={
                          saved
                            ? `Remove ${entry.title} from Library`
                            : `Save ${entry.title} to Library`
                        }
                        aria-pressed={saved}
                        onClick={() => toggleSaved(entry.id)}
                        className="min-h-[36px] min-w-[36px] -mt-1 -mr-1 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/8 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
                      >
                        {saved ? (
                          <BookmarkCheck className="w-4 h-4 uv-accent-text" aria-hidden="true" />
                        ) : (
                          <Bookmark className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    <Link
                      to={getEntryPath(entry)}
                      className="mt-1.5 block font-display text-base font-bold text-[#0A1124] dark:text-white hover:text-[var(--uvora-accent)] transition-colors"
                    >
                      {entry.title}
                    </Link>
                    <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                      {entry.summary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-900/8 dark:border-white/10 flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      {entry.updatedLabel}
                    </span>
                    <Link
                      to={getEntryPath(entry)}
                      className="font-semibold uv-accent-text inline-flex items-center gap-1 hover:underline"
                    >
                      <span>{entry.contentType === 'tool' ? 'Launch Tool' : 'Open'}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </SurfaceCard>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
