import { ArrowUpRight, LayoutGrid } from 'lucide-react';
import { Link } from 'react-router';
import { useAppUI } from '../app/providers/AppUIContext';
import { usePageContextualAction } from '../app/providers/ContextualActionContext';
import { GlassCard } from '../components/ui/GlassCard';
import { SECTION_VISUALS } from '../components/ui/UvoraBrand';
import {
  PLATFORM_ENTRIES,
  PLATFORM_SECTIONS,
  getEntriesBySection,
  getSpacePath,
} from '../data/platformData';

export default function SpacesPage() {
  const { setDrawerOpen } = useAppUI();

  usePageContextualAction({
    id: 'spaces-quick-jump',
    icon: LayoutGrid,
    label: 'Open Spaces menu',
    onAction: () => setDrawerOpen(true),
  });

  return (
    <div className="w-full space-y-6">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300">
          UVORA Ecosystem · {PLATFORM_SECTIONS.length} Spaces · {PLATFORM_ENTRIES.length} Entries
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
          Spaces
        </h1>
        <p className="mt-2 text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
          Choose a dedicated Space to open its catalog, filters, and guides. UVORA’s
          directory is structured to expand cleanly beyond the initial six Spaces.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {PLATFORM_SECTIONS.map((section) => {
          const visual = SECTION_VISUALS[section.id];
          const Icon = visual.icon;
          const count = getEntriesBySection(section.id).length;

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
    </div>
  );
}
