import { ArrowRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { MetaLine } from '../../components/knowledge/KnowledgeShared';
import { EXPLAINER_ARTICLES, EXPLAINER_TOPICS } from '../../data/knowledge';
import type { ExplainerTopic } from '../../types/knowledge';

export default function ExplainersIndexPage() {
  const [topic, setTopic] = useState<'all' | ExplainerTopic>('all');

  const filtered = useMemo(
    () =>
      topic === 'all'
        ? EXPLAINER_ARTICLES
        : EXPLAINER_ARTICLES.filter((e) => e.topic === topic),
    [topic]
  );

  return (
    <div className="w-full space-y-10 pb-14">
      {/* Deep Forest / Sage evergreen educational world */}
      <header className="border-b border-slate-200 dark:border-slate-800 pb-6 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-emerald-800 dark:text-emerald-300">
          Explainers & Research · {EXPLAINER_ARTICLES.length} Evergreen Guides
        </p>
        <div className="max-w-2xl space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
            Foundational Concepts Explained Clearly
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Calm, structured reference essays covering browser privacy, AI literacy, open standards, media formats, and software licences — complete with glossaries, primary citations, and honest methodology notes.
          </p>
        </div>
      </header>

      <nav
        aria-label="Filter explainer topics"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
      >
        <button
          type="button"
          onClick={() => setTopic('all')}
          className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
            topic === 'all'
              ? 'bg-emerald-800 dark:bg-emerald-400 text-white dark:text-slate-950 border-emerald-800 dark:border-emerald-400'
              : 'bg-transparent text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-emerald-700/50 dark:hover:border-emerald-400/50'
          }`}
        >
          All topics ({EXPLAINER_ARTICLES.length})
        </button>
        {EXPLAINER_TOPICS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTopic(t)}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
              topic === t
                ? 'bg-emerald-800 dark:bg-emerald-400 text-white dark:text-slate-950 border-emerald-800 dark:border-emerald-400'
                : 'bg-transparent text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-emerald-700/50 dark:hover:border-emerald-400/50'
            }`}
          >
            {t}
          </button>
        ))}
      </nav>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((exp) => (
          <article
            key={exp.id}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 p-6 flex flex-col justify-between gap-5 hover:border-emerald-700/45 dark:hover:border-emerald-400/45 transition-colors"
          >
            <div className="space-y-2.5">
              <MetaLine
                items={[exp.topic, `${exp.readingMinutes} min read`, `Updated ${exp.updatedAt}`]}
                className="text-emerald-800 dark:text-emerald-300"
              />
              <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white leading-snug">
                <Link
                  to={`/explainers/${exp.slug}`}
                  className="hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors"
                >
                  {exp.title}
                </Link>
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {exp.subtitle}
              </p>
            </div>
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                {exp.glossary.length} glossary terms · {exp.sources.length} sources
              </span>
              <Link
                to={`/explainers/${exp.slug}`}
                className="inline-flex items-center gap-1 font-semibold text-emerald-800 dark:text-emerald-300 hover:underline underline-offset-4"
              >
                <span>Read explainer</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
