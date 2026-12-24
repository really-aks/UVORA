/**
 * Parameterised D1 repository helpers for UVORA submissions and private admin notes.
 * Pure Web Standards (no Node-only modules, zero external dependencies).
 *
 * Guarantees:
 * - Every query uses bound SQL parameters (never concatenates user input).
 * - LIKE searches escape %, _, and \.
 * - Idempotency keys are stored only as SHA-256 hashes (never raw keys).
 * - Raw IP addresses, secrets, cookies, and session tokens are never stored.
 */

import type {
  CleanupRunSummary,
  D1Database,
  DeletionEventRecord,
  GovernanceEventRecord,
  NotificationProvider,
  NotificationStatus,
  RetentionCandidate,
  RetentionSummary,
  SubmissionCounts,
  SubmissionDetail,
  SubmissionListItem,
  SubmissionNote,
  SubmissionStatus,
  SubmissionType,
} from './adminTypes';
import { escapeSqlLikePattern, sha256Hex } from './adminSecurity';
import {
  type DeletionReason,
  type ManualDeletionBlockReason,
  MIN_POST_RESOLUTION_RETENTION_DAYS,
  MS_PER_DAY,
  evaluateManualDeletionEligibility,
  evaluateRetentionEligibility,
  isProtectedCategory,
} from './retentionPolicy';
import type { ValidatedContactPayload, ValidatedFeedbackPayload } from './submission';

export const DEFAULT_PAGE_LIMIT = 25;
export const MAX_PAGE_LIMIT = 50;
export const MAX_NOTE_LENGTH = 4000;
const PREVIEW_MAX_LENGTH = 160;
const PROTECTED_CATEGORY_HOLD_REASON = 'Protected category (privacy or copyright submission)';

interface SubmissionRow {
  id: string;
  type: SubmissionType;
  category: string;
  name: string | null;
  email: string | null;
  subject: string | null;
  message: string;
  steps: string | null;
  source_path: string;
  browser_context_json: string | null;
  status: SubmissionStatus;
  notification_status: NotificationStatus;
  notification_provider: NotificationProvider | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  archived_at: string | null;
  reopened_at: string | null;
  retention_anchor_at: string | null;
  legal_hold: number;
  hold_reason: string | null;
  hold_set_at: string | null;
  note_count?: number;
}

interface NoteRow {
  id: string;
  submission_id: string;
  note: string;
  created_at: string;
}

function buildPreview(message: string): string {
  const collapsed = message.replace(/\s+/g, ' ').trim();
  if (collapsed.length <= PREVIEW_MAX_LENGTH) return collapsed;
  return `${collapsed.slice(0, PREVIEW_MAX_LENGTH - 1).trimEnd()}…`;
}

function encodeCursor(createdAt: string, id: string): string {
  return btoa(JSON.stringify({ c: createdAt, i: id }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function decodeCursor(raw: string | null): { createdAt: string; id: string } | null {
  if (!raw || raw.length > 200 || !/^[A-Za-z0-9_-]+$/.test(raw)) return null;
  try {
    const padded = raw + '='.repeat((4 - (raw.length % 4)) % 4);
    const json = atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
    const parsed = JSON.parse(json) as { c?: unknown; i?: unknown };
    if (typeof parsed.c !== 'string' || typeof parsed.i !== 'string') return null;
    if (!/^\d{4}-\d{2}-\d{2}T/.test(parsed.c)) return null;
    if (!/^uv[cf]_[a-f0-9-]{8,36}$/i.test(parsed.i)) return null;
    return { createdAt: parsed.c, id: parsed.i };
  } catch {
    return null;
  }
}

export async function hashIdempotencyKey(type: SubmissionType, key: string): Promise<string | null> {
  const cleaned = key.trim();
  if (!cleaned) return null;
  return sha256Hex(`${type}:${cleaned}`);
}

export async function findSubmissionByIdempotencyHash(
  db: D1Database,
  keyHash: string
): Promise<{ id: string; notificationStatus: NotificationStatus } | null> {
  const row = await db
    .prepare('SELECT id, notification_status FROM submissions WHERE idempotency_key_hash = ?')
    .bind(keyHash)
    .first<{ id: string; notification_status: NotificationStatus }>();
  if (!row) return null;
  return { id: row.id, notificationStatus: row.notification_status };
}

export interface PersistSubmissionResult {
  id: string;
  duplicate: boolean;
  notificationStatus: NotificationStatus;
}

export async function persistContactSubmission(
  db: D1Database,
  data: ValidatedContactPayload,
  nowIso = new Date().toISOString()
): Promise<PersistSubmissionResult> {
  const idempotencyHash = await hashIdempotencyKey('contact', data.idempotencyKey);
  if (idempotencyHash) {
    const existing = await findSubmissionByIdempotencyHash(db, idempotencyHash);
    if (existing) {
      return { id: existing.id, duplicate: true, notificationStatus: existing.notificationStatus };
    }
  }

  const id = `uvc_${crypto.randomUUID()}`;
  const autoHold = isProtectedCategory(data.category);
  try {
    await db
      .prepare(
        `INSERT INTO submissions (
          id, type, category, name, email, subject, message, steps,
          source_path, browser_context_json, status, notification_status,
          notification_provider, idempotency_key_hash, created_at, updated_at,
          resolved_at, archived_at, reopened_at, retention_anchor_at,
          legal_hold, hold_reason, hold_set_at
        ) VALUES (?, 'contact', ?, ?, ?, ?, ?, NULL, ?, NULL, 'new', 'not_configured', NULL, ?, ?, ?, NULL, NULL, NULL, NULL, ?, ?, ?)`
      )
      .bind(
        id,
        data.category,
        data.name || null,
        data.email,
        data.subject || null,
        data.message,
        data.routePath || '/',
        idempotencyHash,
        nowIso,
        nowIso,
        autoHold ? 1 : 0,
        autoHold ? PROTECTED_CATEGORY_HOLD_REASON : null,
        autoHold ? nowIso : null
      )
      .run();
    return { id, duplicate: false, notificationStatus: 'not_configured' };
  } catch (err) {
    // Handle concurrent retry race on UNIQUE(idempotency_key_hash).
    if (idempotencyHash && /UNIQUE/i.test(String(err))) {
      const existing = await findSubmissionByIdempotencyHash(db, idempotencyHash);
      if (existing) {
        return { id: existing.id, duplicate: true, notificationStatus: existing.notificationStatus };
      }
    }
    throw err;
  }
}

export async function persistFeedbackSubmission(
  db: D1Database,
  data: ValidatedFeedbackPayload,
  nowIso = new Date().toISOString()
): Promise<PersistSubmissionResult> {
  const idempotencyHash = await hashIdempotencyKey('feedback', data.idempotencyKey);
  if (idempotencyHash) {
    const existing = await findSubmissionByIdempotencyHash(db, idempotencyHash);
    if (existing) {
      return { id: existing.id, duplicate: true, notificationStatus: existing.notificationStatus };
    }
  }

  const id = `uvf_${crypto.randomUUID()}`;
  const autoHold = isProtectedCategory(data.category);
  // Preserve explicit opt-out: store browser context ONLY when visitor kept it non-empty.
  const browserContextJson = data.browserContext
    ? JSON.stringify({ summary: data.browserContext })
    : null;

  try {
    await db
      .prepare(
        `INSERT INTO submissions (
          id, type, category, name, email, subject, message, steps,
          source_path, browser_context_json, status, notification_status,
          notification_provider, idempotency_key_hash, created_at, updated_at,
          resolved_at, archived_at, reopened_at, retention_anchor_at,
          legal_hold, hold_reason, hold_set_at
        ) VALUES (?, 'feedback', ?, NULL, ?, ?, ?, ?, ?, ?, 'new', 'not_configured', NULL, ?, ?, ?, NULL, NULL, NULL, NULL, ?, ?, ?)`
      )
      .bind(
        id,
        data.category,
        data.replyEmail || null,
        data.summary,
        data.message,
        data.steps || null,
        data.routePath || '/',
        browserContextJson,
        idempotencyHash,
        nowIso,
        nowIso,
        autoHold ? 1 : 0,
        autoHold ? PROTECTED_CATEGORY_HOLD_REASON : null,
        autoHold ? nowIso : null
      )
      .run();
    return { id, duplicate: false, notificationStatus: 'not_configured' };
  } catch (err) {
    if (idempotencyHash && /UNIQUE/i.test(String(err))) {
      const existing = await findSubmissionByIdempotencyHash(db, idempotencyHash);
      if (existing) {
        return { id: existing.id, duplicate: true, notificationStatus: existing.notificationStatus };
      }
    }
    throw err;
  }
}

export async function updateSubmissionNotificationStatus(
  db: D1Database,
  id: string,
  status: NotificationStatus,
  provider: NotificationProvider | null
): Promise<void> {
  await db
    .prepare(
      `UPDATE submissions
       SET notification_status = ?, notification_provider = ?
       WHERE id = ?`
    )
    .bind(status, provider, id)
    .run();
}

export interface ListSubmissionsParams {
  type: 'all' | SubmissionType;
  status: 'all' | 'active' | SubmissionStatus;
  notificationStatus?: 'all' | NotificationStatus;
  query: string;
  cursor: string | null;
  limit: number;
}

export interface ListSubmissionsResult {
  items: SubmissionListItem[];
  nextCursor: string | null;
  counts: SubmissionCounts;
}

export async function listSubmissions(
  db: D1Database,
  params: ListSubmissionsParams
): Promise<ListSubmissionsResult> {
  const safeLimit = Math.min(Math.max(1, params.limit || DEFAULT_PAGE_LIMIT), MAX_PAGE_LIMIT);
  const where: string[] = [];
  const binds: unknown[] = [];

  if (params.type !== 'all') {
    where.push('s.type = ?');
    binds.push(params.type);
  }

  if (params.status === 'active') {
    where.push("s.status != 'archived'");
  } else if (params.status !== 'all') {
    where.push('s.status = ?');
    binds.push(params.status);
  }

  if (params.notificationStatus && params.notificationStatus !== 'all') {
    where.push('s.notification_status = ?');
    binds.push(params.notificationStatus);
  }

  if (params.query) {
    const escaped = `%${escapeSqlLikePattern(params.query)}%`;
    where.push(
      `(COALESCE(s.name, '') LIKE ? ESCAPE '\\'
        OR COALESCE(s.email, '') LIKE ? ESCAPE '\\'
        OR COALESCE(s.subject, '') LIKE ? ESCAPE '\\'
        OR s.message LIKE ? ESCAPE '\\'
        OR s.category LIKE ? ESCAPE '\\'
        OR s.id LIKE ? ESCAPE '\\')`
    );
    binds.push(escaped, escaped, escaped, escaped, escaped, escaped);
  }

  const decodedCursor = decodeCursor(params.cursor);
  if (decodedCursor) {
    where.push('(s.created_at < ? OR (s.created_at = ? AND s.id < ?))');
    binds.push(decodedCursor.createdAt, decodedCursor.createdAt, decodedCursor.id);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const querySql = `
    SELECT
      s.id, s.type, s.category, s.name, s.email, s.subject, s.message,
      s.steps, s.source_path, s.browser_context_json, s.status,
      s.notification_status, s.notification_provider,
      s.created_at, s.updated_at, s.resolved_at,
      s.archived_at, s.reopened_at, s.retention_anchor_at,
      s.legal_hold, s.hold_reason, s.hold_set_at,
      (SELECT COUNT(1) FROM submission_notes n WHERE n.submission_id = s.id) AS note_count
    FROM submissions s
    ${whereSql}
    ORDER BY s.created_at DESC, s.id DESC
    LIMIT ?
  `;

  const result = await db
    .prepare(querySql)
    .bind(...binds, safeLimit + 1)
    .all<SubmissionRow>();

  const rows = result.results || [];
  const hasMore = rows.length > safeLimit;
  const pageRows = hasMore ? rows.slice(0, safeLimit) : rows;
  const lastRow = pageRows[pageRows.length - 1];

  const items: SubmissionListItem[] = pageRows.map((row) => ({
    id: row.id,
    type: row.type,
    category: row.category,
    name: row.name,
    email: row.email,
    subject: row.subject,
    preview: buildPreview(row.message),
    sourcePath: row.source_path,
    status: row.status,
    notificationStatus: row.notification_status,
    notificationProvider: row.notification_provider,
    noteCount: Number(row.note_count ?? 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    resolvedAt: row.resolved_at,
    archivedAt: row.archived_at ?? null,
    reopenedAt: row.reopened_at ?? null,
    retentionAnchorAt: row.retention_anchor_at ?? null,
    legalHold: Boolean(row.legal_hold),
    holdReason: row.hold_reason ?? null,
    holdSetAt: row.hold_set_at ?? null,
    protectedByCategory: isProtectedCategory(row.category),
  }));

  const countRow = await db
    .prepare(
      `SELECT
        SUM(CASE WHEN status != 'archived' THEN 1 ELSE 0 END) AS inbox,
        SUM(CASE WHEN type = 'contact' AND status != 'archived' THEN 1 ELSE 0 END) AS contact,
        SUM(CASE WHEN type = 'feedback' AND status != 'archived' THEN 1 ELSE 0 END) AS feedback,
        SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END) AS archived,
        SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS new_count,
        SUM(CASE WHEN notification_status = 'failed' THEN 1 ELSE 0 END) AS failed_notifications
       FROM submissions`
    )
    .first<{
      inbox: number | null;
      contact: number | null;
      feedback: number | null;
      archived: number | null;
      new_count: number | null;
      failed_notifications: number | null;
    }>();

  return {
    items,
    nextCursor: hasMore && lastRow ? encodeCursor(lastRow.created_at, lastRow.id) : null,
    counts: {
      inbox: Number(countRow?.inbox ?? 0),
      contact: Number(countRow?.contact ?? 0),
      feedback: Number(countRow?.feedback ?? 0),
      archived: Number(countRow?.archived ?? 0),
      newCount: Number(countRow?.new_count ?? 0),
      failedNotifications: Number(countRow?.failed_notifications ?? 0),
    },
  };
}

function parseBrowserContextSummary(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { summary?: unknown };
    return typeof parsed.summary === 'string' && parsed.summary.trim() ? parsed.summary : null;
  } catch {
    return null;
  }
}

export async function getSubmissionById(
  db: D1Database,
  id: string
): Promise<SubmissionDetail | null> {
  const row = await db
    .prepare(
      `SELECT
        id, type, category, name, email, subject, message, steps,
        source_path, browser_context_json, status, notification_status,
        notification_provider, created_at, updated_at, resolved_at,
        archived_at, reopened_at, retention_anchor_at,
        legal_hold, hold_reason, hold_set_at
       FROM submissions
       WHERE id = ?`
    )
    .bind(id)
    .first<SubmissionRow>();

  if (!row) return null;

  const notesResult = await db
    .prepare(
      `SELECT id, submission_id, note, created_at
       FROM submission_notes
       WHERE submission_id = ?
       ORDER BY created_at ASC, id ASC`
    )
    .bind(id)
    .all<NoteRow>();

  const notes: SubmissionNote[] = (notesResult.results || []).map((n) => ({
    id: n.id,
    submissionId: n.submission_id,
    note: n.note,
    createdAt: n.created_at,
  }));

  return {
    id: row.id,
    type: row.type,
    category: row.category,
    name: row.name,
    email: row.email,
    subject: row.subject,
    message: row.message,
    steps: row.steps,
    sourcePath: row.source_path,
    browserContext: parseBrowserContextSummary(row.browser_context_json),
    status: row.status,
    notificationStatus: row.notification_status,
    notificationProvider: row.notification_provider,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    resolvedAt: row.resolved_at,
    archivedAt: row.archived_at ?? null,
    reopenedAt: row.reopened_at ?? null,
    retentionAnchorAt: row.retention_anchor_at ?? null,
    legalHold: Boolean(row.legal_hold),
    holdReason: row.hold_reason ?? null,
    holdSetAt: row.hold_set_at ?? null,
    protectedByCategory: isProtectedCategory(row.category),
    notes,
  };
}

export interface StatusTransitionResult {
  updatedAt: string;
  resolvedAt: string | null;
  archivedAt: string | null;
  reopenedAt: string | null;
  retentionAnchorAt: string | null;
}

/**
 * Atomically transitions submission status while maintaining exact lifecycle timestamps.
 * SQL CASE expressions evaluate against the prior row state before assignment inside the
 * same UPDATE statement, and the SELECT in db.batch() returns the exact persisted state.
 */
export async function updateSubmissionStatus(
  db: D1Database,
  id: string,
  status: SubmissionStatus,
  nowIso = new Date().toISOString()
): Promise<StatusTransitionResult | null> {
  const results = await db.batch([
    db
      .prepare(
        `UPDATE submissions
         SET
           resolved_at = CASE
             WHEN ? = status THEN resolved_at
             WHEN ? = 'resolved' THEN ?
             WHEN ? = 'archived' AND status = 'resolved' AND resolved_at IS NOT NULL THEN resolved_at
             ELSE NULL
           END,
           archived_at = CASE
             WHEN ? = status THEN archived_at
             WHEN ? = 'archived' THEN ?
             ELSE NULL
           END,
           reopened_at = CASE
             WHEN ? = status THEN reopened_at
             WHEN ? IN ('new', 'reviewing') AND status IN ('resolved', 'archived') THEN ?
             ELSE reopened_at
           END,
           retention_anchor_at = CASE
             WHEN ? = status THEN retention_anchor_at
             WHEN ? = 'resolved' THEN ?
             WHEN ? = 'archived' AND status = 'resolved' AND resolved_at IS NOT NULL AND resolved_at GLOB '????-??-??T??:??:??.???Z' THEN resolved_at
             ELSE NULL
           END,
           status = ?,
           updated_at = ?
         WHERE id = ?`
      )
      .bind(
        status, status, nowIso, status,
        status, status, nowIso,
        status, status, nowIso,
        status, status, nowIso, status,
        status, nowIso, id
      ),
    db
      .prepare(
        `SELECT updated_at, resolved_at, archived_at, reopened_at, retention_anchor_at
         FROM submissions
         WHERE id = ?`
      )
      .bind(id),
  ]);

  const row = (results[1]?.results?.[0] ?? null) as {
    updated_at: string;
    resolved_at: string | null;
    archived_at: string | null;
    reopened_at: string | null;
    retention_anchor_at: string | null;
  } | null;

  if (!row) return null;
  return {
    updatedAt: row.updated_at,
    resolvedAt: row.resolved_at ?? null,
    archivedAt: row.archived_at ?? null,
    reopenedAt: row.reopened_at ?? null,
    retentionAnchorAt: row.retention_anchor_at ?? null,
  };
}

export interface LegalHoldUpdateResult {
  id: string;
  legalHold: boolean;
  holdReason: string | null;
  holdSetAt: string | null;
  protectedByCategory: boolean;
  updatedAt: string;
  changed: boolean;
}

/**
 * Sets or releases an explicit legal hold and atomically logs a non-PII governance_events row.
 * No-op requests (same hold state) neither update timestamps nor emit duplicate audit rows.
 * Releasing a hold never deletes the submission and never bypasses category protection.
 * Never relies on SQLite changes() for cross-statement coordination.
 */
export async function setSubmissionLegalHold(
  db: D1Database,
  id: string,
  params: { held: boolean; reason: string },
  nowIso = new Date().toISOString()
): Promise<LegalHoldUpdateResult | null> {
  const idHash = await sha256Hex(id);
  const eventId = `uvg_${crypto.randomUUID()}`;
  const action = params.held ? 'hold_set' : 'hold_released';
  const targetHoldInt = params.held ? 1 : 0;

  const results = await db.batch([
    db
      .prepare(
        `INSERT INTO governance_events (
           id, submission_id_hash, submission_type, submission_category,
           action, reason, source, created_at
         )
         SELECT ?, ?, s.type, s.category, ?, ?, 'admin_manual', ?
         FROM submissions s
         WHERE s.id = ?
           AND s.legal_hold != ?`
      )
      .bind(eventId, idHash, action, params.reason, nowIso, id, targetHoldInt),
    db
      .prepare(
        `UPDATE submissions
         SET legal_hold = ?,
             hold_reason = ?,
             hold_set_at = ?,
             updated_at = ?
         WHERE id = ?
           AND legal_hold != ?
           AND EXISTS (SELECT 1 FROM governance_events e WHERE e.id = ?)`
      )
      .bind(
        targetHoldInt,
        params.held ? params.reason : null,
        params.held ? nowIso : null,
        nowIso,
        id,
        targetHoldInt,
        eventId
      ),
    db
      .prepare(
        `SELECT id, category, legal_hold, hold_reason, hold_set_at, updated_at
         FROM submissions
         WHERE id = ?`
      )
      .bind(id),
  ]);

  const row = (results[2]?.results?.[0] ?? null) as {
    id: string;
    category: string;
    legal_hold: number;
    hold_reason: string | null;
    hold_set_at: string | null;
    updated_at: string;
  } | null;

  if (!row) return null;

  return {
    id: row.id,
    legalHold: Boolean(row.legal_hold),
    holdReason: row.hold_reason ?? null,
    holdSetAt: row.hold_set_at ?? null,
    protectedByCategory: isProtectedCategory(row.category),
    updatedAt: row.updated_at,
    changed: (results[1]?.meta?.changes ?? 0) === 1,
  };
}

export type AtomicDeleteResult =
  | { outcome: 'deleted'; id: string; deletedNotes: number }
  | { outcome: 'protected'; id: string; legalHold: boolean; protectedByCategory: boolean }
  | {
      outcome: 'retention_locked';
      id: string;
      reason: ManualDeletionBlockReason;
      eligibleAt: string | null;
    }
  | { outcome: 'not_found'; id: string };

interface DeleteGuardRow {
  id: string;
  type: SubmissionType;
  category: string;
  status: SubmissionStatus;
  resolved_at: string | null;
  archived_at: string | null;
  reopened_at: string | null;
  retention_anchor_at: string | null;
  legal_hold: number;
}

function classifyDeleteBlock(row: DeleteGuardRow, nowMs: number): AtomicDeleteResult {
  const protectedByCategory = isProtectedCategory(row.category);
  if (Boolean(row.legal_hold) || protectedByCategory) {
    return {
      outcome: 'protected',
      id: row.id,
      legalHold: Boolean(row.legal_hold),
      protectedByCategory,
    };
  }
  const check = evaluateManualDeletionEligibility(
    {
      type: row.type,
      category: row.category,
      status: row.status,
      resolvedAt: row.resolved_at ?? null,
      archivedAt: row.archived_at ?? null,
      reopenedAt: row.reopened_at ?? null,
      retentionAnchorAt: row.retention_anchor_at ?? null,
      legalHold: Boolean(row.legal_hold),
    },
    nowMs
  );
  if (
    !check.allowed &&
    check.reason !== 'protected_category' &&
    check.reason !== 'legal_hold' &&
    check.reason !== 'min_retention_met'
  ) {
    return {
      outcome: 'retention_locked',
      id: row.id,
      reason: check.reason,
      eligibleAt: check.eligibleAt,
    };
  }
  return { outcome: 'not_found', id: row.id };
}

/**
 * Atomically records a non-PII deletion_events audit row, deletes child submission_notes,
 * and deletes the parent submission inside a single D1 batch transaction.
 * Enforces legal holds, protected categories, valid resolution anchor, and the mandatory
 * 28-day minimum post-resolution retention floor atomically on every statement.
 * Applies uniformly to all deletion reasons until legal counsel confirms any exceptions.
 * Never relies on SQLite changes() or PRAGMA foreign_keys for correctness.
 * Safe against concurrent legal holds, status reopenings, and double-deletes.
 */
export async function deleteSubmissionAtomically(
  db: D1Database,
  id: string,
  reason: DeletionReason,
  nowIso = new Date().toISOString()
): Promise<AtomicDeleteResult> {
  const nowMs = Date.parse(nowIso);
  if (!Number.isFinite(nowMs)) {
    return {
      outcome: 'retention_locked',
      id,
      reason: 'invalid_retention_anchor',
      eligibleAt: null,
    };
  }

  // Pre-check catches non-calendar rollover dates (e.g. Feb 31) that SQL GLOB alone cannot reject.
  const preRow = await db
    .prepare(
      `SELECT id, type, category, status, resolved_at, archived_at, reopened_at, retention_anchor_at, legal_hold
       FROM submissions
       WHERE id = ?`
    )
    .bind(id)
    .first<DeleteGuardRow>();

  if (!preRow) {
    return { outcome: 'not_found', id };
  }

  const preCheck = evaluateManualDeletionEligibility(
    {
      type: preRow.type,
      category: preRow.category,
      status: preRow.status,
      resolvedAt: preRow.resolved_at ?? null,
      archivedAt: preRow.archived_at ?? null,
      reopenedAt: preRow.reopened_at ?? null,
      retentionAnchorAt: preRow.retention_anchor_at ?? null,
      legalHold: Boolean(preRow.legal_hold),
    },
    nowMs
  );
  if (!preCheck.allowed) {
    return classifyDeleteBlock(preRow, nowMs);
  }

  const cutoffIso = new Date(nowMs - MIN_POST_RESOLUTION_RETENTION_DAYS * MS_PER_DAY).toISOString();
  const idHash = await sha256Hex(id);
  const eventId = `uvd_${crypto.randomUUID()}`;

  const eligibilityPredicate = `
    legal_hold = 0
    AND category NOT IN ('privacy_request', 'copyright_content')
    AND (
      (status = 'resolved' AND archived_at IS NULL)
      OR (status = 'archived' AND archived_at IS NOT NULL AND archived_at GLOB '????-??-??T??:??:??.???Z')
    )
    AND resolved_at IS NOT NULL
    AND retention_anchor_at IS NOT NULL
    AND resolved_at = retention_anchor_at
    AND retention_anchor_at GLOB '????-??-??T??:??:??.???Z'
    AND retention_anchor_at <= ?`;

  const results = await db.batch([
    db
      .prepare(
        `INSERT INTO deletion_events (
           id, submission_id_hash, submission_type, submission_category,
           deleted_note_count, source, reason, cleanup_run_id, deleted_at
         )
         SELECT ?, ?, s.type, s.category,
           (SELECT COUNT(1) FROM submission_notes n WHERE n.submission_id = s.id),
           'admin_manual', ?, NULL, ?
         FROM submissions s
         WHERE s.id = ?
           AND ${eligibilityPredicate.replace(/\b(legal_hold|category|status|archived_at|resolved_at|retention_anchor_at)\b/g, 's.$1')}`
      )
      .bind(eventId, idHash, reason, nowIso, id, cutoffIso),
    db
      .prepare(
        `DELETE FROM submission_notes
         WHERE submission_id = ?
           AND EXISTS (
             SELECT 1 FROM submissions s
             WHERE s.id = ?
               AND ${eligibilityPredicate.replace(/\b(legal_hold|category|status|archived_at|resolved_at|retention_anchor_at)\b/g, 's.$1')}
           )`
      )
      .bind(id, id, cutoffIso),
    db
      .prepare(
        `DELETE FROM submissions
         WHERE id = ?
           AND ${eligibilityPredicate}
           AND EXISTS (SELECT 1 FROM deletion_events e WHERE e.id = ?)`
      )
      .bind(id, cutoffIso, eventId),
  ]);

  const deletedSubmissions = results[2]?.meta?.changes ?? 0;
  if (deletedSubmissions === 1) {
    return {
      outcome: 'deleted',
      id,
      deletedNotes: results[1]?.meta?.changes ?? 0,
    };
  }

  // Re-read to distinguish protected/held or retention-locked rows from missing/already-deleted rows.
  const existing = await db
    .prepare(
      `SELECT id, type, category, status, resolved_at, archived_at, reopened_at, retention_anchor_at, legal_hold
       FROM submissions
       WHERE id = ?`
    )
    .bind(id)
    .first<DeleteGuardRow>();

  if (existing) {
    return classifyDeleteBlock(existing, nowMs);
  }

  return { outcome: 'not_found', id };
}

export async function addSubmissionNote(
  db: D1Database,
  submissionId: string,
  noteText: string,
  nowIso = new Date().toISOString()
): Promise<SubmissionNote | null> {
  const id = `uvn_${crypto.randomUUID()}`;
  const results = await db.batch([
    db
      .prepare(
        `INSERT INTO submission_notes (id, submission_id, note, created_at)
         SELECT ?, ?, ?, ?
         WHERE EXISTS (SELECT 1 FROM submissions WHERE id = ?)`
      )
      .bind(id, submissionId, noteText, nowIso, submissionId),
    db
      .prepare('UPDATE submissions SET updated_at = ? WHERE id = ? AND EXISTS (SELECT 1 FROM submission_notes WHERE id = ?)')
      .bind(nowIso, submissionId, id),
  ]);

  if ((results[0]?.meta?.changes ?? 0) === 0) return null;

  return {
    id,
    submissionId,
    note: noteText,
    createdAt: nowIso,
  };
}

function encodeRunCursor(startedAt: string, id: string): string {
  return btoa(JSON.stringify({ s: startedAt, i: id }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function decodeRunCursor(raw: string | null): { startedAt: string; id: string } | null {
  if (!raw || raw.length > 200 || !/^[A-Za-z0-9_-]+$/.test(raw)) return null;
  try {
    const padded = raw + '='.repeat((4 - (raw.length % 4)) % 4);
    const json = atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
    const parsed = JSON.parse(json) as { s?: unknown; i?: unknown };
    if (typeof parsed.s !== 'string' || typeof parsed.i !== 'string') return null;
    if (!/^\d{4}-\d{2}-\d{2}T/.test(parsed.s)) return null;
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(parsed.i)) return null;
    return { startedAt: parsed.s, id: parsed.i };
  } catch {
    return null;
  }
}

export async function getRetentionSummary(
  db: D1Database,
  nowMs = Date.now()
): Promise<RetentionSummary> {
  const nowIso = new Date(nowMs).toISOString();
  const [subStats, auxStats, sessionStats, loginStats] = await Promise.all([
    db
      .prepare(
        `SELECT
          COUNT(1) AS total_submissions,
          SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS status_new,
          SUM(CASE WHEN status = 'reviewing' THEN 1 ELSE 0 END) AS status_reviewing,
          SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) AS status_resolved,
          SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END) AS status_archived,
          SUM(CASE WHEN type = 'contact' THEN 1 ELSE 0 END) AS type_contact,
          SUM(CASE WHEN type = 'feedback' THEN 1 ELSE 0 END) AS type_feedback,
          SUM(CASE WHEN category IN ('privacy_request', 'copyright_content') THEN 1 ELSE 0 END) AS protected_by_category,
          SUM(CASE WHEN legal_hold = 1 THEN 1 ELSE 0 END) AS legal_hold_active,
          SUM(CASE WHEN retention_anchor_at IS NOT NULL THEN 1 ELSE 0 END) AS with_retention_anchor,
          SUM(CASE WHEN status = 'archived' AND resolved_at IS NULL AND retention_anchor_at IS NULL THEN 1 ELSE 0 END) AS archived_without_resolution,
          SUM(CASE WHEN retention_anchor_at IS NULL THEN 1 ELSE 0 END) AS missing_retention_anchor,
          SUM(CASE WHEN notification_status = 'failed' THEN 1 ELSE 0 END) AS failed_notifications_count
         FROM submissions`
      )
      .first<Record<string, number | null>>(),
    db
      .prepare(
        `SELECT
          (SELECT COUNT(1) FROM submission_notes) AS total_notes,
          (SELECT COUNT(1) FROM deletion_events) AS deletion_events_count,
          (SELECT COUNT(1) FROM governance_events) AS governance_events_count,
          (SELECT COUNT(1) FROM cleanup_runs) AS cleanup_runs_count`
      )
      .first<Record<string, number | null>>(),
    db
      .prepare(
        `SELECT
          COUNT(1) AS total,
          SUM(CASE WHEN expires_at <= ? THEN 1 ELSE 0 END) AS expired,
          SUM(CASE WHEN revoked_at IS NOT NULL THEN 1 ELSE 0 END) AS revoked
         FROM admin_sessions`
      )
      .bind(nowIso)
      .first<Record<string, number | null>>(),
    db
      .prepare('SELECT COUNT(1) AS total FROM admin_login_attempts')
      .first<{ total: number | null }>(),
  ]);

  return {
    automaticDeletionEnabled: false,
    retentionPolicyApproved: false,
    generatedAt: nowIso,
    counts: {
      totalSubmissions: Number(subStats?.total_submissions ?? 0),
      byStatus: {
        new: Number(subStats?.status_new ?? 0),
        reviewing: Number(subStats?.status_reviewing ?? 0),
        resolved: Number(subStats?.status_resolved ?? 0),
        archived: Number(subStats?.status_archived ?? 0),
      },
      byType: {
        contact: Number(subStats?.type_contact ?? 0),
        feedback: Number(subStats?.type_feedback ?? 0),
      },
      protectedByCategory: Number(subStats?.protected_by_category ?? 0),
      legalHoldActive: Number(subStats?.legal_hold_active ?? 0),
      withRetentionAnchor: Number(subStats?.with_retention_anchor ?? 0),
      archivedWithoutResolution: Number(subStats?.archived_without_resolution ?? 0),
      missingRetentionAnchor: Number(subStats?.missing_retention_anchor ?? 0),
      totalNotes: Number(auxStats?.total_notes ?? 0),
      deletionEventsCount: Number(auxStats?.deletion_events_count ?? 0),
      governanceEventsCount: Number(auxStats?.governance_events_count ?? 0),
      cleanupRunsCount: Number(auxStats?.cleanup_runs_count ?? 0),
      failedNotificationsCount: Number(subStats?.failed_notifications_count ?? 0),
    },
    sessionStats: {
      total: Number(sessionStats?.total ?? 0),
      expired: Number(sessionStats?.expired ?? 0),
      revoked: Number(sessionStats?.revoked ?? 0),
    },
    loginAttemptStats: {
      total: Number(loginStats?.total ?? 0),
    },
  };
}

export async function listRetentionCandidates(
  db: D1Database,
  params: { type: 'all' | SubmissionType; limit: number; cursor: string | null },
  nowMs = Date.now()
): Promise<{ items: RetentionCandidate[]; nextCursor: string | null }> {
  const safeLimit = Math.min(Math.max(1, params.limit || DEFAULT_PAGE_LIMIT), MAX_PAGE_LIMIT);
  const where: string[] = [];
  const binds: unknown[] = [];

  if (params.type !== 'all') {
    where.push('s.type = ?');
    binds.push(params.type);
  }

  const decodedCursor = decodeCursor(params.cursor);
  if (decodedCursor) {
    where.push('(s.created_at > ? OR (s.created_at = ? AND s.id > ?))');
    binds.push(decodedCursor.createdAt, decodedCursor.createdAt, decodedCursor.id);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  // Intentionally omits name, email, subject, message, steps, browser_context_json, and note text.
  const result = await db
    .prepare(
      `SELECT
        s.id, s.type, s.category, s.status,
        s.created_at, s.resolved_at, s.archived_at, s.reopened_at,
        s.retention_anchor_at, s.legal_hold,
        (SELECT COUNT(1) FROM submission_notes n WHERE n.submission_id = s.id) AS note_count
       FROM submissions s
       ${whereSql}
       ORDER BY s.created_at ASC, s.id ASC
       LIMIT ?`
    )
    .bind(...binds, safeLimit + 1)
    .all<{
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
      note_count: number;
    }>();

  const rows = result.results || [];
  const hasMore = rows.length > safeLimit;
  const pageRows = hasMore ? rows.slice(0, safeLimit) : rows;
  const lastRow = pageRows[pageRows.length - 1];

  const items: RetentionCandidate[] = pageRows.map((row) => {
    const legalHold = Boolean(row.legal_hold);
    const resolvedAt = row.resolved_at ?? null;
    const archivedAt = row.archived_at ?? null;
    const reopenedAt = row.reopened_at ?? null;
    const retentionAnchorAt = row.retention_anchor_at ?? null;
    return {
      id: row.id,
      type: row.type,
      category: row.category,
      status: row.status,
      createdAt: row.created_at,
      resolvedAt,
      archivedAt,
      reopenedAt,
      retentionAnchorAt,
      legalHold,
      protectedByCategory: isProtectedCategory(row.category),
      noteCount: Number(row.note_count ?? 0),
      eligibility: evaluateRetentionEligibility(
        {
          type: row.type,
          category: row.category,
          status: row.status,
          resolvedAt,
          archivedAt,
          reopenedAt,
          retentionAnchorAt,
          legalHold,
        },
        { policyApproved: false },
        nowMs
      ),
    };
  });

  return {
    items,
    nextCursor: hasMore && lastRow ? encodeCursor(lastRow.created_at, lastRow.id) : null,
  };
}

export async function listCleanupRuns(
  db: D1Database,
  params: { limit: number; cursor: string | null }
): Promise<{ runs: CleanupRunSummary[]; nextCursor: string | null }> {
  const safeLimit = Math.min(Math.max(1, params.limit || DEFAULT_PAGE_LIMIT), MAX_PAGE_LIMIT);
  const where: string[] = [];
  const binds: unknown[] = [];

  const decodedCursor = decodeRunCursor(params.cursor);
  if (decodedCursor) {
    where.push('(started_at < ? OR (started_at = ? AND id < ?))');
    binds.push(decodedCursor.startedAt, decodedCursor.startedAt, decodedCursor.id);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const result = await db
    .prepare(
      `SELECT
        id, mode, status, started_at, completed_at,
        examined_count, eligible_count, deleted_submissions_count, deleted_notes_count,
        deleted_sessions_count, deleted_login_attempts_count,
        skipped_protected_count, skipped_held_count, skipped_unanchored_count, error_code
       FROM cleanup_runs
       ${whereSql}
       ORDER BY started_at DESC, id DESC
       LIMIT ?`
    )
    .bind(...binds, safeLimit + 1)
    .all<{
      id: string;
      mode: 'dry_run' | 'live';
      status: 'running' | 'completed' | 'failed' | 'skipped_locked';
      started_at: string;
      completed_at: string | null;
      examined_count: number;
      eligible_count: number;
      deleted_submissions_count: number;
      deleted_notes_count: number;
      deleted_sessions_count: number;
      deleted_login_attempts_count: number;
      skipped_protected_count: number;
      skipped_held_count: number;
      skipped_unanchored_count: number;
      error_code: string | null;
    }>();

  const rows = result.results || [];
  const hasMore = rows.length > safeLimit;
  const pageRows = hasMore ? rows.slice(0, safeLimit) : rows;
  const lastRow = pageRows[pageRows.length - 1];

  const runs: CleanupRunSummary[] = pageRows.map((row) => ({
    id: row.id,
    mode: row.mode,
    status: row.status,
    startedAt: row.started_at,
    completedAt: row.completed_at ?? null,
    examinedCount: Number(row.examined_count ?? 0),
    eligibleCount: Number(row.eligible_count ?? 0),
    deletedSubmissionsCount: Number(row.deleted_submissions_count ?? 0),
    deletedNotesCount: Number(row.deleted_notes_count ?? 0),
    deletedSessionsCount: Number(row.deleted_sessions_count ?? 0),
    deletedLoginAttemptsCount: Number(row.deleted_login_attempts_count ?? 0),
    skippedProtectedCount: Number(row.skipped_protected_count ?? 0),
    skippedHeldCount: Number(row.skipped_held_count ?? 0),
    skippedUnanchoredCount: Number(row.skipped_unanchored_count ?? 0),
    errorCode: row.error_code ?? null,
  }));

  return {
    runs,
    nextCursor: hasMore && lastRow ? encodeRunCursor(lastRow.started_at, lastRow.id) : null,
  };
}

function encodeAuditCursor(timestamp: string, id: string): string {
  return btoa(JSON.stringify({ t: timestamp, i: id }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function decodeAuditCursor(
  raw: string | null,
  idPattern: RegExp
): { timestamp: string; id: string } | null {
  if (!raw || raw.length > 200 || !/^[A-Za-z0-9_-]+$/.test(raw)) return null;
  try {
    const padded = raw + '='.repeat((4 - (raw.length % 4)) % 4);
    const json = atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
    const parsed = JSON.parse(json) as { t?: unknown; i?: unknown };
    if (typeof parsed.t !== 'string' || typeof parsed.i !== 'string') return null;
    if (!/^\d{4}-\d{2}-\d{2}T/.test(parsed.t)) return null;
    if (!idPattern.test(parsed.i)) return null;
    return { timestamp: parsed.t, id: parsed.i };
  } catch {
    return null;
  }
}

const DELETION_EVENT_ID_RE = /^uvd_[a-zA-Z0-9_-]{4,64}$/;
const GOVERNANCE_EVENT_ID_RE = /^uvg_[a-zA-Z0-9_-]{4,64}$/;

/**
 * Returns non-PII deletion_events audit records in reverse chronological order.
 * Never selects raw submission IDs, visitor PII, messages, or notes.
 */
export async function listDeletionEvents(
  db: D1Database,
  params: { limit: number; cursor: string | null }
): Promise<{ events: DeletionEventRecord[]; nextCursor: string | null }> {
  const safeLimit = Math.min(Math.max(1, params.limit || DEFAULT_PAGE_LIMIT), MAX_PAGE_LIMIT);
  const where: string[] = [];
  const binds: unknown[] = [];

  const decodedCursor = decodeAuditCursor(params.cursor, DELETION_EVENT_ID_RE);
  if (decodedCursor) {
    where.push('(deleted_at < ? OR (deleted_at = ? AND id < ?))');
    binds.push(decodedCursor.timestamp, decodedCursor.timestamp, decodedCursor.id);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const result = await db
    .prepare(
      `SELECT
        id, submission_id_hash, submission_type, submission_category,
        deleted_note_count, source, reason, cleanup_run_id, deleted_at
       FROM deletion_events
       ${whereSql}
       ORDER BY deleted_at DESC, id DESC
       LIMIT ?`
    )
    .bind(...binds, safeLimit + 1)
    .all<{
      id: string;
      submission_id_hash: string;
      submission_type: SubmissionType;
      submission_category: string;
      deleted_note_count: number;
      source: 'admin_manual' | 'retention_cleanup';
      reason: string;
      cleanup_run_id: string | null;
      deleted_at: string;
    }>();

  const rows = result.results || [];
  const hasMore = rows.length > safeLimit;
  const pageRows = hasMore ? rows.slice(0, safeLimit) : rows;
  const lastRow = pageRows[pageRows.length - 1];

  const events: DeletionEventRecord[] = pageRows.map((row) => ({
    id: row.id,
    submissionIdHash: row.submission_id_hash,
    submissionType: row.submission_type,
    submissionCategory: row.submission_category,
    deletedNoteCount: Number(row.deleted_note_count ?? 0),
    source: row.source,
    reason: row.reason,
    cleanupRunId: row.cleanup_run_id ?? null,
    deletedAt: row.deleted_at,
  }));

  return {
    events,
    nextCursor: hasMore && lastRow ? encodeAuditCursor(lastRow.deleted_at, lastRow.id) : null,
  };
}

/**
 * Returns non-PII governance_events audit records in reverse chronological order.
 * Never selects raw submission IDs, visitor emails, messages, or private notes.
 */
export async function listGovernanceEvents(
  db: D1Database,
  params: { limit: number; cursor: string | null }
): Promise<{ events: GovernanceEventRecord[]; nextCursor: string | null }> {
  const safeLimit = Math.min(Math.max(1, params.limit || DEFAULT_PAGE_LIMIT), MAX_PAGE_LIMIT);
  const where: string[] = [];
  const binds: unknown[] = [];

  const decodedCursor = decodeAuditCursor(params.cursor, GOVERNANCE_EVENT_ID_RE);
  if (decodedCursor) {
    where.push('(created_at < ? OR (created_at = ? AND id < ?))');
    binds.push(decodedCursor.timestamp, decodedCursor.timestamp, decodedCursor.id);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const result = await db
    .prepare(
      `SELECT
        id, submission_id_hash, submission_type, submission_category,
        action, reason, source, created_at
       FROM governance_events
       ${whereSql}
       ORDER BY created_at DESC, id DESC
       LIMIT ?`
    )
    .bind(...binds, safeLimit + 1)
    .all<{
      id: string;
      submission_id_hash: string;
      submission_type: SubmissionType;
      submission_category: string;
      action: 'hold_set' | 'hold_released';
      reason: string;
      source: 'admin_manual' | 'system_auto';
      created_at: string;
    }>();

  const rows = result.results || [];
  const hasMore = rows.length > safeLimit;
  const pageRows = hasMore ? rows.slice(0, safeLimit) : rows;
  const lastRow = pageRows[pageRows.length - 1];

  const events: GovernanceEventRecord[] = pageRows.map((row) => ({
    id: row.id,
    submissionIdHash: row.submission_id_hash,
    submissionType: row.submission_type,
    submissionCategory: row.submission_category,
    action: row.action,
    reason: row.reason,
    source: row.source,
    createdAt: row.created_at,
  }));

  return {
    events,
    nextCursor: hasMore && lastRow ? encodeAuditCursor(lastRow.created_at, lastRow.id) : null,
  };
}
