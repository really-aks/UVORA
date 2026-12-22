/**
 * Cloudflare Pages Function: POST /api/admin/login
 * Password-only single-administrator authentication endpoint.
 * Fails closed with generic HTTP 503 if required secrets or UVORA_DB are missing.
 */

import type { AdminEnv } from '../../lib/adminTypes';
import { isAdminAuthConfigured, verifyAdminPassword } from '../../lib/adminAuth';
import {
  LOGIN_MAX_JSON_BYTES,
  adminError,
  adminJson,
  checkD1LoginThrottle,
  clearD1LoginAttempts,
  deriveLoginAttemptKey,
  readAdminJson,
  recordD1LoginFailure,
  verifyAdminMutationOrigin,
} from '../../lib/adminSecurity';
import { buildSessionCookie, createAdminSession } from '../../lib/adminSession';

export interface AdminLoginContext {
  request: Request;
  env: AdminEnv;
}

export async function handleAdminLoginRequest(context: AdminLoginContext): Promise<Response> {
  const { request, env } = context;

  if (request.method !== 'POST') {
    return adminError(405, 'METHOD_NOT_ALLOWED', 'Only POST requests are allowed.', { Allow: 'POST' });
  }

  const originCheck = verifyAdminMutationOrigin(request, env);
  if (!originCheck.ok) {
    return adminError(403, originCheck.code, originCheck.message);
  }

  const configCheck = isAdminAuthConfigured(env);
  if (!configCheck.configured || !env.UVORA_DB || !env.ADMIN_PASSWORD_HASH || !env.ADMIN_SESSION_SECRET) {
    return adminError(503, 'ADMIN_UNAVAILABLE', 'Administrator sign-in is currently unavailable.');
  }

  const parsed = await readAdminJson(request, LOGIN_MAX_JSON_BYTES);
  if (!parsed.ok) {
    return adminError(parsed.status, parsed.code, parsed.message);
  }

  if (!parsed.body || typeof parsed.body !== 'object' || Array.isArray(parsed.body)) {
    return adminError(400, 'INVALID_REQUEST', 'Invalid sign-in request.');
  }

  const bodyObj = parsed.body as Record<string, unknown>;
  const keys = Object.keys(bodyObj);
  if (keys.length !== 1 || keys[0] !== 'password' || typeof bodyObj.password !== 'string') {
    return adminError(400, 'INVALID_REQUEST', 'Please provide your administrator password.');
  }

  const password = bodyObj.password;

  try {
    const attemptKey = await deriveLoginAttemptKey(request, env.ADMIN_SESSION_SECRET);
    const throttle = await checkD1LoginThrottle(env.UVORA_DB, attemptKey);
    if (!throttle.allowed) {
      return adminError(
        429,
        'RATE_LIMITED',
        `Too many failed attempts. Please wait ${throttle.retryAfterSec} seconds before trying again.`,
        { 'Retry-After': String(throttle.retryAfterSec) }
      );
    }

    if (password.length === 0 || password.length > 512) {
      return adminError(401, 'INVALID_CREDENTIALS', 'Invalid administrator password.');
    }

    const valid = await verifyAdminPassword(password, env.ADMIN_PASSWORD_HASH, env.ADMIN_LOGIN_PEPPER);
    if (!valid) {
      const failure = await recordD1LoginFailure(env.UVORA_DB, attemptKey);
      if (failure.locked) {
        return adminError(
          429,
          'RATE_LIMITED',
          `Too many failed attempts. Please wait ${failure.retryAfterSec} seconds before trying again.`,
          { 'Retry-After': String(failure.retryAfterSec) }
        );
      }
      return adminError(401, 'INVALID_CREDENTIALS', 'Invalid administrator password.');
    }

    await clearD1LoginAttempts(env.UVORA_DB, attemptKey);
    const { token, session } = await createAdminSession(env.UVORA_DB);

    return adminJson(
      {
        ok: true,
        authenticated: true,
        expiresAt: session.expiresAt,
      },
      200,
      { 'Set-Cookie': buildSessionCookie(token) }
    );
  } catch {
    return adminError(503, 'ADMIN_UNAVAILABLE', 'Administrator sign-in is currently unavailable.');
  }
}

export const onRequest = (context: AdminLoginContext) => handleAdminLoginRequest(context);
