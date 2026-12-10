import type { ResourceEntry } from '../../types/content';

export const RESOURCES_ENTRIES: ResourceEntry[] = [
  {
    id: 'resource-foundation-checklist',
    slug: 'mobile-first-web-foundation-quality-checklist',
    spaceId: 'resources',
    sectionId: 'resources',
    contentType: 'resource',
    format: 'Checklist',
    usageInstructions:
      'Copy this checklist into a pull request or feature review note before shipping any new UVORA page or module.',
    title: 'Mobile-First Web Foundation Quality Checklist',
    summary:
      'A practical pre-release checklist covering touch targets, contrast, async states, and responsive structure.',
    category: 'Checklists',
    tags: ['checklist', 'quality', 'mobile', 'accessibility'],
    availability: 'Available in Foundation',
    availabilityStatus: 'available',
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
    relatedIds: ['tech-mobile-first-ergonomics', 'tech-resilient-ui-states'],
  },
  {
    id: 'resource-token-reference',
    slug: 'uvora-design-token-quick-reference',
    spaceId: 'resources',
    sectionId: 'resources',
    contentType: 'resource',
    format: 'Specification',
    usageInstructions:
      'Use these verified Aurora Dark and Daylight Crystal tokens when styling new components or reviewing CSS updates.',
    title: 'UVORA Design Token Quick Reference',
    summary:
      'Copyable reference sheet of UVORA’s verified Midnight Aurora dark tokens, Daylight Crystal light tokens, and typography scale.',
    category: 'Specifications',
    tags: ['tokens', 'colors', 'typography', 'design-system'],
    availability: 'Available in Foundation',
    availabilityStatus: 'available',
    readingTime: '1 min use',
    updatedLabel: 'Copyable Resource',
    body: [
      'Keep this compact token reference handy when specifying new layouts or reviewing component pull requests so visual consistency stays effortless across milestones.',
    ],
    keyPoints: [
      'Dark: Canvas #060811 · Matte Surface #0D1324 · Primary Ink #F8FAFC · Accent #38BDF8.',
      'Light: Canvas #F1F5FB · Matte Surface #FFFFFF · Primary Ink #0A1124 · Accent #2563EB.',
      'Display: Bricolage Grotesque · Body: Plus Jakarta Sans · Mono: JetBrains Mono.',
    ],
    copyableTemplate: `UVORA Core Design Tokens (src/index.css & src/theme/tokens.ts)
Dark Theme (Midnight Aurora):
  Canvas:        #060811
  Matte Surface: #0D1324
  Primary Ink:   #F8FAFC
  Secondary Ink: #CBD5E1
  Muted Ink:     #94A3B8
  Accent:        #38BDF8

Light Theme (Daylight Crystal):
  Canvas:        #F1F5FB
  Matte Surface: #FFFFFF
  Primary Ink:   #0A1124
  Secondary Ink: #334155
  Muted Ink:     #5B6B84
  Accent:        #2563EB

Aurora Spectrum:
  Violet #8B5CF6 · Blue #2563EB · Cyan #06B6D4

Typography:
  Display: Bricolage Grotesque
  Body:    Plus Jakarta Sans
  Mono:    JetBrains Mono`,
    relatedIds: ['explore-design-tokens-tour', 'answer-why-modular-tokens'],
  },
  {
    id: 'resource-module-brief-template',
    slug: 'new-platform-module-brief-template',
    spaceId: 'resources',
    sectionId: 'resources',
    contentType: 'resource',
    format: 'Template',
    usageInstructions:
      'Paste this template when scoping a new Space module, tool, or reference entry prior to implementation.',
    title: 'New Platform Module Brief Template',
    summary:
      'A concise template for planning any upcoming UVORA tool, guide, or resource before implementation.',
    category: 'Templates',
    tags: ['template', 'planning', 'brief', 'workflow'],
    availability: 'Available in Foundation',
    availabilityStatus: 'available',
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
    relatedIds: ['resource-foundation-checklist', 'answer-next-milestones'],
  },
];
