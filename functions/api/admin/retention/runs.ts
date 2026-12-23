/**
 * Cloudflare Pages Function: GET /api/admin/retention/runs
 * Read-only paginated list of cleanup_runs metadata (authenticated only, zero PII).
 * Automatic deletion remains disabled; no scheduled Cron Worker is enabled.
 */

import type { AdminEnv } from '../../../lib/adminTypes';
import { adminError, adminJson } from '../../../lib/adminSecurity';
import { requireAdminSession } from '../../../lib/adminSession';
import {
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  listCleanupRuns,
} from '../../../lib/adminSubmissions';

export interface AdminRetentionRunsContext {
  request: Request;
  env: AdminEnv;
}

export async function handleAdminRetentionRunsRequest(
  context: AdminRetentionRunsContext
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
    const result = await listCleanupRuns(auth.db, { limit, cursor });
    return adminJson({
      ok: true,
      automaticDeletionEnabled: false,
      runs: result.runs,
      nextCursor: result.nextCursor,
    });
  } catch {
    return adminError(503, 'STORAGE_UNAVAILABLE', 'Unable to load cleanup runs right now.');
  }
}

export const onRequest = (context: AdminRetentionRunsContext) =>
  handleAdminRetentionRunsRequest(context);
