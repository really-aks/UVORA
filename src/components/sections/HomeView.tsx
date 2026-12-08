import { ArrowRight, Search } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import {
  EDITORIAL_HIGHLIGHTS,
  HERO_MEDIA,
  PLATFORM_ENTRIES,
  PLATFORM_SECTIONS,
  getEntriesBySection,
} from '../../data/platformData';
import { uvoraTokens } from '../../theme/tokens';
import type { AsyncViewState, PlatformEntry, RouteView, SectionId } from '../../types/platform';
import { Button } from '../ui/Button';
import { SafeImage } from '../ui/SafeImage';
import { EmptyState, ErrorState, LoadingState } from '../ui/StateDisplay';

interface HomeViewProps {
  onNavigate: (view: RouteView) => void;
  onOpenSearch: (initialQuery?: string) => void;
  onSelectEntry: (entry: PlatformEntry) => void;
}

const PILLAR_GRID_SPANS: Record<SectionId, string> = {
  tools: 'lg:col-span-7',
  education: 'lg:col-span-5',
  technology: 'lg:col-span-5',
  explore: 'lg:col-span-7',
  answers: 'lg:col-span-6',
  resources: 'lg:col-span-6',
};

const STATE_TABS: { id: AsyncViewState; label: string }[] = [
  { id: 'ready', label: 'Ready' },
  { id: 'loading', label: 'Loading' },
  { id: 'empty', label: 'Empty' },
  { id: 'error', label: 'Error' },
];

const QUICK_SEARCH_PROMPTS = [
  'architecture',
  'checklist',
  'study',
  'tokens',
];

const TOKEN_SWATCHES = [
  { name: 'Canvas', value: uvoraTokens.colors.canvas, role: '60% Neutral field' },
  { name: 'Surface', value: uvoraTokens.colors.surface, role: '30% Card surface' },
  { name: 'Primary Ink', value: uvoraTokens.colors.ink, role: 'Headings & clarity' },
  { name: 'Cobalt Accent', value: uvoraTokens.colors.accent, role: '10% Action focus' },
];

export function HomeView({
  onNavigate,
  onOpenSearch,
  onSelectEntry,
}: HomeViewProps) {
  const [heroQuery, setHeroQuery] = useState('');
  const [demoState, setDemoState] = useState<AsyncViewState>('ready');

  const sampleEntries = PLATFORM_ENTRIES.slice(3, 5);

  const handleHeroSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    onOpenSearch(heroQuery.trim());
  };

  return (
    <div className="w-full">
      {/* 1. HERO SECTION */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-14 lg:pt-16 pb-12 sm:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Focal Carrier: Value Proposition + Universal Search */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs sm:text-sm font-medium text-slate-600 flex items-center gap-2">
              <span className="font-semibold text-[#1D4ED8]">UVORA</span>
              <span aria-hidden="true">·</span>
              <span>Digital Platform Foundation</span>
            </p>

            <h1 className="mt-3 font-display text-[clamp(2.25rem,4.5vw,3.75rem)] font-bold tracking-tight text-[#0F172A] leading-[1.08] text-balance">
              One place. Endless possibilities.
            </h1>

            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              A calm, mobile-first digital home designed to unite everyday tools,
              structured education, technology guides, curated discovery, clear
              answers, and reusable resources.
            </p>

            {/* Inline Universal Search Trigger */}
            <form
              onSubmit={handleHeroSearchSubmit}
              role="search"
              aria-label="Search UVORA"
              className="mt-7 w-full max-w-xl"
            >
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={heroQuery}
                    onChange={(event) => setHeroQuery(event.target.value)}
                    placeholder="Search tools, guides, answers, resources…"
                    aria-label="Search UVORA content"
                    className="w-full min-h-[48px] pl-11 pr-4 py-3 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                </div>
                <Button type="submit" variant="primary" className="min-h-[48px] px-6">
                  Search UVORA
                </Button>
              </div>

              <div className="mt-3 flex items-center gap-x-2 gap-y-1 flex-wrap text-xs text-slate-500">
                <span>Try searching:</span>
                {QUICK_SEARCH_PROMPTS.map((term, idx) => (
                  <span key={term} className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenSearch(term)}
                      className="font-medium text-slate-700 hover:text-[#1D4ED8] hover:underline underline-offset-4 py-1 cursor-pointer"
                    >
                      {term}
                    </button>
                    {idx < QUICK_SEARCH_PROMPTS.length - 1 && (
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </form>

            {/* Single Secondary Navigation Link */}
            <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between gap-4 max-w-xl">
              <div className="text-xs sm:text-sm text-slate-600 tabular-nums">
                <span className="font-semibold text-[#0F172A]">6</span> sections prepared
                <span className="mx-2 text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="font-semibold text-[#0F172A]">
                  {PLATFORM_ENTRIES.length}
                </span>{' '}
                indexed entries
              </div>
              <a
                href="#platform-sections"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0 py-1"
              >
                <span>Browse sections</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Right Column: Curated Sunlit Editorial Workspace */}
          <div className="lg:col-span-6">
            <SafeImage
              src={HERO_MEDIA.src}
              alt={HERO_MEDIA.alt}
              fallbackTitle="UVORA Workspace"
              containerClassName="relative aspect-[16/10] lg:aspect-auto lg:h-full w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 2. SIX PLATFORM SECTIONS (ASYMMETRIC BENTO GRID) */}
      <section
        id="platform-sections"
        aria-labelledby="sections-heading"
        className="border-t border-slate-200 bg-white py-14 sm:py-20"
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10 sm:mb-12">
            <p className="text-xs font-medium text-[#1D4ED8] mb-2">
              Platform Architecture
            </p>
            <h2
              id="sections-heading"
              className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#0F172A] text-balance"
            >
              Six focused sections built on one shared system
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Every section uses the same mobile-first navigation, filtering, and
              universal search architecture so UVORA can expand cleanly over future
              milestones.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 sm:gap-5">
            {PLATFORM_SECTIONS.map((section) => {
              const count = getEntriesBySection(section.id).length;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => onNavigate(section.id)}
                  className={`${PILLAR_GRID_SPANS[section.id]} group text-left rounded-2xl border border-slate-200 bg-[#F8FAFC] hover:bg-white hover:border-slate-300 p-6 sm:p-7 flex flex-col justify-between gap-6 transition-[background-color,border-color] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                        {section.index}
                      </span>
                      <ArrowRight
                        className="w-4 h-4 text-slate-400 group-hover:text-[#1D4ED8] group-hover:translate-x-0.5 transition-transform duration-150"
                        aria-hidden="true"
                      />
                    </div>

                    <h3 className="mt-3 font-display text-2xl font-bold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors">
                      {section.title}
                    </h3>

                    <p className="mt-2 text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-xl">
                      {section.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-200/80 flex items-center justify-between gap-3 text-xs text-slate-500">
                    <span className="tabular-nums">
                      {count} {count === 1 ? 'entry' : 'entries'} prepared
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      {section.id === 'tools' ? 'Milestone 2 specs' : 'Foundation ready'}
                    </span>
                    <span className="font-medium text-[#0F172A] group-hover:text-[#1D4ED8] whitespace-nowrap shrink-0">
                      Open section
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. EDITORIAL VISUAL REST & PAIRED PILLARS */}
      <section
        aria-labelledby="highlights-heading"
        className="py-14 sm:py-20 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-[#1D4ED8] mb-2">
              How UVORA Connects
            </p>
            <h2
              id="highlights-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] text-balance"
            >
              Designed for calm reading and quick action on any screen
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {EDITORIAL_HIGHLIGHTS.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col"
            >
              <SafeImage
                src={item.image}
                alt={item.imageAlt}
                fallbackTitle={item.eyebrow}
                containerClassName="relative aspect-[4/3] w-full bg-slate-100 border-b border-slate-100"
                className="w-full h-full object-cover"
              />
              <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {item.eyebrow}
                  </p>
                  <h3 className="mt-2 font-display text-lg font-bold text-[#0F172A] leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center gap-4 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => onNavigate(item.primarySection)}
                    className="min-h-[40px] inline-flex items-center gap-1 text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                  >
                    <span className="capitalize">{item.primarySection}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <span className="text-slate-300" aria-hidden="true">
                    /
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.secondarySection)}
                    className="min-h-[40px] inline-flex items-center gap-1 text-slate-700 hover:text-[#0F172A] cursor-pointer"
                  >
                    <span className="capitalize">{item.secondarySection}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 4. FOUNDATION SYSTEM & LIVE STATE VERIFICATION */}
      <section
        aria-labelledby="foundation-lab-heading"
        className="border-t border-slate-200 bg-white py-14 sm:py-20"
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left: Design Tokens & Honest Milestone 1 Summary */}
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-[#1D4ED8] mb-2">
                Foundation System
              </p>
              <h2
                id="foundation-lab-heading"
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] text-balance"
              >
                Reusable design tokens and resilient UI states
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                Milestone 1 focuses strictly on the architectural foundation. Every
                future UVORA module inherits these central tokens and verified
                Loading, Empty, and Error patterns automatically.
              </p>

              <div className="mt-6 divide-y divide-slate-200 border-t border-b border-slate-200">
                {TOKEN_SWATCHES.map((swatch) => (
                  <div
                    key={swatch.name}
                    className="py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-5 h-5 rounded-md border border-slate-300 shrink-0"
                        style={{ backgroundColor: swatch.value }}
                        aria-hidden="true"
                      />
                      <span className="font-medium text-[#0F172A] truncate">
                        {swatch.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 shrink-0">
                      <span className="hidden sm:inline">{swatch.role}</span>
                      <span className="font-mono text-slate-700">
                        {swatch.value}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 text-xs text-slate-500 leading-relaxed">
                Typography: <span className="font-medium text-slate-700">{uvoraTokens.typography.display}</span>{' '}
                · <span className="font-medium text-slate-700">{uvoraTokens.typography.body}</span>{' '}
                · <span className="font-mono text-slate-700">{uvoraTokens.typography.mono}</span>
              </div>
            </div>

            {/* Right: Interactive UI State Inspector */}
            <div className="lg:col-span-7">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#0F172A]">
                    Interactive State Verification
                  </h3>
                  <p className="text-xs text-slate-500">
                    Test how UVORA displays ready, loading, empty, and error surfaces.
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="Inspect UI states"
                  className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto"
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
                        className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                          isSelected
                            ? 'bg-white text-[#0F172A] shadow-xs'
                            : 'text-slate-600 hover:text-[#0F172A]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                {demoState === 'loading' && (
                  <LoadingState count={2} compact label="Previewing loading state…" />
                )}

                {demoState === 'empty' && (
                  <EmptyState
                    title="No items match this filter"
                    description="When a search or category returns zero results, UVORA explains why and provides a single recovery action."
                    actionLabel="Return to Ready State"
                    onAction={() => setDemoState('ready')}
                  />
                )}

                {demoState === 'error' && (
                  <ErrorState
                    title="Unable to reach content service"
                    description="Error surfaces pair clear iconography and plain language with a working retry action."
                    retryLabel="Reload Preview"
                    onRetry={() => setDemoState('ready')}
                  />
                )}

                {demoState === 'ready' && (
                  <div className="space-y-3">
                    {sampleEntries.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => onSelectEntry(entry)}
                        className="w-full text-left rounded-2xl border border-slate-200 bg-[#F8FAFC] hover:bg-white hover:border-slate-300 p-5 flex items-start justify-between gap-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <span className="font-medium text-slate-700 capitalize">
                              {entry.sectionId}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{entry.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{entry.readingTime}</span>
                          </div>
                          <h4 className="mt-1.5 font-display text-lg font-semibold text-[#0F172A]">
                            {entry.title}
                          </h4>
                          <p className="mt-1 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                            {entry.summary}
                          </p>
                        </div>
                        <ArrowRight
                          className="w-4 h-4 text-slate-400 shrink-0 mt-1"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
