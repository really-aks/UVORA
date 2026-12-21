import { type DragEvent, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowRight,
  ArrowUpRight,
  Clock,
  Code2,
  Compass,
  FileSpreadsheet,
  FileText,
  Files,
  Image as ImageIcon,
  Layers,
  Search,
  ShieldCheck,
  Star,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { EmptyIllustration, StudioPipelineDiagram } from '../../components/graphics/UvoraGraphics';
import { matchStudioToolsForFile } from '../../lib/files/routeMatcher';
import {
  ACTIVE_FILE_STUDIO_PRODUCTS,
  FILE_STUDIO_CATEGORIES,
  type FileStudioCategoryId,
  MULTI_FILE_WORKFLOWS,
  getFileProductsByCategory,
} from '../../lib/files/core';
import {
  type StudioPrefs,
  loadStudioPrefs,
  subscribeStudioPrefs,
  togglePinnedStudioTool,
} from '../../lib/storage/studioPrefsStorage';

const TASK_MATCHER_ITEMS = [
  { label: 'Combine or reorder PDF', toolId: 'file-pdf-organizer' },
  { label: 'Inspect SHA-256 hash', toolId: 'file-inspector-hash' },
  { label: 'Clean & view CSV', toolId: 'file-csv-tsv-viewer' },
  { label: 'Convert image to WebP', toolId: 'file-image-converter' },
  { label: 'Inspect ZIP safely', toolId: 'file-archive-inspector' },
  { label: 'Format & validate JSON', toolId: 'file-json-formatter' },
] as const;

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
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const selectedCategorySlug = searchParams.get('category') ?? 'all';
  const sortMode = searchParams.get('sort') === 'az' ? 'az' : 'common';
  const [dragActive, setDragActive] = useState(false);
  const [droppedFile, setDroppedFile] = useState<{
    name: string;
    matches: ReturnType<typeof matchStudioToolsForFile>;
  } | null>(null);

  const handleRouterDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    if (!file) return;
    const matches = matchStudioToolsForFile(file);
    if (matches.length === 1) {
      navigate(matches[0].routePath);
      return;
    }
    setDroppedFile({ name: file.name, matches });
  };

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const [studioPrefs, setStudioPrefs] = useState<StudioPrefs>(() => loadStudioPrefs());

  useEffect(() => {
    return subscribeStudioPrefs(setStudioPrefs);
  }, []);

  const productById = useMemo(
    () =>
      new Map<string, (typeof ACTIVE_FILE_STUDIO_PRODUCTS)[number]>(
        ACTIVE_FILE_STUDIO_PRODUCTS.map((p) => [p.id, p])
      ),
    []
  );

  const pinnedTools = useMemo(
    () =>
      studioPrefs.pinnedToolIds
        .map((id) => productById.get(id))
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
    [studioPrefs.pinnedToolIds, productById]
  );

  const recentTools = useMemo(
    () =>
      studioPrefs.recentTools
        .filter((item) => !studioPrefs.pinnedToolIds.includes(item.id))
        .map((item) => productById.get(item.id))
        .filter((t): t is NonNullable<typeof t> => Boolean(t))
        .slice(0, 4),
    [studioPrefs.recentTools, studioPrefs.pinnedToolIds, productById]
  );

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
    <div className="w-full space-y-10 pb-10">
      {/* Open Architectural Studio Masthead */}
      <header className="pt-2 pb-8 border-b border-[#141821]/[0.12] dark:border-white/[0.11] space-y-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <span className="font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                File &amp; Document Studio
              </span>
              <span aria-hidden="true" className="text-[#586071]/50 dark:text-white/25">
                /
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#586071] dark:text-[#939CAD]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                Browser-local RAM execution
              </span>
            </div>

            <h1 className="font-display text-[clamp(2rem,4vw,3.1rem)] font-bold tracking-[-0.032em] text-[#141821] dark:text-[#F2F4F7] leading-[1.06]">
              {mode === 'directory' ? 'Tool & Format Directory' : 'Local File Workspace'}
            </h1>

            <p className="text-[15.5px] text-[#4C5565] dark:text-[#9AA5B6] leading-[1.65] max-w-[60ch]">
              {ACTIVE_FILE_STUDIO_PRODUCTS.length} verified browser utilities across PDFs, spreadsheets, documents, images, ZIP archives, and structured text. Every byte remains inside your tab.
            </p>

            {/* Quick Task Shortcuts */}
            <div className="pt-2 space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#586071] dark:text-[#8D97A7]">
                <Compass className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
                <span>Jump to a common task</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {TASK_MATCHER_ITEMS.map((item) => {
                  const target = productById.get(item.toolId);
                  if (!target) return null;
                  return (
                    <Link
                      key={item.toolId}
                      to={target.routePath}
                      className="inline-flex items-center gap-1 rounded-[7px] px-2.5 py-1.5 text-xs font-medium border border-[#141821]/12 dark:border-white/12 bg-white dark:bg-[#121620] text-[#141821] dark:text-[#E2E8F0] hover:border-[#0F766E] dark:hover:border-[#2DD4BF] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors"
                    >
                      <span>{item.label}</span>
                      <ArrowRight className="w-3 h-3 opacity-60" aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          {/* High-Contrast Interactive Drop Router */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!dragActive) setDragActive(true);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragActive(false);
            }}
            onDrop={handleRouterDrop}
            className={`lg:col-span-5 rounded-[12px] border border-dashed p-6 flex flex-col justify-center gap-3 min-h-[188px] transition-colors ${
              dragActive
                ? 'border-[#2DD4BF] bg-[#0F766E]/12 dark:bg-[#2DD4BF]/12'
                : 'border-white/18 bg-[#10151E] text-[#F2F4F7]'
            }`}
          >
            {droppedFile ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-[11px] text-[#5EEAD4] truncate">
                    Matched tools for {droppedFile.name}
                  </p>
                  <button
                    type="button"
                    onClick={() => setDroppedFile(null)}
                    className="text-xs font-medium text-[#9AA5B6] hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <div className="space-y-1.5">
                  {droppedFile.matches.map((tool) => (
                    <Link
                      key={tool.id}
                      to={tool.routePath}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-[8px] bg-white/[0.06] border border-white/12 hover:border-[#2DD4BF]/60 text-xs font-semibold text-white transition-colors"
                    >
                      <span className="truncate">{tool.shortTitle}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#5EEAD4] shrink-0" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center space-y-2.5">
                <Upload className="w-6 h-6 mx-auto text-[#5EEAD4]" aria-hidden="true" />
                <p className="font-display text-base font-bold text-white">
                  {dragActive ? 'Release to open matching tool' : 'Smart File Drop Router'}
                </p>
                <p className="text-xs text-[#A2ADBD] leading-relaxed max-w-[34ch] mx-auto">
                  Drop a PDF, CSV, XLSX, DOCX, image, ZIP, JSON, or XML file to jump directly to the right local workspace. Extension check only — zero uploads.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="pt-2">
          <StudioPipelineDiagram />
        </div>
      </header>

      {/* Calm Hairline Filter Bar */}
      <div className="sticky top-[52px] lg:top-[60px] z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-[#F7F6F2]/94 dark:bg-[#0B0D12]/92 backdrop-blur-md border-b border-[#141821]/[0.1] dark:border-white/[0.1] space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#586071] dark:text-[#8D97A7] pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setParam('q', e.target.value || null)}
              placeholder="Filter by tool, format, or extension (pdf, csv, webp, sha-256)…"
              aria-label="Search File Studio tools"
              className="w-full min-h-[42px] rounded-[8px] border border-[#141821]/14 dark:border-white/14 bg-white dark:bg-[#121620] pl-10 pr-10 text-base sm:text-sm text-[#141821] dark:text-[#F2F4F7] placeholder:text-[#6B7384] dark:placeholder:text-[#7E8799] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF] focus:ring-2 focus:ring-[#0F766E]/15"
            />
            {query && (
              <button
                type="button"
                onClick={() => setParam('q', null)}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-[#586071] hover:bg-[#141821]/6 dark:hover:bg-white/10 cursor-pointer"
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
            className="min-h-[42px] rounded-[8px] border border-[#141821]/14 dark:border-white/14 bg-white dark:bg-[#121620] px-3.5 text-base sm:text-sm font-medium text-[#141821] dark:text-[#F2F4F7] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF] shrink-0"
          >
            <option value="common">Most common</option>
            <option value="az">Name (A–Z)</option>
          </select>
        </div>

        <div
          role="group"
          aria-label="Filter by category"
          className="flex items-center gap-4 overflow-x-auto no-scrollbar"
        >
          <button
            type="button"
            onClick={() => setParam('category', null)}
            aria-pressed={selectedCategorySlug === 'all'}
            className={`relative pb-2 inline-flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              selectedCategorySlug === 'all'
                ? 'text-[#0F766E] dark:text-[#2DD4BF] font-semibold'
                : 'text-[#586071] dark:text-[#939CAD] hover:text-[#141821] dark:hover:text-white font-medium'
            }`}
          >
            <span>All tools</span>
            <span className="font-mono text-[10.5px] tabular-nums opacity-75">
              {ACTIVE_FILE_STUDIO_PRODUCTS.length}
            </span>
            {selectedCategorySlug === 'all' && (
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0F766E] dark:bg-[#2DD4BF]" />
            )}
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
                className={`relative pb-2 inline-flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'text-[#0F766E] dark:text-[#2DD4BF] font-semibold'
                    : 'text-[#586071] dark:text-[#939CAD] hover:text-[#141821] dark:hover:text-white font-medium'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0 opacity-80" aria-hidden="true" />
                <span>{cat.shortLabel}</span>
                <span className="font-mono text-[10.5px] tabular-nums opacity-70">{count}</span>
                {active && (
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0F766E] dark:bg-[#2DD4BF]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className="space-y-12 min-w-0">
        {/* Pinned & Recent Local Tools Strip */}
        {!query.trim() &&
          selectedCategorySlug === 'all' &&
          (pinnedTools.length > 0 || recentTools.length > 0) && (
            <section
              aria-label="Pinned and recently opened tools"
              className="border-b border-[#141821]/[0.1] dark:border-white/[0.1] pb-6 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8"
            >
              {pinnedTools.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] dark:text-[#F59E0B] mr-1">
                    <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    Pinned
                  </span>
                  {pinnedTools.map((tool) => (
                    <Link
                      key={tool.id}
                      to={tool.routePath}
                      className="inline-flex items-center gap-1.5 rounded-[7px] px-2.5 py-1 text-xs font-medium bg-[#B45309]/10 dark:bg-[#F59E0B]/12 text-[#141821] dark:text-[#F2F4F7] hover:underline underline-offset-4"
                    >
                      <span>{tool.shortTitle}</span>
                      <ArrowUpRight className="w-3 h-3 text-[#B45309] dark:text-[#F59E0B]" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              )}

              {recentTools.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#586071] dark:text-[#8D97A7] mr-1">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    Recent
                  </span>
                  {recentTools.map((tool) => (
                    <Link
                      key={tool.id}
                      to={tool.routePath}
                      className="inline-flex items-center gap-1 rounded-[7px] px-2.5 py-1 text-xs font-medium bg-[#141821]/[0.05] dark:bg-white/[0.06] text-[#141821] dark:text-[#E2E8F0] hover:text-[#0F766E] dark:hover:text-[#2DD4BF]"
                    >
                      <span>{tool.shortTitle}</span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          )}

        {showToolsSection && (
          <section aria-labelledby="catalogue-heading" className="space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2
                id="catalogue-heading"
                className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#141821] dark:text-[#F2F4F7]"
              >
                {selectedCategory ? selectedCategory.label : 'Active Tools'}
              </h2>
              <p className="font-mono text-xs tabular-nums text-[#586071] dark:text-[#8D97A7]">
                {filteredTools.length} / {ACTIVE_FILE_STUDIO_PRODUCTS.length}
              </p>
            </div>

            {filteredTools.length === 0 ? (
              <div className="border-t border-b border-[#141821]/[0.1] dark:border-white/[0.1] py-14 text-center space-y-3">
                <div className="mx-auto w-14 h-14 text-[#586071] dark:text-[#8D97A7]">
                  <EmptyIllustration variant="search" className="w-14 h-14 mx-auto" />
                </div>
                <p className="font-display text-lg font-bold text-[#141821] dark:text-[#F2F4F7]">
                  No tools matched “{query}”
                </p>
                <p className="text-sm text-[#4C5565] dark:text-[#9AA5B6]">
                  Try searching by format (PDF, CSV, XLSX, DOCX, PNG, WebP, ZIP, JSON, XML) or clear filters.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchParams({}, { replace: true })}
                  className="min-h-[40px] px-5 rounded-[8px] bg-[#0F766E] dark:bg-[#2DD4BF] text-white dark:text-[#042F2E] text-xs font-semibold cursor-pointer"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#141821]/[0.1] dark:border-white/[0.1] bg-white dark:bg-[#121620] rounded-[10px] overflow-hidden">
                {filteredTools.map((tool) => {
                  const Icon = CATEGORY_ICON_MAP[tool.subcategoryId] ?? FileText;
                  const cat = FILE_STUDIO_CATEGORIES.find((c) => c.id === tool.subcategoryId);
                  const pinned = studioPrefs.pinnedToolIds.includes(tool.id);
                  return (
                    <div
                      key={tool.id}
                      className="relative border-r border-b border-[#141821]/[0.1] dark:border-white/[0.1] hover:bg-[#FAF9F6] dark:hover:bg-[#161B27] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => togglePinnedStudioTool(tool.id)}
                        aria-label={pinned ? `Unpin ${tool.shortTitle}` : `Pin ${tool.shortTitle}`}
                        aria-pressed={pinned}
                        className={`absolute top-4 right-11 z-10 w-8 h-8 rounded-[6px] inline-flex items-center justify-center transition-colors cursor-pointer ${
                          pinned
                            ? 'text-[#B45309] dark:text-[#F59E0B] bg-[#B45309]/10 dark:bg-[#F59E0B]/12'
                            : 'text-[#586071] hover:text-[#B45309] dark:hover:text-[#F59E0B] hover:bg-[#141821]/5 dark:hover:bg-white/6'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${pinned ? 'fill-current' : ''}`} aria-hidden="true" />
                      </button>

                      <Link
                        to={tool.routePath}
                        className="group h-full p-5 sm:p-6 flex flex-col justify-between gap-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF]"
                      >
                        <div className="space-y-3.5">
                          <div className="flex items-start justify-between gap-3">
                            <Icon className="w-4.5 h-4.5 text-[#0F766E] dark:text-[#2DD4BF] mt-1.5" aria-hidden="true" />
                            <ArrowUpRight
                              className="w-4 h-4 mt-1.5 shrink-0 text-[#586071] opacity-45 group-hover:opacity-100 group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                              aria-hidden="true"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <p className="text-[11px] font-medium text-[#586071] dark:text-[#8D97A7]">
                              {cat?.shortLabel ?? 'File Studio'}
                            </p>
                            <h3 className="font-display text-base sm:text-[17px] font-bold text-[#141821] dark:text-[#F2F4F7] group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] leading-snug transition-colors">
                              {tool.title}
                            </h3>
                            <p className="text-xs sm:text-[13px] text-[#4C5565] dark:text-[#9AA5B6] leading-relaxed line-clamp-2">
                              {tool.summary}
                            </p>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#141821]/[0.07] dark:border-white/[0.07] flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono text-[#3F4756] dark:text-[#CFD6E2] truncate">
                            {tool.inputFormatsLabel}
                          </span>
                          <span className="text-[#0F766E] dark:text-[#2DD4BF] font-semibold shrink-0">
                            Open →
                          </span>
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Multi-file Workflows — Hairline Pipeline Ledger */}
        {showWorkflows && (
          <section aria-labelledby="workflows-heading" className="space-y-4 pt-2">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                Batch pipelines
              </p>
              <h2
                id="workflows-heading"
                className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#141821] dark:text-[#F2F4F7]"
              >
                Multi-file Workflows
              </h2>
              <p className="text-xs sm:text-sm text-[#4C5565] dark:text-[#9AA5B6]">
                Guided routes to combine, package, compare, or convert multiple files in one pass.
              </p>
            </div>
            <div className="divide-y divide-[#141821]/[0.1] dark:divide-white/[0.1] border-t border-b border-[#141821]/[0.1] dark:border-white/[0.1]">
              {MULTI_FILE_WORKFLOWS.map((wf) => (
                <Link
                  key={wf.id}
                  to={wf.to}
                  className="group py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#141821]/[0.02] dark:hover:bg-white/[0.02] -mx-3 px-3 rounded-[8px] transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="font-display text-base font-bold text-[#141821] dark:text-[#F2F4F7] group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] transition-colors">
                      {wf.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#4C5565] dark:text-[#9AA5B6] max-w-[60ch]">
                      {wf.summary}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-[11px] text-[#3F4756] dark:text-[#CFD6E2]">
                      {wf.inputLabel} → {wf.outputLabel}
                    </span>
                    <ArrowRight
                      className="w-4 h-4 text-[#586071] group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] group-hover:translate-x-0.5 transition-all"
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
