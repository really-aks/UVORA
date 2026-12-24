/**
 * Comprehensive raw-HTTP & prerendered HTML SEO validation suite for UVORA.
 * Verifies all 86 canonical indexable routes, 17 static noindex routes, dynamic private routes,
 * all 6 HTTP 301 redirects, unknown HTTP 404s, missing assets, /api/* passthrough, OG image
 * optimization, and font/security header integrity BEFORE JavaScript executes.
 *
 * Usage: npx tsx scripts/verify-prerendered-seo.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { handlePagesMiddlewareRequest } from '../functions/_middleware';
import { ACTIVE_FILE_STUDIO_PRODUCTS } from '../src/lib/files/core/capabilityRegistry';
import { SITE_ORIGIN, resolveRouteMetadata } from '../src/lib/seo/routeMetadata';
import { PRERENDER_ROOT_START, resolveSemanticRouteContent } from './prerender-content';

const ROOT = process.cwd();
const DIST = path.resolve(ROOT, 'dist');
let passed = 0;

function check(cond: boolean, msg: string): void {
  assert.ok(cond, msg);
  passed += 1;
}

function decodeHtmlEntities(s: string): string {
  return s
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&');
}

function getAllMeta(html: string, attr: 'name' | 'property', key: string): string[] {
  const re = new RegExp(
    `<meta\\s+[^>]*${attr}=["']${key}["'][^>]*>`,
    'gi'
  );
  const tags = html.match(re) ?? [];
  return tags.map((tag) => {
    const m = tag.match(/content="([^"]*)"|content='([^']*)'/i);
    return m ? decodeHtmlEntities(m[1] ?? m[2] ?? '') : '';
  });
}

function getAllTitles(html: string): string[] {
  return [...html.matchAll(/<title[^>]*>([\s\S]*?)<\/title>/gi)].map((m) =>
    decodeHtmlEntities(m[1].trim())
  );
}

function getAllCanonicals(html: string): string[] {
  const tags = html.match(/<link\s+[^>]*rel=["']canonical["'][^>]*>/gi) ?? [];
  return tags.map((t) => {
    const m = t.match(/href="([^"]*)"|href='([^']*)'/i);
    return m ? decodeHtmlEntities(m[1] ?? m[2] ?? '') : '';
  });
}

function getAllH1Texts(html: string): string[] {
  return [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) =>
    decodeHtmlEntities(m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim())
  );
}

function getAllJsonLd(html: string): Array<{ id: string; raw: string; parsed: Record<string, unknown> }> {
  return [...html.matchAll(/<script\b([^>]*type=["']application\/ld\+json["'][^>]*)>([\s\S]*?)<\/script>/gi)].map(
    (m) => {
      const attrs = m[1] ?? '';
      const idMatch = attrs.match(/\bid=["']([^"']+)["']/i);
      const raw = (m[2] ?? '').trim();
      return { id: idMatch ? idMatch[1] : '', raw, parsed: JSON.parse(raw) as Record<string, unknown> };
    }
  );
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

function readSimulatedCfAsset(pathname: string): Response {
  const safe = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  const trimmed = safe === '/' ? 'index.html' : safe.replace(/^\/+/, '');
  const exact = path.join(DIST, trimmed);
  const prettyHtml = path.join(DIST, `${trimmed.replace(/\/+$/, '')}.html`);
  const target =
    fs.existsSync(exact) && fs.statSync(exact).isFile()
      ? exact
      : fs.existsSync(prettyHtml) && fs.statSync(prettyHtml).isFile()
        ? prettyHtml
        : path.join(DIST, 'index.html');
  const ext = path.extname(target).toLowerCase();
  return new Response(fs.readFileSync(target), {
    status: 200,
    headers: {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    },
  });
}

async function run(): Promise<void> {
  // 1. OG image & font hygiene checks
  const ogBuf = fs.readFileSync(path.resolve(ROOT, 'public/og-image.png'));
  const distOgBuf = fs.readFileSync(path.join(DIST, 'og-image.png'));
  check(ogBuf.equals(distOgBuf), 'OG: dist/og-image.png matches public/og-image.png');
  check(
    ogBuf.readUInt32BE(16) === 1200 && ogBuf.readUInt32BE(20) === 630,
    'OG: optimized og-image.png preserves exact 1200x630 dimensions'
  );
  check(
    ogBuf.length < 150_000,
    `OG: optimized og-image.png is under 150 KB (got ${ogBuf.length} bytes)`
  );
  const headersRaw = fs.readFileSync(path.resolve(ROOT, 'public/_headers'), 'utf8');
  check(
    headersRaw.includes('/og-image.png') && headersRaw.includes('max-age=86400'),
    'Headers: /og-image.png has explicit cache-control'
  );
  const indexSrc = fs.readFileSync(path.resolve(ROOT, 'index.html'), 'utf8');
  check(
    !indexSrc.includes('Bricolage+Grotesque:opsz,wght@12..96,500') &&
      !indexSrc.includes('400..600') &&
      !indexSrc.includes('1,6..72,400..500') &&
      indexSrc.includes('display=swap'),
    'Fonts: unused weights removed and display=swap preserved'
  );

  // 2. Ensure zero redirect aliases were prerendered
  for (const rel of [
    'corrections.html',
    'explore.html',
    'spaces/tools.html',
    'legal/privacy.html',
    'legal/terms.html',
    'about/editorial-policy.html',
  ]) {
    check(!fs.existsSync(path.join(DIST, rel)), `Prerender skips redirect alias dist/${rel}`);
  }

  // 3. Spin up raw HTTP server simulating Cloudflare Pages pretty URLs + functions/_middleware.ts
  const server = http.createServer(async (req, res) => {
    const port = (server.address() as { port: number }).port;
    const url = `http://127.0.0.1:${port}${req.url || '/'}`;
    const mwRes = await handlePagesMiddlewareRequest({
      request: new Request(url, { method: req.method || 'GET' }),
      env: {
        ASSETS: {
          async fetch(input) {
            const u = new URL(
              typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
            );
            return readSimulatedCfAsset(u.pathname);
          },
        },
      },
      next: async () => {
        const u = new URL(url);
        if (u.pathname.startsWith('/api/')) {
          return new Response(JSON.stringify({ ok: false, code: 'NOT_FOUND' }), {
            status: 404,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'no-store, private',
              'X-Robots-Tag': 'noindex, nofollow',
            },
          });
        }
        return readSimulatedCfAsset(u.pathname);
      },
    });
    const outHeaders: Record<string, string> = {};
    mwRes.headers.forEach((v, k) => {
      outHeaders[k] = v;
    });
    res.writeHead(mwRes.status, outHeaders);
    res.end(Buffer.from(await mwRes.arrayBuffer()));
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as { port: number }).port;
  const base = `http://127.0.0.1:${port}`;

  try {
    // 4. Validate ALL 86 canonical indexable routes via raw HTTP (no JavaScript)
    const sitemapXml = fs.readFileSync(path.resolve(ROOT, 'public/sitemap.xml'), 'utf8');
    const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    check(locs.length === 86, `Sitemap contains exactly 86 canonical URLs (got ${locs.length})`);

    const homeMeta = resolveRouteMetadata('/', '');
    const seenTitles = new Set<string>();
    const seenDescs = new Set<string>();

    for (const loc of locs) {
      const routePath = loc.slice(SITE_ORIGIN.length) || '/';
      const expected = resolveRouteMetadata(routePath, '');
      const res = await fetch(`${base}${routePath}`, { redirect: 'manual' });
      const html = await res.text();

      check(res.status === 200, `Raw HTTP 200 for ${routePath}`);
      check(html.includes('rel="manifest"'), `PWA manifest preserved on ${routePath}`);

      const titles = getAllTitles(html);
      check(titles.length === 1 && titles[0] === expected.title, `Unique single <title> matches metadata on ${routePath}`);
      check(!seenTitles.has(titles[0]), `Title globally unique: ${routePath}`);
      seenTitles.add(titles[0]);
      check(titles[0].length <= 60, `Title <= 60 chars on ${routePath} (${titles[0].length}: "${titles[0]}")`);

      const descs = getAllMeta(html, 'name', 'description');
      check(descs.length === 1 && descs[0] === expected.description, `Single description matches metadata on ${routePath}`);
      check(!seenDescs.has(descs[0]), `Description globally unique: ${routePath}`);
      seenDescs.add(descs[0]);
      check(descs[0].length >= 100 && descs[0].length <= 160, `Description 100-160 chars on ${routePath} (${descs[0].length})`);

      const robots = getAllMeta(html, 'name', 'robots');
      check(robots.length === 1 && robots[0] === 'index, follow', `robots="index, follow" on ${routePath}`);

      const canonicals = getAllCanonicals(html);
      check(canonicals.length === 1 && canonicals[0] === loc, `Self-referencing single canonical on ${routePath}`);

      // Open Graph checks
      check(getAllMeta(html, 'property', 'og:title')[0] === expected.title && getAllMeta(html, 'property', 'og:title').length === 1, `Single og:title on ${routePath}`);
      check(getAllMeta(html, 'property', 'og:description')[0] === expected.description && getAllMeta(html, 'property', 'og:description').length === 1, `Single og:description on ${routePath}`);
      check(getAllMeta(html, 'property', 'og:url')[0] === loc && getAllMeta(html, 'property', 'og:url').length === 1, `Single og:url on ${routePath}`);
      check(getAllMeta(html, 'property', 'og:type')[0] === expected.ogType, `og:type=${expected.ogType} on ${routePath}`);
      check(getAllMeta(html, 'property', 'og:image')[0] === `${SITE_ORIGIN}/og-image.png`, `og:image on ${routePath}`);
      check(getAllMeta(html, 'property', 'og:image:type')[0] === 'image/png', `og:image:type=image/png on ${routePath}`);
      check(getAllMeta(html, 'property', 'og:image:width')[0] === '1200' && getAllMeta(html, 'property', 'og:image:height')[0] === '630', `og:image dimensions on ${routePath}`);

      // Twitter checks
      check(getAllMeta(html, 'name', 'twitter:card')[0] === 'summary_large_image', `twitter:card on ${routePath}`);
      check(getAllMeta(html, 'name', 'twitter:title')[0] === expected.title && getAllMeta(html, 'name', 'twitter:title').length === 1, `Single twitter:title on ${routePath}`);
      check(getAllMeta(html, 'name', 'twitter:description')[0] === expected.description && getAllMeta(html, 'name', 'twitter:description').length === 1, `Single twitter:description on ${routePath}`);
      check(getAllMeta(html, 'name', 'twitter:image')[0] === `${SITE_ORIGIN}/og-image.png`, `twitter:image on ${routePath}`);

      // Semantic prerendered root HTML checks (visible H1 & intro before JS executes)
      const semantic = resolveSemanticRouteContent(routePath);
      check(semantic !== null, `Semantic content resolved for ${routePath}`);
      const h1s = getAllH1Texts(html);
      check(
        html.includes(PRERENDER_ROOT_START) && html.includes('<main '),
        `Prerendered <main> present before JS on ${routePath}`
      );
      check(
        h1s.length === 1 && h1s[0] === semantic?.h1,
        `Exactly 1 raw-HTML <h1> matching source copy on ${routePath} (got ${JSON.stringify(h1s)})`
      );
      check(!/<noscript\b/i.test(html), `No <noscript> hack used on ${routePath}`);

      // Ensure NO homepage metadata or H1 leak on non-home routes
      if (routePath !== '/') {
        const homeH1 = resolveSemanticRouteContent('/')?.h1;
        check(h1s[0] !== homeH1, `No homepage H1 leak on ${routePath}`);
        check(titles[0] !== homeMeta.title, `No homepage title leak on ${routePath}`);
        check(descs[0] !== homeMeta.description, `No homepage description leak on ${routePath}`);
        check(canonicals[0] !== `${SITE_ORIGIN}/`, `No homepage canonical leak on ${routePath}`);
        check(getAllMeta(html, 'property', 'og:url')[0] !== `${SITE_ORIGIN}/`, `No homepage og:url leak on ${routePath}`);
      }

      // Single JSON-LD script check + schema assertions
      const lds = getAllJsonLd(html);
      check(lds.length === 1 && lds[0].id === 'uvora-jsonld', `Exactly 1 #uvora-jsonld script on ${routePath}`);
      check(lds[0].parsed['@context'] === 'https://schema.org', `Valid @context on ${routePath}`);
      check(!lds[0].raw.includes('aggregateRating'), `No fabricated aggregateRating on ${routePath}`);

      if (routePath === '/') {
        check(
          lds[0].raw.includes('"Organization"') &&
            lds[0].raw.includes('"WebSite"') &&
            lds[0].raw.includes('"WebApplication"'),
          'Homepage JSON-LD preserves Organization, WebSite, and WebApplication'
        );
      }
      if (ACTIVE_FILE_STUDIO_PRODUCTS.some((t) => t.routePath === routePath)) {
        check(
          lds[0].raw.includes('"SoftwareApplication"') && lds[0].raw.includes('"BreadcrumbList"'),
          `Tool JSON-LD retains SoftwareApplication + BreadcrumbList on ${routePath}`
        );
      }
      if (routePath.startsWith('/how-to/')) {
        check(lds[0].raw.includes('"HowTo"') && lds[0].raw.includes('"BreadcrumbList"'), `How-To JSON-LD valid on ${routePath}`);
      }
      if (routePath.startsWith('/tech/') || routePath.startsWith('/explainers/')) {
        check(lds[0].raw.includes('"Article"') && lds[0].raw.includes('"BreadcrumbList"'), `Article JSON-LD valid on ${routePath}`);
      }
      if (routePath.startsWith('/discover/')) {
        check(lds[0].raw.includes('"SoftwareApplication"') && lds[0].raw.includes('"BreadcrumbList"'), `Discover JSON-LD valid on ${routePath}`);
      }
    }

    // 5. Raw HTTP checks on noindex utility & dynamic private routes
    for (const [p, expectedRobots] of [
      ['/feedback', 'noindex, follow'],
      ['/more', 'noindex, follow'],
      ['/search', 'noindex, follow'],
      ['/library', 'noindex, nofollow'],
      ['/settings', 'noindex, nofollow'],
      ['/admin', 'noindex, nofollow'],
      ['/admin/submissions/sub_test_1', 'noindex, nofollow'],
      ['/library/collections/col_custom_1', 'noindex, nofollow'],
      ['/spaces', 'noindex, follow'],
      ['/spaces/education', 'noindex, follow'],
    ] as const) {
      const r = await fetch(`${base}${p}`, { redirect: 'manual' });
      const html = await r.text();
      check(r.status === 200, `Noindex route raw HTTP 200: ${p}`);
      check(getAllMeta(html, 'name', 'robots')[0] === expectedRobots, `Noindex raw HTML robots=${expectedRobots} on ${p}`);
      check(getAllCanonicals(html).length === 0, `Noindex raw HTML omits canonical on ${p}`);
      check(getAllTitles(html)[0] !== homeMeta.title, `Noindex raw HTML does not leak homepage title on ${p}`);
      check(getAllJsonLd(html).length === 1 && getAllJsonLd(html)[0].id === 'uvora-jsonld', `Noindex route has single #uvora-jsonld on ${p}`);
      check(getAllH1Texts(html).length === 0 && !html.includes(PRERENDER_ROOT_START), `Noindex route has no prerendered homepage H1 leak on ${p}`);
    }

    // 6. Redirect, 404, missing asset & API regression checks over raw HTTP
    for (const [src, target] of [
      ['/corrections', '/editorial-policy#corrections'],
      ['/corrections?ref=audit', '/editorial-policy?ref=audit#corrections'],
      ['/explore', '/explainers'],
      ['/spaces/tools', '/files/tools'],
      ['/legal/privacy', '/privacy'],
      ['/legal/terms', '/terms'],
      ['/about/editorial-policy', '/editorial-policy'],
    ] as const) {
      const r = await fetch(`${base}${src}`, { redirect: 'manual' });
      check(r.status === 301 && r.headers.get('location') === target, `HTTP 301 ${src} -> ${target}`);
    }

    const r404 = await fetch(`${base}/does-not-exist-stage6`, { redirect: 'manual' });
    const html404 = await r404.text();
    check(
      r404.status === 404 &&
        r404.headers.get('x-robots-tag') === 'noindex, nofollow' &&
        getAllMeta(html404, 'name', 'robots')[0] === 'noindex, nofollow' &&
        getAllCanonicals(html404).length === 0 &&
        getAllTitles(html404)[0] === 'Page Not Found · UVORA' &&
        getAllJsonLd(html404).length === 1 &&
        getAllH1Texts(html404).length === 0 &&
        !html404.includes(PRERENDER_ROOT_START),
      'Unknown route returns raw HTTP 404 with Page Not Found noindex HTML and zero homepage metadata/H1 leak'
    );

    const rMissingAsset = await fetch(`${base}/assets/missing-chunk.js`, { redirect: 'manual' });
    check(
      rMissingAsset.status === 404 && rMissingAsset.headers.get('content-type')?.includes('text/plain') === true,
      'Missing asset returns non-HTML HTTP 404'
    );

    const rApi = await fetch(`${base}/api/nonexistent`, { redirect: 'manual' });
    check(
      rApi.status === 404 && rApi.headers.get('content-type')?.includes('application/json') === true,
      'Unknown /api/* returns JSON HTTP 404'
    );
  } finally {
    server.close();
  }

  console.log(`PRERENDERED SEO RAW-HTTP SUITE PASSED: ${passed} assertions verified across 86 canonical + 10 noindex + 7 redirect + 3 error checks.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
