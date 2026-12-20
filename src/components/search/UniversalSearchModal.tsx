import { ArrowRight, Clock, ExternalLink, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { SEARCH_SCOPES, getSectionById } from '../../data/platformData';
import { useUniversalSearch } from '../../hooks/useUniversalSearch';
import type { PlatformEntry, SectionId } from '../../types/platform';
import { GlassModal } from '../ui/GlassModal';
import { EmptyState, LoadingState } from '../ui/StateDisplay';
import { SECTION_VISUALS } from '../ui/UvoraBrand';

interface UniversalSearchModalProps {
  isOpen: boolean;
  initialQuery?: string;
  initialScope?: 'all' | SectionId;
  seedVersion?: number;
  saveHistory?: boolean;
  onClose: () => void;
  onSelectSection: (sectionId: SectionId) => void;
  onSelectEntry: (entry: PlatformEntry) => void;
  onOpenFullSearch?: (query: string, scope: 'all' | SectionId) => void;
}

const SCOPE_SPRING = { type: 'spring', stiffness: 440, damping: 34 } as const;

export function UniversalSearchModal({
  isOpen,
  initialQuery,
  initialScope = 'all',
  seedVersion = 0,
  saveHistory = true,
  onClose,
  onSelectSection,
  onSelectEntry,
  onOpenFullSearch,
}: UniversalSearchModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastAppliedSeedRef = useRef(seedVersion);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const {
    query,
    setQuery,
    debouncedQuery,
    scope,
    setScope,
    results,
    suggestions,
    viewState,
    recentSearches,
    recordSearch,
    clearRecentSearches,
    refreshRecentSearches,
    resetSearch,
  } = useUniversalSearch({ initialScope, saveHistory });

  useEffect(() => {
    if (isOpen) {
      refreshRecentSearches();
      if (seedVersion !== lastAppliedSeedRef.current) {
        lastAppliedSeedRef.current = seedVersion;
        if (initialQuery !== undefined) {
          setQuery(initialQuery);
        }
        if (initialScope !== undefined) {
          setScope(initialScope);
        }
      }
      setHighlightedIndex(0);
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 45);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, initialQuery, initialScope, seedVersion, setQuery, setScope, refreshRecentSearches]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setHighlightedIndex((prev) =>
          results.entries.length > 0 ? (prev + 1) % results.entries.length : 0
        );
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setHighlightedIndex((prev) =>
          results.entries.length > 0
            ? (prev - 1 + results.entries.length) % results.entries.length
            : 0
        );
      } else if (
        event.key === 'Enter' &&
        viewState === 'ready' &&
        results.entries[highlightedIndex]
      ) {
        event.preventDefault();
        const chosen = results.entries[highlightedIndex];
        if (query.trim()) recordSearch(query.trim());
        onSelectEntry(chosen);
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isOpen,
    onClose,
    results.entries,
    highlightedIndex,
    viewState,
    query,
    recordSearch,
    onSelectEntry,
  ]);

  const handleOpenEntry = (entry: PlatformEntry) => {
    if (query.trim()) {
      recordSearch(query.trim());
    }
    onSelectEntry(entry);
    onClose();
  };

  const handleOpenSection = (sectionId: SectionId) => {
    if (query.trim()) {
      recordSearch(query.trim());
    }
    onSelectSection(sectionId);
    onClose();
  };

  const handleGoFullSearch = () => {
    if (query.trim()) {
      recordSearch(query.trim());
    }
    onOpenFullSearch?.(query, scope);
    onClose();
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Universal Search"
      placement="center"
      maxWidthClass="sm:max-w-2xl"
      initialFocusRef={inputRef}
    >
      {/* Crystal Spotlight Command Header */}
      <div className="px-4 sm:px-5 pt-3 sm:pt-4 pb-3.5 border-b border-slate-200 dark:border-white/10">
        <div className="flex items-center gap-3 rounded-[10px] px-3.5 border border-slate-300 dark:border-white/15 bg-[#F6F7F9] dark:bg-[#090B10] focus-within:ring-2 focus-within:ring-[#6D28D9]/40 dark:focus-within:ring-[#A78BFA]/45 transition-shadow">
          <Search
            className="w-4 h-4 text-[#6D28D9] dark:text-[#A78BFA] shrink-0"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setHighlightedIndex(0);
            }}
            placeholder="Search tools, guides, answers, or resources…"
            aria-label="Search UVORA platform"
            className="w-full min-h-[48px] bg-transparent text-base text-[#081022] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search text"
              className="min-h-[44px] px-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#081022] dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close universal search"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-900/6 dark:hover:bg-white/10 hover:text-[#081022] dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scope Filter Rail */}
        <div
          role="tablist"
          aria-label="Filter search by section"
          className="mt-3 flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5"
        >
          {SEARCH_SCOPES.map((item) => {
            const isSelected = scope === item.id;
            const visual = item.id !== 'all' ? SECTION_VISUALS[item.id] : null;
            const ScopeIcon = visual?.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setScope(item.id);
                  setHighlightedIndex(0);
                }}
                className={`relative min-h-[44px] sm:min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-[8px] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] ${
                  isSelected
                    ? 'text-[#0F141E] dark:text-[#F4F6F9] font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0F141E] dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/6'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="search-scope-active"
                    transition={SCOPE_SPRING}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-[8px] border border-[#6D28D9]/30 dark:border-[#A78BFA]/35 bg-[#6D28D9]/10 dark:bg-[#A78BFA]/12 -z-10"
                  />
                )}
                {ScopeIcon && (
                  <ScopeIcon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isSelected
                        ? visual?.accentText
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Body */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-5">
        {viewState === 'loading' && (
          <LoadingState count={3} compact label="Searching UVORA index…" />
        )}

        {viewState === 'empty' && (
          <EmptyState
            title={`No matches for “${debouncedQuery}”`}
            description="Try a keyword like json, units, contrast, markdown, architecture, or reset the section scope to All."
            actionLabel="Reset Search"
            onAction={resetSearch}
          />
        )}

        {viewState === 'ready' && (
          <>
            {!debouncedQuery && recentSearches.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Recent searches (local)
                  </h3>
                  <button
                    type="button"
                    onClick={clearRecentSearches}
                    className="min-h-[44px] sm:min-h-[34px] text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-[#081022] dark:hover:text-white px-2 cursor-pointer"
                  >
                    Clear history
                  </button>
                </div>
                <div className="divide-y divide-slate-900/8 dark:divide-white/8 border-t border-b border-slate-900/8 dark:border-white/8">
                  {recentSearches.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setQuery(term)}
                      className="w-full min-h-[44px] py-2 px-2.5 flex items-center justify-between text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/6 rounded-xl transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Clock
                          className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">{term}</span>
                      </span>
                      <ArrowRight
                        className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!debouncedQuery && suggestions.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                  Catalog topics
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setQuery(tag)}
                      className="min-h-[36px] px-3 rounded-xl surface-subtle surface-interactive text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.sections.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                  {debouncedQuery ? 'Matching Spaces' : 'Jump to a Space'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {results.sections.map((section) => {
                    const visual = SECTION_VISUALS[section.id];
                    const Icon = visual.icon;
                    return (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => handleOpenSection(section.id)}
                        className="min-h-[58px] p-3 rounded-[15px] glass-frosted glass-interactive text-left flex items-center justify-between gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-8 h-8 rounded-[10px] border flex items-center justify-center shrink-0 ${visual.iconBg}`}
                          >
                            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#081022] dark:text-white truncate">
                              {section.title}
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5">
                              {section.tagline}
                            </div>
                          </div>
                        </div>
                        <ArrowRight
                          className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0"
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {results.entries.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {debouncedQuery
                      ? `Ranked Entries (${results.entries.length})`
                      : 'Tools & Catalog Entries'}
                  </h3>
                </div>
                <div className="space-y-1.5">
                  {results.entries.map((entry, idx) => {
                    const section = getSectionById(entry.sectionId);
                    const visual = SECTION_VISUALS[entry.sectionId];
                    const isHighlighted =
                      idx === highlightedIndex && Boolean(debouncedQuery);
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onMouseEnter={() => setHighlightedIndex(idx)}
                        onClick={() => handleOpenEntry(entry)}
                        className={`w-full min-h-[64px] px-3.5 py-3 text-left flex items-start justify-between gap-4 transition-colors rounded-[15px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                          isHighlighted
                            ? 'glass-tinted'
                            : 'hover:bg-slate-900/5 dark:hover:bg-white/6 border border-transparent'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#081022] dark:text-white leading-snug">
                            {entry.title}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1 mt-1">
                            {entry.summary}
                          </p>
                          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                            <span className={`font-semibold ${visual.accentText}`}>
                              {section.title}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{entry.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{entry.updatedLabel}</span>
                          </div>
                        </div>
                        <ArrowRight
                          className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 mt-1"
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Spotlight Footer Hints & Open Full /search Link */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-t border-slate-900/10 dark:border-white/10 bg-slate-100/60 dark:bg-slate-950/60 text-xs text-slate-600 dark:text-slate-400 pb-safe">
        <div className="hidden sm:flex items-center gap-4">
          <span>
            <kbd className="font-mono text-[11px] text-slate-800 dark:text-slate-200">↑↓</kbd>{' '}
            Navigate
          </span>
          <span>
            <kbd className="font-mono text-[11px] text-slate-800 dark:text-slate-200">Enter</kbd>{' '}
            Open
          </span>
          <span>
            <kbd className="font-mono text-[11px] text-slate-800 dark:text-slate-200">Esc</kbd>{' '}
            Close
          </span>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
          {onOpenFullSearch && (
            <button
              type="button"
              onClick={handleGoFullSearch}
              className="min-h-[40px] sm:min-h-[34px] px-2.5 rounded-[8px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9] dark:text-[#A78BFA] hover:bg-[#6D28D9]/10 dark:hover:bg-[#A78BFA]/12 transition-colors cursor-pointer"
            >
              <span>Open Full Search</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          <span className="tabular-nums shrink-0">
            {results.entries.length}{' '}
            {results.entries.length === 1 ? 'result' : 'results'}
          </span>
        </div>
      </div>
    </GlassModal>
  );
}
