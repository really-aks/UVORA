import { ArrowUpRight, Filter, Search } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { usePageContextualAction } from '../app/providers/ContextualActionContext';
import { GlassCard } from '../components/ui/GlassCard';
import { EmptyState } from '../components/ui/StateDisplay';
import { SECTION_VISUALS } from '../components/ui/UvoraBrand';
import {
  PLATFORM_ENTRIES,
  PLATFORM_SECTIONS,
  getEntriesBySection,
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
          <p className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 tabular-nums">
            UVORA Ecosystem · {PLATFORM_SECTIONS.length} Spaces · {PLATFORM_ENTRIES.length} Entries
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
            Spaces
          </h1>
          <p className="mt-2 text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Each Space is tailored to its purpose — from interactive browser utilities in Tools and progress-tracked study paths in Education to direct Q&amp;A in Answers and copyable templates in Resources.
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
            className="w-full min-h-[44px] pl-10 pr-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSpaces.map((section) => {
            const visual = SECTION_VISUALS[section.id];
            const Icon = visual.icon;
            const count = getEntriesBySection(section.id).length;
            const displayCategories = section.categories.filter((c) => c !== 'All').slice(0, 3);

            return (
              <GlassCard
                key={section.id}
                material="frosted"
                accentEdge={visual.edge}
                ambientGlow={visual.orbGlow}
                interactive
                className="rounded-[24px] group"
              >
                <Link
                  to={getSpacePath(section.id)}
                  className="flex flex-col justify-between gap-4 h-full p-5 rounded-[24px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`w-11 h-11 rounded-[14px] border flex items-center justify-center shrink-0 ${visual.iconBg}`}
                      >
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <ArrowUpRight
                        className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 transition-colors"
                        aria-hidden="true"
                      />
                    </div>

                    <h2 className="mt-4 font-display text-lg font-bold text-[#0A1124] dark:text-white">
                      {section.title}
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {section.tagline}
                    </p>
                    <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                      {displayCategories.join(' · ')}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-900/8 dark:border-white/10 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="truncate">{visual.shortLabel}</span>
                    <span className="font-mono tabular-nums shrink-0">
                      {count} {count === 1 ? 'item' : 'items'}
                    </span>
                  </div>
                </Link>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
