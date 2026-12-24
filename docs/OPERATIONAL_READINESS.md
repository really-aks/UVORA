# UVORA — Operational Readiness Runbook (Christmas Launch Sprint · Stage 2)

> **Scope:** Operational status of `really-aks/UVORA` (`main`, production URL `https://uvora.pages.dev`) as of **2026-12-23**. Every statement reflects the actual codebase and verified checks — planned or manual Cloudflare actions are labelled explicitly and never presented as active or verified remotely.

Companion documents:
- [`docs/PRIVACY_DATA_FLOW.md`](./PRIVACY_DATA_FLOW.md) — code-verified data-flow, storage, analytics, and service-worker inventory.
- [`docs/LEGAL_INFORMATION_REGISTER.md`](./LEGAL_INFORMATION_REGISTER.md) — page-by-page legal audit, explicit operator placeholders, and counsel-review register.
- [`docs/EMAIL_SETUP.md`](./EMAIL_SETUP.md) — Cloudflare Pages + Resend setup steps and safe secret-entry checklist.
- [`docs/LAUNCH_CHECKLIST.md`](./LAUNCH_CHECKLIST.md) — manual accessibility test guides and classified public-launch checklist.

---

## 1. Current Operational Status Matrix

| Area | Status | Notes |
| :--- | :--- | :--- |
| Static hosting & TLS (`https://uvora.pages.dev`) | **COMPLETE** | Live `HTTP/2 200`, HSTS, strict CSP, `nosniff`, `SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`. |
| Browser-local File & Document Studio (17 tools) | **COMPLETE** | Verified locally and live (`360×800`, `0` console errors, `0` non-GET requests). |
| Accessibility remediation (`P53-01`–`P53-07`) | **COMPLETE** (automated) | Deployed and verified live in Phase 5.3.6; manual screen-reader/device tests remain **PENDING MANUAL TEST**. |
| Cloudflare Web Analytics | **COMPLETE** | Automatic Cloudflare Pages injection enabled; live `POST https://cloudflareinsights.com/cdn-cgi/rum => [204]`, `0` CSP errors. |
| Custom in-app event telemetry | **COMPLETE** (disabled) | `src/lib/analytics/uvoraAnalytics.ts` has no registered transport; emits zero network calls in V1.0. |
| Contact & Feedback API routes (`/api/contact`, `/api/feedback`) | **IMPLEMENTED, MANDATORY D1 STORAGE (`UVORA_DB`)** | Store-first Cloudflare D1 (`UVORA_DB` -> `uvora-admin`, Production only) integration is required; email notification is optional once D1 storage succeeds. Legacy email-only and RAM-idempotency fallbacks were removed in Stage 4.1A: whenever `UVORA_DB` is unbound (including Preview) or unavailable, both endpoints return HTTP `503 STORAGE_UNAVAILABLE` before reading the request body. |
| UVORA Admin V1 (`/admin`, `/api/admin/*`, `migrations/0001_admin_v1.sql`) | **IMPLEMENTED, AWAITING D1 & SECRETS** | Password-only single-admin inbox with Web Crypto PBKDF2-HMAC-SHA-256 (`100,000` iterations — Cloudflare Workers runtime ceiling), `__Host-` `HttpOnly; Secure; SameSite=Strict` cookie sessions in D1, HMAC-hashed login throttling, CSRF/Origin checks, `no-store` headers, and private notes. Remote D1 DB creation, migration apply, and secret entry require explicit owner action. |
| Stage 4.1B + Stage 2 Legal Retention Guard (`migrations/0002_retention_and_deletion.sql`, `DELETE /api/admin/submissions/:id`, `PATCH /api/admin/submissions/:id/hold`, `GET /api/admin/retention/*`) | **IMPLEMENTED (28-DAY MIN GUARD)** | Additive schema adding `archived_at`, `reopened_at`, `retention_anchor_at`, legal-hold fields, `retention_locks`, `cleanup_runs`, and non-PII `deletion_events`/`governance_events` audit tables. Protected categories (`privacy_request`, `copyright_content`) and held records return `409 RECORD_PROTECTED`. **Manual deletion enforces a mandatory 28-day minimum after `retention_anchor_at` atomically in SQL (`409 RETENTION_WINDOW_ACTIVE`)** with no unapproved exceptions (`erasure_request`, `spam_or_duplicate`, `test_data_cleanup`). No bulk-delete endpoint and **no Cron Trigger / automatic deletion enabled**. |
| Stage 4.1B-4 + 4.1B-5 Admin Retention UI & Dry-Run Worker (`/admin` Retention tab, `workers/retention-cleanup/`) | **IMPLEMENTED (DRY-RUN ONLY)** | Shows Retention overview, minimal non-PII candidates with 28-day minimum eligibility dates, legal-hold/release dialogs, exact-ID individual deletion dialogs (blocked on held, protected, active, unanchored, or `<28d` records), and audit/cleanup history inside `/admin`. Standalone Worker under `workers/retention-cleanup/` remains dry-run only with zero live-deletion SQL, zero Cron Triggers, and zero Production D1 bindings. Automatic deletion is **disabled**. |
| Sender domain & verified `From:` address | **OPTIONAL (NOT REQUIRED FOR ₹0 LAUNCH)** | Separate from public inbound email (`uvora.contact@gmail.com`). Required only if optional outbound Resend/Brevo server notifications are desired later. |
| Cloudflare Turnstile bot protection | **IMPLEMENTED (SERVER ONLY), NOT ENABLED** | Do **not** set `TURNSTILE_SECRET_KEY` without also adding a frontend Turnstile widget and CSP `challenges.cloudflare.com` rules (otherwise all form POSTs return `403 TURNSTILE_FAILED`). |
| Operator identity, contact email, jurisdiction & legal review | **IMPLEMENTED LOCALLY — ACCEPTED (2026-12-24)** | Public identity set to `UVORA`, public contact email `uvora.contact@gmail.com`, India law & Chennai jurisdiction published locally across `/terms`, `/privacy`, `/copyright`. Independent legal reviewer acceptance recorded December 24, 2026 per owner confirmation (reviewer identity, credentials, and signed opinion not recorded in repo); see `docs/LEGAL_INFORMATION_REGISTER.md`. Pending sync/deploy. |
| Physical-device & screen-reader testing | **PENDING MANUAL TEST** | Android Chrome + TalkBack, iPhone Safari + VoiceOver, Desktop NVDA/VoiceOver. |
| Cloudflare Pages dashboard SHA check | **USER INPUT REQUIRED** | Confirm latest production deploy explicitly matches the approved GitHub `main` commit after owner sync. |

---

## 2. Contact & Feedback Email Delivery Architecture

### Provider Comparison (for Cloudflare Pages Functions → Operator Inbox)

| Option | Free Tier (verify current limits before signup) | Outbound from Pages Functions? | Custom Domain Required? | Verdict |
| :--- | :--- | :--- | :--- | :--- |
| **Resend** (`https://api.resend.com/emails`) | Free tier available with daily/monthly caps | **Yes** (HTTPS `fetch()`) | **Yes** (DNS SPF/DKIM/DMARC required for verified sender) | **Selected provider** (adapter implemented) |
| **Brevo** (`https://api.brevo.com/v3/smtp/email`) | Free tier available with daily cap | **Yes** (HTTPS `fetch()`) | Strongly recommended for Gmail deliverability | **Implemented alternative adapter** |
| **Cloudflare Email Routing** | Free | **No** (inbound forwarding only) | Yes | Inbound only; cannot send form submissions |
| **Gmail SMTP (`smtp.gmail.com`)** | Free | **Poor fit** (Workers/Pages Functions lack raw-TCP SMTP ergonomics; app password risk) | No | Not used |

> **Honest limitation:** Neither Resend nor Brevo allows sending `From:` an arbitrary `@gmail.com` address reliably. Email notifications are currently optional (and disabled in Production): missing email configuration does **not** block D1 storage. When `UVORA_DB` is unbound (including Preview) or unavailable, `/api/contact` and `/api/feedback` return **HTTP `503` (`STORAGE_UNAVAILABLE`)** before reading the request body and preserve the user's draft locally for **Copy Draft** or **Download .txt**. If `UVORA_DB` saves the submission and an optional email notification fails, the endpoints return **HTTP `200`** with `stored: true` and `notificationStatus: 'failed'`. On static/local hosts (such as Google AI Studio preview or Vite dev), Cloudflare Pages Functions are not reachable and the UI falls back to Copy Draft / Download `.txt`.

### Security Controls Verified in `functions/`

- **Zero hardcoded secrets & zero `console.*` logging** anywhere in `functions/`.
- **Origin check (`checkAllowedOrigin`)**: allows same-origin (or explicit `ALLOWED_ORIGINS` entries); rejects cross-origin `POST`/`OPTIONS` with `403`. No wildcard CORS (`*`).
- **Payload bounds (`readBoundedJson`)**: requires `application/json` (`415`), enforces 16 KB hard limit (`413`), rejects malformed JSON (`400`).
- **Input validation & sanitization**: strict allowlists for categories and route paths, CRLF stripping on email subjects/headers, plain-text email only (no HTML rendering), `maxLength` bounds.
- **Honeypot (`website`)**: rejects non-empty submissions with `400 SPAM_DETECTED`.
- **Rate limiting (`checkRateLimit`)**: `5` requests / `10` min per HMAC/SHA-256-hashed IP prefix on `/api/contact` and `/api/feedback` (**in-memory per Worker isolate only** — resets on cold start and varies across edge PoPs; does **not** provide globally distributed rate limiting). Admin login throttling uses D1 (`admin_login_attempts`, 5 failures / 15 min temporary lockout). **Manual Cloudflare WAF recommendation (not configured):** add edge WAF Rate Limiting Rules for `POST /api/contact`, `POST /api/feedback`, and `POST /api/admin/login` inside the Cloudflare Dashboard.
- **Idempotency (`lookupIdempotencyKey`)**: `5` min TTL in-memory per isolate (supplemented by D1 `idempotency_key_hash UNIQUE` constraint) to avoid accidental double-sends.
- **Fail-closed `503 STORAGE_UNAVAILABLE` response**: Does **not** expose environment variable names (`missingKeys`), secret values, database IDs, or email-provider details.
- **Retention & deletion status**: A **28-day minimum post-resolution retention guard** is enforced atomically for manual deletion (`409 RETENTION_WINDOW_ACTIVE`). `policyApproved = false`, `DRY_RUN = "true"`, and automatic scheduled deletion / Cron Triggers remain **disabled**. Real remote Cloudflare D1 `db.batch()` and `0001`→`0002` migration validation remain **NOT VERIFIED** from this container.

---

## 3. Analytics & Error Reporting

- **Cloudflare Web Analytics:** Active on `https://uvora.pages.dev` via Cloudflare Pages automatic injection (`static.cloudflareinsights.com/beacon.min.js` → `POST https://cloudflareinsights.com/cdn-cgi/rum => [204]`). No manual beacon or `VITE_CF_WEB_ANALYTICS_TOKEN` exists in source code or build output.
- **Custom in-app event telemetry:** `src/lib/analytics/uvoraAnalytics.ts` defines an allowlisted schema and unconditionally strips forbidden keys (`file`, `filename`, `content`, `text`, `password`, `email`, `message`, `query`, `metadata`, `exif`). Disabled by default (no transport configured).
- **Error reporting:** `ErrorBoundary.tsx` and `chunkRecovery.ts` log sanitized diagnostic codes strictly to the visitor's own browser console. No remote error tracker (e.g., Sentry) is configured.

---

## 4. SPA SEO & Prerendering Evaluation

- UVORA ships as a client-side Vite SPA on Cloudflare Pages with `public/sitemap.xml` (87 URLs including all 17 File Studio tools), `public/robots.txt`, JSON-LD in `index.html`, and dynamic `useDocumentMetadata`.
- **Limitation:** Non-JS crawlers and social unfurlers fetching deep links receive only the static `index.html` meta tags.
- **Recommendation:** Keep V1.0 SPA stable at launch, submit `https://uvora.pages.dev/sitemap.xml` in Google Search Console, and evaluate build-time prerendering only if deep-link search traffic justifies added build complexity later.

---

## 5. Custom Domain Transition (When Ready)

If moving from `uvora.pages.dev` to an operator-owned custom domain:
1. Update `SITE_ORIGIN` in `src/lib/seo/routeMetadata.ts`, canonical/OG URLs in `index.html`, and sitemap URL in `public/robots.txt`.
2. Re-run `npx tsx scripts/generate-sitemap.ts`.
3. Attach the domain in Cloudflare Pages and verify DNS/TLS + automatic Web Analytics injection.
4. Configure Resend DNS records (SPF/DKIM/DMARC) for the sender domain/subdomain (see `docs/EMAIL_SETUP.md`).
