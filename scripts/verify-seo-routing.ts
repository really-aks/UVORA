/**
 * Verification suite for UVORA Stage 6 Steps 2–4:
 * - /corrections duplicate content fix & sitemap canonical hygiene
 * - public/_redirects Cloudflare Pages 301 syntax, query safety, and loop freedom
 * - functions/lib/routeManifest.ts exact parity with src/ route & content registries
 * - functions/_middleware.ts HTTP 200 / 301 / 404 handling, /api/* bypass, /admin headers, HEAD support
 * - Stage 6 Step 1 JSON-LD deduplication ID preservation in index.html
 *
 * Usage: npx tsx scripts/verify-seo-routing.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { handlePagesMiddlewareRequest } from '../functions/_middleware';
import {
  DISCOVER_SLUGS,
  EXACT_APP_ROUTES,
  EXPLAINER_SLUGS,
  GOOGLE_SITE_VERIFICATION_CONTENT,
  GOOGLE_SITE_VERIFICATION_PATH,
  HOW_TO_SLUGS,
  LEGACY_REDIRECTS,
  TECH_SLUGS,
  isGoogleSiteVerificationPath,
  isKnownAppRoute,
  resolveLegacyRedirect,
} from '../functions/lib/routeManifest';
import { PLATFORM_ENTRIES } from '../src/data/entries';
import {
  DISCOVER_TOOLS,
  EXPLAINER_ARTICLES,
  HOW_TO_GUIDES,
  TECH_ARTICLES,
} from '../src/data/knowledge';
import { ACTIVE_FILE_STUDIO_PRODUCTS } from '../src/lib/files/core/capabilityRegistry';
import { SITE_ORIGIN, resolveRouteMetadata } from '../src/lib/seo/routeMetadata';

const ROOT = process.cwd();
let passed = 0;

function check(cond: boolean, msg: string): void {
  assert.ok(cond, msg);
  passed += 1;
}

async function run(): Promise<void> {
  // 1. Stage 6 Step 1 preservation
  const indexHtml = fs.readFileSync(path.resolve(ROOT, 'index.html'), 'utf8');
  const jsonLdTags = [...indexHtml.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>/gi)];
  check(
    jsonLdTags.length === 1 && jsonLdTags[0][0].includes('id="uvora-jsonld"'),
    'Stage 6 Step 1 intact: index.html has exactly 1 application/ld+json script with id="uvora-jsonld"'
  );

  // 2. public/_redirects syntax, status codes, no catch-all, no loops
  const redirectsPath = path.resolve(ROOT, 'public/_redirects');
  check(fs.existsSync(redirectsPath), 'public/_redirects exists');
  const redirectsRaw = fs.readFileSync(redirectsPath, 'utf8');
  const ruleLines = redirectsRaw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
  const redirectMap = new Map<string, { target: string; status: string }>();
  for (const line of ruleLines) {
    const parts = line.split(/\s+/);
    check(parts.length === 3, `_redirects line has 3 columns: "${line}"`);
    const [src, target, status] = parts;
    check(status === '301', `_redirects uses permanent 301 for "${src}" (got ${status})`);
    check(!src.includes('*') && src !== '/*', `_redirects has no wildcard/catch-all source: "${src}"`);
    check(target.startsWith('/') && !target.startsWith('//'), `_redirects target is safe relative path: "${target}"`);
    check(!redirectMap.has(src), `_redirects has no duplicate source rule: "${src}"`);
    redirectMap.set(src, { target, status });
  }
  const expectedRedirects: Array<[string, string]> = [
    ['/corrections', '/editorial-policy#corrections'],
    ['/corrections/', '/editorial-policy#corrections'],
    ['/explore', '/explainers'],
    ['/explore/', '/explainers'],
    ['/spaces/tools', '/files/tools'],
    ['/spaces/tools/', '/files/tools'],
    ['/legal/privacy', '/privacy'],
    ['/legal/privacy/', '/privacy'],
    ['/legal/terms', '/terms'],
    ['/legal/terms/', '/terms'],
    ['/about/editorial-policy', '/editorial-policy'],
    ['/about/editorial-policy/', '/editorial-policy'],
  ];
  for (const [src, target] of expectedRedirects) {
    const entry = redirectMap.get(src);
    check(entry?.target === target && entry?.status === '301', `_redirects maps ${src} -> ${target} (301)`);
    const targetPathOnly = target.split('#')[0];
    check(!redirectMap.has(targetPathOnly), `_redirects has no chain/loop from target "${targetPathOnly}"`);
  }

  // 3. public/sitemap.xml & robots.txt hygiene
  const sitemapXml = fs.readFileSync(path.resolve(ROOT, 'public/sitemap.xml'), 'utf8');
  const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  check(locs.length === 86, `sitemap.xml has exactly 86 canonical indexable URLs (got ${locs.length})`);
  check(new Set(locs).size === locs.length, 'sitemap.xml has zero duplicate URLs');
  for (const alias of Object.keys(LEGACY_REDIRECTS)) {
    check(!locs.includes(`${SITE_ORIGIN}${alias}`), `sitemap.xml excludes redirecting alias ${alias}`);
  }
  for (const loc of locs) {
    const routePath = loc.slice(SITE_ORIGIN.length);
    const meta = resolveRouteMetadata(routePath, '');
    check(meta.indexable && meta.robots === 'index, follow', `sitemap URL ${routePath} is index, follow`);
    check(meta.canonicalPath === routePath, `sitemap URL ${routePath} is self-canonical`);
    check(isKnownAppRoute(routePath), `sitemap URL ${routePath} is recognized as HTTP 200 route by middleware`);
  }
  const robotsTxt = fs.readFileSync(path.resolve(ROOT, 'public/robots.txt'), 'utf8');
  check(
    robotsTxt.includes('Sitemap: https://uvora.pages.dev/sitemap.xml') &&
      robotsTxt.includes('Disallow: /api/') &&
      robotsTxt.includes('Disallow: /admin'),
    'robots.txt remains intact'
  );

  // 4. Route manifest parity with source registries
  for (const tool of ACTIVE_FILE_STUDIO_PRODUCTS) {
    check(EXACT_APP_ROUTES.has(tool.routePath), `routeManifest includes File Studio tool ${tool.routePath}`);
  }
  check(DISCOVER_SLUGS.size === DISCOVER_TOOLS.length, `routeManifest Discover slug count matches (${DISCOVER_TOOLS.length})`);
  for (const item of DISCOVER_TOOLS) {
    check(DISCOVER_SLUGS.has(item.slug), `routeManifest includes /discover/${item.slug}`);
  }
  check(HOW_TO_SLUGS.size === HOW_TO_GUIDES.length, `routeManifest How-To slug count matches (${HOW_TO_GUIDES.length})`);
  for (const item of HOW_TO_GUIDES) {
    check(HOW_TO_SLUGS.has(item.slug), `routeManifest includes /how-to/${item.slug}`);
  }
  check(TECH_SLUGS.size === TECH_ARTICLES.length, `routeManifest Tech slug count matches (${TECH_ARTICLES.length})`);
  for (const item of TECH_ARTICLES) {
    check(TECH_SLUGS.has(item.slug), `routeManifest includes /tech/${item.slug}`);
  }
  check(EXPLAINER_SLUGS.size === EXPLAINER_ARTICLES.length, `routeManifest Explainer slug count matches (${EXPLAINER_ARTICLES.length})`);
  for (const item of EXPLAINER_ARTICLES) {
    check(EXPLAINER_SLUGS.has(item.slug), `routeManifest includes /explainers/${item.slug}`);
  }
  for (const entry of PLATFORM_ENTRIES) {
    check(
      EXACT_APP_ROUTES.has(`/spaces/${entry.spaceId}/${entry.slug}`),
      `routeManifest includes /spaces/${entry.spaceId}/${entry.slug}`
    );
    check(
      EXACT_APP_ROUTES.has(`/spaces/${entry.spaceId}/${entry.id}`),
      `routeManifest includes /spaces/${entry.spaceId}/${entry.id}`
    );
  }
  check(
    resolveLegacyRedirect('/corrections', '?utm_source=test') === '/editorial-policy?utm_source=test#corrections',
    'resolveLegacyRedirect places preserved query string before #corrections fragment'
  );
  check(
    resolveLegacyRedirect('/LEGAL/PRIVACY/', '?ref=doc') === '/privacy?ref=doc',
    'resolveLegacyRedirect normalizes case and trailing slash while preserving query string'
  );
  check(
    resolveLegacyRedirect('/editorial-policy', '') === null,
    'resolveLegacyRedirect does not redirect canonical /editorial-policy'
  );

  // 5. Middleware HTTP response verification (local Pages Function handler)
  const spaShellHtml = '<!doctype html><html><head><title>UVORA</title></head><body><div id="root"></div></body></html>';
  const makeEnv = () => ({
    ASSETS: {
      async fetch(input: Request | URL | string) {
        const u = new URL(typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url);
        if (u.pathname === '/index.html') {
          return new Response(spaShellHtml, {
            status: 200,
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
              'Content-Security-Policy': "default-src 'self'",
              'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
              'X-Frame-Options': 'SAMEORIGIN',
              'X-Content-Type-Options': 'nosniff',
            },
          });
        }
        return new Response('Missing', { status: 404 });
      },
    },
  });

  const invoke = async (
    rawUrl: string,
    opts: { method?: string; nextStatus?: number; nextContentType?: string; nextBody?: string } = {}
  ) => {
    let nextCalled = false;
    const res = await handlePagesMiddlewareRequest({
      request: new Request(rawUrl, { method: opts.method ?? 'GET' }),
      env: makeEnv(),
      next: async () => {
        nextCalled = true;
        return new Response(opts.nextBody ?? spaShellHtml, {
          status: opts.nextStatus ?? 200,
          headers: {
            'Content-Type': opts.nextContentType ?? 'text/html; charset=utf-8',
            'X-Test-Next': '1',
          },
        });
      },
    });
    return { res, nextCalled };
  };

  // Valid routes return 200 via context.next()
  for (const okPath of [
    '/',
    '/files',
    '/files/tools',
    '/editorial-policy',
    '/privacy',
    '/terms',
    '/copyright',
    '/admin',
    '/admin/submissions/sub_12345',
    '/library/collections/my-collection-1',
    '/settings/privacy',
    '/spaces/tools/pdf-viewer',
    '/discover/claude',
    '/how-to/merge-and-split-pdfs-locally',
    '/tech/browser-local-file-tools-web-platform',
    '/explainers/local-vs-cloud-file-processing',
  ]) {
    const { res, nextCalled } = await invoke(`${SITE_ORIGIN}${okPath}`);
    check(res.status === 200 && nextCalled, `Middleware returns 200 via next() for valid route ${okPath}`);
  }

  // Legacy redirects return 301 with preserved query strings & no next() call
  for (const [src, expectedLoc] of [
    ['/corrections', '/editorial-policy#corrections'],
    ['/corrections/?ref=nav', '/editorial-policy?ref=nav#corrections'],
    ['/explore', '/explainers'],
    ['/explore?q=ai', '/explainers?q=ai'],
    ['/spaces/tools', '/files/tools'],
    ['/spaces/tools/', '/files/tools'],
    ['/legal/privacy', '/privacy'],
    ['/legal/privacy?lang=en', '/privacy?lang=en'],
    ['/legal/terms', '/terms'],
    ['/about/editorial-policy', '/editorial-policy'],
  ] as const) {
    const { res, nextCalled } = await invoke(`${SITE_ORIGIN}${src}`);
    check(
      res.status === 301 && res.headers.get('location') === expectedLoc && !nextCalled,
      `Middleware returns 301 -> ${expectedLoc} for ${src}`
    );
  }

  // Unknown routes return genuine HTTP 404 with SPA HTML & security/noindex headers
  for (const missingPath of [
    '/this-route-does-not-exist',
    '/discover/unknown-software-slug',
    '/how-to/unknown-guide-slug',
    '/tech/unknown-briefing-slug',
    '/explainers/unknown-explainer-slug',
    '/spaces/tools/unknown-tool-slug',
    '/spaces/education/unknown-entry',
    '/foo/bar/baz',
  ]) {
    const { res, nextCalled } = await invoke(`${SITE_ORIGIN}${missingPath}`);
    const body = await res.text();
    check(
      res.status === 404 &&
        !nextCalled &&
        res.headers.get('content-type')?.includes('text/html') === true &&
        res.headers.get('x-robots-tag') === 'noindex, nofollow' &&
        res.headers.get('cache-control') === 'no-store' &&
        res.headers.get('content-security-policy') === "default-src 'self'" &&
        res.headers.get('strict-transport-security')?.includes('max-age=31536000') === true &&
        body.includes('<div id="root"></div>'),
      `Middleware returns HTTP 404 + SPA shell + noindex + security headers for ${missingPath}`
    );
  }

  // HEAD request on 404 omits body
  const head404 = await invoke(`${SITE_ORIGIN}/definitely-missing`, { method: 'HEAD' });
  check(
    head404.res.status === 404 && (await head404.res.text()) === '',
    'Middleware HEAD 404 returns empty body with status 404'
  );

  // Unknown /admin/* path returns 404 with strict private admin headers
  const admin404 = await invoke(`${SITE_ORIGIN}/admin/nonexistent-panel`);
  check(
    admin404.res.status === 404 &&
      admin404.res.headers.get('cache-control') === 'no-store, private' &&
      admin404.res.headers.get('pragma') === 'no-cache' &&
      admin404.res.headers.get('referrer-policy') === 'same-origin' &&
      admin404.res.headers.get('x-robots-tag') === 'noindex, nofollow',
    'Middleware returns HTTP 404 with strict private/no-store/same-origin headers on unknown /admin/*'
  );

  // /api/* always passes straight through untouched (even unknown API paths & POST)
  const apiGet = await invoke(`${SITE_ORIGIN}/api/unknown-endpoint`, {
    nextStatus: 404,
    nextContentType: 'application/json',
    nextBody: '{"ok":false,"code":"NOT_FOUND"}',
  });
  check(
    apiGet.nextCalled && apiGet.res.status === 404 && apiGet.res.headers.get('content-type') === 'application/json',
    'Middleware passes /api/* GET untouched to API catch-all'
  );
  const apiPost = await invoke(`${SITE_ORIGIN}/api/contact`, { method: 'POST', nextStatus: 422, nextContentType: 'application/json', nextBody: '{}' });
  check(apiPost.nextCalled && apiPost.res.status === 422, 'Middleware passes /api/* POST untouched');

  // Missing static asset masked by SPA HTML fallback returns genuine non-HTML 404
  const missingJs = await invoke(`${SITE_ORIGIN}/assets/nonexistent-chunk.js`, {
    nextStatus: 200,
    nextContentType: 'text/html; charset=utf-8',
    nextBody: spaShellHtml,
  });
  check(
    missingJs.res.status === 404 &&
      missingJs.res.headers.get('content-type')?.includes('text/plain') === true &&
      missingJs.res.headers.get('x-robots-tag') === 'noindex, nofollow',
    'Middleware turns SPA HTML fallback on missing /assets/*.js into real non-HTML 404'
  );

  // Existing static asset passes through cleanly
  const realJs = await invoke(`${SITE_ORIGIN}/assets/app.js`, {
    nextStatus: 200,
    nextContentType: 'application/javascript; charset=utf-8',
    nextBody: 'console.log(1);',
  });
  check(realJs.res.status === 200 && realJs.res.headers.get('x-test-next') === '1', 'Middleware serves real static assets cleanly');

  // Google Search Console HTML verification exact-path allowlist & regression checks
  check(
    isGoogleSiteVerificationPath(GOOGLE_SITE_VERIFICATION_PATH) === true,
    'isGoogleSiteVerificationPath accepts exact verification path'
  );
  for (const rejectedHtmlPath of [
    '/other.html',
    '/google7c6e43b8b93d01f1.html/',
    '/GOOGLE7C6E43B8B93D01F1.HTML',
    '/sub/google7c6e43b8b93d01f1.html',
  ]) {
    check(
      isGoogleSiteVerificationPath(rejectedHtmlPath) === false,
      `isGoogleSiteVerificationPath rejects non-exact HTML path ${rejectedHtmlPath}`
    );
  }
  const verifyPublicPath = path.resolve(ROOT, 'public/google7c6e43b8b93d01f1.html');
  check(fs.existsSync(verifyPublicPath), 'public/google7c6e43b8b93d01f1.html exists');
  const verifyPublicBuf = fs.readFileSync(verifyPublicPath);
  check(
    verifyPublicBuf.length === 53 && verifyPublicBuf.toString('utf8') === GOOGLE_SITE_VERIFICATION_CONTENT,
    'public/google7c6e43b8b93d01f1.html has exact 53-byte verification content'
  );
  let gscGetNextCalled = false;
  const gscGet = await handlePagesMiddlewareRequest({
    request: new Request(`${SITE_ORIGIN}${GOOGLE_SITE_VERIFICATION_PATH}`, { method: 'GET' }),
    env: makeEnv(),
    next: async () => {
      gscGetNextCalled = true;
      return new Response(null, {
        status: 308,
        headers: { Location: '/google7c6e43b8b93d01f1' },
      });
    },
  });
  const gscBody = await gscGet.text();
  check(
    !gscGetNextCalled &&
      gscGet.status === 200 &&
      Buffer.byteLength(gscBody, 'utf8') === 53 &&
      gscBody === GOOGLE_SITE_VERIFICATION_CONTENT &&
      gscGet.headers.get('content-type') === 'text/plain; charset=utf-8' &&
      gscGet.headers.get('location') === null &&
      gscGet.headers.get('x-robots-tag') === null &&
      gscGet.headers.get('x-content-type-options') === 'nosniff' &&
      gscGet.headers.get('strict-transport-security')?.includes('max-age=31536000') === true,
    'Middleware serves GET /google7c6e43b8b93d01f1.html directly as HTTP 200 with exact 53-byte text/plain content, security headers, no redirect, and no X-Robots-Tag'
  );
  let gscHeadNextCalled = false;
  const gscHead = await handlePagesMiddlewareRequest({
    request: new Request(`${SITE_ORIGIN}${GOOGLE_SITE_VERIFICATION_PATH}`, { method: 'HEAD' }),
    env: makeEnv(),
    next: async () => {
      gscHeadNextCalled = true;
      return new Response(null, {
        status: 308,
        headers: { Location: '/google7c6e43b8b93d01f1' },
      });
    },
  });
  check(
    !gscHeadNextCalled &&
      gscHead.status === 200 &&
      (await gscHead.text()) === '' &&
      gscHead.headers.get('content-type') === 'text/plain; charset=utf-8' &&
      gscHead.headers.get('location') === null &&
      gscHead.headers.get('x-robots-tag') === null &&
      gscHead.headers.get('x-content-type-options') === 'nosniff' &&
      gscHead.headers.get('strict-transport-security')?.includes('max-age=31536000') === true,
    'Middleware serves HEAD /google7c6e43b8b93d01f1.html directly as HTTP 200 with empty body, matching headers, no redirect, and no X-Robots-Tag'
  );
  for (const unknownHtmlPath of ['/arbitrary-file.html', '/google7c6e43b8b93d01f1.html/', '/sub/google7c6e43b8b93d01f1.html']) {
    const unknownHtml = await invoke(`${SITE_ORIGIN}${unknownHtmlPath}`);
    check(
      unknownHtml.res.status === 404 &&
        unknownHtml.res.headers.get('x-robots-tag') === 'noindex, nofollow',
      `Middleware still returns HTTP 404 + noindex for unknown HTML path ${unknownHtmlPath}`
    );
  }

  console.log(`SEO ROUTING VERIFICATION SUITE PASSED: ${passed} assertions verified.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
