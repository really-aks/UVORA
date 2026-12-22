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
  D1Database,
  NotificationProvider,
  NotificationStatus,
  SubmissionCounts,
  SubmissionDetail,
  SubmissionListItem,
  SubmissionNote,
  SubmissionStatus,
  SubmissionType,
} from './adminTypes';
import { escapeSqlLikePattern, sha256Hex } from './adminSecurity';
import type { ValidatedContactPayload, ValidatedFeedbackPayload } from './submission';

export const DEFAULT_PAGE_LIMIT = 25;
export const MAX_PAGE_LIMIT = 50;
export const MAX_NOTE_LENGTH = 4000;
const PREVIEW_MAX_LENGTH = 160;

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
  try {
    await db
      .prepare(
        `INSERT INTO submissions (
          id, type, category, name, email, subject, message, steps,
          source_path, browser_context_json, status, notification_status,
          notification_provider, idempotency_key_hash, created_at, updated_at, resolved_at
        ) VALUES (?, 'contact', ?, ?, ?, ?, ?, NULL, ?, NULL, 'new', 'not_configured', NULL, ?, ?, ?, NULL)`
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
        nowIso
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
          notification_provider, idempotency_key_hash, created_at, updated_at, resolved_at
        ) VALUES (?, 'feedback', ?, NULL, ?, ?, ?, ?, ?, ?, 'new', 'not_configured', NULL, ?, ?, ?, NULL)`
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
        nowIso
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
  }));

  const countRow = await db
    .prepare(
      `SELECT
        SUM(CASE WHEN status != 'archived' THEN 1 ELSE 0 END) AS inbox,
        SUM(CASE WHEN type = 'contact' AND status != 'archived' THEN 1 ELSE 0 END) AS contact,
        SUM(CASE WHEN type = 'feedback' AND status != 'archived' THEN 1 ELSE 0 END) AS feedback,
        SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END) AS archived,
        SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS new_count
       FROM submissions`
    )
    .first<{
      inbox: number | null;
      contact: number | null;
      feedback: number | null;
      archived: number | null;
      new_count: number | null;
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
        notification_provider, created_at, updated_at, resolved_at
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
    notes,
  };
}

export async function updateSubmissionStatus(
  db: D1Database,
  id: string,
  status: SubmissionStatus,
  nowIso = new Date().toISOString()
): Promise<{ updatedAt: string; resolvedAt: string | null } | null> {
  const resolvedAt = status === 'resolved' ? nowIso : null;
  const res = await db
    .prepare(
      `UPDATE submissions
       SET status = ?, updated_at = ?, resolved_at = ?
       WHERE id = ?`
    )
    .bind(status, nowIso, resolvedAt, id)
    .run();

  if ((res.meta?.changes ?? 0) === 0) return null;
  return { updatedAt: nowIso, resolvedAt };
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
