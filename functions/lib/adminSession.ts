/**
 * Server-managed session lifecycle for UVORA Admin V1.
 *
 * Security invariants:
 * - Cookie name uses __Host- prefix (requires Secure, Path=/, no Domain attribute).
 * - Opaque random token has 256 bits of CSPRNG entropy.
 * - Only SHA-256(token) is stored in Cloudflare D1 (admin_sessions.token_hash).
 * - Expired and revoked sessions are rejected on every request.
 * - Zero tokens are ever returned in JSON bodies or stored in browser storage.
 */

import type { AdminEnv, D1Database } from './adminTypes';
import { adminError, bytesToBase64Url, sha256Hex } from './adminSecurity';

export const ADMIN_SESSION_COOKIE_NAME = '__Host-uvora_admin_session';
export const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours absolute lifetime
export const ADMIN_SESSION_TTL_SECONDS = Math.floor(ADMIN_SESSION_TTL_MS / 1000);
const TOKEN_BYTES = 32; // 256 bits

export interface ActiveAdminSession {
  id: string;
  createdAt: string;
  expiresAt: string;
}

interface SessionRow {
  id: string;
  created_at: string;
  expires_at: string;
  revoked_at: string | null;
}

export function extractSessionToken(request: Request): string | null {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const part of pairs) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const name = part.slice(0, idx).trim();
    if (name === ADMIN_SESSION_COOKIE_NAME) {
      const value = part.slice(idx + 1).trim();
      if (!value || value.length < 32 || value.length > 128) return null;
      if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
      return value;
    }
  }
  return null;
}

export function buildSessionCookie(token: string, maxAgeSeconds = ADMIN_SESSION_TTL_SECONDS): string {
  return `${ADMIN_SESSION_COOKIE_NAME}=${token}; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAgeSeconds}`;
}

export function buildClearSessionCookie(): string {
  return `${ADMIN_SESSION_COOKIE_NAME}=; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`;
}

export async function createAdminSession(
  db: D1Database,
  nowMs = Date.now()
): Promise<{ token: string; session: ActiveAdminSession }> {
  const rawBytes = crypto.getRandomValues(new Uint8Array(TOKEN_BYTES));
  const token = bytesToBase64Url(rawBytes);
  const tokenHash = await sha256Hex(token);
  const id = `avs_${crypto.randomUUID()}`;
  const createdAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + ADMIN_SESSION_TTL_MS).toISOString();

  await db
    .prepare(
      `INSERT INTO admin_sessions (id, token_hash, created_at, expires_at, last_seen_at, revoked_at)
       VALUES (?, ?, ?, ?, ?, NULL)`
    )
    .bind(id, tokenHash, createdAt, expiresAt, createdAt)
    .run();

  // Opportunistically purge expired sessions using the indexed expires_at column.
  await db
    .prepare('DELETE FROM admin_sessions WHERE expires_at <= ? OR (revoked_at IS NOT NULL AND revoked_at <= ?)')
    .bind(createdAt, new Date(nowMs - 24 * 60 * 60 * 1000).toISOString())
    .run()
    .catch(() => undefined);

  return {
    token,
    session: { id, createdAt, expiresAt },
  };
}

export async function validateAdminSession(
  db: D1Database,
  request: Request,
  nowMs = Date.now()
): Promise<ActiveAdminSession | null> {
  const token = extractSessionToken(request);
  if (!token) return null;

  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare('SELECT id, created_at, expires_at, revoked_at FROM admin_sessions WHERE token_hash = ?')
    .bind(tokenHash)
    .first<SessionRow>();

  if (!row) return null;
  if (row.revoked_at) return null;

  const expiresMs = Date.parse(row.expires_at);
  if (!Number.isFinite(expiresMs) || expiresMs <= nowMs) {
    await db.prepare('DELETE FROM admin_sessions WHERE id = ?').bind(row.id).run().catch(() => undefined);
    return null;
  }

  // Update last_seen_at best-effort without failing read paths if write quota is tight.
  await db
    .prepare('UPDATE admin_sessions SET last_seen_at = ? WHERE id = ?')
    .bind(new Date(nowMs).toISOString(), row.id)
    .run()
    .catch(() => undefined);

  return {
    id: row.id,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  };
}

export async function revokeAdminSession(
  db: D1Database,
  request: Request,
  nowMs = Date.now()
): Promise<boolean> {
  const token = extractSessionToken(request);
  if (!token) return false;
  const tokenHash = await sha256Hex(token);
  const nowIso = new Date(nowMs).toISOString();
  const res = await db
    .prepare('UPDATE admin_sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL')
    .bind(nowIso, tokenHash)
    .run();
  return (res.meta?.changes ?? 0) > 0;
}

export async function revokeAllAdminSessions(
  db: D1Database,
  nowMs = Date.now()
): Promise<number> {
  const nowIso = new Date(nowMs).toISOString();
  const res = await db
    .prepare('UPDATE admin_sessions SET revoked_at = ? WHERE revoked_at IS NULL')
    .bind(nowIso)
    .run();
  return Number(res.meta?.changes ?? 0);
}

export async function requireAdminSession(
  request: Request,
  env: AdminEnv
): Promise<{ ok: true; db: D1Database; session: ActiveAdminSession } | { ok: false; response: Response }> {
  if (!env.UVORA_DB) {
    return {
      ok: false,
      response: adminError(503, 'ADMIN_UNAVAILABLE', 'Administration service is not configured.'),
    };
  }
  try {
    const session = await validateAdminSession(env.UVORA_DB, request);
    if (!session) {
      return {
        ok: false,
        response: adminError(401, 'UNAUTHORIZED', 'Authentication required.', {
          'Set-Cookie': buildClearSessionCookie(),
        }),
      };
    }
    return { ok: true, db: env.UVORA_DB, session };
  } catch {
    return {
      ok: false,
      response: adminError(503, 'STORAGE_UNAVAILABLE', 'Unable to verify session right now.'),
    };
  }
}
