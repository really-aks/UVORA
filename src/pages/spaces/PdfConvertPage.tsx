import { ArrowLeft, BookOpen, Layers, PenTool, RefreshCw, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import { PdfConvertView } from '../../features/files/PdfConvertView';
import { getFileProductCapability } from '../../lib/files/core';
import { LOCAL_NOTO_SANS_LICENSE_URL } from '../../lib/files/engines/pdfUnicodeFont';

export default function PdfConvertPage() {
  const capability = getFileProductCapability('file-pdf-convert');
  const viewerCapability = getFileProductCapability('file-pdf-viewer');
  const organizerCapability = getFileProductCapability('file-pdf-organizer');
  const markupCapability = getFileProductCapability('file-pdf-markup');

  return (
    <div className="w-full space-y-5">
      {/* Top Navigation Strip */}
      <div className="flex items-center justify-between gap-2.5 flex-wrap">
        <Link
          to="/spaces/tools"
          className="min-h-[44px] sm:min-h-[38px] px-3.5 rounded-full glass-frosted glass-interactive inline-flex items-center gap-2 text-xs font-semibold text-[#0A1124] dark:text-slate-100 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Tools</span>
        </Link>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            to={viewerCapability.routePath}
            className="min-h-[44px] sm:min-h-[38px] px-3.5 rounded-full glass-frosted glass-interactive inline-flex items-center gap-2 text-xs font-semibold text-[#0A1124] dark:text-slate-100 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{viewerCapability.shortTitle}</span>
          </Link>
          <Link
            to={organizerCapability.routePath}
            className="min-h-[44px] sm:min-h-[38px] px-3.5 rounded-full glass-frosted glass-interactive inline-flex items-center gap-2 text-xs font-semibold text-[#0A1124] dark:text-slate-100 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{organizerCapability.shortTitle}</span>
          </Link>
          <Link
            to={markupCapability.routePath}
            className="min-h-[44px] sm:min-h-[38px] px-3.5 rounded-full glass-frosted glass-interactive inline-flex items-center gap-2 text-xs font-semibold text-[#0A1124] dark:text-slate-100 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{markupCapability.shortTitle}</span>
          </Link>
        </div>
      </div>

      {/* Main Studio Stage */}
      <SurfaceCard variant="solid" accentEdge="cyan" className="p-4 sm:p-6 lg:p-7 space-y-5">
        <header className="pb-4 border-b border-slate-900/8 dark:border-white/10">
          <div className="flex items-start gap-3.5 min-w-0">
            <span className="w-11 h-11 rounded-[14px] border border-cyan-500/30 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 inline-flex items-center justify-center shrink-0 mt-0.5">
              <RefreshCw className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap text-xs text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-cyan-700 dark:text-cyan-300">
                  File &amp; Document Studio
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Runs locally</span>
                </span>
              </div>
              <h1 className="mt-1 font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0A1124] dark:text-white leading-tight">
                {capability.title}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-[76ch]">
                {capability.summary}
              </p>
            </div>
          </div>
        </header>

        <section aria-label={`${capability.title} workspace`}>
          <PdfConvertView />
        </section>
      </SurfaceCard>

      {/* Honest Known Limitations */}
      <SurfaceCard variant="subtle" className="p-5 space-y-2">
        <h2 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
          Scope &amp; Known Limitations
        </h2>
        <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-5">
          {capability.knownLimitations.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
          <li>
            PDF → Images exports are bounded by device-tier page ceilings (mobile: 20 pages at 2× / 40 at 1×; desktop: 60 at 2× / 120 at 1×) and 4096×4096 px canvas caps to prevent browser out-of-memory crashes.
          </li>
          <li>
            Text/Markdown → PDF embeds local unmodified Noto Sans Regular (
            <a
              href={LOCAL_NOTO_SANS_LICENSE_URL}
              target="_blank"
              rel="noreferrer"
              className="underline text-blue-600 dark:text-blue-400"
            >
              SIL OFL 1.1
            </a>
            ) with subsetting; complex nested HTML/CSS layouts or GFM tables are not rendered as browser CSS.
          </li>
        </ul>
      </SurfaceCard>
    </div>
  );
}
