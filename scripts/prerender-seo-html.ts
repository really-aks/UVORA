/**
 * Build-time SEO HTML prerenderer for UVORA on Cloudflare Pages.
 *
 * Reads the compiled dist/index.html template (preserving exact hashed Vite asset tags)
 * and writes route-specific HTML files directly from src/lib/seo/routeMetadata.ts:
 * - All 86 canonical indexable URLs (dist/index.html + 85 dist/<route>.html files)
 * - Known static non-indexable utility/private routes so raw HTTP HTML never leaks
 *   homepage "index, follow" or homepage canonical URLs to non-JS crawlers.
 *
 * Redirect aliases (/corrections, /explore, /spaces/tools, /legal/privacy, /legal/terms,
 * /about/editorial-policy) are intentionally NOT prerendered so 301 rules always fire cleanly.
 *
 * Usage: npx tsx scripts/prerender-seo-html.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import { buildSitemapEntries } from './generate-sitemap';
import {
  DEFAULT_OG_IMAGE_HEIGHT,
  DEFAULT_OG_IMAGE_WIDTH,
  SITE_ORIGIN,
  resolveRouteMetadata,
} from '../src/lib/seo/routeMetadata';
import { replaceSeoHeadBlock } from '../functions/lib/seoHeadRenderer';
import { injectSemanticRootHtml, resolveSemanticRouteContent } from './prerender-content';

const ROOT = process.cwd();
const DIST_DIR = path.resolve(ROOT, 'dist');
const INDEX_TEMPLATE_PATH = path.join(DIST_DIR, 'index.html');

const STATIC_NOINDEX_ROUTES: readonly string[] = [
  '/more',
  '/feedback',
  '/search',
  '/library',
  '/settings',
  '/settings/appearance',
  '/settings/personalisation',
  '/settings/accessibility',
  '/settings/search',
  '/settings/privacy',
  '/admin',
  '/spaces',
  '/spaces/education',
  '/spaces/technology',
  '/spaces/explore',
  '/spaces/answers',
  '/spaces/resources',
];

function routeToOutputFile(routePath: string): string {
  if (routePath === '/') return path.join(DIST_DIR, 'index.html');
  const clean = routePath.replace(/^\/+/, '').replace(/\/+$/, '');
  return path.join(DIST_DIR, `${clean}.html`);
}

function writeRouteHtml(
  templateHtml: string,
  routePath: string,
  includeSemanticContent: boolean
): string {
  const meta = resolveRouteMetadata(routePath, '');
  const fullUrl = `${SITE_ORIGIN}${meta.canonicalPath}`;
  let rendered = replaceSeoHeadBlock(templateHtml, {
    title: meta.title,
    description: meta.description,
    canonicalUrl: fullUrl,
    robots: meta.robots,
    ogType: meta.ogType,
    ogImage: meta.ogImage,
    ogImageType: meta.ogImageType,
    ogImageWidth: DEFAULT_OG_IMAGE_WIDTH,
    ogImageHeight: DEFAULT_OG_IMAGE_HEIGHT,
    ogImageAlt: meta.ogImageAlt,
    publishedTime: meta.publishedTime,
    modifiedTime: meta.modifiedTime,
    jsonLd: meta.jsonLd,
  });

  if (includeSemanticContent) {
    const content = resolveSemanticRouteContent(routePath);
    if (!content) {
      throw new Error(`Missing semantic prerender content for canonical route: ${routePath}`);
    }
    rendered = injectSemanticRootHtml(rendered, content);
  }

  const outPath = routeToOutputFile(routePath);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, rendered, 'utf8');
  return outPath;
}

export function prerenderAllRoutes(): { indexableCount: number; noindexCount: number } {
  if (!fs.existsSync(INDEX_TEMPLATE_PATH)) {
    throw new Error(`Missing ${INDEX_TEMPLATE_PATH}. Run "vite build" first.`);
  }
  const templateHtml = fs.readFileSync(INDEX_TEMPLATE_PATH, 'utf8');

  const canonicalRoutes = buildSitemapEntries().map((entry) => {
    if (!entry.loc.startsWith(SITE_ORIGIN)) {
      throw new Error(`Unexpected origin in sitemap entry: ${entry.loc}`);
    }
    return entry.loc.slice(SITE_ORIGIN.length) || '/';
  });

  // Render homepage last or from original template buffer (templateHtml is immutable in memory).
  let indexableCount = 0;
  for (const routePath of canonicalRoutes) {
    writeRouteHtml(templateHtml, routePath, true);
    indexableCount += 1;
  }

  let noindexCount = 0;
  for (const routePath of STATIC_NOINDEX_ROUTES) {
    writeRouteHtml(templateHtml, routePath, false);
    noindexCount += 1;
  }

  return { indexableCount, noindexCount };
}

const isCli =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]).endsWith(path.join('scripts', 'prerender-seo-html.ts'));

if (isCli) {
  const { indexableCount, noindexCount } = prerenderAllRoutes();
  console.log(
    `Prerendered SEO HTML metadata: ${indexableCount} canonical indexable routes + ${noindexCount} static noindex routes.`
  );
}
