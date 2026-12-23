-- UVORA Admin V1 — Stage 4.1B Additive Retention & Secure Deletion Schema
-- Safe additive migration to apply AFTER migrations/0001_admin_v1.sql.
-- Does NOT drop, truncate, overwrite, or delete any existing submission, note,
-- session, or login-attempt records. Does NOT enable automatic deletion or Cron.
--
-- IMPORTANT:
-- - Legacy archived rows with NULL resolved_at are intentionally left with
--   archived_at = NULL and retention_anchor_at = NULL so missing timestamps are
--   never fabricated.
-- - Protected categories ('privacy_request', 'copyright_content') are placed on
--   explicit legal hold during backfill and remain protected in application and
--   SQL guards even if legal_hold is ever cleared.

ALTER TABLE submissions ADD COLUMN archived_at TEXT;
ALTER TABLE submissions ADD COLUMN reopened_at TEXT;
ALTER TABLE submissions ADD COLUMN retention_anchor_at TEXT;
ALTER TABLE submissions ADD COLUMN legal_hold INTEGER NOT NULL DEFAULT 0 CHECK (legal_hold IN (0, 1));
ALTER TABLE submissions ADD COLUMN hold_reason TEXT;
ALTER TABLE submissions ADD COLUMN hold_set_at TEXT;

-- Backfill retention_anchor_at ONLY for currently resolved rows with a reliable UTC ISO timestamp.
UPDATE submissions
SET retention_anchor_at = resolved_at
WHERE status = 'resolved'
  AND resolved_at IS NOT NULL
  AND retention_anchor_at IS NULL
  AND resolved_at GLOB '????-??-??T??:??:??.???Z';

-- Place existing privacy and copyright submissions under explicit legal hold.
UPDATE submissions
SET legal_hold = 1,
    hold_reason = 'Protected category (privacy or copyright submission)',
    hold_set_at = created_at
WHERE category IN ('privacy_request', 'copyright_content')
  AND legal_hold = 0;

CREATE INDEX IF NOT EXISTS idx_submissions_retention_eligible
  ON submissions (status, legal_hold, retention_anchor_at, id);

CREATE INDEX IF NOT EXISTS idx_submissions_category_hold
  ON submissions (category, legal_hold);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_revoked_at
  ON admin_sessions (revoked_at);

CREATE TABLE IF NOT EXISTS retention_locks (
  lock_name TEXT PRIMARY KEY NOT NULL,
  owner_run_id TEXT NOT NULL,
  acquired_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cleanup_runs (
  id TEXT PRIMARY KEY NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('dry_run', 'live')),
  status TEXT NOT NULL CHECK (status IN ('running', 'completed', 'failed', 'skipped_locked')),
  started_at TEXT NOT NULL,
  completed_at TEXT,
  examined_count INTEGER NOT NULL DEFAULT 0,
  eligible_count INTEGER NOT NULL DEFAULT 0,
  deleted_submissions_count INTEGER NOT NULL DEFAULT 0,
  deleted_notes_count INTEGER NOT NULL DEFAULT 0,
  deleted_sessions_count INTEGER NOT NULL DEFAULT 0,
  deleted_login_attempts_count INTEGER NOT NULL DEFAULT 0,
  skipped_protected_count INTEGER NOT NULL DEFAULT 0,
  skipped_held_count INTEGER NOT NULL DEFAULT 0,
  skipped_unanchored_count INTEGER NOT NULL DEFAULT 0,
  error_code TEXT
);

CREATE INDEX IF NOT EXISTS idx_cleanup_runs_started_at
  ON cleanup_runs (started_at DESC, id DESC);

-- Non-PII audit log of permanent submission deletions.
-- Stores only SHA-256(submission_id), type, category, note count, source, reason, and timestamp.
-- Never stores message content, emails, names, subjects, notes, raw IDs, or IP addresses.
CREATE TABLE IF NOT EXISTS deletion_events (
  id TEXT PRIMARY KEY NOT NULL,
  submission_id_hash TEXT NOT NULL,
  submission_type TEXT NOT NULL CHECK (submission_type IN ('contact', 'feedback')),
  submission_category TEXT NOT NULL,
  deleted_note_count INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL CHECK (source IN ('admin_manual', 'retention_cleanup')),
  reason TEXT NOT NULL,
  cleanup_run_id TEXT,
  deleted_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_deletion_events_deleted_at
  ON deletion_events (deleted_at DESC, id DESC);

-- Non-PII audit log of legal hold and release transitions.
-- Hold reasons must never include visitor personal data or message excerpts.
CREATE TABLE IF NOT EXISTS governance_events (
  id TEXT PRIMARY KEY NOT NULL,
  submission_id_hash TEXT NOT NULL,
  submission_type TEXT NOT NULL CHECK (submission_type IN ('contact', 'feedback')),
  submission_category TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('hold_set', 'hold_released')),
  reason TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('admin_manual', 'system_auto')),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_governance_events_created_at
  ON governance_events (created_at DESC, id DESC);
