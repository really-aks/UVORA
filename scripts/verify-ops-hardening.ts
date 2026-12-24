/**
 * UVORA Production Operations Hardening — Stage 2 Security & Regression Suite
 *
 * Tests:
 * 1. GET /api/admin/retention/deletions (auth, method, limits, pagination, zero-PII, SQLi cursor)
 * 2. GET /api/admin/retention/governance-events (auth, method, limits, pagination, zero-PII, SQLi cursor)
 * 3. POST /api/admin/sessions/revoke-all (auth, method, origin/CSRF, confirm validation, multi-session invalidation)
 * 4. Catch-all /api/* JSON 404 (no HTML fallback, no-store, private, noindex, DENY, same-origin)
 * 5. Failed email notification counts, filtering, validation, and data preservation
 * 6. Admin UI SSR & API client contracts for new audit views, revoke-all dialog, and notification filter
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';

import type { AdminEnv, D1Database, D1PreparedStatement, D1Result } from '../functions/lib/adminTypes';
import { ADMIN_CSRF_HEADER, ADMIN_CSRF_VALUE } from '../functions/lib/adminSecurity';
import { ADMIN_SESSION_COOKIE_NAME, createAdminSession } from '../functions/lib/adminSession';
import { handleApiNotFoundRequest } from '../functions/api/[[path]]';
import { handleAdminRetentionDeletionsRequest } from '../functions/api/admin/retention/deletions';
import { handleAdminRetentionGovernanceRequest } from '../functions/api/admin/retention/governance-events';
import { handleAdminRetentionSummaryRequest } from '../functions/api/admin/retention/summary';
import { handleAdminRevokeAllSessionsRequest } from '../functions/api/admin/sessions/revoke-all';
import { handleAdminSubmissionsListRequest } from '../functions/api/admin/submissions';
import {
  fetchAdminDeletionEvents,
  fetchAdminGovernanceEvents,
  fetchAdminSubmissions,
  revokeAllAdminSessions,
} from '../src/lib/admin/adminApi';
import { AdminDashboardPage } from '../src/pages/admin/AdminDashboardPage';
import { AdminRevokeSessionsDialog } from '../src/pages/admin/AdminGovernanceDialogs';
import { AdminRetentionPanel } from '../src/pages/admin/AdminRetentionPanel';

const ORIGIN = 'https://uvora.pages.dev';
const TEST_SESSION_SECRET = 'ops-hardening-session-secret-0123456789abcdef';

let passed = 0;

async function check(label: string, fn: () => void | Promise<void>): Promise<void> {
  await fn();
  passed += 1;
  console.log(`PASS: ${label}`);
}

function toSqlParams(values: unknown[]): SQLInputValue[] {
  return values.map((v) => {
    if (v === undefined || v === null) return null;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'bigint') return v;
    if (v instanceof Uint8Array) return v;
    return String(v);
  });
}

function createSqliteD1Adapter(): { db: D1Database; sqlite: DatabaseSync } {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec(readFileSync(resolve('migrations/0001_admin_v1.sql'), 'utf8'));
  sqlite.exec(readFileSync(resolve('migrations/0002_retention_and_deletion.sql'), 'utf8'));

  function makeStatement(query: string, boundValues: unknown[] = []): D1PreparedStatement {
    return {
      bind(...values: unknown[]) {
        return makeStatement(query, values);
      },
      async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
        const stmt = sqlite.prepare(query);
        const row = stmt.get(...toSqlParams(boundValues)) as Record<string, unknown> | undefined;
        if (!row) return null;
        if (column) return (row[column] as T) ?? null;
        return row as T;
      },
      async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
        const stmt = sqlite.prepare(query);
        const rows = stmt.all(...toSqlParams(boundValues)) as T[];
        return { results: rows, success: true, meta: { changes: 0 } };
      },
      async run(): Promise<D1Result<Record<string, unknown>>> {
        const stmt = sqlite.prepare(query);
        const info = stmt.run(...toSqlParams(boundValues));
        return {
          results: [],
          success: true,
          meta: {
            changes: Number(info.changes ?? 0),
            last_row_id: Number(info.lastInsertRowid ?? 0),
          },
        };
      },
    };
  }

  const db: D1Database = {
    prepare: (q: string) => makeStatement(q),
    async batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]) {
      const results: D1Result<T>[] = [];
      for (const s of statements) {
        results.push((await s.all<T>()) as D1Result<T>);
      }
      return results;
    },
    async exec(query: string) {
      sqlite.exec(query);
      return { count: 1, duration: 0 };
    },
  };

  return { db, sqlite };
}

function makeReq(
  path: string,
  opts: {
    method?: string;
    cookie?: string;
    origin?: string | null;
    csrf?: boolean;
    body?: unknown;
  } = {}
): Request {
  const headers = new Headers();
  if (opts.cookie) headers.set('cookie', opts.cookie);
  if (opts.origin !== null && (opts.method === 'POST' || opts.method === 'PATCH' || opts.method === 'DELETE')) {
    headers.set('origin', opts.origin ?? ORIGIN);
  }
  if (opts.csrf !== false && (opts.method === 'POST' || opts.method === 'PATCH' || opts.method === 'DELETE')) {
    headers.set(ADMIN_CSRF_HEADER, ADMIN_CSRF_VALUE);
  }
  let bodyStr: string | undefined;
  if (opts.body !== undefined) {
    headers.set('content-type', 'application/json');
    bodyStr = JSON.stringify(opts.body);
  }
  return new Request(`${ORIGIN}${path}`, {
    method: opts.method ?? 'GET',
    headers,
    body: bodyStr,
  });
}

function assertPrivateSecurityHeaders(res: Response): void {
  assert.equal(res.headers.get('cache-control'), 'no-store, private');
  assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.equal(res.headers.get('referrer-policy'), 'same-origin');
  assert.match(res.headers.get('content-type') || '', /^application\/json/);
}

async function main() {
  if (typeof globalThis.window === 'undefined') {
    (globalThis as unknown as { window: { setTimeout: typeof setTimeout; clearTimeout: typeof clearTimeout } }).window = {
      setTimeout,
      clearTimeout,
    };
  }

  const { db, sqlite } = createSqliteD1Adapter();
  const env: AdminEnv = { UVORA_DB: db, ADMIN_SESSION_SECRET: TEST_SESSION_SECRET };

  // Seed 3 deletion_events and 3 governance_events (non-PII hashes)
  const rawSecretId = 'uvc_deadbeef-dead-4eef-8eef-deadbeef0001';
  for (let i = 1; i <= 3; i += 1) {
    sqlite
      .prepare(
        `INSERT INTO deletion_events (
           id, submission_id_hash, submission_type, submission_category,
           deleted_note_count, source, reason, cleanup_run_id, deleted_at
         ) VALUES (?, ?, 'contact', 'general', ?, 'admin_manual', 'operator_manual_delete', NULL, ?)`
      )
      .run(`uvd_11111111-1111-4111-8111-00000000000${i}`, `hash_del_${i}_${'a'.repeat(54)}`, i - 1, `2026-12-20T0${i}:00:00.000Z`);

    sqlite
      .prepare(
        `INSERT INTO governance_events (
           id, submission_id_hash, submission_type, submission_category,
           action, reason, source, created_at
         ) VALUES (?, ?, 'contact', 'copyright_content', ?, ?, 'admin_manual', ?)`
      )
      .run(
        `uvg_22222222-2222-4222-8222-00000000000${i}`,
        `hash_gov_${i}_${'b'.repeat(54)}`,
        i % 2 === 1 ? 'hold_set' : 'hold_released',
        `Standard hold audit entry ${i}`,
        `2026-12-21T0${i}:00:00.000Z`
      );
  }

  // Seed submissions with all 3 notification statuses
  sqlite
    .prepare(
      `INSERT INTO submissions (
         id, type, category, name, email, subject, message, steps,
         source_path, browser_context_json, status, notification_status,
         notification_provider, idempotency_key_hash, created_at, updated_at,
         resolved_at, archived_at, reopened_at, retention_anchor_at,
         legal_hold, hold_reason, hold_set_at
       ) VALUES
       ('uvc_aaaa1111-1111-4111-8111-000000000001', 'contact', 'general', 'Alice', 'alice@example.com', 'Failed email test', 'Important message preserved in D1.', NULL, '/contact', NULL, 'new', 'failed', NULL, NULL, '2026-12-22T01:00:00.000Z', '2026-12-22T01:00:00.000Z', NULL, NULL, NULL, NULL, 0, NULL, NULL),
       ('uvc_aaaa1111-1111-4111-8111-000000000002', 'feedback', 'bug_report', NULL, 'bob@example.com', 'Accepted email test', 'Feedback preserved in D1.', NULL, '/feedback', NULL, 'new', 'accepted', 'resend', NULL, '2026-12-22T02:00:00.000Z', '2026-12-22T02:00:00.000Z', NULL, NULL, NULL, NULL, 0, NULL, NULL),
       ('uvc_aaaa1111-1111-4111-8111-000000000003', 'contact', 'privacy_request', 'Cara', 'cara@example.com', 'Unconfigured email test', 'Privacy request message.', NULL, '/contact', NULL, 'new', 'not_configured', NULL, NULL, '2026-12-22T03:00:00.000Z', '2026-12-22T03:00:00.000Z', NULL, NULL, NULL, NULL, 1, 'Protected category', '2026-12-22T03:00:00.000Z')`
    )
    .run();

  const sessionA = await createAdminSession(db);
  const sessionB = await createAdminSession(db);
  const sessionC = await createAdminSession(db);
  const cookieA = `${ADMIN_SESSION_COOKIE_NAME}=${sessionA.token}`;
  const cookieB = `${ADMIN_SESSION_COOKIE_NAME}=${sessionB.token}`;
  const cookieC = `${ADMIN_SESSION_COOKIE_NAME}=${sessionC.token}`;

  await check('Catch-all /api/* returns JSON 404 with private, no-store, noindex headers', async () => {
    const res = handleApiNotFoundRequest();
    assert.equal(res.status, 404);
    assertPrivateSecurityHeaders(res);
    const body = (await res.json()) as { ok: boolean; code: string };
    assert.equal(body.ok, false);
    assert.equal(body.code, 'NOT_FOUND');
  });

  await check('GET /api/admin/retention/deletions enforces auth, method, limits, pagination, and zero PII', async () => {
    const postRes = await handleAdminRetentionDeletionsRequest({
      request: makeReq('/api/admin/retention/deletions', { method: 'POST', cookie: cookieA }),
      env,
    });
    assert.equal(postRes.status, 405);
    assert.equal(postRes.headers.get('allow'), 'GET');

    const unauthRes = await handleAdminRetentionDeletionsRequest({
      request: makeReq('/api/admin/retention/deletions'),
      env,
    });
    assert.equal(unauthRes.status, 401);
    assertPrivateSecurityHeaders(unauthRes);

    for (const badLimit of ['0', '-1', '51', 'abc']) {
      const badRes = await handleAdminRetentionDeletionsRequest({
        request: makeReq(`/api/admin/retention/deletions?limit=${badLimit}`, { cookie: cookieA }),
        env,
      });
      assert.equal(badRes.status, 422);
    }

    const page1Res = await handleAdminRetentionDeletionsRequest({
      request: makeReq('/api/admin/retention/deletions?limit=2', { cookie: cookieA }),
      env,
    });
    assert.equal(page1Res.status, 200);
    assertPrivateSecurityHeaders(page1Res);
    const rawPage1 = await page1Res.text();
    assert.equal(rawPage1.includes(rawSecretId), false);
    assert.equal(rawPage1.includes('alice@example.com'), false);
    const page1 = JSON.parse(rawPage1) as { ok: true; events: Array<{ id: string; submissionIdHash: string }>; nextCursor: string | null };
    assert.equal(page1.events.length, 2);
    assert.equal(page1.events[0].id, 'uvd_11111111-1111-4111-8111-000000000003');
    assert.equal(page1.events[1].id, 'uvd_11111111-1111-4111-8111-000000000002');
    assert.ok(page1.nextCursor);
    const allowedKeys = [
      'cleanupRunId',
      'deletedAt',
      'deletedNoteCount',
      'id',
      'reason',
      'source',
      'submissionCategory',
      'submissionIdHash',
      'submissionType',
    ];
    assert.deepEqual(Object.keys(page1.events[0]).sort(), allowedKeys);

    const page2Res = await handleAdminRetentionDeletionsRequest({
      request: makeReq(`/api/admin/retention/deletions?limit=2&cursor=${encodeURIComponent(page1.nextCursor!)}`, { cookie: cookieA }),
      env,
    });
    const page2 = (await page2Res.json()) as { events: Array<{ id: string }>; nextCursor: string | null };
    assert.equal(page2.events.length, 1);
    assert.equal(page2.events[0].id, 'uvd_11111111-1111-4111-8111-000000000001');
    assert.equal(page2.nextCursor, null);

    // Malformed / SQLi cursor safely ignored without throwing
    const sqliRes = await handleAdminRetentionDeletionsRequest({
      request: makeReq("/api/admin/retention/deletions?limit=2&cursor='OR+1=1--", { cookie: cookieA }),
      env,
    });
    assert.equal(sqliRes.status, 200);
  });

  await check('GET /api/admin/retention/governance-events enforces auth, method, limits, pagination, and zero PII', async () => {
    const delRes = await handleAdminRetentionGovernanceRequest({
      request: makeReq('/api/admin/retention/governance-events', { method: 'DELETE', cookie: cookieA }),
      env,
    });
    assert.equal(delRes.status, 405);

    const unauthRes = await handleAdminRetentionGovernanceRequest({
      request: makeReq('/api/admin/retention/governance-events'),
      env,
    });
    assert.equal(unauthRes.status, 401);
    assertPrivateSecurityHeaders(unauthRes);

    const badRes = await handleAdminRetentionGovernanceRequest({
      request: makeReq('/api/admin/retention/governance-events?limit=99', { cookie: cookieA }),
      env,
    });
    assert.equal(badRes.status, 422);

    const page1Res = await handleAdminRetentionGovernanceRequest({
      request: makeReq('/api/admin/retention/governance-events?limit=2', { cookie: cookieA }),
      env,
    });
    assert.equal(page1Res.status, 200);
    assertPrivateSecurityHeaders(page1Res);
    const page1 = (await page1Res.json()) as { events: Array<{ id: string; action: string }>; nextCursor: string | null };
    assert.equal(page1.events.length, 2);
    assert.equal(page1.events[0].id, 'uvg_22222222-2222-4222-8222-000000000003');
    assert.equal(page1.events[1].id, 'uvg_22222222-2222-4222-8222-000000000002');
    assert.ok(page1.nextCursor);
    const allowedKeys = [
      'action',
      'createdAt',
      'id',
      'reason',
      'source',
      'submissionCategory',
      'submissionIdHash',
      'submissionType',
    ];
    assert.deepEqual(Object.keys(page1.events[0]).sort(), allowedKeys);

    const page2Res = await handleAdminRetentionGovernanceRequest({
      request: makeReq(`/api/admin/retention/governance-events?limit=2&cursor=${encodeURIComponent(page1.nextCursor!)}`, { cookie: cookieA }),
      env,
    });
    const page2 = (await page2Res.json()) as { events: Array<{ id: string }>; nextCursor: string | null };
    assert.equal(page2.events.length, 1);
    assert.equal(page2.events[0].id, 'uvg_22222222-2222-4222-8222-000000000001');
    assert.equal(page2.nextCursor, null);
  });

  await check('Failed notification counts, filter, validation, and data preservation work accurately', async () => {
    const allRes = await handleAdminSubmissionsListRequest({
      request: makeReq('/api/admin/submissions', { cookie: cookieA }),
      env,
    });
    assert.equal(allRes.status, 200);
    const allBody = (await allRes.json()) as {
      counts: { failedNotifications: number };
      items: Array<{ id: string; notificationStatus: string; preview: string }>;
    };
    assert.equal(allBody.counts.failedNotifications, 1);
    assert.equal(allBody.items.length, 3);

    const failedRes = await handleAdminSubmissionsListRequest({
      request: makeReq('/api/admin/submissions?notificationStatus=failed', { cookie: cookieA }),
      env,
    });
    assert.equal(failedRes.status, 200);
    const failedBody = (await failedRes.json()) as {
      items: Array<{ id: string; notificationStatus: string; preview: string }>;
    };
    assert.equal(failedBody.items.length, 1);
    assert.equal(failedBody.items[0].id, 'uvc_aaaa1111-1111-4111-8111-000000000001');
    assert.equal(failedBody.items[0].notificationStatus, 'failed');
    assert.equal(failedBody.items[0].preview, 'Important message preserved in D1.');

    const invalidFilterRes = await handleAdminSubmissionsListRequest({
      request: makeReq('/api/admin/submissions?notificationStatus=bogus', { cookie: cookieA }),
      env,
    });
    assert.equal(invalidFilterRes.status, 400);

    const sumRes = await handleAdminRetentionSummaryRequest({
      request: makeReq('/api/admin/retention/summary', { cookie: cookieA }),
      env,
    });
    const sumBody = (await sumRes.json()) as { counts: { failedNotificationsCount: number } };
    assert.equal(sumBody.counts.failedNotificationsCount, 1);
  });

  await check('POST /api/admin/sessions/revoke-all enforces method, origin, CSRF, auth, confirmation, and kills all active cookies', async () => {
    // Method check
    const getRes = await handleAdminRevokeAllSessionsRequest({
      request: makeReq('/api/admin/sessions/revoke-all', { method: 'GET', cookie: cookieA }),
      env,
    });
    assert.equal(getRes.status, 405);
    assert.equal(getRes.headers.get('allow'), 'POST');

    // Origin check
    const badOriginRes = await handleAdminRevokeAllSessionsRequest({
      request: makeReq('/api/admin/sessions/revoke-all', {
        method: 'POST',
        cookie: cookieA,
        origin: 'https://evil.example',
        body: { confirm: true },
      }),
      env,
    });
    assert.equal(badOriginRes.status, 403);

    // CSRF header check
    const noCsrfRes = await handleAdminRevokeAllSessionsRequest({
      request: makeReq('/api/admin/sessions/revoke-all', {
        method: 'POST',
        cookie: cookieA,
        csrf: false,
        body: { confirm: true },
      }),
      env,
    });
    assert.equal(noCsrfRes.status, 403);

    // Auth check
    const noAuthRes = await handleAdminRevokeAllSessionsRequest({
      request: makeReq('/api/admin/sessions/revoke-all', {
        method: 'POST',
        body: { confirm: true },
      }),
      env,
    });
    assert.equal(noAuthRes.status, 401);

    // Confirmation validation
    for (const badBody of [{}, { confirm: false }, { confirm: true, extra: 1 }]) {
      const badRes = await handleAdminRevokeAllSessionsRequest({
        request: makeReq('/api/admin/sessions/revoke-all', {
          method: 'POST',
          cookie: cookieA,
          body: badBody,
        }),
        env,
      });
      assert.equal(badRes.status, 422);
    }

    // Valid revocation kills all 3 sessions immediately
    const okRes = await handleAdminRevokeAllSessionsRequest({
      request: makeReq('/api/admin/sessions/revoke-all', {
        method: 'POST',
        cookie: cookieA,
        body: { confirm: true },
      }),
      env,
    });
    assert.equal(okRes.status, 200);
    assertPrivateSecurityHeaders(okRes);
    assert.match(okRes.headers.get('set-cookie') || '', /Max-Age=0/);
    const okBody = (await okRes.json()) as { ok: true; authenticated: false; revokedCount: number };
    assert.equal(okBody.authenticated, false);
    assert.equal(okBody.revokedCount, 3);

    // Every previously active cookie (A, B, C) must now fail with 401 immediately
    for (const staleCookie of [cookieA, cookieB, cookieC]) {
      const subRes = await handleAdminSubmissionsListRequest({
        request: makeReq('/api/admin/submissions', { cookie: staleCookie }),
        env,
      });
      assert.equal(subRes.status, 401);

      const delAuditRes = await handleAdminRetentionDeletionsRequest({
        request: makeReq('/api/admin/retention/deletions', { cookie: staleCookie }),
        env,
      });
      assert.equal(delAuditRes.status, 401);
    }
  });

  await check('Admin UI components & API client contracts match hardening controls', async () => {
    const dialogHtml = renderToStaticMarkup(
      createElement(AdminRevokeSessionsDialog, {
        open: true,
        submitting: false,
        error: null,
        onCancel: () => undefined,
        onConfirm: () => undefined,
      })
    );
    assert.match(dialogHtml, /Revoke all active sessions/);
    assert.match(dialogHtml, /including this device/);
    assert.match(dialogHtml, /type="checkbox"/);

    const retentionHtml = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(AdminRetentionPanel, { onUnauthorized: () => undefined })
      )
    );
    assert.match(retentionHtml, /Deletion audit log/);
    assert.match(retentionHtml, /Legal-hold audit log/);
    assert.match(retentionHtml, /Session security/);
    assert.match(retentionHtml, /Sign out all devices/);

    const dashHtml = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(AdminDashboardPage, { onUnauthorized: () => undefined })
      )
    );
    assert.match(dashHtml, /admin-notification-filter/);
    assert.match(dashHtml, /Email failed/);

    const origFetch = globalThis.fetch;
    const seen: Array<{ url: string; init?: RequestInit }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      seen.push({ url: String(input), init });
      return new Response(JSON.stringify({ ok: true, authenticated: false, revokedCount: 0, events: [], nextCursor: null, items: [], counts: { inbox: 0, contact: 0, feedback: 0, archived: 0, newCount: 0, failedNotifications: 0 } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    try {
      await revokeAllAdminSessions();
      await fetchAdminDeletionEvents({ limit: 5 });
      await fetchAdminGovernanceEvents({ limit: 5 });
      await fetchAdminSubmissions({ type: 'all', status: 'all', notificationStatus: 'failed', q: '' });

      assert.equal(seen[0].url, '/api/admin/sessions/revoke-all');
      assert.equal(seen[0].init?.method, 'POST');
      assert.equal(seen[0].init?.cache, 'no-store');
      assert.equal(seen[0].init?.credentials, 'same-origin');
      assert.equal((seen[0].init?.headers as Record<string, string>)['X-UVORA-ADMIN-REQUEST'], '1');
      assert.equal(seen[0].init?.body, JSON.stringify({ confirm: true }));
      assert.equal(seen[1].url, '/api/admin/retention/deletions?limit=5');
      assert.equal(seen[2].url, '/api/admin/retention/governance-events?limit=5');
      assert.match(seen[3].url, /notificationStatus=failed/);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  sqlite.close();
  console.log(`PASS verify-ops-hardening: ${passed} checks passed.`);
}

main().catch((err) => {
  console.error('FAIL verify-ops-hardening:', err);
  process.exit(1);
});
