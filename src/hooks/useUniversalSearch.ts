import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getContentDerivedSuggestions,
  runUnifiedSearch,
} from '../lib/search/searchEngine';
import {
  RECENT_SEARCHES_KEY,
  notifyRecentSearchesCleared,
  subscribeRecentSearches,
} from '../lib/storage/settingsStorage';
import type {
  AsyncViewState,
  AvailabilityStatus,
  ContentType,
  PlatformEntry,
  SectionConfig,
  SectionId,
} from '../types/platform';

const MAX_RECENT_SEARCHES = 6;

export interface UniversalSearchResults {
  sections: SectionConfig[];
  entries: PlatformEntry[];
  availableCategories: string[];
  totalCount: number;
}

export function loadRecentSearches(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .slice(0, MAX_RECENT_SEARCHES);
    }
    return [];
  } catch {
    return [];
  }
}

export function clearStoredRecentSearches(): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
  notifyRecentSearchesCleared();
}

export interface UseUniversalSearchOptions {
  initialScope?: 'all' | SectionId;
  initialQuery?: string;
  initialContentType?: 'all' | ContentType;
  initialCategory?: 'all' | string;
  initialAvailability?: 'all' | AvailabilityStatus;
  saveHistory?: boolean;
  debounceMs?: number;
}

export function useUniversalSearch(
  initialScopeOrOptions: 'all' | SectionId | UseUniversalSearchOptions = 'all'
) {
  const opts: UseUniversalSearchOptions =
    typeof initialScopeOrOptions === 'string'
      ? { initialScope: initialScopeOrOptions }
      : initialScopeOrOptions;

  const saveHistory = opts.saveHistory ?? true;
  const debounceMs = opts.debounceMs ?? 120;

  const [query, setQuery] = useState(opts.initialQuery ?? '');
  const [debouncedQuery, setDebouncedQuery] = useState(opts.initialQuery?.trim() ?? '');
  const [scope, setScope] = useState<'all' | SectionId>(opts.initialScope ?? 'all');
  const [contentType, setContentType] = useState<'all' | ContentType>(
    opts.initialContentType ?? 'all'
  );
  const [category, setCategory] = useState<'all' | string>(opts.initialCategory ?? 'all');
  const [availability, setAvailability] = useState<'all' | AvailabilityStatus>(
    opts.initialAvailability ?? 'all'
  );
  const [isSearching, setIsSearching] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());

  useEffect(() => {
    return subscribeRecentSearches((next) => {
      setRecentSearches(next);
    });
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setDebouncedQuery('');
      setIsSearching(false);
      return;
    }

    if (debounceMs <= 0) {
      setDebouncedQuery(trimmed);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = window.setTimeout(() => {
      setDebouncedQuery(trimmed);
      setIsSearching(false);
    }, debounceMs);

    return () => window.clearTimeout(timer);
  }, [query, debounceMs]);

  const recordSearch = useCallback(
    (term: string) => {
      if (!saveHistory) return;
      const clean = term.trim();
      if (clean.length < 2) return;
      setRecentSearches((prev) => {
        const next = [
          clean,
          ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
        ].slice(0, MAX_RECENT_SEARCHES);
        try {
          window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors in restricted browsing contexts.
        }
        return next;
      });
    },
    [saveHistory]
  );

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    clearStoredRecentSearches();
  }, []);

  const refreshRecentSearches = useCallback(() => {
    setRecentSearches(loadRecentSearches());
  }, []);

  const resetSearch = useCallback(() => {
    setQuery('');
    setDebouncedQuery('');
    setScope('all');
    setContentType('all');
    setCategory('all');
    setAvailability('all');
    setIsSearching(false);
  }, []);

  const searchOutput = useMemo(
    () =>
      runUnifiedSearch({
        query: debouncedQuery,
        space: scope,
        contentType,
        category,
        availability,
      }),
    [debouncedQuery, scope, contentType, category, availability]
  );

  const results = useMemo<UniversalSearchResults>(
    () => ({
      sections: searchOutput.sections,
      entries: debouncedQuery ? searchOutput.entries : searchOutput.entries.slice(0, 8),
      availableCategories: searchOutput.availableCategories,
      totalCount: searchOutput.totalCount,
    }),
    [searchOutput, debouncedQuery]
  );

  const allEntries = searchOutput.entries;
  const suggestions = useMemo(() => getContentDerivedSuggestions(6), []);

  const viewState: AsyncViewState = useMemo(() => {
    if (isSearching) return 'loading';
    if (
      (debouncedQuery || contentType !== 'all' || category !== 'all' || availability !== 'all') &&
      searchOutput.entries.length === 0 &&
      searchOutput.sections.length === 0
    ) {
      return 'empty';
    }
    return 'ready';
  }, [
    isSearching,
    debouncedQuery,
    contentType,
    category,
    availability,
    searchOutput.entries.length,
    searchOutput.sections.length,
  ]);

  return {
    query,
    setQuery,
    debouncedQuery,
    scope,
    setScope,
    contentType,
    setContentType,
    category,
    setCategory,
    availability,
    setAvailability,
    results,
    allEntries,
    rankedEntries: searchOutput.rankedEntries,
    suggestions,
    viewState,
    recentSearches,
    recordSearch,
    clearRecentSearches,
    refreshRecentSearches,
    resetSearch,
  };
}
