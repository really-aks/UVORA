import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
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
import { type DragEvent } from 'react';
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
    <div className="w-full space-y-8 pb-8">
      {/* Architectural Workbench Launchpad Hero */}
      <div className="surface-flat rounded-[18px] p-5 sm:p-7 space-y-6">
        <header className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="uv-spec-label text-[#0F766E] dark:text-[#5EEAD4]">
                  File &amp; Document Studio
                </span>
                <span aria-hidden="true" className="text-[#64748B]/60">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5565] dark:text-[#98A3B5]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#5EEAD4]" aria-hidden="true" />
                  100% browser-local RAM execution
                </span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0B1120] dark:text-[#F4F6FA] leading-tight">
                {mode === 'directory' ? 'Tool & Format Directory' : 'Local File Workspace'}
              </h1>
              <p className="text-sm sm:text-[15px] text-[#4B5565] dark:text-[#98A3B5] leading-relaxed max-w-[60ch]">
                {ACTIVE_FILE_STUDIO_PRODUCTS.length} verified utilities across documents, spreadsheets, PDFs, images, ZIP archives, and structured text. Every byte stays on your device.
              </p>
            </div>

            {/* Guided Task Matcher */}
            <div className="pt-1 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6577] dark:text-[#8E9AAF]">
                <Compass className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#5EEAD4]" aria-hidden="true" />
                <span>What are you trying to do?</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TASK_MATCHER_ITEMS.map((item) => {
                  const target = productById.get(item.toolId);
                  if (!target) return null;
                  return (
                    <Link
                      key={item.toolId}
                      to={target.routePath}
                      className="inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-[11.5px] font-medium border border-[#0F172A]/10 dark:border-white/10 surface-inset text-[#0B1120] dark:text-[#E2E8F0] hover:border-[#0F766E]/45 dark:hover:border-[#5EEAD4]/45 hover:text-[#0F766E] dark:hover:text-[#5EEAD4] transition-colors"
                    >
                      <span>{item.label}</span>
                      <ArrowRight className="w-3 h-3 opacity-65" aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Smart Universal File Drop Router */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!dragActive) setDragActive(true);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragActive(false);
            }}
            onDrop={handleRouterDrop}
            className={`lg:col-span-5 rounded-[14px] border border-dashed p-5 flex flex-col justify-center gap-3 transition-colors ${
              dragActive
                ? 'border-[#0F766E] dark:border-[#2DD4BF] bg-[#0F766E]/[0.06] dark:bg-[#2DD4BF]/[0.08]'
                : 'border-[#0F172A]/16 dark:border-white/16 surface-inset'
            }`}
          >
            {droppedFile ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-[11px] text-[#0F766E] dark:text-[#5EEAD4] truncate">
                    Best tools for: {droppedFile.name}
                  </p>
                  <button
                    type="button"
                    onClick={() => setDroppedFile(null)}
                    className="text-xs font-medium text-[#5B6577] hover:text-[#0B1120] dark:hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <div className="space-y-1.5">
                  {droppedFile.matches.map((tool) => (
                    <Link
                      key={tool.id}
                      to={tool.routePath}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-[9px] bg-white dark:bg-[#0D1119] border border-[#0F172A]/10 dark:border-white/10 hover:border-[#0F766E]/45 dark:hover:border-[#2DD4BF]/45 text-xs font-semibold text-[#0B1120] dark:text-white transition-colors"
                    >
                      <span className="truncate">{tool.shortTitle}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#5EEAD4] shrink-0" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center space-y-2 py-2">
                <Upload className="w-6 h-6 mx-auto text-[#0F766E] dark:text-[#5EEAD4]" aria-hidden="true" />
                <p className="font-display text-sm font-bold text-[#0B1120] dark:text-[#F4F6FA]">
                  {dragActive ? 'Release to match local tool' : 'Smart File Drop Router'}
                </p>
                <p className="text-xs text-[#4B5565] dark:text-[#98A3B5] leading-relaxed max-w-[30ch] mx-auto">
                  Drop any PDF, CSV, XLSX, DOCX, image, ZIP, JSON, or XML to jump straight to the matching tool. Extension only — zero uploads.
                </p>
              </div>
            )}
          </div>
        </header>

        <StudioPipelineDiagram />
      </div>

      {/* Sticky Frosted Filter Toolbar */}
      <div className="sticky top-[52px] lg:top-[60px] z-20 rounded-[14px] bg-[#F6F7F9]/90 dark:bg-[#06080D]/88 backdrop-blur-xl border border-[#0F172A]/[0.09] dark:border-white/[0.09] p-2.5 space-y-2.5 shadow-sm">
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
      <div className="space-y-10 min-w-0">
        {/* Pinned & Recently Opened Strip */}
        {!query.trim() && selectedCategorySlug === 'all' && (pinnedTools.length > 0 || recentTools.length > 0) && (
          <section
            aria-label="Pinned and recently opened tools"
            className="rounded-[16px] surface-flat p-4 sm:p-5 space-y-4"
          >
            {pinnedTools.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Pinned Tools</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {pinnedTools.map((tool) => (
                    <Link
                      key={tool.id}
                      to={tool.routePath}
                      className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold bg-amber-500/12 border border-amber-500/25 text-[#0F172A] dark:text-white hover:border-amber-500/50 transition-colors"
                    >
                      <span>{tool.shortTitle}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {recentTools.length > 0 && (
              <div className={pinnedTools.length > 0 ? 'pt-3 border-t border-[#0B1120]/8 dark:border-white/8 space-y-2.5' : 'space-y-2.5'}>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#525D70] dark:text-[#94A3B8]">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Recently Opened</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recentTools.map((tool) => (
                    <Link
                      key={tool.id}
                      to={tool.routePath}
                      className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium bg-white/50 dark:bg-white/[0.04] border border-[#0B1120]/10 dark:border-white/10 text-[#0F172A] dark:text-[#E2E8F0] hover:border-[#0F766E]/40 dark:hover:border-[#5EEAD4]/40 transition-colors"
                    >
                      <span>{tool.shortTitle}</span>
                      <ArrowRight className="w-3 h-3 opacity-60" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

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
              <div className="rounded-[16px] surface-flat p-10 text-center space-y-3">
                <div className="mx-auto w-14 h-14 text-[#5B6577] dark:text-[#8E9AAF]">
                  <EmptyIllustration variant="search" className="w-14 h-14 mx-auto" />
                </div>
                <p className="font-display text-lg font-bold text-[#0B1120] dark:text-white">
                  No tools matched “{query}”
                </p>
                <p className="text-sm text-[#4B5565] dark:text-[#98A3B5]">
                  Try searching by format (PDF, CSV, XLSX, DOCX, PNG, WebP, ZIP, JSON, XML) or clear filters.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchParams({}, { replace: true })}
                  className="min-h-[40px] px-5 rounded-[10px] bg-[#0F766E] dark:bg-[#2DD4BF] text-white dark:text-[#042F2E] text-xs font-semibold cursor-pointer"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTools.map((tool) => {
                  const Icon = CATEGORY_ICON_MAP[tool.subcategoryId] ?? FileText;
                  const cat = FILE_STUDIO_CATEGORIES.find((c) => c.id === tool.subcategoryId);
                  const pinned = studioPrefs.pinnedToolIds.includes(tool.id);
                  return (
                    <div
                      key={tool.id}
                      className="relative surface-flat rounded-[16px] hover:border-[#0F766E]/40 dark:hover:border-[#2DD4BF]/35 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => togglePinnedStudioTool(tool.id)}
                        aria-label={pinned ? `Unpin ${tool.shortTitle}` : `Pin ${tool.shortTitle}`}
                        aria-pressed={pinned}
                        className={`absolute top-4 right-11 z-10 w-8 h-8 rounded-[8px] inline-flex items-center justify-center border transition-colors cursor-pointer ${
                          pinned
                            ? 'bg-amber-500/14 border-amber-500/35 text-amber-600 dark:text-amber-300'
                            : 'surface-inset border-[#0F172A]/10 dark:border-white/10 text-[#64748B] hover:text-amber-600 dark:hover:text-amber-300 hover:border-amber-500/35'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${pinned ? 'fill-current' : ''}`} aria-hidden="true" />
                      </button>

                      <Link
                        to={tool.routePath}
                        className="group h-full p-5 flex flex-col justify-between gap-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#5EEAD4] rounded-[16px]"
                      >
                        <div className="space-y-3.5">
                          <div className="flex items-start justify-between gap-3">
                            <span className="w-9 h-9 rounded-[10px] bg-[#0F766E]/10 dark:bg-[#2DD4BF]/12 border border-[#0F766E]/20 dark:border-[#2DD4BF]/20 text-[#0F766E] dark:text-[#5EEAD4] inline-flex items-center justify-center shrink-0">
                              <Icon className="w-4 h-4" aria-hidden="true" />
                            </span>
                            <ArrowUpRight
                              className="w-4 h-4 mt-2 shrink-0 text-[#64748B] opacity-50 group-hover:opacity-100 group-hover:text-[#0F766E] dark:group-hover:text-[#5EEAD4] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                              aria-hidden="true"
                            />
                          </div>

                          <div className="space-y-1">
                            <p className="font-mono text-[10px] tracking-[0.06em] uppercase text-[#5B6577] dark:text-[#8E9AAF]">
                              {cat?.shortLabel ?? 'File Studio'}
                            </p>
                            <h3 className="font-display text-base sm:text-lg font-bold text-[#0B1120] dark:text-white group-hover:text-[#0F766E] dark:group-hover:text-[#5EEAD4] leading-snug transition-colors">
                              {tool.title}
                            </h3>
                            <p className="text-xs sm:text-[13px] text-[#4B5565] dark:text-[#98A3B5] leading-relaxed line-clamp-2">
                              {tool.summary}
                            </p>
                          </div>
                        </div>

                        <div className="pt-3 border-t uv-hairline flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono text-[#334155] dark:text-[#CBD5E1] truncate">
                            {tool.inputFormatsLabel}
                          </span>
                          <span className="text-[#0F766E] dark:text-[#5EEAD4] font-semibold shrink-0">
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
              <div className="rounded-[16px] surface-flat overflow-hidden divide-y divide-[#0F172A]/[0.08] dark:divide-white/[0.08]">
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
