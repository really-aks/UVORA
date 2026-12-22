/**
 * Cloudflare Pages Function: POST /api/admin/logout
 * Revokes the current server-side session record in D1 and clears the session cookie.
 */

import type { AdminEnv } from '../../lib/adminTypes';
import { adminError, adminJson, verifyAdminMutationOrigin } from '../../lib/adminSecurity';
import { buildClearSessionCookie, revokeAdminSession } from '../../lib/adminSession';

export interface AdminLogoutContext {
  request: Request;
  env: AdminEnv;
}

export async function handleAdminLogoutRequest(context: AdminLogoutContext): Promise<Response> {
  const { request, env } = context;

  if (request.method !== 'POST') {
    return adminError(405, 'METHOD_NOT_ALLOWED', 'Only POST requests are allowed.', { Allow: 'POST' });
  }

  const originCheck = verifyAdminMutationOrigin(request, env);
  if (!originCheck.ok) {
    return adminError(403, originCheck.code, originCheck.message);
  }

  if (env.UVORA_DB) {
    try {
      await revokeAdminSession(env.UVORA_DB, request);
    } catch {
      // Still clear cookie client-side so logout never leaves a stuck browser cookie.
    }
  }

  return adminJson(
    { ok: true, authenticated: false },
    200,
    { 'Set-Cookie': buildClearSessionCookie() }
  );
}

export const onRequest = (context: AdminLogoutContext) => handleAdminLogoutRequest(context);
