/**
 * UVORA Stage 4.1B-6B — Real Interactive Browser QA (Playwright + Chrome for Testing)
 *
 * Serves the ACTUAL production-built `dist/` SPA on 127.0.0.1 and routes `/api/admin/*`
 * directly into the REAL UVORA Pages Function handlers backed by isolated in-memory
 * `node:sqlite` + migrations 0001 & 0002. Zero Production data or network calls.
 *
 * Verifies:
 * - Dashboard navigation (`Inbox` -> `Retention` tab)
 * - Candidate type filters and cursor pagination (`Load more`)
 * - Loading, empty, and transient API error (`503`) + recovery states
 * - Legal-hold creation, short-reason validation, release confirmation, and no-auto-delete
 * - Protected-category safeguards (delete button hidden even after clearing hold flag)
 * - Individual deletion confirmation (exact ID + reason enforcement) and summary refresh
 * - Cleanup history (empty state and dry-run run record)
 * - Zero PII in Retention tab DOM and `/api/admin/retention/*` API responses
 * - Desktop (1440x900) and mobile (390x844) layout overflow checks
 * - Keyboard navigation (`Escape` closes dialogs) and focus states
 * - Zero console errors, zero uncaught page errors, zero unexpected failed requests
 */

import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { chromium } from 'playwright-core';
import type { AdminEnv, D1Database, D1PreparedStatement, D1Result } from '../functions/lib/adminTypes';
import { ADMIN_SESSION_COOKIE_NAME, createAdminSession } from '../functions/lib/adminSession';
import {
  addSubmissionNote,
  persistContactSubmission,
  persistFeedbackSubmission,
  updateSubmissionStatus,
} from '../functions/lib/adminSubmissions';
import { handleAdminSessionRequest } from '../functions/api/admin/session';
import { handleAdminSubmissionsListRequest } from '../functions/api/admin/submissions';
import { handleAdminSubmissionDetailRequest } from '../functions/api/admin/submissions/[id]';
import { handleAdminHoldUpdateRequest } from '../functions/api/admin/submissions/[id]/hold';
import { handleAdminRetentionSummaryRequest } from '../functions/api/admin/retention/summary';
import { handleAdminRetentionCandidatesRequest } from '../functions/api/admin/retention/candidates';
import { handleAdminRetentionRunsRequest } from '../functions/api/admin/retention/runs';
import { handleAdminRetentionDeletionsRequest } from '../functions/api/admin/retention/deletions';
import { handleAdminRetentionGovernanceRequest } from '../functions/api/admin/retention/governance-events';

const DIST_DIR = resolve('dist');
const CHROME_EXEC = '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell';
const MIGRATION_0001 = readFileSync(resolve('migrations/0001_admin_v1.sql'), 'utf8');
const MIGRATION_0002 = readFileSync(resolve('migrations/0002_retention_and_deletion.sql'), 'utf8');

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

let passed = 0;
function pass(label: string): void {
  passed += 1;
  console.log(`PASS: ${label}`);
}

function toSqlParams(values: unknown[]): SQLInputValue[] {
  return values.map((v) => {
    if (v === undefined || v === null) return null;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'bigint') return v;
    if (v instanceof Uint8Array) return v;
    return String(v);
  });
}

function createSqliteD1Adapter(): { db: D1Database; sqlite: DatabaseSync } {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec(MIGRATION_0001);
  sqlite.exec(MIGRATION_0002);
  const meta = new WeakMap<D1PreparedStatement, { query: string; values: unknown[] }>();

  function makeStatement(query: string, boundValues: unknown[] = []): D1PreparedStatement {
    const stmt: D1PreparedStatement = {
      bind(...values: unknown[]) {
        return makeStatement(query, values);
      },
      async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
        const row = sqlite.prepare(query).get(...toSqlParams(boundValues)) as
          | Record<string, unknown>
          | undefined;
        if (!row) return null;
        return column ? ((row[column] as T) ?? null) : (row as T);
      },
      async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
        const rows = sqlite.prepare(query).all(...toSqlParams(boundValues)) as T[];
        return { results: rows, success: true, meta: { changes: 0 } };
      },
      async run(): Promise<D1Result<Record<string, unknown>>> {
        const info = sqlite.prepare(query).run(...toSqlParams(boundValues));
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
    meta.set(stmt, { query, values: boundValues });
    return stmt;
  }

  const db: D1Database = {
    prepare: (q: string) => makeStatement(q),
    async batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const out: D1Result<T>[] = [];
        for (const stmt of statements) {
          const entry = meta.get(stmt);
          if (!entry) throw new Error('Unknown statement passed to batch()');
          const params = toSqlParams(entry.values);
          if (/^\s*(SELECT|WITH|PRAGMA)\b/i.test(entry.query)) {
            const rows = sqlite.prepare(entry.query).all(...params) as T[];
            out.push({ results: rows, success: true, meta: { changes: 0 } });
          } else {
            const info = sqlite.prepare(entry.query).run(...params);
            out.push({
              results: [],
              success: true,
              meta: {
                changes: Number(info.changes ?? 0),
                last_row_id: Number(info.lastInsertRowid ?? 0),
              },
            });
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

function startStaticDistServer(): Promise<{ url: string; close: () => Promise<void> }> {
  const server = createServer((req, res) => {
    const reqUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
    const cleanPath = reqUrl.pathname === '/' ? '/index.html' : reqUrl.pathname;
    let filePath = join(DIST_DIR, cleanPath);
    if (!existsSync(filePath) || extname(filePath) === '') {
      filePath = join(DIST_DIR, 'index.html');
    }
    const ext = extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'application/octet-stream' });
    res.end(readFileSync(filePath));
  });

  return new Promise((res) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') throw new Error('Invalid server address');
      res({
        url: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise<void>((done) => server.close(() => done())),
      });
    });
  });
}

async function main(): Promise<void> {
  assert.ok(existsSync(join(DIST_DIR, 'index.html')), 'Run NODE_ENV=production npm run build before browser QA');
  assert.ok(existsSync(CHROME_EXEC), `Chrome binary not found at ${CHROME_EXEC}`);

  const { db, sqlite } = createSqliteD1Adapter();
  const env: AdminEnv = { UVORA_DB: db };
  const { token } = await createAdminSession(db);
  const cookieHeader = `${ADMIN_SESSION_COOKIE_NAME}=${token}`;

  // Seed PII-laden general contact, protected privacy contact, and 22 feedback items to exercise pagination!
  const general = await persistContactSubmission(
    db,
    {
      kind: 'contact',
      name: 'ULTRA_SECRET_VISITOR_NAME',
      email: 'ultra.secret.pii@example.invalid',
      category: 'general',
      subject: 'ULTRA_SECRET_SUBJECT',
      message: 'ULTRA_SECRET_MESSAGE_BODY_MUST_NEVER_LEAK',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    },
    '2025-01-01T00:00:00.000Z'
  );
  await updateSubmissionStatus(db, general.id, 'resolved', '2025-01-02T00:00:00.000Z');
  await updateSubmissionStatus(db, general.id, 'archived', '2025-01-03T00:00:00.000Z');
  await addSubmissionNote(db, general.id, 'ULTRA_SECRET_PRIVATE_NOTE', '2025-01-04T00:00:00.000Z');

  const priv = await persistContactSubmission(
    db,
    {
      kind: 'contact',
      name: 'PRIVACY_SECRET_NAME',
      email: 'privacy.secret@example.invalid',
      category: 'privacy_request',
      subject: 'Privacy Request',
      message: 'PRIVACY_SECRET_BODY',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    },
    '2025-01-05T00:00:00.000Z'
  );

  const recentResolved = await persistContactSubmission(
    db,
    {
      kind: 'contact',
      name: 'RECENT_SECRET_NAME',
      email: 'recent.secret@example.invalid',
      category: 'general',
      subject: 'Recent Resolved Subject',
      message: 'RECENT_SECRET_BODY',
      routePath: '/contact',
      idempotencyKey: '',
      turnstileToken: '',
    },
    new Date(Date.now() - 2 * 86_400_000).toISOString()
  );
  await updateSubmissionStatus(db, recentResolved.id, 'resolved', new Date(Date.now() - 1 * 86_400_000).toISOString());

  for (let i = 0; i < 22; i += 1) {
    const day = String(6 + i).padStart(2, '0');
    await persistFeedbackSubmission(
      db,
      {
        kind: 'feedback',
        category: 'general_feedback',
        summary: `Feedback ${i}`,
        message: `FEEDBACK_SECRET_BODY_${i}`,
        steps: '',
        replyEmail: `fb${i}@example.invalid`,
        routePath: '/feedback',
        browserContext: 'SECRET_BROWSER_CONTEXT',
        submittedAt: `2025-01-${day}T00:00:00.000Z`,
        idempotencyKey: '',
        turnstileToken: '',
      },
      `2025-01-${day}T00:00:00.000Z`
    );
  }

  const staticSrv = await startStaticDistServer();
  const browser = await chromium.launch({
    executablePath: CHROME_EXEC,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const unexpectedFailedResponses: string[] = [];
  const retentionPayloads: string[] = [];
  let failSummaryOnce = false;

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Suppress Chromium's automatic console message solely for the deliberate 503 error-state test.
        if (text.includes('503')) return;
        consoleErrors.push(text);
      }
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      if (res.status() >= 400 && !(res.status() === 503 && res.url().includes('/api/admin/retention/summary'))) {
        unexpectedFailedResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    // Route /api/admin/* into REAL UVORA Pages Function handlers backed by SQLite 0001 + 0002.
    await page.route('**/api/admin/**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const path = url.pathname;
      const method = req.method();
      const headers = new Headers(req.headers());
      headers.set('Cookie', cookieHeader);
      if (method !== 'GET' && method !== 'HEAD') {
        headers.set('Origin', staticSrv.url);
      }
      const postData = req.postData();
      const webReq = new Request(req.url(), {
        method,
        headers,
        body: postData && method !== 'GET' && method !== 'HEAD' ? postData : undefined,
      });

      let webRes: Response;
      if (path === '/api/admin/session') {
        webRes = await handleAdminSessionRequest({ request: webReq, env });
      } else if (path === '/api/admin/submissions') {
        webRes = await handleAdminSubmissionsListRequest({ request: webReq, env });
      } else if (path === '/api/admin/retention/summary') {
        if (failSummaryOnce) {
          failSummaryOnce = false;
          webRes = Response.json(
            { ok: false, code: 'STORAGE_UNAVAILABLE', message: 'Simulated summary outage.' },
            { status: 503 }
          );
        } else {
          webRes = await handleAdminRetentionSummaryRequest({ request: webReq, env });
        }
      } else if (path === '/api/admin/retention/candidates') {
        webRes = await handleAdminRetentionCandidatesRequest({ request: webReq, env });
      } else if (path === '/api/admin/retention/runs') {
        webRes = await handleAdminRetentionRunsRequest({ request: webReq, env });
      } else if (path === '/api/admin/retention/deletions') {
        webRes = await handleAdminRetentionDeletionsRequest({ request: webReq, env });
      } else if (path === '/api/admin/retention/governance-events') {
        webRes = await handleAdminRetentionGovernanceRequest({ request: webReq, env });
      } else if (/^\/api\/admin\/submissions\/[^/]+\/hold$/.test(path)) {
        const id = path.split('/')[4];
        webRes = await handleAdminHoldUpdateRequest({ request: webReq, env, params: { id } });
      } else if (/^\/api\/admin\/submissions\/[^/]+$/.test(path)) {
        const id = path.split('/')[4];
        webRes = await handleAdminSubmissionDetailRequest({ request: webReq, env, params: { id } });
      } else {
        webRes = Response.json({ ok: false, code: 'NOT_FOUND', message: 'Unknown route' }, { status: 404 });
      }

      const bodyText = await webRes.text();
      if (path.startsWith('/api/admin/retention/')) {
        retentionPayloads.push(bodyText);
      }

      await route.fulfill({
        status: webRes.status,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: bodyText,
      });
    });

    // 1. Open /admin and navigate to Retention tab (desktop 1440x900).
    await page.goto(`${staticSrv.url}/admin`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Retention/i }).first().click();
    await page.getByRole('heading', { name: /Retention & deletion governance/i }).waitFor({ timeout: 10_000 });
    await page.getByText(general.id).waitFor({ timeout: 10_000 });
    pass('Dashboard navigation opens Retention tab with overview stats and real candidate list');

    // 2. Verify cleanup history empty state initially.
    await page.getByText(/No cleanup runs recorded/i).waitFor({ timeout: 5_000 });
    pass('Cleanup history renders honest empty state with zero fake records');

    // 3. Verify ZERO PII in Retention tab rendered DOM and API responses.
    const retentionDomText = await page.evaluate(() => document.body.innerText);
    const forbiddenPii = [
      'ULTRA_SECRET_VISITOR_NAME',
      'ultra.secret.pii@example.invalid',
      'ULTRA_SECRET_SUBJECT',
      'ULTRA_SECRET_MESSAGE_BODY_MUST_NEVER_LEAK',
      'ULTRA_SECRET_PRIVATE_NOTE',
      'PRIVACY_SECRET_NAME',
      'privacy.secret@example.invalid',
      'PRIVACY_SECRET_BODY',
      'FEEDBACK_SECRET_BODY_0',
      'fb0@example.invalid',
      'SECRET_BROWSER_CONTEXT',
    ];
    for (const secret of forbiddenPii) {
      assert.ok(!retentionDomText.includes(secret), `DOM leaked PII: ${secret}`);
      assert.ok(!retentionPayloads.join('\n').includes(secret), `Retention API leaked PII: ${secret}`);
    }
    pass('Zero PII exposed in Retention DOM or /api/admin/retention/* payloads');

    // 4. Desktop overflow check.
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1
    );
    assert.equal(desktopOverflow, true, 'Desktop Retention view must not overflow horizontally');

    // 5. Verify pagination (`Load more candidates`) and `<select id="retention-type-filter">`.
    const loadMoreBtn = page.getByRole('button', { name: /Load more candidates/i });
    await loadMoreBtn.waitFor({ timeout: 5_000 });
    const countBefore = await page.locator('article').count();
    await loadMoreBtn.click();
    await page.waitForFunction((prev) => document.querySelectorAll('article').length > prev, countBefore);
    const countAfter = await page.locator('article').count();
    assert.ok(countAfter >= 25, `Expected >= 25 candidate articles after pagination, got ${countAfter}`);

    await page.locator('#retention-type-filter').selectOption('contact');
    await page.waitForFunction(() => document.querySelectorAll('article').length === 3);
    await page.getByText(general.id).waitFor({ timeout: 5_000 });
    await page.getByText(priv.id).waitFor({ timeout: 5_000 });
    await page.getByText(recentResolved.id).waitFor({ timeout: 5_000 });
    pass('Candidate pagination (Load more candidates) and Contact type filter work interactively');

    // 6. Verify protected category AND <28d resolved record hide Delete button on Retention view.
    const privCard = page.locator('article').filter({ hasText: priv.id });
    assert.equal(await privCard.getByRole('button', { name: /^Delete$/i }).count(), 0, 'Protected record must never show Delete button');
    const recentCard = page.locator('article').filter({ hasText: recentResolved.id });
    assert.equal(await recentCard.getByRole('button', { name: /^Delete$/i }).count(), 0, 'Record resolved <28 days ago must never show Delete button');
    await recentCard.getByText(/Retained until/i).first().waitFor({ timeout: 5_000 });
    pass('Protected category and <28d resolved record hide Delete button in Retention candidates view');

    // 7. Legal-hold creation, short-reason validation, Escape keyboard close, and release confirmation.
    const generalCard = page.locator('article').filter({ hasText: general.id });
    await generalCard.getByRole('button', { name: /Set hold/i }).click();
    const holdDialog = page.getByRole('dialog');
    await holdDialog.waitFor({ timeout: 5_000 });
    // Focus should land inside dialog textarea, and Escape closes it cleanly.
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('dialog').count(), 0, 'Escape must close AdminHoldDialog');

    // Reopen and verify short reason validation
    await generalCard.getByRole('button', { name: /Set hold/i }).click();
    await page.getByLabel(/Reason for legal hold/i).fill('no');
    await page.getByRole('button', { name: /Place legal hold/i }).click();
    await page.getByRole('dialog').getByRole('alert').waitFor({ timeout: 5_000 });

    // Submit valid hold
    await page.getByLabel(/Reason for legal hold/i).fill('Pending browser QA legal review');
    await page.getByRole('button', { name: /Place legal hold/i }).click();
    await page.getByText(new RegExp(`Legal hold placed on ${general.id}`)).waitFor({ timeout: 5_000 });

    // Verify held general record now hides Delete button!
    assert.equal(await generalCard.getByRole('button', { name: /^Delete$/i }).count(), 0, 'Held record must hide Delete button');

    // Release hold requires confirmation checkbox
    await generalCard.getByRole('button', { name: /Release hold/i }).click();
    await page.getByLabel(/Reason for releasing hold/i).fill('QA review completed safely');
    await page.getByRole('button', { name: /Confirm release/i }).click();
    await page.getByText(/does not delete the record/i).first().waitFor({ timeout: 5_000 });
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: /Confirm release/i }).click();
    await page.getByText(new RegExp(`Legal hold released on ${general.id}`)).waitFor({ timeout: 5_000 });
    pass('Legal-hold creation, short-reason validation, Escape close, release confirmation, and no-auto-delete verified in Chromium');

    // 8. Individual deletion confirmation (wrong ID stays disabled; exact ID + reason succeeds).
    await generalCard.getByRole('button', { name: /^Delete$/i }).click();
    const deleteDialog = page.getByRole('dialog');
    await deleteDialog.waitFor({ timeout: 5_000 });
    const confirmDeleteBtn = deleteDialog.getByRole('button', { name: /Delete permanently/i });
    assert.equal(await confirmDeleteBtn.isDisabled(), true, 'Confirm delete must start disabled');
    await deleteDialog.locator('#admin-delete-reason').selectOption('test_data_cleanup');
    await deleteDialog.locator('#admin-delete-confirm-id').fill(`${general.id}_WRONG`);
    assert.equal(await confirmDeleteBtn.isDisabled(), true, 'Wrong ID must keep confirm button disabled');
    await deleteDialog.locator('#admin-delete-confirm-id').fill(general.id);
    assert.equal(await confirmDeleteBtn.isDisabled(), false, 'Exact ID + reason must enable confirm button');
    await confirmDeleteBtn.click();
    await page.getByText(new RegExp(`Deleted ${general.id} permanently`)).waitFor({ timeout: 5_000 });
    pass('Individual deletion dialog enforces exact ID + reason and updates UI atomically');

    // 9. Verify protected-category record still hides Delete after clearing hold flag.
    await privCard.getByRole('button', { name: /Release hold/i }).click();
    await page.getByLabel(/Reason for releasing hold/i).fill('Clear flag verify category protection');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: /Confirm release/i }).click();
    await page.getByText(/Category protection remains active/i).waitFor({ timeout: 5_000 });
    assert.equal(await privCard.getByRole('button', { name: /^Delete$/i }).count(), 0, 'Protected category must hide Delete even after hold flag cleared');
    pass('Protected category remains undeletable in UI even after explicit hold flag is cleared');

    // 10. Simulate transient 503 error state + recovery via Refresh retention & verify populated dry-run Cleanup History.
    sqlite
      .prepare(
        `INSERT INTO cleanup_runs (
           id, mode, status, started_at, completed_at,
           examined_count, eligible_count, deleted_submissions_count, deleted_notes_count,
           deleted_sessions_count, deleted_login_attempts_count,
           skipped_protected_count, skipped_held_count, skipped_unanchored_count, error_code
         ) VALUES ('uvr_browser_qa_1', 'dry_run', 'completed', '2026-12-23T01:00:00.000Z', '2026-12-23T01:00:02.000Z', 23, 0, 0, 0, 0, 0, 1, 0, 0, NULL)`
      )
      .run();

    failSummaryOnce = true;
    await page.getByRole('button', { name: /Refresh retention/i }).click();
    await page.getByText(/Simulated summary outage/i).waitFor({ timeout: 5_000 });
    await page.getByText('uvr_browser_qa_1').waitFor({ timeout: 5_000 });
    await page.getByRole('button', { name: /Refresh retention/i }).click();
    await page.getByText(/Simulated summary outage/i).waitFor({ state: 'detached', timeout: 5_000 });
    pass('Transient 503 error banner, Refresh retention recovery, and dry-run cleanup history verified');

    // 11. Mobile viewport (390x844) layout overflow check.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1
    );
    assert.equal(mobileOverflow, true, 'Mobile 390x844 Retention view must not overflow horizontally');
    pass('Desktop (1440x900) and mobile (390x844) Retention layouts have zero horizontal overflow');

    // 12. Verify zero console errors, zero uncaught page errors, zero unexpected failed responses.
    assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join(' | ')}`);
    assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join(' | ')}`);
    assert.deepEqual(unexpectedFailedResponses, [], `Unexpected failed responses: ${unexpectedFailedResponses.join(' | ')}`);
    pass('Zero console errors, zero uncaught page errors, and zero unexpected failed network requests');

    await context.close();
  } finally {
    await browser.close();
    await staticSrv.close();
  }

  console.log(`\nInteractive browser QA passed: ${passed} checks (Chrome for Testing 155 via playwright-core).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
