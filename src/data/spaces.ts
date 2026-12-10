import type { CoreSpaceId, SearchFilterScope, SpaceConfig } from '../types/content';

export const HERO_MEDIA = {
  src: '/src/assets/images/hero_uvora_workspace_1796749407497.jpg',
  alt: 'Sunlit oak desk with a minimalist aluminum tablet, open linen notebook, and ceramic mug representing UVORA',
} as const;

export const PLATFORM_SECTIONS: SpaceConfig[] = [
  {
    id: 'tools',
    index: '01.',
    slug: 'tools',
    title: 'Tools',
    tagline: 'Focused utilities built for daily work without clutter.',
    description:
      'Everyday browser utilities, calculators, formatters, and productivity helpers designed to open quickly on both phones and desktops.',
    purposeNote:
      'Interactive utilities will be rolled out incrementally in upcoming milestones. Below are the planned module specifications prepared in this foundation.',
    categories: ['All', 'Text & Writing', 'Calculation', 'Formatting'],
    featuredImage: '/src/assets/images/pillar_tools_craft_1796749408771.jpg',
    featuredImageAlt: 'Precision silver drafting instruments and slate ruler on pale stone',
  },
  {
    id: 'education',
    index: '02.',
    slug: 'education',
    title: 'Education',
    tagline: 'Structured learning paths written in clear language.',
    description:
      'Step-by-step study guides, foundational primers, and practical frameworks structured for steady reading on smaller screens.',
    purposeNote:
      'This foundation includes core introductory primers demonstrating how UVORA organizes lessons, summaries, and key takeaways.',
    categories: ['All', 'Foundations', 'Study Methods', 'Digital Literacy'],
    featuredImage: '/src/assets/images/pillar_education_knowledge_1796749409207.jpg',
    featuredImageAlt:
      'Cloth-bound reference books and an open notebook beside a glass carafe on a sunlit birch table',
  },
  {
    id: 'technology',
    index: '03.',
    slug: 'technology',
    title: 'Technology',
    tagline: 'Plain-language breakdowns of how modern software works.',
    description:
      'Architecture notes, web standards, mobile-first engineering patterns, and honest explanations of tools shaping modern computing.',
    purposeNote:
      'Contains readable architecture notes detailing how UVORA itself is structured for maintainability and mobile accessibility.',
    categories: ['All', 'Architecture', 'Web Standards', 'Mobile Craft'],
    featuredImage: '/src/assets/images/pillar_tools_craft_1796749408771.jpg',
    featuredImageAlt: 'Precision architectural tools representing structured software engineering',
  },
  {
    id: 'explore',
    index: '04.',
    slug: 'explore',
    title: 'Explore',
    tagline: 'Curated collections linking ideas across every section.',
    description:
      'Cross-topic pathways that connect related tools, reading guides, technology briefs, and reference sheets in one place.',
    purposeNote:
      'Explore surfaces curated starting points across the entire UVORA catalog so visitors can navigate by goal rather than by folder.',
    categories: ['All', 'Starting Paths', 'Collections', 'Platform Map'],
    featuredImage: '/src/assets/images/pillar_explore_discovery_1796749409771.jpg',
    featuredImageAlt: 'Bright limestone architectural atrium with skylights representing open discovery',
  },
  {
    id: 'answers',
    index: '05.',
    slug: 'answers',
    title: 'Answers',
    tagline: 'Direct, well-verified answers to common questions.',
    description:
      'A calm, searchable knowledge base answering platform questions, technical concepts, and workflow decisions without filler.',
    purposeNote:
      'Every answer in this milestone is real, searchable documentation about UVORA, its design system, and its phased roadmap.',
    categories: ['All', 'Platform', 'Design System', 'Roadmap'],
    featuredImage: '/src/assets/images/pillar_explore_discovery_1796749409771.jpg',
    featuredImageAlt: 'Open sunlit atrium walkways representing clear answers and direction',
  },
  {
    id: 'resources',
    index: '06.',
    slug: 'resources',
    title: 'Resources',
    tagline: 'Reusable checklists, templates, and reference kits.',
    description:
      'Practical reference material you can read, copy directly to your clipboard, and reuse across study or project work.',
    purposeNote:
      'Foundation resources include real copyable checklists and specifications you can use immediately.',
    categories: ['All', 'Checklists', 'Specifications', 'Templates'],
    featuredImage: '/src/assets/images/pillar_education_knowledge_1796749409207.jpg',
    featuredImageAlt: 'Reference monographs and open study notebook in natural daylight',
  },
];

export const VALID_SPACE_IDS: ReadonlySet<string> = new Set<CoreSpaceId>(
  PLATFORM_SECTIONS.map((section) => section.id)
);

export const SEARCH_SCOPES: SearchFilterScope[] = [
  { id: 'all', label: 'All' },
  ...PLATFORM_SECTIONS.map((section) => ({
    id: section.id,
    label: section.title,
  })),
];

export function isValidSpaceId(value: string | undefined): value is CoreSpaceId {
  return typeof value === 'string' && VALID_SPACE_IDS.has(value);
}

export function getSectionById(id: CoreSpaceId): SpaceConfig {
  const found = PLATFORM_SECTIONS.find((section) => section.id === id);
  return found ?? PLATFORM_SECTIONS[0];
}

export function getSpacePath(spaceId: CoreSpaceId): string {
  return `/spaces/${spaceId}`;
}
