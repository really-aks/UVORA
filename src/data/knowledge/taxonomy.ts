import type { DiscoverCategory, EditorialAuthor } from '../../types/knowledge';

export const KNOWLEDGE_VERIFIED_DATE = '2026-12-19';

export const EDITORIAL_AUTHORS: Record<string, EditorialAuthor> = {
  'uvora-editorial': {
    id: 'uvora-editorial',
    name: 'UVORA Editorial Team',
    role: 'Directory Research & Practical Guides',
    bio: 'Maintains UVORA’s third-party product listings, procedural guides, and source verification logs with a focus on clear limitations and browser-local workflows.',
  },
  'uvora-systems': {
    id: 'uvora-systems',
    name: 'UVORA Systems & Research',
    role: 'Standards, Privacy & Technical Briefings',
    bio: 'Documents web platform standards, file-format internals, browser security boundaries, and open-source licensing using primary official documentation.',
  },
};

export const DISCOVER_CATEGORIES: readonly DiscoverCategory[] = Object.freeze([
  {
    id: 'ai',
    label: 'Artificial Intelligence',
    shortLabel: 'AI',
    description: 'Research assistants, coding copilots, local model runners, and speech tools.',
  },
  {
    id: 'productivity',
    label: 'Productivity & Work',
    shortLabel: 'Productivity',
    description: 'Notes, knowledge bases, task managers, calendars, and personal organisation.',
  },
  {
    id: 'developer',
    label: 'Developer & Engineering',
    shortLabel: 'Developer',
    description: 'Code editors, version control, API clients, and web deployment platforms.',
  },
  {
    id: 'design',
    label: 'Design & Creativity',
    shortLabel: 'Design',
    description: 'Interface design, vector graphics, diagramming, and presentation tools.',
  },
  {
    id: 'image-media',
    label: 'Image, Audio & Video',
    shortLabel: 'Media',
    description: 'Raster editing, image optimisation, audio recording, and video editors.',
  },
  {
    id: 'documents',
    label: 'Documents & Files',
    shortLabel: 'Documents',
    description: 'Office suites, PDF readers, archive utilities, and secure file sharing.',
  },
  {
    id: 'education',
    label: 'Education & Research',
    shortLabel: 'Education',
    description: 'Reference managers, spaced-repetition study tools, and open learning resources.',
  },
  {
    id: 'writing',
    label: 'Writing & Publishing',
    shortLabel: 'Writing',
    description: 'Markdown editors, documentation platforms, and structured technical writing.',
  },
  {
    id: 'data-analytics',
    label: 'Data & Spreadsheets',
    shortLabel: 'Data',
    description: 'Local SQL browsers, spreadsheet editors, and reproducible notebooks.',
  },
  {
    id: 'privacy-security',
    label: 'Privacy & Digital Safety',
    shortLabel: 'Privacy',
    description: 'Password managers, privacy-focused browsers, and local security utilities.',
  },
]);

export function getDiscoverCategory(id: string): DiscoverCategory {
  return DISCOVER_CATEGORIES.find((cat) => cat.id === id) ?? DISCOVER_CATEGORIES[0];
}

export function getAuthorById(id: string): EditorialAuthor {
  return EDITORIAL_AUTHORS[id] ?? EDITORIAL_AUTHORS['uvora-editorial'];
}

export const PRICING_MODEL_LABELS: Record<string, string> = {
  free: 'Free',
  freemium: 'Freemium',
  'free-trial': 'Free trial',
  paid: 'Paid',
  'open-source': 'Open source',
  unknown: 'Not verified',
};

export const ACCOUNT_REQUIREMENT_LABELS: Record<string, string> = {
  none: 'No account required',
  optional: 'Optional account',
  required: 'Account required',
  varies: 'Varies by feature',
};
