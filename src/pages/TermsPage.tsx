import { Link } from 'react-router';

export default function TermsPage() {
  return (
    <article className="w-full max-w-3xl space-y-8 pb-14 uv-enter">
      <header className="border-t-2 border-[#6D28D9] dark:border-[#A78BFA] border-b border-b-slate-200 dark:border-b-white/10 pt-5 pb-6 space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6D28D9] dark:text-[#A78BFA]">
          Draft Terms · Owner / Legal Review Required
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0F141E] dark:text-[#F4F6F9]">
          Terms of Use
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          Usage guidelines for UVORA V1.0 and File &amp; Document Studio.
        </p>
      </header>

      <div className="rounded-[10px] border border-[#B45309]/30 dark:border-[#FBBF24]/30 border-t-2 border-t-[#B45309] dark:border-t-[#FBBF24] bg-white dark:bg-[#11151E] px-4 py-3.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
        <strong className="text-[#0F141E] dark:text-[#F4F6F9]">Draft requiring review:</strong> These
        Terms of Use are a plain-language draft for the UVORA V1.0 workspace. They have{' '}
        <strong className="text-[#0F141E] dark:text-[#F4F6F9]">not</strong> been reviewed by legal
        counsel and must be reviewed and finalized by the site owner (including entity name, contact
        details, and governing law) before formal public launch.
      </div>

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

        <nav className="pt-5 border-t border-slate-200 dark:border-white/10 flex flex-wrap gap-5 text-xs font-semibold">
          <Link to="/privacy" className="text-[#6D28D9] dark:text-[#A78BFA] hover:underline underline-offset-4">
            Read Privacy Policy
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
