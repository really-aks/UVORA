import {
  ArrowRight,
  Check,
  Copy,
  Maximize2,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePageContextualAction } from '../../app/providers/ContextualActionContext';
import {
  getEntriesBySection,
  getSectionById,
} from '../../data/platformData';
import type {
  AsyncViewState,
  PlatformEntry,
  RouteView,
  SectionId,
} from '../../types/platform';
import { Button } from '../ui/Button';
import { GlassCard } from '../ui/GlassCard';
import { SafeImage } from '../ui/SafeImage';
import { EmptyState, ErrorState, LoadingState } from '../ui/StateDisplay';
import { SurfaceCard } from '../ui/SurfaceCard';
import { SECTION_VISUALS } from '../ui/UvoraBrand';

interface SectionViewProps {
  sectionId: SectionId;
  onNavigate: (view: RouteView) => void;
  onSelectEntry: (entry: PlatformEntry) => void;
}

const PREVIEW_STATES: { id: AsyncViewState; label: string }[] = [
  { id: 'ready', label: 'Ready' },
  { id: 'loading', label: 'Loading' },
  { id: 'empty', label: 'Empty' },
  { id: 'error', label: 'Error' },
];

const TAB_SPRING = { type: 'spring', stiffness: 440, damping: 34 } as const;

export function SectionView({
  sectionId,
  onSelectEntry,
}: SectionViewProps) {
  const section = getSectionById(sectionId);
  const visual = SECTION_VISUALS[sectionId];
  const SectionIcon = visual.icon;

  const allSectionEntries = useMemo(
    () => getEntriesBySection(sectionId),
    [sectionId]
  );

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [localFilter, setLocalFilter] = useState('');
  const [previewState, setPreviewState] = useState<AsyncViewState>('ready');
  const [showStateControls, setShowStateControls] = useState(false);
  const [activeDesktopEntryId, setActiveDesktopEntryId] = useState<string>(
    allSectionEntries[0]?.id ?? ''
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const categoryRailRef = useRef<HTMLDivElement | null>(null);

  const handleJumpToCategories = useCallback(() => {
    const rail = categoryRailRef.current;
    if (!rail) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rail.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'center',
    });
    const selectedTab =
      rail.querySelector<HTMLButtonElement>('button[aria-selected="true"]') ??
      rail.querySelector<HTMLButtonElement>('button');
    selectedTab?.focus({ preventScroll: true });
  }, []);

  usePageContextualAction({
    id: `space-categories-${sectionId}`,
    icon: SlidersHorizontal,
    label: `Filter ${section.title} categories`,
    onAction: handleJumpToCategories,
    isActive: selectedCategory !== 'All' || Boolean(localFilter.trim()),
  });

  useEffect(() => {
    setSelectedCategory('All');
    setLocalFilter('');
    setPreviewState('ready');
    setShowStateControls(false);
    setActiveDesktopEntryId(allSectionEntries[0]?.id ?? '');
    setCopiedId(null);
  }, [sectionId, allSectionEntries]);

  const filteredEntries = useMemo(() => {
    const query = localFilter.trim().toLowerCase();
    return allSectionEntries.filter((entry) => {
      const matchesCategory =
        selectedCategory === 'All' || entry.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      const haystack = `${entry.title} ${entry.summary} ${entry.category}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [allSectionEntries, selectedCategory, localFilter]);

  const inspectedEntry = useMemo(() => {
    return (
      filteredEntries.find((entry) => entry.id === activeDesktopEntryId) ??
      filteredEntries[0] ??
      null
    );
  }, [filteredEntries, activeDesktopEntryId]);

  const effectiveState: AsyncViewState =
    previewState !== 'ready'
      ? previewState
      : filteredEntries.length === 0
        ? 'empty'
        : 'ready';

  const handleResetFilters = () => {
    setSelectedCategory('All');
    setLocalFilter('');
    setPreviewState('ready');
  };

  const handleEntryClick = (entry: PlatformEntry) => {
    setActiveDesktopEntryId(entry.id);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      onSelectEntry(entry);
    }
  };

  const handleCopyTemplate = async (entry: PlatformEntry) => {
    if (!entry.copyableTemplate) return;
    try {
      await navigator.clipboard.writeText(entry.copyableTemplate);
      setCopiedId(entry.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === entry.id ? null : prev));
      }, 2000);
    } catch {
      onSelectEntry(entry);
    }
  };

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      {/* 1. BitChord Atmospheric Blurred-Backdrop Section Header */}
      <GlassCard
        material="crystal"
        accentEdge={visual.edge}
        ambientGlow={visual.orbGlow}
        className="rounded-[28px] overflow-hidden"
      >
        <div className="relative p-5 sm:p-7">
          {section.featuredImage && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.14] dark:opacity-[0.18]"
            >
              <SafeImage
                src={section.featuredImage}
                alt=""
                containerClassName="relative w-full h-full"
                className="w-full h-full object-cover scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#F1F5FB] via-[#F1F5FB]/85 to-transparent dark:from-[#060811] dark:via-[#060811]/85 dark:to-transparent" />
            </div>
          )}

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-xl">
              <div className="flex items-center gap-3">
                <span
                  className={`w-11 h-11 rounded-[15px] border flex items-center justify-center shrink-0 ${visual.iconBg}`}
                >
                  <SectionIcon className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {visual.shortLabel} · {allSectionEntries.length}{' '}
                    {allSectionEntries.length === 1 ? 'item' : 'items'}
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white leading-tight">
                    {section.title}
                  </h1>
                </div>
              </div>

              <p className="mt-3 text-sm sm:text-[15px] text-slate-700 dark:text-slate-200 leading-relaxed">
                {section.tagline}
              </p>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {section.purposeNote}
              </p>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* 2. Clean Category Filter Pills + Inline Filter Input */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          ref={categoryRailRef}
          role="tablist"
          aria-label={`Filter ${section.title} by category`}
          className="flex items-center gap-1 p-1 rounded-full glass-frosted overflow-x-auto no-scrollbar"
        >
          {section.categories.map((category) => {
            const isSelected = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setSelectedCategory(category);
                  setPreviewState('ready');
                }}
                className={`relative min-h-[40px] sm:min-h-[34px] px-3.5 py-1 text-xs font-medium rounded-full whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                  isSelected
                    ? 'text-[#0A1124] dark:text-white font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0A1124] dark:hover:text-white'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId={`section-cat-${sectionId}`}
                    transition={TAB_SPRING}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full glass-lens -z-10"
                  />
                )}
                {category}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search
              className="w-4 h-4 text-blue-600 dark:text-cyan-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={localFilter}
              onChange={(event) => {
                setLocalFilter(event.target.value);
                setPreviewState('ready');
              }}
              placeholder={`Filter ${section.title.toLowerCase()}…`}
              aria-label={`Filter entries inside ${section.title}`}
              className="w-full min-h-[44px] sm:min-h-[40px] pl-10 pr-3.5 py-1.5 text-sm rounded-full glass-frosted text-[#0A1124] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowStateControls((prev) => !prev)}
            aria-label="Toggle UI state preview"
            aria-expanded={showStateControls}
            title="Preview loading, empty, and error states"
            className={`min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
              showStateControls || previewState !== 'ready'
                ? 'glass-tinted text-[#1D4ED8] dark:text-cyan-200'
                : 'glass-frosted text-slate-600 dark:text-slate-300'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Discreet Collapsible UI State Tester (Hidden by default for clean UX) */}
      {showStateControls && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-[18px] glass-frosted flex-wrap">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Preview view state:
          </span>
          <div className="inline-flex items-center gap-1 p-1 rounded-full glass-ambient">
            {PREVIEW_STATES.map((stateItem) => {
              const isSelected = previewState === stateItem.id;
              return (
                <button
                  key={stateItem.id}
                  type="button"
                  onClick={() => setPreviewState(stateItem.id)}
                  className={`min-h-[38px] sm:min-h-[32px] px-3 py-1 text-xs font-medium rounded-full whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'glass-lens text-[#0A1124] dark:text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {stateItem.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Dedicated Section Entries */}
      <section aria-label={`${section.title} entries`}>
        {effectiveState === 'loading' && (
          <LoadingState count={3} label={`Loading ${section.title} entries…`} />
        )}

        {effectiveState === 'error' && (
          <ErrorState
            title={`Could not load ${section.title}`}
            description="Tap Try Again to restore this section."
            onRetry={() => setPreviewState('ready')}
          />
        )}

        {effectiveState === 'empty' && (
          <EmptyState
            title={`No matches in ${section.title}`}
            description={
              localFilter
                ? `Nothing matched “${localFilter}”. Clear the filter to view all entries.`
                : 'No entries are visible for this filter.'
            }
            actionLabel="Reset Filters"
            onAction={handleResetFilters}
          />
        )}

        {effectiveState === 'ready' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5 space-y-3">
              {filteredEntries.map((entry) => {
                const isSelected = inspectedEntry?.id === entry.id;
                return (
                  <GlassCard
                    key={entry.id}
                    material={isSelected ? 'tinted' : 'frosted'}
                    accentEdge={isSelected ? visual.edge : 'none'}
                    interactive
                    className="rounded-[24px] group"
                  >
                    <button
                      type="button"
                      onClick={() => handleEntryClick(entry)}
                      className="p-5 text-left w-full flex flex-col justify-between gap-3.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] rounded-[24px]"
                    >
                      <div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                          <span className={`font-semibold ${visual.accentText}`}>
                            {entry.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{entry.readingTime}</span>
                        </div>
                        <h2 className="mt-1.5 font-display text-lg font-bold text-[#0A1124] dark:text-white leading-snug">
                          {entry.title}
                        </h2>
                        <p className="mt-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed line-clamp-2">
                          {entry.summary}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-900/8 dark:border-white/10 flex items-center justify-between gap-2 text-xs">
                        <span
                          className={
                            entry.availability === 'Available in Foundation'
                              ? 'font-medium text-emerald-700 dark:text-emerald-400'
                              : 'font-medium text-slate-600 dark:text-slate-400'
                          }
                        >
                          {entry.availability}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#0A1124] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 transition-colors shrink-0">
                          <span className="lg:hidden">Open</span>
                          <span className="hidden lg:inline">
                            {isSelected ? 'Reading' : 'Open'}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  </GlassCard>
                );
              })}
            </div>

            {/* Calm Desktop Side Reader Pane (Matte Reading Surface) */}
            {inspectedEntry && (
              <div className="hidden lg:block lg:col-span-7 sticky top-20">
                <SurfaceCard
                  variant="solid"
                  accentEdge={visual.edge}
                  className="rounded-[26px] p-6 space-y-5"
                >
                  <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-900/8 dark:border-white/10">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                        <span className={`font-semibold ${visual.accentText}`}>
                          {section.title}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{inspectedEntry.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{inspectedEntry.readingTime}</span>
                      </div>
                      <h2 className="mt-1.5 font-display text-2xl font-bold text-[#0A1124] dark:text-white leading-tight text-balance">
                        {inspectedEntry.title}
                      </h2>
                    </div>

                    <Button
                      variant="secondary"
                      size="sm"
                      className="rounded-full"
                      onClick={() => onSelectEntry(inspectedEntry)}
                    >
                      <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Expand</span>
                    </Button>
                  </div>

                  <p className="text-[15px] font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
                    {inspectedEntry.summary}
                  </p>

                  <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {inspectedEntry.body.map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
                  </div>

                  <div className="pt-4 border-t border-slate-900/8 dark:border-white/10">
                    <h3 className="font-display text-sm font-semibold text-[#0A1124] dark:text-white mb-2.5">
                      Key Points
                    </h3>
                    <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {inspectedEntry.keyPoints.map((point, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span
                            className={`font-mono text-xs mt-0.5 tabular-nums shrink-0 ${visual.accentText}`}
                            aria-hidden="true"
                          >
                            0{idx + 1}.
                          </span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {inspectedEntry.copyableTemplate && (
                    <div className="pt-4 border-t border-slate-900/8 dark:border-white/10">
                      <div className="flex items-center justify-between gap-3 mb-2.5">
                        <h3 className="font-display text-sm font-semibold text-[#0A1124] dark:text-white">
                          Ready-to-Copy Reference
                        </h3>
                        <Button
                          variant="tinted"
                          size="sm"
                          className="rounded-full"
                          onClick={() => handleCopyTemplate(inspectedEntry)}
                        >
                          {copiedId === inspectedEntry.id ? (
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
                        </Button>
                      </div>
                      <pre className="p-4 rounded-[18px] glass-ambient font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed overflow-x-auto">
                        {inspectedEntry.copyableTemplate}
                      </pre>
                    </div>
                  )}
                </SurfaceCard>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
