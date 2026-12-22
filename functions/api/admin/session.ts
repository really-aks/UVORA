/**
 * Cloudflare Pages Function: GET /api/admin/session
 * Validates the current __Host-uvora_admin_session cookie against D1 without leaking tokens.
 */

import type { AdminEnv } from '../../lib/adminTypes';
import { adminError, adminJson } from '../../lib/adminSecurity';
import { buildClearSessionCookie, validateAdminSession } from '../../lib/adminSession';

export interface AdminSessionContext {
  request: Request;
  env: AdminEnv;
}

export async function handleAdminSessionRequest(context: AdminSessionContext): Promise<Response> {
  const { request, env } = context;

  if (request.method !== 'GET') {
    return adminError(405, 'METHOD_NOT_ALLOWED', 'Only GET requests are allowed.', { Allow: 'GET' });
  }

  if (!env.UVORA_DB) {
    return adminJson({ ok: true, authenticated: false, configured: false }, 200);
  }

  try {
    const session = await validateAdminSession(env.UVORA_DB, request);
    if (!session) {
      return adminJson(
        { ok: true, authenticated: false },
        200,
        { 'Set-Cookie': buildClearSessionCookie() }
      );
    }
    return adminJson({
      ok: true,
      authenticated: true,
      expiresAt: session.expiresAt,
    });
  } catch {
    return adminError(503, 'STORAGE_UNAVAILABLE', 'Unable to check session right now.');
  }
}

export const onRequest = (context: AdminSessionContext) => handleAdminSessionRequest(context);
