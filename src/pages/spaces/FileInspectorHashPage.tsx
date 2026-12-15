import { ArrowLeft, FolderArchive, FileSearch, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import { FileInspectorHashView } from '../../features/files/FileInspectorHashView';
import { getFileProductCapability } from '../../lib/files/core';

export default function FileInspectorHashPage() {
  const capability = getFileProductCapability('file-inspector-hash');
  const zipCapability = getFileProductCapability('file-archive-inspector');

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
            to={zipCapability.routePath}
            className="min-h-[44px] sm:min-h-[38px] px-3.5 rounded-full glass-frosted glass-interactive inline-flex items-center gap-2 text-xs font-semibold text-[#0A1124] dark:text-slate-100 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <FolderArchive className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{zipCapability.shortTitle}</span>
          </Link>
          <Link
            to="/files"
            className="min-h-[44px] sm:min-h-[38px] px-3.5 rounded-full glass-frosted glass-interactive inline-flex items-center gap-2 text-xs font-semibold text-[#0A1124] dark:text-slate-100 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <span>File Workspace</span>
          </Link>
        </div>
      </div>

      {/* Main Studio Stage */}
      <SurfaceCard variant="solid" accentEdge="blue" className="p-4 sm:p-6 lg:p-7 space-y-5">
        <header className="pb-4 border-b border-slate-900/8 dark:border-white/10">
          <div className="flex items-start gap-3.5 min-w-0">
            <span className="w-11 h-11 rounded-[14px] border border-blue-500/30 bg-blue-500/12 text-[#1D4ED8] dark:text-cyan-300 inline-flex items-center justify-center shrink-0 mt-0.5">
              <FileSearch className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap text-xs text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-[#1D4ED8] dark:text-cyan-300">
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
          <FileInspectorHashView />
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
            Magic-byte inspection verifies file headers and container structure only — it is not an antivirus or malware scanner.
          </li>
        </ul>
      </SurfaceCard>
    </div>
  );
}
