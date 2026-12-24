/**
 * Browser API client for UVORA Admin V1 (/api/admin/*).
 *
 * Security invariants:
 * - Never reads or stores session tokens in localStorage, sessionStorage, URLs, or React state.
 * - Relies exclusively on the server-issued __Host-uvora_admin_session HttpOnly cookie.
 * - Sends X-UVORA-ADMIN-REQUEST: 1 on all state-changing calls.
 * - Uses cache: 'no-store' and credentials: 'same-origin'.
 */

import type {
  AdminCleanupRunSummary,
  AdminDeletionEvent,
  AdminDeletionReason,
  AdminGovernanceEvent,
  AdminNotificationStatus,
  AdminRetentionCandidate,
  AdminRetentionSummary,
  AdminSubmissionCounts,
  AdminSubmissionDetail,
  AdminSubmissionListItem,
  AdminSubmissionNote,
  AdminSubmissionStatus,
  AdminSubmissionType,
} from './adminTypes';

const ADMIN_CSRF_HEADER = 'X-UVORA-ADMIN-REQUEST';

export type AdminApiResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      status: number;
      code: string;
      message: string;
      retryAfterSec?: number;
    };

async function requestJson<T>(
  url: string,
  init: RequestInit = {}
): Promise<AdminApiResult<T>> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(url, {
      ...init,
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controller.signal,
    });

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        status: response.status || 503,
        code: 'API_UNREACHABLE',
        message:
          'The administration API is not reachable on this host yet (typical in static preview before Cloudflare Pages Functions and D1 are bound).',
      };
    }

    const body = (await response.json()) as Record<string, unknown>;
    if (!response.ok || body.ok === false) {
      const retryHeader = response.headers.get('retry-after');
      const retryAfterSec = retryHeader ? Number.parseInt(retryHeader, 10) : undefined;
      return {
        ok: false,
        status: response.status,
        code: typeof body.code === 'string' ? body.code : `HTTP_${response.status}`,
        message:
          typeof body.message === 'string'
            ? body.message
            : 'The request could not be completed right now.',
        retryAfterSec: Number.isFinite(retryAfterSec) ? retryAfterSec : undefined,
      };
    }

    return { ok: true, data: body as unknown as T };
  } catch (err) {
    const isTimeout = err instanceof DOMException && err.name === 'AbortError';
    return {
      ok: false,
      status: 0,
      code: isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
      message: isTimeout
        ? 'The request timed out before receiving a server response.'
        : 'Network error while contacting the administration API.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export function checkAdminSession(): Promise<
  AdminApiResult<{ ok: true; authenticated: boolean; expiresAt?: string; configured?: boolean }>
> {
  return requestJson('/api/admin/session', { method: 'GET' });
}

export function loginAdmin(
  password: string
): Promise<AdminApiResult<{ ok: true; authenticated: true; expiresAt: string }>> {
  return requestJson('/api/admin/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      [ADMIN_CSRF_HEADER]: '1',
    },
    body: JSON.stringify({ password }),
  });
}

export function logoutAdmin(): Promise<AdminApiResult<{ ok: true; authenticated: false }>> {
  return requestJson('/api/admin/logout', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      [ADMIN_CSRF_HEADER]: '1',
    },
    body: JSON.stringify({}),
  });
}

export function revokeAllAdminSessions(): Promise<
  AdminApiResult<{ ok: true; authenticated: false; revokedCount: number }>
> {
  return requestJson('/api/admin/sessions/revoke-all', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      [ADMIN_CSRF_HEADER]: '1',
    },
    body: JSON.stringify({ confirm: true }),
  });
}

export interface ListSubmissionsQuery {
  type: 'all' | AdminSubmissionType;
  status: 'all' | 'active' | AdminSubmissionStatus;
  notificationStatus?: 'all' | AdminNotificationStatus;
  q: string;
  cursor?: string | null;
  limit?: number;
}

export function fetchAdminSubmissions(
  query: ListSubmissionsQuery
): Promise<
  AdminApiResult<{
    ok: true;
    items: AdminSubmissionListItem[];
    nextCursor: string | null;
    counts: AdminSubmissionCounts;
  }>
> {
  const params = new URLSearchParams();
  params.set('type', query.type);
  params.set('status', query.status);
  if (query.notificationStatus && query.notificationStatus !== 'all') {
    params.set('notificationStatus', query.notificationStatus);
  }
  if (query.q.trim()) params.set('q', query.q.trim());
  if (query.cursor) params.set('cursor', query.cursor);
  params.set('limit', String(query.limit ?? 25));
  return requestJson(`/api/admin/submissions?${params.toString()}`, { method: 'GET' });
}

export function fetchAdminSubmissionDetail(
  id: string
): Promise<AdminApiResult<{ ok: true; submission: AdminSubmissionDetail }>> {
  return requestJson(`/api/admin/submissions/${encodeURIComponent(id)}`, { method: 'GET' });
}

export function patchAdminSubmissionStatus(
  id: string,
  status: AdminSubmissionStatus
): Promise<
  AdminApiResult<{
    ok: true;
    id: string;
    status: AdminSubmissionStatus;
    updatedAt: string;
    resolvedAt: string | null;
    archivedAt: string | null;
    reopenedAt: string | null;
    retentionAnchorAt: string | null;
  }>
> {
  return requestJson(`/api/admin/submissions/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      [ADMIN_CSRF_HEADER]: '1',
    },
    body: JSON.stringify({ status }),
  });
}

export function postAdminSubmissionNote(
  id: string,
  note: string
): Promise<AdminApiResult<{ ok: true; note: AdminSubmissionNote }>> {
  return requestJson(`/api/admin/submissions/${encodeURIComponent(id)}/notes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      [ADMIN_CSRF_HEADER]: '1',
    },
    body: JSON.stringify({ note }),
  });
}

export function patchAdminSubmissionHold(
  id: string,
  held: boolean,
  reason: string
): Promise<
  AdminApiResult<{
    ok: true;
    id: string;
    legalHold: boolean;
    holdReason: string | null;
    holdSetAt: string | null;
    protectedByCategory: boolean;
    updatedAt: string;
  }>
> {
  return requestJson(`/api/admin/submissions/${encodeURIComponent(id)}/hold`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      [ADMIN_CSRF_HEADER]: '1',
    },
    body: JSON.stringify({ held, reason }),
  });
}

export function deleteAdminSubmission(
  id: string,
  confirmId: string,
  reason: AdminDeletionReason
): Promise<
  AdminApiResult<{
    ok: true;
    deleted: true;
    id: string;
    deletedNotes: number;
  }>
> {
  return requestJson(`/api/admin/submissions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      [ADMIN_CSRF_HEADER]: '1',
    },
    body: JSON.stringify({ confirmId, reason }),
  });
}

export function fetchAdminRetentionSummary(): Promise<
  AdminApiResult<{ ok: true } & AdminRetentionSummary>
> {
  return requestJson('/api/admin/retention/summary', { method: 'GET' });
}

export interface ListRetentionCandidatesQuery {
  type?: 'all' | AdminSubmissionType;
  limit?: number;
  cursor?: string | null;
}

export function fetchAdminRetentionCandidates(
  query: ListRetentionCandidatesQuery = {}
): Promise<
  AdminApiResult<{
    ok: true;
    automaticDeletionEnabled: false;
    retentionPolicyApproved: false;
    items: AdminRetentionCandidate[];
    nextCursor: string | null;
  }>
> {
  const params = new URLSearchParams();
  params.set('type', query.type ?? 'all');
  params.set('limit', String(query.limit ?? 20));
  if (query.cursor) params.set('cursor', query.cursor);
  return requestJson(`/api/admin/retention/candidates?${params.toString()}`, { method: 'GET' });
}

export function fetchAdminRetentionRuns(
  query: { limit?: number; cursor?: string | null } = {}
): Promise<
  AdminApiResult<{
    ok: true;
    automaticDeletionEnabled: false;
    runs: AdminCleanupRunSummary[];
    nextCursor: string | null;
  }>
> {
  const params = new URLSearchParams();
  params.set('limit', String(query.limit ?? 10));
  if (query.cursor) params.set('cursor', query.cursor);
  return requestJson(`/api/admin/retention/runs?${params.toString()}`, { method: 'GET' });
}

export function fetchAdminDeletionEvents(
  query: { limit?: number; cursor?: string | null } = {}
): Promise<
  AdminApiResult<{
    ok: true;
    events: AdminDeletionEvent[];
    nextCursor: string | null;
  }>
> {
  const params = new URLSearchParams();
  params.set('limit', String(query.limit ?? 10));
  if (query.cursor) params.set('cursor', query.cursor);
  return requestJson(`/api/admin/retention/deletions?${params.toString()}`, { method: 'GET' });
}

export function fetchAdminGovernanceEvents(
  query: { limit?: number; cursor?: string | null } = {}
): Promise<
  AdminApiResult<{
    ok: true;
    events: AdminGovernanceEvent[];
    nextCursor: string | null;
  }>
> {
  const params = new URLSearchParams();
  params.set('limit', String(query.limit ?? 10));
  if (query.cursor) params.set('cursor', query.cursor);
  return requestJson(`/api/admin/retention/governance-events?${params.toString()}`, {
    method: 'GET',
  });
}
