/**
 * Content & editorial integrity validator for UVORA's structured knowledge registries.
 * Checks unique slugs, valid HTTPS source URLs, ISO dates, cross-links, and zero missing required fields.
 *
 * Usage: npx tsx scripts/validate-content.ts
 */

import assert from 'node:assert/strict';
import {
  DISCOVER_TOOLS,
  EXPLAINER_ARTICLES,
  HOW_TO_GUIDES,
  TECH_ARTICLES,
} from '../src/data/knowledge';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
let checks = 0;

function ok(condition: boolean, message: string): void {
  assert.ok(condition, message);
  checks += 1;
}

function isSafeHttpsUrl(raw: string | undefined): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:';
  } catch {
    return false;
  }
}

// 1. Discover directory (30)
const discoverSlugs = new Set<string>();
for (const tool of DISCOVER_TOOLS) {
  ok(!discoverSlugs.has(tool.slug), `Duplicate Discover slug: ${tool.slug}`);
  discoverSlugs.add(tool.slug);
  ok(tool.name.trim().length > 0 && tool.tagline.trim().length > 10, `Discover ${tool.slug}: name & tagline required`);
  ok(isSafeHttpsUrl(tool.officialUrl), `Discover ${tool.slug}: officialUrl must be https://`);
  ok(ISO_DATE.test(tool.lastVerifiedAt), `Discover ${tool.slug}: valid lastVerifiedAt date required`);
  ok(Array.isArray(tool.limitations) && tool.limitations.length > 0, `Discover ${tool.slug}: honest limitations required`);
  ok(Array.isArray(tool.sources) && tool.sources.length > 0, `Discover ${tool.slug}: primary sources required`);
  for (const s of tool.sources) {
    ok(isSafeHttpsUrl(s.url), `Discover ${tool.slug}: source URL must be https:// (${s.url})`);
  }
}

// 2. How-To guides (11)
const guideSlugs = new Set<string>();
for (const g of HOW_TO_GUIDES) {
  ok(!guideSlugs.has(g.slug), `Duplicate How-To slug: ${g.slug}`);
  guideSlugs.add(g.slug);
  ok(g.title.trim().length > 5 && g.shortAnswer.trim().length > 15, `How-To ${g.slug}: title & shortAnswer required`);
  ok(Array.isArray(g.steps) && g.steps.length >= 2, `How-To ${g.slug}: at least 2 steps required`);
  ok(ISO_DATE.test(g.publishedAt), `How-To ${g.slug}: valid publishedAt required`);
  ok(ISO_DATE.test(g.reviewedAt), `How-To ${g.slug}: valid reviewedAt required`);
  for (const s of g.sources || []) {
    ok(isSafeHttpsUrl(s.url), `How-To ${g.slug}: source URL must be https:// (${s.url})`);
  }
}

// 3. Tech briefings (6)
const techSlugs = new Set<string>();
for (const a of TECH_ARTICLES) {
  ok(!techSlugs.has(a.slug), `Duplicate Tech slug: ${a.slug}`);
  techSlugs.add(a.slug);
  ok(a.headline.trim().length > 5 && a.dek.trim().length > 15, `Tech ${a.slug}: headline & dek required`);
  ok(ISO_DATE.test(a.publishedAt), `Tech ${a.slug}: valid publishedAt required`);
  ok(Array.isArray(a.confirmedFacts) && a.confirmedFacts.length > 0, `Tech ${a.slug}: confirmedFacts required`);
  ok(Array.isArray(a.whatIsUnknown), `Tech ${a.slug}: whatIsUnknown array required`);
  ok(Array.isArray(a.primarySources) && a.primarySources.length > 0, `Tech ${a.slug}: primarySources required`);
  for (const s of a.primarySources) {
    ok(isSafeHttpsUrl(s.url), `Tech ${a.slug}: primary source must be https:// (${s.url})`);
  }
  for (const s of a.secondarySources || []) {
    ok(isSafeHttpsUrl(s.url), `Tech ${a.slug}: secondary source must be https:// (${s.url})`);
  }
}

// 4. Explainers & Research (7)
const explainerSlugs = new Set<string>();
for (const e of EXPLAINER_ARTICLES) {
  ok(!explainerSlugs.has(e.slug), `Duplicate Explainer slug: ${e.slug}`);
  explainerSlugs.add(e.slug);
  ok(e.title.trim().length > 5 && e.abstract.trim().length > 20, `Explainer ${e.slug}: title & abstract required`);
  ok(ISO_DATE.test(e.publishedAt) && ISO_DATE.test(e.updatedAt), `Explainer ${e.slug}: valid dates required`);
  ok(Boolean(e.methodologyAndLimitations?.trim()), `Explainer ${e.slug}: methodologyAndLimitations required`);
  ok(Array.isArray(e.sources) && e.sources.length > 0, `Explainer ${e.slug}: sources required`);
  for (const s of e.sources) {
    ok(isSafeHttpsUrl(s.url), `Explainer ${e.slug}: source URL must be https:// (${s.url})`);
  }
}

// 5. Cross-link integrity
for (const g of HOW_TO_GUIDES) {
  for (const slug of g.relatedDiscoverSlugs || []) {
    ok(discoverSlugs.has(slug), `How-To ${g.slug} references missing Discover slug: ${slug}`);
  }
  for (const slug of g.relatedGuideSlugs || []) {
    ok(guideSlugs.has(slug), `How-To ${g.slug} references missing Guide slug: ${slug}`);
  }
  for (const slug of g.relatedExplainerSlugs || []) {
    ok(explainerSlugs.has(slug), `How-To ${g.slug} references missing Explainer slug: ${slug}`);
  }
}

console.log(
  `Content integrity passed: ${checks} checks across ${DISCOVER_TOOLS.length} Discover, ${HOW_TO_GUIDES.length} How-To, ${TECH_ARTICLES.length} Tech, and ${EXPLAINER_ARTICLES.length} Explainer entries.`
);
