/**
 * TEMPORARY LOCAL-ONLY UTILITY — UVORA Admin V1 Credential Generator
 *
 * Purpose:
 *   Generates local-only values for manual entry into Cloudflare Pages ->
 *   Settings -> Variables and Secrets:
 *     - ADMIN_PASSWORD_HASH   (uses existing encodePasswordHash(): 100,000 PBKDF2-HMAC-SHA-256
 *                              iterations + CSPRNG 16-byte salt)
 *     - ADMIN_SESSION_SECRET  (CSPRNG 32-byte base64url secret, 43 chars)
 *     - ADMIN_LOGIN_PEPPER    (optional CSPRNG 32-byte base64url secret; must be chosen
 *                              BEFORE hashing the password and stored identically in Cloudflare)
 *
 * Security guarantees:
 *   - Binds strictly to loopback 127.0.0.1 on an ephemeral port (never 0.0.0.0).
 *   - Refuses CLI arguments so passwords never enter shell history.
 *   - Validates exact Host, Origin, Content-Type, body size, and per-launch CSRF token.
 *   - Enforces strict nonce-based CSP (connect-src 'self', form-action 'none', default-src 'none').
 *   - Never sends credentials over any external network.
 *   - Never writes secrets to source files, .env files, Git, logs, stdout, stderr, or browser storage.
 *   - Never prints, echoes, or returns the plaintext administrator password.
 *   - Safe to delete completely after setup: rm scripts/generate-admin-credentials.ts
 *
 * Usage:
 *   npx tsx scripts/generate-admin-credentials.ts
 */

import http from 'node:http';
import type { AddressInfo } from 'node:net';
import {
  DEFAULT_PBKDF2_ITERATIONS,
  PBKDF2_SALT_BYTES,
  encodePasswordHash,
} from '../functions/lib/adminAuth';
import {
  bytesToBase64Url,
  timingSafeEqualBytes,
} from '../functions/lib/adminSecurity';

const SECRET_BYTES = 32; // 256 bits entropy for ADMIN_SESSION_SECRET and optional ADMIN_LOGIN_PEPPER
const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_LENGTH = 512; // Matches verifyAdminPassword() upper bound
const MAX_BODY_BYTES = 4 * 1024;
const LOCAL_CSRF_HEADER = 'x-uvora-local-token';

function generateRandomSecretBase64Url(byteLength = SECRET_BYTES): string {
  return bytesToBase64Url(crypto.getRandomValues(new Uint8Array(byteLength)));
}

function buildSecurityHeaders(contentType: string, nonce?: string): Record<string, string> {
  const cspParts = [
    "default-src 'none'",
    nonce ? `script-src 'nonce-${nonce}'` : "script-src 'none'",
    nonce ? `style-src 'nonce-${nonce}'` : "style-src 'none'",
    "connect-src 'self'",
    "form-action 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
  ];
  return {
    'Content-Type': contentType,
    'Content-Security-Policy': cspParts.join('; '),
    'Cache-Control': 'no-store, no-cache, must-revalidate, private',
    Pragma: 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
  };
}

function sendJson(
  res: http.ServerResponse,
  status: number,
  payload: Record<string, unknown>
): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, buildSecurityHeaders('application/json; charset=utf-8'));
  res.end(body);
}

function readBoundedJson(req: http.IncomingMessage): Promise<
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; status: number; message: string }
> {
  return new Promise((resolve) => {
    const ct = String(req.headers['content-type'] || '').toLowerCase();
    if (!ct.includes('application/json')) {
      resolve({ ok: false, status: 415, message: 'Content-Type must be application/json.' });
      return;
    }

    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;

    const finish = (
      result:
        | { ok: true; data: Record<string, unknown> }
        | { ok: false; status: number; message: string }
    ) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        req.destroy();
        finish({ ok: false, status: 413, message: 'Request body exceeds allowed size.' });
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          finish({ ok: false, status: 400, message: 'Invalid JSON request body.' });
          return;
        }
        finish({ ok: true, data: parsed as Record<string, unknown> });
      } catch {
        finish({ ok: false, status: 400, message: 'Request body must be valid JSON.' });
      }
    });

    req.on('error', () => {
      finish({ ok: false, status: 400, message: 'Unable to read request body.' });
    });
  });
}

function verifyLocalRequest(
  req: http.IncomingMessage,
  expectedHost: string,
  expectedOrigin: string,
  csrfToken: string
): boolean {
  if (req.headers.host !== expectedHost) return false;
  if (req.headers.origin !== expectedOrigin) return false;

  const supplied = String(req.headers[LOCAL_CSRF_HEADER] || '');
  const enc = new TextEncoder();
  return timingSafeEqualBytes(enc.encode(supplied), enc.encode(csrfToken));
}

function renderHtml(csrfToken: string, nonce: string): string {
  const iterationsLabel = DEFAULT_PBKDF2_ITERATIONS.toLocaleString('en-US');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>UVORA Admin V1 — Local Credential Generator</title>
  <style nonce="${nonce}">
    :root {
      color-scheme: light dark;
      --bg: #f6f8fa;
      --card: #ffffff;
      --text: #0f141e;
      --muted: #4b5563;
      --border: #d8dee6;
      --input-bg: #f8fafc;
      --accent: #0f766e;
      --accent-hover: #115e59;
      --accent-text: #ffffff;
      --warn-bg: #fef3c7;
      --warn-border: #d97706;
      --warn-text: #78350f;
      --err-bg: #fee2e2;
      --err-border: #b91c1c;
      --err-text: #7f1d1d;
      --ok-text: #0f766e;
      --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      --sans: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #090d14;
        --card: #101622;
        --text: #f1f5f9;
        --muted: #94a3b8;
        --border: rgba(255, 255, 255, 0.14);
        --input-bg: #0b111c;
        --accent: #14b8a6;
        --accent-hover: #2dd4bf;
        --accent-text: #042f2e;
        --warn-bg: rgba(217, 119, 6, 0.14);
        --warn-border: rgba(245, 158, 11, 0.55);
        --warn-text: #fde68a;
        --err-bg: rgba(185, 28, 28, 0.16);
        --err-border: rgba(248, 113, 113, 0.55);
        --err-text: #fecaca;
        --ok-text: #2dd4bf;
      }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: var(--sans);
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
      padding: 24px 16px 48px;
    }
    main {
      max-width: 760px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    header h1 {
      margin: 0 0 6px;
      font-size: 1.5rem;
      letter-spacing: -0.02em;
    }
    header p {
      margin: 0;
      color: var(--muted);
      font-size: 0.925rem;
    }
    .badge {
      display: inline-block;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--accent);
      margin-bottom: 6px;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 20px;
    }
    .card h2 {
      margin: 0 0 12px;
      font-size: 1.05rem;
    }
    .callout {
      border-radius: 8px;
      padding: 12px 14px;
      font-size: 0.875rem;
      border: 1px solid var(--warn-border);
      background: var(--warn-bg);
      color: var(--warn-text);
      margin-top: 12px;
    }
    .callout-err {
      border-color: var(--err-border);
      background: var(--err-bg);
      color: var(--err-text);
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 14px;
    }
    label {
      font-size: 0.85rem;
      font-weight: 600;
    }
    .hint {
      font-size: 0.78rem;
      color: var(--muted);
      margin: 0;
    }
    .input-row {
      display: flex;
      gap: 8px;
      align-items: stretch;
    }
    input[type="password"],
    input[type="text"],
    textarea {
      width: 100%;
      font-family: var(--sans);
      font-size: 0.95rem;
      padding: 10px 12px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--input-bg);
      color: var(--text);
      min-height: 44px;
    }
    .mono {
      font-family: var(--mono);
      font-size: 0.82rem;
      word-break: break-all;
    }
    textarea.mono {
      resize: none;
      min-height: 62px;
    }
    button {
      font-family: var(--sans);
      font-size: 0.85rem;
      font-weight: 600;
      padding: 0 14px;
      min-height: 44px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--card);
      color: var(--text);
      cursor: pointer;
      white-space: nowrap;
    }
    button:hover:not(:disabled) {
      filter: brightness(0.96);
    }
    button:focus-visible,
    input:focus-visible,
    textarea:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }
    button.primary {
      background: var(--accent);
      border-color: var(--accent);
      color: var(--accent-text);
    }
    button.primary:hover:not(:disabled) {
      background: var(--accent-hover);
      border-color: var(--accent-hover);
    }
    button:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }
    .check-row {
      display: flex;
      gap: 10px;
      align-items: flex-start;
      margin: 12px 0 6px;
    }
    .check-row input[type="checkbox"] {
      width: 18px;
      height: 18px;
      margin-top: 2px;
      accent-color: var(--accent);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 16px;
    }
    .hidden { display: none !important; }
    .output-item {
      border-top: 1px solid var(--border);
      padding-top: 14px;
      margin-top: 14px;
    }
    .output-item:first-of-type {
      border-top: 0;
      padding-top: 0;
      margin-top: 0;
    }
    .output-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
      flex-wrap: wrap;
    }
    .secret-name {
      font-family: var(--mono);
      font-size: 0.85rem;
      font-weight: 700;
    }
    .status-msg {
      font-size: 0.82rem;
      color: var(--ok-text);
      margin-left: 4px;
    }
    ol.steps {
      margin: 8px 0 0;
      padding-left: 20px;
      font-size: 0.875rem;
    }
    ol.steps li { margin-bottom: 8px; }
    code {
      font-family: var(--mono);
      font-size: 0.82rem;
      background: var(--input-bg);
      border: 1px solid var(--border);
      border-radius: 4px;
      padding: 1px 5px;
    }
    .specs {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 10px;
      margin-top: 10px;
      font-size: 0.82rem;
    }
    .spec-box {
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 10px 12px;
      background: var(--input-bg);
    }
    .spec-label { color: var(--muted); font-size: 0.75rem; }
    .spec-value { font-family: var(--mono); font-weight: 600; margin-top: 2px; }
    @media (max-width: 560px) {
      .input-row { flex-direction: column; }
    }
  </style>
</head>
<body>
  <main>
    <header>
      <div class="badge">Temporary Local Utility &bull; Loopback 127.0.0.1 Only</div>
      <h1>UVORA Admin V1 Credential Generator</h1>
      <p>
        Generates encrypted secret values locally using UVORA's existing
        <code>encodePasswordHash()</code> helper without changing the authentication algorithm.
        Nothing leaves this machine and nothing is written to disk, Git, logs, or browser storage.
      </p>
      <div class="specs">
        <div class="spec-box">
          <div class="spec-label">Password KDF</div>
          <div class="spec-value">PBKDF2-HMAC-SHA-256</div>
        </div>
        <div class="spec-box">
          <div class="spec-label">Iterations / Salt</div>
          <div class="spec-value">${iterationsLabel} / ${PBKDF2_SALT_BYTES}-byte CSPRNG</div>
        </div>
        <div class="spec-box">
          <div class="spec-label">Session Secret</div>
          <div class="spec-value">${SECRET_BYTES}-byte CSPRNG (256-bit)</div>
        </div>
      </div>
    </header>

    <section class="card" aria-labelledby="gen-heading">
      <h2 id="gen-heading">1. Choose Password &amp; Optional Pepper</h2>
      <form id="cred-form" autocomplete="off">
        <div class="field">
          <label for="pw">Administrator password</label>
          <div class="input-row">
            <input id="pw" type="password" autocomplete="new-password" minlength="${MIN_PASSWORD_LENGTH}" maxlength="${MAX_PASSWORD_LENGTH}" required />
            <button type="button" id="toggle-pw" aria-label="Show password">Show</button>
          </div>
          <p class="hint">Minimum ${MIN_PASSWORD_LENGTH} characters (strong unique passphrase recommended). Cleared immediately after hashing and never printed.</p>
        </div>

        <div class="field">
          <label for="pw-confirm">Confirm password</label>
          <div class="input-row">
            <input id="pw-confirm" type="password" autocomplete="new-password" minlength="${MIN_PASSWORD_LENGTH}" maxlength="${MAX_PASSWORD_LENGTH}" required />
            <button type="button" id="toggle-confirm" aria-label="Show confirmation password">Show</button>
          </div>
        </div>

        <div class="check-row">
          <input id="use-pepper" type="checkbox" />
          <div>
            <label for="use-pepper">Include optional <code>ADMIN_LOGIN_PEPPER</code></label>
            <p class="hint">Recommended defense-in-depth alongside Cloudflare Workers' 100,000 PBKDF2 iteration ceiling.</p>
          </div>
        </div>

        <div class="callout">
          <strong>Important order for pepper:</strong>
          <code>ADMIN_LOGIN_PEPPER</code> must be generated or entered <strong>before</strong> hashing the password.
          UVORA pre-hashes the password with HMAC-SHA-256 using the pepper before running PBKDF2.
          You must configure the <em>exact same</em> pepper in Cloudflare Pages Secrets alongside <code>ADMIN_PASSWORD_HASH</code>;
          adding, changing, or removing it later will cause every login attempt to fail until you re-hash the password.
        </div>

        <div id="pepper-box" class="field hidden" style="margin-top:14px;">
          <label for="pepper-input">ADMIN_LOGIN_PEPPER (optional existing value, or leave blank to generate a new 32-byte value)</label>
          <div class="input-row">
            <input id="pepper-input" class="mono" type="password" autocomplete="off" placeholder="Leave blank to auto-generate 32 random bytes" />
            <button type="button" id="gen-pepper-btn">Generate</button>
            <button type="button" id="toggle-pepper-in">Show</button>
          </div>
        </div>

        <div id="form-error" class="callout callout-err hidden" role="alert"></div>

        <div class="actions">
          <button type="submit" id="submit-btn" class="primary">Generate credentials locally</button>
          <button type="button" id="shutdown-top-btn">Shut down utility</button>
        </div>
      </form>
    </section>

    <section id="output-card" class="card hidden" aria-labelledby="out-heading" aria-live="polite">
      <h2 id="out-heading">2. Generated Values (Local Memory Only)</h2>
      <p class="hint" style="margin-bottom:14px;">
        Your plaintext password was NOT printed, logged, or returned.
        Copy each value individually into Cloudflare Pages Secrets, then click <strong>Clear values</strong> and <strong>Shut down utility</strong>.
      </p>

      <div class="output-item">
        <div class="output-head">
          <span class="secret-name">ADMIN_PASSWORD_HASH</span>
          <span class="hint">100,000 PBKDF2 iterations &bull; 16-byte random salt</span>
        </div>
        <div class="input-row">
          <input id="out-hash" class="mono" type="password" readonly />
          <button type="button" data-toggle-target="out-hash">Show</button>
          <button type="button" data-copy-target="out-hash" class="primary">Copy</button>
        </div>
        <span id="status-out-hash" class="status-msg" role="status"></span>
      </div>

      <div class="output-item">
        <div class="output-head">
          <span class="secret-name">ADMIN_SESSION_SECRET</span>
          <span class="hint">32 random bytes (base64url) &bull; HMAC key for login throttle IP hashes</span>
        </div>
        <div class="input-row">
          <input id="out-session" class="mono" type="password" readonly />
          <button type="button" data-toggle-target="out-session">Show</button>
          <button type="button" data-copy-target="out-session" class="primary">Copy</button>
        </div>
        <span id="status-out-session" class="status-msg" role="status"></span>
      </div>

      <div id="out-pepper-wrap" class="output-item hidden">
        <div class="output-head">
          <span class="secret-name">ADMIN_LOGIN_PEPPER</span>
          <span class="hint">Must match the exact pepper used above when hashing</span>
        </div>
        <div class="input-row">
          <input id="out-pepper" class="mono" type="password" readonly />
          <button type="button" data-toggle-target="out-pepper">Show</button>
          <button type="button" data-copy-target="out-pepper" class="primary">Copy</button>
        </div>
        <span id="status-out-pepper" class="status-msg" role="status"></span>
      </div>

      <div class="actions">
        <button type="button" id="clear-btn">Clear displayed values</button>
        <button type="button" id="shutdown-btn">Shut down utility</button>
      </div>
    </section>

    <section class="card" aria-labelledby="cf-heading">
      <h2 id="cf-heading">3. Configure Cloudflare Pages Production Secrets</h2>
      <ol class="steps">
        <li>Open <strong>Cloudflare Dashboard &rarr; Workers &amp; Pages &rarr; your UVORA Pages project &rarr; Settings &rarr; Variables and Secrets</strong>.</li>
        <li>Under <strong>Production</strong> (and separately under <strong>Preview</strong> if testing a preview D1 database), add each value as an <strong>Encrypted Secret</strong> (never Plaintext):
          <code>ADMIN_PASSWORD_HASH</code>, <code>ADMIN_SESSION_SECRET</code>, and <code>ADMIN_LOGIN_PEPPER</code> (only if enabled above).
        </li>
        <li>Ensure your D1 database is bound as <code>UVORA_DB</code> and <code>migrations/0001_admin_v1.sql</code> has been applied.</li>
        <li>If you are <strong>rotating</strong> an existing password hash or pepper, invalidate active sessions in D1:<br /><code>DELETE FROM admin_sessions;</code></li>
        <li>Trigger a new deployment (or save &amp; redeploy) so Cloudflare Pages Functions receive the updated secret bindings.</li>
        <li>Clear your clipboard after pasting, shut down this utility, and delete the temporary script:<br /><code>rm scripts/generate-admin-credentials.ts</code></li>
      </ol>
    </section>

    <div id="shutdown-banner" class="callout hidden" role="status"></div>
  </main>

  <script nonce="${nonce}">
    (() => {
      const TOKEN = ${JSON.stringify(csrfToken)};
      const form = document.getElementById('cred-form');
      const pwInput = document.getElementById('pw');
      const confirmInput = document.getElementById('pw-confirm');
      const usePepper = document.getElementById('use-pepper');
      const pepperBox = document.getElementById('pepper-box');
      const pepperInput = document.getElementById('pepper-input');
      const formError = document.getElementById('form-error');
      const submitBtn = document.getElementById('submit-btn');
      const outputCard = document.getElementById('output-card');
      const outHash = document.getElementById('out-hash');
      const outSession = document.getElementById('out-session');
      const outPepperWrap = document.getElementById('out-pepper-wrap');
      const outPepper = document.getElementById('out-pepper');
      const shutdownBanner = document.getElementById('shutdown-banner');

      function showError(msg) {
        formError.textContent = msg;
        formError.classList.remove('hidden');
      }
      function clearError() {
        formError.textContent = '';
        formError.classList.add('hidden');
      }
      function toggleVisibility(inputEl, btnEl) {
        const show = inputEl.type === 'password';
        inputEl.type = show ? 'text' : 'password';
        btnEl.textContent = show ? 'Hide' : 'Show';
      }

      document.getElementById('toggle-pw').addEventListener('click', (e) => toggleVisibility(pwInput, e.currentTarget));
      document.getElementById('toggle-confirm').addEventListener('click', (e) => toggleVisibility(confirmInput, e.currentTarget));
      document.getElementById('toggle-pepper-in').addEventListener('click', (e) => toggleVisibility(pepperInput, e.currentTarget));

      usePepper.addEventListener('change', () => {
        pepperBox.classList.toggle('hidden', !usePepper.checked);
        if (!usePepper.checked) pepperInput.value = '';
      });

      document.getElementById('gen-pepper-btn').addEventListener('click', async () => {
        clearError();
        try {
          const res = await fetch('/api/local/random-secret', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-UVORA-LOCAL-TOKEN': TOKEN },
            body: JSON.stringify({ purpose: 'pepper' }),
            cache: 'no-store',
          });
          const body = await res.json();
          if (!res.ok || !body.value) {
            showError(body.message || 'Could not generate random pepper.');
            return;
          }
          pepperInput.value = body.value;
          pepperInput.type = 'password';
          document.getElementById('toggle-pepper-in').textContent = 'Show';
        } catch {
          showError('Local utility is unreachable. Confirm the terminal process is still running.');
        }
      });

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearError();

        const password = pwInput.value;
        const confirm = confirmInput.value;
        if (password.length < ${MIN_PASSWORD_LENGTH}) {
          showError('Password must be at least ${MIN_PASSWORD_LENGTH} characters.');
          return;
        }
        if (password.length > ${MAX_PASSWORD_LENGTH}) {
          showError('Password must be ${MAX_PASSWORD_LENGTH} characters or fewer.');
          return;
        }
        if (password !== confirm) {
          showError('Passwords do not match.');
          return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Hashing locally...';
        try {
          const res = await fetch('/api/local/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-UVORA-LOCAL-TOKEN': TOKEN },
            body: JSON.stringify({
              password,
              usePepper: usePepper.checked,
              pepper: usePepper.checked ? pepperInput.value : '',
            }),
            cache: 'no-store',
          });
          const body = await res.json();
          if (!res.ok || !body.ok) {
            showError(body.message || 'Credential generation failed.');
            return;
          }

          // Clear plaintext password fields from the DOM immediately.
          pwInput.value = '';
          confirmInput.value = '';
          pepperInput.value = '';

          outHash.value = body.passwordHash;
          outHash.type = 'password';
          outSession.value = body.sessionSecret;
          outSession.type = 'password';

          if (body.loginPepper) {
            outPepper.value = body.loginPepper;
            outPepper.type = 'password';
            outPepperWrap.classList.remove('hidden');
          } else {
            outPepper.value = '';
            outPepperWrap.classList.add('hidden');
          }

          document.querySelectorAll('[data-toggle-target]').forEach((btn) => { btn.textContent = 'Show'; });
          document.querySelectorAll('.status-msg').forEach((el) => { el.textContent = ''; });
          outputCard.classList.remove('hidden');
          outputCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } catch {
          showError('Local utility is unreachable. Confirm the terminal process is still running.');
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Generate credentials locally';
        }
      });

      document.querySelectorAll('[data-toggle-target]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = document.getElementById(btn.getAttribute('data-toggle-target'));
          if (target) toggleVisibility(target, btn);
        });
      });

      async function copyValue(targetId) {
        const input = document.getElementById(targetId);
        const status = document.getElementById('status-' + targetId);
        if (!input || !input.value) return;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(input.value);
          } else {
            const temp = document.createElement('textarea');
            temp.value = input.value;
            temp.setAttribute('readonly', '');
            temp.style.position = 'fixed';
            temp.style.opacity = '0';
            document.body.appendChild(temp);
            temp.select();
            document.execCommand('copy');
            document.body.removeChild(temp);
          }
          if (status) {
            status.textContent = 'Copied to clipboard. Remember to clear your clipboard after pasting.';
            setTimeout(() => { if (status.textContent.startsWith('Copied')) status.textContent = ''; }, 5000);
          }
        } catch {
          if (status) status.textContent = 'Copy blocked by browser. Click Show and copy manually.';
        }
      }

      document.querySelectorAll('[data-copy-target]').forEach((btn) => {
        btn.addEventListener('click', () => copyValue(btn.getAttribute('data-copy-target')));
      });

      function clearDisplayed() {
        pwInput.value = '';
        confirmInput.value = '';
        pepperInput.value = '';
        outHash.value = '';
        outSession.value = '';
        outPepper.value = '';
        outPepperWrap.classList.add('hidden');
        outputCard.classList.add('hidden');
        document.querySelectorAll('.status-msg').forEach((el) => { el.textContent = ''; });
      }

      document.getElementById('clear-btn').addEventListener('click', clearDisplayed);

      async function shutdown() {
        clearDisplayed();
        try {
          await fetch('/api/local/shutdown', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-UVORA-LOCAL-TOKEN': TOKEN },
            body: JSON.stringify({ confirm: true }),
            cache: 'no-store',
          });
        } catch {
          // Process may already have closed the socket.
        }
        shutdownBanner.textContent = 'Local utility stopped and displayed values cleared. You may close this tab and delete scripts/generate-admin-credentials.ts.';
        shutdownBanner.classList.remove('hidden');
        submitBtn.disabled = true;
      }

      document.getElementById('shutdown-btn').addEventListener('click', shutdown);
      document.getElementById('shutdown-top-btn').addEventListener('click', shutdown);
    })();
  </script>
</body>
</html>`;
}

async function main(): Promise<void> {
  if (process.argv.length > 2) {
    console.error('Refusing CLI arguments. Run without arguments so secrets never enter shell history.');
    process.exit(1);
  }

  const csrfToken = generateRandomSecretBase64Url(SECRET_BYTES);
  let expectedHost = '';
  let expectedOrigin = '';

  const server = http.createServer(async (req, res) => {
    const method = (req.method || 'GET').toUpperCase();
    const pathname = (req.url || '/').split('?')[0];

    if (req.headers.host !== expectedHost) {
      sendJson(res, 403, { ok: false, message: 'Forbidden host.' });
      return;
    }

    if (method === 'GET' && pathname === '/') {
      const nonce = generateRandomSecretBase64Url(16);
      const html = renderHtml(csrfToken, nonce);
      res.writeHead(200, buildSecurityHeaders('text/html; charset=utf-8', nonce));
      res.end(html);
      return;
    }

    if (method !== 'POST') {
      sendJson(res, 405, { ok: false, message: 'Method not allowed.' });
      return;
    }

    if (!verifyLocalRequest(req, expectedHost, expectedOrigin, csrfToken)) {
      sendJson(res, 403, { ok: false, message: 'Invalid local request origin or token.' });
      return;
    }

    if (pathname === '/api/local/random-secret') {
      const body = await readBoundedJson(req);
      if (!body.ok) {
        sendJson(res, body.status, { ok: false, message: body.message });
        return;
      }
      sendJson(res, 200, { ok: true, value: generateRandomSecretBase64Url(SECRET_BYTES) });
      return;
    }

    if (pathname === '/api/local/generate') {
      const body = await readBoundedJson(req);
      if (!body.ok) {
        sendJson(res, body.status, { ok: false, message: body.message });
        return;
      }

      const password = typeof body.data.password === 'string' ? body.data.password : '';
      const usePepper = body.data.usePepper === true;
      const suppliedPepper = typeof body.data.pepper === 'string' ? body.data.pepper.trim() : '';

      if (password.length < MIN_PASSWORD_LENGTH) {
        sendJson(res, 422, { ok: false, message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` });
        return;
      }
      if (password.length > MAX_PASSWORD_LENGTH) {
        sendJson(res, 422, { ok: false, message: `Password must be ${MAX_PASSWORD_LENGTH} characters or fewer.` });
        return;
      }

      // If pepper is enabled and blank, generate a fresh 32-byte random pepper BEFORE hashing.
      const effectivePepper = usePepper
        ? suppliedPepper || generateRandomSecretBase64Url(SECRET_BYTES)
        : undefined;

      try {
        const passwordHash = await encodePasswordHash(password, {
          iterations: DEFAULT_PBKDF2_ITERATIONS,
          pepper: effectivePepper,
        });
        const sessionSecret = generateRandomSecretBase64Url(SECRET_BYTES);

        // Plaintext password is never echoed, logged, persisted, or returned.
        sendJson(res, 200, {
          ok: true,
          passwordHash,
          sessionSecret,
          ...(effectivePepper ? { loginPepper: effectivePepper } : {}),
        });
      } catch {
        sendJson(res, 500, { ok: false, message: 'Failed to derive password hash locally.' });
      }
      return;
    }

    if (pathname === '/api/local/shutdown') {
      sendJson(res, 200, { ok: true });
      setTimeout(() => {
        server.close(() => process.exit(0));
      }, 100);
      return;
    }

    sendJson(res, 404, { ok: false, message: 'Not found.' });
  });

  server.listen(0, '127.0.0.1', () => {
    const addr = server.address() as AddressInfo;
    expectedHost = `127.0.0.1:${addr.port}`;
    expectedOrigin = `http://${expectedHost}`;
    console.log('\nUVORA Admin V1 — Temporary Local Credential Generator');
    console.log(`Open locally in your browser: ${expectedOrigin}/`);
    console.log('Bound to 127.0.0.1 only. No secrets are printed to this terminal or saved to disk.');
    console.log('Click "Shut down utility" in the browser or press Ctrl+C when finished.\n');
  });

  const stop = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : 'Unable to start local credential generator.');
  process.exit(1);
});
