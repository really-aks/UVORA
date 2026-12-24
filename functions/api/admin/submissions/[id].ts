/**
 * Cloudflare Pages Function: GET & DELETE /api/admin/submissions/:id
 * - GET: returns full details and private notes for one submission (authenticated only).
 * - DELETE: permanently deletes one unprotected, non-held submission and its notes
 *   atomically while recording a non-PII deletion_events audit row.
 */

import type { AdminEnv } from '../../../lib/adminTypes';
import {
  adminError,
  adminJson,
  isStrictSubmissionId,
  isValidSubmissionId,
  readAdminJson,
  verifyAdminMutationOrigin,
} from '../../../lib/adminSecurity';
import { requireAdminSession } from '../../../lib/adminSession';
import { deleteSubmissionAtomically, getSubmissionById } from '../../../lib/adminSubmissions';
import {
  DELETION_REASONS,
  type ManualDeletionBlockReason,
  MIN_POST_RESOLUTION_RETENTION_DAYS,
  isDeletionReason,
} from '../../../lib/retentionPolicy';

export interface AdminSubmissionDetailContext {
  request: Request;
  env: AdminEnv;
  params?: { id?: string | string[] };
}

function formatRetentionBlockMessage(
  reason: ManualDeletionBlockReason,
  eligibleAt: string | null
): string {
  switch (reason) {
    case 'within_min_retention_window':
      return eligibleAt
        ? `Submission cannot be deleted before its ${MIN_POST_RESOLUTION_RETENTION_DAYS}-day minimum post-resolution retention period ends (eligible for manual deletion on ${eligibleAt}).`
        : `Submission cannot be deleted before its ${MIN_POST_RESOLUTION_RETENTION_DAYS}-day minimum post-resolution retention period ends.`;
    case 'active_status':
      return `Submission must be marked resolved and retained for at least ${MIN_POST_RESOLUTION_RETENTION_DAYS} days before manual deletion.`;
    case 'archived_without_resolution':
      return 'Submission was archived without a resolution timestamp and is not eligible for manual deletion without a valid retention anchor.';
    case 'missing_retention_anchor':
      return 'Submission lacks a valid retention anchor timestamp and cannot be deleted under the standard manual cleanup flow.';
    case 'invalid_retention_anchor':
      return 'Submission has an invalid or future retention anchor timestamp and cannot be deleted.';
    case 'inconsistent_lifecycle':
      return 'Submission has inconsistent lifecycle timestamps and cannot be deleted until reviewed.';
    case 'protected_category':
    case 'legal_hold':
      return 'Submission cannot be deleted because it is under legal hold or in a protected category.';
  }
}

function extractId(context: AdminSubmissionDetailContext): string | undefined {
  const paramId = Array.isArray(context.params?.id) ? context.params?.id[0] : context.params?.id;
  if (paramId) return paramId;
  const parts = new URL(context.request.url).pathname.split('/').filter(Boolean);
  return parts[parts.length - 1];
}

export async function handleAdminSubmissionDetailRequest(
  context: AdminSubmissionDetailContext
): Promise<Response> {
  const { request, env } = context;

  if (request.method === 'DELETE') {
    const originCheck = verifyAdminMutationOrigin(request, env);
    if (!originCheck.ok) {
      return adminError(403, originCheck.code, originCheck.message);
    }

    const auth = await requireAdminSession(request, env);
    if (!auth.ok) return auth.response;

    const id = extractId(context);
    if (!isStrictSubmissionId(id)) {
      return adminError(404, 'NOT_FOUND', 'Submission not found.');
    }

    const parsed = await readAdminJson(request, 1024);
    if (!parsed.ok) {
      return adminError(parsed.status, parsed.code, parsed.message);
    }

    if (!parsed.body || typeof parsed.body !== 'object' || Array.isArray(parsed.body)) {
      return adminError(422, 'VALIDATION_ERROR', 'Invalid deletion payload.');
    }

    const body = parsed.body as Record<string, unknown>;
    const keys = Object.keys(body).sort();
    if (keys.length !== 2 || keys[0] !== 'confirmId' || keys[1] !== 'reason') {
      return adminError(
        422,
        'VALIDATION_ERROR',
        'Deletion payload must contain only confirmId and reason.'
      );
    }

    if (typeof body.confirmId !== 'string' || body.confirmId !== id) {
      return adminError(
        422,
        'CONFIRMATION_MISMATCH',
        'confirmId must exactly match the submission ID.'
      );
    }

    if (!isDeletionReason(body.reason)) {
      return adminError(
        422,
        'VALIDATION_ERROR',
        `Reason must be one of: ${DELETION_REASONS.join(', ')}.`
      );
    }

    try {
      const result = await deleteSubmissionAtomically(auth.db, id, body.reason);
      if (result.outcome === 'protected') {
        return adminError(
          409,
          'RECORD_PROTECTED',
          'Submission cannot be deleted because it is under legal hold or in a protected category.'
        );
      }
      if (result.outcome === 'retention_locked') {
        const message = formatRetentionBlockMessage(result.reason, result.eligibleAt);
        return adminJson(
          {
            ok: false,
            code: 'RETENTION_WINDOW_ACTIVE',
            reason: result.reason,
            eligibleAt: result.eligibleAt,
            message,
          },
          409
        );
      }
      if (result.outcome === 'not_found') {
        return adminError(404, 'NOT_FOUND', 'Submission not found.');
      }
      return adminJson({
        ok: true,
        deleted: true,
        id: result.id,
        deletedNotes: result.deletedNotes,
      });
    } catch {
      return adminError(503, 'STORAGE_UNAVAILABLE', 'Unable to delete submission right now.');
    }
  }

  if (request.method !== 'GET') {
    return adminError(405, 'METHOD_NOT_ALLOWED', 'Only GET and DELETE requests are allowed.', {
      Allow: 'GET, DELETE',
    });
  }

  const auth = await requireAdminSession(request, env);
  if (!auth.ok) return auth.response;

  const id = extractId(context);
  if (!isValidSubmissionId(id)) {
    return adminError(404, 'NOT_FOUND', 'Submission not found.');
  }

  try {
    const submission = await getSubmissionById(auth.db, id);
    if (!submission) {
      return adminError(404, 'NOT_FOUND', 'Submission not found.');
    }
    return adminJson({ ok: true, submission });
  } catch {
    return adminError(503, 'STORAGE_UNAVAILABLE', 'Unable to load submission right now.');
  }
}

export const onRequest = (context: AdminSubmissionDetailContext) =>
  handleAdminSubmissionDetailRequest(context);
