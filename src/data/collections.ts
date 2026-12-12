import type { EditorialHighlight } from '../types/content';
import { HERO_MEDIA, STUDIO_MEDIA } from './spaces';

export interface CuratedCollection {
  id: string;
  title: string;
  eyebrow: string;
  outcome: string;
  description: string;
  entryIds: string[];
}

export const EDITORIAL_HIGHLIGHTS: EditorialHighlight[] = [
  {
    id: 'highlight-tools-tech',
    slug: 'tools-and-technology',
    eyebrow: 'Files & Utilities',
    title: 'Transform documents, images, PDFs, and data privately in your browser',
    description:
      'Open local files, clean messy drafts, inspect JSON or CSV tables, and export fresh copies without uploading anything to external servers.',
    primarySection: 'tools',
    secondarySection: 'technology',
    image: STUDIO_MEDIA.fileStudio,
    imageAlt: STUDIO_MEDIA.fileStudioAlt,
  },
  {
    id: 'highlight-edu-resources',
    slug: 'education-and-resources',
    eyebrow: 'Learning & Templates',
    title: 'Pair structured study systems with practical checklists and briefs',
    description:
      'Read focused lessons with worked examples, track your study progress locally, and copy or download reusable templates for your own projects.',
    primarySection: 'education',
    secondarySection: 'resources',
    image: STUDIO_MEDIA.learningEditorial,
    imageAlt: STUDIO_MEDIA.learningEditorialAlt,
  },
  {
    id: 'highlight-explore-answers',
    slug: 'explore-and-answers',
    eyebrow: 'Workflows & Clarity',
    title: 'Move from a real-world question straight into a working tool',
    description:
      'Follow curated task playbooks in Explore or read direct, honest explanations in Answers—all linked through one unified search bar.',
    primarySection: 'explore',
    secondarySection: 'answers',
    image: HERO_MEDIA.src,
    imageAlt: HERO_MEDIA.alt,
  },
];

/**
 * Outcome-driven collections linking guides, utilities, and reusable templates.
 */
export const CURATED_COLLECTIONS: CuratedCollection[] = [
  {
    id: 'collection-everyday-tools',
    eyebrow: 'Prepare & Publish',
    outcome: 'Clean drafts, compare revisions, and export ready-to-share documents.',
    title: 'Prepare a Document for Publishing',
    description:
      'Fix capitalization without losing original text, compare draft revisions line by line, preview Markdown safely, and export polished files.',
    entryIds: [
      'tool-file-workspace',
      'tool-text-formatter-spec',
      'tool-text-diff',
      'tool-markdown-preview',
    ],
  },
  {
    id: 'collection-developer-workbench',
    eyebrow: 'Inspect & Validate',
    outcome: 'Format structured payloads, inspect CSV/JSON files, and verify hashes.',
    title: 'Understand & Inspect Structured Data',
    description:
      'Validate JSON, edit CSV spreadsheets locally, encode UTF-8 Base64 or URLs, generate Web Crypto UUIDs, and understand how local-first tools protect data.',
    entryIds: [
      'tool-json-inspector-spec',
      'tool-encoding-uuid',
      'tool-file-workspace',
      'tech-uvora-architecture',
    ],
  },
  {
    id: 'collection-study-workflow',
    eyebrow: 'Learn & Retain',
    outcome: 'Build a repeatable study routine backed by downloadable checklists.',
    title: 'Study Systems & Reusable Checklists',
    description:
      'Structured self-study guides paired with practical note-taking habits and reusable templates you can copy or download.',
    entryIds: [
      'edu-structured-learning',
      'edu-reading-technical-docs',
      'edu-digital-note-hygiene',
      'resource-foundation-checklist',
    ],
  },
  {
    id: 'collection-design-foundation',
    eyebrow: 'Measure & Verify',
    outcome: 'Check color contrast, convert units, and build legible mobile interfaces.',
    title: 'Accessibility, Contrast & Mobile Craft',
    description:
      'Verify WCAG 2.1 AA/AAA color pairs, convert CSS and everyday units accurately, and apply proven mobile touch-target ergonomics.',
    entryIds: [
      'tool-color-contrast',
      'tool-unit-converter-spec',
      'tech-mobile-first-ergonomics',
      'resource-token-reference',
    ],
  },
];
