import { PLATFORM_ENTRIES } from '../../data/entries';
import { PLATFORM_SECTIONS } from '../../data/spaces';
import type {
  AvailabilityStatus,
  ContentEntry,
  ContentType,
  CoreSpaceId,
  SpaceConfig,
} from '../../types/content';

export interface SearchFilters {
  query: string;
  space: 'all' | CoreSpaceId;
  contentType: 'all' | ContentType;
  category: 'all' | string;
  availability: 'all' | AvailabilityStatus;
}

export interface RankedEntryResult {
  entry: ContentEntry;
  score: number;
  matchReasons: string[];
}

export interface UnifiedSearchOutput {
  normalizedQuery: string;
  sections: SpaceConfig[];
  entries: ContentEntry[];
  rankedEntries: RankedEntryResult[];
  availableCategories: string[];
  totalCount: number;
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreEntryAgainstQuery(
  entry: ContentEntry,
  normalizedQuery: string,
  tokens: string[]
): RankedEntryResult | null {
  const titleNorm = normalizeSearchText(entry.title);
  const categoryNorm = normalizeSearchText(entry.category);
  const tagsNorm = entry.tags.map(normalizeSearchText);
  const summaryNorm = normalizeSearchText(entry.summary);
  const bodyNorm = normalizeSearchText(
    [
      ...entry.body,
      ...entry.keyPoints,
      entry.contentType === 'answer' ? entry.directAnswer : '',
    ].join(' ')
  );

  let score = 0;
  const reasons = new Set<string>();

  // Phrase-level scoring (exact title > title prefix > title contains > tag/category > summary > body)
  if (titleNorm === normalizedQuery) {
    score += 1000;
    reasons.add('Exact title');
  } else if (titleNorm.startsWith(normalizedQuery)) {
    score += 700;
    reasons.add('Title match');
  } else if (titleNorm.includes(normalizedQuery)) {
    score += 450;
    reasons.add('Title match');
  }

  if (tagsNorm.some((tag) => tag === normalizedQuery)) {
    score += 360;
    reasons.add('Tag match');
  } else if (tagsNorm.some((tag) => tag.includes(normalizedQuery))) {
    score += 220;
    reasons.add('Tag match');
  }

  if (categoryNorm === normalizedQuery) {
    score += 300;
    reasons.add('Category');
  } else if (categoryNorm.includes(normalizedQuery)) {
    score += 180;
    reasons.add('Category');
  }

  if (summaryNorm.includes(normalizedQuery)) {
    score += 140;
    reasons.add('Summary');
  }

  if (bodyNorm.includes(normalizedQuery)) {
    score += 70;
    reasons.add('Content');
  }

  // Multi-token AND coverage when query has multiple words
  if (tokens.length > 1) {
    const combined = `${titleNorm} ${categoryNorm} ${tagsNorm.join(' ')} ${summaryNorm} ${bodyNorm}`;
    const allTokensMatch = tokens.every((tok) => combined.includes(tok));
    if (allTokensMatch) {
      let tokenBonus = 0;
      for (const tok of tokens) {
        if (titleNorm.includes(tok)) {
          tokenBonus += 90;
          reasons.add('Title match');
        } else if (tagsNorm.some((t) => t.includes(tok)) || categoryNorm.includes(tok)) {
          tokenBonus += 55;
          reasons.add('Tag match');
        } else if (summaryNorm.includes(tok)) {
          tokenBonus += 35;
          reasons.add('Summary');
        } else {
          tokenBonus += 15;
          reasons.add('Content');
        }
      }
      score += tokenBonus;
    }
  }

  if (score <= 0) return null;

  // Small tie-breaker favoring working native tools/available entries over planned ones
  if (entry.availabilityStatus === 'native-tool') score += 12;
  else if (entry.availabilityStatus === 'available') score += 6;

  return {
    entry,
    score,
    matchReasons: Array.from(reasons),
  };
}

/**
 * Single authoritative search & ranking engine powering BOTH
 * `UniversalSearchModal` and `/search`.
 */
export function runUnifiedSearch(
  filters: Partial<SearchFilters>,
  catalogEntries: ContentEntry[] = PLATFORM_ENTRIES,
  catalogSections: SpaceConfig[] = PLATFORM_SECTIONS
): UnifiedSearchOutput {
  const space = filters.space ?? 'all';
  const contentType = filters.contentType ?? 'all';
  const category = filters.category ?? 'all';
  const availability = filters.availability ?? 'all';
  const normalizedQuery = normalizeSearchText(filters.query ?? '');
  const tokens = normalizedQuery ? normalizedQuery.split(' ').filter(Boolean) : [];

  const scopedSections =
    space === 'all'
      ? catalogSections
      : catalogSections.filter((section) => section.id === space);

  const spaceAndTypeEntries = catalogEntries.filter((entry) => {
    if (space !== 'all' && entry.spaceId !== space) return false;
    if (contentType !== 'all' && entry.contentType !== contentType) return false;
    if (availability !== 'all' && entry.availabilityStatus !== availability) return false;
    return true;
  });

  const availableCategories = Array.from(
    new Set(spaceAndTypeEntries.map((entry) => entry.category))
  ).sort((a, b) => a.localeCompare(b));

  const filteredEntries =
    category === 'all'
      ? spaceAndTypeEntries
      : spaceAndTypeEntries.filter((entry) => entry.category === category);

  if (!normalizedQuery) {
    const rankedEntries: RankedEntryResult[] = filteredEntries.map((entry) => ({
      entry,
      score: entry.availabilityStatus === 'native-tool' ? 2 : 1,
      matchReasons: [],
    }));
    return {
      normalizedQuery: '',
      sections: scopedSections,
      entries: filteredEntries,
      rankedEntries,
      availableCategories,
      totalCount: scopedSections.length + filteredEntries.length,
    };
  }

  const matchedSections = scopedSections.filter((section) => {
    const haystack = normalizeSearchText(
      `${section.title} ${section.tagline} ${section.description} ${section.categories.join(' ')}`
    );
    return (
      haystack.includes(normalizedQuery) ||
      (tokens.length > 1 && tokens.every((tok) => haystack.includes(tok)))
    );
  });

  const seenIds = new Set<string>();
  const ranked: RankedEntryResult[] = [];

  for (const entry of filteredEntries) {
    if (seenIds.has(entry.id)) continue;
    const scored = scoreEntryAgainstQuery(entry, normalizedQuery, tokens);
    if (scored) {
      seenIds.add(entry.id);
      ranked.push(scored);
    }
  }

  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.entry.title.localeCompare(b.entry.title);
  });

  const entries = ranked.map((item) => item.entry);

  return {
    normalizedQuery,
    sections: matchedSections,
    entries,
    rankedEntries: ranked,
    availableCategories,
    totalCount: matchedSections.length + entries.length,
  };
}

/**
 * Derives honest search suggestions purely from real catalog tags & titles
 * (never fabricated popularity or trending lists).
 */
export function getContentDerivedSuggestions(
  limit = 6,
  catalogEntries: ContentEntry[] = PLATFORM_ENTRIES
): string[] {
  const counts = new Map<string, number>();
  for (const entry of catalogEntries) {
    for (const tag of entry.tags) {
      const clean = tag.trim().toLowerCase();
      if (clean.length >= 3) {
        counts.set(clean, (counts.get(clean) ?? 0) + 1);
      }
    }
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([tag]) => tag);
}
