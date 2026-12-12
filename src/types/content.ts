/**
 * UVORA Scalable Content & Ecosystem Type System
 *
 * Uses a discriminated union on `contentType` so each Space can evolve
 * domain-specific metadata and detail layouts while sharing a single
 * typed index for Universal Search, Routing, and Future Library/Sync.
 *
 * Data integrity rule: `createdAt` and `updatedAt` remain optional and
 * are never fabricated when real dates are unavailable.
 */

export type CoreSpaceId =
  | 'tools'
  | 'education'
  | 'technology'
  | 'explore'
  | 'answers'
  | 'resources';

/** Alias preserved for existing component compatibility. */
export type SectionId = CoreSpaceId;

export type ContentType =
  | 'tool'
  | 'lesson'
  | 'tech-article'
  | 'explore-track'
  | 'answer'
  | 'resource';

export type AvailabilityStatus =
  | 'available'
  | 'native-tool'
  | 'external'
  | 'planned';

/** User-facing availability label. */
export type EntryAvailability = 'Available' | 'Available in Foundation' | 'Planned Blueprint';

export type AsyncViewState = 'ready' | 'loading' | 'empty' | 'error';

export interface ContentSource {
  label: string;
  url?: string;
  authorOrOrg?: string;
}

export interface BaseContentEntry {
  /** Stable canonical identifier (preserved across migrations). */
  id: string;
  /** URL-safe slug for clean shareable routes: /spaces/:spaceId/:slug */
  slug: string;
  /** Canonical Space identifier. */
  spaceId: CoreSpaceId;
  /** Compatibility alias mirroring `spaceId`. */
  sectionId: CoreSpaceId;
  contentType: ContentType;
  title: string;
  summary: string;
  category: string;
  tags: string[];
  availability: EntryAvailability;
  availabilityStatus: AvailabilityStatus;
  readingTime: string;
  updatedLabel: string;
  /** Real ISO date (YYYY-MM-DD) only when genuinely known. Never fabricated. */
  createdAt?: string;
  /** Real ISO date (YYYY-MM-DD) only when genuinely known. Never fabricated. */
  updatedAt?: string;
  body: string[];
  keyPoints: string[];
  sources?: ContentSource[];
  relatedIds?: string[];
  copyableTemplate?: string;
}

export interface ToolEntry extends BaseContentEntry {
  contentType: 'tool';
  spaceId: 'tools';
  sectionId: 'tools';
  toolOrigin: 'native' | 'external' | 'planned';
  nativeRoute?: string;
  externalUrl?: string;
  externalDomain?: string;
}

export interface LessonEntry extends BaseContentEntry {
  contentType: 'lesson';
  spaceId: 'education';
  sectionId: 'education';
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  pathId?: string;
  orderInPath?: number;
}

export interface TechArticleEntry extends BaseContentEntry {
  contentType: 'tech-article';
  spaceId: 'technology';
  sectionId: 'technology';
  difficulty?: 'beginner' | 'intermediate' | 'deep-dive';
}

export interface ExploreTrackEntry extends BaseContentEntry {
  contentType: 'explore-track';
  spaceId: 'explore';
  sectionId: 'explore';
  linkedSpaces: CoreSpaceId[];
}

export interface AnswerEntry extends BaseContentEntry {
  contentType: 'answer';
  spaceId: 'answers';
  sectionId: 'answers';
  directAnswer: string;
}

export interface ResourceEntry extends BaseContentEntry {
  contentType: 'resource';
  spaceId: 'resources';
  sectionId: 'resources';
  format: 'Checklist' | 'Specification' | 'Template' | 'Guide' | 'Reference';
  usageInstructions?: string;
}

export type ContentEntry =
  | ToolEntry
  | LessonEntry
  | TechArticleEntry
  | ExploreTrackEntry
  | AnswerEntry
  | ResourceEntry;

export interface SpaceConfig {
  id: CoreSpaceId;
  index: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  purposeNote: string;
  categories: string[];
  featuredImage?: string;
  featuredImageAlt?: string;
}

export interface SearchFilterScope {
  id: 'all' | CoreSpaceId;
  label: string;
}

export interface EditorialHighlight {
  id: string;
  slug: string;
  eyebrow: string;
  title: string;
  description: string;
  primarySection: CoreSpaceId;
  secondarySection: CoreSpaceId;
  image: string;
  imageAlt: string;
}
