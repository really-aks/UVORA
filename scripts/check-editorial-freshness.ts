/**
 * Read-only editorial freshness checker for UVORA's knowledge registries.
 *
 * Guarantees:
 * - Never modifies any source file.
 * - Never automatically updates verification dates.
 * - Performs zero outbound network requests (no link crawling).
 * - Fails with a non-zero exit code on missing/invalid dates, or on overdue dates when `--strict` is set.
 *
 * Default thresholds (configurable via CLI flags):
 * - Discover pricing (`pricingCheckedAt` & `official-pricing` sources): 90 days
 *   Justification: vendor pricing/free tiers change frequently.
 * - Discover verification (`lastVerifiedAt` & non-pricing sources) & collections: 180 days
 *   Justification: product capabilities/URLs shift roughly semi-annually.
 * - How-To guides (`reviewedAt` & sources): 180 days
 *   Justification: browser UIs and standards guidance warrant semi-annual review.
 * - Explainers (`updatedAt` & sources): 180 days
 *   Justification: evergreen material still cites evolving web specifications.
 * - Tech briefing sources (`primarySources` / `secondarySources`):
 *   - `policy` or `release-note`: 90 days (policies and release channels evolve rapidly).
 *   - `standard`, `documentation`, `official-page`, `primary-research`, `official-pricing`: 180 days
 *     (Wait: `official-pricing` inside Tech also gets 90 days).
 *   Note: Tech `publishedAt` is an archival publication date, NOT a freshness-expiry trigger.
 *
 * Usage:
 *   npx tsx scripts/check-editorial-freshness.ts
 *   npx tsx scripts/check-editorial-freshness.ts --strict
 *   npx tsx scripts/check-editorial-freshness.ts --as-of 2027-04-01 --strict
 *   npx tsx scripts/check-editorial-freshness.ts --discover-pricing-days 60 --howto-days 120 --explainer-days 120 --tech-policy-source-days 60 --tech-source-days 180
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  DISCOVER_COLLECTIONS,
  DISCOVER_TOOLS,
  EXPLAINER_ARTICLES,
  HOW_TO_GUIDES,
  TECH_ARTICLES,
} from '../src/data/knowledge';
import type {
  DiscoverCollection,
  DiscoverTool,
  EditorialSource,
  ExplainerArticle,
  HowToGuide,
  TechArticle,
} from '../src/types/knowledge';

export interface FreshnessThresholds {
  discoverPricingDays: number;
  discoverVerifyDays: number;
  howtoDays: number;
  explainerDays: number;
  techPolicySourceDays: number;
  techSourceDays: number;
}

export const DEFAULT_FRESHNESS_THRESHOLDS: FreshnessThresholds = {
  discoverPricingDays: 90,
  discoverVerifyDays: 180,
  howtoDays: 180,
  explainerDays: 180,
  techPolicySourceDays: 90,
  techSourceDays: 180,
};

export type DateKind =
  | 'published'
  | 'firstListed'
  | 'reviewed'
  | 'researched'
  | 'pricingChecked'
  | 'updated'
  | 'sourceChecked';

export interface FreshnessFinding {
  collection: 'discover' | 'discover-collection' | 'how-to' | 'tech' | 'explainer';
  slug: string;
  field: string;
  dateKind: DateKind;
  value: string;
  status: 'overdue' | 'missing' | 'invalid' | 'future';
  ageDays?: number;
  thresholdDays?: number;
  detail: string;
}

export interface FreshnessReport {
  asOf: string;
  thresholds: FreshnessThresholds;
  counts: {
    discoverTools: number;
    discoverCollections: number;
    howToGuides: number;
    techArticles: number;
    explainers: number;
    datesChecked: number;
    byKind: Record<DateKind, number>;
    overdue: number;
    missing: number;
    invalid: number;
    future: number;
  };
  sharedConstantDetected: boolean;
  findings: FreshnessFinding[];
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function parseStrictIsoDateUtc(raw: string | undefined): number | null {
  if (!raw || !ISO_DATE_RE.test(raw)) return null;
  const [y, m, d] = raw.split('-').map((n) => Number.parseInt(n, 10));
  const ms = Date.UTC(y, m - 1, d);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return ms;
}

function sourceThreshold(source: EditorialSource, thresholds: FreshnessThresholds, isTech: boolean): number {
  if (source.sourceType === 'official-pricing') return thresholds.discoverPricingDays;
  if (isTech && (source.sourceType === 'policy' || source.sourceType === 'release-note')) {
    return thresholds.techPolicySourceDays;
  }
  return isTech ? thresholds.techSourceDays : thresholds.discoverVerifyDays;
}

export function evaluateEditorialFreshness(input: {
  asOf: string;
  thresholds?: Partial<FreshnessThresholds>;
  discoverTools?: readonly DiscoverTool[];
  discoverCollections?: readonly DiscoverCollection[];
  howToGuides?: readonly HowToGuide[];
  techArticles?: readonly TechArticle[];
  explainers?: readonly ExplainerArticle[];
  checkSharedConstant?: boolean;
}): FreshnessReport {
  const asOfMs = parseStrictIsoDateUtc(input.asOf);
  if (asOfMs === null) {
    throw new Error(`Invalid --as-of date "${input.asOf}". Expected real calendar date YYYY-MM-DD.`);
  }

  const thresholds: FreshnessThresholds = {
    ...DEFAULT_FRESHNESS_THRESHOLDS,
    ...input.thresholds,
  };

  const discoverTools = input.discoverTools ?? DISCOVER_TOOLS;
  const discoverCollections = input.discoverCollections ?? DISCOVER_COLLECTIONS;
  const howToGuides = input.howToGuides ?? HOW_TO_GUIDES;
  const techArticles = input.techArticles ?? TECH_ARTICLES;
  const explainers = input.explainers ?? EXPLAINER_ARTICLES;

  const byKind: Record<DateKind, number> = {
    published: 0,
    firstListed: 0,
    reviewed: 0,
    researched: 0,
    pricingChecked: 0,
    updated: 0,
    sourceChecked: 0,
  };

  const findings: FreshnessFinding[] = [];
  let datesChecked = 0;

  const inspectDate = (
    collection: FreshnessFinding['collection'],
    slug: string,
    field: string,
    dateKind: DateKind,
    value: string | undefined,
    thresholdDays: number | null
  ) => {
    datesChecked += 1;
    byKind[dateKind] += 1;

    if (!value || !value.trim()) {
      findings.push({
        collection,
        slug,
        field,
        dateKind,
        value: value ?? '',
        status: 'missing',
        detail: `Missing ${dateKind} date (${field})`,
      });
      return;
    }

    const ms = parseStrictIsoDateUtc(value.trim());
    if (ms === null) {
      findings.push({
        collection,
        slug,
        field,
        dateKind,
        value,
        status: 'invalid',
        detail: `Invalid ISO calendar date "${value}" (${field})`,
      });
      return;
    }

    const ageDays = Math.floor((asOfMs - ms) / MS_PER_DAY);
    if (ageDays < 0) {
      findings.push({
        collection,
        slug,
        field,
        dateKind,
        value,
        status: 'future',
        ageDays,
        detail: `Future date "${value}" is ${Math.abs(ageDays)}d after ${input.asOf}`,
      });
      return;
    }

    if (thresholdDays !== null && ageDays > thresholdDays) {
      findings.push({
        collection,
        slug,
        field,
        dateKind,
        value,
        status: 'overdue',
        ageDays,
        thresholdDays,
        detail: `${ageDays}d old (threshold ${thresholdDays}d, last ${dateKind} ${value})`,
      });
    }
  };

  for (const tool of discoverTools) {
    inspectDate('discover', tool.slug, 'firstListedAt', 'firstListed', tool.firstListedAt, null);
    inspectDate(
      'discover',
      tool.slug,
      'lastVerifiedAt',
      'reviewed',
      tool.lastVerifiedAt,
      thresholds.discoverVerifyDays
    );
    inspectDate(
      'discover',
      tool.slug,
      'pricingCheckedAt',
      'pricingChecked',
      tool.pricingCheckedAt,
      thresholds.discoverPricingDays
    );
    tool.sources.forEach((src, i) => {
      inspectDate(
        'discover',
        tool.slug,
        `sources[${i}].checkedAt`,
        'sourceChecked',
        src.checkedAt,
        sourceThreshold(src, thresholds, false)
      );
    });
  }

  for (const col of discoverCollections) {
    inspectDate(
      'discover-collection',
      col.slug,
      'updatedAt',
      'updated',
      col.updatedAt,
      thresholds.discoverVerifyDays
    );
  }

  for (const guide of howToGuides) {
    inspectDate('how-to', guide.slug, 'publishedAt', 'published', guide.publishedAt, null);
    inspectDate('how-to', guide.slug, 'reviewedAt', 'reviewed', guide.reviewedAt, thresholds.howtoDays);
    guide.sources.forEach((src, i) => {
      inspectDate(
        'how-to',
        guide.slug,
        `sources[${i}].checkedAt`,
        'sourceChecked',
        src.checkedAt,
        thresholds.howtoDays
      );
    });
  }

  for (const art of techArticles) {
    // Published date is historical/archival; sources determine ongoing freshness.
    inspectDate('tech', art.slug, 'publishedAt', 'published', art.publishedAt, null);
    if (art.updatedAt !== undefined) {
      inspectDate('tech', art.slug, 'updatedAt', 'updated', art.updatedAt, null);
    }
    art.primarySources.forEach((src, i) => {
      inspectDate(
        'tech',
        art.slug,
        `primarySources[${i}].checkedAt`,
        'sourceChecked',
        src.checkedAt,
        sourceThreshold(src, thresholds, true)
      );
    });
    art.secondarySources.forEach((src, i) => {
      inspectDate(
        'tech',
        art.slug,
        `secondarySources[${i}].checkedAt`,
        'sourceChecked',
        src.checkedAt,
        sourceThreshold(src, thresholds, true)
      );
    });
  }

  for (const exp of explainers) {
    inspectDate('explainer', exp.slug, 'publishedAt', 'published', exp.publishedAt, null);
    inspectDate('explainer', exp.slug, 'researchDate', 'researched', exp.researchDate, null);
    inspectDate('explainer', exp.slug, 'updatedAt', 'updated', exp.updatedAt, thresholds.explainerDays);
    exp.sources.forEach((src, i) => {
      inspectDate(
        'explainer',
        exp.slug,
        `sources[${i}].checkedAt`,
        'sourceChecked',
        src.checkedAt,
        thresholds.explainerDays
      );
    });
  }

  let sharedConstantDetected = false;
  if (input.checkSharedConstant !== false) {
    const knowledgeDir = path.resolve(process.cwd(), 'src/data/knowledge');
    if (fs.existsSync(knowledgeDir)) {
      for (const file of fs.readdirSync(knowledgeDir)) {
        if (!file.endsWith('.ts')) continue;
        const content = fs.readFileSync(path.join(knowledgeDir, file), 'utf8');
        if (/\bKNOWLEDGE_VERIFIED_DATE\b/.test(content)) {
          sharedConstantDetected = true;
          break;
        }
      }
    }
  }

  return {
    asOf: input.asOf,
    thresholds,
    counts: {
      discoverTools: discoverTools.length,
      discoverCollections: discoverCollections.length,
      howToGuides: howToGuides.length,
      techArticles: techArticles.length,
      explainers: explainers.length,
      datesChecked,
      byKind,
      overdue: findings.filter((f) => f.status === 'overdue').length,
      missing: findings.filter((f) => f.status === 'missing').length,
      invalid: findings.filter((f) => f.status === 'invalid').length,
      future: findings.filter((f) => f.status === 'future').length,
    },
    sharedConstantDetected,
    findings,
  };
}

function parsePositiveIntFlag(value: string | undefined, flag: string): number {
  const parsed = Number.parseInt(value ?? '', 10);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`Invalid value for ${flag}: "${value}". Expected non-negative integer.`);
  }
  return parsed;
}

function runCli(): void {
  const args = process.argv.slice(2);
  let asOf = new Date().toISOString().slice(0, 10);
  let strict = false;
  const thresholds: Partial<FreshnessThresholds> = {};

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--strict') {
      strict = true;
    } else if (arg === '--as-of') {
      asOf = args[i + 1] ?? '';
      i += 1;
    } else if (arg === '--discover-pricing-days') {
      thresholds.discoverPricingDays = parsePositiveIntFlag(args[i + 1], arg);
      i += 1;
    } else if (arg === '--discover-verify-days') {
      thresholds.discoverVerifyDays = parsePositiveIntFlag(args[i + 1], arg);
      i += 1;
    } else if (arg === '--howto-days') {
      thresholds.howtoDays = parsePositiveIntFlag(args[i + 1], arg);
      i += 1;
    } else if (arg === '--explainer-days') {
      thresholds.explainerDays = parsePositiveIntFlag(args[i + 1], arg);
      i += 1;
    } else if (arg === '--tech-policy-source-days') {
      thresholds.techPolicySourceDays = parsePositiveIntFlag(args[i + 1], arg);
      i += 1;
    } else if (arg === '--tech-source-days') {
      thresholds.techSourceDays = parsePositiveIntFlag(args[i + 1], arg);
      i += 1;
    } else {
      throw new Error(`Unknown CLI flag: ${arg}`);
    }
  }

  const report = evaluateEditorialFreshness({ asOf, thresholds });
  const c = report.counts;
  console.log(`UVORA Editorial Freshness Report (as of ${report.asOf})`);
  console.log(
    `Thresholds: Discover pricing=${report.thresholds.discoverPricingDays}d, Discover verify=${report.thresholds.discoverVerifyDays}d, How-To=${report.thresholds.howtoDays}d, Explainers=${report.thresholds.explainerDays}d, Tech policy/release sources=${report.thresholds.techPolicySourceDays}d, Tech standards/docs sources=${report.thresholds.techSourceDays}d`
  );
  console.log(
    `Entries: ${c.discoverTools} Discover tools, ${c.discoverCollections} collections, ${c.howToGuides} How-To guides, ${c.techArticles} Tech briefings, ${c.explainers} Explainers`
  );
  console.log(
    `Dates checked: ${c.datesChecked} (published=${c.byKind.published}, firstListed=${c.byKind.firstListed}, reviewed=${c.byKind.reviewed}, researched=${c.byKind.researched}, pricingChecked=${c.byKind.pricingChecked}, updated=${c.byKind.updated}, sourceChecked=${c.byKind.sourceChecked})`
  );
  console.log(
    `Shared KNOWLEDGE_VERIFIED_DATE constant: ${report.sharedConstantDetected ? 'DETECTED (FAIL)' : 'none (independent per-entry dates)'}`
  );
  console.log(
    `Summary: overdue=${c.overdue}, missing=${c.missing}, invalid=${c.invalid}, future=${c.future}`
  );

  if (report.findings.length > 0) {
    console.log('\nFindings (first 25 shown):');
    for (const f of report.findings.slice(0, 25)) {
      console.log(`  [${f.status.toUpperCase()}] ${f.collection}/${f.slug} ${f.field} (${f.dateKind}): ${f.detail}`);
    }
    if (report.findings.length > 25) {
      console.log(`  ...and ${report.findings.length - 25} more findings.`);
    }
  }

  const hasHardError = report.sharedConstantDetected || c.missing > 0 || c.invalid > 0;
  const hasStrictError = strict && (c.overdue > 0 || c.future > 0);
  if (hasHardError || hasStrictError) {
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli();
}
