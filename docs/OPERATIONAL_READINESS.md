# UVORA — Operational Readiness Runbook (Phase 5.4)

> **Scope:** Operational status of `really-aks/UVORA` (`main`, production URL `https://uvora.pages.dev`) as of Phase 5.4. Every statement reflects the actual codebase and verified live checks — planned features are labelled explicitly and never presented as active.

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
| Contact & Feedback API routes (`/api/contact`, `/api/feedback`) | **IMPLEMENTED, AWAITING D1 / SECRET BINDING** | Store-first Cloudflare D1 (`UVORA_DB`) integration implemented; email notification is now optional once `UVORA_DB` is bound. Legacy email-only fallback remains when `UVORA_DB` is unbound (returns `503` if unconfigured). |
| UVORA Admin V1 (`/admin`, `/api/admin/*`, `migrations/0001_admin_v1.sql`) | **IMPLEMENTED, AWAITING D1 & SECRETS** | Password-only single-admin inbox with Web Crypto PBKDF2-HMAC-SHA-256 (`100,000` iterations — Cloudflare Workers runtime ceiling), `__Host-` `HttpOnly; Secure; SameSite=Strict` cookie sessions in D1, HMAC-hashed login throttling, CSRF/Origin checks, `no-store` headers, and private notes. Remote D1 DB creation, migration apply, and secret entry require explicit owner action. |
| Sender domain & verified `From:` address | **OPTIONAL FOR V1 STORAGE / BLOCKED FOR EMAIL** | Not required for D1 inbox persistence; still required only if optional Resend email notifications are desired. |
| Cloudflare Turnstile bot protection | **IMPLEMENTED (SERVER ONLY), NOT ENABLED** | Do **not** set `TURNSTILE_SECRET_KEY` without also adding a frontend Turnstile widget and CSP `challenges.cloudflare.com` rules (otherwise all form POSTs return `403 TURNSTILE_FAILED`). |
| Operator identity, legal counsel review & retention policy | **LEGAL REVIEW REQUIRED** | Required before regulated/commercial launch; see `docs/LEGAL_INFORMATION_REGISTER.md`. |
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

> **Honest limitation:** Neither Resend nor Brevo allows sending `From:` an arbitrary `@gmail.com` address reliably. Until a custom sender domain is verified and configured, `/api/contact` and `/api/feedback` truthfully return **HTTP `503` (`EMAIL_NOT_CONFIGURED`)** and preserve the user's draft locally for **Copy Draft** or **Download .txt**.

### Security Controls Verified in `functions/`

- **Zero hardcoded secrets & zero `console.*` logging** anywhere in `functions/`.
- **Origin check (`checkAllowedOrigin`)**: allows same-origin (or explicit `ALLOWED_ORIGINS` entries); rejects cross-origin `POST`/`OPTIONS` with `403`. No wildcard CORS (`*`).
- **Payload bounds (`readBoundedJson`)**: requires `application/json` (`415`), enforces 16 KB hard limit (`413`), rejects malformed JSON (`400`).
- **Input validation & sanitization**: strict allowlists for categories and route paths, CRLF stripping on email subjects/headers, plain-text email only (no HTML rendering), `maxLength` bounds.
- **Honeypot (`website`)**: rejects non-empty submissions with `400 SPAM_DETECTED`.
- **Rate limiting (`checkRateLimit`)**: `5` requests / `10` min per SHA-256-hashed IP prefix (in-memory per Worker isolate — resets on cold start / varies across edge PoPs; pair with a **Cloudflare WAF Rate Limiting Rule** for distributed enforcement).
- **Idempotency (`lookupIdempotencyKey`)**: `5` min TTL in-memory per isolate to avoid accidental double-sends.
- **Minor operational note**: `503 EMAIL_NOT_CONFIGURED` returns `missingKeys` (environment variable *names* only, never values). This leaks no secrets, only indicates which variables remain unset.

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
