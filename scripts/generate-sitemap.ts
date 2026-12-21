/**
 * Deterministic sitemap generator for UVORA.
 * Emits ONLY canonical, indexable URLs and includes <lastmod> ONLY where genuine
 * publication, review, or verification dates exist in the source registries.
 *
 * Usage: npx tsx scripts/generate-sitemap.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  DISCOVER_TOOLS,
  EXPLAINER_ARTICLES,
  HOW_TO_GUIDES,
  TECH_ARTICLES,
} from '../src/data/knowledge';
import { ACTIVE_FILE_STUDIO_PRODUCTS } from '../src/lib/files/core/capabilityRegistry';
import { SITE_ORIGIN } from '../src/lib/seo/routeMetadata';

interface SitemapEntry {
  loc: string;
  lastmod?: string;
}

const VALID_ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function pushEntry(list: SitemapEntry[], routePath: string, lastmod?: string) {
  const normalized = routePath.startsWith('/') ? routePath : `/${routePath}`;
  list.push({
    loc: `${SITE_ORIGIN}${normalized}`,
    lastmod: lastmod && VALID_ISO_DATE.test(lastmod) ? lastmod : undefined,
  });
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function buildSitemapEntries(): SitemapEntry[] {
  const entries: SitemapEntry[] = [];

  // Core indexable pages (lastmod omitted where no tracked edit date is stored).
  const coreRoutes: string[] = [
    '/',
    '/files',
    '/files/tools',
    '/discover',
    '/how-to',
    '/tech',
    '/explainers',
    '/about',
    '/help',
    '/contact',
    '/whats-new',
    '/privacy',
    '/terms',
    '/copyright',
    '/editorial-policy',
    '/corrections',
  ];
  for (const r of coreRoutes) {
    pushEntry(entries, r);
  }

  // 17 active File Studio tools.
  for (const tool of ACTIVE_FILE_STUDIO_PRODUCTS) {
    pushEntry(entries, tool.routePath);
  }

  // Discover product profiles (genuine lastVerifiedAt).
  for (const item of DISCOVER_TOOLS) {
    pushEntry(entries, `/discover/${item.slug}`, item.lastVerifiedAt);
  }

  // How-To guides (genuine reviewedAt/publishedAt).
  for (const guide of HOW_TO_GUIDES) {
    pushEntry(entries, `/how-to/${guide.slug}`, guide.reviewedAt || guide.publishedAt);
  }

  // Tech briefings (genuine updatedAt/publishedAt).
  for (const article of TECH_ARTICLES) {
    pushEntry(entries, `/tech/${article.slug}`, article.updatedAt || article.publishedAt);
  }

  // Explainers & Research (genuine updatedAt/publishedAt).
  for (const exp of EXPLAINER_ARTICLES) {
    pushEntry(entries, `/explainers/${exp.slug}`, exp.updatedAt || exp.publishedAt);
  }

  // Deduplicate by loc while preserving order.
  const seen = new Set<string>();
  return entries.filter((entry) => {
    if (seen.has(entry.loc)) return false;
    seen.add(entry.loc);
    return true;
  });
}

export function renderSitemapXml(entries: SitemapEntry[]): string {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ];

  for (const entry of entries) {
    if (entry.lastmod) {
      lines.push(
        `  <url><loc>${escapeXml(entry.loc)}</loc><lastmod>${escapeXml(entry.lastmod)}</lastmod></url>`
      );
    } else {
      lines.push(`  <url><loc>${escapeXml(entry.loc)}</loc></url>`);
    }
  }

  lines.push('</urlset>', '');
  return lines.join('\n');
}

const isCli =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]).endsWith(path.join('scripts', 'generate-sitemap.ts'));

if (isCli) {
  const entries = buildSitemapEntries();
  const xml = renderSitemapXml(entries);
  const outPath = path.resolve(process.cwd(), 'public/sitemap.xml');
  fs.writeFileSync(outPath, xml, 'utf8');
  console.log(`Generated ${outPath} with ${entries.length} canonical indexable URLs.`);
}
