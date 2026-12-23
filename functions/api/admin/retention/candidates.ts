/**
 * Cloudflare Pages Function: GET /api/admin/retention/candidates
 * Read-only paginated list of minimal non-PII retention metadata (authenticated only).
 * Never returns message bodies, emails, names, subjects, steps, browser context, or notes.
 * Automatic deletion remains disabled; no bulk deletion endpoint is provided.
 */

import { type AdminEnv, SUBMISSION_TYPES, type SubmissionType } from '../../../lib/adminTypes';
import { adminError, adminJson } from '../../../lib/adminSecurity';
import { requireAdminSession } from '../../../lib/adminSession';
import {
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  listRetentionCandidates,
} from '../../../lib/adminSubmissions';

export interface AdminRetentionCandidatesContext {
  request: Request;
  env: AdminEnv;
}

export async function handleAdminRetentionCandidatesRequest(
  context: AdminRetentionCandidatesContext
): Promise<Response> {
  const { request, env } = context;

  if (request.method !== 'GET') {
    return adminError(405, 'METHOD_NOT_ALLOWED', 'Only GET requests are allowed.', { Allow: 'GET' });
  }

  const auth = await requireAdminSession(request, env);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const rawType = (url.searchParams.get('type') || 'all').trim();
  if (rawType !== 'all' && !SUBMISSION_TYPES.includes(rawType as SubmissionType)) {
    return adminError(422, 'VALIDATION_ERROR', 'type must be one of: all, contact, feedback.');
  }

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
    const result = await listRetentionCandidates(auth.db, {
      type: rawType as 'all' | SubmissionType,
      limit,
      cursor,
    });
    return adminJson({
      ok: true,
      automaticDeletionEnabled: false,
      retentionPolicyApproved: false,
      items: result.items,
      nextCursor: result.nextCursor,
    });
  } catch {
    return adminError(503, 'STORAGE_UNAVAILABLE', 'Unable to load retention candidates right now.');
  }
}

export const onRequest = (context: AdminRetentionCandidatesContext) =>
  handleAdminRetentionCandidatesRequest(context);
