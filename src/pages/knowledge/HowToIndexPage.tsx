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
    <div className="w-full space-y-8 pb-12">
      {/* Top-Lit Tutorial Publication Header */}
      <header className="rounded-[22px] glass-lit uv-specular-top p-5 sm:p-7 space-y-3">
        <p className="uv-spec-label text-[#15803D] dark:text-[#4ADE80]">
          How-To Library · {HOW_TO_GUIDES.length} Original Practical Guides
        </p>
        <div className="max-w-3xl space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0B1120] dark:text-white leading-[1.06] text-balance">
            Step-by-step guides for real file, web, and AI tasks.
          </h1>
          <p className="text-sm sm:text-[15px] text-[#46536B] dark:text-[#94A3B8] leading-relaxed max-w-[62ch]">
            Direct answers first, followed by actionable checklists, privacy notes, and troubleshooting — connected straight to UVORA’s local File Studio tools.
          </p>
        </div>
      </header>

      {/* Glass Filter Toolbar */}
      <section aria-label="Filter How-To guides" className="rounded-[18px] glass-frosted p-3 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="md:col-span-8 relative">
            <Search
              className="w-4 h-4 text-[#525D70] dark:text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tutorials (PDF, SHA-256, CSV, WebP, AI)…"
              aria-label="Search How-To guides"
              className="w-full min-h-[42px] pl-10 pr-3 rounded-[12px] bg-white/55 dark:bg-white/[0.04] border border-[#0B1120]/10 dark:border-white/10 text-sm text-[#0B1120] dark:text-white placeholder:text-[#525D70] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#15803D] dark:focus:ring-[#4ADE80]"
            />
          </div>
          <div className="md:col-span-4">
            <select
              aria-label="Filter by difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'all' | HowToDifficulty)}
              className="w-full min-h-[42px] px-3.5 rounded-[12px] bg-white/55 dark:bg-white/[0.04] border border-[#0B1120]/10 dark:border-white/10 text-xs font-medium text-[#0B1120] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#15803D] dark:focus:ring-[#4ADE80]"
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
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={cluster === 'all'}
            onClick={() => setCluster('all')}
            className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
              cluster === 'all'
                ? 'bg-[#15803D] dark:bg-[#4ADE80] text-white dark:text-[#05070C] border-transparent'
                : 'bg-white/40 dark:bg-white/[0.04] text-[#394150] dark:text-[#CBD5E1] border-[#0B1120]/8 dark:border-white/8 hover:bg-white/70 dark:hover:bg-white/[0.08]'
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
              className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                cluster === c
                  ? 'bg-[#15803D] dark:bg-[#4ADE80] text-white dark:text-[#05070C] border-transparent'
                  : 'bg-white/40 dark:bg-white/[0.04] text-[#394150] dark:text-[#CBD5E1] border-[#0B1120]/8 dark:border-white/8 hover:bg-white/70 dark:hover:bg-white/[0.08]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </section>

      {/* Glass Numbered Editorial Tutorial Index */}
      <section aria-label="How-To tutorials">
        {filtered.length === 0 ? (
          <div className="rounded-[20px] glass-frosted p-10 text-center space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0B1120] dark:text-white">
              No matching tutorials
            </h2>
            <p className="text-sm text-[#46536B] dark:text-[#94A3B8]">
              Try a broader keyword or clear the cluster/difficulty filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setCluster('all');
                setDifficulty('all');
                setQuery('');
              }}
              className="min-h-[42px] px-5 rounded-full bg-[#15803D] dark:bg-[#4ADE80] text-white dark:text-[#05070C] text-xs font-semibold cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="rounded-[22px] glass-frosted overflow-hidden divide-y divide-[#0B1120]/8 dark:divide-white/8">
            {filtered.map((guide, index) => (
              <article
                key={guide.id}
                className="group p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start hover:bg-white/40 dark:hover:bg-white/[0.03] transition-colors"
              >
                <div className="lg:col-span-3 flex items-baseline gap-3">
                  <span className="font-mono text-xs tabular-nums text-[#64748B] shrink-0">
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
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B1120] dark:text-white leading-snug">
                    <Link
                      to={`/how-to/${guide.slug}`}
                      className="group-hover:text-[#15803D] dark:group-hover:text-[#4ADE80] transition-colors"
                    >
                      {guide.title}
                    </Link>
                  </h2>
                  <p className="text-sm text-[#46536B] dark:text-[#94A3B8] leading-relaxed max-w-[64ch]">
                    {guide.shortAnswer}
                  </p>
                </div>
                <div className="lg:col-span-2 lg:flex lg:justify-end lg:pt-1">
                  <Link
                    to={`/how-to/${guide.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] dark:text-[#4ADE80] uv-hairline-link"
                  >
                    <span>Read</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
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
