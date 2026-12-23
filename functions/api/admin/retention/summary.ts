/**
 * Cloudflare Pages Function: GET /api/admin/retention/summary
 * Read-only aggregate retention and lifecycle overview (authenticated only, zero PII).
 * Automatic deletion remains disabled and no retention durations are approved.
 */

import type { AdminEnv } from '../../../lib/adminTypes';
import { adminError, adminJson } from '../../../lib/adminSecurity';
import { requireAdminSession } from '../../../lib/adminSession';
import { getRetentionSummary } from '../../../lib/adminSubmissions';

export interface AdminRetentionSummaryContext {
  request: Request;
  env: AdminEnv;
}

export async function handleAdminRetentionSummaryRequest(
  context: AdminRetentionSummaryContext
): Promise<Response> {
  const { request, env } = context;

  if (request.method !== 'GET') {
    return adminError(405, 'METHOD_NOT_ALLOWED', 'Only GET requests are allowed.', { Allow: 'GET' });
  }

  const auth = await requireAdminSession(request, env);
  if (!auth.ok) return auth.response;

  try {
    const summary = await getRetentionSummary(auth.db);
    return adminJson({ ok: true, ...summary });
  } catch {
    return adminError(503, 'STORAGE_UNAVAILABLE', 'Unable to load retention summary right now.');
  }
}

export const onRequest = (context: AdminRetentionSummaryContext) =>
  handleAdminRetentionSummaryRequest(context);
