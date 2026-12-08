import { useCallback, useEffect, useMemo, useState } from 'react';
import { PLATFORM_ENTRIES, PLATFORM_SECTIONS } from '../data/platformData';
import type { AsyncViewState, PlatformEntry, SectionConfig, SectionId } from '../types/platform';

const RECENT_SEARCHES_KEY = 'uvora_recent_searches_v1';
const MAX_RECENT_SEARCHES = 5;

export interface UniversalSearchResults {
  sections: SectionConfig[];
  entries: PlatformEntry[];
  totalCount: number;
}

function loadRecentSearches(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === 'string').slice(0, MAX_RECENT_SEARCHES);
    }
    return [];
  } catch {
    return [];
  }
}

export function useUniversalSearch(initialScope: 'all' | SectionId = 'all') {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [scope, setScope] = useState<'all' | SectionId>(initialScope);
  const [isSearching, setIsSearching] = useState(false);
  const [simulatedError, setSimulatedError] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setDebouncedQuery('');
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = window.setTimeout(() => {
      setDebouncedQuery(trimmed);
      setIsSearching(false);
    }, 180);

    return () => window.clearTimeout(timer);
  }, [query]);

  const recordSearch = useCallback((term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(
        0,
        MAX_RECENT_SEARCHES
      );
      try {
        window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors in restricted browsing contexts.
      }
      return next;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    try {
      window.localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const resetSearch = useCallback(() => {
    setQuery('');
    setDebouncedQuery('');
    setScope('all');
    setSimulatedError(false);
    setIsSearching(false);
  }, []);

  const triggerErrorTest = useCallback(() => {
    setSimulatedError(true);
  }, []);

  const retrySearch = useCallback(() => {
    setSimulatedError(false);
    setIsSearching(true);
    window.setTimeout(() => {
      setIsSearching(false);
    }, 220);
  }, []);

  const results = useMemo<UniversalSearchResults>(() => {
    const normalized = debouncedQuery.toLowerCase();

    const scopedSections =
      scope === 'all'
        ? PLATFORM_SECTIONS
        : PLATFORM_SECTIONS.filter((section) => section.id === scope);

    const scopedEntries =
      scope === 'all'
        ? PLATFORM_ENTRIES
        : PLATFORM_ENTRIES.filter((entry) => entry.sectionId === scope);

    if (!normalized) {
      return {
        sections: scopedSections,
        entries: scopedEntries.slice(0, 6),
        totalCount: scopedSections.length + scopedEntries.length,
      };
    }

    const matchedSections = scopedSections.filter((section) => {
      const haystack = `${section.title} ${section.tagline} ${section.description}`.toLowerCase();
      return haystack.includes(normalized);
    });

    const matchedEntries = scopedEntries.filter((entry) => {
      const haystack = [
        entry.title,
        entry.summary,
        entry.category,
        entry.availability,
        ...entry.body,
        ...entry.keyPoints,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalized);
    });

    return {
      sections: matchedSections,
      entries: matchedEntries,
      totalCount: matchedSections.length + matchedEntries.length,
    };
  }, [debouncedQuery, scope]);

  const viewState: AsyncViewState = useMemo(() => {
    if (simulatedError) return 'error';
    if (isSearching) return 'loading';
    if (debouncedQuery && results.totalCount === 0) return 'empty';
    return 'ready';
  }, [simulatedError, isSearching, debouncedQuery, results.totalCount]);

  return {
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
  };
}
