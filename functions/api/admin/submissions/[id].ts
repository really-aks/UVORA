/**
 * Cloudflare Pages Function: GET /api/admin/submissions/:id
 * Returns full details and private notes for one submission (authenticated only).
 */

import type { AdminEnv } from '../../../lib/adminTypes';
import { adminError, adminJson, isValidSubmissionId } from '../../../lib/adminSecurity';
import { requireAdminSession } from '../../../lib/adminSession';
import { getSubmissionById } from '../../../lib/adminSubmissions';

export interface AdminSubmissionDetailContext {
  request: Request;
  env: AdminEnv;
  params?: { id?: string | string[] };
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

  if (request.method !== 'GET') {
    return adminError(405, 'METHOD_NOT_ALLOWED', 'Only GET requests are allowed.', { Allow: 'GET' });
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
