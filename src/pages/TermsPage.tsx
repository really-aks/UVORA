import { FileText } from 'lucide-react';
import { Link } from 'react-router';
import { SurfaceCard } from '../components/ui/SurfaceCard';

export default function TermsPage() {
  return (
    <div className="w-full max-w-3xl space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB] dark:text-cyan-300">
          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Draft Terms · Owner / Legal Review Required</span>
        </div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
          Terms of Use
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Usage guidelines for UVORA V1.0 and File &amp; Document Studio.
        </p>
      </div>

      <div className="rounded-[16px] border border-amber-500/35 bg-amber-500/12 px-4 py-3 text-xs text-amber-950 dark:text-amber-100 leading-relaxed">
        <strong>Draft requiring review:</strong> These Terms of Use are a plain-language draft for
        the UVORA V1.0 workspace. They have <strong>not</strong> been reviewed by legal counsel and
        must be reviewed and finalized by the site owner (including entity name, contact details,
        and governing law) before formal public launch.
      </div>

      <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
            1. Acceptable Use
          </h2>
          <p>
            You may use UVORA’s browser-local tools only for lawful tasks and files you have the
            right to access, inspect, or convert. Do not attempt to abuse hosting infrastructure,
            redistribute malicious files, or bypass security restrictions.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
            2. Your Files &amp; Rights
          </h2>
          <p>
            Because File &amp; Document Studio processes files directly in your browser without
            uploading them to a UVORA server, you retain all ownership and rights to your files and
            outputs. Keep your own backups of important originals.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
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
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
            4. No Warranty
          </h2>
          <p>
            UVORA is provided “as is” without warranties of any kind, whether express or implied.
            Always independently verify critical outputs — including checksums, converted images,
            PDF exports, and spreadsheet conversions — before relying on them in legal, financial,
            medical, or safety-critical workflows.
          </p>
        </section>

        <div className="pt-2 border-t border-slate-900/8 dark:border-white/8 flex flex-wrap gap-4 text-xs font-semibold">
          <Link to="/privacy" className="text-[#2563EB] dark:text-cyan-300 hover:underline">
            Read Privacy Policy
          </Link>
          <Link to="/help" className="text-slate-600 dark:text-slate-300 hover:underline">
            Help Centre
          </Link>
          <Link to="/contact" className="text-slate-600 dark:text-slate-300 hover:underline">
            Contact &amp; Support
          </Link>
        </div>
      </SurfaceCard>
    </div>
  );
}
