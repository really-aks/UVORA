import { ArrowRight, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { MetaLine } from '../../components/knowledge/KnowledgeShared';
import { HOW_TO_CLUSTERS, HOW_TO_GUIDES } from '../../data/knowledge';
import type { HowToCluster, HowToDifficulty } from '../../types/knowledge';

export default function HowToIndexPage() {
  const [cluster, setCluster] = useState<'all' | HowToCluster>('all');
  const [difficulty, setDifficulty] = useState<'all' | HowToDifficulty>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HOW_TO_GUIDES.filter((g) => {
      if (cluster !== 'all' && g.cluster !== cluster) return false;
      if (difficulty !== 'all' && g.difficulty !== difficulty) return false;
      if (!q) return true;
      return `${g.title} ${g.shortAnswer} ${g.cluster} ${g.tags.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [cluster, difficulty, query]);

  return (
    <div className="w-full space-y-10 pb-12">
      {/* Warm Amber / Bronze tutorial world */}
      <header className="border-b border-slate-200 dark:border-slate-800 pb-6 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-amber-800 dark:text-amber-300">
          How-To Library · {HOW_TO_GUIDES.length} Original Practical Guides
        </p>
        <div className="max-w-2xl space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
            Step-by-Step Guides for Real File, Web & AI Tasks
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Clear, tested walkthroughs written for people who want the direct answer first, followed by actionable steps, privacy notes, and troubleshooting — connected directly to UVORA’s local File Studio tools.
          </p>
        </div>
      </header>

      {/* Search & Filters */}
      <section aria-label="Filter How-To guides" className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-8 relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tutorials (e.g. PDF, SHA-256, CSV, WebP, AI)…"
              aria-label="Search How-To guides"
              className="w-full min-h-[44px] pl-10 pr-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-600 dark:focus:ring-amber-400"
            />
          </div>
          <div className="md:col-span-4">
            <select
              aria-label="Filter by difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'all' | HowToDifficulty)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-600 dark:focus:ring-amber-400"
            >
              <option value="all">All levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Guide topic clusters"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={cluster === 'all'}
            onClick={() => setCluster('all')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
              cluster === 'all'
                ? 'bg-amber-700 dark:bg-amber-400 text-white dark:text-slate-950 border-amber-700 dark:border-amber-400'
                : 'bg-transparent text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-amber-600/50 dark:hover:border-amber-400/50'
            }`}
          >
            All clusters
          </button>
          {HOW_TO_CLUSTERS.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={cluster === c}
              onClick={() => setCluster(c)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                cluster === c
                  ? 'bg-amber-700 dark:bg-amber-400 text-white dark:text-slate-950 border-amber-700 dark:border-amber-400'
                  : 'bg-transparent text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-amber-600/50 dark:hover:border-amber-400/50'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </section>

      {/* Editorial Guide List */}
      <section aria-label="How-To tutorials">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              No matching tutorials
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Try a broader keyword or clear the cluster/difficulty filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setCluster('all');
                setDifficulty('all');
                setQuery('');
              }}
              className="min-h-[40px] px-4 rounded-lg bg-amber-700 dark:bg-amber-400 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
            {filtered.map((guide) => (
              <article
                key={guide.id}
                className="py-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
              >
                <div className="lg:col-span-3 space-y-1">
                  <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                    {guide.cluster}
                  </p>
                  <MetaLine
                    items={[guide.difficulty, `${guide.estimatedMinutes} min`, `${guide.steps.length} steps`]}
                  />
                </div>
                <div className="lg:col-span-7 space-y-2">
                  <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white leading-snug">
                    <Link
                      to={`/how-to/${guide.slug}`}
                      className="hover:text-amber-800 dark:hover:text-amber-300 transition-colors"
                    >
                      {guide.title}
                    </Link>
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-prose">
                    {guide.shortAnswer}
                  </p>
                </div>
                <div className="lg:col-span-2 lg:flex lg:justify-end">
                  <Link
                    to={`/how-to/${guide.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-800 dark:text-amber-300 hover:underline underline-offset-4"
                  >
                    <span>Read guide</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
