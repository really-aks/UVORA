import { Link, useParams } from 'react-router';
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
  EXPLAINER_ARTICLES,
  HOW_TO_GUIDES,
  getAuthorById,
  getDiscoverToolBySlug,
  getTechArticleBySlug,
} from '../../data/knowledge';

export default function TechArticlePage() {
  const { slug = '' } = useParams();
  const article = getTechArticleBySlug(slug);

  if (!article) {
    return (
      <div className="max-w-2xl py-16 space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
          Briefing not found
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          No published Tech briefing exists at this address.
        </p>
        <SectionBackLink to="/tech" label="Back to UVORA Tech" />
      </div>
    );
  }

  const author = getAuthorById(article.authorId);
  const editor = getAuthorById(article.editorId);
  const relatedTools = article.relatedDiscoverSlugs
    .map((s) => getDiscoverToolBySlug(s))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));
  const relatedExplainers = article.relatedExplainerSlugs
    .map((s) => EXPLAINER_ARTICLES.find((e) => e.slug === s))
    .filter((e): e is NonNullable<typeof e> => Boolean(e));
  const relatedGuides = article.relatedGuideSlugs
    .map((s) => HOW_TO_GUIDES.find((g) => g.slug === s))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  return (
    <article className="w-full max-w-6xl pb-14 space-y-10 uv-enter">
      <ReadingProgressBar barClassName="bg-[#C23B2B] dark:bg-[#FB8072]" />

      <div className="space-y-5">
        <SectionBackLink to="/tech" label="All Tech briefings" />

        <header className="rounded-[18px] surface-flat p-5 sm:p-8 space-y-4">
          <MetaLine
            items={[article.topic, article.articleType, article.publishedDisplay]}
            className="text-[#C23B2B] dark:text-[#FB8072]"
          />
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.9rem] font-medium tracking-[-0.025em] text-[#0B1120] dark:text-[#F4F6FA] leading-[1.08] max-w-4xl">
            {article.headline}
          </h1>
          <p className="text-base sm:text-lg text-[#4B5565] dark:text-[#98A3B5] leading-relaxed max-w-3xl">
            {article.dek}
          </p>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
            <p className="text-xs text-[#525D70] dark:text-[#94A3B8]">
              {author.name} · Edited by {editor.name}
              {article.updatedAt ? ` · Updated ${article.updatedAt}` : ''}
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <SaveReadingButton kind="tech" slug={article.slug} />
              <ShareCopyBar
                title={article.headline}
                showPrint
                reportPath={`/tech/${article.slug}`}
              />
            </div>
          </div>
        </header>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-9 max-w-prose">
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
              What happened
            </h2>
            {article.whatHappened.map((p) => (
              <p key={p} className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                {p}
              </p>
            ))}
          </section>

          <section className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-6">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
              What is confirmed
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
              {article.confirmedFacts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          </section>

          <section className="space-y-3 rounded-[18px] border border-[#C23B2B]/25 dark:border-[#FB8072]/25 bg-[#C23B2B]/[0.04] dark:bg-[#FB8072]/[0.05] p-5">
            <h2 className="font-display text-lg font-bold text-[#0B1120] dark:text-white">
              What is not yet known or still varies
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
              {article.whatIsUnknown.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
              Why it matters
            </h2>
            {article.whyItMatters.map((p) => (
              <p key={p} className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                {p}
              </p>
            ))}
            <p className="text-sm text-slate-600 dark:text-slate-400 pt-1">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Who is affected:{' '}
              </span>
              {article.whoIsAffected}
            </p>
          </section>

          <SourceProvenanceList
            sources={article.primarySources}
            heading="Primary sources"
          />

          {article.secondarySources.length > 0 && (
            <SourceProvenanceList
              sources={article.secondarySources}
              heading="Secondary references"
            />
          )}

          <section className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-2 text-xs text-slate-600 dark:text-slate-400">
            <h2 className="font-semibold uppercase tracking-[0.08em]">
              Correction log
            </h2>
            {article.correctionLog.length === 0 ? (
              <p>
                No substantive corrections recorded since publication ({article.publishedAt}).{' '}
                <Link
                  to={`/contact?from=${encodeURIComponent(`/tech/${article.slug}`)}`}
                  className="underline underline-offset-4 hover:text-slate-900 dark:hover:text-white"
                >
                  Flag an inaccuracy
                </Link>
                .
              </p>
            ) : (
              <ul className="space-y-1">
                {article.correctionLog.map((c) => (
                  <li key={`${c.date}-${c.summary}`}>
                    <span className="font-mono">{c.date}</span> — {c.summary}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="lg:col-span-4 space-y-8">
          <RelatedLinksBlock
            heading="Related Discover Profiles"
            links={relatedTools.map((t) => ({
              title: t.name,
              meta: t.company,
              to: `/discover/${t.slug}`,
            }))}
          />
          <RelatedLinksBlock
            heading="Deeper Explainers"
            links={relatedExplainers.map((e) => ({
              title: e.title,
              meta: `${e.readingMinutes} min read`,
              to: `/explainers/${e.slug}`,
            }))}
          />
          <RelatedLinksBlock
            heading="Practical Guides"
            links={relatedGuides.map((g) => ({
              title: g.title,
              meta: `${g.difficulty} · ${g.estimatedMinutes} min`,
              to: `/how-to/${g.slug}`,
            }))}
          />
        </aside>
      </div>
    </article>
  );
}
