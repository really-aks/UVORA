import type { AnswerEntry } from '../../types/content';

export const ANSWERS_ENTRIES: AnswerEntry[] = [
  {
    id: 'answer-what-is-uvora',
    slug: 'what-is-included-in-uvora-milestone-1',
    spaceId: 'answers',
    sectionId: 'answers',
    contentType: 'answer',
    directAnswer:
      'UVORA’s foundation includes the brand identity, dual dark/light themes, clean multi-page routing, six Spaces, 19 structured entries, universal search, and copyable reference kits, while keeping accounts, backend databases, and full tool engines deferred to later phases.',
    title: 'What is included in UVORA Milestone 1?',
    summary:
      'A clear summary of everything active in this initial foundation and what is intentionally reserved for later milestones.',
    category: 'Platform',
    tags: ['uvora', 'milestone', 'foundation', 'scope'],
    availability: 'Available in Foundation',
    availabilityStatus: 'available',
    readingTime: '2 min read',
    updatedLabel: 'Verified Answer',
    body: [
      'Milestone 1 establishes the complete working website foundation: brand identity, responsive mobile-first layouts, desktop and mobile navigation, design tokens, universal search, reusable Loading/Empty/Error states, and structured pages for all six platform pillars.',
      'Backend databases, user accounts, paid integrations, and interactive standalone tool engines are deliberately deferred until future approved milestones so nothing unfinished is disguised as a working feature.',
    ],
    keyPoints: [
      'Live now: Homepage, 6 navigable sections, Universal Search, Detail reader, and copyable kits.',
      'Deferred by design: User accounts, external APIs, and full tool suites.',
      'Zero API keys or paid cloud services activated.',
    ],
    relatedIds: ['explore-platform-map', 'answer-next-milestones'],
  },
  {
    id: 'answer-universal-search',
    slug: 'how-does-universal-search-work-across-uvora',
    spaceId: 'answers',
    sectionId: 'answers',
    contentType: 'answer',
    directAnswer:
      'Universal Search filters every Space and content entry locally in your browser with Space scope filters, keyboard shortcuts (Ctrl+K / Cmd+K), and clearable recent searches saved only on your device.',
    title: 'How does Universal Search work across UVORA?',
    summary:
      'How to search by keyword, filter by section scope, use keyboard shortcuts, and clear recent queries.',
    category: 'Platform',
    tags: ['search', 'shortcuts', 'keyboard', 'privacy'],
    availability: 'Available in Foundation',
    availabilityStatus: 'available',
    readingTime: '2 min read',
    updatedLabel: 'Verified Answer',
    body: [
      'Universal Search indexes every section title, entry headline, summary, category, and body paragraph across UVORA. You can open it from the homepage search bar, the top navigation Search button, the slide menu, or by pressing Ctrl+K / Cmd+K.',
      'Use the section scope buttons to narrow results to a single pillar. Your recent queries stay saved privately in local browser storage and can be cleared with one tap.',
    ],
    keyPoints: [
      'Instant debounced filtering across all 6 platform sections.',
      'Recent searches stored locally in the browser only.',
      'Built-in loading, empty, and recoverable error states.',
    ],
    relatedIds: ['answer-what-is-uvora', 'tech-resilient-ui-states'],
  },
  {
    id: 'answer-why-modular-tokens',
    slug: 'how-are-design-tokens-maintained-as-uvora-grows',
    spaceId: 'answers',
    sectionId: 'answers',
    contentType: 'answer',
    directAnswer:
      'All colors, glass tiers, matte surfaces, typography, and motion tokens are defined centrally in src/index.css and mirrored in src/theme/tokens.ts so updates propagate consistently across every page.',
    title: 'How are design tokens maintained as UVORA grows?',
    summary:
      'Explaining how CSS custom properties and the TypeScript token registry keep colors and spacing consistent.',
    category: 'Design System',
    tags: ['design-system', 'tokens', 'css', 'accessibility'],
    availability: 'Available in Foundation',
    availabilityStatus: 'available',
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
    relatedIds: ['explore-design-tokens-tour', 'resource-token-reference'],
  },
  {
    id: 'answer-next-milestones',
    slug: 'how-will-new-tools-and-content-be-added-next',
    spaceId: 'answers',
    sectionId: 'answers',
    contentType: 'answer',
    directAnswer:
      'New content items plug directly into modular Space entry files, and upcoming milestones will add dedicated Space layouts, local Library and Settings, and interactive client-side tools without rewriting the app shell.',
    title: 'How will new tools and content be added next?',
    summary:
      'The planned expansion path from Milestone 1 Foundation into interactive utilities and richer libraries.',
    category: 'Roadmap',
    tags: ['roadmap', 'expansion', 'tools', 'architecture'],
    availability: 'Available in Foundation',
    availabilityStatus: 'available',
    readingTime: '2 min read',
    updatedLabel: 'Verified Answer',
    body: [
      'Future milestones can plug directly into the existing Space registry and AppShell architecture without reorganizing folders or rewriting navigation.',
      'Upcoming phases will expand Discover, Space-specific experiences, local Library and Settings, and client-side Tools (text formatter, unit converter, JSON inspector), followed by optional persistence only when explicitly approved.',
    ],
    keyPoints: [
      'Existing architecture and navigation stay preserved across updates.',
      'Each new feature ships only when fully functional and tested.',
      'No paid services or deployments happen without explicit approval.',
    ],
    relatedIds: ['answer-what-is-uvora', 'tech-uvora-architecture'],
  },
];
