import type { EditorialHighlight } from '../types/content';

export interface CuratedCollection {
  id: string;
  title: string;
  eyebrow: string;
  description: string;
  entryIds: string[];
}

export const EDITORIAL_HIGHLIGHTS: EditorialHighlight[] = [
  {
    id: 'highlight-tools-tech',
    slug: 'tools-and-technology',
    eyebrow: 'Tools & Technology',
    title: 'Engineered for clarity and fast daily execution',
    description:
      'Shared design tokens, strict TypeScript interfaces, and zero-bloat layouts prepare UVORA for practical utilities and technical guides.',
    primarySection: 'tools',
    secondarySection: 'technology',
    image: '/src/assets/images/pillar_tools_craft_1796749408771.jpg',
    imageAlt: 'Precision drafting instruments and brushed metal dial on pale limestone',
  },
  {
    id: 'highlight-edu-resources',
    slug: 'education-and-resources',
    eyebrow: 'Education & Resources',
    title: 'Readable study structures paired with reusable kits',
    description:
      'Calm typography, balanced line lengths, and copyable reference checklists make long-form learning comfortable on mobile screens.',
    primarySection: 'education',
    secondarySection: 'resources',
    image: '/src/assets/images/pillar_education_knowledge_1796749409207.jpg',
    imageAlt: 'Stacked linen books and an open notebook in soft morning window light',
  },
  {
    id: 'highlight-explore-answers',
    slug: 'explore-and-answers',
    eyebrow: 'Explore & Answers',
    title: 'One search bar connecting every corner of the platform',
    description:
      'Jump straight to a direct explanation, browse curated cross-section tracks, or filter the entire index from anywhere in UVORA.',
    primarySection: 'explore',
    secondarySection: 'answers',
    image: '/src/assets/images/pillar_explore_discovery_1796749409771.jpg',
    imageAlt: 'Bright modern limestone gallery atrium illuminated by skylights',
  },
];

/**
 * Editorially curated collections built strictly from verified existing catalog IDs.
 */
export const CURATED_COLLECTIONS: CuratedCollection[] = [
  {
    id: 'collection-everyday-tools',
    eyebrow: 'Editorial Collection',
    title: 'Useful Everyday Browser Tools',
    description:
      'Clean drafts, convert measurements, check WCAG contrast, or run quick percentage and date math without leaving UVORA.',
    entryIds: [
      'tool-text-formatter-spec',
      'tool-unit-converter-spec',
      'tool-math-date-calc',
      'tool-color-contrast',
    ],
  },
  {
    id: 'collection-developer-workbench',
    eyebrow: 'Editorial Collection',
    title: 'Developer & Formatting Essentials',
    description:
      'Validate JSON, encode UTF-8 Base64 or URLs, generate Web Crypto UUIDs, and preview safe Markdown locally.',
    entryIds: [
      'tool-json-inspector-spec',
      'tool-encoding-uuid',
      'tool-markdown-preview',
      'tech-uvora-architecture',
    ],
  },
  {
    id: 'collection-study-workflow',
    eyebrow: 'Editorial Collection',
    title: 'Study Systems & Reusable Checklists',
    description:
      'Structured self-study guides paired with practical templates you can copy straight into your notes.',
    entryIds: [
      'edu-structured-learning',
      'edu-reading-technical-docs',
      'edu-digital-note-hygiene',
      'resource-foundation-checklist',
    ],
  },
  {
    id: 'collection-design-foundation',
    eyebrow: 'Editorial Collection',
    title: 'Design Tokens & Mobile Ergonomics',
    description:
      'Understand UVORA’s Aurora Liquid Glass tokens, touch target rules, and verified WCAG color contrast pairings.',
    entryIds: [
      'explore-design-tokens-tour',
      'resource-token-reference',
      'tech-mobile-first-ergonomics',
      'answer-why-modular-tokens',
    ],
  },
];
