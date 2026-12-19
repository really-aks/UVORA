import type { ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import { SurfaceCard } from '../../ui/SurfaceCard';
import {
  FILE_STUDIO_CATEGORIES,
  type FileProductCapability,
  getRelatedFileProducts,
} from '../../../lib/files/core';

export interface FileToolPageFrameProps {
  capability: FileProductCapability;
  children: ReactNode;
}

export function FileToolPageFrame({ capability, children }: FileToolPageFrameProps) {
  const category = FILE_STUDIO_CATEGORIES.find((c) => c.id === capability.subcategoryId);
  const related = getRelatedFileProducts(capability.id, 3);

  return (
    <div className="w-full space-y-5">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-between gap-2.5">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
          <li>
            <Link
              to="/"
              className="hover:text-[#081022] dark:hover:text-white underline-offset-2 hover:underline"
            >
              Home
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="w-3.5 h-3.5" />
          </li>
          <li>
            <Link
              to="/files"
              className="hover:text-[#081022] dark:hover:text-white underline-offset-2 hover:underline"
            >
              File Studio
            </Link>
          </li>
          {category && (
            <>
              <li aria-hidden="true">
                <ChevronRight className="w-3.5 h-3.5" />
              </li>
              <li>
                <Link
                  to={`/files/tools?category=${encodeURIComponent(category.slug)}`}
                  className="hover:text-[#081022] dark:hover:text-white underline-offset-2 hover:underline"
                >
                  {category.label}
                </Link>
              </li>
            </>
          )}
          <li aria-hidden="true">
            <ChevronRight className="w-3.5 h-3.5" />
          </li>
          <li aria-current="page" className="font-semibold text-[#081022] dark:text-slate-100">
            {capability.shortTitle}
          </li>
        </ol>

        <Link
          to="/files/tools"
          className="min-h-[40px] sm:min-h-[36px] px-3.5 rounded-full glass-frosted glass-interactive inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1124] dark:text-slate-100 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>All Tools</span>
        </Link>
      </nav>

      <SurfaceCard variant="solid" accentEdge="blue" className="p-4 sm:p-6 lg:p-7 space-y-5">
        <header className="pb-4 border-b border-slate-900/8 dark:border-white/10 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-semibold text-[#1D4ED8] dark:text-cyan-300">
              {category?.label ?? 'File & Document Studio'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{capability.inputFormatsLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Processed locally in your browser</span>
            </span>
          </div>

          <h1 className="font-display text-xl sm:text-2xl lg:text-[1.75rem] font-bold tracking-tight text-[#0A1124] dark:text-white leading-tight">
            {capability.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-[78ch]">
            {capability.summary}
          </p>
        </header>

        <section aria-label={`${capability.title} workspace`}>{children}</section>
      </SurfaceCard>

      <SurfaceCard variant="subtle" className="p-5 space-y-2.5">
        <h2 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
          Supported Formats &amp; Known Limitations
        </h2>
        <p className="text-xs text-slate-700 dark:text-slate-300">
          <span className="font-semibold">Inputs:</span> {capability.inputFormatsLabel}
          {' · '}
          <span className="font-semibold">Outputs:</span>{' '}
          {capability.outputFormats.map((f) => f.toUpperCase()).join(', ')}
        </p>
        <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-5">
          {capability.knownLimitations.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </SurfaceCard>

      {related.length > 0 && (
        <section aria-labelledby="related-tools-heading" className="space-y-3 pt-1">
          <h2
            id="related-tools-heading"
            className="font-display text-base font-bold text-[#0A1124] dark:text-white"
          >
            Related tools
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {related.map((item) => (
              <Link
                key={item.id}
                to={item.routePath}
                className="group rounded-[18px] border border-slate-300/75 dark:border-slate-700/75 bg-white/75 dark:bg-slate-900/55 p-4 transition-colors hover:border-[#3B82F6]/70 dark:hover:border-cyan-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#0A1124] dark:text-white group-hover:text-[#1D4ED8] dark:group-hover:text-cyan-300">
                    {item.shortTitle}
                  </h3>
                  <ArrowRight
                    className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-[#1D4ED8] dark:group-hover:text-cyan-300"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                  {item.summary}
                </p>
                <p className="mt-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {item.inputFormatsLabel}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
