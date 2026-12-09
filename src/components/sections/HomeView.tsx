import { ArrowRight, ArrowUpRight, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { type FormEvent, useState } from 'react';
import {
  EDITORIAL_HIGHLIGHTS,
  HERO_MEDIA,
  PLATFORM_ENTRIES,
  getEntriesBySection,
  getSectionById,
} from '../../data/platformData';
import {
  GLASS_MATERIALS,
  type ThemeMode,
  uvoraTokens,
} from '../../theme/tokens';
import type {
  AsyncViewState,
  PlatformEntry,
  RouteView,
} from '../../types/platform';
import { Button } from '../ui/Button';
import { GlassCard } from '../ui/GlassCard';
import { SafeImage } from '../ui/SafeImage';
import { EmptyState, ErrorState, LoadingState } from '../ui/StateDisplay';
import { ThemeToggle } from '../ui/ThemeToggle';

interface HomeViewProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSelectTheme: (mode: ThemeMode) => void;
  onNavigate: (view: RouteView) => void;
  onOpenSearch: (initialQuery?: string) => void;
  onSelectEntry: (entry: PlatformEntry) => void;
}

const STATE_TABS: { id: AsyncViewState; label: string }[] = [
  { id: 'ready', label: 'Ready' },
  { id: 'loading', label: 'Loading' },
  { id: 'empty', label: 'Empty' },
  { id: 'error', label: 'Error' },
];

const QUICK_SEARCH_PROMPTS = ['architecture', 'checklist', 'study', 'tokens'];
const TAB_SPRING = { type: 'spring', stiffness: 440, damping: 34 } as const;
const HERO_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function HomeView({
  theme,
  onToggleTheme,
  onSelectTheme,
  onNavigate,
  onOpenSearch,
  onSelectEntry,
}: HomeViewProps) {
  const [heroQuery, setHeroQuery] = useState('');
  const [demoState, setDemoState] = useState<AsyncViewState>('ready');

  const activeThemeTokens = uvoraTokens.themes[theme];

  const toolsSection = getSectionById('tools');
  const educationSection = getSectionById('education');
  const technologySection = getSectionById('technology');
  const exploreSection = getSectionById('explore');
  const answersSection = getSectionById('answers');
  const resourcesSection = getSectionById('resources');

  const toolsEntries = getEntriesBySection('tools');
  const educationEntries = getEntriesBySection('education');
  const technologyEntries = getEntriesBySection('technology');
  const exploreEntries = getEntriesBySection('explore');
  const answersEntries = getEntriesBySection('answers');
  const resourcesEntries = getEntriesBySection('resources');

  const leadHighlight = EDITORIAL_HIGHLIGHTS[0];
  const secondaryHighlights = EDITORIAL_HIGHLIGHTS.slice(1);
  const sampleEntries = PLATFORM_ENTRIES.slice(3, 5);

  const handleHeroSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    onOpenSearch(heroQuery.trim());
  };

  return (
    <div className="w-full">
      {/* ====================================================================
          BAND 1 — FLAGSHIP HERO STAGE & CRYSTAL GLASS COMMAND DOCK
          ==================================================================== */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 sm:pt-12 lg:pt-14 pb-14 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Focal Carrier */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.26, ease: HERO_EASE }}
            className="lg:col-span-7 flex flex-col justify-center"
          >
            <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-[#2563EB] dark:text-cyan-300">
                UVORA
              </span>
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
                ·
              </span>
              <span>All-in-One Digital Ecosystem</span>
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
                ·
              </span>
              <span>{activeThemeTokens.label}</span>
            </p>

            <h1 className="mt-4 font-display text-[clamp(2.5rem,5.2vw,4.25rem)] font-bold tracking-tight text-[#091020] dark:text-white leading-[1.04] text-balance">
              One place.{' '}
              <span className="bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-600 dark:from-violet-300 dark:via-sky-300 dark:to-cyan-300 bg-clip-text text-transparent">
                Endless possibilities.
              </span>
            </h1>

            <p className="mt-4 text-base sm:text-lg text-slate-700 dark:text-slate-300 leading-relaxed max-w-xl">
              A calm, mobile-first digital platform engineered to unite practical
              tools, structured education, technology guides, curated discovery,
              direct answers, and reusable resources.
            </p>

            {/* Crystal Glass Command Search Dock */}
            <GlassCard
              material="crystal"
              accentEdge="aurora"
              sheen
              className="mt-7 p-2.5 sm:p-3 max-w-xl"
            >
              <form
                onSubmit={handleHeroSearchSubmit}
                role="search"
                aria-label="Search UVORA"
              >
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search
                      className="w-4 h-4 text-blue-600 dark:text-cyan-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={heroQuery}
                      onChange={(event) => setHeroQuery(event.target.value)}
                      placeholder="Search tools, guides, answers, resources…"
                      aria-label="Search UVORA content"
                      className="w-full min-h-[48px] pl-10 pr-3.5 py-2.5 text-sm rounded-[14px] bg-white/80 dark:bg-slate-950/55 border border-slate-900/10 dark:border-white/12 text-[#091020] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:border-blue-500/70 dark:focus:border-cyan-400/70 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    className="min-h-[48px] px-6"
                  >
                    Search UVORA
                  </Button>
                </div>

                <div className="mt-2.5 px-1.5 flex items-center gap-x-2 gap-y-1 flex-wrap text-xs text-slate-600 dark:text-slate-400">
                  <span>Quick search:</span>
                  {QUICK_SEARCH_PROMPTS.map((term, idx) => (
                    <span key={term} className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenSearch(term)}
                        className="font-medium text-slate-800 dark:text-slate-200 hover:text-[#2563EB] dark:hover:text-cyan-300 hover:underline underline-offset-4 py-1 cursor-pointer"
                      >
                        {term}
                      </button>
                      {idx < QUICK_SEARCH_PROMPTS.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="text-slate-400/70 dark:text-slate-600"
                        >
                          ·
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </form>
            </GlassCard>

            {/* Hero Utility Row: Real Index Totals + Theme Controls */}
            <div className="mt-6 pt-5 border-t border-slate-900/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 max-w-xl">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                  <strong className="font-semibold text-[#091020] dark:text-white">
                    6
                  </strong>{' '}
                  pillars
                  <span
                    className="mx-2 text-slate-400 dark:text-slate-600"
                    aria-hidden="true"
                  >
                    ·
                  </span>
                  <strong className="font-semibold text-[#091020] dark:text-white">
                    {PLATFORM_ENTRIES.length}
                  </strong>{' '}
                  indexed entries
                </span>
                <a
                  href="#platform-sections"
                  className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline underline-offset-4 whitespace-nowrap py-1"
                >
                  <span>Explore pillars</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>

              <ThemeToggle
                theme={theme}
                onToggle={onToggleTheme}
                onSelect={onSelectTheme}
                variant="segmented"
              />
            </div>
          </motion.div>

          {/* Right Column: Beveled Ambient Frame + Floating Deep Glass Caption (zero nested blur) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.05, ease: HERO_EASE }}
            className="lg:col-span-5"
          >
            <GlassCard
              material="ambient"
              accentEdge="aurora"
              className="p-2.5 h-full flex flex-col"
            >
              <div className="relative aspect-[16/11] lg:aspect-auto lg:flex-1 w-full rounded-[15px] overflow-hidden border border-slate-900/10 dark:border-white/12 bg-slate-200 dark:bg-slate-900">
                <SafeImage
                  src={HERO_MEDIA.src}
                  alt={HERO_MEDIA.alt}
                  fallbackTitle="UVORA Workspace"
                  containerClassName="relative w-full h-full"
                  className="w-full h-full object-cover"
                />

                {/* Measured scrim ensuring >=4.5:1 contrast for anchored Deep Glass bar */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-slate-950/75 via-slate-950/30 to-transparent"
                />

                <div className="absolute inset-x-3 bottom-3 rounded-[14px] glass-deep px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#091020] dark:text-white truncate">
                      UVORA Unified Index
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                      Tools · Education · Technology · Explore · Answers · Resources
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('explore')}
                    aria-label="Open Explore section"
                    className="min-h-[44px] sm:min-h-[36px] px-3 rounded-[10px] glass-tinted text-xs font-semibold text-[#1D4ED8] dark:text-cyan-200 whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                  >
                    <span>Explore</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </section>

      {/* ====================================================================
          BAND 2 — EDITORIAL SIX-PILLAR COMPOSITION (DISTINCT GLASS MATERIALS)
          ==================================================================== */}
      <section
        id="platform-sections"
        aria-labelledby="sections-heading"
        className="py-14 sm:py-20 border-t border-slate-900/8 dark:border-white/8"
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10 sm:mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 mb-2">
                Platform Architecture · Six Pillars
              </p>
              <h2
                id="sections-heading"
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#091020] dark:text-white text-balance"
              >
                Six distinct domains arranged for effortless movement
              </h2>
              <p className="mt-3 text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                Jump directly into a section or open any prepared guide, answer,
                blueprint specification, or copyable reference below.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onOpenSearch('')}
              className="self-start md:self-auto"
            >
              <Search
                className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-300"
                aria-hidden="true"
              />
              <span>Search All 19 Entries</span>
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* ROW 1A — 01. TOOLS (Crystal Glass Marquee Split Showcase) */}
            <GlassCard
              material="crystal"
              accentEdge="blue"
              sheen
              className="lg:col-span-7 flex flex-col sm:flex-row"
            >
              <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-300 tabular-nums">
                      {toolsSection.index} · {toolsEntries.length} specs
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('tools')}
                      className="min-h-[44px] sm:min-h-[38px] px-3 rounded-[10px] glass-tinted text-xs font-semibold text-[#1D4ED8] dark:text-cyan-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                    >
                      <span>Open Tools</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <h3 className="mt-3.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#091020] dark:text-white">
                    {toolsSection.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {toolsSection.description}
                  </p>
                </div>

                {/* Real prepared tool specs — clean hairline rows */}
                <div className="divide-y divide-slate-900/8 dark:divide-white/10 border-t border-slate-900/8 dark:border-white/10">
                  {toolsEntries.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => onSelectEntry(entry)}
                      className="w-full min-h-[48px] py-2.5 flex items-center justify-between gap-3 text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-lg"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#091020] dark:text-slate-100 group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 truncate transition-colors">
                          {entry.title}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400">
                          {entry.category} · {entry.updatedLabel}
                        </div>
                      </div>
                      <ArrowUpRight
                        className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 shrink-0 transition-colors"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>

              {toolsSection.featuredImage && (
                <div className="hidden sm:block sm:w-44 md:w-52 shrink-0 border-l border-slate-900/8 dark:border-white/10">
                  <SafeImage
                    src={toolsSection.featuredImage}
                    alt={toolsSection.featuredImageAlt ?? 'Tools'}
                    fallbackTitle="Tools"
                    subtleDarkScrim
                    containerClassName="relative w-full h-full bg-slate-200 dark:bg-slate-900"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </GlassCard>

            {/* ROW 1B — 02. EDUCATION (Frosted Glass Editorial Feature) */}
            <GlassCard
              material="frosted"
              accentEdge="cyan"
              interactive
              className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-7 gap-6"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs font-semibold text-cyan-700 dark:text-cyan-300 tabular-nums">
                    {educationSection.index} · {educationEntries.length} guides
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('education')}
                    className="min-h-[44px] sm:min-h-[38px] px-2.5 text-xs font-semibold text-[#091020] dark:text-white hover:text-[#2563EB] dark:hover:text-cyan-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-lg"
                  >
                    <span>Open section</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <h3 className="mt-3.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#091020] dark:text-white">
                  {educationSection.title}
                </h3>
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {educationSection.description}
                </p>
              </div>

              {/* Featured reading highlight */}
              {educationEntries[0] && (
                <div className="pt-4 border-t border-slate-900/8 dark:border-white/10">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Featured Guide · {educationEntries[0].readingTime}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectEntry(educationEntries[0])}
                    className="mt-1.5 w-full text-left group flex items-start justify-between gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-lg py-1"
                  >
                    <div>
                      <p className="font-display text-base font-semibold text-[#091020] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 transition-colors leading-snug">
                        {educationEntries[0].title}
                      </p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {educationEntries[0].summary}
                      </p>
                    </div>
                    <ArrowUpRight
                      className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              )}
            </GlassCard>

            {/* ROW 2A — 03. TECHNOLOGY (Frosted Glass Engineering Card) */}
            <GlassCard
              material="frosted"
              accentEdge="violet"
              interactive
              className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-7 gap-6"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs font-semibold text-violet-700 dark:text-violet-300 tabular-nums">
                    {technologySection.index} · {technologyEntries.length} notes
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('technology')}
                    className="min-h-[44px] sm:min-h-[38px] px-2.5 text-xs font-semibold text-[#091020] dark:text-white hover:text-[#2563EB] dark:hover:text-violet-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-lg"
                  >
                    <span>Open section</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <h3 className="mt-3.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#091020] dark:text-white">
                  {technologySection.title}
                </h3>
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {technologySection.description}
                </p>
                <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">
                  Architecture · Web Standards · Mobile Craft
                </p>
              </div>

              {technologyEntries[0] && (
                <div className="pt-4 border-t border-slate-900/8 dark:border-white/10">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Architecture Brief · {technologyEntries[0].readingTime}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectEntry(technologyEntries[0])}
                    className="mt-1.5 w-full text-left group flex items-start justify-between gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-lg py-1"
                  >
                    <p className="font-display text-base font-semibold text-[#091020] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-violet-300 transition-colors leading-snug">
                      {technologyEntries[0].title}
                    </p>
                    <ArrowUpRight
                      className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-[#2563EB] dark:group-hover:text-violet-300 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              )}
            </GlassCard>

            {/* ROW 2B — 04. EXPLORE (Tinted Glass Panoramic Discovery Card) */}
            <GlassCard
              material="tinted"
              accentEdge="aurora"
              sheen
              className="lg:col-span-7 flex flex-col sm:flex-row"
            >
              <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-semibold text-[#1D4ED8] dark:text-cyan-200 tabular-nums">
                      {exploreSection.index} · {exploreEntries.length} collections
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('explore')}
                      className="min-h-[44px] sm:min-h-[38px] px-3 rounded-[10px] bg-white/75 dark:bg-white/10 border border-slate-900/10 dark:border-white/15 text-xs font-semibold text-[#091020] dark:text-white inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                    >
                      <span>Open Explore</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <h3 className="mt-3.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#091020] dark:text-white">
                    {exploreSection.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {exploreSection.description}
                  </p>
                </div>

                <div className="divide-y divide-slate-900/10 dark:divide-white/12 border-t border-slate-900/10 dark:border-white/12">
                  {exploreEntries.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => onSelectEntry(entry)}
                      className="w-full min-h-[46px] py-2.5 flex items-center justify-between gap-3 text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-lg"
                    >
                      <span className="text-sm font-medium text-[#091020] dark:text-white group-hover:text-[#1D4ED8] dark:group-hover:text-cyan-200 truncate transition-colors">
                        {entry.title}
                      </span>
                      <ArrowUpRight
                        className="w-4 h-4 text-slate-500 dark:text-cyan-200/80 shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>

              {exploreSection.featuredImage && (
                <div className="hidden sm:block sm:w-44 md:w-52 shrink-0 border-l border-slate-900/10 dark:border-white/12">
                  <SafeImage
                    src={exploreSection.featuredImage}
                    alt={exploreSection.featuredImageAlt ?? 'Explore'}
                    fallbackTitle="Explore"
                    subtleDarkScrim
                    containerClassName="relative w-full h-full bg-slate-200 dark:bg-slate-900"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </GlassCard>

            {/* ROW 3A — 05. ANSWERS (Frosted Glass Knowledge List) */}
            <GlassCard
              material="frosted"
              accentEdge="violet"
              className="lg:col-span-6 p-6 sm:p-7 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs font-semibold text-violet-700 dark:text-violet-300 tabular-nums">
                    {answersSection.index} · {answersEntries.length} verified answers
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('answers')}
                    className="min-h-[44px] sm:min-h-[38px] px-2.5 text-xs font-semibold text-[#091020] dark:text-white hover:text-[#2563EB] dark:hover:text-violet-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-lg"
                  >
                    <span>All answers</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <h3 className="mt-3 font-display text-2xl font-bold tracking-tight text-[#091020] dark:text-white">
                  {answersSection.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {answersSection.tagline}
                </p>
              </div>

              <div className="divide-y divide-slate-900/8 dark:divide-white/10 border-t border-slate-900/8 dark:border-white/10">
                {answersEntries.slice(0, 3).map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onSelectEntry(entry)}
                    className="w-full min-h-[50px] py-3 flex items-center justify-between gap-3 text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-lg"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#091020] dark:text-slate-100 group-hover:text-[#2563EB] dark:group-hover:text-violet-300 truncate transition-colors">
                        {entry.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {entry.category} · {entry.readingTime}
                      </p>
                    </div>
                    <ArrowUpRight
                      className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-[#2563EB] dark:group-hover:text-violet-300 shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </GlassCard>

            {/* ROW 3B — 06. RESOURCES (Ambient Glass Reference Shelf) */}
            <GlassCard
              material="ambient"
              accentEdge="cyan"
              className="lg:col-span-6 p-6 sm:p-7 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs font-semibold text-cyan-700 dark:text-cyan-300 tabular-nums">
                    {resourcesSection.index} · {resourcesEntries.length} copyable kits
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('resources')}
                    className="min-h-[44px] sm:min-h-[38px] px-2.5 text-xs font-semibold text-[#091020] dark:text-white hover:text-[#2563EB] dark:hover:text-cyan-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-lg"
                  >
                    <span>All resources</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <h3 className="mt-3 font-display text-2xl font-bold tracking-tight text-[#091020] dark:text-white">
                  {resourcesSection.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {resourcesSection.tagline}
                </p>
              </div>

              <div className="divide-y divide-slate-900/8 dark:divide-white/10 border-t border-slate-900/8 dark:border-white/10">
                {resourcesEntries.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onSelectEntry(entry)}
                    className="w-full min-h-[50px] py-3 flex items-center justify-between gap-3 text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-lg"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#091020] dark:text-slate-100 group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 truncate transition-colors">
                        {entry.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {entry.category} · {entry.updatedLabel}
                      </p>
                    </div>
                    <ArrowUpRight
                      className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* ====================================================================
          BAND 3 — ASYMMETRIC EDITORIAL DISCOVERY (LEAD + PAIRED STORIES)
          ==================================================================== */}
      <section
        aria-labelledby="highlights-heading"
        className="py-14 sm:py-20 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-900/8 dark:border-white/8"
      >
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 mb-2">
              Curated Discovery
            </p>
            <h2
              id="highlights-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#091020] dark:text-white text-balance"
            >
              Connected tracks across utilities, learning, and knowledge
            </h2>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onNavigate('explore')}
          >
            <span>Explore Platform Map</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Button>
        </div>

        <div className="space-y-6">
          {/* Lead Wide Feature */}
          <GlassCard
            material="crystal"
            accentEdge="aurora"
            sheen
            className="grid grid-cols-1 lg:grid-cols-12 items-stretch"
          >
            <div className="lg:col-span-7 overflow-hidden">
              <SafeImage
                src={leadHighlight.image}
                alt={leadHighlight.imageAlt}
                fallbackTitle={leadHighlight.eyebrow}
                subtleDarkScrim
                containerClassName="relative aspect-[16/10] lg:aspect-auto lg:h-full w-full bg-slate-200 dark:bg-slate-900"
                className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.02]"
              />
            </div>

            <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6 border-t lg:border-t-0 lg:border-l border-slate-900/8 dark:border-white/10">
              <div>
                <p className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300">
                  {leadHighlight.eyebrow}
                </p>
                <h3 className="mt-2.5 font-display text-2xl sm:text-[28px] font-bold text-[#091020] dark:text-white leading-tight text-balance">
                  {leadHighlight.title}
                </h3>
                <p className="mt-3 text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed">
                  {leadHighlight.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-900/10 dark:border-white/10 flex items-center gap-3 flex-wrap">
                <Button
                  variant="tinted"
                  size="sm"
                  onClick={() => onNavigate(leadHighlight.primarySection)}
                >
                  <span className="capitalize">{leadHighlight.primarySection}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onNavigate(leadHighlight.secondarySection)}
                >
                  <span className="capitalize">
                    {leadHighlight.secondarySection}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </GlassCard>

          {/* Secondary 2-Column Visual Pair */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {secondaryHighlights.map((item) => (
              <GlassCard
                key={item.id}
                material="frosted"
                interactive
                className="group flex flex-col"
              >
                <div className="overflow-hidden border-b border-slate-900/8 dark:border-white/10">
                  <SafeImage
                    src={item.image}
                    alt={item.imageAlt}
                    fallbackTitle={item.eyebrow}
                    subtleDarkScrim
                    containerClassName="relative aspect-[16/10] w-full bg-slate-200 dark:bg-slate-900"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                  <div>
                    <p className="text-xs font-medium text-slate-600 dark:text-cyan-300/90">
                      {item.eyebrow}
                    </p>
                    <h3 className="mt-2 font-display text-xl font-bold text-[#091020] dark:text-white leading-snug">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-900/8 dark:border-white/10 flex items-center gap-3 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => onNavigate(item.primarySection)}
                      className="min-h-[44px] inline-flex items-center gap-1 text-[#2563EB] dark:text-cyan-300 hover:underline underline-offset-4 cursor-pointer"
                    >
                      <span className="capitalize">{item.primarySection}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span
                      className="text-slate-400 dark:text-slate-600"
                      aria-hidden="true"
                    >
                      /
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.secondarySection)}
                      className="min-h-[44px] inline-flex items-center gap-1 text-slate-800 dark:text-slate-200 hover:text-[#2563EB] dark:hover:text-white hover:underline underline-offset-4 cursor-pointer"
                    >
                      <span className="capitalize">{item.secondarySection}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          BAND 4 — 5-MATERIAL LIQUID GLASS & LIVE STATE ARCHITECTURE STUDIO
          ==================================================================== */}
      <section
        aria-labelledby="foundation-lab-heading"
        className="py-14 sm:py-20 border-t border-slate-900/8 dark:border-white/8"
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <GlassCard
            material="ambient"
            accentEdge="aurora"
            className="p-6 sm:p-8 lg:p-10 rounded-[26px]"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Left: Live 5-Tier Material Architecture Index */}
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 mb-2">
                  Design System · {activeThemeTokens.label}
                </p>
                <h2
                  id="foundation-lab-heading"
                  className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#091020] dark:text-white text-balance"
                >
                  Five optical glass tiers & resilient UI states
                </h2>
                <p className="mt-3 text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed">
                  Each glass tier has a distinct blur, translucency, reflection, and
                  depth budget calibrated for both dark obsidian and daylight crystal
                  modes.
                </p>

                <div className="mt-6 divide-y divide-slate-900/10 dark:divide-white/10 border-t border-b border-slate-900/10 dark:border-white/10">
                  {GLASS_MATERIALS.map((mat) => (
                    <div
                      key={mat.id}
                      className="py-3 flex items-center justify-between gap-3 text-xs sm:text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          aria-hidden="true"
                          className={`w-6 h-6 rounded-lg shrink-0 glass-${mat.id}`}
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-[#091020] dark:text-white truncate">
                            {mat.name}
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                            {mat.usage}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-slate-700 dark:text-cyan-200/90 whitespace-nowrap shrink-0">
                        {mat.blur}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Type:{' '}
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {uvoraTokens.typography.display}
                  </span>{' '}
                  ·{' '}
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {uvoraTokens.typography.body}
                  </span>{' '}
                  ·{' '}
                  <span className="font-mono text-slate-800 dark:text-slate-200">
                    {uvoraTokens.typography.mono}
                  </span>
                </div>
              </div>

              {/* Right: Interactive UI State Inspector */}
              <div className="lg:col-span-7">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#091020] dark:text-white">
                      Interactive State Verification
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Test UVORA’s ready, loading, empty, and error glass states live.
                    </p>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Inspect UI states"
                    className="inline-flex items-center gap-1 p-1 rounded-[14px] glass-frosted self-start sm:self-auto"
                  >
                    {STATE_TABS.map((tab) => {
                      const isSelected = demoState === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          onClick={() => setDemoState(tab.id)}
                          className={`relative min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-[10px] whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                            isSelected
                              ? 'text-[#091020] dark:text-white font-semibold'
                              : 'text-slate-600 dark:text-slate-300 hover:text-[#091020] dark:hover:text-white'
                          }`}
                        >
                          {isSelected && (
                            <motion.span
                              layoutId="home-state-tab"
                              transition={TAB_SPRING}
                              aria-hidden="true"
                              className="absolute inset-0 rounded-[10px] glass-tinted -z-10"
                            />
                          )}
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  {demoState === 'loading' && (
                    <LoadingState
                      count={2}
                      compact
                      label="Previewing loading state…"
                    />
                  )}

                  {demoState === 'empty' && (
                    <EmptyState
                      title="No items match this filter"
                      description="When a search or category returns zero results, UVORA explains why clearly and provides a one-tap reset."
                      actionLabel="Return to Ready State"
                      onAction={() => setDemoState('ready')}
                    />
                  )}

                  {demoState === 'error' && (
                    <ErrorState
                      title="Unable to reach content service"
                      description="Error surfaces combine clear iconography and plain language with a working retry action."
                      retryLabel="Reload Preview"
                      onRetry={() => setDemoState('ready')}
                    />
                  )}

                  {demoState === 'ready' && (
                    <div className="space-y-3">
                      {sampleEntries.map((entry) => (
                        <GlassCard
                          key={entry.id}
                          material="frosted"
                          interactive
                        >
                          <button
                            type="button"
                            onClick={() => onSelectEntry(entry)}
                            className="w-full text-left p-5 flex items-start justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] rounded-[22px]"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                                <span className="font-semibold text-[#2563EB] dark:text-cyan-300 capitalize">
                                  {entry.sectionId}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{entry.category}</span>
                                <span aria-hidden="true">·</span>
                                <span>{entry.readingTime}</span>
                              </div>
                              <h4 className="mt-1.5 font-display text-lg font-semibold text-[#091020] dark:text-white">
                                {entry.title}
                              </h4>
                              <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 line-clamp-2 leading-relaxed">
                                {entry.summary}
                              </p>
                            </div>
                            <ArrowRight
                              className="w-4 h-4 text-slate-400 dark:text-slate-400 shrink-0 mt-1"
                              aria-hidden="true"
                            />
                          </button>
                        </GlassCard>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </GlassCard>
        </div>
      </section>
    </div>
  );
}
