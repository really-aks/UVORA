import { useMemo } from 'react';
import {
  Archive,
  ArrowRight,
  ArrowUpRight,
  Code2,
  FileSpreadsheet,
  FileText,
  Files,
  Image as ImageIcon,
  Layers,
  Search,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { EDITORIAL_MEDIA } from '../../assets/editorial';
import { EditorialVisual } from '../../components/ui/EditorialVisual';
import {
  ACTIVE_FILE_STUDIO_PRODUCTS,
  FILE_STUDIO_CATEGORIES,
  type FileStudioCategoryId,
  MULTI_FILE_WORKFLOWS,
  getFileProductsByCategory,
} from '../../lib/files/core';

const CATEGORY_ICON_MAP: Record<FileStudioCategoryId, typeof FileText> = {
  'sub-files-docs': FileText,
  'sub-files-tables': FileSpreadsheet,
  'sub-files-pdf': Layers,
  'sub-files-images': ImageIcon,
  'sub-files-archive': Archive,
  'sub-files-inspect': Wrench,
  'sub-files-structured': Code2,
  'sub-files-workflows': Files,
};

export interface FileStudioPageProps {
  mode?: 'studio' | 'directory';
}

export default function FileStudioPage({ mode = 'studio' }: FileStudioPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const selectedCategorySlug = searchParams.get('category') ?? 'all';
  const sortMode = searchParams.get('sort') === 'az' ? 'az' : 'common';

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const selectedCategory = useMemo(
    () => FILE_STUDIO_CATEGORIES.find((c) => c.slug === selectedCategorySlug) ?? null,
    [selectedCategorySlug]
  );

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = ACTIVE_FILE_STUDIO_PRODUCTS.slice();
    if (selectedCategory && selectedCategory.id !== 'sub-files-workflows') {
      list = list.filter((tool) => tool.subcategoryId === selectedCategory.id);
    }
    if (q) {
      list = list.filter((tool) => {
        const haystack = [
          tool.title,
          tool.shortTitle,
          tool.summary,
          tool.inputFormatsLabel,
          ...tool.outputFormats,
          ...tool.searchKeywords,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      });
    }
    if (sortMode === 'az') {
      list.sort((a, b) => a.shortTitle.localeCompare(b.shortTitle));
    }
    return list;
  }, [query, selectedCategory, sortMode]);

  const showWorkflows =
    selectedCategory?.id === 'sub-files-workflows' ||
    (selectedCategorySlug === 'all' && !query.trim());

  const showToolsSection = selectedCategory?.id !== 'sub-files-workflows';

  return (
    <div className="w-full space-y-8 pb-8">
      {/* Compact Application Header (Technical Teal Identity) */}
      <header className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch pb-6 border-b border-[#0F141E]/12 dark:border-[#F4F6F9]/12">
        <div className="lg:col-span-8 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF]">
              <span className="font-semibold">File &amp; Document Studio</span>
              <span aria-hidden="true" className="text-[#5B6475]/50 dark:text-[#8D97A8]/50">
                ·
              </span>
              <span className="inline-flex items-center gap-1 text-[#394150] dark:text-[#CBD2DE]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                Browser-local processing
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#0F141E] dark:text-white leading-tight">
              {mode === 'directory'
                ? 'Tool & Format Directory'
                : 'Local File Workspace'}
            </h1>
            <p className="text-sm sm:text-[15px] text-[#394150] dark:text-[#CBD2DE] leading-relaxed max-w-[60ch]">
              {ACTIVE_FILE_STUDIO_PRODUCTS.length} verified utilities across documents, spreadsheets, PDFs, images, ZIP archives, and structured text. Open a tool to process files directly inside browser memory.
            </p>
          </div>

          {/* Search + Sort Command Bar */}
          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center pt-1">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5B6475] dark:text-[#8D97A8] pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setParam('q', e.target.value || null)}
                placeholder="Filter by tool, format, or extension (pdf, csv, webp, sha-256)…"
                aria-label="Search File Studio tools"
                className="w-full min-h-[44px] rounded-[10px] border border-[#0F141E]/16 dark:border-[#F4F6F9]/16 bg-white dark:bg-[#11151D] pl-10 pr-10 text-sm text-[#0F141E] dark:text-white placeholder:text-[#5B6475] dark:placeholder:text-[#8D97A8] focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#2DD4BF]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setParam('q', null)}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-[#5B6475] hover:bg-[#0F141E]/6 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <select
              id="fs-sort"
              aria-label="Sort tools"
              value={sortMode}
              onChange={(e) => setParam('sort', e.target.value === 'az' ? 'az' : null)}
              className="min-h-[44px] rounded-[10px] border border-[#0F141E]/16 dark:border-[#F4F6F9]/16 bg-white dark:bg-[#11151D] px-3.5 text-xs sm:text-sm font-medium text-[#0F141E] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#2DD4BF] shrink-0"
            >
              <option value="common">Most common</option>
              <option value="az">Name (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="hidden lg:block lg:col-span-4 rounded-[12px] overflow-hidden border border-[#0F141E]/10 dark:border-[#F4F6F9]/10">
          <EditorialVisual
            src={EDITORIAL_MEDIA.studioWorkspace}
            alt="Minimalist desk composition of cotton paper sheets, metal ruler, and optical lens"
            aspectClass="h-full min-h-[168px]"
            priority
          />
        </div>
      </header>

      {/* Main Application Layout: Persistent Category Rail (Desktop) + Scroll Strip (Mobile) */}
      <div className="grid grid-cols-1 lg:grid-cols-[224px_minmax(0,1fr)] gap-8 items-start">
        {/* Category Rail */}
        <aside aria-label="Studio categories" className="lg:sticky lg:top-24">
          <p className="hidden lg:block text-xs font-semibold text-[#5B6475] dark:text-[#8D97A8] px-3 mb-2">
            Workspace categories
          </p>
          <div
            role="group"
            aria-label="Filter by category"
            className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible no-scrollbar pb-1 lg:pb-0"
          >
            <button
              type="button"
              onClick={() => setParam('category', null)}
              aria-pressed={selectedCategorySlug === 'all'}
              className={`min-h-[38px] px-3 rounded-[8px] flex items-center justify-between gap-2 text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedCategorySlug === 'all'
                  ? 'bg-[#0F766E]/12 dark:bg-[#2DD4BF]/14 text-[#0F766E] dark:text-[#2DD4BF] font-semibold'
                  : 'text-[#394150] dark:text-[#CBD2DE] hover:bg-[#0F141E]/5 dark:hover:bg-white/6 font-medium'
              }`}
            >
              <span>All tools</span>
              <span className="font-mono text-[11px] tabular-nums opacity-75">
                {ACTIVE_FILE_STUDIO_PRODUCTS.length}
              </span>
            </button>

            {FILE_STUDIO_CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICON_MAP[cat.id] ?? FileText;
              const count =
                cat.id === 'sub-files-workflows'
                  ? MULTI_FILE_WORKFLOWS.length
                  : getFileProductsByCategory(cat.id).length;
              const active = selectedCategorySlug === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setParam('category', cat.slug)}
                  aria-pressed={active}
                  className={`min-h-[38px] px-3 rounded-[8px] flex items-center justify-between gap-2 text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#0F766E]/12 dark:bg-[#2DD4BF]/14 text-[#0F766E] dark:text-[#2DD4BF] font-semibold'
                      : 'text-[#394150] dark:text-[#CBD2DE] hover:bg-[#0F141E]/5 dark:hover:bg-white/6 font-medium'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Icon className="w-3.5 h-3.5 shrink-0 opacity-80" aria-hidden="true" />
                    <span className="truncate">{cat.shortLabel}</span>
                  </span>
                  <span className="font-mono text-[11px] tabular-nums opacity-70">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Workspace Content */}
        <div className="space-y-10 min-w-0">
          {/* Active Tool Grid */}
          {showToolsSection && (
            <section aria-labelledby="catalogue-heading" className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <h2
                  id="catalogue-heading"
                  className="font-display text-xl font-bold text-[#0F141E] dark:text-white"
                >
                  {selectedCategory ? selectedCategory.label : 'Active Tools'}
                </h2>
                <p className="font-mono text-xs tabular-nums text-[#5B6475] dark:text-[#8D97A8]">
                  {filteredTools.length} / {ACTIVE_FILE_STUDIO_PRODUCTS.length}
                </p>
              </div>

              {filteredTools.length === 0 ? (
                <div className="rounded-[12px] border border-[#0F141E]/12 dark:border-[#F4F6F9]/12 bg-white dark:bg-[#11151D] p-10 text-center space-y-3">
                  <p className="font-display text-lg font-bold text-[#0F141E] dark:text-white">
                    No tools matched “{query}”
                  </p>
                  <p className="text-sm text-[#5B6475] dark:text-[#8D97A8]">
                    Try searching by format (PDF, CSV, XLSX, DOCX, PNG, WebP, ZIP, JSON, XML) or clear filters.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchParams({}, { replace: true })}
                    className="min-h-[40px] px-4 rounded-[8px] bg-[#0F766E] dark:bg-[#2DD4BF] text-white dark:text-[#090B10] text-xs font-semibold cursor-pointer"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {filteredTools.map((tool) => {
                    const Icon = CATEGORY_ICON_MAP[tool.subcategoryId] ?? FileText;
                    const cat = FILE_STUDIO_CATEGORIES.find((c) => c.id === tool.subcategoryId);
                    return (
                      <Link
                        key={tool.id}
                        to={tool.routePath}
                        className="group rounded-[12px] border border-[#0F141E]/11 dark:border-[#F4F6F9]/11 bg-white dark:bg-[#11151D] p-4 sm:p-5 flex flex-col justify-between gap-4 transition-[border-color,transform] duration-150 hover:border-[#0F766E]/60 dark:hover:border-[#2DD4BF]/55 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF]"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <span className="w-9 h-9 rounded-[8px] bg-[#0F766E]/10 dark:bg-[#2DD4BF]/12 text-[#0F766E] dark:text-[#2DD4BF] inline-flex items-center justify-center shrink-0">
                              <Icon className="w-4 h-4" aria-hidden="true" />
                            </span>
                            <ArrowUpRight
                              className="w-4 h-4 shrink-0 text-[#5B6475] dark:text-[#8D97A8] group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] transition-colors"
                              aria-hidden="true"
                            />
                          </div>

                          <div className="space-y-1">
                            <p className="text-[11px] font-medium text-[#5B6475] dark:text-[#8D97A8]">
                              {cat?.shortLabel ?? 'File Studio'}
                            </p>
                            <h3 className="font-display text-base font-bold text-[#0F141E] dark:text-white group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] leading-snug transition-colors">
                              {tool.title}
                            </h3>
                            <p className="text-xs sm:text-[13px] text-[#5B6475] dark:text-[#8D97A8] leading-relaxed line-clamp-2">
                              {tool.summary}
                            </p>
                          </div>
                        </div>

                        <div className="pt-2.5 border-t border-[#0F141E]/8 dark:border-[#F4F6F9]/8 flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono text-[#394150] dark:text-[#CBD2DE] truncate">
                            {tool.inputFormatsLabel}
                          </span>
                          <span className="text-[#0F766E] dark:text-[#2DD4BF] font-medium shrink-0">
                            Open
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Multi-file Workflows — Clean Horizontal Pipeline Ledger */}
          {showWorkflows && (
            <section aria-labelledby="workflows-heading" className="space-y-3 pt-2">
              <div className="space-y-0.5">
                <h2
                  id="workflows-heading"
                  className="font-display text-xl font-bold text-[#0F141E] dark:text-white"
                >
                  Multi-file Workflows
                </h2>
                <p className="text-xs sm:text-sm text-[#5B6475] dark:text-[#8D97A8]">
                  Batch pipelines built to combine, package, compare, or convert multiple files in one pass.
                </p>
              </div>
              <div className="divide-y divide-[#0F141E]/10 dark:divide-[#F4F6F9]/10 border-t border-b border-[#0F141E]/12 dark:border-[#F4F6F9]/12">
                {MULTI_FILE_WORKFLOWS.map((wf) => (
                  <Link
                    key={wf.id}
                    to={wf.to}
                    className="group py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#0F766E]/[0.03] dark:hover:bg-[#2DD4BF]/[0.04] -mx-2 px-2 rounded-[8px] transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <h3 className="font-display text-base font-bold text-[#0F141E] dark:text-white group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] transition-colors">
                        {wf.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#5B6475] dark:text-[#8D97A8] max-w-[60ch]">
                        {wf.summary}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-[11px] text-[#394150] dark:text-[#CBD2DE]">
                        {wf.inputLabel} → {wf.outputLabel}
                      </span>
                      <ArrowRight
                        className="w-4 h-4 text-[#5B6475] dark:text-[#8D97A8] group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
