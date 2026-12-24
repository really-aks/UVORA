/**
 * Cloudflare Pages Function: GET /api/admin/retention/deletions
 * Read-only paginated list of non-PII deletion_events audit records (authenticated only).
 * Never returns raw submission IDs, names, emails, subjects, message bodies, or notes.
 */

import type { AdminEnv } from '../../../lib/adminTypes';
import { adminError, adminJson } from '../../../lib/adminSecurity';
import { requireAdminSession } from '../../../lib/adminSession';
import {
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  listDeletionEvents,
} from '../../../lib/adminSubmissions';

export interface AdminRetentionDeletionsContext {
  request: Request;
  env: AdminEnv;
}

export async function handleAdminRetentionDeletionsRequest(
  context: AdminRetentionDeletionsContext
): Promise<Response> {
  const { request, env } = context;

  if (request.method !== 'GET') {
    return adminError(405, 'METHOD_NOT_ALLOWED', 'Only GET requests are allowed.', { Allow: 'GET' });
  }

  const auth = await requireAdminSession(request, env);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const rawLimit = url.searchParams.get('limit');
  let limit = DEFAULT_PAGE_LIMIT;
  if (rawLimit !== null && rawLimit.trim() !== '') {
    if (!/^\d+$/.test(rawLimit.trim())) {
      return adminError(422, 'VALIDATION_ERROR', 'limit must be a positive integer.');
    }
    const parsed = Number.parseInt(rawLimit.trim(), 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > MAX_PAGE_LIMIT) {
      return adminError(422, 'VALIDATION_ERROR', `limit must be between 1 and ${MAX_PAGE_LIMIT}.`);
    }
    limit = parsed;
  }

  const cursor = url.searchParams.get('cursor');

  try {
    const result = await listDeletionEvents(auth.db, { limit, cursor });
    return adminJson({
      ok: true,
      events: result.events,
      nextCursor: result.nextCursor,
    });
  } catch {
    return adminError(503, 'STORAGE_UNAVAILABLE', 'Unable to load deletion audit records right now.');
  }
}

export const onRequest = (context: AdminRetentionDeletionsContext) =>
  handleAdminRetentionDeletionsRequest(context);
