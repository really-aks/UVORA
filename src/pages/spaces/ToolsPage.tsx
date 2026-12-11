import { ArrowRight, Bookmark, BookmarkCheck, Search, SlidersHorizontal, Wrench } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { usePageContextualAction } from '../../app/providers/ContextualActionContext';
import { useLibrary } from '../../app/providers/LibraryContext';
import { SpaceSwitcherStrip } from '../../components/navigation/SpaceSwitcherStrip';
import { GlassCard } from '../../components/ui/GlassCard';
import { EmptyState } from '../../components/ui/StateDisplay';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import { SECTION_VISUALS } from '../../components/ui/UvoraBrand';
import { getEntriesBySection, getEntryPath, getSectionById } from '../../data/platformData';
import { isRegisteredWorkingTool } from '../../features/tools/toolRegistry';

export default function ToolsPage() {
  const section = getSectionById('tools');
  const visual = SECTION_VISUALS.tools;
  const SectionIcon = visual.icon;
  const allTools = useMemo(() => getEntriesBySection('tools'), []);
  const { isSaved, toggleSaved } = useLibrary();

  const [selectedCategory, setSelectedCategory] = useState('All');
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
    isActive: selectedCategory !== 'All' || Boolean(query.trim()),
  });

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allTools.filter((entry) => {
      if (selectedCategory !== 'All' && entry.category !== selectedCategory) return false;
      if (!q) return true;
      return `${entry.title} ${entry.summary} ${entry.category} ${entry.tags.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [allTools, selectedCategory, query]);

  const liveCount = allTools.filter((t) => isRegisteredWorkingTool(t.id)).length;

  return (
    <div className="w-full space-y-5">
      <SpaceSwitcherStrip />

      {/* Space Header */}
      <GlassCard
        material="crystal"
        accentEdge={visual.edge}
        ambientGlow={visual.orbGlow}
        className="rounded-[28px] p-5 sm:p-7"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              <span className={`w-11 h-11 rounded-[15px] border flex items-center justify-center shrink-0 ${visual.iconBg}`}>
                <SectionIcon className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums">
                  {liveCount} interactive browser {liveCount === 1 ? 'utility' : 'utilities'} · 100% local processing
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
                  {section.title}
                </h1>
              </div>
            </div>
            <p className="mt-3 text-sm sm:text-[15px] text-slate-700 dark:text-slate-200 leading-relaxed">
              {section.purposeNote}
            </p>
          </div>
        </div>
      </GlassCard>

      {/* Category Filter + Instant Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter tools by category"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          {section.categories.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'surface-subtle text-slate-700 dark:text-slate-200'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-64">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a tool (JSON, units, color)…"
            aria-label="Filter tools"
            className="w-full min-h-[42px] pl-10 pr-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
        </div>
      </div>

      {/* Tool Workbench Cards */}
      {filteredTools.length === 0 ? (
        <EmptyState
          title="No tools match your filter"
          description="Try clearing the search query or selecting All categories."
          actionLabel="Show All Tools"
          onAction={() => {
            setSelectedCategory('All');
            setQuery('');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTools.map((tool) => {
            const saved = isSaved(tool.id);
            const working = isRegisteredWorkingTool(tool.id);
            return (
              <SurfaceCard
                key={tool.id}
                variant="solid"
                accentEdge={visual.edge}
                interactive
                className="p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className={`font-semibold ${visual.accentText}`}>{tool.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className={working ? 'text-emerald-700 dark:text-emerald-400 font-medium' : ''}>
                        {working ? 'Interactive' : tool.availability}
                      </span>
                    </div>

                    <button
                      type="button"
                      aria-label={saved ? `Remove ${tool.title} from Library` : `Save ${tool.title} to Library`}
                      aria-pressed={saved}
                      onClick={() => toggleSaved(tool.id)}
                      className="min-h-[38px] min-w-[38px] -mt-1 -mr-1 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/8 flex items-center justify-center text-slate-500 dark:text-slate-300 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                    >
                      {saved ? (
                        <BookmarkCheck className="w-4 h-4 text-[#2563EB] dark:text-cyan-300" aria-hidden="true" />
                      ) : (
                        <Bookmark className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  <Link
                    to={getEntryPath(tool)}
                    className="mt-2 block font-display text-lg font-bold text-[#0A1124] dark:text-white hover:text-[#2563EB] dark:hover:text-cyan-300 leading-snug transition-colors focus-visible:outline-none focus-visible:underline"
                  >
                    {tool.title}
                  </Link>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {tool.summary}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-900/8 dark:border-white/10 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {tool.tags.slice(0, 3).map((t) => `#${t}`).join('  ')}
                  </span>

                  <Link
                    to={getEntryPath(tool)}
                    className="min-h-[40px] px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                  >
                    <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Launch Tool</span>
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
