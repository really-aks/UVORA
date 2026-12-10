import { AlertTriangle, ArrowRight, Clock, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { SEARCH_SCOPES, getSectionById } from '../../data/platformData';
import { useUniversalSearch } from '../../hooks/useUniversalSearch';
import type { PlatformEntry, SectionId } from '../../types/platform';
import { GlassModal } from '../ui/GlassModal';
import { EmptyState, ErrorState, LoadingState } from '../ui/StateDisplay';
import { SECTION_VISUALS } from '../ui/UvoraBrand';

interface UniversalSearchModalProps {
  isOpen: boolean;
  initialQuery?: string;
  initialScope?: 'all' | SectionId;
  onClose: () => void;
  onSelectSection: (sectionId: SectionId) => void;
  onSelectEntry: (entry: PlatformEntry) => void;
}

const SCOPE_SPRING = { type: 'spring', stiffness: 440, damping: 34 } as const;

export function UniversalSearchModal({
  isOpen,
  initialQuery = '',
  initialScope = 'all',
  onClose,
  onSelectSection,
  onSelectEntry,
}: UniversalSearchModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const {
    query,
    setQuery,
    debouncedQuery,
    scope,
    setScope,
    results,
    viewState,
    recentSearches,
    recordSearch,
    clearRecentSearches,
    resetSearch,
    triggerErrorTest,
    retrySearch,
  } = useUniversalSearch('all');

  useEffect(() => {
    if (isOpen) {
      if (initialQuery) {
        setQuery(initialQuery);
      }
      setScope(initialScope);
      setHighlightedIndex(0);
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 45);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, initialQuery, initialScope, setQuery, setScope]);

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
      <div className="px-4 sm:px-5 pt-3 sm:pt-4 pb-3.5 border-b border-slate-900/10 dark:border-white/10">
        <div className="flex items-center gap-3 rounded-[16px] px-3.5 glass-crystal focus-within:ring-2 focus-within:ring-blue-500/35 transition-shadow">
          <Search
            className="w-4 h-4 text-blue-600 dark:text-cyan-300 shrink-0"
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
                className={`relative min-h-[44px] sm:min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-[11px] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                  isSelected
                    ? 'text-[#081022] dark:text-white font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#081022] dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/6'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="search-scope-active"
                    transition={SCOPE_SPRING}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-[11px] glass-tinted -z-10"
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

        {viewState === 'error' && (
          <ErrorState
            title="Search temporarily unavailable"
            description="The local index could not complete your search request. Try again to restore results."
            onRetry={retrySearch}
          />
        )}

        {viewState === 'empty' && (
          <EmptyState
            title={`No matches for “${debouncedQuery}”`}
            description="Try a broader keyword such as architecture, checklists, study, tokens, or switch the section filter back to All."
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
                    Recent searches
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

            {results.sections.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                  {debouncedQuery ? 'Matching Pillars' : 'Jump to a Pillar'}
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
                      ? `Entries (${results.entries.length})`
                      : 'Featured Foundation Entries'}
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
                            <span>{entry.availability}</span>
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

      {/* Spotlight Footer Hints & Error-State Verification Trigger */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-t border-slate-900/10 dark:border-white/10 bg-slate-100/60 dark:bg-slate-950/60 text-xs text-slate-600 dark:text-slate-400 pb-safe">
        <div className="hidden sm:flex items-center gap-4">
          <span>
            <kbd className="font-mono text-[11px] text-slate-800 dark:text-slate-200">
              ↑↓
            </kbd>{' '}
            Navigate
          </span>
          <span>
            <kbd className="font-mono text-[11px] text-slate-800 dark:text-slate-200">
              Enter
            </kbd>{' '}
            Open
          </span>
          <span>
            <kbd className="font-mono text-[11px] text-slate-800 dark:text-slate-200">
              Esc
            </kbd>{' '}
            Close
          </span>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={viewState === 'error' ? retrySearch : triggerErrorTest}
            className="min-h-[44px] sm:min-h-[36px] px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/8 transition-colors cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{viewState === 'error' ? 'Restore Search' : 'Test Error State'}</span>
          </button>

          <span className="tabular-nums shrink-0">
            {results.entries.length}{' '}
            {results.entries.length === 1 ? 'item' : 'items'}
          </span>
        </div>
      </div>
    </GlassModal>
  );
}
