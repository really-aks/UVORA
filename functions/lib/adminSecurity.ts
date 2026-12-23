/**
 * Security utilities for UVORA Admin V1 Cloudflare Pages Functions.
 * Pure Web Standards (no Node-only modules, zero external dependencies).
 *
 * Guarantees:
 * - No-store + no-cache + noindex headers on every admin response.
 * - Strict same-origin check + custom X-UVORA-ADMIN-REQUEST header on mutations.
 * - Never enables wildcard CORS for admin endpoints.
 * - Never stores or logs raw IP addresses, passwords, hashes, or session tokens.
 */

import type { AdminEnv, D1Database } from './adminTypes';
import { getTrustedClientIp, sanitizeSingleLine } from './submission';

export const ADMIN_CSRF_HEADER = 'x-uvora-admin-request';
export const ADMIN_CSRF_VALUE = '1';
export const ADMIN_MAX_JSON_BYTES = 8 * 1024; // 8 KB cap for admin API payloads
export const LOGIN_MAX_JSON_BYTES = 2 * 1024; // 2 KB cap for password login payload

export const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const LOGIN_LOCK_MS = 15 * 60 * 1000; // 15 minutes temporary lock (never permanent)
export const LOGIN_MAX_ATTEMPTS = 5;
const ATTEMPT_RETENTION_MS = 24 * 60 * 60 * 1000; // Purge stale throttle rows > 24h old

export function buildAdminJsonHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, private',
    Pragma: 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'same-origin',
    ...extra,
  };
}

export function adminJson(
  payload: Record<string, unknown>,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: buildAdminJsonHeaders(extraHeaders),
  });
}

export function adminError(
  status: number,
  code: string,
  message: string,
  extraHeaders: Record<string, string> = {}
): Response {
  return adminJson({ ok: false, code, message }, status, extraHeaders);
}

/** Constant-time byte array equality comparison (never short-circuits on content mismatch). */
export function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i += 1) {
    const ba = i < a.length ? a[i] : 0;
    const bb = i < b.length ? b[i] : 0;
    diff |= ba ^ bb;
  }
  return diff === 0;
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64UrlToBytes(input: string): Uint8Array | null {
  if (!input || !/^[A-Za-z0-9_-]+$/.test(input)) return null;
  const padded = input + '='.repeat((4 - (input.length % 4)) % 4);
  const standard = padded.replace(/-/g, '+').replace(/_/g, '/');
  try {
    const binary = atob(standard);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return bytesToHex(new Uint8Array(digest));
}

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return bytesToHex(new Uint8Array(sig));
}

/**
 * Checks whether a state-changing admin request comes strictly from the same origin
 * (or an explicitly configured origin in ALLOWED_ORIGINS) and carries X-UVORA-ADMIN-REQUEST: 1.
 * Rejects missing Origin, "null" Origin, mismatched Origin, or missing custom header.
 */
export function verifyAdminMutationOrigin(
  request: Request,
  env: AdminEnv
): { ok: true } | { ok: false; code: 'ORIGIN_DENIED' | 'CSRF_HEADER_MISSING'; message: string } {
  const origin = request.headers.get('origin');
  if (!origin || origin.trim().toLowerCase() === 'null') {
    return { ok: false, code: 'ORIGIN_DENIED', message: 'Cross-origin or untrusted request denied.' };
  }

  let reqOrigin: string;
  let suppliedOrigin: string;
  try {
    reqOrigin = new URL(request.url).origin;
    suppliedOrigin = new URL(origin).origin;
  } catch {
    return { ok: false, code: 'ORIGIN_DENIED', message: 'Invalid request origin.' };
  }

  const allowedOrigins = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => {
      const trimmed = s.trim();
      if (!trimmed) return null;
      try {
        return new URL(trimmed).origin;
      } catch {
        return null;
      }
    })
    .filter((s): s is string => Boolean(s));

  if (suppliedOrigin !== reqOrigin && !allowedOrigins.includes(suppliedOrigin)) {
    return { ok: false, code: 'ORIGIN_DENIED', message: 'Cross-origin request denied.' };
  }

  const csrfHeader = (request.headers.get(ADMIN_CSRF_HEADER) || '').trim();
  if (csrfHeader !== ADMIN_CSRF_VALUE) {
    return {
      ok: false,
      code: 'CSRF_HEADER_MISSING',
      message: 'Required request verification header is missing.',
    };
  }

  return { ok: true };
}

export async function readAdminJson(
  request: Request,
  maxBytes = ADMIN_MAX_JSON_BYTES
): Promise<
  | { ok: true; body: unknown }
  | { ok: false; status: number; code: string; message: string }
> {
  const mediaType = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (mediaType !== 'application/json') {
    return {
      ok: false,
      status: 415,
      code: 'INVALID_CONTENT_TYPE',
      message: 'Content-Type must be application/json.',
    };
  }

  const cl = request.headers.get('content-length');
  if (cl) {
    const parsedLen = Number.parseInt(cl, 10);
    if (Number.isFinite(parsedLen) && parsedLen > maxBytes) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body exceeds the allowed size limit.',
      };
    }
  }

  let rawText: string;
  if (request.body) {
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel().catch(() => undefined);
          return {
            ok: false,
            status: 413,
            code: 'PAYLOAD_TOO_LARGE',
            message: 'Request body exceeds the allowed size limit.',
          };
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    const merged = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    rawText = new TextDecoder().decode(merged);
  } else {
    rawText = await request.text();
    if (new TextEncoder().encode(rawText).byteLength > maxBytes) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body exceeds the allowed size limit.',
      };
    }
  }

  try {
    return { ok: true, body: JSON.parse(rawText) };
  } catch {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_JSON',
      message: 'Request body must be valid JSON.',
    };
  }
}

export async function deriveLoginAttemptKey(request: Request, sessionSecret: string): Promise<string> {
  const ip = getTrustedClientIp(request);
  return hmacSha256Hex(sessionSecret, `admin-login:${ip}`);
}

interface LoginAttemptRow {
  key_hash: string;
  window_started_at: string;
  attempt_count: number;
  locked_until: string | null;
  updated_at: string;
}

export interface ThrottleCheckResult {
  allowed: boolean;
  retryAfterSec: number;
}

export async function checkD1LoginThrottle(
  db: D1Database,
  keyHash: string,
  nowMs = Date.now()
): Promise<ThrottleCheckResult> {
  const row = await db
    .prepare(
      'SELECT key_hash, window_started_at, attempt_count, locked_until, updated_at FROM admin_login_attempts WHERE key_hash = ?'
    )
    .bind(keyHash)
    .first<LoginAttemptRow>();

  if (!row) return { allowed: true, retryAfterSec: 0 };

  if (row.locked_until) {
    const lockedUntilMs = Date.parse(row.locked_until);
    if (Number.isFinite(lockedUntilMs) && lockedUntilMs > nowMs) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((lockedUntilMs - nowMs) / 1000)),
      };
    }
  }

  const windowStartMs = Date.parse(row.window_started_at);
  if (!Number.isFinite(windowStartMs) || nowMs - windowStartMs >= LOGIN_WINDOW_MS) {
    return { allowed: true, retryAfterSec: 0 };
  }

  if (row.attempt_count >= LOGIN_MAX_ATTEMPTS) {
    const lockUntilMs = windowStartMs + LOGIN_WINDOW_MS;
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((lockUntilMs - nowMs) / 1000)),
    };
  }

  return { allowed: true, retryAfterSec: 0 };
}

export async function recordD1LoginFailure(
  db: D1Database,
  keyHash: string,
  nowMs = Date.now()
): Promise<{ locked: boolean; retryAfterSec: number }> {
  const nowIso = new Date(nowMs).toISOString();
  const windowCutoffIso = new Date(nowMs - LOGIN_WINDOW_MS).toISOString();
  const lockUntilIso = new Date(nowMs + LOGIN_LOCK_MS).toISOString();

  // Atomic single-statement upsert resets expired windows and increments active windows.
  await db
    .prepare(
      `INSERT INTO admin_login_attempts (key_hash, window_started_at, attempt_count, locked_until, updated_at)
       VALUES (?, ?, 1, NULL, ?)
       ON CONFLICT(key_hash) DO UPDATE SET
         window_started_at = CASE
           WHEN window_started_at <= ? OR (locked_until IS NOT NULL AND locked_until <= ?) THEN ?
           ELSE window_started_at
         END,
         attempt_count = CASE
           WHEN window_started_at <= ? OR (locked_until IS NOT NULL AND locked_until <= ?) THEN 1
           ELSE attempt_count + 1
         END,
         locked_until = CASE
           WHEN window_started_at <= ? OR (locked_until IS NOT NULL AND locked_until <= ?) THEN NULL
           WHEN attempt_count + 1 >= ? THEN ?
           ELSE locked_until
         END,
         updated_at = ?`
    )
    .bind(
      keyHash,
      nowIso,
      nowIso,
      windowCutoffIso,
      nowIso,
      nowIso,
      windowCutoffIso,
      nowIso,
      windowCutoffIso,
      nowIso,
      LOGIN_MAX_ATTEMPTS,
      lockUntilIso,
      nowIso
    )
    .run();

  const updated = await db
    .prepare('SELECT attempt_count, locked_until FROM admin_login_attempts WHERE key_hash = ?')
    .bind(keyHash)
    .first<{ attempt_count: number; locked_until: string | null }>();

  // Opportunistic bounded cleanup of stale rows older than 24h.
  if (Math.floor(nowMs / 1000) % 10 === 0) {
    const staleCutoff = new Date(nowMs - ATTEMPT_RETENTION_MS).toISOString();
    await db
      .prepare('DELETE FROM admin_login_attempts WHERE updated_at < ?')
      .bind(staleCutoff)
      .run()
      .catch(() => undefined);
  }

  if (updated?.locked_until) {
    const lockedUntilMs = Date.parse(updated.locked_until);
    if (Number.isFinite(lockedUntilMs) && lockedUntilMs > nowMs) {
      return {
        locked: true,
        retryAfterSec: Math.max(1, Math.ceil((lockedUntilMs - nowMs) / 1000)),
      };
    }
  }
  return { locked: false, retryAfterSec: 0 };
}

export async function clearD1LoginAttempts(db: D1Database, keyHash: string): Promise<void> {
  await db.prepare('DELETE FROM admin_login_attempts WHERE key_hash = ?').bind(keyHash).run();
}

export function sanitizeAdminSearchQuery(raw: string | null): string {
  return sanitizeSingleLine(raw ?? '', 100);
}

export function escapeSqlLikePattern(term: string): string {
  return term.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

export function isValidSubmissionId(id: string | undefined): id is string {
  if (!id) return false;
  return /^uv[cf]_[a-f0-9-]{8,36}$/i.test(id);
}

/** Strict canonical lowercase UUID format required for destructive and legal-hold endpoints. */
export function isStrictSubmissionId(id: string | undefined): id is string {
  if (!id) return false;
  return /^uv[cf]_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id);
}
