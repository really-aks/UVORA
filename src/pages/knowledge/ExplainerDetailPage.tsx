import { useParams } from 'react-router';
import {
  MetaLine,
  ReadingProgressBar,
  RelatedLinksBlock,
  SectionBackLink,
  ShareCopyBar,
  SourceProvenanceList,
} from '../../components/knowledge/KnowledgeShared';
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

  return (
    <article className="w-full max-w-6xl pb-14 space-y-10 uv-enter">
      <ReadingProgressBar barClassName="bg-[#3730A3] dark:bg-[#A5B4FC]" />

      <div className="space-y-5">
        <SectionBackLink to="/explainers" label="All Explainers" />

        <header className="border-t-2 border-[#3730A3] dark:border-[#A5B4FC] border-b border-b-slate-200 dark:border-b-white/10 pt-5 pb-7 space-y-4">
          <MetaLine
            items={[
              explainer.topic,
              `${explainer.readingMinutes} min read`,
              `Research date ${explainer.researchDate}`,
            ]}
            className="text-[#3730A3] dark:text-[#A5B4FC]"
          />
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-[-0.025em] text-[#0F141E] dark:text-[#F4F6F9] leading-[1.08] max-w-3xl">
            {explainer.title}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
            {explainer.subtitle}
          </p>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {author.name} · Reviewed by {reviewer.name}
            </p>
            <ShareCopyBar
              title={explainer.title}
              showPrint
              reportPath={`/explainers/${explainer.slug}`}
            />
          </div>
        </header>
      </div>

      {/* Asymmetric 70/30 Academic-Editorial Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-9 max-w-prose">
          <section className="space-y-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#3730A3] dark:text-[#A5B4FC]">
              Abstract
            </h2>
            <p className="text-base text-slate-800 dark:text-[#F4F6F9] leading-relaxed">
              {explainer.abstract}
            </p>
          </section>

          <section className="rounded-[10px] border border-slate-200 dark:border-white/10 border-t-2 border-t-[#3730A3] dark:border-t-[#A5B4FC] bg-white dark:bg-[#11151E] p-5 space-y-2.5">
            <h2 className="font-display text-base font-bold text-[#0F141E] dark:text-[#F4F6F9]">
              Key Takeaways
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {explainer.keyTakeaways.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ul>
          </section>

          {explainer.sections.map((section) => (
            <section key={section.id} id={section.id} className="space-y-3">
              <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                {section.heading}
              </h2>
              {section.paragraphs?.map((p) => (
                <p
                  key={p}
                  className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed"
                >
                  {p}
                </p>
              ))}
              {section.bullets && (
                <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                  {section.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
              {section.calloutTitle && section.calloutText && (
                <div className="rounded-[10px] border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11151E] p-4 space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#3730A3] dark:text-[#A5B4FC]">
                    {section.calloutTitle}
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {section.calloutText}
                  </p>
                </div>
              )}
            </section>
          ))}

          <section className="border-t border-slate-200 dark:border-slate-800 pt-6 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 dark:text-slate-400">
              Methodology & Limitations
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {explainer.methodologyAndLimitations}
            </p>
          </section>

          <SourceProvenanceList sources={explainer.sources} />
        </div>

        {/* Margin Glossary & Connections Rail */}
        <aside className="lg:col-span-4 space-y-8 lg:sticky lg:top-20 lg:self-start">
          <section className="rounded-[10px] border border-slate-200 dark:border-white/10 border-t-2 border-t-[#3730A3] dark:border-t-[#A5B4FC] p-5 space-y-3 bg-white dark:bg-[#11151E]">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400">
              Key Glossary
            </h2>
            <dl className="space-y-3 text-xs">
              {explainer.glossary.map((g) => (
                <div key={g.term} className="space-y-0.5">
                  <dt className="font-semibold text-[#0F141E] dark:text-[#F4F6F9]">
                    {g.term}
                  </dt>
                  <dd className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {g.definition}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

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
