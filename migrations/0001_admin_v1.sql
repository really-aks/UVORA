-- UVORA Admin V1 — Cloudflare D1 Initial Schema
-- Safe to apply once to a dedicated D1 database bound as UVORA_DB.
-- Stores only validated Contact/Feedback submissions, private admin notes,
-- hashed admin session tokens, and HMAC-hashed login throttle records.
-- Never stores raw IP addresses, passwords, password hashes, raw session tokens,
-- uploaded files, or document contents.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('contact', 'feedback')),
  category TEXT NOT NULL,
  name TEXT,
  email TEXT,
  subject TEXT,
  message TEXT NOT NULL,
  steps TEXT,
  source_path TEXT NOT NULL DEFAULT '/',
  browser_context_json TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewing', 'resolved', 'archived')),
  notification_status TEXT NOT NULL DEFAULT 'not_configured'
    CHECK (notification_status IN ('not_configured', 'accepted', 'failed')),
  notification_provider TEXT CHECK (notification_provider IS NULL OR notification_provider IN ('resend', 'brevo')),
  idempotency_key_hash TEXT UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  resolved_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_submissions_created_id
  ON submissions (created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_submissions_status_created_id
  ON submissions (status, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_submissions_type_created_id
  ON submissions (type, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_submissions_type_status_created_id
  ON submissions (type, status, created_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS submission_notes (
  id TEXT PRIMARY KEY NOT NULL,
  submission_id TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (submission_id) REFERENCES submissions (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_submission_notes_submission_created
  ON submission_notes (submission_id, created_at ASC);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id TEXT PRIMARY KEY NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  last_seen_at TEXT,
  revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at
  ON admin_sessions (expires_at);

CREATE TABLE IF NOT EXISTS admin_login_attempts (
  key_hash TEXT PRIMARY KEY NOT NULL,
  window_started_at TEXT NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_admin_login_attempts_updated_at
  ON admin_login_attempts (updated_at);
