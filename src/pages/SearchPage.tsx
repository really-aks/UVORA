import { ArrowRight, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { MetaLine } from '../components/knowledge/KnowledgeShared';
import { searchKnowledgeEcosystem } from '../data/knowledge';
import type { KnowledgeItemKind } from '../types/knowledge';

const KIND_FILTERS: Array<{
  id: 'all' | KnowledgeItemKind;
  label: string;
  activeClass: string;
}> = [
  {
    id: 'all',
    label: 'All',
    activeClass: 'bg-[#0F141E] dark:bg-white text-white dark:text-[#090B10] border-[#0F141E] dark:border-white',
  },
  {
    id: 'studio-tool',
    label: 'File Studio',
    activeClass: 'bg-[#0F766E] dark:bg-[#2DD4BF] text-white dark:text-[#090B10] border-[#0F766E] dark:border-[#2DD4BF]',
  },
  {
    id: 'discover-tool',
    label: 'Discover',
    activeClass: 'bg-[#B45309] dark:bg-[#FBBF24] text-white dark:text-[#090B10] border-[#B45309] dark:border-[#FBBF24]',
  },
  {
    id: 'how-to',
    label: 'How-To',
    activeClass: 'bg-[#15803D] dark:bg-[#4ADE80] text-white dark:text-[#090B10] border-[#15803D] dark:border-[#4ADE80]',
  },
  {
    id: 'tech',
    label: 'Tech',
    activeClass: 'bg-[#C23B2B] dark:bg-[#FB8072] text-white dark:text-[#090B10] border-[#C23B2B] dark:border-[#FB8072]',
  },
  {
    id: 'explainer',
    label: 'Explainers',
    activeClass: 'bg-[#3730A3] dark:bg-[#A5B4FC] text-white dark:text-[#090B10] border-[#3730A3] dark:border-[#A5B4FC]',
  },
];

const KIND_LABELS: Record<KnowledgeItemKind, { label: string; colorClass: string }> = {
  'studio-tool': {
    label: 'File Studio',
    colorClass: 'text-[#0F766E] dark:text-[#2DD4BF]',
  },
  'discover-tool': {
    label: 'Discover',
    colorClass: 'text-[#B45309] dark:text-[#FBBF24]',
  },
  'how-to': {
    label: 'How-To',
    colorClass: 'text-[#15803D] dark:text-[#4ADE80]',
  },
  tech: {
    label: 'Tech',
    colorClass: 'text-[#C23B2B] dark:text-[#FB8072]',
  },
  explainer: {
    label: 'Explainer',
    colorClass: 'text-[#3730A3] dark:text-[#A5B4FC]',
  },
};

const QUICK_TERMS = ['pdf', 'csv', 'privacy', 'passkeys', 'json', 'webp', 'open source', 'sha-256'];

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const initialKind = (searchParams.get('type') as 'all' | KnowledgeItemKind) || 'all';

  const [query, setQuery] = useState(initialQuery);
  const [kind, setKind] = useState<'all' | KnowledgeItemKind>(
    KIND_FILTERS.some((f) => f.id === initialKind) ? initialKind : 'all'
  );

  useEffect(() => {
    const next = new URLSearchParams();
    if (query.trim()) next.set('q', query.trim());
    if (kind !== 'all') next.set('type', kind);
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [query, kind, searchParams, setSearchParams]);

  const allMatches = useMemo(() => searchKnowledgeEcosystem(query), [query]);

  const filtered = useMemo(
    () => (kind === 'all' ? allMatches : allMatches.filter((item) => item.kind === kind)),
    [allMatches, kind]
  );

  const countsByKind = useMemo(() => {
    const map: Record<string, number> = { all: allMatches.length };
    for (const item of allMatches) {
      map[item.kind] = (map[item.kind] ?? 0) + 1;
    }
    return map;
  }, [allMatches]);

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 pb-12">
      <header className="space-y-2 pb-5 border-b border-[#0F141E]/12 dark:border-[#F4F6F9]/12">
        <p className="text-xs font-semibold text-[#6D28D9] dark:text-[#A78BFA]">
          Universal Index
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0F141E] dark:text-white">
          Search UVORA
        </h1>
        <p className="text-sm text-[#5B6475] dark:text-[#8D97A8]">
          Instant client-side index across File Studio tools, Discover profiles, How-To guides, Tech briefings, and Explainers.
        </p>
      </header>

      <section aria-label="Search controls" className="space-y-4">
        <div className="relative">
          <Search
            className="w-5 h-5 text-[#5B6475] dark:text-[#8D97A8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools, formats, tutorials, tech briefings, or concepts…"
            aria-label="Search all UVORA sections"
            className="w-full min-h-[52px] pl-12 pr-12 rounded-[10px] bg-white dark:bg-[#11151D] border border-[#0F141E]/16 dark:border-[#F4F6F9]/16 text-base text-[#0F141E] dark:text-white placeholder:text-[#5B6475] dark:placeholder:text-[#8D97A8] focus:outline-none focus:ring-2 focus:ring-[#6D28D9] dark:focus:ring-[#A78BFA]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[38px] min-w-[38px] rounded-[8px] flex items-center justify-center text-[#5B6475] hover:text-[#0F141E] dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Filter results by section"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        >
          {KIND_FILTERS.map((f) => {
            const active = kind === f.id;
            const count = countsByKind[f.id] ?? 0;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setKind(f.id)}
                className={`min-h-[36px] px-3.5 rounded-[8px] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors tabular-nums ${
                  active
                    ? f.activeClass
                    : 'bg-transparent text-[#394150] dark:text-[#CBD2DE] border-[#0F141E]/12 dark:border-[#F4F6F9]/12 hover:border-[#0F141E]/30 dark:hover:border-[#F4F6F9]/30'
                }`}
              >
                {f.label} ({count})
              </button>
            );
          })}
        </div>

        {!query.trim() && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#5B6475] dark:text-[#8D97A8]">
            <span>Suggested:</span>
            {QUICK_TERMS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(term)}
                className="font-medium text-[#0F141E] dark:text-[#F4F6F9] hover:text-[#6D28D9] dark:hover:text-[#A78BFA] uv-hairline-link cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Search results" className="space-y-3">
        <p className="text-xs font-mono tabular-nums text-[#5B6475] dark:text-[#8D97A8]">
          {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
          {query.trim() ? ` for “${query.trim()}”` : ''}
        </p>

        {filtered.length === 0 ? (
          <div className="rounded-[12px] border border-[#0F141E]/12 dark:border-[#F4F6F9]/12 bg-white dark:bg-[#11151D] p-10 text-center space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0F141E] dark:text-white">
              No results matched “{query.trim()}”
            </h2>
            <p className="text-sm text-[#5B6475] dark:text-[#8D97A8]">
              Try a broader term or switch the section filter back to All.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setKind('all');
              }}
              className="min-h-[40px] px-4 rounded-[8px] bg-[#0F141E] dark:bg-white text-white dark:text-[#090B10] text-xs font-semibold cursor-pointer"
            >
              Reset search
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#0F141E]/10 dark:divide-[#F4F6F9]/10 border-t border-b border-[#0F141E]/12 dark:border-[#F4F6F9]/12">
            {filtered.map((item) => {
              const style = KIND_LABELS[item.kind];
              return (
                <li key={item.id}>
                  <Link
                    to={item.path}
                    className="group py-4 flex items-start justify-between gap-4 hover:bg-[#0F141E]/[0.025] dark:hover:bg-white/[0.03] -mx-2 px-2 rounded-[8px] transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span className={`font-semibold ${style.colorClass}`}>
                          {style.label}
                        </span>
                        <MetaLine items={[item.categoryLabel, item.meta]} />
                      </div>
                      <h2 className="font-display text-lg font-bold text-[#0F141E] dark:text-white group-hover:underline underline-offset-4">
                        {item.title}
                      </h2>
                      <p className="text-sm text-[#5B6475] dark:text-[#8D97A8] leading-relaxed line-clamp-2 max-w-[65ch]">
                        {item.summary}
                      </p>
                    </div>
                    <ArrowRight
                      className="w-4 h-4 shrink-0 mt-1.5 text-[#5B6475] dark:text-[#8D97A8] group-hover:text-[#0F141E] dark:group-hover:text-white group-hover:translate-x-0.5 transition-all"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
