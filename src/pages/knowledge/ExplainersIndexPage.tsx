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
      {/* Calm Monograph Split Masthead */}
      <header className="pt-2 pb-10 border-b border-[#141821]/[0.12] dark:border-white/[0.11] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-7 space-y-3.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[#3730A3] dark:text-[#A5B4FC]">
              Explainers &amp; Research
            </span>
            <span aria-hidden="true" className="text-[#586071]/50 dark:text-white/25">
              /
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[#586071] dark:text-[#8D97A7]">
              {EXPLAINER_ARTICLES.length} evergreen monographs
            </span>
          </div>
          <h1 className="font-serif text-[clamp(2.2rem,4.4vw,3.35rem)] font-medium tracking-[-0.025em] text-[#141821] dark:text-[#F2F4F7] leading-[1.05] text-balance">
            Foundational concepts, explained clearly.
          </h1>
          <p className="text-[15.5px] text-[#4C5565] dark:text-[#9AA5B6] leading-[1.68] max-w-[60ch]">
            Calm, structured reference monographs covering browser privacy, AI literacy, open standards, media formats, and software licences — complete with margin glossaries and primary citations.
          </p>
        </div>

        <figure className="hidden lg:block lg:col-span-5 space-y-2">
          <div className="rounded-[8px] overflow-hidden border border-[#141821]/10 dark:border-white/10">
            <EditorialVisual
              src={EDITORIAL_MEDIA.explainersMonograph}
              alt="Layered translucent vellum sheets suspended in soft gallery lighting"
              aspectClass="aspect-[4/3]"
              priority
            />
          </div>
          <figcaption className="text-right font-serif italic text-xs text-[#586071] dark:text-[#8D97A7]">
            Archival reference series
          </figcaption>
        </figure>
      </header>

      {/* Underline Topic Rail */}
      <nav
        aria-label="Filter explainer topics"
        className="flex items-center gap-5 border-b border-[#141821]/[0.1] dark:border-white/[0.1] overflow-x-auto no-scrollbar"
      >
        {[
          { value: 'all' as const, label: 'All topics', count: EXPLAINER_ARTICLES.length },
          ...EXPLAINER_TOPICS.map((t) => ({
            value: t,
            label: t,
            count: EXPLAINER_ARTICLES.filter((e) => e.topic === t).length,
          })),
        ].map((opt) => {
          const active = topic === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setTopic(opt.value)}
              aria-pressed={active}
              className={`relative pb-3 inline-flex items-center gap-1.5 text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'text-[#3730A3] dark:text-[#A5B4FC] font-semibold'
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
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-[#3730A3] dark:bg-[#A5B4FC]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Accession-Numbered Monograph Archive */}
      <div className="divide-y divide-[#141821]/[0.1] dark:divide-white/[0.1] border-b border-[#141821]/[0.1] dark:border-white/[0.1]">
        {filtered.map((exp, idx) => (
          <article
            key={exp.id}
            className="group py-7 grid grid-cols-1 lg:grid-cols-12 gap-4 items-baseline hover:bg-[#141821]/[0.015] dark:hover:bg-white/[0.02] -mx-3 px-3 rounded-[8px] transition-colors"
          >
            <div className="lg:col-span-2 flex items-baseline gap-3">
              <span className="font-mono text-xs font-medium tabular-nums text-[#3730A3] dark:text-[#A5B4FC]">
                EX-{String(idx + 1).padStart(2, '0')}
              </span>
            </div>

            <div className="lg:col-span-7 space-y-2">
              <MetaLine
                items={[exp.topic, `${exp.readingMinutes} min read`, `Updated ${exp.updatedAt}`]}
                className="text-[#3730A3] dark:text-[#A5B4FC]"
              />
              <h2 className="font-serif text-2xl sm:text-[1.65rem] font-medium tracking-[-0.018em] text-[#141821] dark:text-[#F2F4F7] leading-snug">
                <Link
                  to={`/explainers/${exp.slug}`}
                  className="group-hover:text-[#3730A3] dark:group-hover:text-[#A5B4FC] transition-colors"
                >
                  {exp.title}
                </Link>
              </h2>
              <p className="text-sm sm:text-[15px] text-[#4C5565] dark:text-[#9AA5B6] leading-relaxed max-w-[64ch]">
                {exp.subtitle}
              </p>
            </div>

            <div className="lg:col-span-3 flex flex-col lg:items-end justify-between gap-2 text-xs">
              <span className="font-mono text-[#586071] dark:text-[#8D97A7] tabular-nums">
                {exp.glossary.length} terms · {exp.sources.length} sources
              </span>
              <Link
                to={`/explainers/${exp.slug}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3730A3] dark:text-[#A5B4FC] uv-hairline-link"
              >
                <span>Read monograph</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
