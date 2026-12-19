import { ArrowRight, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { MetaLine } from '../components/knowledge/KnowledgeShared';
import { searchKnowledgeEcosystem } from '../data/knowledge';
import type { KnowledgeItemKind } from '../types/knowledge';

const KIND_FILTERS: Array<{ id: 'all' | KnowledgeItemKind; label: string }> = [
  { id: 'all', label: 'All results' },
  { id: 'studio-tool', label: 'File Studio' },
  { id: 'discover-tool', label: 'Discover' },
  { id: 'how-to', label: 'How-To' },
  { id: 'tech', label: 'Tech' },
  { id: 'explainer', label: 'Explainers' },
];

const KIND_LABELS: Record<KnowledgeItemKind, { label: string; colorClass: string }> = {
  'studio-tool': {
    label: 'File Studio Tool',
    colorClass: 'text-blue-700 dark:text-cyan-300',
  },
  'discover-tool': {
    label: 'Discover Directory',
    colorClass: 'text-teal-700 dark:text-teal-300',
  },
  'how-to': {
    label: 'How-To Guide',
    colorClass: 'text-amber-800 dark:text-amber-300',
  },
  tech: {
    label: 'Tech Briefing',
    colorClass: 'text-indigo-700 dark:text-violet-300',
  },
  explainer: {
    label: 'Explainer',
    colorClass: 'text-emerald-800 dark:text-emerald-300',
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
    <div className="w-full max-w-4xl space-y-8 pb-12">
      <header className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-700 dark:text-cyan-300">
          Unified Search
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
          Search Everything on UVORA
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          One instant client-side search across all 17 File Studio tools, 30 Discover directory profiles, 11 How-To guides, 6 Tech briefings, and 7 Explainers.
        </p>
      </header>

      <section aria-label="Search controls" className="space-y-4">
        <div className="relative">
          <Search
            className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools, formats, tutorials, tech briefings, or concepts…"
            aria-label="Search all UVORA sections"
            className="w-full min-h-[50px] pl-12 pr-11 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-base text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 dark:focus:ring-cyan-400"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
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
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                  active
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white'
                    : 'bg-transparent text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                }`}
              >
                {f.label} ({count})
              </button>
            );
          })}
        </div>

        {!query.trim() && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Try:</span>
            {QUICK_TERMS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(term)}
                className="font-medium text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-cyan-300 hover:underline underline-offset-4 cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Search results" className="space-y-3">
        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
          {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
          {query.trim() ? ` for “${query.trim()}”` : ''}
        </p>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              No results matched “{query.trim()}”
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Try a broader term or switch the section filter back to All results.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setKind('all');
              }}
              className="min-h-[40px] px-4 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
            >
              Reset search
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
            {filtered.map((item) => {
              const style = KIND_LABELS[item.kind];
              return (
                <li key={item.id}>
                  <Link
                    to={item.path}
                    className="group py-4 flex items-start justify-between gap-4 hover:bg-slate-100/60 dark:hover:bg-slate-900/40 -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span className={`font-semibold ${style.colorClass}`}>
                          {style.label}
                        </span>
                        <MetaLine items={[item.categoryLabel, item.meta]} />
                      </div>
                      <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white group-hover:underline underline-offset-4">
                        {item.title}
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2 max-w-prose">
                        {item.summary}
                      </p>
                    </div>
                    <ArrowRight
                      className="w-4 h-4 shrink-0 mt-1 text-slate-400 group-hover:text-slate-950 dark:group-hover:text-white"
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
