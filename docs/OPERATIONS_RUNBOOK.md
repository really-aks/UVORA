# UVORA Internal Operations & Incident Response Runbook

**Scope:** Internal operator reference only. Do not expose this document or any secrets publicly.  
**Current production architecture:** Cloudflare Pages (`uvora`, `https://uvora.pages.dev`) + Cloudflare Pages Functions (`/api/*`) + Cloudflare D1 (`uvora-admin`, Production only).  
**Safety posture:** Automatic retention deletion is **disabled**. `workers/retention-cleanup` has **no Cron Trigger** and **no Production D1 binding**.

---

## 1. Production Health Checks

Run read-only checks periodically and after every deployment:

1. **Public site & headers**
   - Confirm `https://uvora.pages.dev/` returns `200`, `http://` redirects `301` to `https://`.
   - Confirm `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `X-Frame-Options` are present.
   - Verify `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, `/sw.js`, and `/third-party-notices.txt` return `200`.
2. **API security & route hygiene**
   - `GET /api/contact` and `GET /api/feedback` → `405` (`Cache-Control: no-store`).
   - `GET /api/admin/session` → `200 {"ok":true,"authenticated":false}`.
   - Unauthenticated `GET` to `/api/admin/submissions`, `/api/admin/retention/summary`, `/api/admin/retention/candidates`, `/api/admin/retention/runs`, `/api/admin/retention/deletions`, and `/api/admin/retention/governance-events` → `401` with `Cache-Control: no-store, private` and `X-Robots-Tag: noindex, nofollow`.
   - Unknown path such as `GET /api/does-not-exist` → JSON `404` (`no-store, private`, `noindex, nofollow`), never SPA HTML.
3. **Preview isolation**
   - In Cloudflare Pages → **Settings → Bindings / Variables and Secrets**, verify **Preview** has **no** `UVORA_DB` binding and **no** Production secrets.
4. **D1 read-only check** (via Cloudflare D1 Console or authenticated Wrangler):
   ```sql
   SELECT COUNT(*) AS submissions,
          SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS new_count,
          SUM(CASE WHEN legal_hold = 1 THEN 1 ELSE 0 END) AS held_count,
          SUM(CASE WHEN notification_status = 'failed' THEN 1 ELSE 0 END) AS failed_emails
   FROM submissions;
   SELECT COUNT(*) AS deletion_events FROM deletion_events;
   SELECT COUNT(*) AS governance_events FROM governance_events;
   SELECT COUNT(*) AS cleanup_runs FROM cleanup_runs;
   SELECT COUNT(*) AS active_locks FROM retention_locks;
   ```
5. **Admin dashboard review**
   - Check `/admin` → Inbox for new submissions and any **Email failed** banner.
   - Check `/admin` → **Retention** for legal-hold, deletion audit, and session stats.

---

## 2. D1 Outage Response

**Expected safe behavior:** When `UVORA_DB` is unavailable or unbound, `POST /api/contact` and `POST /api/feedback` fail closed with HTTP `503 STORAGE_UNAVAILABLE` **before** reading request bodies. There is no email-only or in-memory fallback. Visitor drafts stay intact in the browser for local `Copy Draft` / `Download .txt`.

**Steps:**
1. Check Cloudflare Status (`https://www.cloudflarestatus.com`) and the Pages Functions logs in Cloudflare Dashboard.
2. Verify the `[env.production.d1_databases]` binding (`UVORA_DB` → `uvora-admin`) has not been accidentally removed or renamed in Cloudflare Pages settings.
3. Confirm whether the outage is transient or tied to a recent deployment (see Section 8 for rollback).
4. **Do not** temporarily wire Preview to Production D1 or bypass the fail-closed check with email-only delivery.
5. After recovery, verify `GET /api/admin/session` returns `200`, sign in to `/admin`, and confirm `submissions` counts load normally.

---

## 3. Admin Credential Rotation

Rotate secrets in Cloudflare Pages → **Settings → Variables and Secrets → Production** only (never store secrets in git or Preview):

- `ADMIN_PASSWORD_HASH` (PBKDF2-HMAC-SHA-256, `100,000` iterations, generated locally with `scripts/hash-admin-password.ts` or `scripts/generate-admin-credentials.ts`).
- `ADMIN_LOGIN_PEPPER` (optional HMAC pre-hash secret — **changing it invalidates existing `ADMIN_PASSWORD_HASH`**, so rotate hash and pepper together).
- `ADMIN_SESSION_SECRET` (minimum 32 random characters; rotating it invalidates existing throttle-key HMACs).

**Procedure:**
1. Generate fresh values offline/locally without printing them into logs, issues, or chat.
2. Update the encrypted secret(s) in Cloudflare Pages Production settings.
3. Trigger a fresh Production deployment so Pages Functions pick up the new secrets.
4. Immediately sign in to `/admin` with the new password and click **Retention → Session security → Sign out all devices** (or call `POST /api/admin/sessions/revoke-all`) to invalidate all prior sessions.
5. Sign in once more and verify normal Inbox and Retention reads.

---

## 4. Email Provider & DNS Verification

Optional notifications use Resend or Brevo (`EMAIL_PROVIDER`, `RESEND_API_KEY` or `BREVO_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_RECIPIENT_EMAIL`).

**Important honesty invariant:** `notification_status = 'accepted'` means only that the email API returned HTTP `2xx`. It **does not** guarantee inbox placement.

**Checklist:**
1. Verify domain DNS records at the registrar / Cloudflare DNS:
   - **SPF** TXT record authorizes the chosen provider only.
   - **DKIM** records verified as active inside the provider dashboard.
   - **DMARC** TXT record (`_dmarc.<domain>`) configured (start with `p=none; rua=...` and tighten once verified).
2. Confirm the provider dashboard shows no suspended account, exhausted quota, or unverified sender domain.
3. **Handling `notification_status = 'failed'`:**
   - All failed-notification submissions remain **safely saved in D1**.
   - Filter them in `/admin` using the **Email failed** filter or banner.
   - **Blind automated/in-app retry is intentionally disabled** because the current adapter does not attach provider idempotency keys or persist `provider_message_id` in D1. Inspect provider logs first to confirm the original request did not actually queue before replying manually from your mailbox.
4. Never enter live API keys into Preview or client-side (`VITE_*`) environment variables.

---

## 5. Privacy & Copyright Request Handling

Categories `privacy_request` and `copyright_content` are automatically placed on legal hold (`legal_hold = 1`) and hard-blocked from deletion in both application code and SQL (`409 RECORD_PROTECTED`).

**Procedure:**
1. Review incoming requests promptly inside `/admin` (filter by Contact / category).
2. Verify requester identity and scope before disclosing or acting on personal data.
3. Record internal status updates and non-PII operational notes only in private notes (avoid duplicating extra personal data).
4. Place or keep explicit legal holds with **non-PII** reasons (example: `Active copyright enquiry under review`). Hold reasons are written to `governance_events`.
5. **Manual deletion & 28-day minimum retention guard:** Standard manual deletion via `DELETE /api/admin/submissions/:id` enforces a **28-day minimum post-resolution retention period** (`retention_anchor_at + 28 days <= now`) atomically in SQL (`409 RETENTION_WINDOW_ACTIVE`). No exceptions (`erasure_request`, `spam_or_duplicate`, `test_data_cleanup`) bypass this floor — if a legally binding early erasure request arrives before day 28, escalate to the owner (and counsel, if required) before taking any out-of-band action. After day 28 (when unheld and unprotected), confirm exact ID and check `/admin → Retention → Deletion audit log` for the non-PII `deletion_events` row.
6. **Erasure requests targeting a protected-category record itself (`privacy_request` / `copyright_content`):** Automated/UI deletion is intentionally blocked. Once legal obligations and retention review are complete, obtain explicit owner approval before any controlled manual D1 procedure, and document non-PII evidence externally.
7. Check whether inbound emails to `uvora.contact@gmail.com`, optional outbound provider notifications, or manual exports also contain a copy that must be removed separately.

---

## 6. Session Compromise Response

If an admin device, cookie, or password may be compromised:

1. From any trusted session, open `/admin → Retention → Session security` and confirm **Sign out all devices** (`POST /api/admin/sessions/revoke-all`). Every active session in `admin_sessions` is marked revoked immediately.
2. **If no trusted session is available:** Run directly in Production D1 Console (owner-approved emergency action):
   ```sql
   UPDATE admin_sessions SET revoked_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
   WHERE revoked_at IS NULL;
   ```
3. Rotate `ADMIN_PASSWORD_HASH`, `ADMIN_LOGIN_PEPPER` (if used), and `ADMIN_SESSION_SECRET` (Section 3), then redeploy Pages.
4. Inspect `/admin → Retention → Deletion audit log` and **Legal-hold audit log** for any unexpected `admin_manual` entries during the exposure window.
5. Check `admin_login_attempts` row count and Cloudflare Analytics/logs for abnormal request spikes against `/api/admin/*`.

---

## 7. WAF, Anti-Abuse & Free Cloudflare Protections

**Current protections already active in code (zero extra cost):**
- Same-origin checks, JSON content-type enforcement, `16 KB` body cap (`2 KB` on login), honeypot field, and duplicate-submit idempotency keys on `/api/contact` and `/api/feedback`.
- D1-backed per-IP login throttling on `/api/admin/login` (5 failed attempts per 15-minute window → temporary 15-minute lock).
- Per-isolate in-memory rate limiting on `/api/contact` and `/api/feedback` (5 requests per 10-minute window per isolate).

**Honest limitations:**
- Per-isolate RAM rate limits do **not** share state across Cloudflare edge POPs or cold restarts. Distributed floods can exceed the per-isolate threshold.
- **Turnstile is intentionally NOT enabled.** Although server-side `TURNSTILE_SECRET_KEY` verification exists in `functions/lib/submission.ts`, the frontend forms do **not** render a Turnstile widget and `public/_headers` CSP does **not** allow `https://challenges.cloudflare.com` in `script-src` or `frame-src`. Setting `TURNSTILE_SECRET_KEY` alone will cause **100% submission failure (`403 TURNSTILE_FAILED`)**.
- Do not assume paid WAF features are available. On the **Cloudflare Free plan**, verify what is actually offered in your account dashboard:
  - Standard DDoS mitigation (enabled by default).
  - Up to the Free-plan quota for **WAF Custom Rules** and **Rate Limiting Rules** (if attached to a Cloudflare-proxied custom domain — note that bare `*.pages.dev` zones may have fewer zone-level WAF controls than a custom domain).
  - **Bot Fight Mode** (only if it does not interfere with legitimate API requests).

**Before ever enabling Turnstile:** Ship the frontend widget, add `https://challenges.cloudflare.com` to CSP `script-src` and `frame-src`, verify end-to-end on a Preview host, and only then configure `TURNSTILE_SECRET_KEY`.

---

## 8. Safe Deployment & Rollback Procedures

**Deployment:**
1. Run all local verification scripts (`validate-content`, `typecheck`, `lint`, `npm test`, `verify-phase5`, `verify-d1-isolation`, `verify-admin-security`, `verify-admin-submissions`, `verify-admin-retention-ui`, `verify-retention-lifecycle`, `verify-retention-worker`).
2. Confirm clean `npm run build` output.
3. Sync/commit/push to `main` only after explicit owner approval.
4. In Cloudflare Pages → **Deployments**, confirm the latest Production deployment shows the expected commit SHA and **Success** status.
5. Run Section 1 read-only health checks and verify live asset chunk hashes match the built release.

**Rollback (application code only):**
1. Open Cloudflare Pages → **Deployments**.
2. Locate the previous known-good Production deployment and select **Rollback to this deployment**.
3. Re-run Section 1 health checks to verify live responses and headers.
4. Note: Rollbacks do **not** reverse D1 schema changes or delete stored data. All current migrations (`0001` and `0002`) are additive.

**Database migrations caution:**
- Production `uvora-admin` historically had `0001` and `0002` applied directly without a `d1_migrations` tracking table.
- **Never** run `npx wrangler d1 migrations apply --remote` blindly against Production until `d1_migrations` state is explicitly reconciled with owner approval.
- Keep `workers/retention-cleanup` strictly dry-run with **no Cron** and **no Production D1 binding** unless fixed automated retention schedules are explicitly approved and configured in the future.
