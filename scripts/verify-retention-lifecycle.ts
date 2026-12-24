/**
 * UVORA Stage 4.1B — Retention Policy, Lifecycle State Machine, Legal Hold & Secure Deletion Suite
 * Exercises migrations/0001_admin_v1.sql -> migrations/0002_retention_and_deletion.sql compatibility,
 * atomic lifecycle transitions, protected categories, legal-hold/release audit trails, atomic
 * individual deletion (incl. rollback and concurrency races), and non-PII read-only retention APIs.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { AdminEnv, D1Database, D1PreparedStatement, D1Result } from '../functions/lib/adminTypes';
import { ADMIN_CSRF_HEADER, ADMIN_CSRF_VALUE, sha256Hex } from '../functions/lib/adminSecurity';
import { ADMIN_SESSION_COOKIE_NAME, createAdminSession } from '../functions/lib/adminSession';
import {
  addSubmissionNote,
  getSubmissionById,
  persistContactSubmission,
  persistFeedbackSubmission,
  updateSubmissionStatus,
} from '../functions/lib/adminSubmissions';
import {
  evaluateRetentionEligibility,
  isCanonicalUtcIso,
  isProtectedCategory,
} from '../functions/lib/retentionPolicy';
import { handleAdminSubmissionsListRequest } from '../functions/api/admin/submissions';
import { handleAdminSubmissionDetailRequest } from '../functions/api/admin/submissions/[id]';
import { handleAdminStatusUpdateRequest } from '../functions/api/admin/submissions/[id]/status';
import { handleAdminHoldUpdateRequest } from '../functions/api/admin/submissions/[id]/hold';
import { handleAdminRetentionSummaryRequest } from '../functions/api/admin/retention/summary';
import { handleAdminRetentionCandidatesRequest } from '../functions/api/admin/retention/candidates';
import { handleAdminRetentionRunsRequest } from '../functions/api/admin/retention/runs';

const ORIGIN = 'https://uvora.pages.dev';
const MIGRATION_0001 = readFileSync(resolve('migrations/0001_admin_v1.sql'), 'utf8');
const MIGRATION_0002 = readFileSync(resolve('migrations/0002_retention_and_deletion.sql'), 'utf8');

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

function createSqliteD1Adapter(options?: {
  apply0002?: boolean;
  failBatchOnStatementIndex?: { value: number | null };
}): { db: D1Database; sqlite: DatabaseSync } {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec(MIGRATION_0001);
  if (options?.apply0002 !== false) {
    sqlite.exec(MIGRATION_0002);
  }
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
        return column ? ((row[column] as T) ?? null) : (row as T);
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
    prepare: (q: string) => makeStatement(q),
    async batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const out: D1Result<T>[] = [];
        for (let i = 0; i < statements.length; i += 1) {
          if (options?.failBatchOnStatementIndex?.value === i) {
            throw new Error(`Simulated batch failure at statement ${i}`);
          }
          const stmt = statements[i];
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

function makeAdminRequest(
  pathname: string,
  opts: {
    method?: string;
    cookie?: string;
    origin?: string | null;
    csrf?: string | null;
    contentType?: string | null;
    body?: unknown;
  } = {}
): Request {
  const method = opts.method ?? 'GET';
  const headers: Record<string, string> = {};
  if (opts.cookie) headers.Cookie = opts.cookie;
  if (opts.origin !== null && method !== 'GET' && method !== 'HEAD') {
    headers.Origin = opts.origin ?? ORIGIN;
  }
  if (opts.csrf !== null && method !== 'GET' && method !== 'HEAD') {
    headers[ADMIN_CSRF_HEADER] = opts.csrf ?? ADMIN_CSRF_VALUE;
  }
  if (opts.contentType !== null && opts.body !== undefined) {
    headers['Content-Type'] = opts.contentType ?? 'application/json';
  }
  return new Request(`${ORIGIN}${pathname}`, {
    method,
    headers,
    ...(opts.body !== undefined
      ? { body: typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body) }
      : {}),
  });
}

async function main() {
  // 1. Legacy 0001 -> 0002 migration compatibility
  await check('Additive migration 0002 preserves legacy 0001 records and backfills safely without inventing timestamps', async () => {
    const { db, sqlite } = createSqliteD1Adapter({ apply0002: false });

    const idNew = 'uvc_11111111-1111-4111-8111-111111111101';
    const idResolvedOk = 'uvc_11111111-1111-4111-8111-111111111102';
    const idResolvedBadTs = 'uvc_11111111-1111-4111-8111-111111111103';
    const idLegacyArchived = 'uvc_11111111-1111-4111-8111-111111111104';
    const idPrivacy = 'uvc_11111111-1111-4111-8111-111111111105';
    const idCopyright = 'uvc_11111111-1111-4111-8111-111111111106';

    const insertLegacy = sqlite.prepare(
      `INSERT INTO submissions (
        id, type, category, name, email, subject, message, steps,
        source_path, browser_context_json, status, notification_status,
        notification_provider, idempotency_key_hash, created_at, updated_at, resolved_at
      ) VALUES (?, 'contact', ?, 'Legacy User', 'legacy@example.invalid', 'Legacy', 'Legacy message content here.', NULL, '/contact', NULL, ?, 'not_configured', NULL, NULL, ?, ?, ?)`
    );
    insertLegacy.run(idNew, 'general', 'new', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z', null);
    insertLegacy.run(idResolvedOk, 'general', 'resolved', '2026-01-02T00:00:00.000Z', '2026-01-03T00:00:00.000Z', '2026-01-03T00:00:00.000Z');
    insertLegacy.run(idResolvedBadTs, 'general', 'resolved', '2026-01-02T00:00:00.000Z', '2026-01-03T00:00:00.000Z', '2026-01-03 10:00:00');
    insertLegacy.run(idLegacyArchived, 'general', 'archived', '2026-01-02T00:00:00.000Z', '2026-01-04T00:00:00.000Z', null);
    insertLegacy.run(idPrivacy, 'privacy_request', 'new', '2026-01-05T00:00:00.000Z', '2026-01-05T00:00:00.000Z', null);
    insertLegacy.run(idCopyright, 'copyright_content', 'resolved', '2026-01-06T00:00:00.000Z', '2026-01-07T00:00:00.000Z', '2026-01-07T00:00:00.000Z');

    sqlite.exec(MIGRATION_0002);

    const newRow = await getSubmissionById(db, idNew);
    assert.equal(newRow?.retentionAnchorAt, null);
    assert.equal(newRow?.legalHold, false);

    const resOk = await getSubmissionById(db, idResolvedOk);
    assert.equal(resOk?.retentionAnchorAt, '2026-01-03T00:00:00.000Z');
    assert.equal(resOk?.archivedAt, null);
    assert.equal(resOk?.legalHold, false);

    const resBad = await getSubmissionById(db, idResolvedBadTs);
    assert.equal(resBad?.retentionAnchorAt, null, 'non-canonical resolved_at must not be backfilled');

    const archRow = await getSubmissionById(db, idLegacyArchived);
    assert.equal(archRow?.resolvedAt, null, 'legacy archived resolved_at must remain NULL');
    assert.equal(archRow?.archivedAt, null, 'legacy archived archived_at must not be fabricated');
    assert.equal(archRow?.retentionAnchorAt, null, 'legacy archived retention_anchor_at must remain NULL');

    const privRow = await getSubmissionById(db, idPrivacy);
    assert.equal(privRow?.legalHold, true);
    assert.equal(privRow?.protectedByCategory, true);
    assert.equal(privRow?.holdSetAt, '2026-01-05T00:00:00.000Z');

    const copyRow = await getSubmissionById(db, idCopyright);
    assert.equal(copyRow?.legalHold, true);
    assert.equal(copyRow?.protectedByCategory, true);
    assert.equal(copyRow?.retentionAnchorAt, '2026-01-07T00:00:00.000Z');
  });

  // 2. Automatic hold on new protected submissions
  await check('New privacy_request and copyright_content submissions automatically receive legal hold', async () => {
    const { db } = createSqliteD1Adapter();
    const general = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Alice',
      email: 'alice@example.invalid',
      category: 'general',
      subject: 'Hello',
      message: 'General enquiry message text.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    }, '2026-02-01T10:00:00.000Z');
    const priv = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Bob',
      email: 'bob@example.invalid',
      category: 'privacy_request',
      subject: 'DSAR',
      message: 'Please review my privacy request.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    }, '2026-02-01T10:05:00.000Z');
    const copy = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Carol',
      email: 'carol@example.invalid',
      category: 'copyright_content',
      subject: 'Notice',
      message: 'Copyright concern notice message.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    }, '2026-02-01T10:10:00.000Z');

    const generalRow = await getSubmissionById(db, general.id);
    assert.equal(generalRow?.legalHold, false);
    assert.equal(generalRow?.protectedByCategory, false);

    const privRow = await getSubmissionById(db, priv.id);
    assert.equal(privRow?.legalHold, true);
    assert.equal(privRow?.protectedByCategory, true);
    assert.equal(privRow?.holdSetAt, '2026-02-01T10:05:00.000Z');

    const copyRow = await getSubmissionById(db, copy.id);
    assert.equal(copyRow?.legalHold, true);
    assert.equal(copyRow?.protectedByCategory, true);
  });

  // 3. Complete lifecycle transition matrix + notes isolation
  await check('Lifecycle transitions handle resolve, archive, archive-without-resolve, reopen, repeated cycles, no-op, and note isolation', async () => {
    const { db } = createSqliteD1Adapter();
    const t0 = '2026-03-01T00:00:00.000Z';
    const t1 = '2026-03-02T00:00:00.000Z';
    const t2 = '2026-03-03T00:00:00.000Z';
    const t3 = '2026-03-04T00:00:00.000Z';
    const t4 = '2026-03-05T00:00:00.000Z';
    const t5 = '2026-03-06T00:00:00.000Z';
    const t6 = '2026-03-07T00:00:00.000Z';
    const t7 = '2026-03-08T00:00:00.000Z';

    const s1 = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Cycle User',
      email: 'cycle@example.invalid',
      category: 'general',
      subject: 'Lifecycle',
      message: 'Testing full resolve/archive/reopen cycles.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    }, t0);

    // new -> resolved (T1)
    const r1 = await updateSubmissionStatus(db, s1.id, 'resolved', t1);
    assert.deepEqual(r1, { updatedAt: t1, resolvedAt: t1, archivedAt: null, reopenedAt: null, retentionAnchorAt: t1 });

    // resolved -> archived (T2): preserves resolvedAt & retentionAnchorAt
    const r2 = await updateSubmissionStatus(db, s1.id, 'archived', t2);
    assert.deepEqual(r2, { updatedAt: t2, resolvedAt: t1, archivedAt: t2, reopenedAt: null, retentionAnchorAt: t1 });

    // archived -> reviewing (T3): clears resolved/archived/anchor, sets reopenedAt
    const r3 = await updateSubmissionStatus(db, s1.id, 'reviewing', t3);
    assert.deepEqual(r3, { updatedAt: t3, resolvedAt: null, archivedAt: null, reopenedAt: t3, retentionAnchorAt: null });

    // reviewing -> resolved (T4): fresh anchor T4, never reuses T1
    const r4 = await updateSubmissionStatus(db, s1.id, 'resolved', t4);
    assert.deepEqual(r4, { updatedAt: t4, resolvedAt: t4, archivedAt: null, reopenedAt: t3, retentionAnchorAt: t4 });

    // no-op resolved -> resolved (T5): preserves all lifecycle timestamps
    const r5 = await updateSubmissionStatus(db, s1.id, 'resolved', t5);
    assert.deepEqual(r5, { updatedAt: t5, resolvedAt: t4, archivedAt: null, reopenedAt: t3, retentionAnchorAt: t4 });

    // resolved -> archived (T6)
    const r6 = await updateSubmissionStatus(db, s1.id, 'archived', t6);
    assert.deepEqual(r6, { updatedAt: t6, resolvedAt: t4, archivedAt: t6, reopenedAt: t3, retentionAnchorAt: t4 });

    // Adding a note updates updated_at ONLY; lifecycle timestamps stay identical
    const note = await addSubmissionNote(db, s1.id, 'Follow-up note must not reset anchor.', t7);
    assert.ok(note);
    const afterNote = await getSubmissionById(db, s1.id);
    assert.equal(afterNote?.updatedAt, t7);
    assert.equal(afterNote?.resolvedAt, t4);
    assert.equal(afterNote?.archivedAt, t6);
    assert.equal(afterNote?.reopenedAt, t3);
    assert.equal(afterNote?.retentionAnchorAt, t4);

    // Direct new -> archived without resolving must stay unanchored
    const s2 = await persistFeedbackSubmission(db, {
      kind: 'feedback',
      category: 'general_feedback',
      summary: 'Archive direct',
      message: 'Archived straight from new without resolution.',
      steps: '',
      replyEmail: '',
      routePath: '/feedback',
      browserContext: '',
      submittedAt: t0,
      idempotencyKey: '',
      turnstileToken: '',
    }, t0);
    const rDirect = await updateSubmissionStatus(db, s2.id, 'archived', t1);
    assert.deepEqual(rDirect, { updatedAt: t1, resolvedAt: null, archivedAt: t1, reopenedAt: null, retentionAnchorAt: null });

    // Reopen straight from resolved -> new clears anchor and sets reopenedAt
    const s3 = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Direct Reopen',
      email: 'reopen@example.invalid',
      category: 'technical_support',
      subject: 'Reopen',
      message: 'Testing direct resolved to new transition.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    }, t0);
    await updateSubmissionStatus(db, s3.id, 'resolved', t1);
    const rReopen = await updateSubmissionStatus(db, s3.id, 'new', t2);
    assert.deepEqual(rReopen, { updatedAt: t2, resolvedAt: null, archivedAt: null, reopenedAt: t2, retentionAnchorAt: null });
  });

  // 4. Retention policy pure helper tests
  await check('evaluateRetentionEligibility strictly enforces exclusions and never activates retention without approved policy', () => {
    const nowMs = Date.parse('2026-12-01T00:00:00.000Z');
    const oldAnchor = '2025-01-01T00:00:00.000Z';
    const archivedAt = '2025-01-02T00:00:00.000Z';
    const base = {
      type: 'contact' as const,
      category: 'general',
      status: 'archived' as const,
      resolvedAt: oldAnchor,
      archivedAt,
      reopenedAt: null,
      retentionAnchorAt: oldAnchor,
      legalHold: false,
    };

    assert.equal(isProtectedCategory('privacy_request'), true);
    assert.equal(isProtectedCategory('copyright_content'), true);
    assert.equal(isProtectedCategory('general'), false);
    assert.equal(isCanonicalUtcIso('2026-02-28T12:00:00.000Z'), true);
    assert.equal(isCanonicalUtcIso('2026-02-31T12:00:00.000Z'), false);
    assert.equal(isCanonicalUtcIso('2026-02-28T12:00:00+02:00'), false);
    assert.equal(isCanonicalUtcIso('2026-02-28T12:00:00Z'), false);

    // Default unapproved policy never yields eligible: true
    assert.deepEqual(evaluateRetentionEligibility(base, undefined, nowMs), {
      eligible: false,
      reason: 'policy_not_approved',
      eligibleAt: null,
    });
    assert.equal(
      evaluateRetentionEligibility(base, { policyApproved: false, retentionDays: 1 }, nowMs).reason,
      'policy_not_approved'
    );

    // Protected category overrides even legalHold: false
    assert.equal(
      evaluateRetentionEligibility({ ...base, category: 'privacy_request', legalHold: false }, { policyApproved: true, retentionDays: 1 }, nowMs).reason,
      'protected_category'
    );
    assert.equal(
      evaluateRetentionEligibility({ ...base, category: 'copyright_content', legalHold: false }, { policyApproved: true, retentionDays: 1 }, nowMs).reason,
      'protected_category'
    );

    // Legal hold
    assert.equal(
      evaluateRetentionEligibility({ ...base, legalHold: true }, { policyApproved: true, retentionDays: 1 }, nowMs).reason,
      'legal_hold'
    );

    // Active statuses
    assert.equal(
      evaluateRetentionEligibility({ ...base, status: 'new', archivedAt: null }, { policyApproved: true, retentionDays: 1 }, nowMs).reason,
      'active_status'
    );
    assert.equal(
      evaluateRetentionEligibility({ ...base, status: 'reviewing', archivedAt: null }, { policyApproved: true, retentionDays: 1 }, nowMs).reason,
      'active_status'
    );

    // Archived without resolution
    assert.equal(
      evaluateRetentionEligibility({ ...base, resolvedAt: null, retentionAnchorAt: null }, { policyApproved: true, retentionDays: 1 }, nowMs).reason,
      'archived_without_resolution'
    );

    // Inconsistent lifecycle states
    assert.equal(
      evaluateRetentionEligibility({ ...base, archivedAt: null }, { policyApproved: true, retentionDays: 1 }, nowMs).reason,
      'inconsistent_lifecycle'
    );
    assert.equal(
      evaluateRetentionEligibility({ ...base, status: 'resolved', archivedAt }, { policyApproved: true, retentionDays: 1 }, nowMs).reason,
      'inconsistent_lifecycle'
    );
    assert.equal(
      evaluateRetentionEligibility({ ...base, retentionAnchorAt: '2025-02-01T00:00:00.000Z' }, { policyApproved: true, retentionDays: 1 }, nowMs).reason,
      'inconsistent_lifecycle'
    );

    // Missing / future / malformed anchor
    assert.equal(
      evaluateRetentionEligibility({ ...base, retentionAnchorAt: null }, { policyApproved: true, retentionDays: 1 }, nowMs).reason,
      'missing_retention_anchor'
    );
    assert.equal(
      evaluateRetentionEligibility({ ...base, resolvedAt: '2027-01-01T00:00:00.000Z', retentionAnchorAt: '2027-01-01T00:00:00.000Z' }, { policyApproved: true, retentionDays: 1 }, nowMs).reason,
      'invalid_retention_anchor'
    );
    assert.equal(
      evaluateRetentionEligibility({ ...base, resolvedAt: '2025-01-01T00:00:00+00:00', retentionAnchorAt: '2025-01-01T00:00:00+00:00' }, { policyApproved: true, retentionDays: 1 }, nowMs).reason,
      'inconsistent_lifecycle'
    );

    // Explicit synthetic policy check (only verifies helper math; no policy is approved in UVORA)
    assert.equal(
      evaluateRetentionEligibility(base, { policyApproved: true, retentionDays: 800 }, nowMs).reason,
      'within_retention_window'
    );
    const eligible = evaluateRetentionEligibility(base, { policyApproved: true, retentionDays: 30 }, nowMs);
    assert.equal(eligible.eligible, true);
    assert.equal(eligible.reason, 'eligible_for_review');
    assert.equal(eligible.eligibleAt, '2025-01-31T00:00:00.000Z');
  });

  // 5. Legal hold / release API + auth/CSRF/validation + audit trail
  await check('PATCH /hold enforces auth, CSRF, strict ID, meaningful reason, audit trail, and category protection', async () => {
    const { db, sqlite } = createSqliteD1Adapter();
    const env: AdminEnv = { UVORA_DB: db };
    const { token } = await createAdminSession(db);
    const cookie = `${ADMIN_SESSION_COOKIE_NAME}=${token}`;

    const general = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Hold Target',
      email: 'hold@example.invalid',
      category: 'general',
      subject: 'Dispute',
      message: 'Message that might need a legal hold.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    });
    const priv = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Privacy Person',
      email: 'privacy@example.invalid',
      category: 'privacy_request',
      subject: 'Privacy',
      message: 'Privacy request protected by category.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    });

    // Method, Origin, CSRF, Auth, strict ID, validation checks
    assert.equal((await handleAdminHoldUpdateRequest({
      request: makeAdminRequest(`/api/admin/submissions/${general.id}/hold`, { method: 'POST', cookie, body: { held: true, reason: 'Valid hold' } }),
      env,
      params: { id: general.id },
    })).status, 405);
    assert.equal((await handleAdminHoldUpdateRequest({
      request: makeAdminRequest(`/api/admin/submissions/${general.id}/hold`, { method: 'PATCH', cookie, origin: 'https://evil.example', body: { held: true, reason: 'Valid hold' } }),
      env,
      params: { id: general.id },
    })).status, 403);
    assert.equal((await handleAdminHoldUpdateRequest({
      request: makeAdminRequest(`/api/admin/submissions/${general.id}/hold`, { method: 'PATCH', cookie, csrf: null, body: { held: true, reason: 'Valid hold' } }),
      env,
      params: { id: general.id },
    })).status, 403);
    assert.equal((await handleAdminHoldUpdateRequest({
      request: makeAdminRequest(`/api/admin/submissions/${general.id}/hold`, { method: 'PATCH', body: { held: true, reason: 'Valid hold' } }),
      env,
      params: { id: general.id },
    })).status, 401);
    assert.equal((await handleAdminHoldUpdateRequest({
      request: makeAdminRequest(`/api/admin/submissions/${general.id.toUpperCase()}/hold`, { method: 'PATCH', cookie, body: { held: true, reason: 'Valid hold' } }),
      env,
      params: { id: general.id.toUpperCase() },
    })).status, 404);
    assert.equal((await handleAdminHoldUpdateRequest({
      request: makeAdminRequest(`/api/admin/submissions/${general.id}/hold`, { method: 'PATCH', cookie, body: { held: true, reason: 'no' } }),
      env,
      params: { id: general.id },
    })).status, 422);
    assert.equal((await handleAdminHoldUpdateRequest({
      request: makeAdminRequest(`/api/admin/submissions/${general.id}/hold`, { method: 'PATCH', cookie, body: { held: true, reason: 'Valid hold', extra: true } }),
      env,
      params: { id: general.id },
    })).status, 422);
    assert.equal((await handleAdminHoldUpdateRequest({
      request: makeAdminRequest(`/api/admin/submissions/${general.id}/hold`, { method: 'PATCH', cookie, body: { held: 'yes', reason: 'Valid hold' } }),
      env,
      params: { id: general.id },
    })).status, 422);

    // Place hold
    const setRes = await handleAdminHoldUpdateRequest({
      request: makeAdminRequest(`/api/admin/submissions/${general.id}/hold`, { method: 'PATCH', cookie, body: { held: true, reason: 'Pending legal review' } }),
      env,
      params: { id: general.id },
    });
    assert.equal(setRes.status, 200);
    const setJson = (await setRes.json()) as Record<string, unknown>;
    assert.equal(setJson.legalHold, true);
    assert.equal(setJson.holdReason, 'Pending legal review');
    assert.equal(setJson.changed, true);

    // Repeated no-op hold must NOT bump updated_at or insert duplicate governance_events
    const preNoopHoldUpdatedAt = setJson.updatedAt;
    const noopHoldRes = await handleAdminHoldUpdateRequest({
      request: makeAdminRequest(`/api/admin/submissions/${general.id}/hold`, { method: 'PATCH', cookie, body: { held: true, reason: 'Duplicate hold attempt' } }),
      env,
      params: { id: general.id },
    });
    assert.equal(noopHoldRes.status, 200);
    const noopHoldJson = (await noopHoldRes.json()) as Record<string, unknown>;
    assert.equal(noopHoldJson.changed, false);
    assert.equal(noopHoldJson.holdReason, 'Pending legal review');
    assert.equal(noopHoldJson.updatedAt, preNoopHoldUpdatedAt);
    assert.equal((sqlite.prepare('SELECT COUNT(1) AS c FROM governance_events').get() as { c: number }).c, 1);

    // Delete blocked while held
    const blockedDel = await handleAdminSubmissionDetailRequest({
      request: makeAdminRequest(`/api/admin/submissions/${general.id}`, { method: 'DELETE', cookie, body: { confirmId: general.id, reason: 'operator_manual_delete' } }),
      env,
      params: { id: general.id },
    });
    assert.equal(blockedDel.status, 409);
    assert.equal(((await blockedDel.json()) as { code: string }).code, 'RECORD_PROTECTED');

    // Release hold -> record STILL exists (no auto-delete)
    const relRes = await handleAdminHoldUpdateRequest({
      request: makeAdminRequest(`/api/admin/submissions/${general.id}/hold`, { method: 'PATCH', cookie, body: { held: false, reason: 'Review completed no hold needed' } }),
      env,
      params: { id: general.id },
    });
    assert.equal(relRes.status, 200);
    const relJson = (await relRes.json()) as Record<string, unknown>;
    assert.equal(relJson.changed, true);
    assert.equal((await getSubmissionById(db, general.id))?.legalHold, false);

    // Repeated no-op release must NOT bump updated_at or insert duplicate governance_events
    const noopRelRes = await handleAdminHoldUpdateRequest({
      request: makeAdminRequest(`/api/admin/submissions/${general.id}/hold`, { method: 'PATCH', cookie, body: { held: false, reason: 'Duplicate release attempt' } }),
      env,
      params: { id: general.id },
    });
    assert.equal(noopRelRes.status, 200);
    const noopRelJson = (await noopRelRes.json()) as Record<string, unknown>;
    assert.equal(noopRelJson.changed, false);
    assert.equal(noopRelJson.updatedAt, relJson.updatedAt);
    assert.equal((sqlite.prepare('SELECT COUNT(1) AS c FROM governance_events').get() as { c: number }).c, 2);

    // Releasing hold on protected category keeps category protection active!
    const privRel = await handleAdminHoldUpdateRequest({
      request: makeAdminRequest(`/api/admin/submissions/${priv.id}/hold`, { method: 'PATCH', cookie, body: { held: false, reason: 'Attempt release on privacy category' } }),
      env,
      params: { id: priv.id },
    });
    assert.equal(privRel.status, 200);
    assert.equal(((await privRel.json()) as Record<string, unknown>).protectedByCategory, true);
    const privDel = await handleAdminSubmissionDetailRequest({
      request: makeAdminRequest(`/api/admin/submissions/${priv.id}`, { method: 'DELETE', cookie, body: { confirmId: priv.id, reason: 'operator_manual_delete' } }),
      env,
      params: { id: priv.id },
    });
    assert.equal(privDel.status, 409);
    assert.equal(((await privDel.json()) as { code: string }).code, 'RECORD_PROTECTED');

    // Verify governance_events audit rows contain hashed ID and zero PII
    const govEvents = sqlite.prepare('SELECT submission_id_hash, action, reason FROM governance_events ORDER BY created_at ASC').all() as Array<Record<string, string>>;
    assert.equal(govEvents.length, 3);
    assert.equal(govEvents[0].submission_id_hash, await sha256Hex(general.id));
    assert.equal(govEvents[0].action, 'hold_set');
    assert.equal(govEvents[1].action, 'hold_released');
    const serialized = JSON.stringify(govEvents);
    assert.ok(!serialized.includes('hold@example.invalid'));
    assert.ok(!serialized.includes(general.id));
  });

  // 6. Individual deletion, validation, audit log, rollback, duplicate delete, concurrency races
  await check('DELETE /:id enforces strict validation, atomic note+event deletion, rollback on error, and race safety', async () => {
    const failAt = { value: null as number | null };
    const { db, sqlite } = createSqliteD1Adapter({ failBatchOnStatementIndex: failAt });
    const env: AdminEnv = { UVORA_DB: db };
    const { token } = await createAdminSession(db);
    const cookie = `${ADMIN_SESSION_COOKIE_NAME}=${token}`;

    const resolved29dAgo = new Date(Date.now() - 29 * 86_400_000).toISOString();
    const target = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Secret Name 99',
      email: 'secret99@example.invalid',
      category: 'general',
      subject: 'Private Subject 99',
      message: 'Confidential message body that must never enter audit logs.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    }, new Date(Date.now() - 30 * 86_400_000).toISOString());
    await updateSubmissionStatus(db, target.id, 'resolved', resolved29dAgo);
    await addSubmissionNote(db, target.id, 'Note 1 sensitive text');
    await addSubmissionNote(db, target.id, 'Note 2 sensitive text');
    await addSubmissionNote(db, target.id, 'Note 3 sensitive text');

    // Validation & auth checks
    assert.equal((await handleAdminSubmissionDetailRequest({
      request: makeAdminRequest(`/api/admin/submissions/${target.id}`, { method: 'DELETE', cookie, csrf: null, body: { confirmId: target.id, reason: 'erasure_request' } }),
      env,
      params: { id: target.id },
    })).status, 403);
    assert.equal((await handleAdminSubmissionDetailRequest({
      request: makeAdminRequest(`/api/admin/submissions/${target.id}`, { method: 'DELETE', body: { confirmId: target.id, reason: 'erasure_request' } }),
      env,
      params: { id: target.id },
    })).status, 401);
    assert.equal((await handleAdminSubmissionDetailRequest({
      request: makeAdminRequest(`/api/admin/submissions/${target.id}`, { method: 'DELETE', cookie, body: { confirmId: 'uvc_00000000-0000-4000-8000-000000000000', reason: 'erasure_request' } }),
      env,
      params: { id: target.id },
    })).status, 422);
    assert.equal((await handleAdminSubmissionDetailRequest({
      request: makeAdminRequest(`/api/admin/submissions/${target.id}`, { method: 'DELETE', cookie, body: { confirmId: target.id, reason: 'arbitrary_reason' } }),
      env,
      params: { id: target.id },
    })).status, 422);
    assert.equal((await handleAdminSubmissionDetailRequest({
      request: makeAdminRequest(`/api/admin/submissions/${target.id}`, { method: 'DELETE', cookie, body: { confirmId: target.id, reason: 'erasure_request', force: true } }),
      env,
      params: { id: target.id },
    })).status, 422);

    // Simulated failure on 3rd statement must roll back event + notes + submission!
    failAt.value = 2;
    const failedRes = await handleAdminSubmissionDetailRequest({
      request: makeAdminRequest(`/api/admin/submissions/${target.id}`, { method: 'DELETE', cookie, body: { confirmId: target.id, reason: 'erasure_request' } }),
      env,
      params: { id: target.id },
    });
    assert.equal(failedRes.status, 503);
    failAt.value = null;
    assert.ok(await getSubmissionById(db, target.id), 'submission must survive rolled-back batch');
    assert.equal((sqlite.prepare('SELECT COUNT(1) AS c FROM submission_notes WHERE submission_id = ?').get(target.id) as { c: number }).c, 3);
    assert.equal((sqlite.prepare('SELECT COUNT(1) AS c FROM deletion_events').get() as { c: number }).c, 0);

    // Concurrent double-delete: exactly 1x 200, 1x 404, 1 audit row
    const [d1, d2] = await Promise.all([
      handleAdminSubmissionDetailRequest({
        request: makeAdminRequest(`/api/admin/submissions/${target.id}`, { method: 'DELETE', cookie, body: { confirmId: target.id, reason: 'erasure_request' } }),
        env,
        params: { id: target.id },
      }),
      handleAdminSubmissionDetailRequest({
        request: makeAdminRequest(`/api/admin/submissions/${target.id}`, { method: 'DELETE', cookie, body: { confirmId: target.id, reason: 'erasure_request' } }),
        env,
        params: { id: target.id },
      }),
    ]);
    const statuses = [d1.status, d2.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [200, 404]);
    const winnerBody = (await (d1.status === 200 ? d1 : d2).json()) as { deleted: boolean; deletedNotes: number };
    assert.equal(winnerBody.deleted, true);
    assert.equal(winnerBody.deletedNotes, 3);

    // Duplicate delete returns 404 and adds zero audit rows
    const dupDel = await handleAdminSubmissionDetailRequest({
      request: makeAdminRequest(`/api/admin/submissions/${target.id}`, { method: 'DELETE', cookie, body: { confirmId: target.id, reason: 'erasure_request' } }),
      env,
      params: { id: target.id },
    });
    assert.equal(dupDel.status, 404);

    // Verify deletion_events audit row is exact and zero-PII
    const events = sqlite.prepare('SELECT * FROM deletion_events').all() as Array<Record<string, unknown>>;
    assert.equal(events.length, 1);
    assert.equal(events[0].submission_id_hash, await sha256Hex(target.id));
    assert.equal(events[0].submission_type, 'contact');
    assert.equal(events[0].submission_category, 'general');
    assert.equal(events[0].deleted_note_count, 3);
    assert.equal(events[0].source, 'admin_manual');
    assert.equal(events[0].reason, 'erasure_request');
    const evStr = JSON.stringify(events);
    for (const forbidden of ['Secret Name 99', 'secret99@example.invalid', 'Private Subject 99', 'Confidential message body', 'Note 1 sensitive', target.id]) {
      assert.ok(!evStr.includes(forbidden), `deletion_events must never contain ${forbidden}`);
    }

    // Concurrent hold vs delete race: never deletes a held record
    const raceSub = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Race User',
      email: 'race@example.invalid',
      category: 'general',
      subject: 'Race',
      message: 'Concurrent hold and delete safety test.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    }, new Date(Date.now() - 30 * 86_400_000).toISOString());
    await updateSubmissionStatus(db, raceSub.id, 'resolved', resolved29dAgo);
    const [holdRes, delRes] = await Promise.all([
      handleAdminHoldUpdateRequest({
        request: makeAdminRequest(`/api/admin/submissions/${raceSub.id}/hold`, { method: 'PATCH', cookie, body: { held: true, reason: 'Concurrent preservation hold' } }),
        env,
        params: { id: raceSub.id },
      }),
      handleAdminSubmissionDetailRequest({
        request: makeAdminRequest(`/api/admin/submissions/${raceSub.id}`, { method: 'DELETE', cookie, body: { confirmId: raceSub.id, reason: 'test_data_cleanup' } }),
        env,
        params: { id: raceSub.id },
      }),
    ]);
    assert.ok(!(holdRes.status === 200 && delRes.status === 200), 'hold and delete must never both succeed');
    const raceStillExists = await getSubmissionById(db, raceSub.id);
    if (holdRes.status === 200) {
      assert.equal(delRes.status, 409);
      assert.equal(raceStillExists?.legalHold, true);
    } else {
      assert.equal(holdRes.status, 404);
      assert.equal(delRes.status, 200);
      assert.equal(raceStillExists, null);
    }
  });

  // 6b. Uniform 28-day minimum post-resolution retention guard across all deletion reasons & states
  await check('DELETE /:id uniformly enforces 28-day minimum post-resolution retention with zero silent exceptions', async () => {
    const { db, sqlite } = createSqliteD1Adapter();
    const env: AdminEnv = { UVORA_DB: db };
    const { token } = await createAdminSession(db);
    const cookie = `${ADMIN_SESSION_COOKIE_NAME}=${token}`;
    const allReasons = ['operator_manual_delete', 'erasure_request', 'spam_or_duplicate', 'test_data_cleanup'];

    // Active (new & reviewing) blocked for every deletion reason
    const activeSub = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Active User',
      email: 'active@example.invalid',
      category: 'general',
      subject: 'Active',
      message: 'Unresolved submission must never be manually deleted.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    }, new Date(Date.now() - 40 * 86_400_000).toISOString());
    for (const reason of allReasons) {
      const res = await handleAdminSubmissionDetailRequest({
        request: makeAdminRequest(`/api/admin/submissions/${activeSub.id}`, { method: 'DELETE', cookie, body: { confirmId: activeSub.id, reason } }),
        env,
        params: { id: activeSub.id },
      });
      assert.equal(res.status, 409, `Expected 409 for active record with reason ${reason}`);
      const json = (await res.json()) as { code: string; reason: string };
      assert.equal(json.code, 'RETENTION_WINDOW_ACTIVE');
      assert.equal(json.reason, 'active_status');
    }

    // Resolved <28 days ago (27 days) blocked for EVERY deletion reason
    const recentSub = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Recent User',
      email: 'recent@example.invalid',
      category: 'general',
      subject: 'Recent',
      message: 'Resolved 27 days ago must remain locked.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    }, new Date(Date.now() - 40 * 86_400_000).toISOString());
    const resolved27dAgo = new Date(Date.now() - 27 * 86_400_000).toISOString();
    await updateSubmissionStatus(db, recentSub.id, 'resolved', resolved27dAgo);
    for (const reason of allReasons) {
      const res = await handleAdminSubmissionDetailRequest({
        request: makeAdminRequest(`/api/admin/submissions/${recentSub.id}`, { method: 'DELETE', cookie, body: { confirmId: recentSub.id, reason } }),
        env,
        params: { id: recentSub.id },
      });
      assert.equal(res.status, 409, `Expected 409 for <28d record with reason ${reason}`);
      const json = (await res.json()) as { code: string; reason: string; eligibleAt: string | null };
      assert.equal(json.code, 'RETENTION_WINDOW_ACTIVE');
      assert.equal(json.reason, 'within_min_retention_window');
      assert.ok(json.eligibleAt, 'eligibleAt should be returned for retention_window_active');
    }

    // Archived with original resolution anchor <28 days ago remains locked
    await updateSubmissionStatus(db, recentSub.id, 'archived', new Date(Date.now() - 26 * 86_400_000).toISOString());
    const archivedYoung = await handleAdminSubmissionDetailRequest({
      request: makeAdminRequest(`/api/admin/submissions/${recentSub.id}`, { method: 'DELETE', cookie, body: { confirmId: recentSub.id, reason: 'spam_or_duplicate' } }),
      env,
      params: { id: recentSub.id },
    });
    assert.equal(archivedYoung.status, 409);
    assert.equal(((await archivedYoung.json()) as { code: string; reason: string }).reason, 'within_min_retention_window');

    // Reopening a 35-day-old resolved submission clears anchor and blocks deletion again
    const reopenedSub = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Reopen User',
      email: 'reopen@example.invalid',
      category: 'general',
      subject: 'Reopen',
      message: 'Reopened submission must restart the 28-day clock.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    }, new Date(Date.now() - 40 * 86_400_000).toISOString());
    await updateSubmissionStatus(db, reopenedSub.id, 'resolved', new Date(Date.now() - 35 * 86_400_000).toISOString());
    await updateSubmissionStatus(db, reopenedSub.id, 'reviewing', new Date().toISOString());
    const reopenedDel = await handleAdminSubmissionDetailRequest({
      request: makeAdminRequest(`/api/admin/submissions/${reopenedSub.id}`, { method: 'DELETE', cookie, body: { confirmId: reopenedSub.id, reason: 'operator_manual_delete' } }),
      env,
      params: { id: reopenedSub.id },
    });
    assert.equal(reopenedDel.status, 409);
    assert.equal(((await reopenedDel.json()) as { reason: string }).reason, 'active_status');

    // Archived without resolution timestamp blocked
    const archNoRes = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Arch User',
      email: 'arch@example.invalid',
      category: 'general',
      subject: 'Arch',
      message: 'Archived directly without resolved timestamp.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    }, new Date(Date.now() - 60 * 86_400_000).toISOString());
    await updateSubmissionStatus(db, archNoRes.id, 'archived', new Date(Date.now() - 50 * 86_400_000).toISOString());
    const archNoResDel = await handleAdminSubmissionDetailRequest({
      request: makeAdminRequest(`/api/admin/submissions/${archNoRes.id}`, { method: 'DELETE', cookie, body: { confirmId: archNoRes.id, reason: 'operator_manual_delete' } }),
      env,
      params: { id: archNoRes.id },
    });
    assert.equal(archNoResDel.status, 409);
    assert.equal(((await archNoResDel.json()) as { reason: string }).reason, 'archived_without_resolution');

    // Invalid rollover date (Feb 31) blocked by pre-check
    const badDateSub = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Bad Date',
      email: 'baddate@example.invalid',
      category: 'general',
      subject: 'Bad Date',
      message: 'Rollover timestamp must be rejected.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    }, '2025-01-01T00:00:00.000Z');
    sqlite.prepare(
      `UPDATE submissions SET status = 'resolved', resolved_at = '2025-02-31T00:00:00.000Z', retention_anchor_at = '2025-02-31T00:00:00.000Z' WHERE id = ?`
    ).run(badDateSub.id);
    const badDateDel = await handleAdminSubmissionDetailRequest({
      request: makeAdminRequest(`/api/admin/submissions/${badDateSub.id}`, { method: 'DELETE', cookie, body: { confirmId: badDateSub.id, reason: 'operator_manual_delete' } }),
      env,
      params: { id: badDateSub.id },
    });
    assert.equal(badDateDel.status, 409);
    assert.equal(((await badDateDel.json()) as { code: string; reason: string }).code, 'RETENTION_WINDOW_ACTIVE');

    // Resolved >=28 days ago AND archived with >=28d anchor succeeds (200)
    const oldArchSub = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Old Arch',
      email: 'oldarch@example.invalid',
      category: 'general',
      subject: 'Old Arch',
      message: 'Old archived submission with >=28d resolution anchor.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    }, new Date(Date.now() - 60 * 86_400_000).toISOString());
    await updateSubmissionStatus(db, oldArchSub.id, 'resolved', new Date(Date.now() - 29 * 86_400_000).toISOString());
    await updateSubmissionStatus(db, oldArchSub.id, 'archived', new Date(Date.now() - 2 * 86_400_000).toISOString());
    const oldArchDel = await handleAdminSubmissionDetailRequest({
      request: makeAdminRequest(`/api/admin/submissions/${oldArchSub.id}`, { method: 'DELETE', cookie, body: { confirmId: oldArchSub.id, reason: 'operator_manual_delete' } }),
      env,
      params: { id: oldArchSub.id },
    });
    assert.equal(oldArchDel.status, 200);

    // Legal hold still returns 409 RECORD_PROTECTED even after 28+ days
    const oldHeldSub = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Old Held',
      email: 'oldheld@example.invalid',
      category: 'general',
      subject: 'Old Held',
      message: 'Old held submission must remain protected.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    }, new Date(Date.now() - 60 * 86_400_000).toISOString());
    await updateSubmissionStatus(db, oldHeldSub.id, 'resolved', new Date(Date.now() - 40 * 86_400_000).toISOString());
    await handleAdminHoldUpdateRequest({
      request: makeAdminRequest(`/api/admin/submissions/${oldHeldSub.id}/hold`, { method: 'PATCH', cookie, body: { held: true, reason: 'Active hold beyond 28 days' } }),
      env,
      params: { id: oldHeldSub.id },
    });
    const oldHeldDel = await handleAdminSubmissionDetailRequest({
      request: makeAdminRequest(`/api/admin/submissions/${oldHeldSub.id}`, { method: 'DELETE', cookie, body: { confirmId: oldHeldSub.id, reason: 'operator_manual_delete' } }),
      env,
      params: { id: oldHeldSub.id },
    });
    assert.equal(oldHeldDel.status, 409);
    assert.equal(((await oldHeldDel.json()) as { code: string }).code, 'RECORD_PROTECTED');
  });

  // 7. Read-only Retention APIs + zero-PII enforcement + no bulk delete
  await check('Retention APIs enforce auth, pagination, zero-PII responses, and expose no bulk deletion', async () => {
    const { db, sqlite } = createSqliteD1Adapter();
    const env: AdminEnv = { UVORA_DB: db };
    const { token } = await createAdminSession(db);
    const cookie = `${ADMIN_SESSION_COOKIE_NAME}=${token}`;

    // No bulk delete on collection endpoint
    const bulkDel = await handleAdminSubmissionsListRequest({
      request: makeAdminRequest('/api/admin/submissions', { method: 'DELETE', cookie, body: { all: true } }),
      env,
    });
    assert.equal(bulkDel.status, 405);

    const a = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Hidden Name A',
      email: 'hidden-a@example.invalid',
      category: 'general',
      subject: 'Hidden Subject A',
      message: 'Top secret message content Alpha.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    }, '2026-04-01T00:00:00.000Z');
    await addSubmissionNote(db, a.id, 'Hidden note text Alpha');

    const b = await persistFeedbackSubmission(db, {
      kind: 'feedback',
      category: 'bug_report',
      summary: 'Hidden Summary B',
      message: 'Top secret message content Beta.',
      steps: 'Hidden steps Beta',
      replyEmail: 'hidden-b@example.invalid',
      routePath: '/feedback',
      browserContext: 'Chrome 140 · macOS',
      submittedAt: '2026-04-02T00:00:00.000Z',
      idempotencyKey: '',
      turnstileToken: '',
    }, '2026-04-02T00:00:00.000Z');
    await updateSubmissionStatus(db, b.id, 'resolved', '2026-04-03T00:00:00.000Z');
    await updateSubmissionStatus(db, b.id, 'archived', '2026-04-04T00:00:00.000Z');

    // Insert synthetic cleanup_runs for pagination check
    sqlite.prepare(
      `INSERT INTO cleanup_runs (id, mode, status, started_at, completed_at, examined_count)
       VALUES (?, 'dry_run', 'completed', ?, ?, 2)`
    ).run('uvr_run_001', '2026-04-10T00:00:00.000Z', '2026-04-10T00:00:01.000Z');
    sqlite.prepare(
      `INSERT INTO cleanup_runs (id, mode, status, started_at, completed_at, examined_count)
       VALUES (?, 'dry_run', 'completed', ?, ?, 2)`
    ).run('uvr_run_002', '2026-04-11T00:00:00.000Z', '2026-04-11T00:00:01.000Z');

    // Auth checks
    assert.equal((await handleAdminRetentionSummaryRequest({ request: makeAdminRequest('/api/admin/retention/summary'), env })).status, 401);
    assert.equal((await handleAdminRetentionCandidatesRequest({ request: makeAdminRequest('/api/admin/retention/candidates'), env })).status, 401);
    assert.equal((await handleAdminRetentionRunsRequest({ request: makeAdminRequest('/api/admin/retention/runs'), env })).status, 401);

    // Summary check
    const sumRes = await handleAdminRetentionSummaryRequest({ request: makeAdminRequest('/api/admin/retention/summary', { cookie }), env });
    assert.equal(sumRes.status, 200);
    const sumRaw = await sumRes.text();
    const sumJson = JSON.parse(sumRaw) as {
      automaticDeletionEnabled: boolean;
      retentionPolicyApproved: boolean;
      counts: { totalSubmissions: number; withRetentionAnchor: number; totalNotes: number; cleanupRunsCount: number };
    };
    assert.equal(sumJson.automaticDeletionEnabled, false);
    assert.equal(sumJson.retentionPolicyApproved, false);
    assert.equal(sumJson.counts.totalSubmissions, 2);
    assert.equal(sumJson.counts.withRetentionAnchor, 1);
    assert.equal(sumJson.counts.totalNotes, 1);
    assert.equal(sumJson.counts.cleanupRunsCount, 2);

    // Candidates filter, validation, pagination, zero-PII
    assert.equal((await handleAdminRetentionCandidatesRequest({ request: makeAdminRequest('/api/admin/retention/candidates?type=invalid', { cookie }), env })).status, 422);
    assert.equal((await handleAdminRetentionCandidatesRequest({ request: makeAdminRequest('/api/admin/retention/candidates?limit=99', { cookie }), env })).status, 422);

    const candPage1Res = await handleAdminRetentionCandidatesRequest({
      request: makeAdminRequest('/api/admin/retention/candidates?limit=1', { cookie }),
      env,
    });
    assert.equal(candPage1Res.status, 200);
    const candPage1Raw = await candPage1Res.text();
    const candPage1 = JSON.parse(candPage1Raw) as {
      automaticDeletionEnabled: boolean;
      items: Array<{ id: string; noteCount: number; eligibility: { eligible: boolean; reason: string } }>;
      nextCursor: string | null;
    };
    assert.equal(candPage1.automaticDeletionEnabled, false);
    assert.equal(candPage1.items.length, 1);
    assert.equal(candPage1.items[0].id, a.id);
    assert.equal(candPage1.items[0].noteCount, 1);
    assert.equal(candPage1.items[0].eligibility.eligible, false);
    assert.ok(candPage1.nextCursor);

    const candPage2Res = await handleAdminRetentionCandidatesRequest({
      request: makeAdminRequest(`/api/admin/retention/candidates?limit=1&cursor=${encodeURIComponent(candPage1.nextCursor!)}`, { cookie }),
      env,
    });
    const candPage2Raw = await candPage2Res.text();
    const candPage2 = JSON.parse(candPage2Raw) as { items: Array<{ id: string; eligibility: { eligible: boolean; reason: string } }>; nextCursor: string | null };
    assert.equal(candPage2.items.length, 1);
    assert.equal(candPage2.items[0].id, b.id);
    assert.equal(candPage2.items[0].eligibility.eligible, false);
    assert.equal(candPage2.items[0].eligibility.reason, 'policy_not_approved');
    assert.equal(candPage2.nextCursor, null);

    // Zero PII in any retention API response
    const combinedRaw = `${sumRaw}\n${candPage1Raw}\n${candPage2Raw}`;
    for (const forbidden of [
      'Hidden Name A',
      'hidden-a@example.invalid',
      'Hidden Subject A',
      'Top secret message content Alpha',
      'Hidden note text Alpha',
      'Hidden Summary B',
      'Top secret message content Beta',
      'Hidden steps Beta',
      'hidden-b@example.invalid',
      'Chrome 140',
    ]) {
      assert.ok(!combinedRaw.includes(forbidden), `Retention API leaked PII: ${forbidden}`);
    }

    // Runs pagination
    const runs1 = (await (await handleAdminRetentionRunsRequest({
      request: makeAdminRequest('/api/admin/retention/runs?limit=1', { cookie }),
      env,
    })).json()) as { automaticDeletionEnabled: boolean; runs: Array<{ id: string }>; nextCursor: string | null };
    assert.equal(runs1.automaticDeletionEnabled, false);
    assert.equal(runs1.runs[0].id, 'uvr_run_002');
    assert.ok(runs1.nextCursor);
    const runs2 = (await (await handleAdminRetentionRunsRequest({
      request: makeAdminRequest(`/api/admin/retention/runs?limit=1&cursor=${encodeURIComponent(runs1.nextCursor!)}`, { cookie }),
      env,
    })).json()) as { runs: Array<{ id: string }>; nextCursor: string | null };
    assert.equal(runs2.runs[0].id, 'uvr_run_001');
    assert.equal(runs2.nextCursor, null);
  });

  // 8. Status endpoint exposes new lifecycle fields
  await check('PATCH /status returns updatedAt, resolvedAt, archivedAt, reopenedAt, and retentionAnchorAt', async () => {
    const { db } = createSqliteD1Adapter();
    const env: AdminEnv = { UVORA_DB: db };
    const { token } = await createAdminSession(db);
    const cookie = `${ADMIN_SESSION_COOKIE_NAME}=${token}`;
    const sub = await persistContactSubmission(db, {
      kind: 'contact',
      name: 'Status Check',
      email: 'status@example.invalid',
      category: 'general',
      subject: 'Status',
      message: 'Checking PATCH status response payload.',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    });

    const res = await handleAdminStatusUpdateRequest({
      request: makeAdminRequest(`/api/admin/submissions/${sub.id}/status`, { method: 'PATCH', cookie, body: { status: 'resolved' } }),
      env,
      params: { id: sub.id },
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as Record<string, unknown>;
    assert.ok(typeof body.resolvedAt === 'string');
    assert.equal(body.retentionAnchorAt, body.resolvedAt);
    assert.equal(body.archivedAt, null);
    assert.equal(body.reopenedAt, null);
  });

  console.log(`\nRetention & lifecycle verification passed: ${passed} checks.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
