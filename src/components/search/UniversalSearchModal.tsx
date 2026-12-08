import { ArrowRight, Clock, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SEARCH_SCOPES, getSectionById } from '../../data/platformData';
import { useUniversalSearch } from '../../hooks/useUniversalSearch';
import type { PlatformEntry, SectionId } from '../../types/platform';
import { EmptyState, ErrorState, LoadingState } from '../ui/StateDisplay';

interface UniversalSearchModalProps {
  isOpen: boolean;
  initialQuery?: string;
  onClose: () => void;
  onSelectSection: (sectionId: SectionId) => void;
  onSelectEntry: (entry: PlatformEntry) => void;
}

export function UniversalSearchModal({
  isOpen,
  initialQuery = '',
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
    retrySearch,
  } = useUniversalSearch('all');

  useEffect(() => {
    if (isOpen) {
      if (initialQuery) {
        setQuery(initialQuery);
      }
      setHighlightedIndex(0);
      const frame = window.requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [isOpen, initialQuery, setQuery]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowDown') {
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
      } else if (event.key === 'Enter' && viewState === 'ready' && results.entries[highlightedIndex]) {
        event.preventDefault();
        const chosen = results.entries[highlightedIndex];
        if (query.trim()) recordSearch(query.trim());
        onSelectEntry(chosen);
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, results.entries, highlightedIndex, viewState, query, recordSearch, onSelectEntry]);

  if (!isOpen) return null;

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
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-start sm:justify-center sm:pt-16 sm:px-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Universal Search"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 max-h-[88vh] sm:max-h-[80vh] flex flex-col overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" aria-hidden="true" />
        </div>

        {/* Search Input Row */}
        <div className="px-4 sm:px-5 pt-3 sm:pt-4 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <Search className="w-5 h-5 text-slate-400 shrink-0" aria-hidden="true" />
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
              className="w-full min-h-[44px] bg-transparent text-base text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="Clear search text"
                className="min-h-[44px] px-2.5 text-xs font-medium text-slate-500 hover:text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close universal search"
              className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Interactive Scope Filter Controls */}
          <div
            role="tablist"
            aria-label="Filter search by section"
            className="mt-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
          >
            {SEARCH_SCOPES.map((item) => {
              const isSelected = scope === item.id;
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
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    isSelected
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-[#0F172A]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Results Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-6">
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
              {/* Recent Searches (only when query is empty and history exists) */}
              {!debouncedQuery && recentSearches.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-semibold text-slate-500">
                      Recent searches
                    </h3>
                    <button
                      type="button"
                      onClick={clearRecentSearches}
                      className="text-xs font-medium text-slate-500 hover:text-[#0F172A] py-1 px-2 cursor-pointer"
                    >
                      Clear history
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 border-t border-b border-slate-100">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="w-full min-h-[44px] py-2 px-2 flex items-center justify-between text-left text-sm text-slate-700 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <Clock className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                          <span className="truncate">{term}</span>
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Matching Sections */}
              {results.sections.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 mb-2">
                    {debouncedQuery ? 'Matching Sections' : 'Jump to a Section'}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {results.sections.map((section) => (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => handleOpenSection(section.id)}
                        className="min-h-[56px] p-3 rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#0F172A] truncate">
                            <span className="font-mono text-xs text-slate-400 mr-1.5 tabular-nums">
                              {section.index}
                            </span>
                            {section.title}
                          </div>
                          <div className="text-xs text-slate-500 truncate mt-0.5">
                            {section.tagline}
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Matching Entries */}
              {results.entries.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-semibold text-slate-500">
                      {debouncedQuery
                        ? `Entries (${results.entries.length})`
                        : 'Featured Foundation Entries'}
                    </h3>
                  </div>
                  <div className="divide-y divide-slate-100 border-t border-slate-100">
                    {results.entries.map((entry, idx) => {
                      const section = getSectionById(entry.sectionId);
                      const isHighlighted = idx === highlightedIndex && Boolean(debouncedQuery);
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onMouseEnter={() => setHighlightedIndex(idx)}
                          onClick={() => handleOpenEntry(entry)}
                          className={`w-full min-h-[64px] px-3 py-3.5 text-left flex items-start justify-between gap-4 transition-colors rounded-xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                            isHighlighted ? 'bg-[#EFF6FF]' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#0F172A] leading-snug">
                              {entry.title}
                            </div>
                            <p className="text-xs text-slate-600 line-clamp-1 mt-1">
                              {entry.summary}
                            </p>
                            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500 flex-wrap">
                              <span className="font-medium text-slate-700">
                                {section.title}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{entry.category}</span>
                              <span aria-hidden="true">·</span>
                              <span>{entry.availability}</span>
                            </div>
                          </div>
                          <ArrowRight
                            className="w-4 h-4 text-slate-400 shrink-0 mt-1"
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

        {/* Clean Keyboard Footer */}
        <div className="hidden sm:flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-slate-50 text-xs text-slate-500">
          <div className="flex items-center gap-4">
            <span>
              <kbd className="font-mono text-[11px] text-slate-700">↑↓</kbd> Navigate
            </span>
            <span>
              <kbd className="font-mono text-[11px] text-slate-700">Enter</kbd> Open
            </span>
            <span>
              <kbd className="font-mono text-[11px] text-slate-700">Esc</kbd> Close
            </span>
          </div>
          <span className="tabular-nums">
            {results.entries.length} indexed {results.entries.length === 1 ? 'item' : 'items'}
          </span>
        </div>
      </div>
    </div>
  );
}
