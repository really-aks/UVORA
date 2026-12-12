/**
 * Compatibility barrel for UVORA platform data.
 * Re-exports the modular Spaces, Collections, and Entries registries so
 * existing imports continue working seamlessly.
 */

export { CURATED_COLLECTIONS, EDITORIAL_HIGHLIGHTS } from './collections';
export {
  PLATFORM_ENTRIES,
  getEntriesBySection,
  getEntryById,
  getEntryBySlug,
  getEntryBySpaceAndSlug,
  getEntryPath,
  getRelatedEntries,
} from './entries';
export {
  HERO_MEDIA,
  PLATFORM_SECTIONS,
  SEARCH_SCOPES,
  STUDIO_MEDIA,
  VALID_SPACE_IDS,
  getSectionById,
  getSpacePath,
  isValidSpaceId,
} from './spaces';
