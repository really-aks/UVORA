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
      'Copy or download this checklist to audit any webpage, document, or mobile app screen before sharing or launching.',
    title: 'Mobile Usability & Web Accessibility Checklist',
    summary:
      'A practical pre-launch audit covering 44px touch targets, WCAG AA contrast, keyboard navigation, and clean error states.',
    category: 'Checklists',
    tags: ['checklist', 'quality', 'mobile', 'accessibility', 'wcag'],
    availability: 'Available',
    availabilityStatus: 'available',
    readingTime: '2 min use',
    updatedLabel: 'Copyable & Downloadable',
    body: [
      'Use this checklist whenever reviewing a website, portfolio, or mobile-friendly web tool. It focuses on the concrete ergonomics that separate calm, dependable products from frustrating ones.',
    ],
    keyPoints: [
      'Verify 44×44px minimum touch targets and single-line labels on narrow screens.',
      'Confirm WCAG AA text contrast (4.5:1 normal, 3:1 large) in both light and dark themes.',
      'Verify empty, loading, error, and keyboard focus states on every interactive flow.',
    ],
    copyableTemplate: `# Mobile Usability & Web Accessibility Checklist

## Touch & Layout
- [ ] Every button, tab, and row has at least a 44x44px tap area on phones
- [ ] Zero horizontal page overflow at 360px, 375px, 768px, and 1440px
- [ ] Bottom content and footers scroll cleanly above fixed navigation bars
- [ ] Text inputs use 16px+ font size to prevent jarring mobile auto-zoom

## Legibility & Contrast
- [ ] Normal body text achieves >= 4.5:1 contrast (WCAG AA)
- [ ] Large headings and UI boundaries achieve >= 3:1 contrast
- [ ] Status is never communicated by color alone (paired with text or icon)

## Interaction & Resilience
- [ ] Keyboard Tab order and visible focus rings work across all controls
- [ ] Reduced-motion preference is respected
- [ ] Empty, loading, and recoverable error states are handled clearly`,
    relatedIds: ['tech-mobile-first-ergonomics', 'tool-color-contrast', 'explore-design-tokens-tour'],
  },
  {
    id: 'resource-token-reference',
    slug: 'uvora-design-token-quick-reference',
    spaceId: 'resources',
    sectionId: 'resources',
    contentType: 'resource',
    format: 'Reference',
    usageInstructions:
      'Copy or download this WCAG 2.1 contrast and typography scale cheat sheet for quick reference while designing or reviewing UI.',
    title: 'WCAG Contrast & Responsive Typography Quick Reference',
    summary:
      'Verified WCAG 2.1 AA/AAA ratios, readable line-length targets, and standard rem-to-px typography conversions in one copyable sheet.',
    category: 'References',
    tags: ['wcag', 'contrast', 'typography', 'accessibility', 'css'],
    availability: 'Available',
    availabilityStatus: 'available',
    readingTime: '1 min use',
    updatedLabel: 'Copyable & Downloadable',
    body: [
      'Keep this compact accessibility and typography reference nearby when picking colors, setting line lengths, or sizing responsive fonts. You can test exact hex pairs directly in UVORA’s Color Converter & WCAG Contrast Checker.',
    ],
    keyPoints: [
      'WCAG 2.1 AA: 4.5:1 for normal text, 3.0:1 for large text (18pt / 24px regular or 14pt / 18.66px bold).',
      'WCAG 2.1 AAA: 7.0:1 for normal text, 4.5:1 for large text.',
      'Optimal body reading measure: 60–75 characters per line with 1.5–1.7 line height.',
    ],
    copyableTemplate: `# WCAG 2.1 Contrast & Typography Quick Reference

## Contrast Thresholds (W3C WCAG 2.1)
- AA Normal Text (< 24px):            >= 4.5 : 1
- AA Large Text (>= 24px / 18.66px B): >= 3.0 : 1
- AA UI Controls & Icons:              >= 3.0 : 1
- AAA Normal Text:                     >= 7.0 : 1
- AAA Large Text:                      >= 4.5 : 1

## Comfortable Reading Rhythm
- Body font size:     15px - 16px (0.9375rem - 1rem)
- Body line-height:   1.55 - 1.7
- Prose measure:      60ch - 72ch max width
- Mobile touch min:   44px x 44px

## Common CSS Scale (Base 16px = 1rem)
- 12px = 0.75rem   |  14px = 0.875rem  |  16px = 1.00rem
- 18px = 1.125rem  |  20px = 1.25rem   |  24px = 1.50rem
- 30px = 1.875rem  |  36px = 2.25rem   |  48px = 3.00rem`,
    relatedIds: ['tool-color-contrast', 'tool-unit-converter-spec', 'explore-design-tokens-tour'],
  },
  {
    id: 'resource-module-brief-template',
    slug: 'new-platform-module-brief-template',
    spaceId: 'resources',
    sectionId: 'resources',
    contentType: 'resource',
    format: 'Template',
    usageInstructions:
      'Copy or download this one-page Markdown brief to scope any study plan, project feature, or document before starting work.',
    title: 'One-Page Project & Study Brief Template',
    summary:
      'A clean Markdown template for clarifying goals, constraints, milestones, and acceptance criteria before beginning a project or study sprint.',
    category: 'Templates',
    tags: ['template', 'planning', 'brief', 'markdown', 'workflow'],
    availability: 'Available',
    availabilityStatus: 'available',
    readingTime: '2 min use',
    updatedLabel: 'Copyable & Downloadable',
    body: [
      'Writing a one-page brief before starting a project or study track exposes missing assumptions early. Paste this Markdown template into UVORA’s Safe Markdown Previewer or your favorite notes app to fill it out.',
    ],
    keyPoints: [
      'Defines the real user or learner outcome in two clear sentences.',
      'Separates "In Scope" from "Explicitly Out of Scope" to avoid scope creep.',
      'Captures concrete verification checks so you know when the work is genuinely done.',
    ],
    copyableTemplate: `# Project / Study Brief

**Title:** 
**Date:** 
**Intended Audience / Goal:** 

## 1. Problem or Question to Solve
Write 2-3 sentences describing what needs to change and why it matters.

## 2. In Scope
- 
- 
- 

## 3. Explicitly Out of Scope
- 
- 

## 4. Action Steps & Milestones
1. 
2. 
3. 

## 5. Verification Checklist
- [ ] Core output tested against real examples
- [ ] Edge cases and error states checked
- [ ] Final copy/export saved cleanly`,
    relatedIds: ['tool-markdown-preview', 'edu-structured-learning', 'resource-foundation-checklist'],
  },
];
