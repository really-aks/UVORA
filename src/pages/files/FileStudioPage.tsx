import { useMemo } from 'react';
import {
  Archive,
  ArrowRight,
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
import { Button } from '../../components/ui/Button';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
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
    <div className="w-full space-y-8">
      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-cyan-300">
              UVORA V1.0 Active Studio
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0A1124] dark:text-white leading-tight">
              {mode === 'directory'
                ? 'File & Document Tool Directory'
                : 'File & Document Studio'}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Open, inspect, organize, convert, and clean everyday files across documents,
              spreadsheets, PDFs, images, ZIP archives, and structured text — all processed
              locally inside your browser.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-300 shrink-0">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{ACTIVE_FILE_STUDIO_PRODUCTS.length} verified browser-local tools</span>
          </div>
        </div>

        {/* Search + Sort Bar */}
        <SurfaceCard variant="solid" className="p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setParam('q', e.target.value || null)}
                placeholder="Search tools, formats, or extensions (e.g. csv, docx, sha-256, webp, merge)…"
                aria-label="Search File Studio tools"
                className="w-full min-h-[46px] rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white/90 dark:bg-slate-950/75 pl-10 pr-10 text-sm text-[#081022] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setParam('q', null)}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="fs-sort" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Sort:
              </label>
              <select
                id="fs-sort"
                value={sortMode}
                onChange={(e) => setParam('sort', e.target.value === 'az' ? 'az' : null)}
                className="min-h-[44px] rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white/90 dark:bg-slate-950/75 px-3 text-xs sm:text-sm text-[#081022] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
              >
                <option value="common">Most common</option>
                <option value="az">Name (A–Z)</option>
              </select>
            </div>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter by category"
          >
            <Button
              variant={selectedCategorySlug === 'all' ? 'tinted' : 'ghost'}
              size="sm"
              onClick={() => setParam('category', null)}
              aria-pressed={selectedCategorySlug === 'all'}
            >
              All ({ACTIVE_FILE_STUDIO_PRODUCTS.length})
            </Button>
            {FILE_STUDIO_CATEGORIES.map((cat) => {
              const count =
                cat.id === 'sub-files-workflows'
                  ? MULTI_FILE_WORKFLOWS.length
                  : getFileProductsByCategory(cat.id).length;
              const active = selectedCategorySlug === cat.slug;
              return (
                <Button
                  key={cat.id}
                  variant={active ? 'tinted' : 'ghost'}
                  size="sm"
                  onClick={() => setParam('category', cat.slug)}
                  aria-pressed={active}
                >
                  {cat.shortLabel} ({count})
                </Button>
              );
            })}
          </div>
        </SurfaceCard>
      </header>

      {/* Multi-file Workflows */}
      {showWorkflows && (
        <section aria-labelledby="workflows-heading" className="space-y-4">
          <div className="space-y-1">
            <h2
              id="workflows-heading"
              className="font-display text-xl font-bold text-[#0A1124] dark:text-white"
            >
              Multi-file Workflows
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Batch operations designed to combine, package, inspect, or convert multiple files at
              once.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MULTI_FILE_WORKFLOWS.map((wf) => (
              <Link
                key={wf.id}
                to={wf.to}
                className="group rounded-[20px] border border-slate-300/75 dark:border-slate-700/75 bg-white/80 dark:bg-slate-900/60 p-5 flex flex-col justify-between gap-3 transition-colors hover:border-[#3B82F6]/70 dark:hover:border-cyan-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#0A1124] dark:text-white group-hover:text-[#1D4ED8] dark:group-hover:text-cyan-300">
                      {wf.title}
                    </h3>
                    <ArrowRight
                      className="w-4 h-4 shrink-0 mt-1 text-slate-400 group-hover:text-[#1D4ED8] dark:group-hover:text-cyan-300"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {wf.summary}
                  </p>
                </div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {wf.inputLabel} → {wf.outputLabel}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Active Tool Catalogue */}
      {showToolsSection && (
        <section aria-labelledby="catalogue-heading" className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="catalogue-heading"
              className="font-display text-xl font-bold text-[#0A1124] dark:text-white"
            >
              {selectedCategory ? selectedCategory.label : 'All Active Tools'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Showing {filteredTools.length} of {ACTIVE_FILE_STUDIO_PRODUCTS.length} tools
            </p>
          </div>

          {filteredTools.length === 0 ? (
            <SurfaceCard variant="subtle" className="p-8 text-center space-y-3">
              <p className="text-base font-semibold text-[#0A1124] dark:text-white">
                No tools matched “{query}”
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Try searching by format (PDF, CSV, XLSX, DOCX, PNG, WebP, ZIP, JSON, XML) or clear
                the filters.
              </p>
              <div className="pt-1">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setSearchParams({}, { replace: true })}
                >
                  Clear filters
                </Button>
              </div>
            </SurfaceCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTools.map((tool) => {
                const Icon = CATEGORY_ICON_MAP[tool.subcategoryId] ?? FileText;
                const cat = FILE_STUDIO_CATEGORIES.find((c) => c.id === tool.subcategoryId);
                return (
                  <Link
                    key={tool.id}
                    to={tool.routePath}
                    className="group rounded-[20px] border border-slate-300/75 dark:border-slate-700/75 bg-white/80 dark:bg-slate-900/60 p-5 flex flex-col justify-between gap-4 transition-colors hover:border-[#3B82F6]/70 dark:hover:border-cyan-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <span className="w-10 h-10 rounded-[12px] border border-blue-500/25 bg-blue-500/10 text-[#1D4ED8] dark:text-cyan-300 inline-flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <ArrowRight
                          className="w-4 h-4 mt-1 shrink-0 text-slate-400 group-hover:text-[#1D4ED8] dark:group-hover:text-cyan-300"
                          aria-hidden="true"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                          {cat?.shortLabel ?? 'File Studio'}
                        </p>
                        <h3 className="text-base font-semibold text-[#0A1124] dark:text-white group-hover:text-[#1D4ED8] dark:group-hover:text-cyan-300 leading-snug">
                          {tool.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {tool.summary}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {tool.inputFormatsLabel}
                      </span>
                      <span>Local · Free</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
