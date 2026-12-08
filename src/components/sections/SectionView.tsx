import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  PLATFORM_SECTIONS,
  getEntriesBySection,
  getSectionById,
} from '../../data/platformData';
import type { AsyncViewState, PlatformEntry, RouteView, SectionId } from '../../types/platform';
import { SafeImage } from '../ui/SafeImage';
import { EmptyState, ErrorState, LoadingState } from '../ui/StateDisplay';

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

export function SectionView({
  sectionId,
  onNavigate,
  onSelectEntry,
}: SectionViewProps) {
  const section = getSectionById(sectionId);
  const allSectionEntries = useMemo(() => getEntriesBySection(sectionId), [sectionId]);

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [localFilter, setLocalFilter] = useState('');
  const [previewState, setPreviewState] = useState<AsyncViewState>('ready');

  // Reset local filters when switching sections
  useEffect(() => {
    setSelectedCategory('All');
    setLocalFilter('');
    setPreviewState('ready');
  }, [sectionId]);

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

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-8">
      {/* Top Breadcrumb + Section Switcher */}
      <div className="flex flex-col gap-4 pb-6 border-b border-slate-200">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-2 min-h-[44px] -ml-2 px-2 text-sm font-medium text-slate-600 hover:text-[#0F172A] rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Home</span>
          </button>

          <div className="text-xs text-slate-500 font-mono tabular-nums">
            Section {section.index.replace('.', '')} / 06
          </div>
        </div>

        {/* Horizontal 6-section switcher */}
        <div
          role="navigation"
          aria-label="All UVORA sections"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
        >
          {PLATFORM_SECTIONS.map((item) => {
            const isCurrent = item.id === sectionId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isCurrent ? 'page' : undefined}
                className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                  isCurrent
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-[#0F172A] hover:border-slate-300'
                }`}
              >
                <span className="font-mono text-[11px] opacity-65 mr-1.5 tabular-nums">
                  {item.index}
                </span>
                {item.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* Section Hero Split */}
      <section className="py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span className="font-mono text-[#1D4ED8] tabular-nums">
              {section.index}
            </span>
            <span>UVORA Section</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {allSectionEntries.length} prepared{' '}
              {allSectionEntries.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          <h1 className="mt-3 font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#0F172A] text-balance">
            {section.title}
          </h1>

          <p className="mt-3 text-lg text-slate-800 font-medium leading-snug max-w-2xl">
            {section.tagline}
          </p>

          <p className="mt-3 text-base text-slate-600 leading-relaxed max-w-2xl">
            {section.description}
          </p>

          <div className="mt-6 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-600 leading-relaxed max-w-2xl">
            <span className="font-semibold text-[#0F172A]">Milestone 1 Scope: </span>
            {section.purposeNote}
          </div>
        </div>

        {section.featuredImage && (
          <div className="lg:col-span-5">
            <SafeImage
              src={section.featuredImage}
              alt={section.featuredImageAlt ?? section.title}
              fallbackTitle={section.title}
              containerClassName="relative aspect-[4/3] lg:aspect-auto lg:h-full w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100"
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </section>

      {/* Filter & State Verification Toolbar */}
      <section
        aria-label="Section filter controls"
        className="py-5 border-t border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          {/* Category Filter Tabs */}
          <div
            role="tablist"
            aria-label={`Filter ${section.title} by category`}
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto no-scrollbar"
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
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    isSelected
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {/* Inline Section Search */}
          <div className="relative flex-1 max-w-xs">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
              className="w-full min-h-[44px] pl-10 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
            />
          </div>
        </div>

        {/* Reusable UI State Preview Selector */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
            View state:
          </span>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {PREVIEW_STATES.map((stateItem) => {
              const isSelected = previewState === stateItem.id;
              return (
                <button
                  key={stateItem.id}
                  type="button"
                  onClick={() => setPreviewState(stateItem.id)}
                  className={`min-h-[36px] px-2.5 py-1 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    isSelected
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {stateItem.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section Content Body */}
      <section className="pt-8">
        {effectiveState === 'loading' && (
          <LoadingState count={3} label={`Loading ${section.title} entries…`} />
        )}

        {effectiveState === 'error' && (
          <ErrorState
            title={`Could not load ${section.title}`}
            description="This demonstrates UVORA’s recoverable error boundary for section content. Tap Try Again to return to the loaded view."
            onRetry={() => setPreviewState('ready')}
          />
        )}

        {effectiveState === 'empty' && (
          <EmptyState
            title={`No matching items in ${section.title}`}
            description={
              localFilter
                ? `Nothing in ${section.title} matched “${localFilter}”. Clear the filter to see all prepared entries.`
                : `No entries are currently visible for this filter state.`
            }
            actionLabel="Reset Filters"
            onAction={handleResetFilters}
          />
        )}

        {effectiveState === 'ready' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredEntries.map((entry) => (
              <article
                key={entry.id}
                className="group rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-[border-color,transform] duration-150 flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onSelectEntry(entry)}
                  className="p-6 text-left flex-1 flex flex-col justify-between gap-6 w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-2xl"
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 flex-wrap">
                      <span className="font-medium text-slate-700">
                        {entry.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.readingTime}</span>
                    </div>

                    <h2 className="mt-2.5 font-display text-xl font-semibold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors leading-snug">
                      {entry.title}
                    </h2>

                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                      {entry.summary}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
                    <span
                      className={
                        entry.availability === 'Available in Foundation'
                          ? 'font-medium text-[#047857]'
                          : 'font-medium text-slate-600'
                      }
                    >
                      {entry.availability}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0">
                      <span>Read</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
