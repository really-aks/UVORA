/**
 * Types for the isolated UVORA dry-run retention cleanup Worker.
 * Reuses shared D1 and submission types without introducing external dependencies.
 */

import type { CleanupRunSummary, D1Database } from '../../../functions/lib/adminTypes';
import type { RetentionExclusionReason } from '../../../functions/lib/retentionPolicy';

export type { CleanupRunSummary, D1Database };

export interface CleanupWorkerEnv {
  /** Must be bound ONLY to an isolated local/test database during this stage. */
  UVORA_DB?: D1Database;
  /** Must remain "true". Any other value is refused unconditionally in code. */
  DRY_RUN?: string;
  /** Optional environment label (e.g., "local-test"). */
  UVORA_ENV?: string;
  /** Optional bounded integer string (1..1000, default 200). */
  MAX_CANDIDATES_PER_RUN?: string;
  /** Optional bounded integer string (1..100, default 25). */
  PAGE_SIZE?: string;
  /** Optional lock lease duration in seconds (30..1800, default 300). */
  LOCK_TTL_SECONDS?: string;
}

export interface StructuredCleanupLog {
  timestamp: string;
  service: 'uvora-retention-cleanup';
  event:
    | 'run_started'
    | 'run_completed'
    | 'run_skipped_locked'
    | 'run_idempotent_replay'
    | 'run_already_running'
    | 'run_failed'
    | 'run_refused';
  runId: string;
  mode: 'dry_run';
  status: 'running' | 'completed' | 'failed' | 'skipped_locked' | 'refused';
  examinedCount?: number;
  eligibleCount?: number;
  deletedSubmissionsCount?: 0;
  deletedNotesCount?: 0;
  deletedSessionsCount?: 0;
  deletedLoginAttemptsCount?: 0;
  skippedProtectedCount?: number;
  skippedHeldCount?: number;
  skippedUnanchoredCount?: number;
  wouldCleanupSessionsCount?: number;
  wouldCleanupLoginAttemptsCount?: number;
  pagesScanned?: number;
  truncated?: boolean;
  errorCode?: string | null;
}

export type ExclusionCounts = Record<RetentionExclusionReason, number>;

export interface DryRunCleanupOptions {
  /** Optional caller-supplied idempotent run ID matching /^uvr_[a-zA-Z0-9_-]{4,60}$/. */
  runId?: string;
  /** Explicitly guarded: passing 'live' is always refused with LIVE_MODE_DISABLED. */
  mode?: 'dry_run' | 'live';
  /** Explicitly guarded: passing true is always refused with POLICY_NOT_APPROVED. */
  policyApproved?: boolean;
  /** Override current clock (UTC epoch ms) for deterministic tests. */
  nowMs?: number;
  /** Override page size (clamped 1..100). */
  pageSize?: number;
  /** Override max candidates scanned (clamped 1..1000). */
  maxCandidates?: number;
  /** Override lock lease TTL in ms (clamped 30s..30m). */
  lockTtlMs?: number;
  /** Optional injectable structured non-PII logger. */
  log?: (entry: StructuredCleanupLog) => void;
}

export type DryRunCleanupResult =
  | {
      ok: true;
      idempotentReplay: boolean;
      run: CleanupRunSummary;
      exclusionCounts: ExclusionCounts | null;
      wouldCleanupSessionsCount: number | null;
      wouldCleanupLoginAttemptsCount: number | null;
      pagesScanned: number;
      truncated: boolean;
    }
  | {
      ok: false;
      errorCode:
        | 'STORAGE_UNAVAILABLE'
        | 'LIVE_MODE_DISABLED'
        | 'POLICY_NOT_APPROVED'
        | 'INVALID_RUN_ID'
        | 'RUN_ALREADY_RUNNING'
        | 'CLEANUP_FAILED';
      runId: string;
      run: CleanupRunSummary | null;
    };
