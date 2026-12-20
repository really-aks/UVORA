import { type ReactNode, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { Link } from 'react-router';
import {
  FILE_STUDIO_CATEGORIES,
  type FileProductCapability,
  type FileStudioCategoryId,
  getRelatedFileProducts,
} from '../../../lib/files/core';
import {
  loadStudioPrefs,
  recordRecentStudioTool,
  subscribeStudioPrefs,
  togglePinnedStudioTool,
} from '../../../lib/storage/studioPrefsStorage';

const CATEGORY_HAIRLINE: Partial<Record<FileStudioCategoryId, string>> = {
  'sub-files-pdf': 'via-rose-500/70 dark:via-rose-400/75',
  'sub-files-tables': 'via-emerald-500/70 dark:via-emerald-400/75',
  'sub-files-images': 'via-amber-500/70 dark:via-amber-300/75',
  'sub-files-archive': 'via-indigo-500/70 dark:via-indigo-400/75',
  'sub-files-inspect': 'via-sky-500/70 dark:via-sky-300/75',
  'sub-files-structured': 'via-violet-500/70 dark:via-violet-400/75',
  'sub-files-docs': 'via-[#0F766E]/70 dark:via-[#5EEAD4]/75',
};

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
  const [isPinned, setIsPinned] = useState(() =>
    loadStudioPrefs().pinnedToolIds.includes(capability.id)
  );

  useEffect(() => {
    recordRecentStudioTool(capability.id);
    setIsPinned(loadStudioPrefs().pinnedToolIds.includes(capability.id));
    return subscribeStudioPrefs((prefs) => {
      setIsPinned(prefs.pinnedToolIds.includes(capability.id));
    });
  }, [capability.id]);

  const hairlineClass =
    CATEGORY_HAIRLINE[capability.subcategoryId] ?? 'via-[#0F766E]/70 dark:via-[#5EEAD4]/75';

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
      <div className="relative rounded-[18px] surface-flat overflow-hidden">
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent ${hairlineClass} to-transparent`}
        />

        {/* Workspace Header */}
        <header className="px-4 sm:px-6 lg:px-7 pt-5 pb-4 border-b uv-hairline flex flex-col md:flex-row md:items-start justify-between gap-4 bg-[#FAFBFD] dark:bg-[#0A0E16]">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#525D70] dark:text-[#94A3B8]">
              <span className="uv-spec-label text-[#0F766E] dark:text-[#5EEAD4]">
                {category?.shortLabel ?? 'File Studio'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[11px]">{capability.inputFormatsLabel}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-[1.85rem] font-bold tracking-[-0.025em] text-[#0B1120] dark:text-white leading-tight">
              {capability.title}
            </h1>
            <p className="text-sm text-[#46536B] dark:text-[#94A3B8] leading-relaxed max-w-[70ch]">
              {capability.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => togglePinnedStudioTool(capability.id)}
              aria-pressed={isPinned}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                isPinned
                  ? 'bg-amber-500/14 border-amber-500/35 text-amber-700 dark:text-amber-300'
                  : 'bg-white/50 dark:bg-white/[0.04] border-[#0B1120]/12 dark:border-white/12 text-[#394150] dark:text-[#CBD5E1] hover:border-amber-500/35 hover:text-amber-700 dark:hover:text-amber-300'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 shrink-0 ${isPinned ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span>{isPinned ? 'Pinned' : 'Pin tool'}</span>
            </button>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0F766E]/10 dark:bg-[#2DD4BF]/12 border border-[#0F766E]/20 dark:border-[#2DD4BF]/25 text-xs font-medium text-[#0F766E] dark:text-[#5EEAD4] whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Local RAM only</span>
            </div>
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
      <div className="rounded-[14px] surface-flat overflow-hidden">
        <button
          type="button"
          onClick={() => setSpecsOpen((prev) => !prev)}
          aria-expanded={specsOpen}
          className="w-full min-h-[48px] px-4 sm:px-5 flex items-center justify-between gap-3 text-left text-xs sm:text-sm font-semibold text-[#0B1120] dark:text-white hover:bg-white/40 dark:hover:bg-white/[0.03] cursor-pointer transition-colors"
        >
          <span>Supported formats &amp; known limitations</span>
          <ChevronDown
            className={`w-4 h-4 text-[#525D70] dark:text-[#94A3B8] transition-transform duration-150 ${
              specsOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {specsOpen && (
          <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-[#0B1120]/8 dark:border-white/8 space-y-2.5 text-xs text-[#46536B] dark:text-[#94A3B8]">
            <p>
              <span className="font-semibold text-[#0B1120] dark:text-white">Inputs:</span>{' '}
              <span className="font-mono">{capability.inputFormatsLabel}</span>
              {' · '}
              <span className="font-semibold text-[#0B1120] dark:text-white">Outputs:</span>{' '}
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
        <section aria-labelledby="related-tools-heading" className="pt-2 space-y-3">
          <h2
            id="related-tools-heading"
            className="uv-spec-label text-[#525D70] dark:text-[#94A3B8]"
          >
            Related tools in Studio
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {related.map((item) => (
              <Link
                key={item.id}
                to={item.routePath}
                className="group rounded-[14px] surface-flat p-4 hover:border-[#0F766E]/40 dark:hover:border-[#2DD4BF]/35 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#5EEAD4]"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#0B1120] dark:text-white group-hover:text-[#0F766E] dark:group-hover:text-[#5EEAD4] transition-colors">
                    {item.shortTitle}
                  </h3>
                  <ArrowRight
                    className="w-4 h-4 shrink-0 text-[#64748B] group-hover:text-[#0F766E] dark:group-hover:text-[#5EEAD4] group-hover:translate-x-0.5 transition-all"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1 text-xs text-[#46536B] dark:text-[#94A3B8] line-clamp-2">
                  {item.summary}
                </p>
                <p className="mt-2.5 font-mono text-[10px] tracking-[0.04em] text-[#525D70] dark:text-[#64748B]">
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
