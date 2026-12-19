import { Link } from 'react-router';
import { MetaLine, SectionBackLink } from '../components/knowledge/KnowledgeShared';
import { KNOWLEDGE_VERIFIED_DATE, TECH_ARTICLES } from '../data/knowledge';

export default function EditorialPolicyPage() {
  const allCorrections = TECH_ARTICLES.flatMap((art) =>
    art.correctionLog.map((c) => ({
      date: c.date,
      summary: c.summary,
      title: art.headline,
      to: `/tech/${art.slug}`,
    }))
  );

  return (
    <article className="w-full max-w-3xl pb-14 space-y-8">
      <div className="space-y-4">
        <SectionBackLink to="/" label="Back to Home" />
        <header className="border-b border-slate-200 dark:border-slate-800 pb-6 space-y-3">
          <MetaLine items={['Editorial Standards', `Last reviewed ${KNOWLEDGE_VERIFIED_DATE}`]} />
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
            Editorial Policy, Verification & Corrections
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            How UVORA researches, labels, verifies, and corrects entries across Discover, How-To, Tech, and Explainers.
          </p>
        </header>
      </div>

      <section className="space-y-3 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
          1. Source Verification Rules
        </h2>
        <p>
          Every Discover profile, Tech briefing, How-To tutorial, and Explainer cites primary references wherever possible — official product pages, pricing pages, privacy policies, standards specifications (ISO, IETF RFC, W3C), and official documentation repositories. We stamp explicit verification dates instead of implying live automated tracking.
        </p>
      </section>

      <section className="space-y-3 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
          2. Separation of Facts and Unknowns
        </h2>
        <p>
          In UVORA Tech briefings, confirmed facts are separated visibly from open questions or changing details. Where pricing, mobile quotas, or vendor policies vary, entries explicitly direct readers to confirm current terms on the maker’s official page.
        </p>
      </section>

      <section className="space-y-3 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
          3. No Fake Metrics, Ratings, or Reviews
        </h2>
        <p>
          UVORA never publishes invented star ratings, fabricated user counts, synthetic testimonials, fake view counters, or placeholder "trending" tickers. Product profiles describe real strengths, honest limitations, and who a tool does or does not fit.
        </p>
      </section>

      <section className="space-y-3 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
          4. Sponsorship, Affiliate & AI-Assistance Transparency
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>No paid rankings in V1:</strong> UVORA V1 does not run sponsored placements, affiliate links, or paid directory listings. If that changes in future releases, disclosures will appear explicitly on the relevant page.
          </li>
          <li>
            <strong>AI-assisted drafting:</strong> Where drafting tools assist research structuring or editing, claims and outbound URLs are checked against primary references and kept accountable under UVORA’s editorial standards.
          </li>
        </ul>
      </section>

      <section id="corrections" className="border-t border-slate-200 dark:border-slate-800 pt-6 space-y-3">
        <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
          Public Corrections Log
        </h2>
        {allCorrections.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            No substantive editorial corrections have been logged since the V1 Knowledge & Discovery launch ({KNOWLEDGE_VERIFIED_DATE}). When factual updates or link fixes are made, they are recorded transparently here and on the affected page.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800 text-sm">
            {allCorrections.map((c) => (
              <li key={`${c.to}-${c.date}-${c.summary}`} className="py-3 space-y-1">
                <p className="text-xs font-mono text-slate-500">{c.date}</p>
                <Link to={c.to} className="font-semibold text-slate-950 dark:text-white hover:underline">
                  {c.title}
                </Link>
                <p className="text-slate-600 dark:text-slate-300">{c.summary}</p>
              </li>
            ))}
          </ul>
        )}
        <div className="pt-2">
          <Link
            to="/contact?from=/editorial-policy"
            className="text-sm font-semibold text-indigo-700 dark:text-violet-300 hover:underline underline-offset-4"
          >
            Report an error or outdated source →
          </Link>
        </div>
      </section>
    </article>
  );
}
