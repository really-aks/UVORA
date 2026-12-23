/**
 * Cloudflare Pages Function: PATCH /api/admin/submissions/:id/status
 * Updates submission status ('new' | 'reviewing' | 'resolved' | 'archived').
 */

import { type AdminEnv, SUBMISSION_STATUSES, type SubmissionStatus } from '../../../../lib/adminTypes';
import {
  adminError,
  adminJson,
  isValidSubmissionId,
  readAdminJson,
  verifyAdminMutationOrigin,
} from '../../../../lib/adminSecurity';
import { requireAdminSession } from '../../../../lib/adminSession';
import { updateSubmissionStatus } from '../../../../lib/adminSubmissions';

export interface AdminStatusUpdateContext {
  request: Request;
  env: AdminEnv;
  params?: { id?: string | string[] };
}

function extractId(context: AdminStatusUpdateContext): string | undefined {
  const paramId = Array.isArray(context.params?.id) ? context.params?.id[0] : context.params?.id;
  if (paramId) return paramId;
  const parts = new URL(context.request.url).pathname.split('/').filter(Boolean);
  return parts[parts.length - 2];
}

export async function handleAdminStatusUpdateRequest(
  context: AdminStatusUpdateContext
): Promise<Response> {
  const { request, env } = context;

  if (request.method !== 'PATCH') {
    return adminError(405, 'METHOD_NOT_ALLOWED', 'Only PATCH requests are allowed.', { Allow: 'PATCH' });
  }

  const originCheck = verifyAdminMutationOrigin(request, env);
  if (!originCheck.ok) {
    return adminError(403, originCheck.code, originCheck.message);
  }

  const auth = await requireAdminSession(request, env);
  if (!auth.ok) return auth.response;

  const id = extractId(context);
  if (!isValidSubmissionId(id)) {
    return adminError(404, 'NOT_FOUND', 'Submission not found.');
  }

  const parsed = await readAdminJson(request, 1024);
  if (!parsed.ok) {
    return adminError(parsed.status, parsed.code, parsed.message);
  }

  if (!parsed.body || typeof parsed.body !== 'object' || Array.isArray(parsed.body)) {
    return adminError(422, 'VALIDATION_ERROR', 'Invalid status payload.');
  }

  const statusBody = parsed.body as Record<string, unknown>;
  const statusKeys = Object.keys(statusBody);
  if (statusKeys.length !== 1 || statusKeys[0] !== 'status') {
    return adminError(422, 'VALIDATION_ERROR', 'Invalid status payload.');
  }
  const rawStatus = statusBody.status;
  if (typeof rawStatus !== 'string' || !SUBMISSION_STATUSES.includes(rawStatus as SubmissionStatus)) {
    return adminError(
      422,
      'VALIDATION_ERROR',
      'Status must be one of: new, reviewing, resolved, archived.'
    );
  }

  try {
    const updated = await updateSubmissionStatus(auth.db, id, rawStatus as SubmissionStatus);
    if (!updated) {
      return adminError(404, 'NOT_FOUND', 'Submission not found.');
    }
    return adminJson({
      ok: true,
      id,
      status: rawStatus,
      updatedAt: updated.updatedAt,
      resolvedAt: updated.resolvedAt,
      archivedAt: updated.archivedAt,
      reopenedAt: updated.reopenedAt,
      retentionAnchorAt: updated.retentionAnchorAt,
    });
  } catch {
    return adminError(503, 'STORAGE_UNAVAILABLE', 'Unable to update status right now.');
  }
}

export const onRequest = (context: AdminStatusUpdateContext) =>
  handleAdminStatusUpdateRequest(context);
