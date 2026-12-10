export type {
  AnswerEntry,
  AsyncViewState,
  AvailabilityStatus,
  BaseContentEntry,
  ContentEntry,
  ContentEntry as PlatformEntry,
  ContentSource,
  ContentType,
  CoreSpaceId,
  EditorialHighlight,
  EntryAvailability,
  ExploreTrackEntry,
  LessonEntry,
  ResourceEntry,
  SearchFilterScope,
  SectionId,
  SpaceConfig,
  SpaceConfig as SectionConfig,
  TechArticleEntry,
  ToolEntry,
} from './content';

import type { CoreSpaceId } from './content';

/** Primary navigation destination IDs in the Phase 2 AppShell. */
export type PrimaryNavId = 'home' | 'discover' | 'spaces' | 'library' | 'more';

/** Legacy route union preserved for backward compatibility with existing views. */
export type RouteView = 'home' | CoreSpaceId;
