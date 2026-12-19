import { ArrowRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { MetaLine } from '../../components/knowledge/KnowledgeShared';
import { TECH_ARTICLES, TECH_TOPICS, getAuthorById } from '../../data/knowledge';
import type { TechTopic } from '../../types/knowledge';

export default function TechIndexPage() {
  const [topic, setTopic] = useState<'all' | TechTopic>('all');

  const filtered = useMemo(() => {
    const base = [...TECH_ARTICLES].sort((a, b) =>
      b.publishedAt.localeCompare(a.publishedAt)
    );
    return topic === 'all' ? base : base.filter((a) => a.topic === topic);
  }, [topic]);

  const lead = topic === 'all' ? filtered[0] : undefined;
  const secondary = topic === 'all' ? filtered.slice(1, 3) : [];
  const rest = topic === 'all' ? filtered.slice(3) : filtered;

  return (
    <div className="w-full space-y-10 pb-14">
      {/* Deep Indigo / Violet digital magazine front page */}
      <header className="border-b border-slate-300 dark:border-slate-700 pb-6 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-indigo-700 dark:text-violet-300">
          UVORA Tech · Curated Editorial Briefings
        </p>
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
              Signal Over Noise in Software, Standards & Privacy
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Low-volume, source-linked briefings separating confirmed facts from open questions. No recycled press releases or simulated live tickers.
            </p>
          </div>
          <Link
            to="/editorial-policy"
            className="text-xs font-semibold text-indigo-700 dark:text-violet-300 hover:underline underline-offset-4 shrink-0"
          >
            Editorial standards & corrections
          </Link>
        </div>
      </header>

      {/* Topic navigation */}
      <nav
        aria-label="Filter Tech topics"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
      >
        <button
          type="button"
          onClick={() => setTopic('all')}
          className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
            topic === 'all'
              ? 'bg-indigo-700 dark:bg-violet-400 text-white dark:text-slate-950 border-indigo-700 dark:border-violet-400'
              : 'bg-transparent text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-600/50 dark:hover:border-violet-400/50'
          }`}
        >
          All briefings ({TECH_ARTICLES.length})
        </button>
        {TECH_TOPICS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTopic(t)}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
              topic === t
                ? 'bg-indigo-700 dark:bg-violet-400 text-white dark:text-slate-950 border-indigo-700 dark:border-violet-400'
                : 'bg-transparent text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-600/50 dark:hover:border-violet-400/50'
            }`}
          >
            {t}
          </button>
        ))}
      </nav>

      {/* Tier 1 + Tier 2 Editorial Masthead Layout */}
      {lead && (
        <section
          aria-label="Featured briefings"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 border-b border-slate-200 dark:border-slate-800 pb-10"
        >
          <article className="lg:col-span-7 space-y-4">
            <MetaLine
              items={[lead.topic, lead.articleType, lead.publishedDisplay]}
              className="text-indigo-700 dark:text-violet-300"
            />
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white leading-[1.14]">
              <Link
                to={`/tech/${lead.slug}`}
                className="hover:text-indigo-700 dark:hover:text-violet-300 transition-colors"
              >
                {lead.headline}
              </Link>
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-prose">
              {lead.dek}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span>By {getAuthorById(lead.authorId).name}</span>
              <Link
                to={`/tech/${lead.slug}`}
                className="inline-flex items-center gap-1.5 font-semibold text-indigo-700 dark:text-violet-300 hover:underline underline-offset-4"
              >
                <span>Read briefing</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </article>

          <div className="lg:col-span-5 divide-y divide-slate-200 dark:divide-slate-800 lg:border-l lg:border-slate-200 lg:dark:border-slate-800 lg:pl-8 flex flex-col justify-between">
            {secondary.map((art) => (
              <article key={art.id} className="py-5 first:pt-0 last:pb-0 space-y-2">
                <MetaLine
                  items={[art.topic, art.articleType, art.publishedDisplay]}
                  className="text-indigo-700 dark:text-violet-300"
                />
                <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white leading-snug">
                  <Link
                    to={`/tech/${art.slug}`}
                    className="hover:text-indigo-700 dark:hover:text-violet-300 transition-colors"
                  >
                    {art.headline}
                  </Link>
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                  {art.dek}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Tier 3: Editorial Ledger / Archive Rows */}
      <section aria-label="Briefing archive" className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
          {topic === 'all' ? 'More Published Briefings' : `${topic}`}
        </h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
          {rest.map((art) => (
            <article
              key={art.id}
              className="py-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-baseline"
            >
              <p className="md:col-span-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                {art.publishedDisplay}
              </p>
              <div className="md:col-span-8 space-y-1">
                <MetaLine
                  items={[art.topic, art.articleType]}
                  className="text-indigo-700 dark:text-violet-300"
                />
                <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                  <Link
                    to={`/tech/${art.slug}`}
                    className="hover:text-indigo-700 dark:hover:text-violet-300 transition-colors"
                  >
                    {art.headline}
                  </Link>
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-prose">
                  {art.dek}
                </p>
              </div>
              <div className="md:col-span-2 md:flex md:justify-end">
                <Link
                  to={`/tech/${art.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 dark:text-violet-300 hover:underline underline-offset-4"
                >
                  <span>Open</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
