import { ArrowRight, Compass } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useLibrary } from '../../app/providers/LibraryContext';
import { SpaceSwitcherStrip } from '../../components/navigation/SpaceSwitcherStrip';
import { GlassCard } from '../../components/ui/GlassCard';
import { EmptyState } from '../../components/ui/StateDisplay';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import { SECTION_VISUALS } from '../../components/ui/UvoraBrand';
import {
  PLATFORM_ENTRIES,
  getEntriesBySection,
  getEntryById,
  getEntryPath,
  getSectionById,
  getSpacePath,
} from '../../data/platformData';

export default function ExplorePage() {
  const section = getSectionById('explore');
  const visual = SECTION_VISUALS.explore;
  const SectionIcon = visual.icon;
  const pathways = useMemo(() => getEntriesBySection('explore'), []);
  const { savedIds, history } = useLibrary();

  const [selectedCategory, setSelectedCategory] = useState('All');

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return pathways;
    return pathways.filter((p) => p.category === selectedCategory);
  }, [pathways, selectedCategory]);

  // Rule-based suggestions derived transparently from user's own local saved/viewed Spaces
  const localRuleMatches = useMemo(() => {
    const interactedIds = new Set([...savedIds, ...history.map((h) => h.entryId)]);
    if (interactedIds.size === 0) return [];
    const activeSpaces = new Set(
      Array.from(interactedIds)
        .map((id) => getEntryById(id)?.spaceId)
        .filter(Boolean)
    );
    return PLATFORM_ENTRIES.filter(
      (entry) => activeSpaces.has(entry.spaceId) && !interactedIds.has(entry.id)
    ).slice(0, 3);
  }, [savedIds, history]);

  return (
    <div className="w-full space-y-5">
      <SpaceSwitcherStrip />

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
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Cross-Space Pathways · {pathways.length} curated guides
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
                  {section.title}
                </h1>
              </div>
            </div>
            <p className="mt-3 text-sm sm:text-[15px] text-slate-700 dark:text-slate-200 leading-relaxed">
              {section.description}
            </p>
          </div>

          <Link
            to="/discover"
            className="self-start sm:self-auto min-h-[42px] px-4 rounded-xl surface-subtle surface-interactive text-xs font-semibold text-[#0A1124] dark:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Compass className="w-3.5 h-3.5 text-[#2563EB] dark:text-cyan-300" aria-hidden="true" />
            <span>Open Full Discover Hub</span>
          </Link>
        </div>
      </GlassCard>

      {/* Filter Tabs */}
      <div role="tablist" aria-label="Filter Explore pathways" className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {section.categories.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={selectedCategory === cat}
            onClick={() => setSelectedCategory(cat)}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#2563EB] text-white'
                : 'surface-subtle text-slate-700 dark:text-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Pathways with Linked Spaces */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No pathways in this category"
          description="Select All to browse every cross-Space guide."
          actionLabel="Show All"
          onAction={() => setSelectedCategory('All')}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((track) => {
            const linkedSpaces = track.contentType === 'explore-track' ? track.linkedSpaces : [];
            return (
              <SurfaceCard key={track.id} variant="solid" accentEdge={visual.edge} className="p-5 sm:p-6 space-y-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <span className={`font-semibold ${visual.accentText}`}>{track.category}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{track.readingTime}</span>
                  </p>
                  <Link
                    to={getEntryPath(track)}
                    className="mt-1.5 block font-display text-lg sm:text-xl font-bold text-[#0A1124] dark:text-white hover:text-[#2563EB] dark:hover:text-cyan-300 transition-colors"
                  >
                    {track.title}
                  </Link>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-[68ch]">
                    {track.summary}
                  </p>
                </div>

                {linkedSpaces.length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">
                      Connects Spaces:
                    </span>
                    {linkedSpaces.map((spId) => {
                      const sp = getSectionById(spId);
                      return (
                        <Link
                          key={spId}
                          to={getSpacePath(spId)}
                          className="font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline"
                        >
                          {sp.title}
                        </Link>
                      );
                    })}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-900/8 dark:border-white/10 flex justify-end">
                  <Link
                    to={getEntryPath(track)}
                    className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 inline-flex items-center gap-1 hover:underline"
                  >
                    <span>Open Pathway</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}

      {/* Honest Local-Rule Suggestions */}
      {localRuleMatches.length > 0 && (
        <section aria-label="More in Spaces you visited" className="space-y-3 pt-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
              More in Spaces You Recently Opened
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Matched locally from Spaces in your browser Library & history (no external tracking).
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {localRuleMatches.map((entry) => {
              const sp = getSectionById(entry.spaceId);
              return (
                <SurfaceCard key={entry.id} variant="solid" className="p-4">
                  <Link to={getEntryPath(entry)} className="block space-y-1 group">
                    <p className="text-xs text-slate-500 dark:text-slate-400">{sp.title} · {entry.category}</p>
                    <h3 className="font-display text-sm font-bold text-[#0A1124] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-cyan-300">
                      {entry.title}
                    </h3>
                  </Link>
                </SurfaceCard>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
