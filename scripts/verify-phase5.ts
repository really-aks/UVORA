/**
 * UVORA Phase 5 Acceptance & Security Verification Suite.
 * Covers: Technical SEO, sitemap/robots, structured data, Contact/Feedback API validation & security,
 * email delivery provider mocking (Resend/Brevo/503/502/timeout/idempotency/rate-limit/origin/honeypot),
 * analytics privacy sanitizer, and OG image hygiene.
 *
 * Usage: npx tsx scripts/verify-phase5.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { handleContactRequest } from '../functions/api/contact';
import { handleFeedbackRequest } from '../functions/api/feedback';
import type { D1Database, D1PreparedStatement, D1Result } from '../functions/lib/adminTypes';
import { resetInMemoryGuardsForTests } from '../functions/lib/submission';
import {
  DISCOVER_TOOLS,
  EXPLAINER_ARTICLES,
  HOW_TO_GUIDES,
  TECH_ARTICLES,
} from '../src/data/knowledge';
import { ACTIVE_FILE_STUDIO_PRODUCTS } from '../src/lib/files/core/capabilityRegistry';
import {
  FORBIDDEN_TELEMETRY_KEYS,
  bucketQueryLength,
  classifyRouteCategory,
  configureAnalyticsTransport,
  sanitizeAnalyticsEvent,
  trackEvent,
} from '../src/lib/analytics/uvoraAnalytics';
import { SITE_ORIGIN, resolveRouteMetadata } from '../src/lib/seo/routeMetadata';
import { buildSitemapEntries } from './generate-sitemap';

let passed = 0;
function check(cond: boolean, msg: string): void {
  assert.ok(cond, msg);
  passed += 1;
}

const ROOT = process.cwd();

// 1. OG Image dimensions & index.html static tags
const ogPath = path.resolve(ROOT, 'public/og-image.png');
check(fs.existsSync(ogPath), 'OG: public/og-image.png exists');
const ogBuf = fs.readFileSync(ogPath);
check(
  ogBuf.readUInt32BE(16) === 1200 && ogBuf.readUInt32BE(20) === 630,
  'OG: public/og-image.png is exact 1200x630'
);

const indexHtml = fs.readFileSync(path.resolve(ROOT, 'index.html'), 'utf8');
for (const token of [
  'name="robots"',
  'property="og:url"',
  'property="og:image"',
  'property="og:locale"',
  'name="twitter:image"',
  'https://uvora.pages.dev/og-image.png',
  '"@type": "Organization"',
  '"@type": "WebSite"',
  '"@type": "WebApplication"',
]) {
  check(indexHtml.includes(token), `HTML SEO: index.html includes ${token}`);
}

// 2. Technical SEO & indexable vs non-indexable route inventory
const indexablePaths = [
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
  ...ACTIVE_FILE_STUDIO_PRODUCTS.map((t) => t.routePath),
  ...DISCOVER_TOOLS.map((d) => `/discover/${d.slug}`),
  ...HOW_TO_GUIDES.map((g) => `/how-to/${g.slug}`),
  ...TECH_ARTICLES.map((a) => `/tech/${a.slug}`),
  ...EXPLAINER_ARTICLES.map((e) => `/explainers/${e.slug}`),
];

const seenTitles = new Set<string>();
const seenDescs = new Set<string>();
for (const route of indexablePaths) {
  const m = resolveRouteMetadata(route, '');
  check(m.indexable === true && m.robots === 'index, follow', `SEO: ${route} must be index, follow`);
  check(m.canonicalPath === route, `SEO: ${route} must have self-referencing canonical (${m.canonicalPath})`);
  check(!seenTitles.has(m.title), `SEO: duplicate title detected on ${route}: "${m.title}"`);
  seenTitles.add(m.title);
  check(!seenDescs.has(m.description), `SEO: duplicate description detected on ${route}`);
  seenDescs.add(m.description);
  check(m.ogImage.startsWith(SITE_ORIGIN), `SEO: ${route} ogImage must use canonical origin`);
  const jsonStr = JSON.stringify(m.jsonLd);
  const parsedLd = JSON.parse(jsonStr) as Record<string, unknown>;
  check(parsedLd['@context'] === 'https://schema.org', `JSON-LD: ${route} has valid @context`);
  check(!jsonStr.includes('aggregateRating'), `JSON-LD: ${route} has no fabricated ratings`);
}

// Non-indexable & canonical alias checks
for (const [route, expectedRobots, expectedCanonical] of [
  ['/search?q=pdf', 'noindex, follow', '/search'],
  ['/library', 'noindex, nofollow', '/library'],
  ['/library/collections/abc', 'noindex, nofollow', '/library/collections/abc'],
  ['/settings', 'noindex, nofollow', '/settings'],
  ['/more', 'noindex, follow', '/more'],
  ['/feedback', 'noindex, follow', '/feedback'],
  ['/spaces', 'noindex, follow', '/spaces'],
  ['/spaces/tools', 'noindex, follow', '/files/tools'],
  ['/explore', 'noindex, follow', '/explainers'],
  ['/legal/privacy', 'noindex, follow', '/privacy'],
  ['/legal/terms', 'noindex, follow', '/terms'],
  ['/about/editorial-policy', 'noindex, follow', '/editorial-policy'],
  ['/corrections', 'noindex, follow', '/editorial-policy'],
  ['/non-existent-page-404', 'noindex, nofollow', '/non-existent-page-404'],
] as const) {
  const m = resolveRouteMetadata(route.split('?')[0], route.includes('?') ? '?' + route.split('?')[1] : '');
  check(m.indexable === false && m.robots === expectedRobots, `SEO non-indexable: ${route} => ${expectedRobots}`);
  check(m.canonicalPath === expectedCanonical, `SEO canonical dedup: ${route} => ${expectedCanonical}`);
}

// 3. Sitemap & robots.txt validation
const sitemapXml = fs.readFileSync(path.resolve(ROOT, 'public/sitemap.xml'), 'utf8');
const robotsTxt = fs.readFileSync(path.resolve(ROOT, 'public/robots.txt'), 'utf8');
const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const expectedEntries = buildSitemapEntries();
check(locs.length === expectedEntries.length, `Sitemap: matches generator count (${locs.length})`);
check(new Set(locs).size === locs.length, 'Sitemap: zero duplicate URLs');
check(locs.every((u) => u.startsWith(`${SITE_ORIGIN}/`)), 'Sitemap: all URLs use canonical origin');
check(!locs.includes(`${SITE_ORIGIN}/search`), 'Sitemap: excludes /search');
check(!locs.includes(`${SITE_ORIGIN}/library`), 'Sitemap: excludes /library');
check(!locs.includes(`${SITE_ORIGIN}/settings`), 'Sitemap: excludes /settings');
check(!locs.includes(`${SITE_ORIGIN}/spaces/tools`), 'Sitemap: excludes redirect /spaces/tools');
check(!locs.includes(`${SITE_ORIGIN}/explore`), 'Sitemap: excludes redirect /explore');
check(!locs.includes(`${SITE_ORIGIN}/corrections`), 'Sitemap: excludes redirect /corrections');
check(!locs.includes(`${SITE_ORIGIN}/legal/privacy`), 'Sitemap: excludes redirect /legal/privacy');
check(!locs.includes(`${SITE_ORIGIN}/legal/terms`), 'Sitemap: excludes redirect /legal/terms');
check(!locs.includes(`${SITE_ORIGIN}/about/editorial-policy`), 'Sitemap: excludes redirect /about/editorial-policy');
check(!locs.includes(`${SITE_ORIGIN}/feedback`), 'Sitemap: excludes noindex /feedback');
check(robotsTxt.includes(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`), 'Robots: advertises canonical sitemap');
check(robotsTxt.includes('Disallow: /api/'), 'Robots: disallows /api/');

// 4. Analytics privacy audit
let captured: unknown[] = [];
configureAnalyticsTransport((ev) => captured.push(ev), false);
const blockedWhenDisabled = trackEvent('page_view', { routeCategory: 'home' });
check(blockedWhenDisabled === null && captured.length === 0, 'Analytics: disabled by default emits nothing');

configureAnalyticsTransport((ev) => captured.push(ev), true);
const dirtyProps: Record<string, unknown> = {
  toolId: 'file-pdf-viewer',
  errorCode: 'ENCRYPTED_FILE',
  hasResults: true,
  queryLengthBucket: bucketQueryLength('hello'),
};
for (const fk of FORBIDDEN_TELEMETRY_KEYS) {
  dirtyProps[fk] = 'SENSITIVE_SECRET_VALUE';
}
const cleaned = sanitizeAnalyticsEvent('studio_task_error', dirtyProps);
check(cleaned !== null, 'Analytics: valid event sanitized');
const cleanedJson = JSON.stringify(cleaned);
check(!cleanedJson.includes('SENSITIVE_SECRET_VALUE'), 'Analytics: ALL forbidden PII/file keys stripped');
check(cleaned?.toolId === 'file-pdf-viewer' && cleaned?.errorCode === 'ENCRYPTED_FILE', 'Analytics: safe fields preserved');
check(classifyRouteCategory('/spaces/tools/pdf-viewer') === 'file-studio-tool', 'Analytics: coarse route category');
check(classifyRouteCategory('/library/collections/my-secret-id') === 'library', 'Analytics: masks collection ID');
check(bucketQueryLength('abc') === '1-3' && bucketQueryLength('hello world!') === '11+', 'Analytics: query length bucketing');
configureAnalyticsTransport(null, false);

// 5. Contact Us & Feedback API integration & security test matrix
function makePost(url: string, body: unknown, opts: { origin?: string; ip?: string; contentType?: string } = {}) {
  const headers: Record<string, string> = {
    'Content-Type': opts.contentType ?? 'application/json',
    'cf-connecting-ip': opts.ip ?? '198.51.100.1',
  };
  if (opts.origin) headers['Origin'] = opts.origin;
  return new Request(url, {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function createSqliteD1Adapter(): D1Database {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec(fs.readFileSync(path.resolve(ROOT, 'migrations/0001_admin_v1.sql'), 'utf8'));
  sqlite.exec(fs.readFileSync(path.resolve(ROOT, 'migrations/0002_retention_and_deletion.sql'), 'utf8'));
  const queryMap = new WeakMap<D1PreparedStatement, string>();
  const toParams = (values: unknown[]): SQLInputValue[] =>
    values.map((v) => {
      if (v === undefined || v === null) return null;
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'bigint') return v;
      if (v instanceof Uint8Array) return v;
      return String(v);
    });
  const makeStmt = (query: string, bound: unknown[] = []): D1PreparedStatement => {
    const stmtObj: D1PreparedStatement = {
      bind: (...values: unknown[]) => makeStmt(query, values),
      async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
        const row = sqlite.prepare(query).get(...toParams(bound)) as Record<string, unknown> | undefined;
        if (!row) return null;
        return column ? ((row[column] as T) ?? null) : (row as T);
      },
      async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
        return { results: sqlite.prepare(query).all(...toParams(bound)) as T[], success: true, meta: { changes: 0 } };
      },
      async run(): Promise<D1Result<Record<string, unknown>>> {
        const info = sqlite.prepare(query).run(...toParams(bound));
        return {
          results: [],
          success: true,
          meta: { changes: Number(info.changes ?? 0), last_row_id: Number(info.lastInsertRowid ?? 0) },
        };
      },
    };
    queryMap.set(stmtObj, query);
    return stmtObj;
  };
  return {
    prepare: (q: string) => makeStmt(q),
    async batch<T = Record<string, unknown>>(stmts: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      sqlite.exec('BEGIN');
      try {
        const out: D1Result<T>[] = [];
        for (const s of stmts) {
          const sql = queryMap.get(s) ?? '';
          if (/^\s*(SELECT|WITH|PRAGMA)\b/i.test(sql)) {
            out.push(await s.all<T>());
          } else {
            out.push((await s.run()) as D1Result<T>);
          }
        }
        sqlite.exec('COMMIT');
        return out;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },
    async exec(q: string) {
      sqlite.exec(q);
      return { count: 1, duration: 0 };
    },
  };
}

const testDb = createSqliteD1Adapter();

const configuredResendEnv = {
  UVORA_DB: testDb,
  EMAIL_PROVIDER: 'resend',
  RESEND_API_KEY: 're_test_key_placeholder',
  CONTACT_FROM_EMAIL: 'noreply@example.org',
  CONTACT_RECIPIENT_EMAIL: 'inbox@example.org',
};

const configuredBrevoEnv = {
  UVORA_DB: testDb,
  EMAIL_PROVIDER: 'brevo',
  BREVO_API_KEY: 'xkeysib_test_placeholder',
  CONTACT_FROM_EMAIL: 'noreply@example.org',
  CONTACT_RECIPIENT_EMAIL: 'inbox@example.org',
};

async function runApiTests() {
  resetInMemoryGuardsForTests();

  // 5a. Missing UVORA_DB fails closed with truthful HTTP 503 STORAGE_UNAVAILABLE
  const r503 = await handleContactRequest({
    request: makePost('https://uvora.pages.dev/api/contact', {
      name: 'Test User',
      email: 'sender@example.org',
      category: 'general',
      message: 'This is a valid test enquiry message.',
      routePath: '/contact',
      website: '',
      idempotencyKey: 'c_unconf_1',
    }),
    env: {},
  });
  check(r503.status === 503, 'API 503: missing UVORA_DB returns HTTP 503');
  const d503 = (await r503.json()) as { code: string; ok: boolean };
  check(d503.ok === false && d503.code === 'STORAGE_UNAVAILABLE', 'API 503: reports STORAGE_UNAVAILABLE');

  // 5b. Missing fields & invalid email => 422
  const r422 = await handleContactRequest({
    request: makePost('https://uvora.pages.dev/api/contact', {
      email: 'not-an-email',
      category: 'invalid_cat',
      message: 'hi',
    }),
    env: configuredResendEnv,
  });
  check(r422.status === 422, 'API 422: missing/invalid fields rejected');
  const d422 = (await r422.json()) as { fields?: Record<string, string> };
  check(Boolean(d422.fields?.email && d422.fields?.category && d422.fields?.message), 'API 422: field errors returned');

  // 5c. Oversized message (>16 KB) => 413
  const r413 = await handleContactRequest({
    request: makePost('https://uvora.pages.dev/api/contact', {
      email: 'sender@example.org',
      category: 'general',
      message: 'x'.repeat(17000),
    }),
    env: configuredResendEnv,
  });
  check(r413.status === 413, 'API 413: oversized payload rejected');

  // 5d. Honeypot spam => 400
  const rSpam = await handleContactRequest({
    request: makePost('https://uvora.pages.dev/api/contact', {
      email: 'bot@example.org',
      category: 'general',
      message: 'Spam link content here!',
      website: 'https://spam.invalid',
    }),
    env: configuredResendEnv,
  });
  check(rSpam.status === 400, 'API 400: honeypot triggers spam rejection');

  // 5e. Cross-origin denied => 403 without wildcard CORS
  const rCors = await handleContactRequest({
    request: makePost(
      'https://uvora.pages.dev/api/contact',
      { email: 'a@example.org', category: 'general', message: 'Valid cross origin test.' },
      { origin: 'https://evil.example' }
    ),
    env: configuredResendEnv,
  });
  check(rCors.status === 403 && !rCors.headers.get('access-control-allow-origin'), 'API 403: blocks disallowed origin');

  // 5f. Non-POST => 405
  const r405 = await handleFeedbackRequest({
    request: new Request('https://uvora.pages.dev/api/feedback', { method: 'GET' }),
    env: configuredResendEnv,
  });
  check(r405.status === 405, 'API 405: rejects GET');

  // 5g. Valid Contact Us via mocked Resend + CRLF header injection stripped + plain text body
  let resendBody = '';
  const mockResendOk: typeof fetch = async (url, init) => {
    check(String(url) === 'https://api.resend.com/emails', 'Resend: hits official HTTPS endpoint');
    resendBody = String(init?.body || '');
    return new Response(JSON.stringify({ id: 'msg_123' }), { status: 200 });
  };
  const rOk = await handleContactRequest(
    {
      request: makePost(
        'https://uvora.pages.dev/api/contact',
        {
          name: 'Alice\r\nBcc: evil@example.org',
          email: 'alice@example.org',
          category: 'technical_support',
          subject: 'Help\r\nInjected: Header',
          message: '<script>alert(1)</script> Plain text test message.',
          routePath: '/files?secret=ignored',
          website: '',
          idempotencyKey: 'c_dup_key_1',
        },
        { origin: 'https://uvora.pages.dev', ip: '198.51.100.10' }
      ),
      env: configuredResendEnv,
    },
    mockResendOk
  );
  check(rOk.status === 200, 'API 200: valid Contact Us accepted via mocked Resend');
  const dOk = (await rOk.json()) as { status: string; provider: string };
  check(dOk.status === 'accepted' && dOk.provider === 'resend', 'API 200: distinguishes provider acceptance');
  const parsedResend = JSON.parse(resendBody) as { subject: string; text: string; html?: string };
  check(!/[\r\n]/.test(parsedResend.subject), 'Security: CRLF stripped from email subject');
  check(!parsedResend.html, 'Security: sends plain text email only (no HTML execution)');
  check(!parsedResend.text.includes('secret=ignored'), 'Security: query string stripped from routePath');

  // 5h. Duplicate idempotency key => prevented without second provider call
  let secondCall = false;
  const rDup = await handleContactRequest(
    {
      request: makePost(
        'https://uvora.pages.dev/api/contact',
        {
          name: 'Alice',
          email: 'alice@example.org',
          category: 'technical_support',
          message: 'Plain text test message.',
          idempotencyKey: 'c_dup_key_1',
        },
        { ip: '198.51.100.10' }
      ),
      env: configuredResendEnv,
    },
    async () => {
      secondCall = true;
      return new Response('{}', { status: 200 });
    }
  );
  const dDup = (await rDup.json()) as { duplicate?: boolean };
  check(rDup.status === 200 && dDup.duplicate === true && !secondCall, 'API idempotency: duplicate prevented');

  // 5i. Valid Feedback via mocked Brevo
  const rFb = await handleFeedbackRequest(
    {
      request: makePost(
        'https://uvora.pages.dev/api/feedback',
        {
          category: 'bug_report',
          summary: 'Button alignment glitch',
          message: 'On narrow screens the toolbar wraps unexpectedly.',
          steps: '1. Open tool\n2. Resize to 375px',
          replyEmail: 'tester@example.org',
          routePath: '/spaces/tools/pdf-viewer',
          browserContext: 'Chrome · Android · 375×812',
          submittedAt: '2026-12-21T07:00:00.000Z',
          website: '',
          idempotencyKey: 'f_ok_1',
        },
        { ip: '198.51.100.20' }
      ),
      env: configuredBrevoEnv,
    },
    async (url) => {
      check(String(url) === 'https://api.brevo.com/v3/smtp/email', 'Brevo: hits official HTTPS endpoint');
      return new Response(JSON.stringify({ messageId: 'brv_999' }), { status: 201 });
    }
  );
  check(rFb.status === 200, 'API 200: valid Feedback accepted via mocked Brevo');

  // 5j. Store-first: provider failure & network error keep saved D1 record and report notificationStatus='failed'
  const rFail = await handleFeedbackRequest(
    {
      request: makePost(
        'https://uvora.pages.dev/api/feedback',
        {
          category: 'general_feedback',
          summary: 'Nice tool',
          message: 'Provider error simulation message.',
          idempotencyKey: 'f_fail_1',
        },
        { ip: '198.51.100.21' }
      ),
      env: configuredResendEnv,
    },
    async () => new Response('rate limit', { status: 500 })
  );
  const dFail = (await rFail.json()) as { stored?: boolean; notificationStatus?: string };
  check(
    rFail.status === 200 && dFail.stored === true && dFail.notificationStatus === 'failed',
    'API store-first: provider failure preserves D1 record with notificationStatus=failed'
  );

  const rNet = await handleFeedbackRequest(
    {
      request: makePost(
        'https://uvora.pages.dev/api/feedback',
        {
          category: 'general_feedback',
          summary: 'Nice tool',
          message: 'Network failure simulation message.',
          idempotencyKey: 'f_net_1',
        },
        { ip: '198.51.100.22' }
      ),
      env: configuredResendEnv,
    },
    async () => {
      throw new Error('simulated network error');
    }
  );
  const dNet = (await rNet.json()) as { stored?: boolean; notificationStatus?: string };
  check(
    rNet.status === 200 && dNet.stored === true && dNet.notificationStatus === 'failed',
    'API store-first: network error preserves D1 record with notificationStatus=failed'
  );

  // 5k. Rate limiting after 5 requests from same IP => 429
  let hit429 = false;
  for (let i = 0; i < 6; i++) {
    const r = await handleContactRequest(
      {
        request: makePost(
          'https://uvora.pages.dev/api/contact',
          {
            email: 'rate@example.org',
            category: 'other',
            message: `Rate limit test message number ${i}.`,
            idempotencyKey: `c_rl_${i}`,
          },
          { ip: '203.0.113.55' }
        ),
        env: configuredResendEnv,
      },
      async () => new Response(JSON.stringify({ id: `m_${i}` }), { status: 200 })
    );
    if (r.status === 429) {
      hit429 = true;
      check(Boolean(r.headers.get('retry-after')), 'API 429: includes Retry-After header');
    }
  }
  check(hit429, 'API 429: rate limit enforced on 6th request in window');

  console.log(`Phase 5 acceptance & security suite passed: ${passed} assertions verified.`);
}

runApiTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
