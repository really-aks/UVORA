/**
 * UVORA Admin V1 — Store-First Submissions, Notification Fallback, Filtering,
 * Pagination, Status Lifecycle & Private Notes Verification Suite
 *
 * Uses built-in Node.js `node:sqlite` (`DatabaseSync`) with `migrations/0001_admin_v1.sql`
 * and exercises real Contact, Feedback, and Admin API handlers end-to-end.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { resolve } from 'node:path';

import type { AdminEnv, D1Database, D1PreparedStatement, D1Result } from '../functions/lib/adminTypes';
import {
  type SubmissionEnv,
  resetInMemoryGuardsForTests,
} from '../functions/lib/submission';
import { DEFAULT_PBKDF2_ITERATIONS, encodePasswordHash } from '../functions/lib/adminAuth';
import { ADMIN_CSRF_HEADER, ADMIN_CSRF_VALUE, sha256Hex } from '../functions/lib/adminSecurity';
import { MAX_NOTE_LENGTH, persistContactSubmission, persistFeedbackSubmission } from '../functions/lib/adminSubmissions';
import { handleContactRequest } from '../functions/api/contact';
import { handleFeedbackRequest } from '../functions/api/feedback';
import { handleAdminLoginRequest } from '../functions/api/admin/login';
import { handleAdminSubmissionsListRequest } from '../functions/api/admin/submissions';
import { handleAdminSubmissionDetailRequest } from '../functions/api/admin/submissions/[id]';
import { handleAdminStatusUpdateRequest } from '../functions/api/admin/submissions/[id]/status';
import { handleAdminNoteCreateRequest } from '../functions/api/admin/submissions/[id]/notes';

const ORIGIN = 'https://uvora.pages.dev';
const TEST_PASSWORD = 'Uv0ra-Admin-Submissions-Pass!2026';
const TEST_SESSION_SECRET = 'test-session-secret-submissions-0123456789abcdef0123456789';

let passed = 0;
async function checkAsync(_label: string, fn: () => Promise<void>): Promise<void> {
  await fn();
  passed += 1;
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
  const queryMap = new WeakMap<D1PreparedStatement, string>();

  function makeStatement(query: string, boundValues: unknown[] = []): D1PreparedStatement {
    const stmtObj: D1PreparedStatement = {
      bind(...values: unknown[]) {
        return makeStatement(query, values);
      },
      async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
        const row = sqlite.prepare(query).get(...toSqlParams(boundValues)) as
          | Record<string, unknown>
          | undefined;
        if (!row) return null;
        if (column) return (row[column] as T) ?? null;
        return row as T;
      },
      async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
        const rows = sqlite.prepare(query).all(...toSqlParams(boundValues)) as T[];
        return { results: rows, success: true, meta: { changes: 0 } };
      },
      async run(): Promise<D1Result<Record<string, unknown>>> {
        const info = sqlite.prepare(query).run(...toSqlParams(boundValues));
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
    queryMap.set(stmtObj, query);
    return stmtObj;
  }

  const db: D1Database = {
    prepare(query: string) {
      return makeStatement(query);
    },
    async batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      sqlite.exec('BEGIN');
      try {
        const out: D1Result<T>[] = [];
        for (const stmt of statements) {
          const sql = queryMap.get(stmt) ?? '';
          if (/^\s*(SELECT|WITH|PRAGMA)\b/i.test(sql)) {
            out.push(await stmt.all<T>());
          } else {
            out.push((await stmt.run()) as D1Result<T>);
          }
        }
        sqlite.exec('COMMIT');
        return out;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },
    async exec(query: string) {
      sqlite.exec(query);
      return { count: 1, duration: 0 };
    },
  };

  return { db, sqlite };
}

function createFailingD1Adapter(): D1Database {
  const err = () => Promise.reject(new Error('Simulated D1 outage'));
  const stmt: D1PreparedStatement = {
    bind() {
      return stmt;
    },
    first: err,
    all: err,
    run: err,
  };
  return {
    prepare: () => stmt,
    batch: err,
    exec: err,
  };
}

function makePublicPost(path: string, payload: unknown, ip: string, contentType = 'application/json'): Request {
  return new Request(`${ORIGIN}${path}`, {
    method: 'POST',
    headers: {
      Origin: ORIGIN,
      'Content-Type': contentType,
      'cf-connecting-ip': ip,
    },
    body: typeof payload === 'string' ? payload : JSON.stringify(payload),
  });
}

function makeAdminReq(
  path: string,
  cookie: string,
  options: { method?: string; body?: unknown } = {}
): Request {
  const headers = new Headers({
    Origin: ORIGIN,
    [ADMIN_CSRF_HEADER]: ADMIN_CSRF_VALUE,
    Cookie: cookie,
  });
  let body: string | undefined;
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(options.body);
  }
  return new Request(`${ORIGIN}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body,
  });
}

async function run(): Promise<void> {
  resetInMemoryGuardsForTests();
  const { db, sqlite } = createSqliteD1Adapter();
  const passwordHash = await encodePasswordHash(TEST_PASSWORD, { iterations: DEFAULT_PBKDF2_ITERATIONS });
  const adminEnv: AdminEnv = {
    UVORA_DB: db,
    ADMIN_PASSWORD_HASH: passwordHash,
    ADMIN_SESSION_SECRET: TEST_SESSION_SECRET,
  };

  const emailProviderEnv: SubmissionEnv = {
    UVORA_DB: db,
    EMAIL_PROVIDER: 'resend',
    RESEND_API_KEY: 're_test_key_placeholder',
    CONTACT_FROM_EMAIL: 'noreply@example.invalid',
    CONTACT_RECIPIENT_EMAIL: 'inbox@example.invalid',
  };

  // Obtain admin session cookie
  const loginRes = await handleAdminLoginRequest({
    request: new Request(`${ORIGIN}/api/admin/login`, {
      method: 'POST',
      headers: {
        Origin: ORIGIN,
        'Content-Type': 'application/json',
        [ADMIN_CSRF_HEADER]: ADMIN_CSRF_VALUE,
        'cf-connecting-ip': '198.51.100.5',
      },
      body: JSON.stringify({ password: TEST_PASSWORD }),
    }),
    env: adminEnv,
  });
  assert.equal(loginRes.status, 200);
  const cookie = (loginRes.headers.get('set-cookie') || '').split(';')[0] || '';

  // 1. Contact saved to D1 even when email provider is NOT configured
  let contactId = '';
  const contactIdempotencyKey = 'contact-idem-key-0001-unique';
  await checkAsync('Contact persists to D1 with notificationStatus=not_configured when email unconfigured', async () => {
    let emailCalls = 0;
    const mockFetch: typeof fetch = async () => {
      emailCalls += 1;
      return new Response('{}', { status: 200 });
    };

    const res = await handleContactRequest(
      {
        request: makePublicPost(
          '/api/contact',
          {
            category: 'general',
            name: 'Alice Tester\r\nInjected',
            email: 'alice@example.invalid',
            subject: 'Question about PDF merging',
            message: 'Hello UVORA team, I have a question about local processing.',
            routePath: '/contact?utm_source=test',
            idempotencyKey: contactIdempotencyKey,
            website: '',
          },
          '192.0.2.1'
        ),
        env: { UVORA_DB: db },
      },
      mockFetch
    );

    assert.equal(res.status, 200);
    assert.equal(emailCalls, 0);
    const body = (await res.json()) as Record<string, unknown>;
    assert.equal(body.ok, true);
    assert.equal(body.stored, true);
    assert.equal(body.notificationStatus, 'not_configured');
    contactId = String(body.requestId);
    assert.ok(contactId.startsWith('uvc_'));

    const row = sqlite.prepare('SELECT * FROM submissions WHERE id = ?').get(contactId) as Record<string, unknown>;
    assert.ok(row);
    assert.equal(row.type, 'contact');
    assert.equal(row.source_path, '/contact', 'query string must be stripped from source_path');
    assert.ok(!String(row.name).includes('\r'), 'CRLF must be stripped from single-line fields');
    assert.equal(row.notification_status, 'not_configured');
    assert.equal(row.idempotency_key_hash, await sha256Hex(`contact:${contactIdempotencyKey}`));
    assert.notEqual(row.idempotency_key_hash, contactIdempotencyKey, 'raw idempotency key must not be stored');
  });

  // 2. Contact idempotency deduplicates retries (both RAM hit AND cross-isolate D1 hit)
  await checkAsync('Idempotent Contact retries return consistent stored/duplicate/notificationStatus across RAM and D1', async () => {
    let emailCalls = 0;
    const contactDupPayload = {
      category: 'general',
      name: 'Alice Tester',
      email: 'alice@example.invalid',
      subject: 'Question about PDF merging',
      message: 'Hello UVORA team, I have a question about local processing.',
      routePath: '/contact',
      idempotencyKey: contactIdempotencyKey,
      website: '',
    };

    // 2a. Same-isolate RAM duplicate hit
    const resRam = await handleContactRequest(
      {
        request: makePublicPost('/api/contact', contactDupPayload, '192.0.2.2'),
        env: emailProviderEnv,
      },
      async () => {
        emailCalls += 1;
        return new Response('{"id":"email_1"}', { status: 200 });
      }
    );
    assert.equal(resRam.status, 200);
    assert.equal(emailCalls, 0);
    const bodyRam = (await resRam.json()) as Record<string, unknown>;
    assert.equal(bodyRam.stored, true);
    assert.equal(bodyRam.duplicate, true);
    assert.equal(bodyRam.notificationStatus, 'not_configured');
    assert.equal(bodyRam.requestId, contactId);
    assert.ok(String(bodyRam.note).includes('UVORA inbox'));

    // 2b. Cross-isolate D1 duplicate hit (simulate fresh isolate with empty RAM cache)
    resetInMemoryGuardsForTests();
    const resD1 = await handleContactRequest(
      {
        request: makePublicPost('/api/contact', contactDupPayload, '192.0.2.12'),
        env: emailProviderEnv,
      },
      async () => {
        emailCalls += 1;
        return new Response('{"id":"email_2"}', { status: 200 });
      }
    );
    assert.equal(resD1.status, 200);
    assert.equal(emailCalls, 0);
    const bodyD1 = (await resD1.json()) as Record<string, unknown>;
    assert.equal(bodyD1.stored, true);
    assert.equal(bodyD1.duplicate, true);
    assert.equal(bodyD1.notificationStatus, 'not_configured');
    assert.equal(bodyD1.requestId, contactId);
    assert.ok(String(bodyD1.note).includes('UVORA inbox'));

    const countRow = sqlite.prepare('SELECT COUNT(*) AS c FROM submissions').get() as { c: number };
    assert.equal(countRow.c, 1);
  });

  // 3. Feedback with browser context opted-in + optional email accepted
  let feedbackId = '';
  await checkAsync('Feedback saves consented browser context and records accepted notification', async () => {
    let emailCalls = 0;
    const res = await handleFeedbackRequest(
      {
        request: makePublicPost(
          '/api/feedback',
          {
            category: 'bug_report',
            summary: '100% export glitch_check',
            message: 'Steps triggered a minor layout issue on mobile viewport.',
            steps: '1. Open tool\n2. Resize to 360px',
            replyEmail: 'bob@example.invalid',
            routePath: '/feedback?ref=footer',
            browserContext: 'Desktop Chrome 140 / 1440x900',
            idempotencyKey: 'feedback-idem-key-0001-unique',
            website: '',
          },
          '192.0.2.3'
        ),
        env: emailProviderEnv,
      },
      async () => {
        emailCalls += 1;
        return new Response('{"id":"resend_msg_1"}', { status: 200 });
      }
    );

    assert.equal(res.status, 200);
    assert.equal(emailCalls, 1);
    const body = (await res.json()) as Record<string, unknown>;
    assert.equal(body.stored, true);
    assert.equal(body.notificationStatus, 'accepted');
    assert.equal(body.provider, 'resend');
    feedbackId = String(body.requestId);

    const row = sqlite.prepare('SELECT * FROM submissions WHERE id = ?').get(feedbackId) as Record<string, unknown>;
    assert.equal(row.type, 'feedback');
    assert.equal(row.notification_status, 'accepted');
    assert.equal(row.notification_provider, 'resend');
    assert.ok(String(row.browser_context_json).includes('Desktop Chrome 140'));
  });

  // 4. Feedback opted-out of browser context + email provider outage still saves to D1
  await checkAsync('Feedback stores NULL browser_context when opted out and still succeeds if email provider throws', async () => {
    const res = await handleFeedbackRequest(
      {
        request: makePublicPost(
          '/api/feedback',
          {
            category: 'feature_suggestion',
            summary: 'Add keyboard shortcut hint',
            message: 'A subtle keyboard shortcut guide would be helpful for daily use.',
            routePath: '/feedback',
            browserContext: '',
            idempotencyKey: 'feedback-idem-key-0002-unique',
            website: '',
          },
          '192.0.2.4'
        ),
        env: emailProviderEnv,
      },
      async () => {
        throw new Error('Network error contacting Resend');
      }
    );

    assert.equal(res.status, 200);
    const body = (await res.json()) as Record<string, unknown>;
    assert.equal(body.stored, true);
    assert.equal(body.notificationStatus, 'failed');

    const row = sqlite
      .prepare('SELECT browser_context_json, notification_status FROM submissions WHERE id = ?')
      .get(String(body.requestId)) as Record<string, unknown>;
    assert.equal(row.browser_context_json, null);
    assert.equal(row.notification_status, 'failed');
  });

  // 5. D1 outage returns honest 503 and does NOT send email
  await checkAsync('D1 failure returns 503 STORAGE_UNAVAILABLE and never sends email', async () => {
    let emailCalls = 0;
    const res = await handleContactRequest(
      {
        request: makePublicPost(
          '/api/contact',
          {
            category: 'general',
            name: 'Outage Tester',
            email: 'outage@example.invalid',
            subject: 'Should fail cleanly',
            message: 'Testing that D1 outages do not falsely claim acceptance.',
            routePath: '/contact',
            idempotencyKey: 'contact-idem-outage-0001',
            website: '',
          },
          '192.0.2.5'
        ),
        env: { ...emailProviderEnv, UVORA_DB: createFailingD1Adapter() },
      },
      async () => {
        emailCalls += 1;
        return new Response('{"id":"should_not_send"}', { status: 200 });
      }
    );

    assert.equal(res.status, 503);
    assert.equal(emailCalls, 0);
    const body = (await res.json()) as Record<string, unknown>;
    assert.equal(body.ok, false);
    assert.equal(body.code, 'STORAGE_UNAVAILABLE');
  });

  // 6. Existing public validation preserved (honeypot 400, origin 403, content-type 415, oversized 413, invalid 422)
  await checkAsync('Public Contact validations remain enforced with D1 bound', async () => {
    const honeypot = await handleContactRequest({
      request: makePublicPost(
        '/api/contact',
        {
          category: 'general',
          name: 'Bot',
          email: 'bot@example.invalid',
          subject: 'Spam',
          message: 'Spam message body long enough to pass length check.',
          routePath: '/contact',
          idempotencyKey: 'bot-idem-123456',
          website: 'https://spam.example',
        },
        '192.0.2.6'
      ),
      env: { UVORA_DB: db },
    });
    assert.equal(honeypot.status, 400);

    const crossOrigin = await handleContactRequest({
      request: new Request(`${ORIGIN}/api/contact`, {
        method: 'POST',
        headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
        body: '{}',
      }),
      env: { UVORA_DB: db },
    });
    assert.equal(crossOrigin.status, 403);

    const badCt = await handleContactRequest({
      request: makePublicPost('/api/contact', 'hello', '192.0.2.7', 'text/plain'),
      env: { UVORA_DB: db },
    });
    assert.equal(badCt.status, 415);

    const oversized = await handleContactRequest({
      request: makePublicPost(
        '/api/contact',
        { message: 'x'.repeat(20_000) },
        '192.0.2.8'
      ),
      env: { UVORA_DB: db },
    });
    assert.equal(oversized.status, 413);

    const invalid = await handleContactRequest({
      request: makePublicPost(
        '/api/contact',
        { category: 'general', email: 'not-an-email', message: 'hi' },
        '192.0.2.9'
      ),
      env: { UVORA_DB: db },
    });
    assert.equal(invalid.status, 422);
  });

  // 7. Filtering & literal wildcard search
  await checkAsync('Admin list separates Contact/Feedback, escapes LIKE wildcards, and returns real counts', async () => {
    const wildcardRes = await handleAdminSubmissionsListRequest({
      request: makeAdminReq(`/api/admin/submissions?q=${encodeURIComponent('100% export glitch_check')}`, cookie),
      env: adminEnv,
    });
    assert.equal(wildcardRes.status, 200);
    const wildcardBody = (await wildcardRes.json()) as {
      items: Array<{ id: string }>;
      counts: { inbox: number; contact: number; feedback: number; archived: number; newCount: number };
    };
    assert.equal(wildcardBody.items.length, 1);
    assert.equal(wildcardBody.items[0].id, feedbackId);
    assert.equal(wildcardBody.counts.inbox, 3);
    assert.equal(wildcardBody.counts.contact, 1);
    assert.equal(wildcardBody.counts.feedback, 2);
    assert.equal(wildcardBody.counts.archived, 0);
    assert.equal(wildcardBody.counts.newCount, 3);
  });

  // 8. Status transitions & private notes (plain text XSS safety, 4000-char limit)
  await checkAsync('Status lifecycle manages resolved_at and archived filtering; notes enforce limits and stay private', async () => {
    const badStatus = await handleAdminStatusUpdateRequest({
      request: makeAdminReq(`/api/admin/submissions/${contactId}/status`, cookie, {
        method: 'PATCH',
        body: { status: 'deleted' },
      }),
      env: adminEnv,
      params: { id: contactId },
    });
    assert.equal(badStatus.status, 422);

    const resolveRes = await handleAdminStatusUpdateRequest({
      request: makeAdminReq(`/api/admin/submissions/${contactId}/status`, cookie, {
        method: 'PATCH',
        body: { status: 'resolved' },
      }),
      env: adminEnv,
      params: { id: contactId },
    });
    assert.equal(resolveRes.status, 200);
    const resolveBody = (await resolveRes.json()) as { resolvedAt: string | null };
    assert.ok(resolveBody.resolvedAt, 'resolved status must set resolvedAt');

    const archiveRes = await handleAdminStatusUpdateRequest({
      request: makeAdminReq(`/api/admin/submissions/${contactId}/status`, cookie, {
        method: 'PATCH',
        body: { status: 'archived' },
      }),
      env: adminEnv,
      params: { id: contactId },
    });
    assert.equal(archiveRes.status, 200);
    const archiveBody = (await archiveRes.json()) as {
      resolvedAt: string | null;
      archivedAt: string | null;
      retentionAnchorAt: string | null;
    };
    assert.equal(archiveBody.resolvedAt, resolveBody.resolvedAt, 'archiving preserves resolvedAt');
    assert.equal(archiveBody.retentionAnchorAt, resolveBody.resolvedAt, 'archiving preserves retentionAnchorAt');
    assert.ok(archiveBody.archivedAt, 'archiving sets archivedAt');

    // Archived record hidden from active inbox and shown under archived
    const archivedList = await handleAdminSubmissionsListRequest({
      request: makeAdminReq('/api/admin/submissions?status=archived', cookie),
      env: adminEnv,
    });
    const archivedJson = (await archivedList.json()) as { items: Array<{ id: string }> };
    assert.equal(archivedJson.items.length, 1);
    assert.equal(archivedJson.items[0].id, contactId);

    // Notes: reject overflow (>4000), accept plain text HTML string
    const overflowNote = await handleAdminNoteCreateRequest({
      request: makeAdminReq(`/api/admin/submissions/${contactId}/notes`, cookie, {
        method: 'POST',
        body: { note: 'a'.repeat(MAX_NOTE_LENGTH + 1) },
      }),
      env: adminEnv,
      params: { id: contactId },
    });
    assert.equal(overflowNote.status, 422);

    const noteText = 'Internal note: <script>alert("xss")</script> follow up Friday.';
    const addNoteRes = await handleAdminNoteCreateRequest({
      request: makeAdminReq(`/api/admin/submissions/${contactId}/notes`, cookie, {
        method: 'POST',
        body: { note: noteText },
      }),
      env: adminEnv,
      params: { id: contactId },
    });
    assert.equal(addNoteRes.status, 201);

    const detailRes = await handleAdminSubmissionDetailRequest({
      request: makeAdminReq(`/api/admin/submissions/${contactId}`, cookie),
      env: adminEnv,
      params: { id: contactId },
    });
    assert.equal(detailRes.status, 200);
    const detailBody = (await detailRes.json()) as {
      submission: { notes: Array<{ note: string }> };
    };
    assert.equal(detailBody.submission.notes.length, 1);
    assert.equal(detailBody.submission.notes[0].note, noteText);

    // Unknown ID returns 404
    const missingRes = await handleAdminSubmissionDetailRequest({
      request: makeAdminReq('/api/admin/submissions/uvc_00000000-0000-4000-8000-000000000000', cookie),
      env: adminEnv,
      params: { id: 'uvc_00000000-0000-4000-8000-000000000000' },
    });
    assert.equal(missingRes.status, 404);
  });

  // 9. Keyset pagination across > 25 rows with zero duplicates or skips
  await checkAsync('Keyset cursor pagination traverses >25 submissions without duplicates or skips', async () => {
    const baseMs = Date.parse('2026-12-01T12:00:00.000Z');
    for (let i = 0; i < 28; i += 1) {
      const ts = new Date(baseMs + i * 60_000).toISOString();
      if (i % 2 === 0) {
        await persistContactSubmission(
          db,
          {
            kind: 'contact',
            category: 'general',
            name: `User ${i}`,
            email: `user${i}@example.invalid`,
            subject: `Pagination item ${i}`,
            message: `Sample verification message ${i} for keyset pagination.`,
            routePath: '/contact',
            idempotencyKey: `page-contact-${i}`,
            turnstileToken: '',
          },
          ts
        );
      } else {
        await persistFeedbackSubmission(
          db,
          {
            kind: 'feedback',
            category: 'feature_suggestion',
            summary: `Feedback ${i}`,
            message: `Feedback verification message ${i} for keyset pagination.`,
            steps: '',
            replyEmail: '',
            routePath: '/feedback',
            browserContext: '',
            submittedAt: ts,
            idempotencyKey: `page-feedback-${i}`,
            turnstileToken: '',
          },
          ts
        );
      }
    }

    const totalRow = sqlite.prepare('SELECT COUNT(*) AS c FROM submissions').get() as { c: number };
    assert.equal(totalRow.c, 31);

    const seen = new Set<string>();
    let cursor: string | null = null;
    let pages = 0;
    do {
      const qs = cursor ? `?limit=10&cursor=${encodeURIComponent(cursor)}` : '?limit=10';
      const pageRes = await handleAdminSubmissionsListRequest({
        request: makeAdminReq(`/api/admin/submissions${qs}`, cookie),
        env: adminEnv,
      });
      assert.equal(pageRes.status, 200);
      const pageBody = (await pageRes.json()) as {
        items: Array<{ id: string }>;
        nextCursor: string | null;
      };
      for (const item of pageBody.items) {
        assert.ok(!seen.has(item.id), `duplicate item ${item.id} across pagination pages`);
        seen.add(item.id);
      }
      cursor = pageBody.nextCursor;
      pages += 1;
      assert.ok(pages <= 10, 'pagination loop guard tripped');
    } while (cursor);

    assert.equal(seen.size, totalRow.c, 'pagination must return every row exactly once');
    assert.equal(pages, 4);
  });

  // 10. Direct duplicate race handling on persistContactSubmission
  await checkAsync('Direct repository deduplicates repeated idempotency key', async () => {
    const first = await persistContactSubmission(db, {
      kind: 'contact',
      category: 'general',
      name: 'Race Tester',
      email: 'race@example.invalid',
      subject: 'Race test',
      message: 'Testing unique idempotency hash deduplication.',
      routePath: '/contact',
      idempotencyKey: 'shared-race-key-001',
      turnstileToken: '',
    });
    const second = await persistContactSubmission(db, {
      kind: 'contact',
      category: 'general',
      name: 'Race Tester',
      email: 'race@example.invalid',
      subject: 'Race test',
      message: 'Testing unique idempotency hash deduplication.',
      routePath: '/contact',
      idempotencyKey: 'shared-race-key-001',
      turnstileToken: '',
    });
    assert.equal(first.duplicate, false);
    assert.equal(second.duplicate, true);
    assert.equal(second.id, first.id);
  });

  // 11. Migration idempotency, FK constraint enforcement, and NULL idempotency coexistence
  await checkAsync('Migration SQL is idempotent, enforces foreign keys, and allows multiple NULL idempotency keys', async () => {
    // Re-running migration must succeed cleanly (CREATE ... IF NOT EXISTS).
    sqlite.exec(readFileSync(resolve('migrations/0001_admin_v1.sql'), 'utf8'));

    // Foreign key must reject orphan notes.
    assert.throws(() => {
      sqlite
        .prepare(
          'INSERT INTO submission_notes (id, submission_id, note, created_at) VALUES (?, ?, ?, ?)'
        )
        .run('uvn_orphan_test', 'uvc_nonexistent', 'orphan note', new Date().toISOString());
    }, /FOREIGN KEY/i);

    // Two submissions without idempotency keys (NULL) must both insert cleanly.
    const noKeyA = await persistContactSubmission(db, {
      kind: 'contact',
      category: 'general',
      name: 'NoKey A',
      email: 'a@example.invalid',
      subject: 'No key A',
      message: 'Message without idempotency key A.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    });
    const noKeyB = await persistContactSubmission(db, {
      kind: 'contact',
      category: 'general',
      name: 'NoKey B',
      email: 'b@example.invalid',
      subject: 'No key B',
      message: 'Message without idempotency key B.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    });
    assert.notEqual(noKeyA.id, noKeyB.id);
  });

  // 12. Feedback idempotency consistency (RAM + cross-isolate D1 preserving real notificationStatus)
  await checkAsync('Feedback retries preserve stored=true, duplicate=true, and real notificationStatus across RAM and D1', async () => {
    resetInMemoryGuardsForTests();
    const fbKey = 'feedback-idem-consistency-001';
    let emailCalls = 0;
    const mockFetch: typeof fetch = async () => {
      emailCalls += 1;
      return new Response('{"id":"fb_email_1"}', { status: 200 });
    };
    const fbPayload = {
      category: 'feature_suggestion',
      summary: 'Idempotency consistency test',
      message: 'Verifying Feedback duplicate responses stay consistent across RAM and D1.',
      routePath: '/feedback',
      browserContext: '',
      idempotencyKey: fbKey,
      website: '',
    };

    const firstRes = await handleFeedbackRequest(
      { request: makePublicPost('/api/feedback', fbPayload, '192.0.2.30'), env: emailProviderEnv },
      mockFetch
    );
    const firstBody = (await firstRes.json()) as Record<string, unknown>;
    assert.equal(firstRes.status, 200);
    assert.equal(firstBody.stored, true);
    assert.equal(firstBody.notificationStatus, 'accepted');
    assert.equal(emailCalls, 1);

    // Same-isolate RAM retry
    const ramDupRes = await handleFeedbackRequest(
      { request: makePublicPost('/api/feedback', fbPayload, '192.0.2.31'), env: emailProviderEnv },
      mockFetch
    );
    const ramDupBody = (await ramDupRes.json()) as Record<string, unknown>;
    assert.equal(ramDupRes.status, 200);
    assert.equal(ramDupBody.stored, true);
    assert.equal(ramDupBody.duplicate, true);
    assert.equal(ramDupBody.notificationStatus, 'accepted');
    assert.equal(ramDupBody.requestId, firstBody.requestId);
    assert.equal(emailCalls, 1);

    // Cross-isolate D1 retry (RAM wiped)
    resetInMemoryGuardsForTests();
    const d1DupRes = await handleFeedbackRequest(
      { request: makePublicPost('/api/feedback', fbPayload, '192.0.2.32'), env: emailProviderEnv },
      mockFetch
    );
    const d1DupBody = (await d1DupRes.json()) as Record<string, unknown>;
    assert.equal(d1DupRes.status, 200);
    assert.equal(d1DupBody.stored, true);
    assert.equal(d1DupBody.duplicate, true);
    assert.equal(d1DupBody.notificationStatus, 'accepted');
    assert.equal(d1DupBody.requestId, firstBody.requestId);
    assert.equal(emailCalls, 1);
  });

  // 13. Cross-type isolation & concurrent duplicate requests
  await checkAsync('Shared idempotencyKey isolates Contact vs Feedback and handles concurrent retries safely', async () => {
    resetInMemoryGuardsForTests();
    const sharedKey = 'shared-cross-type-concurrent-001';
    let contactEmails = 0;
    let feedbackEmails = 0;

    // 5 concurrent Contact requests with identical key
    const contactBatch = await Promise.all(
      [1, 2, 3, 4, 5].map((idx) =>
        handleContactRequest(
          {
            request: makePublicPost(
              '/api/contact',
              {
                category: 'general',
                name: 'Concurrent Contact',
                email: 'cc@example.invalid',
                subject: 'Concurrent contact',
                message: 'Testing concurrent Contact idempotency deduplication.',
                routePath: '/contact',
                idempotencyKey: sharedKey,
                website: '',
              },
              `192.0.2.4${idx}`
            ),
            env: emailProviderEnv,
          },
          async () => {
            contactEmails += 1;
            return new Response('{"id":"cc_email"}', { status: 200 });
          }
        )
      )
    );
    const contactBodies = (await Promise.all(contactBatch.map((r) => r.json()))) as Array<Record<string, unknown>>;
    assert.ok(contactBatch.every((r) => r.status === 200));
    assert.ok(contactBodies.every((b) => b.stored === true));
    const contactIds = new Set(contactBodies.map((b) => String(b.requestId)));
    assert.equal(contactIds.size, 1, 'concurrent Contact retries must collapse to 1 ID');
    assert.equal(contactBodies.filter((b) => b.duplicate === true).length, 4);
    assert.equal(contactEmails, 1, 'concurrent Contact retries must send at most 1 email');

    // 5 concurrent Feedback requests carrying the EXACT SAME raw key must NOT collide with Contact
    const feedbackBatch = await Promise.all(
      [1, 2, 3, 4, 5].map((idx) =>
        handleFeedbackRequest(
          {
            request: makePublicPost(
              '/api/feedback',
              {
                category: 'bug_report',
                summary: 'Concurrent feedback',
                message: 'Testing concurrent Feedback idempotency isolation.',
                routePath: '/feedback',
                browserContext: '',
                idempotencyKey: sharedKey,
                website: '',
              },
              `192.0.2.5${idx}`
            ),
            env: emailProviderEnv,
          },
          async () => {
            feedbackEmails += 1;
            return new Response('{"id":"cf_email"}', { status: 200 });
          }
        )
      )
    );
    const feedbackBodies = (await Promise.all(feedbackBatch.map((r) => r.json()))) as Array<Record<string, unknown>>;
    assert.ok(feedbackBatch.every((r) => r.status === 200));
    assert.ok(feedbackBodies.every((b) => b.stored === true));
    const feedbackIds = new Set(feedbackBodies.map((b) => String(b.requestId)));
    assert.equal(feedbackIds.size, 1, 'concurrent Feedback retries must collapse to 1 ID');
    assert.notEqual(
      [...feedbackIds][0],
      [...contactIds][0],
      'Contact and Feedback must not collide on the same raw idempotencyKey'
    );
    assert.equal(feedbackBodies.filter((b) => b.duplicate === true).length, 4);
    assert.equal(feedbackEmails, 1, 'concurrent Feedback retries must send at most 1 email');

    // Missing UVORA_DB fails closed with 503 STORAGE_UNAVAILABLE (no email-only or RAM fallback)
    const legacyKey = 'legacy-vs-d1-001';
    const unboundContactPayload = {
      category: 'general',
      name: 'Unbound User',
      email: 'unbound@example.invalid',
      subject: 'Unbound test',
      message: 'Requests without UVORA_DB must fail closed even with email secrets.',
      routePath: '/contact',
      idempotencyKey: legacyKey,
      website: '',
    };
    const emailOnlySecrets = {
      EMAIL_PROVIDER: 'resend',
      RESEND_API_KEY: 're_test_key_placeholder',
      CONTACT_FROM_EMAIL: 'noreply@example.invalid',
      CONTACT_RECIPIENT_EMAIL: 'inbox@example.invalid',
    };
    const failOnEmailFetch: typeof fetch = async () => {
      throw new Error('must never call outbound email when UVORA_DB is missing');
    };

    const unboundMissingEnvRes = await handleContactRequest(
      {
        request: makePublicPost('/api/contact', unboundContactPayload, '192.0.2.60'),
        env: emailOnlySecrets,
      },
      failOnEmailFetch
    );
    assert.equal(unboundMissingEnvRes.status, 503);
    const unboundMissingEnvBody = (await unboundMissingEnvRes.json()) as Record<string, unknown>;
    assert.equal(unboundMissingEnvBody.ok, false);
    assert.equal(unboundMissingEnvBody.code, 'STORAGE_UNAVAILABLE');

    // Repeating same idempotencyKey with UVORA_ENV='production' and missing D1 stays 503 (zero RAM cache)
    const unboundProdEnvRes = await handleContactRequest(
      {
        request: makePublicPost('/api/contact', unboundContactPayload, '192.0.2.61'),
        env: { ...emailOnlySecrets, UVORA_ENV: 'production' },
      },
      failOnEmailFetch
    );
    assert.equal(unboundProdEnvRes.status, 503);
    const unboundProdEnvBody = (await unboundProdEnvRes.json()) as Record<string, unknown>;
    assert.equal(unboundProdEnvBody.ok, false);
    assert.equal(unboundProdEnvBody.code, 'STORAGE_UNAVAILABLE');

    // Same key sent when UVORA_DB IS bound MUST still persist to D1 (stored: true)
    const nowBoundRes = await handleContactRequest(
      {
        request: makePublicPost(
          '/api/contact',
          {
            category: 'general',
            name: 'Legacy User',
            email: 'legacy@example.invalid',
            subject: 'Now D1 bound',
            message: 'With UVORA_DB bound, legacy RAM entry must not skip D1 storage.',
            routePath: '/contact',
            idempotencyKey: legacyKey,
            website: '',
          },
          '192.0.2.62'
        ),
        env: { UVORA_DB: db },
      },
      async () => new Response('{}', { status: 200 })
    );
    const nowBoundBody = (await nowBoundRes.json()) as Record<string, unknown>;
    assert.equal(nowBoundRes.status, 200);
    assert.equal(nowBoundBody.stored, true);
    assert.equal(nowBoundBody.duplicate, undefined);
  });

  await checkAsync('Public 503 omits env var names, routePath rejects //, honeypot rejects non-strings, and atomic note rejects missing IDs', async () => {
    // 1. Unconfigured 503 must not disclose server environment variable names
    const uncfgContact = await handleContactRequest({
      request: makePublicPost(
        '/api/contact',
        {
          category: 'general',
          name: 'Test',
          email: 't@example.invalid',
          subject: 'No secrets',
          message: 'Testing unconfigured 503 response body cleanliness.',
          routePath: '/contact',
          idempotencyKey: 'c_uncfg_1',
          website: '',
        },
        '192.0.2.70'
      ),
      env: {},
    });
    assert.equal(uncfgContact.status, 503);
    const uncfgText = await uncfgContact.text();
    for (const key of ['EMAIL_PROVIDER', 'RESEND_API_KEY', 'BREVO_API_KEY', 'CONTACT_FROM_EMAIL', 'CONTACT_RECIPIENT_EMAIL', 'missingKeys']) {
      assert.ok(!uncfgText.includes(key), `contact 503 leaked ${key}`);
    }

    const uncfgFeedback = await handleFeedbackRequest({
      request: makePublicPost(
        '/api/feedback',
        {
          category: 'bug_report',
          summary: 'No secrets',
          message: 'Testing feedback unconfigured 503 cleanliness.',
          routePath: '/feedback',
          idempotencyKey: 'f_uncfg_1',
          website: '',
        },
        '192.0.2.71'
      ),
      env: {},
    });
    assert.equal(uncfgFeedback.status, 503);
    const uncfgFbText = await uncfgFeedback.text();
    assert.ok(!uncfgFbText.includes('missingKeys'));

    // 2. Non-string honeypot rejected as spam (400)
    const spamRes = await handleContactRequest({
      request: makePublicPost(
        '/api/contact',
        {
          category: 'general',
          name: 'Bot',
          email: 'bot@example.invalid',
          subject: 'Spam',
          message: 'Testing non-string honeypot rejection path.',
          routePath: '/contact',
          idempotencyKey: 'c_spam_1',
          website: ['http://spam.invalid'],
        },
        '192.0.2.72'
      ),
      env: { UVORA_DB: db },
    });
    assert.equal(spamRes.status, 400);

    // 3. Protocol-relative routePath '//evil.com' sanitized to '/'
    const protoRelRes = await handleContactRequest({
      request: makePublicPost(
        '/api/contact',
        {
          category: 'general',
          name: 'Visitor',
          email: 'visitor@example.invalid',
          subject: 'Route check',
          message: 'Checking protocol-relative routePath sanitization.',
          routePath: '//evil.example/phish',
          idempotencyKey: 'c_proto_rel_1',
          website: '',
        },
        '192.0.2.73'
      ),
      env: { UVORA_DB: db },
    });
    assert.equal(protoRelRes.status, 200);
    const protoRelBody = (await protoRelRes.json()) as { requestId: string };
    const storedRow = sqlite
      .prepare('SELECT source_path FROM submissions WHERE id = ?')
      .get(protoRelBody.requestId) as { source_path: string };
    assert.equal(storedRow.source_path, '/');

    // 4. Streaming oversized payload rejected with 413 without buffering full payload
    let pulled = 0;
    const bigStream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1;
        controller.enqueue(new Uint8Array(4096).fill(120));
        if (pulled >= 20) controller.close();
      },
    });
    const bigReq = new Request('https://uvora.example/api/contact', {
      method: 'POST',
      headers: {
        Origin: 'https://uvora.example',
        'Content-Type': 'application/json',
        'cf-connecting-ip': '192.0.2.74',
      },
      body: bigStream,
      duplex: 'half',
    } as RequestInit);
    const bigRes = await handleContactRequest({ request: bigReq, env: { UVORA_DB: db } });
    assert.equal(bigRes.status, 413);
    assert.ok(pulled <= 6, `expected early cancel, pulled ${pulled} chunks`);

    // 5. Atomic note creation returns 404 for nonexistent valid submission ID
    const missingId = 'uvc_99999999-9999-4999-8999-999999999999';
    const noteRes = await handleAdminNoteCreateRequest({
      request: new Request(`https://uvora.example/api/admin/submissions/${missingId}/notes`, {
        method: 'POST',
        headers: {
          Origin: 'https://uvora.example',
          [ADMIN_CSRF_HEADER]: ADMIN_CSRF_VALUE,
          'Content-Type': 'application/json',
          Cookie: cookie,
        },
        body: JSON.stringify({ note: 'Should not insert for missing submission.' }),
      }),
      env: adminEnv,
      params: { id: missingId },
    });
    assert.equal(noteRes.status, 404);
  });

  sqlite.close();
  console.log(`PASS verify-admin-submissions: ${passed} submission & dashboard workflow checks passed (real node:sqlite + 0001_admin_v1.sql).`);
}

run().catch((err) => {
  console.error('FAIL verify-admin-submissions:', err);
  process.exit(1);
});
