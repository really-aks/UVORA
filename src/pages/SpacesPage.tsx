import { ArrowRight, ArrowUpRight, Filter, Search } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { usePageContextualAction } from '../app/providers/ContextualActionContext';
import { GlassCard } from '../components/ui/GlassCard';
import { SafeImage } from '../components/ui/SafeImage';
import { EmptyState } from '../components/ui/StateDisplay';
import { SECTION_VISUALS } from '../components/ui/UvoraBrand';
import {
  PLATFORM_ENTRIES,
  PLATFORM_SECTIONS,
  getEntriesBySection,
  getEntryPath,
  getSpacePath,
} from '../data/platformData';

export default function SpacesPage() {
  const [filterText, setFilterText] = useState('');
  const filterInputRef = useRef<HTMLInputElement>(null);

  usePageContextualAction({
    id: 'spaces-filter-focus',
    icon: Filter,
    label: 'Filter Spaces',
    onAction: () => {
      filterInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => filterInputRef.current?.focus(), 140);
    },
  });

  const filteredSpaces = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return PLATFORM_SECTIONS;
    return PLATFORM_SECTIONS.filter((section) =>
      `${section.title} ${section.tagline} ${section.description} ${section.categories.join(' ')}`
        .toLowerCase()
        .includes(q)
    );
  }, [filterText]);

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider uv-accent-text tabular-nums">
            UVORA Ecosystem · {PLATFORM_SECTIONS.length} Spaces · {PLATFORM_ENTRIES.length} Entries
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
            Spaces
          </h1>
          <p className="mt-2 text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Six purpose-built environments designed around distinct outcomes — from the local File Workspace and interactive utilities in Tools to structured lessons in Education and downloadable templates in Resources.
          </p>
        </div>

        <div className="relative sm:w-64 shrink-0">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={filterInputRef}
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter Spaces or topics…"
            aria-label="Filter Spaces directory"
            className="w-full min-h-[44px] pl-10 pr-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-base sm:text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
        </div>
      </div>

      {filteredSpaces.length === 0 ? (
        <EmptyState
          title={`No Spaces match “${filterText}”`}
          description="Clear the filter or use Universal Search (⌘K) to search individual entries across all six Spaces."
          actionLabel="Show All Spaces"
          onAction={() => setFilterText('')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSpaces.map((section) => {
            const visual = SECTION_VISUALS[section.id];
            const Icon = visual.icon;
            const spaceEntries = getEntriesBySection(section.id);
            const featuredEntry = spaceEntries[0];
            const displayCategories = section.categories
              .filter((c) => c !== 'All')
              .slice(0, 3);

            return (
              <GlassCard
                key={section.id}
                material="frosted"
                accentEdge={visual.edge}
                ambientGlow={visual.orbGlow}
                interactive
                className="rounded-[24px] overflow-hidden group flex flex-col"
              >
                <div className="relative h-32 w-full overflow-hidden bg-[#070B16]">
                  <SafeImage
                    src={section.featuredImage ?? ''}
                    alt={section.featuredImageAlt ?? section.title}
                    fallbackTitle={section.title}
                    containerClassName="absolute inset-0 w-full h-full"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050711]/90 via-[#050711]/45 to-transparent"
                  />
                  <div className="relative z-10 h-full p-4 flex items-end justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-9 h-9 rounded-[11px] border flex items-center justify-center shrink-0 backdrop-blur-md ${visual.iconBg}`}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="font-mono text-[10px] text-cyan-300/90">
                          {section.index} {visual.shortLabel}
                        </p>
                        <h2 className="font-display text-lg font-bold text-white leading-tight">
                          {section.title}
                        </h2>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-slate-200 tabular-nums shrink-0">
                      {spaceEntries.length} {spaceEntries.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-[#0A1124] dark:text-white leading-snug">
                      {section.tagline}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {section.description}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {displayCategories.join(' · ')}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-900/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                    {featuredEntry ? (
                      <Link
                        to={getEntryPath(featuredEntry)}
                        className="text-slate-600 dark:text-slate-300 hover:text-[var(--uvora-accent)] truncate max-w-[62%] inline-flex items-center gap-1"
                      >
                        <span className="truncate">Start: {featuredEntry.title}</span>
                        <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </Link>
                    ) : (
                      <span />
                    )}

                    <Link
                      to={getSpacePath(section.id)}
                      className="font-semibold uv-accent-text inline-flex items-center gap-1 whitespace-nowrap hover:underline"
                    >
                      <span>Open {section.title}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
