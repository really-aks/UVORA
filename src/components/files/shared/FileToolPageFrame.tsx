import { type ReactNode, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router';
import {
  FILE_STUDIO_CATEGORIES,
  type FileProductCapability,
  getRelatedFileProducts,
} from '../../../lib/files/core';

export interface FileToolPageFrameProps {
  capability: FileProductCapability;
  children: ReactNode;
}

/**
 * Focused Application Workspace Frame for active File & Document Studio tools.
 * Maximizes working area for the active tool, provides clear breadcrumb navigation,
 * Technical Teal top hairline, and collapsible format/limitation specs.
 */
export function FileToolPageFrame({ capability, children }: FileToolPageFrameProps) {
  const category = FILE_STUDIO_CATEGORIES.find((c) => c.id === capability.subcategoryId);
  const related = getRelatedFileProducts(capability.id, 3);
  const [specsOpen, setSpecsOpen] = useState(false);

  return (
    <div className="w-full space-y-5 pb-6">
      {/* Compact Workspace Navigation Strip */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center justify-between gap-2.5 text-xs"
      >
        <ol className="flex flex-wrap items-center gap-1.5 text-[#5B6475] dark:text-[#8D97A8]">
          <li>
            <Link
              to="/files"
              className="hover:text-[#0F141E] dark:hover:text-white transition-colors"
            >
              File Studio
            </Link>
          </li>
          {category && (
            <>
              <li aria-hidden="true">
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              </li>
              <li>
                <Link
                  to={`/files/tools?category=${encodeURIComponent(category.slug)}`}
                  className="hover:text-[#0F141E] dark:hover:text-white transition-colors"
                >
                  {category.shortLabel}
                </Link>
              </li>
            </>
          )}
          <li aria-hidden="true">
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          </li>
          <li aria-current="page" className="font-semibold text-[#0F141E] dark:text-white">
            {capability.shortTitle}
          </li>
        </ol>

        <Link
          to="/files/tools"
          className="h-8 px-3 rounded-[8px] border border-[#0F141E]/14 dark:border-[#F4F6F9]/14 bg-white dark:bg-[#11151D] hover:border-[#0F766E]/50 dark:hover:border-[#2DD4BF]/50 inline-flex items-center gap-1.5 font-medium text-[#0F141E] dark:text-[#F4F6F9] whitespace-nowrap transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>All Tools</span>
        </Link>
      </nav>

      {/* Main Software Workspace Canvas */}
      <div className="relative rounded-[14px] border border-[#0F141E]/12 dark:border-[#F4F6F9]/12 bg-white dark:bg-[#11151D] overflow-hidden">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#0F766E] dark:bg-[#2DD4BF]"
        />

        {/* Workspace Header */}
        <header className="px-4 sm:px-6 lg:px-7 pt-5 pb-4 border-b border-[#0F141E]/10 dark:border-[#F4F6F9]/10 flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5B6475] dark:text-[#8D97A8]">
              <span className="font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                {category?.shortLabel ?? 'File Studio'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[11px]">{capability.inputFormatsLabel}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-[-0.02em] text-[#0F141E] dark:text-white leading-tight">
              {capability.title}
            </h1>
            <p className="text-sm text-[#394150] dark:text-[#CBD2DE] leading-relaxed max-w-[70ch]">
              {capability.summary}
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] shrink-0 md:pt-1">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Processed locally</span>
          </div>
        </header>

        {/* Active Tool Area */}
        <section
          aria-label={`${capability.title} workspace`}
          className="p-4 sm:p-6 lg:p-7"
        >
          {children}
        </section>
      </div>

      {/* Collapsible Technical Specs & Known Limitations */}
      <div className="rounded-[12px] border border-[#0F141E]/10 dark:border-[#F4F6F9]/10 bg-[#EFF1F5]/70 dark:bg-[#11151D]/60 overflow-hidden">
        <button
          type="button"
          onClick={() => setSpecsOpen((prev) => !prev)}
          aria-expanded={specsOpen}
          className="w-full min-h-[46px] px-4 sm:px-5 flex items-center justify-between gap-3 text-left text-xs sm:text-sm font-semibold text-[#0F141E] dark:text-white hover:bg-[#0F141E]/[0.03] dark:hover:bg-white/[0.03] cursor-pointer transition-colors"
        >
          <span>Supported formats &amp; known limitations</span>
          <ChevronDown
            className={`w-4 h-4 text-[#5B6475] dark:text-[#8D97A8] transition-transform duration-150 ${
              specsOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {specsOpen && (
          <div className="px-4 sm:px-5 pb-4 pt-1 border-t border-[#0F141E]/8 dark:border-[#F4F6F9]/8 space-y-2.5 text-xs text-[#394150] dark:text-[#CBD2DE]">
            <p>
              <span className="font-semibold text-[#0F141E] dark:text-white">Inputs:</span>{' '}
              <span className="font-mono">{capability.inputFormatsLabel}</span>
              {' · '}
              <span className="font-semibold text-[#0F141E] dark:text-white">Outputs:</span>{' '}
              <span className="font-mono">
                {capability.outputFormats.map((f) => f.toUpperCase()).join(', ')}
              </span>
            </p>
            <ul className="space-y-1.5 list-disc pl-5 leading-relaxed">
              {capability.knownLimitations.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Contextual Related Tools Strip */}
      {related.length > 0 && (
        <section aria-labelledby="related-tools-heading" className="pt-2 space-y-2.5">
          <h2
            id="related-tools-heading"
            className="text-xs font-semibold text-[#5B6475] dark:text-[#8D97A8]"
          >
            Related tools in Studio
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {related.map((item) => (
              <Link
                key={item.id}
                to={item.routePath}
                className="group rounded-[12px] border border-[#0F141E]/10 dark:border-[#F4F6F9]/10 bg-white dark:bg-[#11151D] p-4 transition-colors hover:border-[#0F766E]/55 dark:hover:border-[#2DD4BF]/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF]"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#0F141E] dark:text-white group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] transition-colors">
                    {item.shortTitle}
                  </h3>
                  <ArrowRight
                    className="w-4 h-4 shrink-0 text-[#5B6475] dark:text-[#8D97A8] group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] transition-colors"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1 text-xs text-[#5B6475] dark:text-[#8D97A8] line-clamp-2">
                  {item.summary}
                </p>
                <p className="mt-2 font-mono text-[11px] text-[#5B6475] dark:text-[#8D97A8]">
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
