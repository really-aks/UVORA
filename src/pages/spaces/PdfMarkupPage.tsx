import { ArrowLeft, BookOpen, Layers, PenTool, RefreshCw, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import { PdfMarkupView } from '../../features/files/PdfMarkupView';
import { getFileProductCapability } from '../../lib/files/core';
import { LOCAL_NOTO_SANS_LICENSE_URL } from '../../lib/files/engines/pdfUnicodeFont';

export default function PdfMarkupPage() {
  const capability = getFileProductCapability('file-pdf-markup');
  const viewerCapability = getFileProductCapability('file-pdf-viewer');
  const organizerCapability = getFileProductCapability('file-pdf-organizer');
  const convertCapability = getFileProductCapability('file-pdf-convert');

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
            to={convertCapability.routePath}
            className="min-h-[44px] sm:min-h-[38px] px-3.5 rounded-full glass-frosted glass-interactive inline-flex items-center gap-2 text-xs font-semibold text-[#0A1124] dark:text-slate-100 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{convertCapability.shortTitle}</span>
          </Link>
        </div>
      </div>

      {/* Main Studio Stage */}
      <SurfaceCard variant="solid" accentEdge="blue" className="p-4 sm:p-6 lg:p-7 space-y-5">
        <header className="pb-4 border-b border-slate-900/8 dark:border-white/10">
          <div className="flex items-start gap-3.5 min-w-0">
            <span className="w-11 h-11 rounded-[14px] border border-blue-500/30 bg-blue-500/12 text-blue-700 dark:text-blue-300 inline-flex items-center justify-center shrink-0 mt-0.5">
              <PenTool className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap text-xs text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-blue-700 dark:text-blue-300">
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
          <PdfMarkupView />
        </section>
      </SurfaceCard>

      {/* Honest Known Limitations & Font License */}
      <SurfaceCard variant="subtle" className="p-5 space-y-2">
        <h2 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
          Scope, Security Boundaries &amp; Font Attribution
        </h2>
        <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-5">
          {capability.knownLimitations.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
          <li>
            Rectangle boxes and ink strokes are visual overlays only and <strong>do not redact or erase</strong> underlying PDF text streams.
          </li>
          <li>
            Visual Signature Stamps embed a graphical PNG/JPEG image and are <strong>not</strong> cryptographic PKI digital signatures.
          </li>
          <li>
            Unicode PDF text embedding uses local unmodified Noto Sans Regular licensed under{' '}
            <a
              href={LOCAL_NOTO_SANS_LICENSE_URL}
              target="_blank"
              rel="noreferrer"
              className="underline text-blue-600 dark:text-blue-400"
            >
              SIL Open Font License 1.1
            </a>{' '}
            (covers Latin, Latin-Extended, Greek, Cyrillic, and symbols such as ₹ and €; CJK, Devanagari, Arabic, and emoji are not bundled and will report an explicit error rather than being stripped).
          </li>
        </ul>
      </SurfaceCard>
    </div>
  );
}
