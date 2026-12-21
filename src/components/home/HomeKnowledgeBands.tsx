import { ArrowRight, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { EDITORIAL_MEDIA } from '../../assets/editorial';
import { EXPLAINER_ARTICLES, HOW_TO_GUIDES, TECH_ARTICLES } from '../../data/knowledge';
import { EditorialVisual } from '../ui/EditorialVisual';
import { SectionHeader } from '../ui/SectionHeader';

/**
 * Distinct editorial rhythms for the 3 knowledge divisions:
 * - How-To: numbered practical field manual index
 * - Tech: asymmetric double-rule broadsheet spread with photography
 * - Explainers: calm Newsreader serif monograph archive with expandable abstracts
 */
export function HomeKnowledgeBands() {
  const [expandedExplainer, setExpandedExplainer] = useState<string | null>(null);

  const leadTech = TECH_ARTICLES[0];
  const secondaryTech = TECH_ARTICLES.slice(1, 5);

  return (
    <div className="space-y-20 sm:space-y-24">
      {/* 03 / How-To Practical Manuals */}
      <section id="home-howto" aria-labelledby="home-howto-heading" className="space-y-6">
        <SectionHeader
          id="home-howto-heading"
          eyebrow="03 / How-To"
          meta={`${HOW_TO_GUIDES.length} manuals`}
          title="Practical step-by-step guides"
          description="Focused walkthroughs for file workflows, security checks, and everyday technical problems."
          accentClass="text-[#15803D] dark:text-[#4ADE80]"
          actionLabel="All guides"
          actionTo="/how-to"
        />

        <ol className="divide-y divide-[#141821]/[0.1] dark:divide-white/[0.1] border-b border-[#141821]/[0.1] dark:border-white/[0.1]">
          {HOW_TO_GUIDES.slice(0, 5).map((guide, index) => (
            <li key={guide.id}>
              <Link
                to={`/how-to/${guide.slug}`}
                className="group py-5 grid grid-cols-12 gap-4 items-baseline hover:bg-[#141821]/[0.02] dark:hover:bg-white/[0.025] -mx-3 px-3 rounded-[8px] transition-colors"
              >
                <span className="col-span-2 sm:col-span-1 font-mono text-xs font-medium text-[#15803D] dark:text-[#4ADE80] tabular-nums">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div className="col-span-10 sm:col-span-8 space-y-1">
                  <h3 className="font-display text-lg font-bold text-[#141821] dark:text-[#F2F4F7] group-hover:text-[#15803D] dark:group-hover:text-[#4ADE80] transition-colors">
                    {guide.title}
                  </h3>
                  <p className="text-sm text-[#4C5565] dark:text-[#9AA5B6] line-clamp-1">
                    {guide.shortAnswer}
                  </p>
                </div>
                <div className="col-start-3 col-span-10 sm:col-span-3 sm:text-right text-xs font-mono text-[#586071] dark:text-[#8D97A7] tabular-nums">
                  {guide.difficulty} · {guide.estimatedMinutes} min
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* 04 / UVORA Tech Broadsheet */}
      {leadTech && (
        <section
          id="home-tech"
          aria-labelledby="home-tech-heading"
          className="pt-8 border-t-2 border-[#141821]/85 dark:border-white/75 space-y-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#141821]/[0.12] dark:border-white/[0.12]">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#B91C1C] dark:text-[#F87171]">
                04 / UVORA Tech
              </p>
              <h2
                id="home-tech-heading"
                className="font-serif text-3xl sm:text-[2.35rem] font-medium tracking-[-0.025em] text-[#141821] dark:text-[#F2F4F7] leading-[1.08]"
              >
                Briefings &amp; analysis
              </h2>
            </div>
            <Link
              to="/tech"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B91C1C] dark:text-[#F87171] uv-hairline-link whitespace-nowrap shrink-0"
            >
              <span>All {TECH_ARTICLES.length} briefings</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
            {/* Lead Feature */}
            <Link
              to={`/tech/${leadTech.slug}`}
              className="lg:col-span-7 group space-y-4"
            >
              <div className="rounded-[8px] overflow-hidden border border-[#141821]/10 dark:border-white/10">
                <EditorialVisual
                  src={EDITORIAL_MEDIA.techMasthead}
                  alt="Editorial hardware and architectural detail representing technology analysis"
                  aspectClass="aspect-[16/10]"
                  imgClassName="group-hover:scale-[1.02]"
                  loading="eager"
                />
              </div>
              <div className="space-y-2.5">
                <p className="text-xs font-mono text-[#B91C1C] dark:text-[#F87171] tabular-nums">
                  {leadTech.articleType} · {leadTech.publishedDisplay} · {leadTech.topic}
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl font-medium tracking-[-0.02em] leading-[1.16] text-[#141821] dark:text-[#F2F4F7] group-hover:text-[#B91C1C] dark:group-hover:text-[#F87171] transition-colors">
                  {leadTech.headline}
                </h3>
                <p className="text-sm sm:text-[15px] text-[#4C5565] dark:text-[#9AA5B6] leading-relaxed max-w-[62ch]">
                  {leadTech.dek}
                </p>
              </div>
            </Link>

            {/* Headline Wire Column */}
            <div className="lg:col-span-5 lg:pl-8 lg:border-l lg:border-[#141821]/[0.12] dark:lg:border-white/[0.12] divide-y divide-[#141821]/[0.1] dark:divide-white/[0.1]">
              {secondaryTech.map((article) => (
                <Link
                  key={article.id}
                  to={`/tech/${article.slug}`}
                  className="group block py-5 first:pt-0 last:pb-0 space-y-1.5"
                >
                  <p className="text-[11px] font-mono text-[#586071] dark:text-[#8D97A7] tabular-nums">
                    {article.topic} · {article.publishedDisplay}
                  </p>
                  <h3 className="font-serif text-xl font-medium leading-snug text-[#141821] dark:text-[#F2F4F7] group-hover:text-[#B91C1C] dark:group-hover:text-[#F87171] transition-colors">
                    {article.headline}
                  </h3>
                  <p className="text-xs text-[#4C5565] dark:text-[#9AA5B6] line-clamp-2 leading-relaxed">
                    {article.dek}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 05 / Explainers Monograph Archive */}
      <section
        id="home-explainers"
        aria-labelledby="home-explainers-heading"
        className="space-y-6"
      >
        <SectionHeader
          id="home-explainers-heading"
          eyebrow="05 / Explainers"
          meta={`${EXPLAINER_ARTICLES.length} monographs`}
          title="Evergreen explainers & research"
          description="Calm, foundational essays that unpack how file formats, encryption, compression, and modern software actually work."
          accentClass="text-[#3730A3] dark:text-[#A5B4FC]"
          actionLabel="Open archive"
          actionTo="/explainers"
          serifTitle
        />

        <div className="divide-y divide-[#141821]/[0.1] dark:divide-white/[0.1] border-b border-[#141821]/[0.1] dark:border-white/[0.1]">
          {EXPLAINER_ARTICLES.slice(0, 5).map((exp, idx) => {
            const isOpen = expandedExplainer === exp.id;
            return (
              <div key={exp.id} className="py-5">
                <div className="grid grid-cols-12 gap-4 items-baseline">
                  <span className="col-span-2 sm:col-span-1 font-mono text-[11px] text-[#3730A3] dark:text-[#A5B4FC] tabular-nums">
                    EX-{String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="col-span-10 sm:col-span-8 space-y-1">
                    <Link
                      to={`/explainers/${exp.slug}`}
                      className="font-serif text-xl sm:text-[1.35rem] font-medium text-[#141821] dark:text-[#F2F4F7] hover:text-[#3730A3] dark:hover:text-[#A5B4FC] transition-colors leading-snug block"
                    >
                      {exp.title}
                    </Link>
                    <p className="text-sm text-[#4C5565] dark:text-[#9AA5B6]">
                      {exp.subtitle}
                    </p>
                  </div>
                  <div className="col-start-3 col-span-10 sm:col-span-3 flex sm:justify-end items-center gap-3">
                    <span className="text-xs font-mono text-[#586071] dark:text-[#8D97A7] tabular-nums">
                      {exp.readingMinutes} min
                    </span>
                    <button
                      type="button"
                      onClick={() => setExpandedExplainer(isOpen ? null : exp.id)}
                      aria-expanded={isOpen}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#3730A3] dark:text-[#A5B4FC] hover:underline underline-offset-4 cursor-pointer"
                    >
                      <span>{isOpen ? 'Hide brief' : 'Abstract'}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-150 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="mt-4 sm:ml-[8.333%] max-w-2xl pl-4 border-l border-[#3730A3]/30 dark:border-[#A5B4FC]/30 space-y-2.5">
                    <p className="text-sm text-[#3F4756] dark:text-[#C5CDD9] leading-relaxed">
                      {exp.abstract}
                    </p>
                    <Link
                      to={`/explainers/${exp.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#3730A3] dark:text-[#A5B4FC] hover:underline underline-offset-4"
                    >
                      <span>Read full explainer</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
