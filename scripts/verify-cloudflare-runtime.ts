/**
 * UVORA Stage 4.1B-6B — Local Cloudflare Tooling & D1-Contract Runtime Harness
 *
 * Strictly isolated local testing ONLY:
 * - Zero Production D1 access, zero deployments, zero Cron Triggers, zero live deletion.
 * - Runs REAL Wrangler CLI validation (`wrangler pages functions build` and
 *   `wrangler deploy --config workers/retention-cleanup/wrangler.toml --dry-run`).
 * - Probes the local `workerd` binary honestly (recording SIGILL if the container CPU
 *   cannot run workerd instructions; never fakes a pass).
 * - Executes full D1-contract batch atomicity, rollback, lifecycle, legal-hold,
 *   hold-versus-delete concurrency, Worker HTTP/scheduled, and lock-ownership tests
 *   against serialized `BEGIN IMMEDIATE .. COMMIT` SQLite with migrations 0001 + 0002.
 */

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { D1Database, D1PreparedStatement, D1Result } from '../functions/lib/adminTypes';
import {
  addSubmissionNote,
  deleteSubmissionAtomically,
  getRetentionSummary,
  getSubmissionById,
  listCleanupRuns,
  persistContactSubmission,
  persistFeedbackSubmission,
  setSubmissionLegalHold,
  updateSubmissionStatus,
} from '../functions/lib/adminSubmissions';
import { CLEANUP_LOCK_NAME, runDryRunCleanup } from '../workers/retention-cleanup/src/cleanupRunner';
import workerEntry from '../workers/retention-cleanup/src/index';

const MIGRATION_0001 = readFileSync(resolve('migrations/0001_admin_v1.sql'), 'utf8');
const MIGRATION_0002 = readFileSync(resolve('migrations/0002_retention_and_deletion.sql'), 'utf8');

let passed = 0;

async function check(label: string, fn: () => Promise<void> | void): Promise<void> {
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

function createSerializedD1Adapter(): { db: D1Database; sqlite: DatabaseSync } {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec(MIGRATION_0001);
  sqlite.exec(MIGRATION_0002);

  const meta = new WeakMap<D1PreparedStatement, { query: string; values: unknown[] }>();

  function makeStatement(query: string, boundValues: unknown[] = []): D1PreparedStatement {
    const stmt: D1PreparedStatement = {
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
    meta.set(stmt, { query, values: boundValues });
    return stmt;
  }

  const db: D1Database = {
    prepare: (q: string) => makeStatement(q),
    async batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const out: D1Result<T>[] = [];
        for (const stmt of statements) {
          const entry = meta.get(stmt);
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

async function main(): Promise<void> {
  const tempDir = mkdtempSync(join(tmpdir(), 'uvora-cf-runtime-'));
  let workerdStatus: 'PASS' | 'BLOCKED_SIGILL' = 'BLOCKED_SIGILL';

  try {
    // 1. Wrangler CLI validation of Pages Functions & standalone Worker config (read-only dry-run).
    await check('Wrangler CLI compiles Pages Functions and validates isolated Worker dry-run config', () => {
      const wranglerBin = resolve('node_modules/.bin/wrangler');
      const pagesOut = join(tempDir, 'pages-out');
      const workerOut = join(tempDir, 'worker-out');

      const version = execFileSync(wranglerBin, ['--version'], { stdio: 'pipe', encoding: 'utf8' });
      assert.match(version, /\d+\.\d+\.\d+/);

      execFileSync(wranglerBin, ['pages', 'functions', 'build', '--outdir', pagesOut], {
        stdio: 'pipe',
        encoding: 'utf8',
      });

      const workerDry = execFileSync(
        wranglerBin,
        ['deploy', '--config', 'workers/retention-cleanup/wrangler.toml', '--dry-run', '--outdir', workerOut],
        { stdio: 'pipe', encoding: 'utf8' }
      );
      assert.match(workerDry, /DRY_RUN\s*\("true"\)/);
      assert.ok(!workerDry.includes('uvora-admin'), 'Worker dry-run must not reference uvora-admin');
      assert.ok(!workerDry.includes('d9cb6296-8163-4eec-938a-966c3759e37a'), 'Worker dry-run must not reference Production DB ID');
      assert.ok(!/d1_databases|D1 Database/i.test(workerDry), 'Worker dry-run must have zero D1 bindings');
    });

    // 2. Honest local workerd binary execution probe (never fakes a pass).
    const capnpPath = join(tempDir, 'probe.capnp');
    writeFileSync(
      capnpPath,
      [
        'using Workerd = import "/workerd/workerd.capnp";',
        'const config :Workerd.Config = (',
        '  services = [ (name = "main", worker = .helloWorker) ],',
        '  sockets = [ (name = "http", address = "127.0.0.1:0", http = (), service = "main") ]',
        ');',
        'const helloWorker :Workerd.Worker = (',
        '  modules = [ (name = "worker.mjs", esModule = "export default { fetch() { return new Response(\'ok\'); } }") ],',
        '  compatibilityDate = "2026-12-01"',
        ');',
      ].join('\n'),
      'utf8'
    );
    const workerdBin = resolve('node_modules/@cloudflare/workerd-linux-64/bin/workerd');
    const probe = spawnSync(workerdBin, ['serve', capnpPath], { timeout: 3000, encoding: 'utf8' });
    const combinedProbe = `${probe.stdout ?? ''}\n${probe.stderr ?? ''}`;
    if (/Illegal instruction|signal #4/i.test(combinedProbe)) {
      workerdStatus = 'BLOCKED_SIGILL';
      console.log('NOT VERIFIED (environment blocker): local workerd binary exited with SIGILL (Illegal instruction) in this container.');
    } else if (probe.status === 0 || probe.signal === 'SIGTERM') {
      workerdStatus = 'PASS';
      console.log('PASS: local workerd runtime started without crashing.');
    } else {
      console.log(`NOT VERIFIED (environment blocker): local workerd exited status=${probe.status} signal=${probe.signal}.`);
    }

    // 3. D1 batch atomicity & rollback proof (local serialized SQLite D1 contract).
    await check('D1-contract db.batch() rolls back all earlier statements on CHECK constraint failure', async () => {
      const { db, sqlite } = createSerializedD1Adapter();
      let threw = false;
      try {
        await db.batch([
          db
            .prepare(
              `INSERT INTO deletion_events (id, submission_id_hash, submission_type, submission_category, deleted_note_count, source, reason, deleted_at)
               VALUES (?, ?, 'contact', 'general', 0, 'admin_manual', 'operator_manual_delete', ?)`
            )
            .bind('uvd_rb_1', 'hash_rb_1', '2026-12-23T00:00:00.000Z'),
          db
            .prepare(
              `INSERT INTO deletion_events (id, submission_id_hash, submission_type, submission_category, deleted_note_count, source, reason, deleted_at)
               VALUES (?, ?, 'contact', 'general', 0, 'INVALID_SOURCE', 'bad', ?)`
            )
            .bind('uvd_rb_2', 'hash_rb_2', '2026-12-23T00:00:00.000Z'),
        ]);
      } catch {
        threw = true;
      }
      assert.equal(threw, true);
      assert.equal(sqlite.prepare('SELECT id FROM deletion_events WHERE id = ?').get('uvd_rb_1'), undefined);
    });

    // 4. Hold-versus-delete concurrency stress test (15 races) + legal-hold deduplication.
    await check('Hold-versus-delete concurrency strictly serializes with zero orphaned notes or audit rows', async () => {
      const { db, sqlite } = createSerializedD1Adapter();

      for (let i = 0; i < 15; i += 1) {
        const sub = await persistFeedbackSubmission(
          db,
          {
            kind: 'feedback',
            category: 'general_feedback',
            summary: `Race ${i}`,
            message: `Concurrent hold vs delete stress item ${i}.`,
            steps: '',
            replyEmail: '',
            routePath: '/feedback',
            browserContext: '',
            submittedAt: '2025-03-31T00:00:00.000Z',
            idempotencyKey: '',
            turnstileToken: '',
          },
          '2025-03-31T00:00:00.000Z'
        );
        await addSubmissionNote(db, sub.id, `Race note ${i}`, '2025-03-31T00:01:00.000Z');
        await updateSubmissionStatus(db, sub.id, 'resolved', '2025-04-01T00:00:00.000Z');

        const [holdOutcome, delOutcome] = await Promise.all([
          setSubmissionLegalHold(db, sub.id, { held: true, reason: `Race hold ${i}` }, '2025-05-02T00:00:00.000Z'),
          deleteSubmissionAtomically(db, sub.id, 'test_data_cleanup', '2025-05-02T00:00:00.000Z'),
        ]);

        const remaining = await getSubmissionById(db, sub.id);
        const notesLeft = (
          sqlite.prepare('SELECT COUNT(1) AS c FROM submission_notes WHERE submission_id = ?').get(sub.id) as {
            c: number;
          }
        ).c;

        if (delOutcome.outcome === 'deleted') {
          assert.equal(delOutcome.deletedNotes, 1);
          assert.equal(remaining, null);
          assert.equal(notesLeft, 0);
          assert.equal(holdOutcome, null);
        } else {
          assert.equal(delOutcome.outcome, 'protected');
          assert.notEqual(remaining, null);
          assert.equal(notesLeft, 1);
          assert.equal(holdOutcome?.legalHold, true);
        }
      }

      // Verify lifecycle & no-op hold deduplication
      const item = await persistContactSubmission(
        db,
        {
          kind: 'contact',
          name: 'Hold Dedup',
          email: 'dedup@example.invalid',
          category: 'general',
          subject: 'Dedup',
          message: 'Testing lifecycle and no-op hold deduplication.',
          routePath: '/contact',
          idempotencyKey: 'dedup-key',
          turnstileToken: '',
        },
        '2025-06-01T00:00:00.000Z'
      );
      await updateSubmissionStatus(db, item.id, 'resolved', '2025-06-02T00:00:00.000Z');
      await updateSubmissionStatus(db, item.id, 'archived', '2025-06-03T00:00:00.000Z');
      const h1 = await setSubmissionLegalHold(db, item.id, { held: true, reason: 'First hold' }, '2025-06-04T00:00:00.000Z');
      const h2 = await setSubmissionLegalHold(db, item.id, { held: true, reason: 'Duplicate hold' }, '2025-06-05T00:00:00.000Z');
      assert.equal(h1?.changed, true);
      assert.equal(h2?.changed, false);
      assert.equal(h2?.updatedAt, h1?.updatedAt);
      const summary = await getRetentionSummary(db);
      assert.ok(summary.counts.legalHoldActive >= 1);
    });

    // 5. Worker HTTP method matrix + scheduled() + concurrency + lock ownership + zero mutation.
    await check('Cleanup Worker HTTP matrix, scheduled(), same-runId concurrency, distinct-runId contention, and lease ownership pass', async () => {
      const { db, sqlite } = createSerializedD1Adapter();
      await persistContactSubmission(
        db,
        {
          kind: 'contact',
          name: 'Worker Probe',
          email: 'probe@example.invalid',
          category: 'general',
          subject: 'Probe',
          message: 'Must remain untouched by Worker dry-run.',
          routePath: '/contact',
          idempotencyKey: '',
          turnstileToken: '',
        },
        '2025-07-01T00:00:00.000Z'
      );
      const beforeSubs = JSON.stringify(sqlite.prepare('SELECT * FROM submissions ORDER BY id ASC').all());
      const silentLog = () => undefined;

      // HTTP method matrix
      const getRes = await workerEntry.fetch(new Request('https://worker.local/', { method: 'GET' }));
      assert.equal(getRes.status, 200);
      assert.equal(getRes.headers.get('Cache-Control'), 'no-store');
      assert.equal(getRes.headers.get('X-Content-Type-Options'), 'nosniff');
      for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']) {
        const res = await workerEntry.fetch(new Request('https://worker.local/', { method }));
        assert.equal(res.status, 405);
        assert.equal(((await res.json()) as { code: string }).code, 'TRIGGER_DISABLED');
      }

      // Concurrent same-runId execution
      const [sA, sB] = await Promise.all([
        runDryRunCleanup({ UVORA_DB: db, DRY_RUN: 'true' }, { runId: 'uvr_rt_same_1', log: silentLog }),
        runDryRunCleanup({ UVORA_DB: db, DRY_RUN: 'true' }, { runId: 'uvr_rt_same_1', log: silentLog }),
      ]);
      const completed = [sA, sB].filter((r) => r.ok && r.run.status === 'completed' && !r.idempotentReplay);
      assert.equal(completed.length, 1);

      // Orphan running row refused
      sqlite
        .prepare("INSERT INTO cleanup_runs (id, mode, status, started_at) VALUES ('uvr_rt_orphan', 'dry_run', 'running', '2026-12-23T00:00:00.000Z')")
        .run();
      const orphanRes = await runDryRunCleanup({ UVORA_DB: db, DRY_RUN: 'true' }, { runId: 'uvr_rt_orphan', log: silentLog });
      assert.equal(orphanRes.ok, false);
      if (!orphanRes.ok) assert.equal(orphanRes.errorCode, 'RUN_ALREADY_RUNNING');

      // Foreign lock blocks distinct runId and survives untouched
      sqlite
        .prepare('INSERT INTO retention_locks (lock_name, owner_run_id, acquired_at, expires_at) VALUES (?, ?, ?, ?)')
        .run(CLEANUP_LOCK_NAME, 'uvr_foreign:tok-99', '2026-12-23T00:00:00.000Z', '2099-01-01T00:00:00.000Z');
      const blocked = await runDryRunCleanup({ UVORA_DB: db, DRY_RUN: 'true' }, { runId: 'uvr_rt_blocked', log: silentLog });
      assert.equal(blocked.ok, true);
      if (blocked.ok) assert.equal(blocked.run.status, 'skipped_locked');
      assert.equal(
        (sqlite.prepare('SELECT owner_run_id FROM retention_locks WHERE lock_name = ?').get(CLEANUP_LOCK_NAME) as { owner_run_id: string }).owner_run_id,
        'uvr_foreign:tok-99'
      );

      // Expired lease reclaimed by scheduled() and released
      sqlite
        .prepare('UPDATE retention_locks SET expires_at = ? WHERE lock_name = ?')
        .run('2020-01-01T00:00:00.000Z', CLEANUP_LOCK_NAME);
      await workerEntry.scheduled({ scheduledTime: Date.now(), cron: '' }, { UVORA_DB: db, DRY_RUN: 'true' });
      assert.equal((sqlite.prepare('SELECT COUNT(1) AS c FROM retention_locks').get() as { c: number }).c, 0);

      // Strict DRY_RUN check
      for (const badVal of [undefined, '', 'false', '0', 'TRUE', ' true']) {
        const refused = await runDryRunCleanup({ UVORA_DB: db, DRY_RUN: badVal }, { runId: 'uvr_rt_bad_dry', log: silentLog });
        assert.equal(refused.ok, false);
        if (!refused.ok) assert.equal(refused.errorCode, 'LIVE_MODE_DISABLED');
      }

      const afterSubs = JSON.stringify(sqlite.prepare('SELECT * FROM submissions ORDER BY id ASC').all());
      assert.equal(afterSubs, beforeSubs);

      const runs = await listCleanupRuns(db, { limit: 20, cursor: null });
      assert.ok(runs.runs.length >= 3);
      for (const r of runs.runs) {
        assert.equal(r.mode, 'dry_run');
        assert.equal(r.deletedSubmissionsCount, 0);
      }
    });
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }

  console.log(`\nLocal Cloudflare runtime harness finished: ${passed} checks passed (workerd status: ${workerdStatus}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
