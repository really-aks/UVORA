/**
 * Cloudflare Pages Function: POST /api/admin/sessions/revoke-all
 * Immediately revokes every active administrator session in D1 and clears the current cookie.
 * Requires strict same-origin validation, X-UVORA-ADMIN-REQUEST: 1, valid session, and { confirm: true }.
 */

import type { AdminEnv } from '../../../lib/adminTypes';
import {
  adminError,
  adminJson,
  readAdminJson,
  verifyAdminMutationOrigin,
} from '../../../lib/adminSecurity';
import {
  buildClearSessionCookie,
  requireAdminSession,
  revokeAllAdminSessions,
} from '../../../lib/adminSession';

export interface AdminRevokeAllSessionsContext {
  request: Request;
  env: AdminEnv;
}

export async function handleAdminRevokeAllSessionsRequest(
  context: AdminRevokeAllSessionsContext
): Promise<Response> {
  const { request, env } = context;

  if (request.method !== 'POST') {
    return adminError(405, 'METHOD_NOT_ALLOWED', 'Only POST requests are allowed.', { Allow: 'POST' });
  }

  const originCheck = verifyAdminMutationOrigin(request, env);
  if (!originCheck.ok) {
    return adminError(403, originCheck.code, originCheck.message);
  }

  const auth = await requireAdminSession(request, env);
  if (!auth.ok) return auth.response;

  const parsed = await readAdminJson(request, 1024);
  if (!parsed.ok) {
    return adminError(parsed.status, parsed.code, parsed.message);
  }

  if (!parsed.body || typeof parsed.body !== 'object' || Array.isArray(parsed.body)) {
    return adminError(422, 'VALIDATION_ERROR', 'Confirmation payload is required.');
  }

  const body = parsed.body as Record<string, unknown>;
  const keys = Object.keys(body);
  if (keys.length !== 1 || keys[0] !== 'confirm' || body.confirm !== true) {
    return adminError(
      422,
      'VALIDATION_ERROR',
      'Payload must contain only { "confirm": true } to revoke all active sessions.'
    );
  }

  try {
    const revokedCount = await revokeAllAdminSessions(auth.db);
    return adminJson(
      {
        ok: true,
        authenticated: false,
        revokedCount,
      },
      200,
      { 'Set-Cookie': buildClearSessionCookie() }
    );
  } catch {
    return adminError(503, 'STORAGE_UNAVAILABLE', 'Unable to revoke sessions right now.');
  }
}

export const onRequest = (context: AdminRevokeAllSessionsContext) =>
  handleAdminRevokeAllSessionsRequest(context);
