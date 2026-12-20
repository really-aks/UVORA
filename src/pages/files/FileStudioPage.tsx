import { useMemo } from 'react';
import { motion } from 'motion/react';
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
import { SpotlightCard } from '../../components/ui/SpotlightCard';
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
      {/* Top-Lit Application Hero */}
      <SpotlightCard lit spotColor="rgba(45, 212, 191, 0.14)" className="p-5 sm:p-7">
        <header className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="uv-spec-label text-[#0F766E] dark:text-[#5EEAD4]">
                  File &amp; Document Studio
                </span>
                <span aria-hidden="true" className="text-[#64748B]/60">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#46536B] dark:text-[#94A3B8]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#5EEAD4]" aria-hidden="true" />
                  100% browser-local RAM execution
                </span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0B1120] dark:text-white leading-tight">
                {mode === 'directory' ? 'Tool & Format Directory' : 'Local File Workspace'}
              </h1>
              <p className="text-sm sm:text-[15px] text-[#46536B] dark:text-[#94A3B8] leading-relaxed max-w-[62ch]">
                {ACTIVE_FILE_STUDIO_PRODUCTS.length} verified utilities across documents, spreadsheets, PDFs, images, ZIP archives, and structured text. Every byte stays on your device.
              </p>
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-4 rounded-[14px] overflow-hidden border border-[#0B1120]/10 dark:border-white/10">
            <EditorialVisual
              src={EDITORIAL_MEDIA.studioWorkspace}
              alt="Minimalist desk composition of cotton paper sheets, metal ruler, and optical lens"
              aspectClass="h-full min-h-[150px]"
              priority
            />
          </div>
        </header>
      </SpotlightCard>

      {/* Sticky Sleek Glass Filter Toolbar */}
      <div className="sticky top-[62px] lg:top-[76px] z-20 rounded-[18px] glass-lit uv-specular-top p-2.5 space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#525D70] dark:text-[#94A3B8] pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setParam('q', e.target.value || null)}
              placeholder="Filter by tool, format, or extension (pdf, csv, webp, sha-256)…"
              aria-label="Search File Studio tools"
              className="w-full min-h-[42px] rounded-[12px] border border-[#0B1120]/10 dark:border-white/10 bg-white/55 dark:bg-white/[0.04] pl-10 pr-10 text-sm text-[#0B1120] dark:text-white placeholder:text-[#525D70] dark:placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#5EEAD4]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setParam('q', null)}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#525D70] hover:bg-[#0B1120]/6 dark:hover:bg-white/10 cursor-pointer"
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
            className="min-h-[42px] rounded-[12px] border border-[#0B1120]/10 dark:border-white/10 bg-white/55 dark:bg-white/[0.04] px-3.5 text-xs sm:text-sm font-medium text-[#0B1120] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-[#5EEAD4] shrink-0"
          >
            <option value="common">Most common</option>
            <option value="az">Name (A–Z)</option>
          </select>
        </div>

        <div
          role="group"
          aria-label="Filter by category"
          className="isolate flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          <button
            type="button"
            onClick={() => setParam('category', null)}
            aria-pressed={selectedCategorySlug === 'all'}
            className={`relative min-h-[34px] px-3.5 rounded-full inline-flex items-center gap-2 text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
              selectedCategorySlug === 'all'
                ? 'text-white dark:text-[#05070C] border-transparent font-semibold'
                : 'bg-white/40 dark:bg-white/[0.04] border-[#0B1120]/8 dark:border-white/8 text-[#394150] dark:text-[#CBD5E1] hover:bg-white/70 dark:hover:bg-white/[0.08] font-medium'
            }`}
          >
            {selectedCategorySlug === 'all' && (
              <motion.span
                layoutId="fs-category-pill"
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] z-0"
              />
            )}
            <span className="relative z-10">All tools</span>
            <span className="relative z-10 font-mono text-[10px] tabular-nums opacity-80">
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
                className={`relative min-h-[34px] px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                  active
                    ? 'text-white dark:text-[#05070C] border-transparent font-semibold'
                    : 'bg-white/40 dark:bg-white/[0.04] border-[#0B1120]/8 dark:border-white/8 text-[#394150] dark:text-[#CBD5E1] hover:bg-white/70 dark:hover:bg-white/[0.08] font-medium'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="fs-category-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] z-0"
                  />
                )}
                <Icon className="relative z-10 w-3.5 h-3.5 shrink-0 opacity-85" aria-hidden="true" />
                <span className="relative z-10">{cat.shortLabel}</span>
                <span className="relative z-10 font-mono text-[10px] tabular-nums opacity-75">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Workspace Content */}
      <div className="space-y-12 min-w-0">
        {showToolsSection && (
          <section aria-labelledby="catalogue-heading" className="space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2
                id="catalogue-heading"
                className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#0B1120] dark:text-white"
              >
                {selectedCategory ? selectedCategory.label : 'Active Tools'}
              </h2>
              <p className="font-mono text-xs tabular-nums text-[#525D70] dark:text-[#94A3B8]">
                {filteredTools.length} / {ACTIVE_FILE_STUDIO_PRODUCTS.length}
              </p>
            </div>

            {filteredTools.length === 0 ? (
              <div className="rounded-[20px] glass-frosted p-10 text-center space-y-3">
                <p className="font-display text-lg font-bold text-[#0B1120] dark:text-white">
                  No tools matched “{query}”
                </p>
                <p className="text-sm text-[#46536B] dark:text-[#94A3B8]">
                  Try searching by format (PDF, CSV, XLSX, DOCX, PNG, WebP, ZIP, JSON, XML) or clear filters.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchParams({}, { replace: true })}
                  className="min-h-[42px] px-5 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] text-white dark:text-[#05070C] text-xs font-semibold cursor-pointer"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTools.map((tool) => {
                  const Icon = CATEGORY_ICON_MAP[tool.subcategoryId] ?? FileText;
                  const cat = FILE_STUDIO_CATEGORIES.find((c) => c.id === tool.subcategoryId);
                  return (
                    <SpotlightCard
                      key={tool.id}
                      lit={false}
                      interactive
                      spotColor="rgba(45, 212, 191, 0.14)"
                      className="rounded-[20px]"
                    >
                      <Link
                        to={tool.routePath}
                        className="group h-full p-5 flex flex-col justify-between gap-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#5EEAD4] rounded-[20px]"
                      >
                        <div className="space-y-3.5">
                          <div className="flex items-start justify-between gap-3">
                            <span className="w-10 h-10 rounded-[12px] bg-[#0F766E]/10 dark:bg-[#2DD4BF]/12 border border-[#0F766E]/20 dark:border-[#2DD4BF]/20 text-[#0F766E] dark:text-[#5EEAD4] inline-flex items-center justify-center shrink-0">
                              <Icon className="w-4 h-4" aria-hidden="true" />
                            </span>
                            <ArrowUpRight
                              className="w-4 h-4 shrink-0 text-[#64748B] opacity-55 group-hover:opacity-100 group-hover:text-[#0F766E] dark:group-hover:text-[#5EEAD4] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                              aria-hidden="true"
                            />
                          </div>

                          <div className="space-y-1">
                            <p className="font-mono text-[10px] tracking-[0.06em] uppercase text-[#525D70] dark:text-[#64748B]">
                              {cat?.shortLabel ?? 'File Studio'}
                            </p>
                            <h3 className="font-display text-base sm:text-lg font-bold text-[#0B1120] dark:text-white group-hover:text-[#0F766E] dark:group-hover:text-[#5EEAD4] leading-snug transition-colors">
                              {tool.title}
                            </h3>
                            <p className="text-xs sm:text-[13px] text-[#46536B] dark:text-[#94A3B8] leading-relaxed line-clamp-2">
                              {tool.summary}
                            </p>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#0B1120]/8 dark:border-white/8 flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono text-[#394150] dark:text-[#CBD5E1] truncate">
                            {tool.inputFormatsLabel}
                          </span>
                          <span className="text-[#0F766E] dark:text-[#5EEAD4] font-semibold shrink-0">
                            Open →
                          </span>
                        </div>
                      </Link>
                    </SpotlightCard>
                  );
                })}
              </div>
            )}
          </section>
        )}

          {/* Multi-file Workflows — Clean Horizontal Pipeline Ledger */}
          {showWorkflows && (
            <section aria-labelledby="workflows-heading" className="space-y-4 pt-2">
              <div className="space-y-1">
                <p className="uv-spec-label text-[#0F766E] dark:text-[#5EEAD4]">
                  Batch pipelines
                </p>
                <h2
                  id="workflows-heading"
                  className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#0B1120] dark:text-white"
                >
                  Multi-file Workflows
                </h2>
                <p className="text-xs sm:text-sm text-[#46536B] dark:text-[#94A3B8]">
                  Pipelines built to combine, package, compare, or convert multiple files in one pass.
                </p>
              </div>
              <div className="rounded-[20px] glass-frosted overflow-hidden divide-y divide-[#0B1120]/8 dark:divide-white/8">
                {MULTI_FILE_WORKFLOWS.map((wf) => (
                  <Link
                    key={wf.id}
                    to={wf.to}
                    className="group p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-white/40 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <h3 className="font-display text-base font-bold text-[#0B1120] dark:text-white group-hover:text-[#0F766E] dark:group-hover:text-[#5EEAD4] transition-colors">
                        {wf.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#46536B] dark:text-[#94A3B8] max-w-[60ch]">
                        {wf.summary}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-[11px] text-[#394150] dark:text-[#CBD5E1]">
                        {wf.inputLabel} → {wf.outputLabel}
                      </span>
                      <ArrowRight
                        className="w-4 h-4 text-[#64748B] group-hover:text-[#0F766E] dark:group-hover:text-[#5EEAD4] group-hover:translate-x-0.5 transition-all"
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
  );
}
