import { useState } from 'react';
import { useParams } from 'react-router';
import {
  MetaLine,
  ReadingProgressBar,
  RelatedLinksBlock,
  SectionBackLink,
  ShareCopyBar,
  SourceProvenanceList,
} from '../../components/knowledge/KnowledgeShared';
import { SaveReadingButton } from '../../components/knowledge/SaveReadingButton';
import {
  HOW_TO_GUIDES,
  TECH_ARTICLES,
  getAuthorById,
  getDiscoverToolBySlug,
  getExplainerBySlug,
} from '../../data/knowledge';

export default function ExplainerDetailPage() {
  const { slug = '' } = useParams();
  const explainer = getExplainerBySlug(slug);
  const [fontMode, setFontMode] = useState<'serif' | 'sans'>('serif');
  const [measure, setMeasure] = useState<'narrow' | 'wide'>('narrow');

  if (!explainer) {
    return (
      <div className="max-w-2xl py-16 space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
          Explainer not found
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          No evergreen explainer exists at this address.
        </p>
        <SectionBackLink to="/explainers" label="Back to Explainers" />
      </div>
    );
  }

  const author = getAuthorById(explainer.authorId);
  const reviewer = getAuthorById(explainer.reviewerId);
  const relatedTools = explainer.relatedDiscoverSlugs
    .map((s) => getDiscoverToolBySlug(s))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));
  const relatedGuides = explainer.relatedGuideSlugs
    .map((s) => HOW_TO_GUIDES.find((g) => g.slug === s))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));
  const relatedTech = explainer.relatedTechSlugs
    .map((s) => TECH_ARTICLES.find((a) => a.slug === s))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const bodyFontClass =
    fontMode === 'serif'
      ? 'font-serif text-[16.5px] sm:text-[18px] leading-[1.72]'
      : 'font-sans text-[15px] sm:text-base leading-[1.68]';

  return (
    <article className="w-full max-w-6xl pb-14 space-y-10 uv-enter uv-editorial-prose">
      <ReadingProgressBar barClassName="bg-[#3730A3] dark:bg-[#A5B4FC]" />

      <div className="space-y-5">
        <SectionBackLink to="/explainers" label="All Explainers" />

        <header className="rounded-[18px] surface-flat p-5 sm:p-8 space-y-4">
          <MetaLine
            items={[
              explainer.topic,
              `${explainer.readingMinutes} min read`,
              `Research date ${explainer.researchDate}`,
            ]}
            className="text-[#3730A3] dark:text-[#A5B4FC]"
          />
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.9rem] font-medium tracking-[-0.025em] text-[#0B1120] dark:text-[#F4F6FA] leading-[1.08] max-w-3xl">
            {explainer.title}
          </h1>
          <p className="text-base sm:text-lg text-[#4B5565] dark:text-[#98A3B5] leading-relaxed max-w-3xl">
            {explainer.subtitle}
          </p>
          <div className="pt-3 border-t uv-hairline flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <p className="text-xs text-[#5B6577] dark:text-[#8E9AAF]">
              {author.name} · Reviewed by {reviewer.name}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {/* Reader Comfort Controls */}
              <div
                role="group"
                aria-label="Reading comfort settings"
                className="inline-flex items-center rounded-[9px] border border-[#0F172A]/10 dark:border-white/10 surface-inset p-0.5 text-[11px] font-mono print:hidden"
              >
                <button
                  type="button"
                  onClick={() => setFontMode('serif')}
                  aria-pressed={fontMode === 'serif'}
                  className={`px-2 py-1 rounded-[7px] cursor-pointer transition-colors ${
                    fontMode === 'serif'
                      ? 'bg-white dark:bg-[#141B29] text-[#0B1120] dark:text-white font-semibold shadow-xs'
                      : 'text-[#5B6577] dark:text-[#8E9AAF]'
                  }`}
                >
                  Serif
                </button>
                <button
                  type="button"
                  onClick={() => setFontMode('sans')}
                  aria-pressed={fontMode === 'sans'}
                  className={`px-2 py-1 rounded-[7px] cursor-pointer transition-colors ${
                    fontMode === 'sans'
                      ? 'bg-white dark:bg-[#141B29] text-[#0B1120] dark:text-white font-semibold shadow-xs'
                      : 'text-[#5B6577] dark:text-[#8E9AAF]'
                  }`}
                >
                  Sans
                </button>
                <span aria-hidden="true" className="mx-1 h-3.5 w-px bg-[#0F172A]/12 dark:bg-white/12" />
                <button
                  type="button"
                  onClick={() => setMeasure((m) => (m === 'narrow' ? 'wide' : 'narrow'))}
                  aria-pressed={measure === 'wide'}
                  className="px-2 py-1 rounded-[7px] cursor-pointer text-[#5B6577] dark:text-[#8E9AAF] hover:text-[#0B1120] dark:hover:text-white transition-colors"
                >
                  {measure === 'narrow' ? 'Wide' : 'Narrow'}
                </button>
              </div>
              <SaveReadingButton kind="explainer" slug={explainer.slug} />
              <ShareCopyBar
                title={explainer.title}
                showPrint
                reportPath={`/explainers/${explainer.slug}`}
              />
            </div>
          </div>
        </header>
      </div>

      {/* Asymmetric 70/30 Academic-Editorial Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div
          className={`lg:col-span-8 space-y-9 ${
            measure === 'narrow' ? 'max-w-[65ch]' : 'max-w-none'
          }`}
        >
          <section className="space-y-3">
            <h2 className="uv-spec-label text-[#3730A3] dark:text-[#A5B4FC]">
              Abstract
            </h2>
            <p
              className={`${bodyFontClass} ${
                fontMode === 'serif' ? 'uv-dropcap' : ''
              } text-[#1E293B] dark:text-[#E8ECF4]`}
            >
              {explainer.abstract}
            </p>
          </section>

          <section className="rounded-[16px] border border-[#3730A3]/25 dark:border-[#A5B4FC]/25 bg-[#3730A3]/[0.04] dark:bg-[#A5B4FC]/[0.05] p-5 sm:p-6 space-y-2.5">
            <h2 className="font-display text-base font-bold text-[#0B1120] dark:text-white">
              Key Takeaways
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
              {explainer.keyTakeaways.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ul>
          </section>

          {explainer.sections.map((section) => (
            <section key={section.id} id={section.id} className="space-y-3.5">
              <h2 className="font-serif text-2xl sm:text-[1.75rem] font-medium tracking-[-0.015em] text-[#0B1120] dark:text-[#F4F6FA]">
                {section.heading}
              </h2>
              {section.paragraphs?.map((p) => (
                <p
                  key={p}
                  className={`${bodyFontClass} text-[#334155] dark:text-[#CBD5E1]`}
                >
                  {p}
                </p>
              ))}
              {section.bullets && (
                <ul className={`list-disc pl-5 space-y-1.5 ${bodyFontClass} text-[#334155] dark:text-[#CBD5E1]`}>
                  {section.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
              {section.calloutTitle && section.calloutText && (
                <div className="rounded-[14px] surface-flat p-4 sm:p-5 space-y-1 border-l-2 border-l-[#3730A3] dark:border-l-[#A5B4FC]">
                  <p className="uv-spec-label text-[#3730A3] dark:text-[#A5B4FC]">
                    {section.calloutTitle}
                  </p>
                  <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                    {section.calloutText}
                  </p>
                </div>
              )}
            </section>
          ))}

          <section className="border-t uv-hairline pt-6 space-y-2">
            <h2 className="uv-spec-label text-[#5B6577] dark:text-[#8E9AAF]">
              Methodology &amp; Limitations
            </h2>
            <p className="text-sm text-[#4B5565] dark:text-[#98A3B5] leading-relaxed">
              {explainer.methodologyAndLimitations}
            </p>
          </section>

          <SourceProvenanceList sources={explainer.sources} />
        </div>

        {/* Margin Glossary & Connections Rail */}
        <aside className="lg:col-span-4 space-y-8 lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-[16px] surface-flat p-5 sm:p-6 space-y-3">
            <h2 className="uv-spec-label text-[#3730A3] dark:text-[#A5B4FC]">
              Key Glossary
            </h2>
            <dl className="space-y-3 text-xs">
              {explainer.glossary.map((g) => (
                <div key={g.term} className="space-y-0.5">
                  <dt className="font-semibold text-[#0B1120] dark:text-[#F4F6FA]">
                    {g.term}
                  </dt>
                  <dd className="text-[#4B5565] dark:text-[#98A3B5] leading-relaxed">
                    {g.definition}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <RelatedLinksBlock
            heading="Try in File Studio"
            links={explainer.relatedUvoraTools.map((t) => ({
              title: t.label,
              meta: 'Browser-local UVORA utility',
              to: t.to,
            }))}
          />

          <RelatedLinksBlock
            heading="Related Discover Tools"
            links={relatedTools.map((t) => ({
              title: t.name,
              meta: t.company,
              to: `/discover/${t.slug}`,
            }))}
          />

          <RelatedLinksBlock
            heading="Related How-To Guides"
            links={relatedGuides.map((g) => ({
              title: g.title,
              meta: `${g.difficulty} · ${g.estimatedMinutes} min`,
              to: `/how-to/${g.slug}`,
            }))}
          />

          <RelatedLinksBlock
            heading="Related Tech Briefings"
            links={relatedTech.map((a) => ({
              title: a.headline,
              meta: a.publishedDisplay,
              to: `/tech/${a.slug}`,
            }))}
          />
        </aside>
      </div>
    </article>
  );
}
