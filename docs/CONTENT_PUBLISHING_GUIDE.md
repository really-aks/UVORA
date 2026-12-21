# UVORA Content Publishing Guide & Reusable Templates

UVORA stores structured content directly inside TypeScript modules under `src/data/knowledge/`. This keeps V1 fast, version-controlled, zero-cost, and compatible with Cloudflare Pages without a paid CMS or database.

After adding or updating any entry, run:

```bash
npx tsx scripts/validate-content.ts
npx tsx scripts/generate-sitemap.ts
npm run lint
```

## Editorial Conventions

- **Primary sources only:** Link official vendor pages, documentation, standards (W3C, IETF RFC, ISO), or official repositories over `https://`.
- **Zero fabricated data:** Never invent star ratings, user counts, testimonials, prices, author biographies, or fake editorial credentials.
- **Explicit dates:** Record `publishedAt`, `reviewedAt`, `updatedAt`, or `lastVerifiedAt` in strict `YYYY-MM-DD` format. Update dates only when content is actually revised or verified.
- **Distinct editorial labels:** On Tech briefings, separate confirmed facts (`confirmedFacts`) from unknowns (`whatIsUnknown`), and clearly classify `articleType` (e.g., Briefing, Analysis, Announcement, Opinion).
- **No copied articles or unlicensed imagery:** Write original explanations and link directly to official outbound sources.

## Template — Discover Profile (`src/data/knowledge/discoverTools.ts`)

```ts
{
  id: 'discover-example',
  slug: 'example-tool',
  name: 'Official Product Name',
  company: 'Maker / Organisation',
  tagline: 'Concise factual summary under 120 characters.',
  description: 'Neutral description verified against the official site.',
  officialUrl: 'https://official-site.example/',
  primaryCategory: 'productivity',
  secondaryCategories: [],
  tags: ['keyword-a', 'keyword-b'],
  platforms: ['Web', 'Windows', 'macOS'],
  pricingModel: 'open-source', // free | freemium | free-trial | paid | open-source | unknown
  pricingSummary: 'Factual pricing summary checked against the official pricing page.',
  pricingCheckedAt: '2026-12-21',
  accountRequired: 'none', // none | optional | required | varies
  limitations: ['Honest documented limitation 1.'],
  lastVerifiedAt: '2026-12-21',
  sources: [{ title: 'Official Documentation', url: 'https://official-site.example/docs' }],
  status: 'published',
}
```

## Template — How-To Guide (`src/data/knowledge/howToGuides.ts`)

Include: clear `title`, `shortAnswer` (used as meta description), `cluster`, `difficulty`, `estimatedMinutes`, `prerequisites`, `steps[]` (`title`, `instruction`), `expectedResult`, `commonMistakes`, `troubleshooting`, `sources[]` (`https://`), `publishedAt`, `reviewedAt`, and verified `relatedDiscoverSlugs` / `relatedGuideSlugs` / `relatedExplainerSlugs`.

## Template — Tech Briefing (`src/data/knowledge/techArticles.ts`)

Include: `headline`, `dek`, `topic`, `articleType`, `publishedAt`, `whatHappened`, `confirmedFacts[]`, `whatIsUnknown[]`, `whyItMatters`, `whoIsAffected`, `primarySources[]` (`https://`), optional `secondarySources[]`, and `correctionLog[]` (every post-publish factual correction must be appended here and reflected on `/editorial-policy#corrections`).

## Template — Explainer / Research Monograph (`src/data/knowledge/explainers.ts`)

Include: `title`, `subtitle`, `abstract`, `topic`, `readingMinutes`, `keyTakeaways[]`, `sections[]`, `glossary[]`, `methodologyAndLimitations`, `sources[]` (`https://`), `researchDate`, `publishedAt`, and `updatedAt`.
