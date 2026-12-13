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
  {
    id: 'resource-weekly-study-planner',
    slug: 'weekly-study-planner-template',
    spaceId: 'resources',
    sectionId: 'resources',
    contentType: 'resource',
    format: 'Template',
    usageInstructions:
      'Copy or download this weekly study planner to organize focus blocks, active recall reviews, and practice exercises across seven days.',
    title: 'Weekly Study Planner Template',
    summary:
      'A structured 7-day study sheet with two-topic focus caps, daily 25-minute blocks, active recall checks, and a Sunday reset.',
    category: 'Templates',
    tags: ['study', 'planner', 'student', 'weekly', 'template', 'markdown'],
    availability: 'Available',
    availabilityStatus: 'available',
    readingTime: '2 min use',
    updatedLabel: 'Copyable & Downloadable',
    body: [
      'Designed to pair directly with UVORA’s Focus Timer & Task Board and Weekly Self-Study System lesson. Paste it into Quick Notes & Scratchpad or download as a clean .md file each Sunday evening.',
    ],
    keyPoints: [
      'Limits primary subjects to two main goals per week so sessions stay realistic.',
      'Builds 48-hour spaced review directly into Wednesday, Friday, and Sunday.',
      'Ends with a short 5-minute audit of what stuck and what needs another pass.',
    ],
    copyableTemplate: `# Weekly Study Planner

**Week Of:** YYYY-MM-DD
**Primary Focus Topic 1:** 
**Primary Focus Topic 2:** 
**Target Study Blocks (25 min each):** 8

## Daily Schedule
| Day | Focus Block (25m) | Active Recall Check (5m) | Done |
| --- | --- | --- | --- |
| Mon | Concept overview + 1 worked example | Write 3 key points from memory | [ ] |
| Tue | Practice problems (Topic 1) | Fix mistakes without notes | [ ] |
| Wed | 48h Review of Mon + Topic 2 intro | Flashcard / self-quiz check | [ ] |
| Thu | Worked example (Topic 2) | Explain concept in plain language | [ ] |
| Fri | Mixed practice (Topics 1 & 2) | Note remaining weak spots | [ ] |
| Sat | Light review or rest day | Quick 10-min recap | [ ] |
| Sun | Weekly summary + next week plan | Archive finished notes | [ ] |

## End-of-Week Review
- **What clicked well:** 
- **What still needs practice next week:** `,
    relatedIds: ['edu-structured-learning', 'tool-focus-timer', 'tool-quick-notes'],
  },
  {
    id: 'resource-meeting-notes-template',
    slug: 'meeting-notes-action-tracker-template',
    spaceId: 'resources',
    sectionId: 'resources',
    contentType: 'resource',
    format: 'Template',
    usageInstructions:
      'Copy or download this meeting notes sheet before any team call, study group, or client check-in to capture decisions and owners cleanly.',
    title: 'Meeting Notes & Action Tracker',
    summary:
      'A concise meeting record separating agenda items, concrete decisions, open questions, and next-step owners with target dates.',
    category: 'Templates',
    tags: ['meeting', 'notes', 'actions', 'productivity', 'template', 'markdown'],
    availability: 'Available',
    availabilityStatus: 'available',
    readingTime: '1 min use',
    updatedLabel: 'Copyable & Downloadable',
    body: [
      'Most meeting notes become unusable paragraphs that bury who agreed to do what. This structured Markdown template keeps decisions and action items scannable in seconds.',
    ],
    keyPoints: [
      'Separates raw discussion from finalized decisions so readers can scan outcomes quickly.',
      'Assigns a single owner and target date to every follow-up task.',
      'Works cleanly inside UVORA’s Quick Notes & Scratchpad or Safe Markdown Previewer.',
    ],
    copyableTemplate: `# Meeting Notes — [Topic]

**Date:** YYYY-MM-DD  
**Attendees:** 
**Goal of Meeting:** 

## Agenda
1. 
2. 
3. 

## Key Decisions Made
- Decision 1: 
- Decision 2: 

## Action Items
| Task | Owner | Due Date | Status |
| --- | --- | --- | --- |
|  |  |  | [ ] Open |
|  |  |  | [ ] Open |
|  |  |  | [ ] Open |

## Open Questions / Parking Lot
- `,
    relatedIds: ['tool-quick-notes', 'tool-markdown-preview', 'tool-world-clock'],
  },
  {
    id: 'resource-personal-budget-template',
    slug: 'personal-monthly-budget-template',
    spaceId: 'resources',
    sectionId: 'resources',
    contentType: 'resource',
    format: 'Template',
    usageInstructions:
      'Copy or download this monthly budget sheet to track income, fixed essentials, savings goals, and flexible spending privately on your own device.',
    title: 'Personal Monthly Budget Sheet',
    summary:
      'A plain-text monthly budget framework tracking take-home income, fixed bills, savings targets, and variable categories—100% private.',
    category: 'Templates',
    tags: ['budget', 'finance', 'planning', 'template', 'markdown', 'csv'],
    availability: 'Available',
    availabilityStatus: 'available',
    readingTime: '2 min use',
    updatedLabel: 'Copyable & Downloadable',
    body: [
      'Personal finances do not need a cloud subscription to stay clear. Pair this template with UVORA’s Practical Calculators (percentages & totals) or open a CSV copy in Universal File Workspace to edit rows privately in browser memory.',
    ],
    keyPoints: [
      'Separates predictable fixed bills from flexible day-to-day categories.',
      'Treats emergency savings and debt payoff as first-class line items.',
      'Includes a short month-end variance check to adjust next month realistically.',
    ],
    copyableTemplate: `# Monthly Budget — [Month YYYY]

## 1. Monthly Take-Home Income
| Source | Planned | Actual |
| --- | --- | --- |
| Primary Income | 0.00 | 0.00 |
| Side / Other Income | 0.00 | 0.00 |
| **Total Income** | **0.00** | **0.00** |

## 2. Fixed Essentials
| Category | Planned | Actual | Paid |
| --- | --- | --- | --- |
| Housing / Rent | 0.00 | 0.00 | [ ] |
| Utilities & Internet | 0.00 | 0.00 | [ ] |
| Transport / Transit | 0.00 | 0.00 | [ ] |
| Insurance / Subscriptions | 0.00 | 0.00 | [ ] |

## 3. Savings & Goals
- Emergency Fund Transfer: 0.00
- Long-Term Savings / Debt Paydown: 0.00

## 4. Variable Spending
| Category | Planned | Actual | Difference |
| --- | --- | --- | --- |
| Groceries | 0.00 | 0.00 | 0.00 |
| Dining & Coffee | 0.00 | 0.00 | 0.00 |
| Personal & Health | 0.00 | 0.00 | 0.00 |
| Misc / Buffer | 0.00 | 0.00 | 0.00 |

## Month-End Notes
- Biggest surprise expense: 
- One adjustment for next month: `,
    relatedIds: ['tool-math-date-calc', 'tool-file-workspace', 'edu-reading-charts-data'],
  },
  {
    id: 'resource-clean-resume-markdown',
    slug: 'clean-ats-friendly-resume-markdown-template',
    spaceId: 'resources',
    sectionId: 'resources',
    contentType: 'resource',
    format: 'Template',
    usageInstructions:
      'Copy or download this single-column Markdown resume template, customize your experience, and preview or print cleanly via Safe Markdown Previewer.',
    title: 'Clean Resume / CV Markdown Template',
    summary:
      'A crisp, single-column ATS-friendly resume structure emphasizing measurable outcomes, clear hierarchy, and zero layout clutter.',
    category: 'Templates',
    tags: ['resume', 'cv', 'career', 'markdown', 'template', 'writing'],
    availability: 'Available',
    availabilityStatus: 'available',
    readingTime: '3 min use',
    updatedLabel: 'Copyable & Downloadable',
    body: [
      'Multi-column decorative resumes frequently scramble when parsed by automated recruiting systems. Starting from clean, semantic Markdown forces sharp bullet points and converts cleanly into PDF or HTML.',
    ],
    keyPoints: [
      'Single-column hierarchy reads cleanly for both human reviewers and ATS parsers.',
      'Uses action-plus-outcome bullet prompts instead of vague responsibility lists.',
      'Pair with Clean Text & Case Formatter and Text Compare when tailoring for specific roles.',
    ],
    copyableTemplate: `# Full Name
City, Country · email@example.com · portfolio-or-linkedin-url

## Summary
Concise 2-sentence overview highlighting your core domain, strongest practical skills, and the kind of problems you solve reliably.

## Experience

### Role Title — Organization Name
*Month YYYY – Present · Location / Remote*
- Delivered [specific outcome] by [concrete method/tool], improving [measurable metric] by [X%].
- Built or maintained [project/process] used by [audience/team size].
- Collaborated with [teams] to resolve [recurring bottleneck] ahead of schedule.

### Previous Role Title — Organization Name
*Month YYYY – Month YYYY · Location*
- Led [initiative] resulting in [clear impact].
- Documented [system/workflow], cutting onboarding or handoff friction.

## Selected Projects
- **Project Name** — 1-line summary of what it does, tools used, and link.
- **Project Name** — 1-line summary of problem solved and measurable result.

## Skills
- **Core:** 
- **Tools & Platforms:** 

## Education
**Degree or Certification** — Institution Name *(YYYY)*`,
    relatedIds: ['tool-markdown-preview', 'tool-text-formatter-spec', 'tool-text-diff'],
  },
  {
    id: 'resource-exam-revision-checklist',
    slug: 'exam-revision-countdown-checklist',
    spaceId: 'resources',
    sectionId: 'resources',
    contentType: 'resource',
    format: 'Checklist',
    usageInstructions:
      'Copy or download this countdown checklist two weeks before an exam or certification test to prioritize weak areas and timed practice.',
    title: 'Exam Revision & Practice Checklist',
    summary:
      'A calm 14-day exam countdown covering syllabus triage, timed past-paper drills, error logs, and night-before logistics.',
    category: 'Checklists',
    tags: ['exam', 'revision', 'study', 'checklist', 'student'],
    availability: 'Available',
    availabilityStatus: 'available',
    readingTime: '2 min use',
    updatedLabel: 'Copyable & Downloadable',
    body: [
      'Cramming the night before trades sleep for fragile short-term familiarity. This checklist shifts effort into timed practice, error tracking, and early weak-topic triage.',
    ],
    keyPoints: [
      'Ranks syllabus topics by Red / Amber / Green confidence before starting revision.',
      'Builds an explicit Mistake Log so repeated errors get fixed systematically.',
      'Protects sleep and logistics in the final 24 hours.',
    ],
    copyableTemplate: `# Exam Revision Countdown Checklist

**Subject / Exam:** 
**Exam Date & Time:** 

## 14 Days Out — Triage
- [ ] List all syllabus topics and mark each Red (weak), Amber (partial), or Green (confident)
- [ ] Gather past papers, formula sheets, and rubric criteria into one folder
- [ ] Schedule two 25-minute focus blocks per day targeting Red topics first

## 7 Days Out — Timed Practice
- [ ] Complete at least one timed practice paper under real exam conditions
- [ ] Log every missed question with *why* it was missed (concept gap vs. misread question)
- [ ] Drill definitions, formulas, and diagrams using active recall (closed book)

## 48 Hours Out — Targeted Polish
- [ ] Review only your Mistake Log and high-weight Amber topics
- [ ] Do one final short recall pass rather than learning brand-new material
- [ ] Pack ID, permitted calculator, pens, water, and check exam room/link

## Night Before
- [ ] Stop heavy studying 90 minutes before bed and prioritize full sleep`,
    relatedIds: ['edu-spaced-repetition-recall', 'tool-focus-timer', 'resource-weekly-study-planner'],
  },
];
