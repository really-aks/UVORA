/**
 * Isolated dry-run retention cleanup runner for UVORA (Stage 4.1B-4 + 4.1B-5).
 *
 * CRITICAL SAFETY GUARANTEES:
 * - There is NO live deletion code path in this module.
 * - Never deletes submissions, notes, sessions, or login-attempt records.
 * - Never updates submissions, lifecycle timestamps, statuses, or legal holds.
 * - The ONLY writes performed are lock acquisition/release in `retention_locks`
 *   and dry-run audit summaries in `cleanup_runs`.
 * - Never selects or logs personal data (emails, names, subjects, messages, notes,
 *   browser context, raw IDs, or `updated_at`).
 * - Retention policy remains unapproved (`policyApproved = false`).
 */

import {
  evaluateRetentionEligibility,
  isProtectedCategory,
  type RetentionExclusionReason,
} from '../../../functions/lib/retentionPolicy';
import type {
  D1PreparedStatement,
  D1Result,
  SubmissionStatus,
  SubmissionType,
} from '../../../functions/lib/adminTypes';
import type {
  CleanupRunSummary,
  CleanupWorkerEnv,
  D1Database,
  DryRunCleanupOptions,
  DryRunCleanupResult,
  ExclusionCounts,
  StructuredCleanupLog,
} from './types';

export const CLEANUP_LOCK_NAME = 'uvora_retention_cleanup_dry_run';
const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 100;
const DEFAULT_MAX_CANDIDATES = 200;
const MAX_CANDIDATES_LIMIT = 1000;
const DEFAULT_LOCK_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MIN_LOCK_TTL_MS = 30 * 1000;
const MAX_LOCK_TTL_MS = 30 * 60 * 1000;
const STALE_LOGIN_ATTEMPT_MS = 24 * 60 * 60 * 1000;
const RUN_ID_RE = /^uvr_[a-zA-Z0-9_-]{4,60}$/;

function clampInt(raw: number | string | undefined, fallback: number, min: number, max: number): number {
  const num = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number.parseInt(raw.trim(), 10) : NaN;
  if (!Number.isFinite(num)) return fallback;
  return Math.min(Math.max(Math.trunc(num), min), max);
}

function emptyExclusionCounts(): ExclusionCounts {
  return {
    protected_category: 0,
    legal_hold: 0,
    active_status: 0,
    archived_without_resolution: 0,
    missing_retention_anchor: 0,
    invalid_retention_anchor: 0,
    inconsistent_lifecycle: 0,
    policy_not_approved: 0,
    within_retention_window: 0,
  };
}

function defaultLogger(entry: StructuredCleanupLog): void {
  // Structured non-PII operational log only (Worker scope, never inside Pages Functions).
  console.log(JSON.stringify(entry));
}

function mapRunRow(row: Record<string, unknown>): CleanupRunSummary {
  return {
    id: String(row.id),
    mode: row.mode === 'live' ? 'live' : 'dry_run',
    status: (row.status as CleanupRunSummary['status']) ?? 'failed',
    startedAt: String(row.started_at),
    completedAt: row.completed_at ? String(row.completed_at) : null,
    examinedCount: Number(row.examined_count ?? 0),
    eligibleCount: Number(row.eligible_count ?? 0),
    deletedSubmissionsCount: Number(row.deleted_submissions_count ?? 0),
    deletedNotesCount: Number(row.deleted_notes_count ?? 0),
    deletedSessionsCount: Number(row.deleted_sessions_count ?? 0),
    deletedLoginAttemptsCount: Number(row.deleted_login_attempts_count ?? 0),
    skippedProtectedCount: Number(row.skipped_protected_count ?? 0),
    skippedHeldCount: Number(row.skipped_held_count ?? 0),
    skippedUnanchoredCount: Number(row.skipped_unanchored_count ?? 0),
    errorCode: row.error_code ? String(row.error_code) : null,
  };
}

async function fetchRunById(db: D1Database, runId: string): Promise<CleanupRunSummary | null> {
  const row = await db
    .prepare(
      `SELECT id, mode, status, started_at, completed_at,
              examined_count, eligible_count, deleted_submissions_count, deleted_notes_count,
              deleted_sessions_count, deleted_login_attempts_count,
              skipped_protected_count, skipped_held_count, skipped_unanchored_count, error_code
       FROM cleanup_runs
       WHERE id = ?`
    )
    .bind(runId)
    .first<Record<string, unknown>>();
  return row ? mapRunRow(row) : null;
}

interface LockAcquireResult {
  acquired: boolean;
  ownerToken: string | null;
}

async function acquireLock(
  db: D1Database,
  lockToken: string,
  nowIso: string,
  expiresIso: string
): Promise<LockAcquireResult> {
  // Never allow same-runId re-entry: only an expired lease may be reclaimed.
  const results = await db.batch([
    db
      .prepare(
        `INSERT INTO retention_locks (lock_name, owner_run_id, acquired_at, expires_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(lock_name) DO UPDATE SET
           owner_run_id = excluded.owner_run_id,
           acquired_at = excluded.acquired_at,
           expires_at = excluded.expires_at
         WHERE retention_locks.expires_at <= ?`
      )
      .bind(CLEANUP_LOCK_NAME, lockToken, nowIso, expiresIso, nowIso),
    db
      .prepare('SELECT owner_run_id FROM retention_locks WHERE lock_name = ?')
      .bind(CLEANUP_LOCK_NAME),
  ]);

  const row = (results[1]?.results?.[0] ?? null) as { owner_run_id?: string } | null;
  const ownerToken = typeof row?.owner_run_id === 'string' ? row.owner_run_id : null;
  return { acquired: ownerToken === lockToken, ownerToken };
}

async function releaseLock(db: D1Database, lockToken: string): Promise<void> {
  await db
    .prepare('DELETE FROM retention_locks WHERE lock_name = ? AND owner_run_id = ?')
    .bind(CLEANUP_LOCK_NAME, lockToken)
    .run();
}

interface CandidateScanRow {
  id: string;
  type: SubmissionType;
  category: string;
  status: SubmissionStatus;
  created_at: string;
  resolved_at: string | null;
  archived_at: string | null;
  reopened_at: string | null;
  retention_anchor_at: string | null;
  legal_hold: number;
}

/**
 * Executes a single bounded, locked, idempotent dry-run retention evaluation.
 * Unconditionally refuses live execution and approved-policy overrides in this stage.
 */
export async function runDryRunCleanup(
  env: CleanupWorkerEnv,
  options: DryRunCleanupOptions = {}
): Promise<DryRunCleanupResult> {
  const nowMs = options.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const log = options.log ?? defaultLogger;

  const runId = options.runId ?? `uvr_${crypto.randomUUID()}`;
  if (!RUN_ID_RE.test(runId)) {
    log({
      timestamp: nowIso,
      service: 'uvora-retention-cleanup',
      event: 'run_refused',
      runId: 'invalid',
      mode: 'dry_run',
      status: 'refused',
      errorCode: 'INVALID_RUN_ID',
    });
    return { ok: false, errorCode: 'INVALID_RUN_ID', runId, run: null };
  }

  // Hard refusal: only the exact configured value "true" permits execution.
  // Missing, empty, whitespace, numeric, or alternate values are refused fail-closed.
  if (env.DRY_RUN !== 'true' || options.mode === 'live') {
    log({
      timestamp: nowIso,
      service: 'uvora-retention-cleanup',
      event: 'run_refused',
      runId,
      mode: 'dry_run',
      status: 'refused',
      errorCode: 'LIVE_MODE_DISABLED',
    });
    return { ok: false, errorCode: 'LIVE_MODE_DISABLED', runId, run: null };
  }

  // Hard refusal: retention policy remains unapproved in this stage.
  if (options.policyApproved === true) {
    log({
      timestamp: nowIso,
      service: 'uvora-retention-cleanup',
      event: 'run_refused',
      runId,
      mode: 'dry_run',
      status: 'refused',
      errorCode: 'POLICY_NOT_APPROVED',
    });
    return { ok: false, errorCode: 'POLICY_NOT_APPROVED', runId, run: null };
  }

  if (!env.UVORA_DB) {
    log({
      timestamp: nowIso,
      service: 'uvora-retention-cleanup',
      event: 'run_refused',
      runId,
      mode: 'dry_run',
      status: 'refused',
      errorCode: 'STORAGE_UNAVAILABLE',
    });
    return { ok: false, errorCode: 'STORAGE_UNAVAILABLE', runId, run: null };
  }

  const db = env.UVORA_DB;
  const pageSize = clampInt(options.pageSize ?? env.PAGE_SIZE, DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE);
  const maxCandidates = clampInt(
    options.maxCandidates ?? env.MAX_CANDIDATES_PER_RUN,
    DEFAULT_MAX_CANDIDATES,
    1,
    MAX_CANDIDATES_LIMIT
  );
  const lockTtlMs = clampInt(
    options.lockTtlMs ?? (env.LOCK_TTL_SECONDS ? Number.parseInt(env.LOCK_TTL_SECONDS, 10) * 1000 : undefined),
    DEFAULT_LOCK_TTL_MS,
    MIN_LOCK_TTL_MS,
    MAX_LOCK_TTL_MS
  );
  const expiresIso = new Date(nowMs + lockTtlMs).toISOString();

  // Per-invocation unique lock token prevents same-runId invocations from sharing or releasing each other's lock.
  const lockToken = `${runId}:${crypto.randomUUID()}`;
  const runLockPrefix = `${runId}:`;

  // Idempotent run check before attempting lock acquisition.
  const existingRun = await fetchRunById(db, runId);
  if (existingRun && (existingRun.status === 'completed' || existingRun.status === 'skipped_locked')) {
    log({
      timestamp: nowIso,
      service: 'uvora-retention-cleanup',
      event: 'run_idempotent_replay',
      runId,
      mode: 'dry_run',
      status: existingRun.status,
      examinedCount: existingRun.examinedCount,
      eligibleCount: existingRun.eligibleCount,
      deletedSubmissionsCount: 0,
      deletedNotesCount: 0,
      deletedSessionsCount: 0,
      deletedLoginAttemptsCount: 0,
      skippedProtectedCount: existingRun.skippedProtectedCount,
      skippedHeldCount: existingRun.skippedHeldCount,
      skippedUnanchoredCount: existingRun.skippedUnanchoredCount,
    });
    return {
      ok: true,
      idempotentReplay: true,
      run: existingRun,
      exclusionCounts: null,
      wouldCleanupSessionsCount: null,
      wouldCleanupLoginAttemptsCount: null,
      pagesScanned: 0,
      truncated: false,
    };
  }
  if (existingRun && existingRun.status === 'running') {
    log({
      timestamp: nowIso,
      service: 'uvora-retention-cleanup',
      event: 'run_already_running',
      runId,
      mode: 'dry_run',
      status: 'running',
      errorCode: 'RUN_ALREADY_RUNNING',
    });
    return {
      ok: false,
      errorCode: 'RUN_ALREADY_RUNNING',
      runId,
      run: existingRun,
    };
  }

  let lockAcquired = false;
  let runRowInserted = false;

  try {
    const lockResult = await acquireLock(db, lockToken, nowIso, expiresIso);
    lockAcquired = lockResult.acquired;
    if (!lockAcquired) {
      // Another invocation with the exact same runId holds the lock right now:
      // never overwrite cleanup_runs with skipped_locked and never enter the scan loop.
      if (lockResult.ownerToken?.startsWith(runLockPrefix)) {
        const activeRun = await fetchRunById(db, runId).catch(() => null);
        log({
          timestamp: nowIso,
          service: 'uvora-retention-cleanup',
          event: 'run_already_running',
          runId,
          mode: 'dry_run',
          status: 'running',
          errorCode: 'RUN_ALREADY_RUNNING',
        });
        return {
          ok: false,
          errorCode: 'RUN_ALREADY_RUNNING',
          runId,
          run: activeRun,
        };
      }

      // Record skipped_locked for a distinct runId without touching the active owner's lock.
      await db
        .prepare(
          `INSERT OR IGNORE INTO cleanup_runs (
             id, mode, status, started_at, completed_at,
             examined_count, eligible_count, deleted_submissions_count, deleted_notes_count,
             deleted_sessions_count, deleted_login_attempts_count,
             skipped_protected_count, skipped_held_count, skipped_unanchored_count, error_code
           ) VALUES (?, 'dry_run', 'skipped_locked', ?, ?, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL)`
        )
        .bind(runId, nowIso, nowIso)
        .run();
      const skippedRun = (await fetchRunById(db, runId)) ?? {
        id: runId,
        mode: 'dry_run',
        status: 'skipped_locked',
        startedAt: nowIso,
        completedAt: nowIso,
        examinedCount: 0,
        eligibleCount: 0,
        deletedSubmissionsCount: 0,
        deletedNotesCount: 0,
        deletedSessionsCount: 0,
        deletedLoginAttemptsCount: 0,
        skippedProtectedCount: 0,
        skippedHeldCount: 0,
        skippedUnanchoredCount: 0,
        errorCode: null,
      };
      log({
        timestamp: nowIso,
        service: 'uvora-retention-cleanup',
        event: 'run_skipped_locked',
        runId,
        mode: 'dry_run',
        status: 'skipped_locked',
        deletedSubmissionsCount: 0,
        deletedNotesCount: 0,
        deletedSessionsCount: 0,
        deletedLoginAttemptsCount: 0,
      });
      return {
        ok: true,
        idempotentReplay: false,
        run: skippedRun,
        exclusionCounts: null,
        wouldCleanupSessionsCount: null,
        wouldCleanupLoginAttemptsCount: null,
        pagesScanned: 0,
        truncated: false,
      };
    }

    // Re-check run state after acquiring the lock to close pre-lock TOCTOU races.
    const lockedExisting = await fetchRunById(db, runId);
    if (
      lockedExisting &&
      (lockedExisting.status === 'completed' || lockedExisting.status === 'skipped_locked')
    ) {
      log({
        timestamp: nowIso,
        service: 'uvora-retention-cleanup',
        event: 'run_idempotent_replay',
        runId,
        mode: 'dry_run',
        status: lockedExisting.status,
        examinedCount: lockedExisting.examinedCount,
        eligibleCount: lockedExisting.eligibleCount,
        deletedSubmissionsCount: 0,
        deletedNotesCount: 0,
        deletedSessionsCount: 0,
        deletedLoginAttemptsCount: 0,
        skippedProtectedCount: lockedExisting.skippedProtectedCount,
        skippedHeldCount: lockedExisting.skippedHeldCount,
        skippedUnanchoredCount: lockedExisting.skippedUnanchoredCount,
      });
      return {
        ok: true,
        idempotentReplay: true,
        run: lockedExisting,
        exclusionCounts: null,
        wouldCleanupSessionsCount: null,
        wouldCleanupLoginAttemptsCount: null,
        pagesScanned: 0,
        truncated: false,
      };
    }
    if (lockedExisting && lockedExisting.status === 'running') {
      log({
        timestamp: nowIso,
        service: 'uvora-retention-cleanup',
        event: 'run_already_running',
        runId,
        mode: 'dry_run',
        status: 'running',
        errorCode: 'RUN_ALREADY_RUNNING',
      });
      return {
        ok: false,
        errorCode: 'RUN_ALREADY_RUNNING',
        runId,
        run: lockedExisting,
      };
    }

    // Create/mark run row as running (dry_run only). Only a new or previously failed run may proceed.
    if (!lockedExisting) {
      await db
        .prepare(
          `INSERT INTO cleanup_runs (
             id, mode, status, started_at, completed_at,
             examined_count, eligible_count, deleted_submissions_count, deleted_notes_count,
             deleted_sessions_count, deleted_login_attempts_count,
             skipped_protected_count, skipped_held_count, skipped_unanchored_count, error_code
           ) VALUES (?, 'dry_run', 'running', ?, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, NULL)`
        )
        .bind(runId, nowIso)
        .run();
    } else {
      const resetRes = await db
        .prepare(
          `UPDATE cleanup_runs
           SET status = 'running', started_at = ?, completed_at = NULL, error_code = NULL
           WHERE id = ? AND mode = 'dry_run' AND status = 'failed'`
        )
        .bind(nowIso, runId)
        .run();
      if ((resetRes.meta?.changes ?? 0) !== 1) {
        const latestRun = await fetchRunById(db, runId).catch(() => null);
        log({
          timestamp: nowIso,
          service: 'uvora-retention-cleanup',
          event: 'run_already_running',
          runId,
          mode: 'dry_run',
          status: 'running',
          errorCode: 'RUN_ALREADY_RUNNING',
        });
        return {
          ok: false,
          errorCode: 'RUN_ALREADY_RUNNING',
          runId,
          run: latestRun,
        };
      }
    }
    runRowInserted = true;

    log({
      timestamp: nowIso,
      service: 'uvora-retention-cleanup',
      event: 'run_started',
      runId,
      mode: 'dry_run',
      status: 'running',
    });

    const exclusionCounts = emptyExclusionCounts();
    let examinedCount = 0;
    let eligibleCount = 0;
    let skippedProtectedCount = 0;
    let skippedHeldCount = 0;
    let skippedUnanchoredCount = 0;
    let pagesScanned = 0;
    let truncated = false;
    let lastCreatedAt: string | null = null;
    let lastId: string | null = null;

    while (examinedCount < maxCandidates) {
      const remaining = maxCandidates - examinedCount;
      const fetchLimit = Math.min(pageSize, remaining) + 1;

      // Intentionally selects ONLY minimal non-PII lifecycle columns (never updated_at, email, message, etc.).
      const stmt: D1PreparedStatement =
        lastCreatedAt && lastId
          ? db
              .prepare(
                `SELECT id, type, category, status, created_at,
                        resolved_at, archived_at, reopened_at, retention_anchor_at, legal_hold
                 FROM submissions
                 WHERE created_at > ? OR (created_at = ? AND id > ?)
                 ORDER BY created_at ASC, id ASC
                 LIMIT ?`
              )
              .bind(lastCreatedAt, lastCreatedAt, lastId, fetchLimit)
          : db
              .prepare(
                `SELECT id, type, category, status, created_at,
                        resolved_at, archived_at, reopened_at, retention_anchor_at, legal_hold
                 FROM submissions
                 ORDER BY created_at ASC, id ASC
                 LIMIT ?`
              )
              .bind(fetchLimit);

      const pageRes: D1Result<CandidateScanRow> = await stmt.all<CandidateScanRow>();
      const rows: CandidateScanRow[] = pageRes.results || [];
      if (rows.length === 0) break;

      pagesScanned += 1;
      const pageCap = Math.min(pageSize, remaining);
      const hasMore: boolean = rows.length > pageCap;
      const slice: CandidateScanRow[] = hasMore ? rows.slice(0, pageCap) : rows;

      for (const row of slice) {
        examinedCount += 1;
        const legalHold = Boolean(row.legal_hold);
        const evaluation = evaluateRetentionEligibility(
          {
            type: row.type,
            category: row.category,
            status: row.status,
            resolvedAt: row.resolved_at ?? null,
            archivedAt: row.archived_at ?? null,
            reopenedAt: row.reopened_at ?? null,
            retentionAnchorAt: row.retention_anchor_at ?? null,
            legalHold,
          },
          { policyApproved: false },
          nowMs
        );

        if (isProtectedCategory(row.category)) {
          skippedProtectedCount += 1;
        } else if (legalHold) {
          skippedHeldCount += 1;
        } else if (
          evaluation.reason === 'archived_without_resolution' ||
          evaluation.reason === 'missing_retention_anchor' ||
          evaluation.reason === 'invalid_retention_anchor' ||
          evaluation.reason === 'inconsistent_lifecycle'
        ) {
          skippedUnanchoredCount += 1;
        }

        if (evaluation.eligible) {
          eligibleCount += 1;
        } else {
          const reasonKey = evaluation.reason as RetentionExclusionReason;
          exclusionCounts[reasonKey] = (exclusionCounts[reasonKey] ?? 0) + 1;
        }
      }

      const lastRow: CandidateScanRow = slice[slice.length - 1];
      lastCreatedAt = lastRow.created_at;
      lastId = lastRow.id;

      if (!hasMore) break;
      if (examinedCount >= maxCandidates) {
        truncated = true;
        break;
      }
    }

    // Read-only counts of expired/revoked sessions & stale login attempts (>24h). Zero deletions.
    const staleAttemptCutoff = new Date(nowMs - STALE_LOGIN_ATTEMPT_MS).toISOString();
    const sessionRow = await db
      .prepare(
        `SELECT COUNT(1) AS count
         FROM admin_sessions
         WHERE expires_at <= ? OR revoked_at IS NOT NULL`
      )
      .bind(nowIso)
      .first<{ count: number | null }>();
    const attemptRow = await db
      .prepare('SELECT COUNT(1) AS count FROM admin_login_attempts WHERE updated_at < ?')
      .bind(staleAttemptCutoff)
      .first<{ count: number | null }>();

    const wouldCleanupSessionsCount = Number(sessionRow?.count ?? 0);
    const wouldCleanupLoginAttemptsCount = Number(attemptRow?.count ?? 0);
    const completedAt = new Date(Math.max(nowMs, Date.now())).toISOString();

    await db
      .prepare(
        `UPDATE cleanup_runs
         SET status = 'completed',
             completed_at = ?,
             examined_count = ?,
             eligible_count = ?,
             deleted_submissions_count = 0,
             deleted_notes_count = 0,
             deleted_sessions_count = 0,
             deleted_login_attempts_count = 0,
             skipped_protected_count = ?,
             skipped_held_count = ?,
             skipped_unanchored_count = ?,
             error_code = NULL
         WHERE id = ? AND mode = 'dry_run'`
      )
      .bind(
        completedAt,
        examinedCount,
        eligibleCount,
        skippedProtectedCount,
        skippedHeldCount,
        skippedUnanchoredCount,
        runId
      )
      .run();

    const completedRun = (await fetchRunById(db, runId))!;
    log({
      timestamp: completedAt,
      service: 'uvora-retention-cleanup',
      event: 'run_completed',
      runId,
      mode: 'dry_run',
      status: 'completed',
      examinedCount,
      eligibleCount,
      deletedSubmissionsCount: 0,
      deletedNotesCount: 0,
      deletedSessionsCount: 0,
      deletedLoginAttemptsCount: 0,
      skippedProtectedCount,
      skippedHeldCount,
      skippedUnanchoredCount,
      wouldCleanupSessionsCount,
      wouldCleanupLoginAttemptsCount,
      pagesScanned,
      truncated,
    });

    return {
      ok: true,
      idempotentReplay: false,
      run: completedRun,
      exclusionCounts,
      wouldCleanupSessionsCount,
      wouldCleanupLoginAttemptsCount,
      pagesScanned,
      truncated,
    };
  } catch {
    const failedAt = new Date(Math.max(nowMs, Date.now())).toISOString();
    if (runRowInserted) {
      await db
        .prepare(
          `UPDATE cleanup_runs
           SET status = 'failed',
               completed_at = ?,
               deleted_submissions_count = 0,
               deleted_notes_count = 0,
               deleted_sessions_count = 0,
               deleted_login_attempts_count = 0,
               error_code = 'SCAN_ERROR'
           WHERE id = ? AND mode = 'dry_run'`
        )
        .bind(failedAt, runId)
        .run()
        .catch(() => undefined);
    }
    log({
      timestamp: failedAt,
      service: 'uvora-retention-cleanup',
      event: 'run_failed',
      runId,
      mode: 'dry_run',
      status: 'failed',
      deletedSubmissionsCount: 0,
      deletedNotesCount: 0,
      deletedSessionsCount: 0,
      deletedLoginAttemptsCount: 0,
      errorCode: 'SCAN_ERROR',
    });
    const failedRun = await fetchRunById(db, runId).catch(() => null);
    return { ok: false, errorCode: 'CLEANUP_FAILED', runId, run: failedRun };
  } finally {
    if (lockAcquired) {
      await releaseLock(db, lockToken).catch(() => undefined);
    }
  }
}
