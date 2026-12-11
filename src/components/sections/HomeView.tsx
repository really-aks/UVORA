import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  Clock,
  Compass,
  Copy,
  Search,
  Wrench,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useLibrary } from '../../app/providers/LibraryContext';
import {
  EDITORIAL_HIGHLIGHTS,
  HERO_MEDIA,
  PLATFORM_SECTIONS,
  getEntriesBySection,
  getEntryById,
  getEntryPath,
  getSectionById,
} from '../../data/platformData';
import { isRegisteredWorkingTool } from '../../features/tools/toolRegistry';
import { copyTextSafely } from '../../lib/clipboard';
import type { ThemeMode } from '../../theme/tokens';
import type { ContentEntry, PlatformEntry, RouteView, SectionId } from '../../types/platform';
import { GlassCard } from '../ui/GlassCard';
import { SafeImage } from '../ui/SafeImage';
import { SurfaceCard } from '../ui/SurfaceCard';
import { SECTION_VISUALS } from '../ui/UvoraBrand';

interface HomeViewProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSelectTheme: (mode: ThemeMode) => void;
  onNavigate: (view: RouteView) => void;
  onOpenSearch: (initialQuery?: string) => void;
  onSelectEntry: (entry: PlatformEntry) => void;
}

const SECTION_UNIT_LABEL: Record<SectionId, string> = {
  tools: 'utilities',
  education: 'lessons',
  technology: 'briefings',
  explore: 'pathways',
  answers: 'answers',
  resources: 'kits',
};

export function HomeView({
  onNavigate,
  onOpenSearch,
  onSelectEntry,
}: HomeViewProps) {
  const { history, savedIds } = useLibrary();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const workingTools = useMemo(
    () => getEntriesBySection('tools').filter((entry) => isRegisteredWorkingTool(entry.id)),
    []
  );

  const recentEntries = useMemo(() => {
    return history
      .slice(0, 3)
      .map((rec) => getEntryById(rec.entryId))
      .filter((entry): entry is ContentEntry => Boolean(entry));
  }, [history]);

  const copyableKits = useMemo(
    () =>
      getEntriesBySection('resources').filter((entry) => Boolean(entry.copyableTemplate)),
    []
  );

  const handleQuickCopy = async (entry: PlatformEntry) => {
    if (!entry.copyableTemplate) return;
    const res = await copyTextSafely(entry.copyableTemplate);
    if (res.ok) {
      setCopiedId(entry.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === entry.id ? null : prev));
      }, 1800);
    } else {
      onSelectEntry(entry);
    }
  };

  return (
    <div className="w-full space-y-7 sm:space-y-9">
      {/* 1. Floating Liquid Glass Search Bar + Quick Actions */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => onOpenSearch('')}
          className="w-full min-h-[52px] px-4 sm:px-5 rounded-full glass-crystal glass-interactive flex items-center justify-between gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
        >
          <span className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300 truncate">
            <Search
              className="w-4 h-4 text-blue-600 dark:text-cyan-300 shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">
              Search working tools, lessons, answers, or copyable kits…
            </span>
          </span>
          <kbd className="hidden sm:inline font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
            ⌘K
          </kbd>
        </button>

        {/* Quick Actions Strip */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <Link
            to="/spaces/tools"
            className="min-h-[40px] px-3.5 rounded-xl glass-frosted glass-interactive inline-flex items-center gap-2 text-xs font-semibold text-[#0A1124] dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            <Wrench className="w-3.5 h-3.5 text-[#2563EB] dark:text-cyan-300" aria-hidden="true" />
            <span>Open Tools ({workingTools.length})</span>
          </Link>
          <Link
            to="/discover"
            className="min-h-[40px] px-3.5 rounded-xl glass-frosted glass-interactive inline-flex items-center gap-2 text-xs font-semibold text-[#0A1124] dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            <Compass className="w-3.5 h-3.5 text-[#2563EB] dark:text-cyan-300" aria-hidden="true" />
            <span>Discover</span>
          </Link>
          <Link
            to="/library"
            className="min-h-[40px] px-3.5 rounded-xl glass-frosted glass-interactive inline-flex items-center gap-2 text-xs font-semibold text-[#0A1124] dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            <Bookmark className="w-3.5 h-3.5 text-[#2563EB] dark:text-cyan-300" aria-hidden="true" />
            <span>Library ({savedIds.length} saved)</span>
          </Link>
          <Link
            to="/search"
            className="min-h-[40px] px-3.5 rounded-xl glass-frosted glass-interactive inline-flex items-center gap-2 text-xs font-semibold text-[#0A1124] dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5 text-[#2563EB] dark:text-cyan-300" aria-hidden="true" />
            <span>Full Search</span>
          </Link>
        </div>
      </div>

      {/* 2. Concise Welcome & Orientation Banner */}
      <section aria-label="UVORA Overview">
        <GlassCard
          material="ambient"
          accentEdge="aurora"
          className="rounded-[26px] p-1.5"
        >
          <div className="relative h-[186px] sm:h-[214px] w-full rounded-[20px] overflow-hidden bg-slate-200 dark:bg-slate-900">
            <SafeImage
              src={HERO_MEDIA.src}
              alt={HERO_MEDIA.alt}
              fallbackTitle="UVORA"
              containerClassName="relative w-full h-full"
              className="w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050711]/92 via-[#050711]/52 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
              <div className="max-w-lg">
                <p className="text-xs font-semibold text-cyan-300 tracking-wide">
                  UVORA · Local-First Digital Workspace
                </p>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white leading-[1.1] text-balance">
                  One place. Endless possibilities.
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-slate-200 leading-relaxed line-clamp-2">
                  Run browser utilities, follow structured study guides, save bookmarks locally, and search all six Spaces from one hub.
                </p>
              </div>

              <Link
                to="/spaces/tools"
                className="self-start sm:self-auto min-h-[42px] px-4 rounded-full glass-deep text-xs font-semibold text-[#0A1124] dark:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:scale-[1.02] active:scale-[0.98] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
              >
                <span>Start with Tools</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </GlassCard>
      </section>

      {/* 3. Continue Exploring (Backed strictly by real local history) */}
      <section aria-labelledby="home-continue-heading">
        <div className="flex items-baseline justify-between gap-3 mb-3 px-0.5">
          <h2
            id="home-continue-heading"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0A1124] dark:text-white"
          >
            Continue Exploring
          </h2>
          <Link
            to="/library"
            className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline underline-offset-4"
          >
            Open Library
          </Link>
        </div>

        {recentEntries.length === 0 ? (
          <SurfaceCard variant="solid" className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <span className="font-semibold text-[#0A1124] dark:text-white">
                  Your recent activity appears here.
                </span>{' '}
                Open any tool, lesson, or guide to resume it quickly — stored privately in your browser.
              </div>
            </div>
            <Link
              to="/spaces/tools/clean-text-case-formatter"
              className="self-start sm:self-auto text-xs font-semibold text-[#2563EB] dark:text-cyan-300 whitespace-nowrap hover:underline shrink-0"
            >
              Try Text Formatter →
            </Link>
          </SurfaceCard>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {recentEntries.map((entry) => {
              const space = getSectionById(entry.spaceId);
              const visual = SECTION_VISUALS[entry.spaceId];
              return (
                <SurfaceCard key={entry.id} variant="solid" className="p-4">
                  <Link to={getEntryPath(entry)} className="block space-y-1 group">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <span className={`font-semibold ${visual.accentText}`}>{space.title}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{entry.category}</span>
                    </p>
                    <h3 className="font-display text-sm font-bold text-[#0A1124] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 line-clamp-2">
                      {entry.title}
                    </h3>
                  </Link>
                </SurfaceCard>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Six Spaces Grid */}
      <section aria-labelledby="home-pillars-heading">
        <div className="flex items-baseline justify-between gap-3 mb-3.5 px-0.5">
          <h2
            id="home-pillars-heading"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0A1124] dark:text-white"
          >
            Your Spaces
          </h2>
          <Link
            to="/spaces"
            className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline underline-offset-4"
          >
            All Spaces
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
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
                <button
                  type="button"
                  onClick={() => onNavigate(section.id)}
                  className="w-full min-h-[126px] sm:min-h-[140px] p-4 sm:p-5 text-left flex flex-col justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] rounded-[24px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-10 h-10 sm:w-11 sm:h-11 rounded-[14px] border flex items-center justify-center shrink-0 ${visual.iconBg}`}
                    >
                      <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                    </span>
                    <ArrowUpRight
                      className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 transition-colors shrink-0"
                      aria-hidden="true"
                    />
                  </div>

                  <div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#0A1124] dark:text-white leading-tight">
                      {section.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                      {count} {SECTION_UNIT_LABEL[section.id]}
                    </p>
                  </div>
                </button>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* 5. Interactive Browser Tools Quick-Launch */}
      <section aria-labelledby="home-tools-heading">
        <div className="flex items-baseline justify-between gap-3 mb-3.5 px-0.5">
          <h2
            id="home-tools-heading"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0A1124] dark:text-white"
          >
            Interactive Browser Tools
          </h2>
          <Link
            to="/spaces/tools"
            className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline underline-offset-4"
          >
            All {workingTools.length} tools
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {workingTools.slice(0, 6).map((tool) => (
            <SurfaceCard key={tool.id} variant="solid" className="p-4 flex flex-col justify-between gap-3">
              <Link to={getEntryPath(tool)} className="block space-y-1 group">
                <p className="text-[11px] font-semibold text-[#2563EB] dark:text-cyan-300">
                  {tool.category}
                </p>
                <h3 className="font-display text-sm sm:text-base font-bold text-[#0A1124] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 transition-colors">
                  {tool.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                  {tool.summary}
                </p>
              </Link>
              <Link
                to={getEntryPath(tool)}
                className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 inline-flex items-center gap-1 hover:underline"
              >
                <span>Open utility</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </SurfaceCard>
          ))}
        </div>
      </section>

      {/* 6. Editorial Featured Discoveries */}
      <section aria-labelledby="home-curated-heading">
        <div className="flex items-baseline justify-between gap-3 mb-3.5 px-0.5">
          <h2
            id="home-curated-heading"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0A1124] dark:text-white"
          >
            Editorial Highlights
          </h2>
          <Link
            to="/discover"
            className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline underline-offset-4"
          >
            Discover more
          </Link>
        </div>

        <div className="flex sm:grid sm:grid-cols-3 gap-3.5 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
          {EDITORIAL_HIGHLIGHTS.map((item) => (
            <GlassCard
              key={item.id}
              material="frosted"
              interactive
              className="w-[268px] sm:w-auto shrink-0 snap-start rounded-[24px] group flex flex-col"
            >
              <button
                type="button"
                onClick={() => onNavigate(item.primarySection)}
                className="text-left flex-1 flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] rounded-[24px]"
              >
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <SafeImage
                    src={item.image}
                    alt={item.imageAlt}
                    fallbackTitle={item.eyebrow}
                    subtleDarkScrim
                    containerClassName="relative w-full h-full bg-slate-200 dark:bg-slate-900"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold text-[#2563EB] dark:text-cyan-300">
                      {item.eyebrow}
                    </p>
                    <h3 className="mt-1 font-display text-sm sm:text-base font-bold text-[#0A1124] dark:text-white leading-snug line-clamp-2">
                      {item.title}
                    </h3>
                  </div>
                </div>
              </button>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* 7. Quick Copyable Kits Strip */}
      <section aria-labelledby="home-kits-heading">
        <div className="flex items-baseline justify-between gap-3 mb-3.5 px-0.5">
          <h2
            id="home-kits-heading"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0A1124] dark:text-white"
          >
            Quick Copyable Kits
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('resources')}
            className="min-h-[44px] sm:min-h-[32px] px-1 text-xs font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline underline-offset-4 cursor-pointer"
          >
            Resources
          </button>
        </div>

        <div className="space-y-2.5">
          {copyableKits.map((entry) => {
            const isCopied = copiedId === entry.id;
            return (
              <GlassCard
                key={entry.id}
                material="frosted"
                className="rounded-[20px] px-4 py-3 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onSelectEntry(entry)}
                  className="min-w-0 flex-1 text-left py-0.5 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-lg"
                >
                  <div className="text-sm font-semibold text-[#0A1124] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 truncate transition-colors">
                    {entry.title}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5">
                    {entry.category} · {entry.readingTime}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickCopy(entry)}
                  aria-label={`Copy ${entry.title}`}
                  className="min-h-[44px] sm:min-h-[36px] px-3.5 rounded-full glass-tinted text-xs font-semibold text-[#1D4ED8] dark:text-cyan-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                >
                  {isCopied ? (
                    <>
                      <Check
                        className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </GlassCard>
            );
          })}
        </div>
      </section>
    </div>
  );
}
