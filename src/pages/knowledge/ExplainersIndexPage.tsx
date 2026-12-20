import { ArrowRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { EDITORIAL_MEDIA } from '../../assets/editorial';
import { MetaLine } from '../../components/knowledge/KnowledgeShared';
import { EditorialVisual } from '../../components/ui/EditorialVisual';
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
      {/* Mineral Indigo Monograph Split Masthead */}
      <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border-b border-[#0F141E]/12 dark:border-[#F4F6F9]/12 pb-8">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-3">
          <p className="text-xs font-semibold text-[#3730A3] dark:text-[#A5B4FC]">
            Explainers &amp; Research · {EXPLAINER_ARTICLES.length} Evergreen Essays
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.025em] text-[#0F141E] dark:text-white leading-[1.06] text-balance">
            Foundational concepts, explained clearly.
          </h1>
          <p className="text-sm sm:text-base text-[#394150] dark:text-[#CBD2DE] leading-relaxed max-w-[60ch]">
            Calm, structured reference monographs covering browser privacy, AI literacy, open standards, media formats, and software licences — complete with margin glossaries and primary citations.
          </p>
        </div>

        <div className="hidden lg:block lg:col-span-5 rounded-[12px] overflow-hidden border border-[#0F141E]/10 dark:border-[#F4F6F9]/10">
          <EditorialVisual
            src={EDITORIAL_MEDIA.explainersMonograph}
            alt="Layered translucent vellum sheets suspended over green-slate stone in soft gallery lighting"
            aspectClass="h-full min-h-[200px]"
            priority
          />
        </div>
      </header>

      <nav
        aria-label="Filter explainer topics"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
      >
        <button
          type="button"
          onClick={() => setTopic('all')}
          className={`min-h-[36px] px-3.5 rounded-[8px] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
            topic === 'all'
              ? 'bg-[#3730A3] dark:bg-[#A5B4FC] text-white dark:text-[#090B10] border-[#3730A3] dark:border-[#A5B4FC]'
              : 'bg-transparent text-[#394150] dark:text-[#CBD2DE] border-[#0F141E]/12 dark:border-[#F4F6F9]/12 hover:border-[#3730A3]/50 dark:hover:border-[#A5B4FC]/50'
          }`}
        >
          All topics ({EXPLAINER_ARTICLES.length})
        </button>
        {EXPLAINER_TOPICS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTopic(t)}
            className={`min-h-[36px] px-3.5 rounded-[8px] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
              topic === t
                ? 'bg-[#3730A3] dark:bg-[#A5B4FC] text-white dark:text-[#090B10] border-[#3730A3] dark:border-[#A5B4FC]'
                : 'bg-transparent text-[#394150] dark:text-[#CBD2DE] border-[#0F141E]/12 dark:border-[#F4F6F9]/12 hover:border-[#3730A3]/50 dark:hover:border-[#A5B4FC]/50'
            }`}
          >
            {t}
          </button>
        ))}
      </nav>

      {/* Structured 2-Column Monograph Archive */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8">
        {filtered.map((exp, idx) => (
          <article
            key={exp.id}
            className="border-t border-[#0F141E]/14 dark:border-[#F4F6F9]/14 pt-5 flex flex-col justify-between gap-4 group"
          >
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <MetaLine
                  items={[exp.topic, `${exp.readingMinutes} min read`, `Updated ${exp.updatedAt}`]}
                  className="text-[#3730A3] dark:text-[#A5B4FC]"
                />
                <span className="font-mono text-xs tabular-nums text-[#5B6475] dark:text-[#8D97A8]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold tracking-[-0.015em] text-[#0F141E] dark:text-white leading-snug">
                <Link
                  to={`/explainers/${exp.slug}`}
                  className="hover:text-[#3730A3] dark:hover:text-[#A5B4FC] transition-colors"
                >
                  {exp.title}
                </Link>
              </h2>
              <p className="text-sm text-[#394150] dark:text-[#CBD2DE] leading-relaxed max-w-[62ch]">
                {exp.subtitle}
              </p>
            </div>
            <div className="pt-2 flex items-center justify-between text-xs">
              <span className="text-[#5B6475] dark:text-[#8D97A8] tabular-nums">
                {exp.glossary.length} glossary terms · {exp.sources.length} sources
              </span>
              <Link
                to={`/explainers/${exp.slug}`}
                className="inline-flex items-center gap-1 font-semibold text-[#3730A3] dark:text-[#A5B4FC] uv-hairline-link"
              >
                <span>Read essay</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
