/**
 * Cloudflare Pages Function: PATCH /api/admin/submissions/:id/hold
 * Sets or releases an explicit legal hold on a submission with a required non-PII reason
 * and writes an atomic governance_events audit record.
 * Releasing a hold never deletes the record and never overrides category protection.
 */

import type { AdminEnv } from '../../../../lib/adminTypes';
import {
  adminError,
  adminJson,
  isStrictSubmissionId,
  readAdminJson,
  verifyAdminMutationOrigin,
} from '../../../../lib/adminSecurity';
import { requireAdminSession } from '../../../../lib/adminSession';
import { setSubmissionLegalHold } from '../../../../lib/adminSubmissions';
import {
  MAX_HOLD_REASON_LENGTH,
  MIN_HOLD_REASON_LENGTH,
  sanitizeGovernanceReason,
} from '../../../../lib/retentionPolicy';

export interface AdminHoldUpdateContext {
  request: Request;
  env: AdminEnv;
  params?: { id?: string | string[] };
}

function extractId(context: AdminHoldUpdateContext): string | undefined {
  const paramId = Array.isArray(context.params?.id) ? context.params?.id[0] : context.params?.id;
  if (paramId) return paramId;
  const parts = new URL(context.request.url).pathname.split('/').filter(Boolean);
  return parts[parts.length - 2];
}

export async function handleAdminHoldUpdateRequest(
  context: AdminHoldUpdateContext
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
  if (!isStrictSubmissionId(id)) {
    return adminError(404, 'NOT_FOUND', 'Submission not found.');
  }

  const parsed = await readAdminJson(request, 1024);
  if (!parsed.ok) {
    return adminError(parsed.status, parsed.code, parsed.message);
  }

  if (!parsed.body || typeof parsed.body !== 'object' || Array.isArray(parsed.body)) {
    return adminError(422, 'VALIDATION_ERROR', 'Invalid legal-hold payload.');
  }

  const body = parsed.body as Record<string, unknown>;
  const keys = Object.keys(body).sort();
  if (keys.length !== 2 || keys[0] !== 'held' || keys[1] !== 'reason') {
    return adminError(
      422,
      'VALIDATION_ERROR',
      'Legal-hold payload must contain only held and reason.'
    );
  }

  if (typeof body.held !== 'boolean') {
    return adminError(422, 'VALIDATION_ERROR', 'held must be a boolean.');
  }

  if (typeof body.reason !== 'string') {
    return adminError(422, 'VALIDATION_ERROR', 'reason must be a string.');
  }

  if (body.reason.length > MAX_HOLD_REASON_LENGTH) {
    return adminError(
      422,
      'VALIDATION_ERROR',
      `reason must be ${MAX_HOLD_REASON_LENGTH} characters or fewer.`
    );
  }

  const sanitizedReason = sanitizeGovernanceReason(body.reason);
  if (sanitizedReason.length < MIN_HOLD_REASON_LENGTH) {
    return adminError(
      422,
      'VALIDATION_ERROR',
      `reason must be at least ${MIN_HOLD_REASON_LENGTH} characters (do not include personal data).`
    );
  }

  try {
    const updated = await setSubmissionLegalHold(auth.db, id, {
      held: body.held,
      reason: sanitizedReason,
    });
    if (!updated) {
      return adminError(404, 'NOT_FOUND', 'Submission not found.');
    }
    return adminJson({
      ok: true,
      id: updated.id,
      legalHold: updated.legalHold,
      holdReason: updated.holdReason,
      holdSetAt: updated.holdSetAt,
      protectedByCategory: updated.protectedByCategory,
      updatedAt: updated.updatedAt,
      changed: updated.changed,
    });
  } catch {
    return adminError(503, 'STORAGE_UNAVAILABLE', 'Unable to update legal hold right now.');
  }
}

export const onRequest = (context: AdminHoldUpdateContext) =>
  handleAdminHoldUpdateRequest(context);
