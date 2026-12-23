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
    <div className="w-full space-y-10 pb-14">
      {/* Open Practical Field-Manual Masthead */}
      <header className="pt-2 pb-8 border-b border-[#141821]/[0.12] dark:border-white/[0.11] space-y-3.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[#15803D] dark:text-[#4ADE80]">
            How-To Library
          </span>
          <span aria-hidden="true" className="text-[#586071]/50 dark:text-white/25">
            /
          </span>
          <span className="font-mono text-[11px] tabular-nums text-[#586071] dark:text-[#8D97A7]">
            {HOW_TO_GUIDES.length} practical manuals
          </span>
        </div>
        <div className="max-w-3xl space-y-2.5">
          <h1 className="font-display text-[clamp(2rem,4vw,3.1rem)] font-bold tracking-[-0.032em] text-[#141821] dark:text-[#F2F4F7] leading-[1.06] text-balance">
            Step-by-step guides for real file, web, and software tasks.
          </h1>
          <p className="text-[15.5px] text-[#4C5565] dark:text-[#9AA5B6] leading-[1.65] max-w-[62ch]">
            Direct answers first, followed by actionable checklists, privacy notes, and troubleshooting — connected straight to UVORA’s local File Studio tools.
          </p>
        </div>
      </header>

      {/* Hairline Filter Bar */}
      <section aria-label="Filter How-To guides" className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-9 relative">
            <Search
              className="w-4 h-4 text-[#586071] dark:text-[#8D97A7] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tutorials (PDF, SHA-256, CSV, WebP, AI)…"
              aria-label="Search How-To guides"
              className="w-full min-h-[42px] pl-10 pr-3 rounded-[8px] bg-white dark:bg-[#121620] border border-[#141821]/14 dark:border-white/14 text-base sm:text-sm text-[#141821] dark:text-[#F2F4F7] placeholder:text-[#6B7384] dark:placeholder:text-[#7E8799] focus:outline-none focus:border-[#15803D] dark:focus:border-[#4ADE80] focus:ring-2 focus:ring-[#15803D]/15"
            />
          </div>
          <div className="md:col-span-3">
            <select
              aria-label="Filter by difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'all' | HowToDifficulty)}
              className="w-full min-h-[42px] px-3.5 rounded-[8px] bg-white dark:bg-[#121620] border border-[#141821]/14 dark:border-white/14 text-base sm:text-sm font-medium text-[#141821] dark:text-[#F2F4F7] focus:outline-none focus:border-[#15803D] dark:focus:border-[#4ADE80]"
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
          className="flex items-center gap-5 border-b border-[#141821]/[0.1] dark:border-white/[0.1] overflow-x-auto no-scrollbar"
        >
          {[
            { value: 'all' as const, label: 'All clusters', count: HOW_TO_GUIDES.length },
            ...HOW_TO_CLUSTERS.map((c) => ({
              value: c,
              label: c,
              count: HOW_TO_GUIDES.filter((g) => g.cluster === c).length,
            })),
          ].map((opt) => {
            const active = cluster === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCluster(opt.value)}
                className={`relative pb-3 inline-flex items-center gap-1.5 text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'text-[#15803D] dark:text-[#4ADE80] font-semibold'
                    : 'text-[#586071] dark:text-[#939CAD] hover:text-[#141821] dark:hover:text-white font-medium'
                }`}
              >
                <span>{opt.label}</span>
                <span className="font-mono text-[10.5px] tabular-nums opacity-70">
                  {opt.count}
                </span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#15803D] dark:bg-[#4ADE80]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Numbered Hairline Tutorial Index */}
      <section aria-label="How-To tutorials">
        {filtered.length === 0 ? (
          <div className="border-t border-b border-[#141821]/[0.1] dark:border-white/[0.1] py-14 text-center space-y-3">
            <h2 className="font-display text-lg font-bold text-[#141821] dark:text-[#F2F4F7]">
              No matching tutorials
            </h2>
            <p className="text-sm text-[#4C5565] dark:text-[#9AA5B6]">
              Try a broader keyword or clear the cluster/difficulty filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setCluster('all');
                setDifficulty('all');
                setQuery('');
              }}
              className="min-h-[40px] px-5 rounded-[8px] bg-[#15803D] dark:bg-[#4ADE80] text-white dark:text-[#052E16] text-xs font-semibold cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <ol className="divide-y divide-[#141821]/[0.1] dark:divide-white/[0.1] border-b border-[#141821]/[0.1] dark:border-white/[0.1]">
            {filtered.map((guide, index) => (
              <li
                key={guide.id}
                className="group py-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-baseline hover:bg-[#141821]/[0.02] dark:hover:bg-white/[0.02] -mx-3 px-3 rounded-[8px] transition-colors"
              >
                <div className="lg:col-span-3 flex items-baseline gap-3">
                  <span className="font-mono text-xs font-medium tabular-nums text-[#15803D] dark:text-[#4ADE80] shrink-0">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[#15803D] dark:text-[#4ADE80]">
                      {guide.cluster}
                    </p>
                    <MetaLine
                      items={[guide.difficulty, `${guide.estimatedMinutes} min`, `${guide.steps.length} steps`]}
                    />
                  </div>
                </div>
                <div className="lg:col-span-7 space-y-1.5">
                  <h2 className="font-display text-xl sm:text-[1.45rem] font-bold text-[#141821] dark:text-[#F2F4F7] leading-snug">
                    <Link
                      to={`/how-to/${guide.slug}`}
                      className="group-hover:text-[#15803D] dark:group-hover:text-[#4ADE80] transition-colors"
                    >
                      {guide.title}
                    </Link>
                  </h2>
                  <p className="text-sm text-[#4C5565] dark:text-[#9AA5B6] leading-relaxed max-w-[64ch]">
                    {guide.shortAnswer}
                  </p>
                </div>
                <div className="lg:col-span-2 lg:flex lg:justify-end">
                  <Link
                    to={`/how-to/${guide.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] dark:text-[#4ADE80] uv-hairline-link"
                  >
                    <span>Read</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
