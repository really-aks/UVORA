import type { EditorialHighlight } from '../types/content';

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
