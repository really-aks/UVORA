import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  FolderOpen,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { usePageContextualAction } from '../../app/providers/ContextualActionContext';
import { useLibrary } from '../../app/providers/LibraryContext';
import { SpaceSwitcherStrip } from '../../components/navigation/SpaceSwitcherStrip';
import { GlassCard } from '../../components/ui/GlassCard';
import { SafeImage } from '../../components/ui/SafeImage';
import { EmptyState } from '../../components/ui/StateDisplay';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import { SECTION_VISUALS } from '../../components/ui/UvoraBrand';
import {
  STUDIO_MEDIA,
  getEntriesBySection,
  getEntryPath,
  getSectionById,
} from '../../data/platformData';
import {
  HERO_QUICK_LAUNCH,
  getToolCatalogMeta,
} from '../../features/tools/toolCatalogMeta';
import { isRegisteredWorkingTool } from '../../features/tools/toolRegistry';

export default function ToolsPage() {
  const section = getSectionById('tools');
  const visual = SECTION_VISUALS.tools;
  const SectionIcon = visual.icon;
  const allTools = useMemo(() => getEntriesBySection('tools'), []);
  const { isSaved, toggleSaved } = useLibrary();

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [query, setQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const focusFilter = useCallback(() => {
    searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    searchInputRef.current?.focus({ preventScroll: true });
  }, []);

  usePageContextualAction({
    id: 'tools-filter',
    icon: SlidersHorizontal,
    label: 'Filter browser tools',
    onAction: focusFilter,
    isActive: selectedCategory !== 'All' || savedOnly || Boolean(query.trim()),
  });

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: allTools.length };
    for (const tool of allTools) {
      counts[tool.category] = (counts[tool.category] ?? 0) + 1;
    }
    return counts;
  }, [allTools]);

  const savedToolsCount = useMemo(
    () => allTools.filter((t) => isSaved(t.id)).length,
    [allTools, isSaved]
  );

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allTools.filter((entry) => {
      if (savedOnly && !isSaved(entry.id)) return false;
      if (selectedCategory !== 'All' && entry.category !== selectedCategory) return false;
      if (!q) return true;
      const meta = getToolCatalogMeta(entry.id);
      return `${entry.title} ${entry.summary} ${entry.category} ${entry.tags.join(' ')} ${meta.capabilities.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [allTools, selectedCategory, savedOnly, isSaved, query]);

  const liveCount = allTools.filter((t) => isRegisteredWorkingTool(t.id)).length;

  return (
    <div className="w-full space-y-5">
      <SpaceSwitcherStrip />

      {/* Featured File Workspace + Pro Tools Studio Hero */}
      <GlassCard
        material="crystal"
        accentEdge={visual.edge}
        ambientGlow={visual.orbGlow}
        className="rounded-[28px] overflow-hidden"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-5 sm:p-7 flex flex-col justify-between gap-5">
            <div>
              <div className="flex items-center gap-3">
                <span
                  className={`w-11 h-11 rounded-[15px] border flex items-center justify-center shrink-0 ${visual.iconBg}`}
                >
                  <SectionIcon className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums">
                    {liveCount} local browser {liveCount === 1 ? 'utility' : 'utilities'} · Zero server uploads · Offline-ready
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
                    {section.title}
                  </h1>
                </div>
              </div>
              <p className="mt-3 text-sm sm:text-[15px] text-slate-700 dark:text-slate-200 leading-relaxed max-w-[60ch]">
                {section.purposeNote}
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/spaces/tools/universal-file-workspace"
                  className="min-h-[42px] px-4 rounded-xl uv-accent-bg text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <FolderOpen className="w-4 h-4" aria-hidden="true" />
                  <span>Open Universal File Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>All processing stays in browser memory</span>
                </span>
              </div>

              {/* Quick Launch Studio Shortcuts */}
              <div className="pt-3 border-t border-slate-900/8 dark:border-white/10 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                <span className="font-semibold text-slate-500 dark:text-slate-400">
                  Quick launch:
                </span>
                {HERO_QUICK_LAUNCH.map((item, idx) => {
                  const meta = getToolCatalogMeta(item.entryId);
                  const ItemIcon = meta.icon;
                  return (
                    <span key={item.entryId} className="inline-flex items-center gap-3">
                      <Link
                        to={item.path}
                        className="inline-flex items-center gap-1.5 font-medium text-[#0A1124] dark:text-slate-100 hover:text-[var(--uvora-accent)] transition-colors whitespace-nowrap"
                      >
                        <ItemIcon className="w-3.5 h-3.5 opacity-75" aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                      {idx < HERO_QUICK_LAUNCH.length - 1 && (
                        <span className="text-slate-400 dark:text-slate-600" aria-hidden="true">
                          ·
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[180px] bg-[#070B16]">
            <SafeImage
              src={STUDIO_MEDIA.fileStudio}
              alt={STUDIO_MEDIA.fileStudioAlt}
              fallbackTitle="Tools Studio"
              subtleDarkScrim
              containerClassName="absolute inset-0 w-full h-full"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </GlassCard>

      {/* Category Filter + Saved Toggle + Instant Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <div
            role="tablist"
            aria-label="Filter tools by category"
            className="flex items-center gap-1.5 shrink-0"
          >
            {section.categories.map((category) => {
              const active = selectedCategory === category;
              const count = categoryCounts[category] ?? 0;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors tabular-nums ${
                    active
                      ? 'uv-accent-bg'
                      : 'surface-subtle text-slate-700 dark:text-slate-200 hover:text-[#0A1124] dark:hover:text-white'
                  }`}
                >
                  {category}{' '}
                  <span className={active ? 'opacity-85' : 'text-slate-500 dark:text-slate-400'}>
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>

          <span className="h-5 w-px bg-slate-900/10 dark:bg-white/10 mx-1 shrink-0" aria-hidden="true" />

          <button
            type="button"
            aria-pressed={savedOnly}
            onClick={() => setSavedOnly((prev) => !prev)}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors tabular-nums ${
              savedOnly
                ? 'bg-emerald-600 text-white'
                : 'surface-subtle text-slate-700 dark:text-slate-200 hover:text-[#0A1124] dark:hover:text-white'
            }`}
          >
            {savedOnly ? (
              <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>Saved ({savedToolsCount})</span>
          </button>
        </div>

        <div className="relative lg:w-72 shrink-0">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools or capabilities (JWT, PDF, WCAG)…"
            aria-label="Filter tools"
            className="w-full min-h-[42px] pl-10 pr-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-base sm:text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
        </div>
      </div>

      {/* Tool Workbench Cards */}
      {filteredTools.length === 0 ? (
        <EmptyState
          title={savedOnly ? 'No saved tools match this filter' : 'No tools match your filter'}
          description={
            savedOnly
              ? `Bookmark any tool to keep it pinned in your Saved view, or show all ${allTools.length} tools.`
              : 'Try clearing the search query or selecting All categories.'
          }
          actionLabel="Show All Tools"
          onAction={() => {
            setSelectedCategory('All');
            setSavedOnly(false);
            setQuery('');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTools.map((tool) => {
            const saved = isSaved(tool.id);
            const working = isRegisteredWorkingTool(tool.id);
            const isFileStudio = tool.id === 'tool-file-workspace';
            const meta = getToolCatalogMeta(tool.id);
            const ToolIcon = meta.icon;

            return (
              <SurfaceCard
                key={tool.id}
                variant="solid"
                accentEdge={isFileStudio ? 'aurora' : visual.edge}
                interactive
                className={`p-5 flex flex-col justify-between gap-4 ${
                  isFileStudio ? 'md:col-span-2' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-10 h-10 rounded-[13px] border flex items-center justify-center shrink-0 ${meta.iconBg}`}
                      >
                        <ToolIcon className="w-[18px] h-[18px]" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                          <span className={`font-semibold ${visual.accentText}`}>
                            {tool.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              working ? 'text-emerald-700 dark:text-emerald-400 font-medium' : ''
                            }
                          >
                            {working ? 'Local Browser Engine' : tool.availability}
                          </span>
                        </div>
                        <Link
                          to={getEntryPath(tool)}
                          className="mt-0.5 block font-display text-base sm:text-lg font-bold text-[#0A1124] dark:text-white hover:text-[var(--uvora-accent)] leading-snug transition-colors focus-visible:outline-none focus-visible:underline"
                        >
                          {tool.title}
                        </Link>
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label={
                        saved
                          ? `Remove ${tool.title} from Library`
                          : `Save ${tool.title} to Library`
                      }
                      aria-pressed={saved}
                      onClick={() => toggleSaved(tool.id)}
                      className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] -mt-1 -mr-1 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/8 flex items-center justify-center text-slate-500 dark:text-slate-300 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                    >
                      {saved ? (
                        <BookmarkCheck className="w-4 h-4 uv-accent-text" aria-hidden="true" />
                      ) : (
                        <Bookmark className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  <p
                    className={`mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed ${
                      isFileStudio ? 'max-w-[78ch]' : ''
                    }`}
                  >
                    {tool.summary}
                  </p>
                </div>

                <div className="pt-3.5 border-t border-slate-900/8 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {/* Unboxed scannable capability list (zero pills) */}
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {meta.capabilities.join(' · ')}
                  </p>

                  <Link
                    to={getEntryPath(tool)}
                    className="min-h-[40px] px-4 rounded-xl uv-accent-bg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                  >
                    <ToolIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{meta.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
