import type { CoreSpaceId, SearchFilterScope, SpaceConfig } from '../types/content';

export const HERO_MEDIA = {
  src: '/assets/images/aurora_workspace_hero_1797012911971.jpg',
  alt: 'Midnight anodized studio workspace with smoked glass planes reflecting soft violet, cobalt, and cyan aurora light',
} as const;

export const STUDIO_MEDIA = {
  fileStudio: '/assets/images/aurora_file_studio_1797012913271.jpg',
  fileStudioAlt: 'Layered frosted glass document sheets suspended above dark obsidian slate with subtle cyan edge refraction',
  learningEditorial: '/assets/images/aurora_learning_editorial_1797012913817.jpg',
  learningEditorialAlt: 'Linen-bound study notebooks, drafting pen, and an acrylic prism casting cool blue light across charcoal stone',
  techSystems: '/assets/images/aurora_tech_systems_1797012913628.jpg',
  techSystemsAlt: 'Interlocking dark titanium modules and clear optical glass lenses arranged in geometric rhythm on midnight slate',
} as const;

export const PLATFORM_SECTIONS: SpaceConfig[] = [
  {
    id: 'tools',
    index: '01.',
    slug: 'tools',
    title: 'Tools',
    tagline: 'Clean text, transform files, inspect data, and calculate locally.',
    description:
      'Private browser-native utilities and a local file studio for documents, PDFs, spreadsheets, images, structured data, and daily calculations.',
    purposeNote:
      'Every utility runs directly inside your browser memory with live validation, original-state safety, and clean export—never uploading your work to an external server.',
    categories: [
      'All',
      'Files & Media',
      'Productivity',
      'Security & Sharing',
      'Text & Writing',
      'Data & Dev',
      'Calculation',
      'Design',
    ],
    featuredImage: STUDIO_MEDIA.fileStudio,
    featuredImageAlt: STUDIO_MEDIA.fileStudioAlt,
  },
  {
    id: 'education',
    index: '02.',
    slug: 'education',
    title: 'Education',
    tagline: 'Structured learning paths with worked examples and practice.',
    description:
      'Practical study frameworks, technical literacy lessons, and hands-on exercises paired directly with interactive UVORA utilities and local progress tracking.',
    purposeNote:
      'Follow focused self-paced lessons built around concrete mental models, practical takeaways, and connected hands-on tools.',
    categories: ['All', 'Study Methods', 'Foundations', 'Digital Literacy'],
    featuredImage: STUDIO_MEDIA.learningEditorial,
    featuredImageAlt: STUDIO_MEDIA.learningEditorialAlt,
  },
  {
    id: 'technology',
    index: '03.',
    slug: 'technology',
    title: 'Technology',
    tagline: 'Clear explainers on how modern web, file, and software systems work.',
    description:
      'Plain-language technology briefings covering browser-local computing, structured data formats, mobile ergonomics, and resilient software design.',
    purposeNote:
      'Written for curious readers and builders alike—pairing beginner-friendly mental models with deeper technical clarity and linked utilities.',
    categories: ['All', 'Web & Privacy', 'Mobile Craft', 'Data & Formats'],
    featuredImage: STUDIO_MEDIA.techSystems,
    featuredImageAlt: STUDIO_MEDIA.techSystemsAlt,
  },
  {
    id: 'explore',
    index: '04.',
    slug: 'explore',
    title: 'Explore',
    tagline: 'Outcome-led playbooks that connect guides, tools, and templates.',
    description:
      'End-to-end editorial pathways built around real tasks—from preparing clean documents for publishing to auditing structured data and visual contrast.',
    purposeNote:
      'Each pathway links knowledge directly to action so you can move from learning a workflow to executing it in seconds.',
    categories: ['All', 'Document Workflows', 'Data & Craft', 'Workspace Guides'],
    featuredImage: HERO_MEDIA.src,
    featuredImageAlt: HERO_MEDIA.alt,
  },
  {
    id: 'answers',
    index: '05.',
    slug: 'answers',
    title: 'Answers',
    tagline: 'Direct, verified explanations to practical product and file questions.',
    description:
      'Question-led answers covering local file privacy, browser processing limits, search workflows, and practical data/format questions—without filler.',
    purposeNote:
      'Every entry leads with a clear direct answer, followed by real-world context, edge-case limitations, and related tools.',
    categories: ['All', 'Privacy & Files', 'Workspace', 'Formats & Web'],
    featuredImage: STUDIO_MEDIA.techSystems,
    featuredImageAlt: STUDIO_MEDIA.techSystemsAlt,
  },
  {
    id: 'resources',
    index: '06.',
    slug: 'resources',
    title: 'Resources',
    tagline: 'Practical checklists, templates, and downloadable reference sheets.',
    description:
      'Ready-to-use editing checklists, study templates, accessibility references, and project briefs you can copy or download as clean Markdown or text files.',
    purposeNote:
      'Every kit can be copied in one tap, downloaded locally as a file, or opened directly inside UVORA’s Text Formatter.',
    categories: ['All', 'Checklists', 'References', 'Templates'],
    featuredImage: STUDIO_MEDIA.learningEditorial,
    featuredImageAlt: STUDIO_MEDIA.learningEditorialAlt,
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
