import type { ContentEntry, CoreSpaceId } from '../../types/content';
import { ANSWERS_ENTRIES } from './answersEntries';
import { EDUCATION_ENTRIES } from './educationEntries';
import { EXPLORE_ENTRIES } from './exploreEntries';
import { RESOURCES_ENTRIES } from './resourcesEntries';
import { TECHNOLOGY_ENTRIES } from './technologyEntries';
import { TOOLS_ENTRIES } from './toolsEntries';

/**
 * Combined canonical catalog of all UVORA entries (19 preserved foundation entries).
 * Ordered consistently with the six Spaces in `PLATFORM_SECTIONS`.
 */
export const PLATFORM_ENTRIES: ContentEntry[] = [
  ...TOOLS_ENTRIES,
  ...EDUCATION_ENTRIES,
  ...TECHNOLOGY_ENTRIES,
  ...EXPLORE_ENTRIES,
  ...ANSWERS_ENTRIES,
  ...RESOURCES_ENTRIES,
];

const ENTRY_BY_ID = new Map<string, ContentEntry>(
  PLATFORM_ENTRIES.map((entry) => [entry.id, entry])
);

const ENTRY_BY_SLUG = new Map<string, ContentEntry>(
  PLATFORM_ENTRIES.map((entry) => [entry.slug, entry])
);

const ENTRY_BY_SPACE_AND_SLUG = new Map<string, ContentEntry>(
  PLATFORM_ENTRIES.map((entry) => [`${entry.spaceId}/${entry.slug}`, entry])
);

export function getEntriesBySection(sectionId: CoreSpaceId): ContentEntry[] {
  return PLATFORM_ENTRIES.filter((entry) => entry.spaceId === sectionId);
}

export function getEntryById(entryId: string): ContentEntry | undefined {
  return ENTRY_BY_ID.get(entryId);
}

export function getEntryBySlug(slug: string): ContentEntry | undefined {
  return ENTRY_BY_SLUG.get(slug);
}

export function getEntryBySpaceAndSlug(
  spaceId: string | undefined,
  slug: string | undefined
): ContentEntry | undefined {
  if (!spaceId || !slug) return undefined;
  return (
    ENTRY_BY_SPACE_AND_SLUG.get(`${spaceId}/${slug}`) ??
    // Graceful fallback if someone visits using the stable entry ID
    ENTRY_BY_ID.get(slug)
  );
}

export function getEntryPath(entry: Pick<ContentEntry, 'spaceId' | 'slug'>): string {
  return `/spaces/${entry.spaceId}/${entry.slug}`;
}

export function getRelatedEntries(
  entry: ContentEntry,
  limit = 3
): ContentEntry[] {
  const results: ContentEntry[] = [];
  const seen = new Set<string>([entry.id]);

  if (entry.relatedIds) {
    for (const relId of entry.relatedIds) {
      const target = ENTRY_BY_ID.get(relId);
      if (target && !seen.has(target.id)) {
        results.push(target);
        seen.add(target.id);
      }
      if (results.length >= limit) return results;
    }
  }

  // Fallback to same-Space entries if explicit relatedIds do not fill `limit`
  for (const candidate of PLATFORM_ENTRIES) {
    if (!seen.has(candidate.id) && candidate.spaceId === entry.spaceId) {
      results.push(candidate);
      seen.add(candidate.id);
    }
    if (results.length >= limit) break;
  }

  return results;
}
