/**
 * Cloudflare Pages Function: GET /api/admin/submissions
 * Authenticated, parameterised, keyset-paginated listing of UVORA submissions.
 */

import {
  type AdminEnv,
  NOTIFICATION_STATUSES,
  type NotificationStatus,
  SUBMISSION_STATUSES,
  SUBMISSION_TYPES,
  type SubmissionStatus,
  type SubmissionType,
} from '../../lib/adminTypes';
import { adminError, adminJson, sanitizeAdminSearchQuery } from '../../lib/adminSecurity';
import { requireAdminSession } from '../../lib/adminSession';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT, listSubmissions } from '../../lib/adminSubmissions';

export interface AdminSubmissionsListContext {
  request: Request;
  env: AdminEnv;
}

export async function handleAdminSubmissionsListRequest(
  context: AdminSubmissionsListContext
): Promise<Response> {
  const { request, env } = context;

  if (request.method !== 'GET') {
    return adminError(405, 'METHOD_NOT_ALLOWED', 'Only GET requests are allowed.', { Allow: 'GET' });
  }

  const auth = await requireAdminSession(request, env);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const rawType = (url.searchParams.get('type') || 'all').trim().toLowerCase();
  const rawStatus = (url.searchParams.get('status') || 'all').trim().toLowerCase();
  const rawNotificationStatus = (url.searchParams.get('notificationStatus') || 'all')
    .trim()
    .toLowerCase();
  const rawLimit = url.searchParams.get('limit');
  const cursor = url.searchParams.get('cursor');
  const query = sanitizeAdminSearchQuery(url.searchParams.get('q'));

  const type: 'all' | SubmissionType =
    rawType === 'all' || SUBMISSION_TYPES.includes(rawType as SubmissionType)
      ? (rawType as 'all' | SubmissionType)
      : 'all';

  if (rawType !== 'all' && !SUBMISSION_TYPES.includes(rawType as SubmissionType)) {
    return adminError(400, 'INVALID_FILTER', 'Invalid submission type filter.');
  }

  const status: 'all' | 'active' | SubmissionStatus =
    rawStatus === 'all' ||
    rawStatus === 'active' ||
    SUBMISSION_STATUSES.includes(rawStatus as SubmissionStatus)
      ? (rawStatus as 'all' | 'active' | SubmissionStatus)
      : 'all';

  if (
    rawStatus !== 'all' &&
    rawStatus !== 'active' &&
    !SUBMISSION_STATUSES.includes(rawStatus as SubmissionStatus)
  ) {
    return adminError(400, 'INVALID_FILTER', 'Invalid submission status filter.');
  }

  if (
    rawNotificationStatus !== 'all' &&
    !NOTIFICATION_STATUSES.includes(rawNotificationStatus as NotificationStatus)
  ) {
    return adminError(400, 'INVALID_FILTER', 'Invalid notification status filter.');
  }
  const notificationStatus = rawNotificationStatus as 'all' | NotificationStatus;

  let limit = DEFAULT_PAGE_LIMIT;
  if (rawLimit !== null && rawLimit.trim() !== '') {
    const trimmedLimit = rawLimit.trim();
    if (!/^[1-9]\d*$/.test(trimmedLimit)) {
      return adminError(400, 'INVALID_FILTER', 'Invalid pagination limit.');
    }
    const parsed = Number.parseInt(trimmedLimit, 10);
    if (!Number.isSafeInteger(parsed) || parsed < 1) {
      return adminError(400, 'INVALID_FILTER', 'Invalid pagination limit.');
    }
    limit = Math.min(parsed, MAX_PAGE_LIMIT);
  }

  try {
    const result = await listSubmissions(auth.db, {
      type,
      status,
      notificationStatus,
      query,
      cursor,
      limit,
    });
    return adminJson({
      ok: true,
      items: result.items,
      nextCursor: result.nextCursor,
      counts: result.counts,
    });
  } catch {
    return adminError(503, 'STORAGE_UNAVAILABLE', 'Unable to load submissions right now.');
  }
}

export const onRequest = (context: AdminSubmissionsListContext) =>
  handleAdminSubmissionsListRequest(context);
