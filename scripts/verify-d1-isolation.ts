/**
 * UVORA Stage 4.1A — Automated Preview / Production D1 Isolation & Fail-Closed Tests
 * Verifies wrangler.toml binding scoping and confirms all API paths fail safely when
 * UVORA_DB is unbound in Preview (zero D1 reads/writes, zero outbound email fallbacks).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { handleContactRequest } from '../functions/api/contact';
import { handleFeedbackRequest } from '../functions/api/feedback';
import { handleAdminSessionRequest } from '../functions/api/admin/session';
import { handleAdminLoginRequest } from '../functions/api/admin/login';
import { handleAdminLogoutRequest } from '../functions/api/admin/logout';
import { handleAdminSubmissionsListRequest } from '../functions/api/admin/submissions';
import { handleAdminSubmissionDetailRequest } from '../functions/api/admin/submissions/[id]';
import { handleAdminStatusUpdateRequest } from '../functions/api/admin/submissions/[id]/status';
import { handleAdminNoteCreateRequest } from '../functions/api/admin/submissions/[id]/notes';
import { handleAdminHoldUpdateRequest } from '../functions/api/admin/submissions/[id]/hold';
import { handleAdminRetentionSummaryRequest } from '../functions/api/admin/retention/summary';
import { handleAdminRetentionCandidatesRequest } from '../functions/api/admin/retention/candidates';
import { handleAdminRetentionRunsRequest } from '../functions/api/admin/retention/runs';
import type { AdminEnv, D1Database, D1PreparedStatement, D1Result } from '../functions/lib/adminTypes';
import { type SubmissionEnv, resetInMemoryGuardsForTests } from '../functions/lib/submission';

const PROD_DB_ID = 'd9cb6296-8163-4eec-938a-966c3759e37a';
const PROD_DB_NAME = 'uvora-admin';
const ORIGIN = 'https://preview.uvora.pages.dev';

let passed = 0;

async function check(label: string, fn: () => void | Promise<void>): Promise<void> {
  await fn();
  passed += 1;
  console.log(`PASS: ${label}`);
}

interface ParsedWrangler {
  root: Record<string, string>;
  rootD1: Array<Record<string, string>>;
  prodVars: Record<string, string>;
  prodD1: Array<Record<string, string>>;
  prodEnvKeys: Record<string, string>;
  previewVars: Record<string, string>;
  previewD1: Array<Record<string, string>>;
  previewEnvKeys: Record<string, string>;
}

function parseWranglerToml(raw: string): ParsedWrangler {
  const result: ParsedWrangler = {
    root: {},
    rootD1: [],
    prodVars: {},
    prodD1: [],
    prodEnvKeys: {},
    previewVars: {},
    previewD1: [],
    previewEnvKeys: {},
  };

  let section = 'root';
  let currentArrayItem: Record<string, string> | null = null;

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    if (line.startsWith('[[') && line.endsWith(']]')) {
      const header = line.slice(2, -2).trim();
      section = header;
      currentArrayItem = {};
      if (header === 'd1_databases') result.rootD1.push(currentArrayItem);
      else if (header === 'env.production.d1_databases') result.prodD1.push(currentArrayItem);
      else if (header === 'env.preview.d1_databases') result.previewD1.push(currentArrayItem);
      continue;
    }

    if (line.startsWith('[') && line.endsWith(']')) {
      section = line.slice(1, -1).trim();
      currentArrayItem = null;
      continue;
    }

    const eq = line.indexOf('=');
    assert.ok(eq > 0, `Expected key=value TOML line, got: ${line}`);
    const key = line.slice(0, eq).trim();
    const rawVal = line.slice(eq + 1).trim();
    const val = rawVal.replace(/^"(.*)"$/, '$1');

    if (section === 'root') result.root[key] = val;
    else if (section === 'env.production') result.prodEnvKeys[key] = val;
    else if (section === 'env.production.vars') result.prodVars[key] = val;
    else if (section === 'env.preview') result.previewEnvKeys[key] = val;
    else if (section === 'env.preview.vars') result.previewVars[key] = val;
    else if (currentArrayItem) currentArrayItem[key] = val;
  }

  return result;
}

function createSqliteD1Adapter(): { db: D1Database; sqlite: DatabaseSync } {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec(fs.readFileSync(path.resolve('migrations/0001_admin_v1.sql'), 'utf8'));
  sqlite.exec(fs.readFileSync(path.resolve('migrations/0002_retention_and_deletion.sql'), 'utf8'));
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
    sqlite,
    db: {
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
    },
  };
}

function makeRequest(pathname: string, method: string, body?: unknown, origin = ORIGIN): Request {
  const headers: Record<string, string> = {
    Origin: origin,
    'CF-Connecting-IP': '192.0.2.88',
  };
  if (method !== 'GET' && method !== 'HEAD') {
    headers['Content-Type'] = 'application/json';
    headers['X-UVORA-ADMIN-REQUEST'] = '1';
  }
  return new Request(`${ORIGIN}${pathname}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

function makeTrackedPostRequest(pathname: string, payload: unknown): {
  request: Request;
  getBodyReadCount: () => number;
} {
  let bodyReadCount = 0;
  const request = new Request(`${ORIGIN}${pathname}`, {
    method: 'POST',
    headers: {
      Origin: ORIGIN,
      'CF-Connecting-IP': '192.0.2.89',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  for (const method of ['text', 'json', 'arrayBuffer', 'blob', 'formData', 'bytes'] as const) {
    const target = request as unknown as Record<string, (...args: unknown[]) => unknown>;
    const orig = target[method];
    if (typeof orig === 'function') {
      target[method] = (...args: unknown[]) => {
        bodyReadCount += 1;
        return orig.apply(request, args);
      };
    }
  }
  const origBodyDescriptor = Object.getOwnPropertyDescriptor(Request.prototype, 'body');
  Object.defineProperty(request, 'body', {
    configurable: true,
    get() {
      bodyReadCount += 1;
      return origBodyDescriptor?.get?.call(request) ?? null;
    },
  });
  return {
    request,
    getBodyReadCount: () => (request.bodyUsed ? bodyReadCount + 1 : bodyReadCount),
  };
}

async function main(): Promise<void> {
  const wranglerPath = path.resolve('wrangler.toml');
  const rawWrangler = fs.readFileSync(wranglerPath, 'utf8');
  const cfg = parseWranglerToml(rawWrangler);

  await check('wrangler.toml has zero top-level d1_databases bindings', () => {
    assert.equal(cfg.rootD1.length, 0, 'Top-level [[d1_databases]] must not exist');
    assert.equal(cfg.root.pages_build_output_dir, 'dist');
    assert.equal(cfg.root.name, 'uvora');
    assert.equal(cfg.root.compatibility_date, '2026-12-01');
  });

  await check('Production scopes UVORA_DB exclusively to uvora-admin with original database ID', () => {
    assert.equal(cfg.prodEnvKeys.name, undefined, 'Pages env.production must not override name');
    assert.equal(cfg.prodVars.UVORA_ENV, 'production');
    assert.equal(cfg.prodD1.length, 1);
    assert.equal(cfg.prodD1[0].binding, 'UVORA_DB');
    assert.equal(cfg.prodD1[0].database_name, PROD_DB_NAME);
    assert.equal(cfg.prodD1[0].database_id, PROD_DB_ID);
    assert.equal(cfg.prodD1[0].migrations_dir, 'migrations');
  });

  await check('Preview has zero d1_databases bindings and no Production DB references', () => {
    assert.equal(cfg.previewEnvKeys.name, undefined, 'Pages env.preview must not override name');
    assert.equal(cfg.previewVars.UVORA_ENV, 'preview');
    assert.equal(cfg.previewD1.length, 0, 'Preview must have zero D1 bindings');
    const previewJson = JSON.stringify({
      vars: cfg.previewVars,
      d1: cfg.previewD1,
      keys: cfg.previewEnvKeys,
    });
    assert.ok(!previewJson.includes(PROD_DB_ID));
    assert.ok(!previewJson.includes(PROD_DB_NAME));
    assert.ok(!previewJson.includes('UVORA_DB'));
  });

  // Even if Preview were accidentally given email/admin secrets, UVORA_DB missing MUST fail closed
  const poisonedPreviewSubmissionEnv: SubmissionEnv = {
    UVORA_ENV: 'preview',
    UVORA_DB: undefined,
    EMAIL_PROVIDER: 'resend',
    RESEND_API_KEY: 're_fake_preview_test_only',
    CONTACT_FROM_EMAIL: 'noreply@example.invalid',
    CONTACT_RECIPIENT_EMAIL: 'inbox@example.invalid',
  };

  const poisonedPreviewAdminEnv: AdminEnv = {
    UVORA_ENV: 'preview',
    UVORA_DB: undefined,
    ADMIN_PASSWORD_HASH: 'pbkdf2-sha256$100000$AAAAAAAAAAAAAAAAAAAAAA$BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
    ADMIN_SESSION_SECRET: 'test-only-preview-session-secret-0123456789abcdef',
  };

  const forbiddenFetch: typeof fetch = async () => {
    throw new Error('Preview must never call outbound email/network APIs when UVORA_DB is unbound');
  };

  await check('Preview POST /api/contact fails closed with 503 and zero outbound calls', async () => {
    const res = await handleContactRequest(
      {
        request: makeRequest('/api/contact', 'POST', {
          category: 'general',
          name: 'Preview Tester',
          email: 'preview@example.invalid',
          subject: 'Isolation check',
          message: 'Must fail closed with no DB writes or email sends.',
          routePath: '/contact',
          idempotencyKey: 'preview_iso_c1',
          website: '',
        }),
        env: poisonedPreviewSubmissionEnv,
      },
      forbiddenFetch
    );
    assert.equal(res.status, 503);
    const text = await res.text();
    const json = JSON.parse(text) as Record<string, unknown>;
    assert.equal(json.ok, false);
    assert.equal(json.code, 'STORAGE_UNAVAILABLE');
    for (const secretKey of ['RESEND_API_KEY', 'ADMIN_PASSWORD_HASH', 'ADMIN_SESSION_SECRET', 'UVORA_DB', PROD_DB_ID]) {
      assert.ok(!text.includes(secretKey), `Response leaked ${secretKey}`);
    }
  });

  await check('Preview POST /api/feedback fails closed with 503 and zero outbound calls', async () => {
    const res = await handleFeedbackRequest(
      {
        request: makeRequest('/api/feedback', 'POST', {
          category: 'bug_report',
          summary: 'Isolation check',
          message: 'Must fail closed with no DB writes or email sends.',
          routePath: '/feedback',
          idempotencyKey: 'preview_iso_f1',
          website: '',
        }),
        env: poisonedPreviewSubmissionEnv,
      },
      forbiddenFetch
    );
    assert.equal(res.status, 503);
    const json = (await res.json()) as Record<string, unknown>;
    assert.equal(json.ok, false);
    assert.equal(json.code, 'STORAGE_UNAVAILABLE');
  });

  await check('Fail-closed matrix: Contact and Feedback return 503 before reading body with zero outbound email and zero RAM fallback', async () => {
    resetInMemoryGuardsForTests();
    const cases: Array<{ label: string; env: SubmissionEnv & Record<string, unknown> }> = [
      { label: 'UVORA_ENV missing + D1 missing', env: {} },
      { label: 'UVORA_ENV=preview + D1 missing', env: { UVORA_ENV: 'preview' } },
      { label: 'UVORA_ENV=production + D1 missing', env: { UVORA_ENV: 'production' } },
      {
        label: 'Production email/admin secrets + ALLOW_LEGACY_EMAIL_ONLY + D1 missing',
        env: {
          UVORA_ENV: 'production',
          UVORA_DB: undefined,
          EMAIL_PROVIDER: 'resend',
          RESEND_API_KEY: 're_fake_preview_test_only',
          CONTACT_FROM_EMAIL: 'noreply@example.invalid',
          CONTACT_RECIPIENT_EMAIL: 'inbox@example.invalid',
          ADMIN_PASSWORD_HASH: 'pbkdf2-sha256$100000$AAAAAAAAAAAAAAAAAAAAAA$BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
          ADMIN_SESSION_SECRET: 'test-only-preview-session-secret-0123456789abcdef',
          ALLOW_LEGACY_EMAIL_ONLY: 'true',
        },
      },
    ];

    const contactPayload = {
      category: 'general',
      name: 'Matrix Tester',
      email: 'matrix@example.invalid',
      subject: 'Hardening check',
      message: 'Must fail closed before reading body with zero side effects.',
      routePath: '/contact',
      idempotencyKey: 'matrix_iso_c1',
      website: '',
    };
    const feedbackPayload = {
      category: 'bug_report',
      summary: 'Hardening check',
      message: 'Must fail closed before reading body with zero side effects.',
      routePath: '/feedback',
      idempotencyKey: 'matrix_iso_f1',
      website: '',
    };

    for (const c of cases) {
      for (let attempt = 1; attempt <= 2; attempt += 1) {
        const trackedContact = makeTrackedPostRequest('/api/contact', contactPayload);
        const cRes = await handleContactRequest(
          { request: trackedContact.request, env: c.env },
          forbiddenFetch
        );
        assert.equal(cRes.status, 503, `${c.label} contact attempt ${attempt}`);
        assert.equal(trackedContact.getBodyReadCount(), 0, `${c.label} contact must not read body`);
        const cText = await cRes.text();
        const cJson = JSON.parse(cText) as Record<string, unknown>;
        assert.equal(cJson.ok, false);
        assert.equal(cJson.code, 'STORAGE_UNAVAILABLE');
        assert.equal(cJson.duplicate, undefined, `${c.label} contact must not return RAM duplicate`);

        const trackedFeedback = makeTrackedPostRequest('/api/feedback', feedbackPayload);
        const fRes = await handleFeedbackRequest(
          { request: trackedFeedback.request, env: c.env },
          forbiddenFetch
        );
        assert.equal(fRes.status, 503, `${c.label} feedback attempt ${attempt}`);
        assert.equal(trackedFeedback.getBodyReadCount(), 0, `${c.label} feedback must not read body`);
        const fText = await fRes.text();
        const fJson = JSON.parse(fText) as Record<string, unknown>;
        assert.equal(fJson.ok, false);
        assert.equal(fJson.code, 'STORAGE_UNAVAILABLE');
        assert.equal(fJson.duplicate, undefined, `${c.label} feedback must not return RAM duplicate`);
      }
    }
  });

  await check('Valid D1-backed Production Contact and Feedback still succeed and persist', async () => {
    resetInMemoryGuardsForTests();
    const { db, sqlite } = createSqliteD1Adapter();
    const prodEnv: SubmissionEnv = {
      UVORA_ENV: 'production',
      UVORA_DB: db,
    };

    const cRes = await handleContactRequest(
      {
        request: makeRequest('/api/contact', 'POST', {
          category: 'general',
          name: 'Prod Tester',
          email: 'prod@example.invalid',
          subject: 'Valid D1 write',
          message: 'With UVORA_DB bound in production, submission must persist.',
          routePath: '/contact',
          idempotencyKey: 'prod_ok_c1',
          website: '',
        }),
        env: prodEnv,
      },
      forbiddenFetch
    );
    assert.equal(cRes.status, 200);
    const cJson = (await cRes.json()) as Record<string, unknown>;
    assert.equal(cJson.ok, true);
    assert.equal(cJson.stored, true);
    assert.equal(cJson.notificationStatus, 'not_configured');

    const fRes = await handleFeedbackRequest(
      {
        request: makeRequest('/api/feedback', 'POST', {
          category: 'general_feedback',
          summary: 'Valid D1 write',
          message: 'With UVORA_DB bound in production, feedback must persist.',
          routePath: '/feedback',
          idempotencyKey: 'prod_ok_f1',
          website: '',
        }),
        env: prodEnv,
      },
      forbiddenFetch
    );
    assert.equal(fRes.status, 200);
    const fJson = (await fRes.json()) as Record<string, unknown>;
    assert.equal(fJson.ok, true);
    assert.equal(fJson.stored, true);
    assert.equal(fJson.notificationStatus, 'not_configured');

    const countRow = sqlite.prepare('SELECT COUNT(*) AS cnt FROM submissions').get() as { cnt: number };
    assert.equal(Number(countRow.cnt), 2);
  });

  await check('Preview keeps OPTIONS (204), method (405), and origin (403) guards active on Contact/Feedback', async () => {
    const optionsRes = await handleContactRequest({
      request: new Request(`${ORIGIN}/api/contact`, { method: 'OPTIONS', headers: { Origin: ORIGIN } }),
      env: poisonedPreviewSubmissionEnv,
    });
    assert.equal(optionsRes.status, 204);

    const getRes = await handleContactRequest({
      request: new Request(`${ORIGIN}/api/contact`, { method: 'GET' }),
      env: poisonedPreviewSubmissionEnv,
    });
    assert.equal(getRes.status, 405);

    const corsRes = await handleFeedbackRequest({
      request: makeRequest('/api/feedback', 'POST', {}, 'https://evil.example'),
      env: poisonedPreviewSubmissionEnv,
    });
    assert.equal(corsRes.status, 403);
  });

  await check('Preview Admin endpoints fail closed with zero DB access', async () => {
    const sessionRes = await handleAdminSessionRequest({
      request: makeRequest('/api/admin/session', 'GET'),
      env: poisonedPreviewAdminEnv,
    });
    assert.equal(sessionRes.status, 200);
    const sessionJson = (await sessionRes.json()) as Record<string, unknown>;
    assert.equal(sessionJson.authenticated, false);
    assert.equal(sessionJson.configured, false);

    const loginRes = await handleAdminLoginRequest({
      request: makeRequest('/api/admin/login', 'POST', { password: 'any-password-here' }),
      env: poisonedPreviewAdminEnv,
    });
    assert.equal(loginRes.status, 503);
    assert.equal(((await loginRes.json()) as Record<string, unknown>).code, 'ADMIN_UNAVAILABLE');

    const logoutRes = await handleAdminLogoutRequest({
      request: makeRequest('/api/admin/logout', 'POST', {}),
      env: poisonedPreviewAdminEnv,
    });
    assert.equal(logoutRes.status, 200);
    assert.equal(((await logoutRes.json()) as Record<string, unknown>).authenticated, false);
    assert.match(logoutRes.headers.get('set-cookie') || '', /Max-Age=0/);

    const listRes = await handleAdminSubmissionsListRequest({
      request: makeRequest('/api/admin/submissions', 'GET'),
      env: poisonedPreviewAdminEnv,
    });
    assert.equal(listRes.status, 503);
    assert.equal(((await listRes.json()) as Record<string, unknown>).code, 'ADMIN_UNAVAILABLE');

    const detailRes = await handleAdminSubmissionDetailRequest({
      request: makeRequest('/api/admin/submissions/uvc_12345678-1234-1234-1234-1234567890ab', 'GET'),
      env: poisonedPreviewAdminEnv,
      params: { id: 'uvc_12345678-1234-1234-1234-1234567890ab' },
    });
    assert.equal(detailRes.status, 503);

    const statusRes = await handleAdminStatusUpdateRequest({
      request: makeRequest('/api/admin/submissions/uvc_12345678-1234-1234-1234-1234567890ab/status', 'PATCH', {
        status: 'archived',
      }),
      env: poisonedPreviewAdminEnv,
      params: { id: 'uvc_12345678-1234-1234-1234-1234567890ab' },
    });
    assert.equal(statusRes.status, 503);

    const noteRes = await handleAdminNoteCreateRequest({
      request: makeRequest('/api/admin/submissions/uvc_12345678-1234-1234-1234-1234567890ab/notes', 'POST', {
        note: 'Should never persist',
      }),
      env: poisonedPreviewAdminEnv,
      params: { id: 'uvc_12345678-1234-1234-1234-1234567890ab' },
    });
    assert.equal(noteRes.status, 503);

    const deleteRes = await handleAdminSubmissionDetailRequest({
      request: makeRequest('/api/admin/submissions/uvc_12345678-1234-1234-1234-1234567890ab', 'DELETE', {
        confirmId: 'uvc_12345678-1234-1234-1234-1234567890ab',
        reason: 'test_data_cleanup',
      }),
      env: poisonedPreviewAdminEnv,
      params: { id: 'uvc_12345678-1234-1234-1234-1234567890ab' },
    });
    assert.equal(deleteRes.status, 503);
    assert.equal(((await deleteRes.json()) as Record<string, unknown>).code, 'ADMIN_UNAVAILABLE');

    const holdRes = await handleAdminHoldUpdateRequest({
      request: makeRequest('/api/admin/submissions/uvc_12345678-1234-1234-1234-1234567890ab/hold', 'PATCH', {
        held: true,
        reason: 'Testing fail closed hold',
      }),
      env: poisonedPreviewAdminEnv,
      params: { id: 'uvc_12345678-1234-1234-1234-1234567890ab' },
    });
    assert.equal(holdRes.status, 503);
    assert.equal(((await holdRes.json()) as Record<string, unknown>).code, 'ADMIN_UNAVAILABLE');

    const summaryRes = await handleAdminRetentionSummaryRequest({
      request: makeRequest('/api/admin/retention/summary', 'GET'),
      env: poisonedPreviewAdminEnv,
    });
    assert.equal(summaryRes.status, 503);
    assert.equal(((await summaryRes.json()) as Record<string, unknown>).code, 'ADMIN_UNAVAILABLE');

    const candidatesRes = await handleAdminRetentionCandidatesRequest({
      request: makeRequest('/api/admin/retention/candidates', 'GET'),
      env: poisonedPreviewAdminEnv,
    });
    assert.equal(candidatesRes.status, 503);
    assert.equal(((await candidatesRes.json()) as Record<string, unknown>).code, 'ADMIN_UNAVAILABLE');

    const runsRes = await handleAdminRetentionRunsRequest({
      request: makeRequest('/api/admin/retention/runs', 'GET'),
      env: poisonedPreviewAdminEnv,
    });
    assert.equal(runsRes.status, 503);
    assert.equal(((await runsRes.json()) as Record<string, unknown>).code, 'ADMIN_UNAVAILABLE');
  });

  console.log(`\nD1 isolation verification passed: ${passed} checks.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
