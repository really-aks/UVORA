import { ArrowRight, ArrowUpRight, Check, Copy, Search } from 'lucide-react';
import { useState } from 'react';
import {
  EDITORIAL_HIGHLIGHTS,
  HERO_MEDIA,
  PLATFORM_SECTIONS,
  getEntriesBySection,
} from '../../data/platformData';
import type { ThemeMode } from '../../theme/tokens';
import type { PlatformEntry, RouteView, SectionId } from '../../types/platform';
import { GlassCard } from '../ui/GlassCard';
import { SafeImage } from '../ui/SafeImage';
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
  tools: 'blueprints',
  education: 'guides',
  technology: 'notes',
  explore: 'pathways',
  answers: 'answers',
  resources: 'kits',
};

export function HomeView({
  onNavigate,
  onOpenSearch,
  onSelectEntry,
}: HomeViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyableKits = getEntriesBySection('resources').filter((entry) =>
    Boolean(entry.copyableTemplate)
  );

  const handleQuickCopy = async (entry: PlatformEntry) => {
    if (!entry.copyableTemplate) return;
    try {
      await navigator.clipboard.writeText(entry.copyableTemplate);
      setCopiedId(entry.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === entry.id ? null : prev));
      }, 1800);
    } catch {
      onSelectEntry(entry);
    }
  };

  return (
    <div className="w-full space-y-7 sm:space-y-9">
      {/* 1. Clean Floating Liquid Glass Search Bar */}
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
            Search tools, guides, answers, or kits…
          </span>
        </span>
        <kbd className="hidden sm:inline font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
          ⌘K
        </kbd>
      </button>

      {/* 2. Single Calm Featured Glass Showcase Banner */}
      <section aria-label="UVORA Overview">
        <GlassCard
          material="ambient"
          accentEdge="aurora"
          className="rounded-[28px] p-1.5"
        >
          <div className="relative h-[210px] sm:h-[248px] w-full rounded-[22px] overflow-hidden bg-slate-200 dark:bg-slate-900">
            <SafeImage
              src={HERO_MEDIA.src}
              alt={HERO_MEDIA.alt}
              fallbackTitle="UVORA"
              containerClassName="relative w-full h-full"
              className="w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050711]/90 via-[#050711]/40 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <div className="max-w-lg">
                <p className="text-xs font-semibold text-cyan-300 tracking-wide">
                  UVORA Ecosystem
                </p>
                <h1 className="mt-1 font-display text-2xl sm:text-4xl font-bold tracking-tight text-white leading-[1.08] text-balance">
                  One place. Endless possibilities.
                </h1>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="self-start sm:self-auto min-h-[44px] px-4 rounded-full glass-deep text-xs font-semibold text-[#0A1124] dark:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
              >
                <span>Explore Map</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </GlassCard>
      </section>

      {/* 3. Six Pillars — Clean Airy Glass App Grid (Each opens its own dedicated page) */}
      <section aria-labelledby="home-pillars-heading">
        <div className="flex items-baseline justify-between gap-3 mb-3.5 px-0.5">
          <h2
            id="home-pillars-heading"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0A1124] dark:text-white"
          >
            Spaces
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Tap any space to open
          </span>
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

      {/* 4. Curated Horizontal Swipe Carousel (BitChord-style calm horizontal discovery) */}
      <section aria-labelledby="home-curated-heading">
        <div className="flex items-baseline justify-between gap-3 mb-3.5 px-0.5">
          <h2
            id="home-curated-heading"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0A1124] dark:text-white"
          >
            Curated For You
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="min-h-[44px] sm:min-h-[32px] px-1 text-xs font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline underline-offset-4 cursor-pointer"
          >
            See all
          </button>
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

      {/* 5. Quick Copyable Kits Strip */}
      <section aria-labelledby="home-kits-heading">
        <div className="flex items-baseline justify-between gap-3 mb-3.5 px-0.5">
          <h2
            id="home-kits-heading"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0A1124] dark:text-white"
          >
            Quick Kits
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
