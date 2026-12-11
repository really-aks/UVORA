import { FileText } from 'lucide-react';
import { Link } from 'react-router';
import { SurfaceCard } from '../components/ui/SurfaceCard';

export default function TermsPage() {
  return (
    <div className="w-full max-w-3xl space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB] dark:text-cyan-300">
          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Informational Notice</span>
        </div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
          Terms of Use Overview
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Practical usage guidelines for UVORA’s client-side tools, guides, and copyable templates.
        </p>
      </div>

      {/* Draft Disclaimer */}
      <div className="rounded-[16px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
        <strong>Informational draft:</strong> These usage guidelines describe intended use of the current UVORA client-side application and have not been reviewed by legal counsel for formal commercial deployment.
      </div>

      <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
            1. Client-Side Utilities &amp; Verification
          </h2>
          <p>
            UVORA’s browser utilities—including unit conversion, JSON formatting, encoding/UUID generation, color contrast calculation, math/date calculations, and Markdown preview—are provided as-is for day-to-day convenience. Always independently verify outputs used in safety-critical, financial, medical, legal, or production security systems.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
            2. Local Storage Responsibility
          </h2>
          <p>
            Because UVORA stores Library bookmarks, collections, reading history, and preferences solely inside your local browser storage, clearing browser site data, using private browsing modes, or switching devices will reset that local state.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
            3. Guides &amp; Copyable Templates
          </h2>
          <p>
            Templates and reference checklists provided in the Resources Space are designed to be copied and adapted for your own projects and documentation workflows.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
            4. External Links &amp; Third-Party References
          </h2>
          <p>
            Where entries reference external concepts, standards (such as WCAG 2.1 or ISO 8601), or third-party resources, UVORA is not responsible for external websites or services outside this application.
          </p>
        </section>

        <div className="pt-2 border-t border-slate-900/8 dark:border-white/8 flex flex-wrap gap-4 text-xs font-semibold">
          <Link to="/legal/privacy" className="text-[#2563EB] dark:text-cyan-300 hover:underline">
            Read Privacy Overview
          </Link>
          <Link to="/help" className="text-slate-600 dark:text-slate-300 hover:underline">
            Help Centre &amp; FAQs
          </Link>
          <Link to="/more" className="text-slate-600 dark:text-slate-300 hover:underline">
            Back to More
          </Link>
        </div>
      </SurfaceCard>
    </div>
  );
}
