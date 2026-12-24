import { Link } from 'react-router';

export default function TermsPage() {
  return (
    <article className="w-full max-w-3xl space-y-8 pb-14 uv-enter">
      <header className="border-t-2 border-[#3730A3] dark:border-[#A5B4FC] border-b border-b-[#141821]/[0.12] dark:border-b-white/10 pt-5 pb-6 space-y-2">
        <p className="text-xs font-semibold text-[#3730A3] dark:text-[#A5B4FC]">
          Policy &amp; Usage Guidelines
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0F141E] dark:text-[#F4F6F9]">
          Terms of Use
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          Usage guidelines for UVORA V1.0 and File &amp; Document Studio.
        </p>
      </header>

      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed border-l-2 border-slate-300 dark:border-white/20 pl-3.5">
        Effective December 23, 2026. These plain-language terms describe usage expectations for UVORA
        and should be read alongside the Privacy Policy and Copyright Policy.
      </p>

      <div className="space-y-8 text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
            1. Acceptable Use
          </h2>
          <p>
            You may use UVORA’s browser-local tools only for lawful tasks and files you have the
            right to access, inspect, or convert. Do not attempt to abuse hosting infrastructure,
            redistribute malicious files, or bypass security restrictions.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
            2. Your Files &amp; Rights
          </h2>
          <p>
            Because File &amp; Document Studio processes files directly in your browser without
            uploading them to a UVORA server, you retain all ownership and rights to your files and
            outputs. Keep your own backups of important originals.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
            3. Browser Compatibility &amp; Technical Limits
          </h2>
          <p>
            Tool performance and maximum file sizes depend on your browser, operating system, and
            available device memory. Read-only viewers (such as DOCX, XLSX, and ODS) extract core
            content and cached values only and may omit complex visual layouts, charts, macros, or
            embedded media.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
            4. No Warranty
          </h2>
          <p>
            UVORA is provided “as is” without warranties of any kind, whether express or implied.
            Always independently verify critical outputs — including checksums, converted images,
            PDF exports, and spreadsheet conversions — before relying on them in legal, financial,
            medical, or safety-critical workflows.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
            5. Limitation of Liability
          </h2>
          <p>
            To the fullest extent permitted by applicable law, UVORA and its Operator are not liable
            for any indirect, incidental, special, consequential, or punitive damages, or for any
            loss of data, files, revenue, or goodwill arising from your use of, or inability to use,
            UVORA’s website, tools, or reference content. Nothing in these terms limits any
            liability that cannot be excluded under applicable law.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
            6. Changes to Tools &amp; Services
          </h2>
          <p>
            UVORA may update, improve, restrict, suspend, or discontinue any tool, guide, feature,
            or page at any time, and may revise these terms by publishing an updated version with a
            new effective date. Continued use of UVORA after updated terms are posted indicates your
            acceptance of the revised terms.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
            7. Feedback &amp; Submissions
          </h2>
          <p>
            When you voluntarily submit feedback, bug reports, or suggestions through UVORA’s forms
            or email, you confirm that you have the right to share that content and grant UVORA
            permission to review and use non-personal ideas and suggestions to improve the platform
            without obligation or compensation. Personal details submitted with your message are
            handled solely in accordance with the Privacy Policy.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
            8. Operator Identity &amp; Contact
          </h2>
          <p>
            UVORA is published and operated independently under the public name{' '}
            <strong className="text-[#0F141E] dark:text-[#F4F6F9]">UVORA</strong> (“the Operator”).
            UVORA does not represent itself as a registered company or corporate entity. For general
            support, privacy enquiries, grievances, or copyright/takedown requests, contact{' '}
            <a
              href="mailto:uvora.contact@gmail.com"
              className="font-semibold text-[#3730A3] dark:text-[#A5B4FC] underline underline-offset-4 hover:opacity-85"
            >
              uvora.contact@gmail.com
            </a>{' '}
            or use the{' '}
            <Link to="/contact?from=/terms" className="underline underline-offset-4">
              Contact Us form
            </Link>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#0F141E] dark:text-[#F4F6F9]">
            9. Governing Law &amp; Jurisdiction
          </h2>
          <p>
            These terms are governed by the laws of India, without regard to conflict-of-law
            principles. Subject to any legally required jurisdictional exceptions or non-waivable
            statutory consumer protections, disputes arising in connection with UVORA are subject to
            the jurisdiction of the courts in Chennai, Tamil Nadu, India.
          </p>
        </section>

        <nav className="pt-5 border-t border-slate-200 dark:border-white/10 flex flex-wrap gap-5 text-xs font-semibold">
          <Link to="/privacy" className="text-[#6D28D9] dark:text-[#A78BFA] hover:underline underline-offset-4">
            Read Privacy Policy
          </Link>
          <Link to="/copyright" className="text-slate-600 dark:text-slate-300 hover:underline underline-offset-4">
            Copyright Policy
          </Link>
          <Link to="/help" className="text-slate-600 dark:text-slate-300 hover:underline underline-offset-4">
            Help Centre
          </Link>
          <Link to="/contact" className="text-slate-600 dark:text-slate-300 hover:underline underline-offset-4">
            Contact &amp; Support
          </Link>
        </nav>
      </div>
    </article>
  );
}
