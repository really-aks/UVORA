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
  'sub-files-pdf': 'bg-[#B91C1C]/75 dark:bg-[#F87171]/75',
  'sub-files-tables': 'bg-[#15803D]/75 dark:bg-[#4ADE80]/75',
  'sub-files-images': 'bg-[#B45309]/75 dark:bg-[#F59E0B]/75',
  'sub-files-archive': 'bg-[#3730A3]/75 dark:bg-[#A5B4FC]/75',
  'sub-files-inspect': 'bg-[#0369A1]/75 dark:bg-[#38BDF8]/75',
  'sub-files-structured': 'bg-[#6D28D9]/75 dark:bg-[#C4B5FD]/75',
  'sub-files-docs': 'bg-[#0F766E]/75 dark:bg-[#2DD4BF]/75',
};

export interface FileToolPageFrameProps {
  capability: FileProductCapability;
  children: ReactNode;
}

/**
 * Focused Desktop-Grade Workspace Frame for all active File & Document Studio tools.
 * Clean archival chrome keeps maximum contrast and room for the active tool canvas.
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
    CATEGORY_HAIRLINE[capability.subcategoryId] ?? 'bg-[#0F766E]/75 dark:bg-[#2DD4BF]/75';

  return (
    <div className="w-full space-y-6 pb-8">
      {/* Compact Workspace Breadcrumb Strip */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center justify-between gap-2.5 text-xs"
      >
        <ol className="flex flex-wrap items-center gap-1.5 text-[#586071] dark:text-[#8D97A7]">
          <li>
            <Link
              to="/files"
              className="hover:text-[#141821] dark:hover:text-white transition-colors"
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
                  className="hover:text-[#141821] dark:hover:text-white transition-colors"
                >
                  {category.shortLabel}
                </Link>
              </li>
            </>
          )}
          <li aria-hidden="true">
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          </li>
          <li aria-current="page" className="font-semibold text-[#141821] dark:text-[#F2F4F7]">
            {capability.shortTitle}
          </li>
        </ol>

        <Link
          to="/files/tools"
          className="h-8 px-3 rounded-[7px] border border-[#141821]/14 dark:border-white/14 bg-white dark:bg-[#121620] hover:border-[#0F766E]/55 dark:hover:border-[#2DD4BF]/55 inline-flex items-center gap-1.5 font-medium text-[#141821] dark:text-[#F2F4F7] whitespace-nowrap transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>All Tools</span>
        </Link>
      </nav>

      {/* Focused Workspace Surface */}
      <div className="relative rounded-[12px] bg-white dark:bg-[#121620] border border-[#141821]/[0.12] dark:border-white/[0.11] overflow-hidden">
        <span aria-hidden="true" className={`block w-full h-[2px] ${hairlineClass}`} />

        {/* Utility Header */}
        <header className="px-4 sm:px-6 lg:px-7 py-5 border-b border-[#141821]/[0.1] dark:border-white/[0.09] bg-[#FAF9F6] dark:bg-[#0E1118] flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#586071] dark:text-[#8D97A7]">
              <span className="font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                {category?.shortLabel ?? 'File Studio'}
              </span>
              <span aria-hidden="true">/</span>
              <span className="font-mono text-[11px]">{capability.inputFormatsLabel}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-[1.85rem] font-bold tracking-[-0.025em] text-[#141821] dark:text-[#F2F4F7] leading-tight">
              {capability.title}
            </h1>
            <p className="text-sm text-[#4C5565] dark:text-[#9AA5B6] leading-relaxed max-w-[70ch]">
              {capability.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => togglePinnedStudioTool(capability.id)}
              aria-pressed={isPinned}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-[7px] text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                isPinned
                  ? 'bg-[#B45309]/10 dark:bg-[#F59E0B]/15 border-[#B45309]/35 dark:border-[#F59E0B]/35 text-[#B45309] dark:text-[#F59E0B]'
                  : 'bg-white dark:bg-[#121620] border-[#141821]/14 dark:border-white/14 text-[#3F4756] dark:text-[#CFD6E2] hover:border-[#B45309]/40 dark:hover:border-[#F59E0B]/40'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 shrink-0 ${isPinned ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span>{isPinned ? 'Pinned' : 'Pin tool'}</span>
            </button>
            <div className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[7px] bg-[#0F766E]/8 dark:bg-[#2DD4BF]/10 border border-[#0F766E]/20 dark:border-[#2DD4BF]/25 text-xs font-medium text-[#0F766E] dark:text-[#5EEAD4] whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Local RAM only</span>
            </div>
          </div>
        </header>

        {/* Active Tool Canvas */}
        <section
          aria-label={`${capability.title} workspace`}
          className="p-4 sm:p-6 lg:p-7"
        >
          {children}
        </section>
      </div>

      {/* Collapsible Technical Specs & Known Limitations */}
      <div className="border-t border-b border-[#141821]/[0.12] dark:border-white/[0.11]">
        <button
          type="button"
          onClick={() => setSpecsOpen((prev) => !prev)}
          aria-expanded={specsOpen}
          className="w-full min-h-[48px] px-1 flex items-center justify-between gap-3 text-left text-xs sm:text-sm font-semibold text-[#141821] dark:text-[#F2F4F7] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] cursor-pointer transition-colors"
        >
          <span>Supported formats &amp; known limitations</span>
          <ChevronDown
            className={`w-4 h-4 text-[#586071] dark:text-[#8D97A7] transition-transform duration-150 ${
              specsOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {specsOpen && (
          <div className="pb-5 pt-1 space-y-2.5 text-xs text-[#4C5565] dark:text-[#9AA5B6]">
            <p>
              <span className="font-semibold text-[#141821] dark:text-[#F2F4F7]">Inputs:</span>{' '}
              <span className="font-mono">{capability.inputFormatsLabel}</span>
              {' · '}
              <span className="font-semibold text-[#141821] dark:text-[#F2F4F7]">Outputs:</span>{' '}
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

      {/* Related Studio Tools — Clean Hairline Row */}
      {related.length > 0 && (
        <section aria-labelledby="related-tools-heading" className="pt-2 space-y-3">
          <h2
            id="related-tools-heading"
            className="font-display text-sm font-semibold text-[#141821] dark:text-[#F2F4F7]"
          >
            Related tools in Studio
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#141821]/[0.1] dark:divide-white/[0.1] border-t border-b border-[#141821]/[0.1] dark:border-white/[0.1]">
            {related.map((item) => (
              <Link
                key={item.id}
                to={item.routePath}
                className="group py-4 sm:px-5 first:sm:pl-0 last:sm:pr-0 flex flex-col justify-between gap-2 hover:bg-[#141821]/[0.02] dark:hover:bg-white/[0.02] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF]"
              >
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[#141821] dark:text-[#F2F4F7] group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] transition-colors">
                      {item.shortTitle}
                    </h3>
                    <ArrowRight
                      className="w-4 h-4 shrink-0 text-[#586071] group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] group-hover:translate-x-0.5 transition-all"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-xs text-[#4C5565] dark:text-[#9AA5B6] line-clamp-2">
                    {item.summary}
                  </p>
                </div>
                <p className="font-mono text-[10.5px] text-[#586071] dark:text-[#7D899C]">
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
