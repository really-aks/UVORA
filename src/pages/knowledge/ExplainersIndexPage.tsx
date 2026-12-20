import { ArrowRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { EDITORIAL_MEDIA } from '../../assets/editorial';
import { MetaLine } from '../../components/knowledge/KnowledgeShared';
import { EditorialVisual } from '../../components/ui/EditorialVisual';
import { SpotlightCard } from '../../components/ui/SpotlightCard';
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
    <div className="w-full space-y-8 pb-12">
      {/* Top-Lit Mineral Indigo Monograph Split Masthead */}
      <header className="rounded-[22px] glass-lit uv-specular-top p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-3">
          <p className="uv-spec-label text-[#3730A3] dark:text-[#A5B4FC]">
            Explainers &amp; Research · {EXPLAINER_ARTICLES.length} Evergreen Essays
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-[-0.03em] text-[#0B1120] dark:text-white leading-[1.06] text-balance">
            Foundational concepts, explained clearly.
          </h1>
          <p className="text-sm sm:text-[15px] text-[#46536B] dark:text-[#94A3B8] leading-relaxed max-w-[60ch]">
            Calm, structured reference monographs covering browser privacy, AI literacy, open standards, media formats, and software licences — complete with margin glossaries and primary citations.
          </p>
        </div>

        <div className="hidden lg:block lg:col-span-5 rounded-[14px] overflow-hidden border border-[#0B1120]/10 dark:border-white/10">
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
        className="rounded-[16px] glass-frosted p-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
      >
        <button
          type="button"
          onClick={() => setTopic('all')}
          className={`min-h-[36px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-all active:scale-[0.98] ${
            topic === 'all'
              ? 'bg-[#3730A3] dark:bg-[#A5B4FC] text-white dark:text-[#05070C] border-[#3730A3] dark:border-[#A5B4FC] shadow-sm'
              : 'bg-transparent text-[#334155] dark:text-[#CBD5E1] border-transparent hover:bg-[#0B1120]/[0.05] dark:hover:bg-white/[0.06]'
          }`}
        >
          All topics ({EXPLAINER_ARTICLES.length})
        </button>
        {EXPLAINER_TOPICS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTopic(t)}
            className={`min-h-[36px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-all active:scale-[0.98] ${
              topic === t
                ? 'bg-[#3730A3] dark:bg-[#A5B4FC] text-white dark:text-[#05070C] border-[#3730A3] dark:border-[#A5B4FC] shadow-sm'
                : 'bg-transparent text-[#334155] dark:text-[#CBD5E1] border-transparent hover:bg-[#0B1120]/[0.05] dark:hover:bg-white/[0.06]'
            }`}
          >
            {t}
          </button>
        ))}
      </nav>

      {/* Structured 2-Column Spotlight Monograph Archive */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((exp, idx) => (
          <SpotlightCard
            key={exp.id}
            spotColor="rgba(165, 180, 252, 0.16)"
            interactive
            className="p-5 sm:p-6 group"
          >
            <article className="h-full flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <MetaLine
                    items={[exp.topic, `${exp.readingMinutes} min read`, `Updated ${exp.updatedAt}`]}
                    className="text-[#3730A3] dark:text-[#A5B4FC]"
                  />
                  <span className="font-mono text-xs tabular-nums text-[#525D70] dark:text-[#94A3B8]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.015em] text-[#0B1120] dark:text-white leading-snug">
                  <Link
                    to={`/explainers/${exp.slug}`}
                    className="hover:text-[#3730A3] dark:hover:text-[#A5B4FC] transition-colors"
                  >
                    {exp.title}
                  </Link>
                </h2>
                <p className="text-sm text-[#46536B] dark:text-[#94A3B8] leading-relaxed max-w-[62ch]">
                  {exp.subtitle}
                </p>
              </div>
              <div className="pt-3 border-t border-[#0B1120]/8 dark:border-white/8 flex items-center justify-between text-xs">
                <span className="text-[#525D70] dark:text-[#94A3B8] tabular-nums">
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
          </SpotlightCard>
        ))}
      </div>
    </div>
  );
}
