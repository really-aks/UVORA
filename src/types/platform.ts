export type SectionId =
  | 'tools'
  | 'education'
  | 'technology'
  | 'explore'
  | 'answers'
  | 'resources';

export type RouteView = 'home' | SectionId;

export type AsyncViewState = 'ready' | 'loading' | 'empty' | 'error';

export type EntryAvailability = 'Available in Foundation' | 'Planned Blueprint';

export interface PlatformEntry {
  id: string;
  sectionId: SectionId;
  title: string;
  summary: string;
  category: string;
  availability: EntryAvailability;
  readingTime: string;
  updatedLabel: string;
  body: string[];
  keyPoints: string[];
  copyableTemplate?: string;
}

export interface SectionConfig {
  id: SectionId;
  index: string;
  title: string;
  tagline: string;
  description: string;
  purposeNote: string;
  categories: string[];
  featuredImage?: string;
  featuredImageAlt?: string;
}

export interface SearchFilterScope {
  id: 'all' | SectionId;
  label: string;
}

export interface EditorialHighlight {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  primarySection: SectionId;
  secondarySection: SectionId;
  image: string;
  imageAlt: string;
}
