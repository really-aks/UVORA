import type {
  EditorialHighlight,
  PlatformEntry,
  SearchFilterScope,
  SectionConfig,
  SectionId,
} from '../types/platform';

export const HERO_MEDIA = {
  src: '/src/assets/images/hero_uvora_workspace_1796749407497.jpg',
  alt: 'Sunlit oak desk with a minimalist aluminum tablet, open linen notebook, and ceramic mug representing UVORA',
} as const;

export const PLATFORM_SECTIONS: SectionConfig[] = [
  {
    id: 'tools',
    index: '01.',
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
    title: 'Education',
    tagline: 'Structured learning paths written in clear language.',
    description:
      'Step-by-step study guides, foundational primers, and practical frameworks structured for steady reading on smaller screens.',
    purposeNote:
      'This foundation includes core introductory primers demonstrating how UVORA organizes lessons, summaries, and key takeaways.',
    categories: ['All', 'Foundations', 'Study Methods', 'Digital Literacy'],
    featuredImage: '/src/assets/images/pillar_education_knowledge_1796749409207.jpg',
    featuredImageAlt: 'Cloth-bound reference books and an open notebook beside a glass carafe on a sunlit birch table',
  },
  {
    id: 'technology',
    index: '03.',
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

export const SEARCH_SCOPES: SearchFilterScope[] = [
  { id: 'all', label: 'All' },
  { id: 'tools', label: 'Tools' },
  { id: 'education', label: 'Education' },
  { id: 'technology', label: 'Technology' },
  { id: 'explore', label: 'Explore' },
  { id: 'answers', label: 'Answers' },
  { id: 'resources', label: 'Resources' },
];

export const EDITORIAL_HIGHLIGHTS: EditorialHighlight[] = [
  {
    id: 'highlight-tools-tech',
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

export const PLATFORM_ENTRIES: PlatformEntry[] = [
  // 01. TOOLS (Honest planned blueprints — no fake broken widgets)
  {
    id: 'tool-text-formatter-spec',
    sectionId: 'tools',
    title: 'Clean Text & Case Formatter',
    summary:
      'Planned client-side utility for trimming whitespace, converting casing, counting words, and cleaning pasted drafts.',
    category: 'Text & Writing',
    availability: 'Planned Blueprint',
    readingTime: '2 min spec',
    updatedLabel: 'Milestone 2 Queue',
    body: [
      'The Clean Text & Case Formatter is scheduled for the first Tools expansion milestone. It will run entirely inside your browser without sending pasted text to any external server.',
      'To keep this first milestone honest and dependable, only the module specification and route architecture are included today rather than a half-finished interface.',
    ],
    keyPoints: [
      'Offline-ready client-side transformations (sentence case, title case, trim lines).',
      'Live character, word, and reading-time counters with tabular figures.',
      'One-tap copy and reset actions sized for comfortable thumb reach.',
    ],
  },
  {
    id: 'tool-unit-converter-spec',
    sectionId: 'tools',
    title: 'Everyday Unit & Measurement Converter',
    summary:
      'Planned fast converter covering length, mass, temperature, digital storage, and responsive CSS units.',
    category: 'Calculation',
    availability: 'Planned Blueprint',
    readingTime: '2 min spec',
    updatedLabel: 'Milestone 2 Queue',
    body: [
      'Designed around single-handed mobile input, the Everyday Unit Converter will pair a numeric keypad layout with instant two-way conversion across metric, imperial, and digital measurements.',
      'All conversion constants will live in a typed, tested TypeScript module so formulas remain verifiable and deterministic.',
    ],
    keyPoints: [
      'Instant bidirectional conversion with zero submit clicks.',
      'Swap button and recent conversion memory stored locally.',
      'Covers everyday measurements plus px, rem, and viewport units.',
    ],
  },
  {
    id: 'tool-json-inspector-spec',
    sectionId: 'tools',
    title: 'Structured Data & JSON Formatter',
    summary:
      'Planned lightweight validator and pretty-printer for inspecting JSON payloads cleanly on mobile or desktop.',
    category: 'Formatting',
    availability: 'Planned Blueprint',
    readingTime: '2 min spec',
    updatedLabel: 'Milestone 3 Queue',
    body: [
      'Developers often need to validate a configuration block or API response quickly without opening a heavy editor. This planned module formats, minifies, and highlights syntax errors with line numbers.',
      'Like all UVORA base utilities, processing will stay local to the device for privacy and zero latency.',
    ],
    keyPoints: [
      'Clear syntax error reporting with line and column hints.',
      'Toggle between 2-space indented view and minified output.',
      'One-tap clipboard copy with clear confirmation.',
    ],
  },

  // 02. EDUCATION
  {
    id: 'edu-structured-learning',
    sectionId: 'education',
    title: 'How to Build a Weekly Self-Study System',
    summary:
      'A practical method for breaking complex subjects into small, repeatable 25-minute sessions that stick.',
    category: 'Study Methods',
    availability: 'Available in Foundation',
    readingTime: '4 min read',
    updatedLabel: 'Foundation Guide',
    body: [
      'Consistent learning rarely comes from marathon weekend study blocks. Shorter, scheduled sessions reduce friction and give your memory time to consolidate concepts between sittings.',
      'Start by dividing any topic into three layers: core vocabulary, worked examples, and one small output you can explain in your own words without looking at notes.',
      'At the end of each week, spend ten minutes pruning what no longer helps and picking just one concrete objective for the next seven days.',
    ],
    keyPoints: [
      'Limit active goals to two subjects per week to avoid context switching.',
      'Close each session by writing a three-sentence summary from memory.',
      'Review weak areas 48 hours later instead of rereading highlighted lines.',
    ],
  },
  {
    id: 'edu-reading-technical-docs',
    sectionId: 'education',
    title: 'Reading Technical Documentation Effectively',
    summary:
      'How to scan official docs, separate reference pages from tutorials, and find answers without getting lost.',
    category: 'Foundations',
    availability: 'Available in Foundation',
    readingTime: '3 min read',
    updatedLabel: 'Foundation Guide',
    body: [
      'Most modern documentation is split into four distinct genres: tutorials for learning, how-to guides for specific tasks, reference tables for exact syntax, and conceptual explanations for deeper understanding.',
      'When you feel stuck, check whether you are reading a reference manual when you actually need a conceptual overview. Matching the document type to your current question saves hours of frustration.',
    ],
    keyPoints: [
      'Read the overview and mental model page before copying code snippets.',
      'Use page search to jump directly to parameter tables and constraints.',
      'Keep a short personal log of recurring patterns you solve.',
    ],
  },
  {
    id: 'edu-digital-note-hygiene',
    sectionId: 'education',
    title: 'Organizing Personal Knowledge Without Folder Sprawl',
    summary:
      'Simple naming and tagging habits that keep notes, bookmarks, and study references easy to retrieve.',
    category: 'Digital Literacy',
    availability: 'Available in Foundation',
    readingTime: '3 min read',
    updatedLabel: 'Foundation Guide',
    body: [
      'Deep folder trees break down quickly because useful ideas rarely belong to a single category. A flat set of five or six durable domains paired with clear titles scales far better over years.',
      'Write titles as searchable phrases you would actually type six months later. That same principle guides how UVORA structures its six top-level sections and universal search index.',
    ],
    keyPoints: [
      'Prefer 5 to 6 broad top-level pillars over dozens of fragile subfolders.',
      'Title entries with concrete nouns rather than vague dates.',
      'Archive completed drafts quarterly so active views stay calm.',
    ],
  },

  // 03. TECHNOLOGY
  {
    id: 'tech-uvora-architecture',
    sectionId: 'technology',
    title: 'Inside UVORA’s Modular Frontend Architecture',
    summary:
      'How UVORA separates design tokens, typed domain data, navigation hooks, and reusable page shells.',
    category: 'Architecture',
    availability: 'Available in Foundation',
    readingTime: '4 min read',
    updatedLabel: 'Foundation Architecture',
    body: [
      'A multi-section digital platform becomes hard to maintain if layout logic, content records, and styling rules are mixed inside a single file. UVORA separates responsibilities cleanly from day one.',
      'Design tokens live in one CSS theme layer mirrored by a TypeScript registry. Navigation and universal search run through dedicated hooks, while all six sections render through a shared SectionView layout shell.',
      'Because every section shares the same typed contract, adding a new interactive tool or article module in future milestones requires zero structural rewrites.',
    ],
    keyPoints: [
      'Centralized tokens in src/index.css and src/theme/tokens.ts.',
      'Single-source typed catalog powering both Section pages and Universal Search.',
      'Reusable Loading, Empty, and Error UI states built for every data surface.',
    ],
  },
  {
    id: 'tech-mobile-first-ergonomics',
    sectionId: 'technology',
    title: 'Mobile-First Ergonomics & Touch Target Standards',
    summary:
      'Why minimum 44px hitboxes, thumb-zone navigation, and controlled sticky heights matter on handheld devices.',
    category: 'Mobile Craft',
    availability: 'Available in Foundation',
    readingTime: '3 min read',
    updatedLabel: 'Engineering Note',
    body: [
      'Designing mobile-first does not mean shrinking a desktop layout or locking desktop visitors inside a narrow mobile column. It means establishing effortless thumb navigation on 375px screens and expanding cleanly into balanced multi-column grids on larger displays.',
      'On phones, UVORA keeps primary controls at least 44px tall and places frequent navigation in a compact bottom bar well within the 15% sticky height ceiling, preserving generous reading space.',
    ],
    keyPoints: [
      'Every tappable control respects a minimum 44x44px touch area.',
      'Compact mobile bottom bar keeps navigation in natural thumb reach.',
      'Desktop expands to a 1200px editorial container with a clean 3-zone header.',
    ],
  },
  {
    id: 'tech-resilient-ui-states',
    sectionId: 'technology',
    title: 'Designing Honest Loading, Empty, and Error States',
    summary:
      'Why treating non-ideal states as first-class components prevents confusing dead ends in real apps.',
    category: 'Web Standards',
    availability: 'Available in Foundation',
    readingTime: '3 min read',
    updatedLabel: 'Engineering Note',
    body: [
      'Most interfaces are designed only for the happy path where data loads instantaneously. On real mobile connections, users regularly encounter slow responses, empty search queries, or transient errors.',
      'UVORA ships reusable Skeleton Loading, Empty, and Error components in Milestone 1 so every future feature inherits calm, actionable recovery flows automatically.',
    ],
    keyPoints: [
      'Skeleton placeholders match final card geometry to minimize layout shift.',
      'Empty states explain why nothing matched and offer a one-tap reset.',
      'Error states combine clear icon/text cues with a direct Retry button.',
    ],
  },

  // 04. EXPLORE
  {
    id: 'explore-platform-map',
    sectionId: 'explore',
    title: 'The Six Pillars of UVORA Explained',
    summary:
      'A guided orientation showing how Tools, Education, Technology, Explore, Answers, and Resources fit together.',
    category: 'Platform Map',
    availability: 'Available in Foundation',
    readingTime: '3 min read',
    updatedLabel: 'Curated Orientation',
    body: [
      'UVORA is organized around six durable pillars so you never have to guess where a capability belongs. Tools handle action, Education supports structured growth, and Technology explains how systems work.',
      'Explore connects themes across pillars, Answers resolves focused questions directly, and Resources stores reusable checklists and templates you can take with you.',
    ],
    keyPoints: [
      'Tools & Technology cover building, calculating, and understanding systems.',
      'Education & Resources pair structured reading with reusable templates.',
      'Explore & Answers unify discovery through one universal search bar.',
    ],
  },
  {
    id: 'explore-mobile-builder-track',
    sectionId: 'explore',
    title: 'Curated Track: Building Digital Projects on Mobile',
    summary:
      'A cross-section pathway combining mobile ergonomics, study habits, and launch checklists.',
    category: 'Starting Paths',
    availability: 'Available in Foundation',
    readingTime: '3 min read',
    updatedLabel: 'Curated Collection',
    body: [
      'Building and reviewing web products directly from a smartphone requires crisp typography, uncluttered controls, and reliable verification loops.',
      'Start with the Mobile-First Ergonomics guide in Technology, review the Foundation Quality Checklist in Resources, and use the UI State Preview on the homepage to verify loading, empty, and error handling.',
    ],
    keyPoints: [
      'Cross-references Technology, Education, and Resources in one track.',
      'Focused on small-screen legibility and single-handed inspection.',
      'Designed to expand as interactive tools arrive in Milestone 2.',
    ],
  },
  {
    id: 'explore-design-tokens-tour',
    sectionId: 'explore',
    title: 'Visual Language & Design Token Tour',
    summary:
      'An overview of UVORA’s daylight neutral palette, 2+1 typography pairing, and spatial rhythm.',
    category: 'Collections',
    availability: 'Available in Foundation',
    readingTime: '2 min read',
    updatedLabel: 'Design Collection',
    body: [
      'UVORA uses a 60-30-10 color structure: calm alabaster canvas (#F8FAFC), crisp white structural surfaces with hairline slate borders, and a focused royal cobalt accent (#1D4ED8) reserved strictly for active states and primary actions.',
      'Bricolage Grotesque provides friendly character in headings, Plus Jakarta Sans keeps body copy effortless to scan, and JetBrains Mono handles indices and shortcuts.',
    ],
    keyPoints: [
      '60% cool-neutral canvas, 30% crisp surfaces, 10% cobalt accent.',
      'High-contrast daylight text ratios designed for outdoor phone screens.',
      'Zero decorative pills or noisy status badges.',
    ],
  },

  // 05. ANSWERS
  {
    id: 'answer-what-is-uvora',
    sectionId: 'answers',
    title: 'What is included in UVORA Milestone 1?',
    summary:
      'A clear summary of everything active in this initial foundation and what is intentionally reserved for later milestones.',
    category: 'Platform',
    availability: 'Available in Foundation',
    readingTime: '2 min read',
    updatedLabel: 'Verified Answer',
    body: [
      'Milestone 1 establishes the complete working website foundation: brand identity, responsive mobile-first layouts, desktop and mobile navigation, design tokens, universal search, reusable Loading/Empty/Error states, and structured pages for all six platform pillars.',
      'Backend databases, user accounts, paid integrations, and interactive standalone tool engines are deliberately deferred until future approved milestones so nothing unfinished is disguised as a working feature.',
    ],
    keyPoints: [
      'Live now: Homepage, 6 navigable sections, Universal Search, Detail reader, State Lab.',
      'Deferred by design: User accounts, external APIs, and full tool suites.',
      'Zero API keys or paid cloud services activated.',
    ],
  },
  {
    id: 'answer-universal-search',
    sectionId: 'answers',
    title: 'How does Universal Search work across UVORA?',
    summary:
      'How to search by keyword, filter by section scope, use keyboard shortcuts, and clear recent queries.',
    category: 'Platform',
    availability: 'Available in Foundation',
    readingTime: '2 min read',
    updatedLabel: 'Verified Answer',
    body: [
      'Universal Search indexes every section title, entry headline, summary, category, and body paragraph across UVORA. You can open it from the homepage hero bar, the top navigation Search button, the mobile bottom bar, or by pressing Ctrl+K / Cmd+K.',
      'Use the section scope buttons to narrow results to a single pillar. Your recent queries stay saved privately in local browser storage and can be cleared with one tap.',
    ],
    keyPoints: [
      'Instant debounced filtering across all 6 platform sections.',
      'Recent searches stored locally in the browser only.',
      'Built-in loading, empty, and recoverable error states.',
    ],
  },
  {
    id: 'answer-why-modular-tokens',
    sectionId: 'answers',
    title: 'How are design tokens maintained as UVORA grows?',
    summary:
      'Explaining how CSS custom properties and the TypeScript token registry keep colors and spacing consistent.',
    category: 'Design System',
    availability: 'Available in Foundation',
    readingTime: '2 min read',
    updatedLabel: 'Verified Answer',
    body: [
      'Rather than repeating arbitrary hex codes across dozens of components, UVORA defines semantic tokens inside src/index.css via Tailwind v4 @theme and mirrors them in src/theme/tokens.ts.',
      'Updating a primary accent, border hairline, or radius scale happens in one central location and flows cleanly through every page layout.',
    ],
    keyPoints: [
      'Single source of truth for palette, fonts, spacing, and motion.',
      'Accessible contrast verified against WCAG AA guidelines.',
      'Respects prefers-reduced-motion automatically.',
    ],
  },
  {
    id: 'answer-next-milestones',
    sectionId: 'answers',
    title: 'How will new tools and content be added next?',
    summary:
      'The planned expansion path from Milestone 1 Foundation into interactive utilities and richer libraries.',
    category: 'Roadmap',
    availability: 'Available in Foundation',
    readingTime: '2 min read',
    updatedLabel: 'Verified Answer',
    body: [
      'Future milestones can plug directly into the existing section registry and PageShell architecture without reorganizing folders or rewriting navigation.',
      'Milestone 2 can introduce the first batch of client-side Tools (text formatter, unit converter) and expanded Education modules, followed by optional persistence only when you explicitly approve it.',
    ],
    keyPoints: [
      'Existing architecture and navigation stay preserved across updates.',
      'Each new feature ships only when fully functional and tested.',
      'No paid services or deployments happen without explicit approval.',
    ],
  },

  // 06. RESOURCES
  {
    id: 'resource-foundation-checklist',
    sectionId: 'resources',
    title: 'Mobile-First Web Foundation Quality Checklist',
    summary:
      'A practical pre-release checklist covering touch targets, contrast, async states, and responsive structure.',
    category: 'Checklists',
    availability: 'Available in Foundation',
    readingTime: '2 min use',
    updatedLabel: 'Copyable Resource',
    body: [
      'Use this checklist whenever adding a new section or interactive tool to UVORA. It ensures every addition feels cohesive on both compact Android displays and wide desktop monitors.',
    ],
    keyPoints: [
      'Verify 44px minimum touch targets on every mobile button and row.',
      'Confirm Loading, Empty, and Error states render cleanly.',
      'Check horizontal overflow at 375px and 1440px viewports.',
    ],
    copyableTemplate: `UVORA Feature Quality Checklist
- [ ] Single-line labels with zero awkward wrapping
- [ ] Minimum 44x44px touch targets on mobile
- [ ] WCAG AA text contrast verified
- [ ] Loading, Empty, and Error states implemented
- [ ] Keyboard navigation and visible focus rings tested
- [ ] No placeholder stubs disguised as working features`,
  },
  {
    id: 'resource-token-reference',
    sectionId: 'resources',
    title: 'UVORA Design Token Quick Reference',
    summary:
      'Copyable reference sheet of UVORA’s core colors, font families, and radius scale.',
    category: 'Specifications',
    availability: 'Available in Foundation',
    readingTime: '1 min use',
    updatedLabel: 'Copyable Resource',
    body: [
      'Keep this compact token reference handy when specifying new layouts or reviewing component pull requests so visual consistency stays effortless across milestones.',
    ],
    keyPoints: [
      'Canvas #F8FAFC · Surface #FFFFFF · Border #E2E8F0.',
      'Ink #0F172A · Secondary #475569 · Accent #1D4ED8.',
      'Display: Bricolage Grotesque · Body: Plus Jakarta Sans · Mono: JetBrains Mono.',
    ],
    copyableTemplate: `UVORA Core Design Tokens
Canvas:      #F8FAFC
Surface:     #FFFFFF
Subtle:      #F1F5F9
Border:      #E2E8F0
Primary Ink: #0F172A
Body Ink:    #475569
Accent:      #1D4ED8
Display:     Bricolage Grotesque
Body:        Plus Jakarta Sans
Mono:        JetBrains Mono`,
  },
  {
    id: 'resource-module-brief-template',
    sectionId: 'resources',
    title: 'New Platform Module Brief Template',
    summary:
      'A concise template for planning any upcoming UVORA tool, guide, or resource before implementation.',
    category: 'Templates',
    availability: 'Available in Foundation',
    readingTime: '2 min use',
    updatedLabel: 'Copyable Resource',
    body: [
      'Before building a new capability inside UVORA, outline its section home, exact user outcome, mobile ergonomics, and failure states using this short brief.',
    ],
    keyPoints: [
      'Clarifies scope before writing code.',
      'Prevents overlapping features across sections.',
      'Documents required edge states upfront.',
    ],
    copyableTemplate: `UVORA Module Brief
Module Name:
Target Section: (Tools / Education / Technology / Explore / Answers / Resources)
Primary User Outcome:
Mobile Interaction Flow:
Loading / Empty / Error Behavior:
Dependencies Needed: None (client-side) / Specify`,
  },
];

export function getSectionById(id: SectionId): SectionConfig {
  const found = PLATFORM_SECTIONS.find((section) => section.id === id);
  return found ?? PLATFORM_SECTIONS[0];
}

export function getEntriesBySection(sectionId: SectionId): PlatformEntry[] {
  return PLATFORM_ENTRIES.filter((entry) => entry.sectionId === sectionId);
}

export function getEntryById(entryId: string): PlatformEntry | undefined {
  return PLATFORM_ENTRIES.find((entry) => entry.id === entryId);
}
