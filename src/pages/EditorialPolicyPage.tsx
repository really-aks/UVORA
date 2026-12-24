import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { MetaLine, SectionBackLink } from '../components/knowledge/KnowledgeShared';
import { TECH_ARTICLES } from '../data/knowledge';

const EDITORIAL_POLICY_REVIEWED_DATE = '2026-12-23';
const EDITORIAL_LAUNCH_DATE = '2026-12-19';

export default function EditorialPolicyPage() {
  const { hash } = useLocation();
  const allCorrections = TECH_ARTICLES.flatMap((art) =>
    art.correctionLog.map((c) => ({
      date: c.date,
      summary: c.summary,
      title: art.headline,
      to: `/tech/${art.slug}`,
    }))
  );

  useEffect(() => {
    if (hash !== '#corrections') return;
    const target = document.getElementById('corrections');
    if (!target) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
  }, [hash]);

  return (
    <article className="w-full max-w-3xl pb-14 space-y-8 uv-enter">
      <div className="space-y-4">
        <SectionBackLink to="/" label="Back to Home" />
        <header className="border-t-2 border-[#3730A3] dark:border-[#A5B4FC] border-b border-b-slate-200 dark:border-b-white/10 pt-5 pb-6 space-y-3">
          <MetaLine
            items={['Editorial Standards', `Last reviewed ${EDITORIAL_POLICY_REVIEWED_DATE}`]}
            className="text-[#3730A3] dark:text-[#A5B4FC]"
          />
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0F141E] dark:text-[#F4F6F9]">
            Editorial Policy, Verification &amp; Corrections
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            How UVORA researches, labels, verifies, and corrects entries across Discover, How-To,
            Tech, and Explainers.
          </p>
        </header>
      </div>

      <section className="space-y-3 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
          1. Source Verification Rules
        </h2>
        <p>
          Every Discover profile, Tech briefing, How-To tutorial, and Explainer cites primary
          references wherever possible — official product pages, pricing pages, privacy policies,
          standards specifications (ISO, IETF RFC, W3C), and official documentation repositories. We
          stamp explicit verification dates instead of implying live automated tracking.
        </p>
      </section>

      <section className="space-y-3 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
          2. Separation of Facts and Unknowns
        </h2>
        <p>
          In UVORA Tech briefings, confirmed facts are separated visibly from open questions or
          changing details. Where pricing, mobile quotas, or vendor policies vary, entries
          explicitly direct readers to confirm current terms on the maker’s official page.
        </p>
      </section>

      <section className="space-y-3 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
          3. No Fake Metrics, Ratings, or Reviews
        </h2>
        <p>
          UVORA never publishes invented star ratings, fabricated user counts, synthetic
          testimonials, fake view counters, or placeholder "trending" tickers. Product profiles
          describe real strengths, honest limitations, and who a tool does or does not fit.
        </p>
      </section>

      <section className="space-y-3 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
          4. Sponsorship, Affiliate &amp; AI-Assistance Transparency
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong className="text-[#0F141E] dark:text-[#F4F6F9]">No paid rankings in V1:</strong>{' '}
            UVORA V1 does not run sponsored placements, affiliate links, or paid directory listings.
            If that changes in future releases, disclosures will appear explicitly on the relevant
            page.
          </li>
          <li>
            <strong className="text-[#0F141E] dark:text-[#F4F6F9]">AI-assisted drafting:</strong>{' '}
            Where drafting tools assist research structuring or editing, claims and outbound URLs
            are checked against primary references and kept accountable under UVORA’s editorial
            standards.
          </li>
        </ul>
      </section>

      <section
        id="corrections"
        className="border-t border-slate-200 dark:border-white/10 pt-6 space-y-3"
      >
        <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
          Public Corrections Log
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Scope note: In V1.0, this automated log reads correction entries attached to UVORA Tech
          briefings. Factual corrections across Discover, How-To guides, and Explainers are also
          updated directly on the affected page when verified.
        </p>
        {allCorrections.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            No substantive editorial corrections have been logged on UVORA Tech briefings since the
            V1 launch ({EDITORIAL_LAUNCH_DATE}). When factual updates or link fixes are made, they
            are recorded transparently here and on the affected page.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-white/10 border-t border-b border-slate-200 dark:border-white/10 text-sm">
            {allCorrections.map((c) => (
              <li key={`${c.to}-${c.date}-${c.summary}`} className="py-3 space-y-1">
                <p className="text-xs font-mono tabular-nums text-slate-500">{c.date}</p>
                <Link
                  to={c.to}
                  className="font-semibold text-[#0F141E] dark:text-[#F4F6F9] hover:underline underline-offset-4"
                >
                  {c.title}
                </Link>
                <p className="text-slate-600 dark:text-slate-300">{c.summary}</p>
              </li>
            ))}
          </ul>
        )}
        <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link
            to="/contact?from=/editorial-policy"
            className="text-sm font-semibold text-[#3730A3] dark:text-[#A5B4FC] hover:underline underline-offset-4"
          >
            Report an error or outdated source →
          </Link>
          <a
            href="mailto:uvora.contact@gmail.com"
            className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline underline-offset-4"
          >
            uvora.contact@gmail.com
          </a>
        </div>
      </section>
    </article>
  );
}
