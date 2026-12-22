/**
 * Password-only verification helper for UVORA Admin V1.
 *
 * Uses Web Crypto PBKDF2-HMAC-SHA-256 (zero external dependencies, Workers-native).
 * Format: pbkdf2-sha256$<iterations>$<salt_base64url>$<derived_key_base64url>
 *
 * IMPORTANT Cloudflare Workers runtime limit:
 * Production `workerd` enforces a hard maximum of 100,000 PBKDF2 iterations and throws
 * NotSupportedError above that ceiling. We therefore enforce MAX_PBKDF2_ITERATIONS = 100_000
 * and pair it with per-IP + temporary-lockout throttling and optional ADMIN_LOGIN_PEPPER
 * HMAC pre-hashing.
 */

import type { AdminEnv } from './adminTypes';
import {
  base64UrlToBytes,
  bytesToBase64Url,
  hmacSha256Hex,
  timingSafeEqualBytes,
} from './adminSecurity';

export const PBKDF2_SCHEME = 'pbkdf2-sha256';
export const DEFAULT_PBKDF2_ITERATIONS = 100_000;
export const MIN_PBKDF2_ITERATIONS = 100_000; // Enforce full Workers-compatible ceiling; reject weak hashes
export const MAX_PBKDF2_ITERATIONS = 100_000; // Cloudflare Workers Web Crypto hard ceiling
export const PBKDF2_KEY_BYTES = 32;
export const PBKDF2_SALT_BYTES = 16;
export const PBKDF2_MAX_SALT_BYTES = 64;

export interface ParsedPasswordHash {
  scheme: typeof PBKDF2_SCHEME;
  iterations: number;
  salt: Uint8Array;
  derived: Uint8Array;
}

export function isAdminAuthConfigured(env: AdminEnv): {
  configured: boolean;
  reason?: 'missing_db' | 'missing_password_hash' | 'invalid_password_hash' | 'missing_session_secret';
} {
  if (!env.UVORA_DB) {
    return { configured: false, reason: 'missing_db' };
  }
  const hashStr = (env.ADMIN_PASSWORD_HASH || '').trim();
  if (!hashStr) {
    return { configured: false, reason: 'missing_password_hash' };
  }
  if (!parsePasswordHash(hashStr)) {
    return { configured: false, reason: 'invalid_password_hash' };
  }
  const sessionSecret = (env.ADMIN_SESSION_SECRET || '').trim();
  if (sessionSecret.length < 32) {
    return { configured: false, reason: 'missing_session_secret' };
  }
  return { configured: true };
}

export function parsePasswordHash(encoded: string): ParsedPasswordHash | null {
  if (typeof encoded !== 'string') return null;
  const parts = encoded.trim().split('$');
  if (parts.length !== 4) return null;
  const [scheme, iterStr, saltB64, hashB64] = parts;
  if (scheme !== PBKDF2_SCHEME) return null;
  if (!/^[1-9]\d*$/.test(iterStr)) return null;
  const iterations = Number.parseInt(iterStr, 10);
  if (
    !Number.isSafeInteger(iterations) ||
    iterations < MIN_PBKDF2_ITERATIONS ||
    iterations > MAX_PBKDF2_ITERATIONS
  ) {
    return null;
  }
  const salt = base64UrlToBytes(saltB64);
  const derived = base64UrlToBytes(hashB64);
  if (!salt || salt.length < PBKDF2_SALT_BYTES || salt.length > PBKDF2_MAX_SALT_BYTES) return null;
  if (!derived || derived.length !== PBKDF2_KEY_BYTES) return null;
  return { scheme: PBKDF2_SCHEME, iterations, salt, derived };
}

async function preparePasswordInput(password: string, pepper?: string): Promise<Uint8Array> {
  const trimmedPepper = (pepper || '').trim();
  if (!trimmedPepper) {
    return new TextEncoder().encode(password);
  }
  const digestHex = await hmacSha256Hex(trimmedPepper, password);
  return new TextEncoder().encode(digestHex);
}

export async function derivePasswordHash(
  password: string,
  salt: Uint8Array,
  iterations: number,
  pepper?: string
): Promise<Uint8Array> {
  if (iterations < MIN_PBKDF2_ITERATIONS || iterations > MAX_PBKDF2_ITERATIONS) {
    throw new RangeError(`PBKDF2 iterations must be between ${MIN_PBKDF2_ITERATIONS} and ${MAX_PBKDF2_ITERATIONS}.`);
  }
  const keyMaterialBytes = await preparePasswordInput(password, pepper);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    keyMaterialBytes as BufferSource,
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: salt as BufferSource,
      iterations,
    },
    keyMaterial,
    PBKDF2_KEY_BYTES * 8
  );
  return new Uint8Array(bits);
}

export async function encodePasswordHash(
  password: string,
  options: { iterations?: number; pepper?: string; salt?: Uint8Array } = {}
): Promise<string> {
  const iterations = options.iterations ?? DEFAULT_PBKDF2_ITERATIONS;
  const salt = options.salt ?? crypto.getRandomValues(new Uint8Array(PBKDF2_SALT_BYTES));
  const derived = await derivePasswordHash(password, salt, iterations, options.pepper);
  return `${PBKDF2_SCHEME}$${iterations}$${bytesToBase64Url(salt)}$${bytesToBase64Url(derived)}`;
}

export async function verifyAdminPassword(
  suppliedPassword: string,
  encodedHash: string,
  pepper?: string
): Promise<boolean> {
  if (typeof suppliedPassword !== 'string' || suppliedPassword.length === 0 || suppliedPassword.length > 512) {
    return false;
  }
  const parsed = parsePasswordHash(encodedHash);
  if (!parsed) return false;
  try {
    const candidate = await derivePasswordHash(suppliedPassword, parsed.salt, parsed.iterations, pepper);
    return timingSafeEqualBytes(candidate, parsed.derived);
  } catch {
    return false;
  }
}
