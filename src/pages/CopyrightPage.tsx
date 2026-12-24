import { Link } from 'react-router';
import { MetaLine, SectionBackLink } from '../components/knowledge/KnowledgeShared';

const COPYRIGHT_POLICY_UPDATED_DATE = '2026-12-23';

export default function CopyrightPage() {
  return (
    <article className="w-full max-w-3xl pb-14 space-y-8 uv-enter">
      <div className="space-y-4">
        <SectionBackLink to="/" label="Back to Home" />
        <header className="border-t-2 border-[#3730A3] dark:border-[#A5B4FC] border-b border-b-slate-200 dark:border-b-white/10 pt-5 pb-6 space-y-3">
          <MetaLine
            items={['Policy & Attribution', `Last updated ${COPYRIGHT_POLICY_UPDATED_DATE}`]}
            className="text-[#3730A3] dark:text-[#A5B4FC]"
          />
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0F141E] dark:text-[#F4F6F9]">
            Copyright, Attribution &amp; Takedown Policy
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            How UVORA creates original content, references third-party software factually, handles
            attributions, and responds to rights-holder requests.
          </p>
        </header>
      </div>

      <section className="space-y-3 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
          1. Original UVORA Content
        </h2>
        <p>
          Unless attributed otherwise, UVORA’s product descriptions, How-To guides, Tech briefings,
          Explainers, interface design, and code are original works written or developed for UVORA.
          We do not scrape, mirror, or republish full third-party articles, vendor marketing copy,
          or paywalled research.
        </p>
      </section>

      <section className="space-y-3 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
          2. Third-Party Product Names &amp; Official Links
        </h2>
        <p>
          The Discover directory references real third-party tools and open-source projects strictly
          for factual identification, education, and comparison. All product names, trademarks, and
          trade names remain the property of their respective owners. UVORA does not claim
          affiliation, sponsorship, or endorsement from listed makers and links directly to official
          sites and primary documentation.
        </p>
        <p>
          UVORA intentionally avoids copying vendor logos or third-party promotional screenshots into
          the directory without permission or clear open licences.
        </p>
      </section>

      <section className="space-y-3 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
          3. Fair Dealing &amp; Reference Context (India)
        </h2>
        <p>
          UVORA operates with awareness of copyright principles including fair dealing for
          criticism, review, reporting, and private study under Section 52 of the Indian Copyright
          Act, 1957. References remain factual, proportionate, original in expression, and
          accompanied by clear outbound attribution. This summary is informational and does not
          constitute legal advice.
        </p>
      </section>

      <section className="space-y-3 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
          4. Open-Source Libraries &amp; Assets
        </h2>
        <p>
          UVORA’s browser-local utilities rely on open-source software packages distributed under
          their respective licences (such as MIT, Apache-2.0, MPL-2.0, and BSD). Individual licence
          terms stay preserved inside project dependency notices, and the compiled notice inventory
          is published at{' '}
          <a
            href="/third-party-notices.txt"
            className="font-semibold text-[#3730A3] dark:text-[#A5B4FC] underline underline-offset-4 hover:opacity-85"
          >
            Third-Party Notices
          </a>
          .
        </p>
      </section>

      <section className="rounded-[10px] border border-slate-200 dark:border-white/10 border-t-2 border-t-[#3730A3] dark:border-t-[#A5B4FC] bg-white dark:bg-[#11151E] p-6 space-y-3 text-sm text-slate-700 dark:text-slate-300">
        <h2 className="font-display text-lg font-bold text-[#0F141E] dark:text-[#F4F6F9]">
          5. Request a Correction or Takedown
        </h2>
        <p>
          If you are a rights holder or maker and believe a UVORA page misstates factual
          information, uses protected material improperly, or needs removal or updated attribution,
          email{' '}
          <a
            href="mailto:uvora.contact@gmail.com"
            className="font-semibold text-[#3730A3] dark:text-[#A5B4FC] underline underline-offset-4 hover:opacity-85"
          >
            uvora.contact@gmail.com
          </a>{' '}
          or prepare a structured request via our Contact Us form. Include the exact URL, the nature
          of your claim, and the preferred correction or official replacement link.
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Direct email (<code className="font-mono">uvora.contact@gmail.com</code>) is UVORA’s
          dedicated public contact address for copyright, attribution, and takedown notices,
          separate from any optional server notification email service. You may also use the Contact
          Us form (category: “Copyright or content concern”); if the submission service is
          unavailable on this host, you can copy or download your structured notice locally.
        </p>
        <Link
          to="/contact?from=/copyright"
          className="inline-flex min-h-[40px] items-center px-4 rounded-[8px] bg-[#0F141E] dark:bg-[#F4F6F9] text-white dark:text-[#090B10] text-xs font-semibold hover:opacity-90 transition-opacity"
        >
          Open Contact &amp; Takedown Form
        </Link>
      </section>
    </article>
  );
}
