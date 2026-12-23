/**
 * UVORA Admin V1 — Security, Authentication, Session, CSRF, Throttle & SQLi Verification Suite
 *
 * Uses built-in Node.js `node:sqlite` (`DatabaseSync`) with the real `migrations/0001_admin_v1.sql`
 * schema (PRAGMA foreign_keys = ON) to exercise the actual Cloudflare Pages Function handlers.
 * Note: Emulates Cloudflare D1 locally via SQLite; live D1 / `workerd` testing still requires
 * remote database binding and `wrangler pages dev`.
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { resolve } from 'node:path';

import type { AdminEnv, D1Database, D1PreparedStatement, D1Result } from '../functions/lib/adminTypes';
import {
  DEFAULT_PBKDF2_ITERATIONS,
  MAX_PBKDF2_ITERATIONS,
  encodePasswordHash,
  isAdminAuthConfigured,
  parsePasswordHash,
  verifyAdminPassword,
} from '../functions/lib/adminAuth';
import {
  ADMIN_CSRF_HEADER,
  ADMIN_CSRF_VALUE,
  LOGIN_MAX_ATTEMPTS,
  LOGIN_WINDOW_MS,
  checkD1LoginThrottle,
  deriveLoginAttemptKey,
  escapeSqlLikePattern,
  readAdminJson,
  recordD1LoginFailure,
  sha256Hex,
  verifyAdminMutationOrigin,
} from '../functions/lib/adminSecurity';
import { resolveRouteMetadata } from '../src/lib/seo/routeMetadata';
import {
  ADMIN_SESSION_COOKIE_NAME,
  ADMIN_SESSION_TTL_MS,
  createAdminSession,
} from '../functions/lib/adminSession';
import { handleAdminLoginRequest } from '../functions/api/admin/login';
import { handleAdminLogoutRequest } from '../functions/api/admin/logout';
import { handleAdminSessionRequest } from '../functions/api/admin/session';
import { handleAdminSubmissionsListRequest } from '../functions/api/admin/submissions';
import { handleAdminSubmissionDetailRequest } from '../functions/api/admin/submissions/[id]';
import { handleAdminStatusUpdateRequest } from '../functions/api/admin/submissions/[id]/status';
import { handleAdminNoteCreateRequest } from '../functions/api/admin/submissions/[id]/notes';

const ORIGIN = 'https://uvora.pages.dev';
const TEST_PASSWORD = 'Uv0ra-Admin-Test-Passphrase!#2026';
const TEST_PEPPER = 'test-pepper-secret-value-at-least-32-chars';
const TEST_SESSION_SECRET = 'test-session-secret-0123456789abcdef-0123456789abcdef';

let passed = 0;
function check(label: string, fn: () => void): void {
  fn();
  passed += 1;
}
async function checkAsync(label: string, fn: () => Promise<void>): Promise<void> {
  await fn();
  passed += 1;
  void label;
}

function toSqlParams(values: unknown[]): SQLInputValue[] {
  return values.map((v) => {
    if (v === undefined || v === null) return null;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'bigint') return v;
    if (v instanceof Uint8Array) return v;
    return String(v);
  });
}

export function createSqliteD1Adapter(): { db: D1Database; sqlite: DatabaseSync } {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  const migrationSql = readFileSync(resolve('migrations/0001_admin_v1.sql'), 'utf8');
  sqlite.exec(migrationSql);
  const retentionMigrationSql = readFileSync(resolve('migrations/0002_retention_and_deletion.sql'), 'utf8');
  sqlite.exec(retentionMigrationSql);
  const queryMap = new WeakMap<D1PreparedStatement, string>();

  function makeStatement(query: string, boundValues: unknown[] = []): D1PreparedStatement {
    const stmtObj: D1PreparedStatement = {
      bind(...values: unknown[]) {
        return makeStatement(query, values);
      },
      async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
        const stmt = sqlite.prepare(query);
        const row = stmt.get(...toSqlParams(boundValues)) as Record<string, unknown> | undefined;
        if (!row) return null;
        if (column) return (row[column] as T) ?? null;
        return row as T;
      },
      async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
        const stmt = sqlite.prepare(query);
        const rows = stmt.all(...toSqlParams(boundValues)) as T[];
        return { results: rows, success: true, meta: { changes: 0 } };
      },
      async run(): Promise<D1Result<Record<string, unknown>>> {
        const stmt = sqlite.prepare(query);
        const info = stmt.run(...toSqlParams(boundValues));
        return {
          results: [],
          success: true,
          meta: {
            changes: Number(info.changes ?? 0),
            last_row_id: Number(info.lastInsertRowid ?? 0),
          },
        };
      },
    };
    queryMap.set(stmtObj, query);
    return stmtObj;
  }

  const db: D1Database = {
    prepare(query: string) {
      return makeStatement(query);
    },
    async batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      sqlite.exec('BEGIN');
      try {
        const out: D1Result<T>[] = [];
        for (const stmt of statements) {
          const sql = queryMap.get(stmt) ?? '';
          if (/^\s*(SELECT|WITH|PRAGMA)\b/i.test(sql)) {
            out.push(await stmt.all<T>());
          } else {
            out.push((await stmt.run()) as D1Result<T>);
          }
        }
        sqlite.exec('COMMIT');
        return out;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },
    async exec(query: string) {
      sqlite.exec(query);
      return { count: 1, duration: 0 };
    },
  };

  return { db, sqlite };
}

function extractSetCookiePair(response: Response): string {
  const raw = response.headers.get('set-cookie') || '';
  return raw.split(';')[0] || '';
}

function assertAdminSecurityHeaders(response: Response, context: string): void {
  const cc = response.headers.get('cache-control') || '';
  assert.ok(cc.includes('no-store'), `${context}: missing Cache-Control no-store (got ${cc})`);
  assert.equal(
    response.headers.get('x-robots-tag'),
    'noindex, nofollow',
    `${context}: missing X-Robots-Tag noindex, nofollow`
  );
  assert.equal(
    response.headers.get('x-content-type-options'),
    'nosniff',
    `${context}: missing X-Content-Type-Options nosniff`
  );
  assert.equal(
    response.headers.get('referrer-policy'),
    'same-origin',
    `${context}: missing Referrer-Policy same-origin`
  );
  assert.equal(
    response.headers.get('access-control-allow-origin'),
    null,
    `${context}: admin endpoint must never send Access-Control-Allow-Origin`
  );
}

function makeAdminRequest(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    rawBody?: string;
    contentType?: string;
    origin?: string | null;
    csrf?: boolean;
    cookie?: string;
    ip?: string;
  } = {}
): Request {
  const headers = new Headers();
  if (options.origin !== null) {
    headers.set('Origin', options.origin ?? ORIGIN);
  }
  if (options.csrf !== false) {
    headers.set(ADMIN_CSRF_HEADER, ADMIN_CSRF_VALUE);
  }
  if (options.cookie) {
    headers.set('Cookie', options.cookie);
  }
  if (options.ip) {
    headers.set('cf-connecting-ip', options.ip);
  }
  let body: string | undefined;
  if (options.rawBody !== undefined) {
    body = options.rawBody;
    headers.set('Content-Type', options.contentType ?? 'application/json');
  } else if (options.body !== undefined) {
    body = JSON.stringify(options.body);
    headers.set('Content-Type', options.contentType ?? 'application/json');
  }
  return new Request(`${ORIGIN}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body,
  });
}

async function run(): Promise<void> {
  const { db, sqlite } = createSqliteD1Adapter();

  // 1. Password hashing & verification (PBKDF2-HMAC-SHA-256, Cloudflare 100k ceiling)
  const encodedHash = await encodePasswordHash(TEST_PASSWORD, {
    iterations: DEFAULT_PBKDF2_ITERATIONS,
    pepper: TEST_PEPPER,
  });

  check('Password hash uses expected scheme & 100,000 iterations', () => {
    const parsed = parsePasswordHash(encodedHash);
    assert.ok(parsed, 'hash must parse');
    assert.equal(parsed.scheme, 'pbkdf2-sha256');
    assert.equal(parsed.iterations, DEFAULT_PBKDF2_ITERATIONS);
    assert.equal(MAX_PBKDF2_ITERATIONS, 100_000);
    assert.equal(parsed.salt.length, 16);
    assert.equal(parsed.derived.length, 32);
    assert.ok(!encodedHash.includes(TEST_PASSWORD), 'hash must not contain plaintext password');
  });

  await checkAsync('Password verification accepts correct password and rejects bad cases', async () => {
    assert.equal(await verifyAdminPassword(TEST_PASSWORD, encodedHash, TEST_PEPPER), true);
    assert.equal(await verifyAdminPassword('wrong-password', encodedHash, TEST_PEPPER), false);
    assert.equal(await verifyAdminPassword('', encodedHash, TEST_PEPPER), false);
    assert.equal(await verifyAdminPassword('a'.repeat(513), encodedHash, TEST_PEPPER), false);
    assert.equal(await verifyAdminPassword(TEST_PASSWORD, encodedHash, 'wrong-pepper'), false);
    assert.equal(await verifyAdminPassword(TEST_PASSWORD, encodedHash, undefined), false);
  });

  await checkAsync('Password hash rejects weak (<100k), leading-zero, >100k, malformed iterations, and bad salt/key lengths', async () => {
    const validSalt = 'AAAAAAAAAAAAAAAAAAAAAA'; // 16 bytes
    const validHash = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'; // 32 bytes
    const oversizedSalt = 'A'.repeat(90); // >64 bytes
    const shortSalt = 'AAAAAAAAAA'; // <16 bytes
    const badKey = 'A'.repeat(40); // !=32 bytes

    for (const bad of [
      `pbkdf2-sha256$0$${validSalt}$${validHash}`,
      `pbkdf2-sha256$-1$${validSalt}$${validHash}`,
      `pbkdf2-sha256$1000$${validSalt}$${validHash}`,
      `pbkdf2-sha256$10000$${validSalt}$${validHash}`,
      `pbkdf2-sha256$99999$${validSalt}$${validHash}`,
      `pbkdf2-sha256$0100000$${validSalt}$${validHash}`,
      `pbkdf2-sha256$100001$${validSalt}$${validHash}`,
      `pbkdf2-sha256$600000$${validSalt}$${validHash}`,
      `pbkdf2-sha256$abc$${validSalt}$${validHash}`,
      `pbkdf2-sha256$100000$${shortSalt}$${validHash}`,
      `pbkdf2-sha256$100000$${oversizedSalt}$${validHash}`,
      `pbkdf2-sha256$100000$${validSalt}$${badKey}`,
      `sha256$100000$${validSalt}$${validHash}`,
      'not-even-formatted',
      '',
    ]) {
      assert.equal(parsePasswordHash(bad), null, `should reject malformed/weak hash: ${bad.slice(0, 40)}`);
    }

    await assert.rejects(
      () => encodePasswordHash(TEST_PASSWORD, { iterations: 100_001 }),
      RangeError
    );
    await assert.rejects(
      () => encodePasswordHash(TEST_PASSWORD, { iterations: 99_999 }),
      RangeError
    );
  });

  check('Local password hash CLI refuses command-line password arguments', () => {
    let failed = false;
    try {
      execFileSync('npx', ['tsx', 'scripts/hash-admin-password.ts', 'secret-arg'], {
        stdio: 'pipe',
        encoding: 'utf8',
      });
    } catch (err) {
      failed = true;
      const stderr = String((err as { stderr?: string }).stderr || '');
      assert.ok(stderr.includes('Refusing CLI arguments'));
      assert.ok(!stderr.includes('secret-arg'));
    }
    assert.ok(failed, 'CLI must exit non-zero when args are supplied');
  });

  // 2. Fail-closed configuration checks
  const baseEnv: AdminEnv = {
    UVORA_DB: db,
    ADMIN_PASSWORD_HASH: encodedHash,
    ADMIN_SESSION_SECRET: TEST_SESSION_SECRET,
    ADMIN_LOGIN_PEPPER: TEST_PEPPER,
  };

  check('isAdminAuthConfigured fails closed on missing DB/hash/secret', () => {
    assert.equal(isAdminAuthConfigured(baseEnv).configured, true);
    assert.equal(isAdminAuthConfigured({ ...baseEnv, UVORA_DB: undefined }).reason, 'missing_db');
    assert.equal(
      isAdminAuthConfigured({ ...baseEnv, ADMIN_PASSWORD_HASH: '' }).reason,
      'missing_password_hash'
    );
    assert.equal(
      isAdminAuthConfigured({ ...baseEnv, ADMIN_PASSWORD_HASH: 'bad$format' }).reason,
      'invalid_password_hash'
    );
    assert.equal(
      isAdminAuthConfigured({ ...baseEnv, ADMIN_SESSION_SECRET: 'too-short' }).reason,
      'missing_session_secret'
    );
  });

  await checkAsync('Login returns generic 503 without leaking env var names when misconfigured', async () => {
    const res = await handleAdminLoginRequest({
      request: makeAdminRequest('/api/admin/login', {
        method: 'POST',
        body: { password: TEST_PASSWORD },
        ip: '198.51.100.1',
      }),
      env: { UVORA_DB: db },
    });
    assert.equal(res.status, 503);
    assertAdminSecurityHeaders(res, 'login-503');
    const text = await res.text();
    assert.ok(!text.includes('ADMIN_PASSWORD_HASH'));
    assert.ok(!text.includes('ADMIN_SESSION_SECRET'));
    assert.ok(!text.includes('UVORA_DB'));
  });

  // 3. Method, Origin, CSRF, JSON & Size enforcement on login
  await checkAsync('Login rejects non-POST, missing/null/cross Origin, missing CSRF header, bad content type, oversized & extra fields', async () => {
    const getRes = await handleAdminLoginRequest({
      request: makeAdminRequest('/api/admin/login', { method: 'GET' }),
      env: baseEnv,
    });
    assert.equal(getRes.status, 405);

    const noOrigin = await handleAdminLoginRequest({
      request: makeAdminRequest('/api/admin/login', {
        method: 'POST',
        origin: null,
        body: { password: TEST_PASSWORD },
      }),
      env: baseEnv,
    });
    assert.equal(noOrigin.status, 403);

    const nullOrigin = await handleAdminLoginRequest({
      request: makeAdminRequest('/api/admin/login', {
        method: 'POST',
        origin: 'null',
        body: { password: TEST_PASSWORD },
      }),
      env: baseEnv,
    });
    assert.equal(nullOrigin.status, 403);

    const crossOrigin = await handleAdminLoginRequest({
      request: makeAdminRequest('/api/admin/login', {
        method: 'POST',
        origin: 'https://evil.example',
        body: { password: TEST_PASSWORD },
      }),
      env: baseEnv,
    });
    assert.equal(crossOrigin.status, 403);

    const noCsrf = await handleAdminLoginRequest({
      request: makeAdminRequest('/api/admin/login', {
        method: 'POST',
        csrf: false,
        body: { password: TEST_PASSWORD },
      }),
      env: baseEnv,
    });
    assert.equal(noCsrf.status, 403);

    const badCt = await handleAdminLoginRequest({
      request: makeAdminRequest('/api/admin/login', {
        method: 'POST',
        rawBody: 'password=abc',
        contentType: 'application/x-www-form-urlencoded',
      }),
      env: baseEnv,
    });
    assert.equal(badCt.status, 415);

    const badJson = await handleAdminLoginRequest({
      request: makeAdminRequest('/api/admin/login', {
        method: 'POST',
        rawBody: '{not json',
      }),
      env: baseEnv,
    });
    assert.equal(badJson.status, 400);

    const oversized = await handleAdminLoginRequest({
      request: makeAdminRequest('/api/admin/login', {
        method: 'POST',
        body: { password: 'x'.repeat(3000) },
      }),
      env: baseEnv,
    });
    assert.equal(oversized.status, 413);

    const extraFields = await handleAdminLoginRequest({
      request: makeAdminRequest('/api/admin/login', {
        method: 'POST',
        body: { password: TEST_PASSWORD, username: 'admin' },
      }),
      env: baseEnv,
    });
    assert.equal(extraFields.status, 400);
  });

  // 4. Valid login, cookie flags, session DB privacy
  let sessionCookie = '';
  let rawSessionToken = '';
  await checkAsync('Valid login sets __Host- Secure HttpOnly SameSite=Strict cookie without leaking token in body or DB', async () => {
    const res = await handleAdminLoginRequest({
      request: makeAdminRequest('/api/admin/login', {
        method: 'POST',
        body: { password: TEST_PASSWORD },
        ip: '198.51.100.10',
      }),
      env: baseEnv,
    });
    assert.equal(res.status, 200);
    assertAdminSecurityHeaders(res, 'login-200');
    const setCookie = res.headers.get('set-cookie') || '';
    assert.ok(setCookie.startsWith(`${ADMIN_SESSION_COOKIE_NAME}=`), 'cookie must use __Host- prefix');
    assert.ok(/;\s*Secure\b/i.test(setCookie), 'cookie must be Secure');
    assert.ok(/;\s*HttpOnly\b/i.test(setCookie), 'cookie must be HttpOnly');
    assert.ok(/;\s*SameSite=Strict\b/i.test(setCookie), 'cookie must be SameSite=Strict');
    assert.ok(/;\s*Path=\/(;|$)/i.test(setCookie), 'cookie must have Path=/');
    assert.ok(!/;\s*Domain=/i.test(setCookie), '__Host- cookie must NOT have Domain attribute');

    sessionCookie = extractSetCookiePair(res);
    rawSessionToken = sessionCookie.slice(`${ADMIN_SESSION_COOKIE_NAME}=`.length);
    assert.ok(rawSessionToken.length >= 43, 'token should have 256-bit base64url entropy');

    const body = (await res.json()) as Record<string, unknown>;
    assert.equal(body.ok, true);
    assert.equal(body.authenticated, true);
    assert.ok(!JSON.stringify(body).includes(rawSessionToken), 'raw token must not appear in JSON body');
    assert.ok(!('token' in body), 'body must not contain token field');

    // Verify D1 stores only SHA-256 hash of token.
    const row = sqlite.prepare('SELECT token_hash FROM admin_sessions LIMIT 1').get() as
      | { token_hash: string }
      | undefined;
    assert.ok(row, 'session row must exist in D1');
    assert.notEqual(row.token_hash, rawSessionToken, 'raw token must not be stored in D1');
    assert.equal(row.token_hash, await sha256Hex(rawSessionToken));
  });

  // 5. Session inspection
  await checkAsync('GET /api/admin/session validates active, missing, and forged cookies', async () => {
    const validRes = await handleAdminSessionRequest({
      request: makeAdminRequest('/api/admin/session', { cookie: sessionCookie }),
      env: baseEnv,
    });
    assert.equal(validRes.status, 200);
    assertAdminSecurityHeaders(validRes, 'session-valid');
    const validBody = (await validRes.json()) as Record<string, unknown>;
    assert.equal(validBody.authenticated, true);
    assert.ok(!JSON.stringify(validBody).includes(rawSessionToken));

    const missingRes = await handleAdminSessionRequest({
      request: makeAdminRequest('/api/admin/session'),
      env: baseEnv,
    });
    assert.equal(missingRes.status, 200);
    assert.equal(((await missingRes.json()) as Record<string, unknown>).authenticated, false);

    const forgedRes = await handleAdminSessionRequest({
      request: makeAdminRequest('/api/admin/session', {
        cookie: `${ADMIN_SESSION_COOKIE_NAME}=${'A'.repeat(43)}`,
      }),
      env: baseEnv,
    });
    assert.equal(forgedRes.status, 200);
    assert.equal(((await forgedRes.json()) as Record<string, unknown>).authenticated, false);
    assert.ok((forgedRes.headers.get('set-cookie') || '').includes('Max-Age=0'));
  });

  // 6. Expired session rejected
  await checkAsync('Expired session is rejected on protected routes', async () => {
    const pastMs = Date.now() - ADMIN_SESSION_TTL_MS - 60_000;
    const { token: expiredToken } = await createAdminSession(db, pastMs);
    const expiredCookie = `${ADMIN_SESSION_COOKIE_NAME}=${expiredToken}`;

    const res = await handleAdminSubmissionsListRequest({
      request: makeAdminRequest('/api/admin/submissions', { cookie: expiredCookie }),
      env: baseEnv,
    });
    assert.equal(res.status, 401);
    assertAdminSecurityHeaders(res, 'expired-session');
  });

  // 7. Protected endpoint auth, method, and CSRF enforcement
  await checkAsync('All protected /api/admin/submissions* routes reject unauthenticated, wrong-method, and CSRF-less requests', async () => {
    const fakeId = 'uvc_11111111-1111-4111-8111-111111111111';

    // Unauthenticated
    assert.equal(
      (await handleAdminSubmissionsListRequest({
        request: makeAdminRequest('/api/admin/submissions'),
        env: baseEnv,
      })).status,
      401
    );
    assert.equal(
      (await handleAdminSubmissionDetailRequest({
        request: makeAdminRequest(`/api/admin/submissions/${fakeId}`),
        env: baseEnv,
        params: { id: fakeId },
      })).status,
      401
    );
    assert.equal(
      (await handleAdminStatusUpdateRequest({
        request: makeAdminRequest(`/api/admin/submissions/${fakeId}/status`, {
          method: 'PATCH',
          body: { status: 'reviewing' },
        }),
        env: baseEnv,
        params: { id: fakeId },
      })).status,
      401
    );
    assert.equal(
      (await handleAdminNoteCreateRequest({
        request: makeAdminRequest(`/api/admin/submissions/${fakeId}/notes`, {
          method: 'POST',
          body: { note: 'secret note' },
        }),
        env: baseEnv,
        params: { id: fakeId },
      })).status,
      401
    );

    // GET cannot mutate status or notes (405)
    assert.equal(
      (await handleAdminStatusUpdateRequest({
        request: makeAdminRequest(`/api/admin/submissions/${fakeId}/status`, {
          method: 'GET',
          cookie: sessionCookie,
        }),
        env: baseEnv,
        params: { id: fakeId },
      })).status,
      405
    );
    assert.equal(
      (await handleAdminNoteCreateRequest({
        request: makeAdminRequest(`/api/admin/submissions/${fakeId}/notes`, {
          method: 'GET',
          cookie: sessionCookie,
        }),
        env: baseEnv,
        params: { id: fakeId },
      })).status,
      405
    );

    // Missing CSRF header / cross-origin rejected even with valid session cookie
    assert.equal(
      (await handleAdminStatusUpdateRequest({
        request: makeAdminRequest(`/api/admin/submissions/${fakeId}/status`, {
          method: 'PATCH',
          cookie: sessionCookie,
          csrf: false,
          body: { status: 'reviewing' },
        }),
        env: baseEnv,
        params: { id: fakeId },
      })).status,
      403
    );
    assert.equal(
      (await handleAdminNoteCreateRequest({
        request: makeAdminRequest(`/api/admin/submissions/${fakeId}/notes`, {
          method: 'POST',
          cookie: sessionCookie,
          origin: 'https://attacker.example',
          body: { note: 'csrf attempt' },
        }),
        env: baseEnv,
        params: { id: fakeId },
      })).status,
      403
    );
  });

  // 8. Logout revokes session in D1 and invalidates future reuse
  await checkAsync('Logout revokes session in D1 and prevents token replay', async () => {
    const logoutNoCsrf = await handleAdminLogoutRequest({
      request: makeAdminRequest('/api/admin/logout', {
        method: 'POST',
        cookie: sessionCookie,
        csrf: false,
      }),
      env: baseEnv,
    });
    assert.equal(logoutNoCsrf.status, 403);

    const logoutRes = await handleAdminLogoutRequest({
      request: makeAdminRequest('/api/admin/logout', {
        method: 'POST',
        cookie: sessionCookie,
      }),
      env: baseEnv,
    });
    assert.equal(logoutRes.status, 200);
    assertAdminSecurityHeaders(logoutRes, 'logout');
    assert.ok((logoutRes.headers.get('set-cookie') || '').includes('Max-Age=0'));

    // Replaying revoked cookie must return 401
    const replayRes = await handleAdminSubmissionsListRequest({
      request: makeAdminRequest('/api/admin/submissions', { cookie: sessionCookie }),
      env: baseEnv,
    });
    assert.equal(replayRes.status, 401);
  });

  // 9. Per-IP D1 login throttling (no raw IP stored, no global DoS, recovery after window)
  await checkAsync('Login throttling locks after 5 failures without storing raw IP or locking out other IPs', async () => {
    const attackerIp = '203.0.113.77';
    const otherIp = '203.0.113.88';

    for (let i = 1; i < LOGIN_MAX_ATTEMPTS; i += 1) {
      const res = await handleAdminLoginRequest({
        request: makeAdminRequest('/api/admin/login', {
          method: 'POST',
          body: { password: 'wrong-password' },
          ip: attackerIp,
        }),
        env: baseEnv,
      });
      assert.equal(res.status, 401, `attempt ${i} should return 401`);
    }

    // 5th failure triggers lock (429 + Retry-After)
    const fifth = await handleAdminLoginRequest({
      request: makeAdminRequest('/api/admin/login', {
        method: 'POST',
        body: { password: 'wrong-password' },
        ip: attackerIp,
      }),
      env: baseEnv,
    });
    assert.equal(fifth.status, 429);
    assert.ok(Number(fifth.headers.get('retry-after')) > 0);

    // Raw IP must NOT appear in admin_login_attempts
    const rows = sqlite.prepare('SELECT key_hash FROM admin_login_attempts').all() as { key_hash: string }[];
    assert.equal(rows.length, 1);
    assert.ok(!rows[0].key_hash.includes(attackerIp), 'raw IP must never be stored in D1');

    // Different IP can still authenticate cleanly (no global lockout DoS)
    const otherRes = await handleAdminLoginRequest({
      request: makeAdminRequest('/api/admin/login', {
        method: 'POST',
        body: { password: TEST_PASSWORD },
        ip: otherIp,
      }),
      env: baseEnv,
    });
    assert.equal(otherRes.status, 200);

    // Window expiry allows retry cleanly (using deterministic timestamps)
    const t0 = Date.now() + 60_000;
    const testKey = await deriveLoginAttemptKey(
      makeAdminRequest('/api/admin/login', { method: 'POST', ip: '192.0.2.55' }),
      TEST_SESSION_SECRET
    );
    for (let i = 0; i < LOGIN_MAX_ATTEMPTS; i += 1) {
      await recordD1LoginFailure(db, testKey, t0 + i * 1000);
    }
    assert.equal((await checkD1LoginThrottle(db, testKey, t0 + 10_000)).allowed, false);
    assert.equal(
      (await checkD1LoginThrottle(db, testKey, t0 + LOGIN_WINDOW_MS + 60_000)).allowed,
      true
    );
  });

  // 10. SQL injection & LIKE wildcard escaping
  await checkAsync('SQL injection payloads in search and IDs are safely parameterised', async () => {
    assert.equal(escapeSqlLikePattern('100%_a\\b'), '100\\%\\_a\\\\b');

    const freshLogin = await handleAdminLoginRequest({
      request: makeAdminRequest('/api/admin/login', {
        method: 'POST',
        body: { password: TEST_PASSWORD },
        ip: '198.51.100.200',
      }),
      env: baseEnv,
    });
    assert.equal(freshLogin.status, 200);
    const cookie = extractSetCookiePair(freshLogin);

    const sqliSearch = await handleAdminSubmissionsListRequest({
      request: makeAdminRequest(
        `/api/admin/submissions?q=${encodeURIComponent("' OR 1=1 --")}`,
        { cookie }
      ),
      env: baseEnv,
    });
    assert.equal(sqliSearch.status, 200);
    assert.deepEqual(((await sqliSearch.json()) as { items: unknown[] }).items, []);

    const sqliId = await handleAdminSubmissionDetailRequest({
      request: makeAdminRequest(
        `/api/admin/submissions/${encodeURIComponent("uvc_11111111' OR '1'='1")}`,
        { cookie }
      ),
      env: baseEnv,
      params: { id: "uvc_11111111' OR '1'='1" },
    });
    assert.equal(sqliId.status, 404);
  });

  // 11. D1 database outage handling across admin endpoints (fails closed with 503)
  await checkAsync('Admin endpoints fail closed with 503 when D1 throws errors', async () => {
    const errFn = () => Promise.reject(new Error('D1 connection lost'));
    const failingStmt: D1PreparedStatement = {
      bind: () => failingStmt,
      first: errFn,
      all: errFn,
      run: errFn,
    };
    const failingDb: D1Database = {
      prepare: () => failingStmt,
      batch: errFn,
      exec: errFn,
    };
    const failingEnv: AdminEnv = { ...baseEnv, UVORA_DB: failingDb };
    const fakeCookie = `${ADMIN_SESSION_COOKIE_NAME}=${'B'.repeat(43)}`;
    const fakeId = 'uvc_11111111-1111-4111-8111-111111111111';

    assert.equal(
      (await handleAdminLoginRequest({
        request: makeAdminRequest('/api/admin/login', {
          method: 'POST',
          body: { password: TEST_PASSWORD },
          ip: '198.51.100.250',
        }),
        env: failingEnv,
      })).status,
      503
    );
    assert.equal(
      (await handleAdminSessionRequest({
        request: makeAdminRequest('/api/admin/session', { cookie: fakeCookie }),
        env: failingEnv,
      })).status,
      503
    );
    assert.equal(
      (await handleAdminSubmissionsListRequest({
        request: makeAdminRequest('/api/admin/submissions', { cookie: fakeCookie }),
        env: failingEnv,
      })).status,
      503
    );
    assert.equal(
      (await handleAdminSubmissionDetailRequest({
        request: makeAdminRequest(`/api/admin/submissions/${fakeId}`, { cookie: fakeCookie }),
        env: failingEnv,
        params: { id: fakeId },
      })).status,
      503
    );
    assert.equal(
      (await handleAdminStatusUpdateRequest({
        request: makeAdminRequest(`/api/admin/submissions/${fakeId}/status`, {
          method: 'PATCH',
          cookie: fakeCookie,
          body: { status: 'resolved' },
        }),
        env: failingEnv,
        params: { id: fakeId },
      })).status,
      503
    );
    assert.equal(
      (await handleAdminNoteCreateRequest({
        request: makeAdminRequest(`/api/admin/submissions/${fakeId}/notes`, {
          method: 'POST',
          cookie: fakeCookie,
          body: { note: 'test note' },
        }),
        env: failingEnv,
        params: { id: fakeId },
      })).status,
      503
    );
  });

  // 12. Service worker exclusions, _headers, robots.txt, and sitemap.xml checks
  check('Service worker, _headers, robots.txt, and sitemap.xml enforce admin privacy & no-store', () => {
    const sw = readFileSync(resolve('public/sw.js'), 'utf8');
    assert.ok(sw.includes("url.pathname.startsWith('/api/')"), 'sw.js must bypass /api/');
    assert.ok(
      sw.includes("url.pathname === '/admin'") && sw.includes("url.pathname.startsWith('/admin/')"),
      'sw.js must bypass /admin and /admin/'
    );

    const headersFile = readFileSync(resolve('public/_headers'), 'utf8');
    for (const route of ['/admin', '/admin/*', '/api/admin/*']) {
      assert.ok(headersFile.includes(`\n${route}\n`), `_headers must configure ${route}`);
    }
    assert.ok(headersFile.includes('no-store'), '_headers must include no-store');
    assert.ok(headersFile.includes('noindex, nofollow'), '_headers must include noindex, nofollow');

    const robots = readFileSync(resolve('public/robots.txt'), 'utf8');
    assert.ok(robots.includes('Disallow: /admin'), 'robots.txt must disallow /admin');

    const sitemap = readFileSync(resolve('public/sitemap.xml'), 'utf8');
    assert.ok(!sitemap.includes('/admin'), 'sitemap.xml must exclude /admin');
  });

  // 13. Hardening regression checks (API headers, streaming body cap, Content-Type, strict params/keys, canonical privacy)
  await checkAsync('Hardened headers, streaming body cap, strict media type, params, keys, origin norm & canonical privacy', async () => {
    const { token } = await createAdminSession(db);
    const cookie = `${ADMIN_SESSION_COOKIE_NAME}=${token}`;

    // Strict defense-in-depth headers on admin JSON responses
    const listRes = await handleAdminSubmissionsListRequest({
      request: makeAdminRequest('/api/admin/submissions', { method: 'GET', cookie }),
      env: baseEnv,
    });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.headers.get('cross-origin-resource-policy'), 'same-origin');
    assert.equal(listRes.headers.get('x-frame-options'), 'DENY');
    assert.equal(listRes.headers.get('content-security-policy'), "default-src 'none'; frame-ancestors 'none'");

    // Malformed pagination limit must return 400
    for (const badLimit of ['10abc', '1.5', '0', '-5']) {
      const badRes = await handleAdminSubmissionsListRequest({
        request: makeAdminRequest(`/api/admin/submissions?limit=${encodeURIComponent(badLimit)}`, {
          method: 'GET',
          cookie,
        }),
        env: baseEnv,
      });
      assert.equal(badRes.status, 400, `limit=${badLimit} must return 400`);
    }

    // Spoofed Content-Type must be rejected with 415
    const spoofedCtReq = new Request('https://uvora.example/api/admin/login', {
      method: 'POST',
      headers: {
        Origin: 'https://uvora.example',
        [ADMIN_CSRF_HEADER]: ADMIN_CSRF_VALUE,
        'Content-Type': 'text/plain; note=application/json',
      },
      body: JSON.stringify({ password: 'test' }),
    });
    const spoofedCt = await readAdminJson(spoofedCtReq, 2048);
    assert.equal(spoofedCt.ok, false);
    if (!spoofedCt.ok) assert.equal(spoofedCt.status, 415);

    // Oversized streaming body without Content-Length (and spoofed Content-Length) cancels immediately with 413
    let chunksPulled = 0;
    const largeStream = new ReadableStream<Uint8Array>({
      pull(controller) {
        chunksPulled += 1;
        controller.enqueue(new Uint8Array(1024).fill(97));
        if (chunksPulled >= 20) controller.close();
      },
    });
    const streamReq = new Request('https://uvora.example/api/admin/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': '10',
      },
      body: largeStream,
      duplex: 'half',
    } as RequestInit);
    const streamRes = await readAdminJson(streamReq, 2048);
    assert.equal(streamRes.ok, false);
    if (!streamRes.ok) assert.equal(streamRes.status, 413);
    assert.ok(chunksPulled <= 5, `expected early stream abort, pulled ${chunksPulled} chunks`);

    // ALLOWED_ORIGINS trailing slash normalization
    const normReq = new Request('https://uvora.example/api/admin/logout', {
      method: 'POST',
      headers: {
        Origin: 'https://admin-alt.example',
        [ADMIN_CSRF_HEADER]: ADMIN_CSRF_VALUE,
      },
    });
    const normCheck = verifyAdminMutationOrigin(normReq, {
      ...baseEnv,
      ALLOWED_ORIGINS: 'https://admin-alt.example/',
    });
    assert.equal(normCheck.ok, true);

    // Extra unexpected keys rejected on PATCH /status and POST /notes
    const existingSubId = 'uvc_11111111-1111-4111-8111-111111111111';
    const extraStatusRes = await handleAdminStatusUpdateRequest({
      request: makeAdminRequest(`/api/admin/submissions/${existingSubId}/status`, {
        method: 'PATCH',
        cookie,
        body: { status: 'resolved', unexpected: true },
      }),
      env: baseEnv,
      params: { id: existingSubId },
    });
    assert.equal(extraStatusRes.status, 422);

    const extraNoteRes = await handleAdminNoteCreateRequest({
      request: makeAdminRequest(`/api/admin/submissions/${existingSubId}/notes`, {
        method: 'POST',
        cookie,
        body: { note: 'hello', extra: 'nope' },
      }),
      env: baseEnv,
      params: { id: existingSubId },
    });
    assert.equal(extraNoteRes.status, 422);

    // Private submission IDs must NOT appear in canonical metadata
    const detailMeta = resolveRouteMetadata(`/admin/submissions/${existingSubId}`, '', []);
    assert.equal(detailMeta.canonicalPath, '/admin');
    assert.equal(detailMeta.robots, 'noindex, nofollow');
  });

  sqlite.close();
  console.log(`PASS verify-admin-security: ${passed} security checks passed (real node:sqlite + 0001_admin_v1.sql).`);
}

run().catch((err) => {
  console.error('FAIL verify-admin-security:', err);
  process.exit(1);
});
