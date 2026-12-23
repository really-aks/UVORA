/**
 * UVORA Stage 4.1B-5 — Isolated Dry-Run Retention Cleanup Worker Verification
 * Proves statically and at runtime (on isolated in-memory node:sqlite) that:
 * - No live deletion code path exists in workers/retention-cleanup/.
 * - Zero Cron Triggers and zero Production D1 bindings exist in Worker config.
 * - Root wrangler.toml remains untouched and isolated.
 * - Dry-run leaves every submission, note, session, login attempt, and audit row byte-for-byte unchanged.
 * - Pagination, bounded caps, concurrency locking, idempotency, failure handling, and non-PII logs work properly.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { D1Database, D1PreparedStatement, D1Result } from '../functions/lib/adminTypes';
import {
  addSubmissionNote,
  persistContactSubmission,
  persistFeedbackSubmission,
  updateSubmissionStatus,
} from '../functions/lib/adminSubmissions';
import { CLEANUP_LOCK_NAME, runDryRunCleanup } from '../workers/retention-cleanup/src/cleanupRunner';
import workerEntry from '../workers/retention-cleanup/src/index';
import type { StructuredCleanupLog } from '../workers/retention-cleanup/src/types';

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
  failOnSubmissionsQuery?: { value: boolean };
  onSubmissionsQuery?: () => void | Promise<void>;
}): {
  db: D1Database;
  sqlite: DatabaseSync;
} {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec(MIGRATION_0001);
  sqlite.exec(MIGRATION_0002);
  const queryMap = new WeakMap<D1PreparedStatement, { query: string; values: unknown[] }>();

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
        if (/FROM\s+submissions/i.test(query)) {
          if (options?.onSubmissionsQuery) {
            await options.onSubmissionsQuery();
          }
          if (options?.failOnSubmissionsQuery?.value) {
            throw new Error('Simulated D1 read failure');
          }
        }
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
    queryMap.set(stmtObj, { query, values: boundValues });
    return stmtObj;
  }

  const db: D1Database = {
    prepare: (q: string) => makeStatement(q),
    async batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      // Execute synchronously between BEGIN IMMEDIATE and COMMIT to mirror real D1 atomic serialization.
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const out: D1Result<T>[] = [];
        for (const stmt of statements) {
          const entry = queryMap.get(stmt);
          if (!entry) throw new Error('Unknown statement passed to batch()');
          const params = toSqlParams(entry.values);
          if (/^\s*(SELECT|WITH|PRAGMA)\b/i.test(entry.query)) {
            const rows = sqlite.prepare(entry.query).all(...params) as T[];
            out.push({ results: rows, success: true, meta: { changes: 0 } });
          } else {
            const info = sqlite.prepare(entry.query).run(...params);
            out.push({
              results: [],
              success: true,
              meta: {
                changes: Number(info.changes ?? 0),
                last_row_id: Number(info.lastInsertRowid ?? 0),
              },
            });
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

function snapshotDataTables(sqlite: DatabaseSync): Record<string, string> {
  return {
    submissions: JSON.stringify(sqlite.prepare('SELECT * FROM submissions ORDER BY id ASC').all()),
    submission_notes: JSON.stringify(sqlite.prepare('SELECT * FROM submission_notes ORDER BY id ASC').all()),
    admin_sessions: JSON.stringify(sqlite.prepare('SELECT * FROM admin_sessions ORDER BY id ASC').all()),
    admin_login_attempts: JSON.stringify(sqlite.prepare('SELECT * FROM admin_login_attempts ORDER BY key_hash ASC').all()),
    deletion_events: JSON.stringify(sqlite.prepare('SELECT * FROM deletion_events ORDER BY id ASC').all()),
    governance_events: JSON.stringify(sqlite.prepare('SELECT * FROM governance_events ORDER BY id ASC').all()),
  };
}

async function seedTestRecords(db: D1Database, sqlite: DatabaseSync) {
  const s1 = await persistContactSubmission(db, {
    kind: 'contact',
    name: 'Secret Name Alpha',
    email: 'alpha@example.invalid',
    category: 'general',
    subject: 'Alpha Subject',
    message: 'Alpha confidential submission body.',
    routePath: '/contact',
    idempotencyKey: '',
    turnstileToken: '',
  }, '2025-01-01T00:00:00.000Z');
  await updateSubmissionStatus(db, s1.id, 'resolved', '2025-01-02T00:00:00.000Z');
  await updateSubmissionStatus(db, s1.id, 'archived', '2025-01-03T00:00:00.000Z');
  await addSubmissionNote(db, s1.id, 'Sensitive note Alpha', '2025-01-04T00:00:00.000Z');

  // Force updated_at far in the past on an active record to prove Worker ignores updated_at.
  const s2 = await persistContactSubmission(db, {
    kind: 'contact',
    name: 'Active Old UpdatedAt',
    email: 'active@example.invalid',
    category: 'general',
    subject: 'Active',
    message: 'Still active despite ancient updated_at.',
    routePath: '/contact',
    idempotencyKey: '',
    turnstileToken: '',
  }, '2025-01-05T00:00:00.000Z');
  sqlite.prepare('UPDATE submissions SET updated_at = ? WHERE id = ?').run('2015-01-01T00:00:00.000Z', s2.id);

  // Legacy archived without resolution
  const s3 = await persistFeedbackSubmission(db, {
    kind: 'feedback',
    category: 'general_feedback',
    summary: 'Unanchored archive',
    message: 'Archived without resolution timestamp.',
    steps: '',
    replyEmail: 'unanchored@example.invalid',
    routePath: '/feedback',
    browserContext: 'Firefox',
    submittedAt: '2025-01-06T00:00:00.000Z',
    idempotencyKey: '',
    turnstileToken: '',
  }, '2025-01-06T00:00:00.000Z');
  await updateSubmissionStatus(db, s3.id, 'archived', '2025-01-07T00:00:00.000Z');

  // Protected category
  await persistContactSubmission(db, {
    kind: 'contact',
    name: 'Privacy User',
    email: 'privacy@example.invalid',
    category: 'privacy_request',
    subject: 'Privacy',
    message: 'Protected privacy category record.',
    routePath: '/contact',
    idempotencyKey: '',
    turnstileToken: '',
  }, '2025-01-08T00:00:00.000Z');

  // Explicit legal hold on general submission
  const s5 = await persistContactSubmission(db, {
    kind: 'contact',
    name: 'Held User',
    email: 'held@example.invalid',
    category: 'general',
    subject: 'Held',
    message: 'Manually held general submission.',
    routePath: '/contact',
    idempotencyKey: '',
    turnstileToken: '',
  }, '2025-01-09T00:00:00.000Z');
  sqlite
    .prepare('UPDATE submissions SET legal_hold = 1, hold_reason = ?, hold_set_at = ? WHERE id = ?')
    .run('Test legal hold', '2025-01-10T00:00:00.000Z', s5.id);

  // Expired session & revoked session & stale login attempt (read-only count targets)
  sqlite
    .prepare('INSERT INTO admin_sessions (id, token_hash, created_at, expires_at, revoked_at) VALUES (?, ?, ?, ?, ?)')
    .run('avs_exp', 'hash_exp', '2025-01-01T00:00:00.000Z', '2025-01-01T08:00:00.000Z', null);
  sqlite
    .prepare('INSERT INTO admin_sessions (id, token_hash, created_at, expires_at, revoked_at) VALUES (?, ?, ?, ?, ?)')
    .run('avs_rev', 'hash_rev', '2026-12-20T00:00:00.000Z', '2026-12-29T00:00:00.000Z', '2026-12-20T01:00:00.000Z');
  sqlite
    .prepare('INSERT INTO admin_login_attempts (key_hash, window_started_at, attempt_count, locked_until, updated_at) VALUES (?, ?, 3, NULL, ?)')
    .run('attempt_stale', '2025-01-01T00:00:00.000Z', '2025-01-01T00:05:00.000Z');

  return { s1, s2, s3, s5 };
}

async function main() {
  await check('Static safety proof: Worker has zero live-deletion SQL, zero Cron Triggers, and zero Production D1 bindings', () => {
    const workerSrc = [
      readFileSync(resolve('workers/retention-cleanup/src/cleanupRunner.ts'), 'utf8'),
      readFileSync(resolve('workers/retention-cleanup/src/index.ts'), 'utf8'),
      readFileSync(resolve('workers/retention-cleanup/src/types.ts'), 'utf8'),
    ].join('\n');

    const forbiddenSql = [
      /DELETE\s+FROM\s+submissions/i,
      /DELETE\s+FROM\s+submission_notes/i,
      /DELETE\s+FROM\s+admin_sessions/i,
      /DELETE\s+FROM\s+admin_login_attempts/i,
      /DELETE\s+FROM\s+deletion_events/i,
      /DELETE\s+FROM\s+governance_events/i,
      /UPDATE\s+submissions\b/i,
      /UPDATE\s+submission_notes\b/i,
      /DROP\s+TABLE/i,
      /TRUNCATE\b/i,
    ];
    for (const pattern of forbiddenSql) {
      assert.ok(!pattern.test(workerSrc), `Worker source contains forbidden SQL pattern: ${pattern}`);
    }
    const workerCodeOnly = workerSrc
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    assert.ok(
      !/updated_at/.test(workerCodeOnly.replace(/FROM admin_login_attempts WHERE updated_at < \?/g, '')),
      'Worker must not inspect submissions.updated_at'
    );

    const workerToml = readFileSync(resolve('workers/retention-cleanup/wrangler.toml'), 'utf8');
    const activeLines = workerToml
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'))
      .join('\n');
    assert.ok(!activeLines.includes('[triggers]'), 'Worker wrangler.toml must have no [triggers]');
    assert.ok(!activeLines.includes('crons'), 'Worker wrangler.toml must have no crons');
    assert.ok(!activeLines.includes('d1_databases'), 'Worker wrangler.toml must have no active d1_databases binding');
    assert.ok(!activeLines.includes('d9cb6296-8163-4eec-938a-966c3759e37a'), 'Worker must not reference Production DB ID');
    assert.ok(!activeLines.includes('uvora-admin'), 'Worker must not reference Production DB name');
    assert.match(activeLines, /DRY_RUN\s*=\s*"true"/);

    // Root wrangler.toml untouched and isolated
    const rootToml = readFileSync(resolve('wrangler.toml'), 'utf8');
    const rootActiveToml = rootToml
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'))
      .join('\n');
    const beforeProd = rootActiveToml.split('[env.production')[0];
    assert.ok(!beforeProd.includes('d1_databases'), 'Root wrangler.toml must have zero top-level d1_databases');
    const previewSection = rootActiveToml.split('[env.preview')[1] ?? '';
    assert.ok(!previewSection.includes('d1_databases'), 'Preview must have zero d1_databases');
    assert.ok(rootActiveToml.includes('d9cb6296-8163-4eec-938a-966c3759e37a'));
  });

  await check('Dry-run executes bounded pagination, records accurate non-PII summaries, and leaves all data byte-for-byte unchanged', async () => {
    const { db, sqlite } = createSqliteD1Adapter();
    const { s1, s2, s3 } = await seedTestRecords(db, sqlite);
    const before = snapshotDataTables(sqlite);
    const logs: StructuredCleanupLog[] = [];
    const nowMs = Date.parse('2026-12-23T00:00:00.000Z');

    // Bounded partial scan (pageSize=2, maxCandidates=3) -> 2 pages, truncated=true
    const partial = await runDryRunCleanup(
      { UVORA_DB: db, DRY_RUN: 'true' },
      { runId: 'uvr_partial_001', pageSize: 2, maxCandidates: 3, nowMs, log: (e) => logs.push(e) }
    );
    assert.equal(partial.ok, true);
    if (partial.ok) {
      assert.equal(partial.idempotentReplay, false);
      assert.equal(partial.run.mode, 'dry_run');
      assert.equal(partial.run.status, 'completed');
      assert.equal(partial.run.examinedCount, 3);
      assert.equal(partial.run.eligibleCount, 0);
      assert.equal(partial.run.deletedSubmissionsCount, 0);
      assert.equal(partial.run.deletedNotesCount, 0);
      assert.equal(partial.run.deletedSessionsCount, 0);
      assert.equal(partial.run.deletedLoginAttemptsCount, 0);
      assert.equal(partial.pagesScanned, 2);
      assert.equal(partial.truncated, true);
    }

    // Full scan (pageSize=2, maxCandidates=50) -> 3 pages, truncated=false
    const full = await runDryRunCleanup(
      { UVORA_DB: db, DRY_RUN: 'true' },
      { runId: 'uvr_full_001', pageSize: 2, maxCandidates: 50, nowMs, log: (e) => logs.push(e) }
    );
    assert.equal(full.ok, true);
    if (full.ok) {
      assert.equal(full.run.examinedCount, 5);
      assert.equal(full.run.eligibleCount, 0);
      assert.equal(full.run.skippedProtectedCount, 1);
      assert.equal(full.run.skippedHeldCount, 1);
      assert.equal(full.run.skippedUnanchoredCount, 1);
      assert.equal(full.exclusionCounts?.policy_not_approved, 1);
      assert.equal(full.exclusionCounts?.active_status, 1);
      assert.equal(full.exclusionCounts?.archived_without_resolution, 1);
      assert.equal(full.exclusionCounts?.protected_category, 1);
      assert.equal(full.exclusionCounts?.legal_hold, 1);
      assert.equal(full.wouldCleanupSessionsCount, 2);
      assert.equal(full.wouldCleanupLoginAttemptsCount, 1);
      assert.equal(full.pagesScanned, 3);
      assert.equal(full.truncated, false);
    }

    // Byte-for-byte zero mutation proof on ALL user/auth/audit tables
    const after = snapshotDataTables(sqlite);
    assert.deepEqual(after, before, 'Dry-run must never mutate or delete any data table');

    // Lock released after run
    const locks = sqlite.prepare('SELECT COUNT(1) AS c FROM retention_locks').get() as { c: number };
    assert.equal(locks.c, 0);

    // Zero PII in structured logs
    const logBlob = JSON.stringify(logs);
    for (const forbidden of [
      'Secret Name Alpha',
      'alpha@example.invalid',
      'Alpha Subject',
      'Alpha confidential',
      'Sensitive note Alpha',
      'active@example.invalid',
      'unanchored@example.invalid',
      'privacy@example.invalid',
      'held@example.invalid',
      s1.id,
      s2.id,
      s3.id,
    ]) {
      assert.ok(!logBlob.includes(forbidden), `Structured log leaked PII: ${forbidden}`);
    }
  });

  await check('Worker enforces idempotency, active-lock concurrency protection, and expired-lock recovery', async () => {
    const { db, sqlite } = createSqliteD1Adapter();
    await seedTestRecords(db, sqlite);
    const nowMs = Date.parse('2026-12-23T00:00:00.000Z');
    const silentLog = () => undefined;

    const first = await runDryRunCleanup(
      { UVORA_DB: db, DRY_RUN: 'true' },
      { runId: 'uvr_idem_001', nowMs, log: silentLog }
    );
    assert.equal(first.ok, true);
    const replay = await runDryRunCleanup(
      { UVORA_DB: db, DRY_RUN: 'true' },
      { runId: 'uvr_idem_001', nowMs: nowMs + 1000, log: silentLog }
    );
    assert.equal(replay.ok, true);
    if (replay.ok) {
      assert.equal(replay.idempotentReplay, true);
      assert.equal(replay.pagesScanned, 0);
    }
    assert.equal(
      (sqlite.prepare('SELECT COUNT(1) AS c FROM cleanup_runs WHERE id = ?').get('uvr_idem_001') as { c: number }).c,
      1
    );

    // Active unexpired lock blocks concurrent run without stealing the lock
    sqlite
      .prepare('INSERT INTO retention_locks (lock_name, owner_run_id, acquired_at, expires_at) VALUES (?, ?, ?, ?)')
      .run(CLEANUP_LOCK_NAME, 'uvr_other_active', '2026-12-23T00:00:00.000Z', '2026-12-23T00:05:00.000Z');

    const skipped = await runDryRunCleanup(
      { UVORA_DB: db, DRY_RUN: 'true' },
      { runId: 'uvr_blocked_001', nowMs: nowMs + 60_000, log: silentLog }
    );
    assert.equal(skipped.ok, true);
    if (skipped.ok) {
      assert.equal(skipped.run.status, 'skipped_locked');
      assert.equal(skipped.run.examinedCount, 0);
    }
    const lockOwner = sqlite
      .prepare('SELECT owner_run_id FROM retention_locks WHERE lock_name = ?')
      .get(CLEANUP_LOCK_NAME) as { owner_run_id: string };
    assert.equal(lockOwner.owner_run_id, 'uvr_other_active', 'Skipped run must never release another owner lock');

    // After lease expires, next run safely reclaims and releases lock
    const reclaimed = await runDryRunCleanup(
      { UVORA_DB: db, DRY_RUN: 'true' },
      { runId: 'uvr_reclaim_001', nowMs: nowMs + 10 * 60_000, log: silentLog }
    );
    assert.equal(reclaimed.ok, true);
    if (reclaimed.ok) assert.equal(reclaimed.run.status, 'completed');
    assert.equal(
      (sqlite.prepare('SELECT COUNT(1) AS c FROM retention_locks').get() as { c: number }).c,
      0
    );
  });

  await check('Worker handles scan failures safely, releases lock, and records failed status with zero deletions', async () => {
    const failFlag = { value: true };
    const { db, sqlite } = createSqliteD1Adapter({ failOnSubmissionsQuery: failFlag });
    const logs: StructuredCleanupLog[] = [];

    const failed = await runDryRunCleanup(
      { UVORA_DB: db, DRY_RUN: 'true' },
      { runId: 'uvr_fail_001', log: (e) => logs.push(e) }
    );
    assert.equal(failed.ok, false);
    if (!failed.ok) {
      assert.equal(failed.errorCode, 'CLEANUP_FAILED');
      assert.equal(failed.run?.status, 'failed');
      assert.equal(failed.run?.errorCode, 'SCAN_ERROR');
      assert.equal(failed.run?.deletedSubmissionsCount, 0);
    }
    assert.equal(
      (sqlite.prepare('SELECT COUNT(1) AS c FROM retention_locks').get() as { c: number }).c,
      0,
      'Lock must always be released after failure'
    );
    assert.ok(!JSON.stringify(logs).includes('Simulated D1 read failure'), 'Raw error messages must not leak into logs');
  });

  await check('Worker prevents duplicate runId re-entry during running state and under simultaneous execution', async () => {
    let scanCalls = 0;
    let releaseScan!: () => void;
    let signalFirstEnteredScan!: () => void;
    const firstEnteredScan = new Promise<void>((res) => {
      signalFirstEnteredScan = res;
    });
    const scanGate = new Promise<void>((res) => {
      releaseScan = res;
    });
    let pausedOnce = false;

    const { db, sqlite } = createSqliteD1Adapter({
      onSubmissionsQuery: async () => {
        scanCalls += 1;
        if (!pausedOnce) {
          pausedOnce = true;
          signalFirstEnteredScan();
          await scanGate;
        }
      },
    });
    await seedTestRecords(db, sqlite);
    const before = snapshotDataTables(sqlite);
    const nowMs = Date.parse('2026-12-23T00:00:00.000Z');
    const logs: StructuredCleanupLog[] = [];

    // Launch two simultaneous invocations with the exact same runId.
    const sameIdA = runDryRunCleanup(
      { UVORA_DB: db, DRY_RUN: 'true' },
      { runId: 'uvr_conc_same_01', nowMs, log: (e) => logs.push(e) }
    );
    const sameIdB = runDryRunCleanup(
      { UVORA_DB: db, DRY_RUN: 'true' },
      { runId: 'uvr_conc_same_01', nowMs, log: (e) => logs.push(e) }
    );

    await firstEnteredScan;

    // Third invocation arrives explicitly while the original run is marked running in DB.
    const midRunRow = sqlite
      .prepare('SELECT status FROM cleanup_runs WHERE id = ?')
      .get('uvr_conc_same_01') as { status: string };
    assert.equal(midRunRow.status, 'running');
    const midRunDup = await runDryRunCleanup(
      { UVORA_DB: db, DRY_RUN: 'true' },
      { runId: 'uvr_conc_same_01', nowMs: nowMs + 1000, log: (e) => logs.push(e) }
    );
    assert.equal(midRunDup.ok, false);
    if (!midRunDup.ok) assert.equal(midRunDup.errorCode, 'RUN_ALREADY_RUNNING');

    releaseScan();
    const [resA, resB] = await Promise.all([sameIdA, sameIdB]);
    const winners = [resA, resB].filter((r) => r.ok);
    const losers = [resA, resB].filter((r) => !r.ok);
    assert.equal(winners.length, 1, 'Exactly one invocation may execute a given runId');
    assert.equal(losers.length, 1, 'Duplicate simultaneous invocation must be refused');
    if (winners[0]?.ok) assert.equal(winners[0].run.status, 'completed');
    if (losers[0] && !losers[0].ok) assert.equal(losers[0].errorCode, 'RUN_ALREADY_RUNNING');
    assert.equal(scanCalls, 1, 'Scan query must execute only once for the winning invocation');
    assert.equal(
      (sqlite.prepare('SELECT COUNT(1) AS c FROM retention_locks').get() as { c: number }).c,
      0,
      'Winning owner must release its lock on completion'
    );
    assert.deepEqual(snapshotDataTables(sqlite), before);

    // Explicitly seeded running row WITHOUT a lock must also never allow re-entry.
    sqlite
      .prepare("INSERT INTO cleanup_runs (id, mode, status, started_at) VALUES (?, 'dry_run', 'running', ?)")
      .run('uvr_orphan_running', '2026-12-23T00:00:00.000Z');
    const orphanRetry = await runDryRunCleanup(
      { UVORA_DB: db, DRY_RUN: 'true' },
      { runId: 'uvr_orphan_running', nowMs: nowMs + 5000, log: (e) => logs.push(e) }
    );
    assert.equal(orphanRetry.ok, false);
    if (!orphanRetry.ok) assert.equal(orphanRetry.errorCode, 'RUN_ALREADY_RUNNING');
    assert.equal(scanCalls, 1, 'Orphan running runId must never re-enter scan loop');
  });

  await check('Competing distinct runIds serialize cleanly, skipped runs stay idempotent, and owner-matched release survives lease takeover', async () => {
    let scanCalls = 0;
    let releaseFirst!: () => void;
    let signalFirstEntered!: () => void;
    const firstEntered = new Promise<void>((res) => {
      signalFirstEntered = res;
    });
    const firstGate = new Promise<void>((res) => {
      releaseFirst = res;
    });
    let pausedOnce = false;

    const { db, sqlite } = createSqliteD1Adapter({
      onSubmissionsQuery: async () => {
        scanCalls += 1;
        if (!pausedOnce) {
          pausedOnce = true;
          signalFirstEntered();
          await firstGate;
        }
      },
    });
    await seedTestRecords(db, sqlite);
    const nowMs = Date.parse('2026-12-23T00:00:00.000Z');
    const silentLog = () => undefined;

    const runOne = runDryRunCleanup(
      { UVORA_DB: db, DRY_RUN: 'true' },
      { runId: 'uvr_comp_001', nowMs, lockTtlMs: 30_000, log: silentLog }
    );
    const runTwo = runDryRunCleanup(
      { UVORA_DB: db, DRY_RUN: 'true' },
      { runId: 'uvr_comp_002', nowMs, lockTtlMs: 30_000, log: silentLog }
    );
    await firstEntered;

    // Simulate runOne's lease expiring while stalled, and runThree reclaiming the lock.
    sqlite
      .prepare('UPDATE retention_locks SET expires_at = ? WHERE lock_name = ?')
      .run('2026-12-22T23:59:00.000Z', CLEANUP_LOCK_NAME);
    const runThree = await runDryRunCleanup(
      { UVORA_DB: db, DRY_RUN: 'true' },
      { runId: 'uvr_comp_003', nowMs: nowMs + 1000, lockTtlMs: 60_000, log: silentLog }
    );
    assert.equal(runThree.ok, true);
    if (runThree.ok) assert.equal(runThree.run.status, 'completed');

    // Place a fresh active lock owned by an unrelated run; runOne finishing must NOT delete it!
    sqlite
      .prepare('INSERT INTO retention_locks (lock_name, owner_run_id, acquired_at, expires_at) VALUES (?, ?, ?, ?)')
      .run(CLEANUP_LOCK_NAME, 'uvr_comp_004:foreign-token', '2026-12-23T00:00:01.000Z', '2026-12-23T00:10:00.000Z');

    releaseFirst();
    const [r1, r2] = await Promise.all([runOne, runTwo]);
    assert.equal(r1.ok, true);
    assert.equal(r2.ok, true);
    if (r1.ok && r2.ok) {
      const statuses = [r1.run.status, r2.run.status].sort();
      assert.deepEqual(statuses, ['completed', 'skipped_locked']);
      const skippedId = r1.run.status === 'skipped_locked' ? 'uvr_comp_001' : 'uvr_comp_002';
      const replaySkipped = await runDryRunCleanup(
        { UVORA_DB: db, DRY_RUN: 'true' },
        { runId: skippedId, nowMs: nowMs + 2000, log: silentLog }
      );
      assert.equal(replaySkipped.ok, true);
      if (replaySkipped.ok) {
        assert.equal(replaySkipped.idempotentReplay, true);
        assert.equal(replaySkipped.run.status, 'skipped_locked');
      }
    }

    const survivingLock = sqlite
      .prepare('SELECT owner_run_id FROM retention_locks WHERE lock_name = ?')
      .get(CLEANUP_LOCK_NAME) as { owner_run_id: string } | undefined;
    assert.equal(
      survivingLock?.owner_run_id,
      'uvr_comp_004:foreign-token',
      'Stale owner must never release another owner lock'
    );
    assert.equal(scanCalls, 2, 'Only winning runOne and post-expiry runThree may scan');
  });

  await check('Worker strictly requires DRY_RUN === "true" and refuses missing/invalid values, live mode, approved policy, invalid runId, missing DB, and HTTP triggers', async () => {
    const { db, sqlite } = createSqliteD1Adapter();
    await seedTestRecords(db, sqlite);
    const before = snapshotDataTables(sqlite);
    const silentLog = () => undefined;

    const invalidDryRunValues: Array<string | undefined> = [
      undefined,
      '',
      ' ',
      'false',
      '0',
      'no',
      ' true',
      'true ',
      'TRUE',
      'True',
    ];
    for (let i = 0; i < invalidDryRunValues.length; i += 1) {
      const value = invalidDryRunValues[i];
      const res = await runDryRunCleanup(
        { UVORA_DB: db, DRY_RUN: value },
        { runId: `uvr_dry_ref_${String(i).padStart(2, '0')}`, log: silentLog }
      );
      assert.equal(res.ok, false, `DRY_RUN=${JSON.stringify(value)} must be refused`);
      if (!res.ok) assert.equal(res.errorCode, 'LIVE_MODE_DISABLED');
    }

    const rLiveOpt = await runDryRunCleanup({ UVORA_DB: db, DRY_RUN: 'true' }, { runId: 'uvr_ref_02', mode: 'live', log: silentLog });
    assert.equal(rLiveOpt.ok, false);
    if (!rLiveOpt.ok) assert.equal(rLiveOpt.errorCode, 'LIVE_MODE_DISABLED');

    const rPolicy = await runDryRunCleanup({ UVORA_DB: db, DRY_RUN: 'true' }, { runId: 'uvr_ref_03', policyApproved: true, log: silentLog });
    assert.equal(rPolicy.ok, false);
    if (!rPolicy.ok) assert.equal(rPolicy.errorCode, 'POLICY_NOT_APPROVED');

    const rBadId = await runDryRunCleanup({ UVORA_DB: db, DRY_RUN: 'true' }, { runId: 'bad id!', log: silentLog });
    assert.equal(rBadId.ok, false);
    if (!rBadId.ok) assert.equal(rBadId.errorCode, 'INVALID_RUN_ID');

    const rNoDb = await runDryRunCleanup({ DRY_RUN: 'true' }, { runId: 'uvr_ref_04', log: silentLog });
    assert.equal(rNoDb.ok, false);
    if (!rNoDb.ok) assert.equal(rNoDb.errorCode, 'STORAGE_UNAVAILABLE');

    assert.deepEqual(snapshotDataTables(sqlite), before);

    const getRes = await workerEntry.fetch(new Request('https://worker.local/', { method: 'GET' }));
    assert.equal(getRes.status, 200);
    const getBody = (await getRes.json()) as Record<string, unknown>;
    assert.equal(getBody.mode, 'dry_run_only');
    assert.equal(getBody.liveDeletionImplemented, false);
    assert.equal(getBody.cronEnabled, false);

    const postRes = await workerEntry.fetch(new Request('https://worker.local/', { method: 'POST' }));
    assert.equal(postRes.status, 405);
  });

  assert.equal(passed, 7, `Expected 7 checks to complete, got ${passed}`);
  console.log(`\nRetention dry-run Worker verification passed: ${passed} checks.`);
}

let completedMain = false;
process.on('beforeExit', () => {
  if (!completedMain) {
    console.error('FAIL: verify-retention-worker exited before main() resolved (possible unresolved promise)');
    process.exit(1);
  }
});

main()
  .then(() => {
    completedMain = true;
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
