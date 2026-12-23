# UVORA — Privacy & Data Flow Inventory (Christmas Launch Sprint · Stage 2)

> Verified directly against source code (`src/`, `functions/`, `public/`, `index.html`, `migrations/`) as of **December 23, 2026**. Local file processing does **not** mean zero network activity: standard HTTP hosting metadata, Google Fonts requests, Cloudflare Web Analytics, and explicit Contact/Feedback submissions are all documented below.

---

## 1. End-to-End Data-Flow Inventory

| Data Collected / Processed | Purpose | Storage Location | Third-Party Recipient | Retention | User Control |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Uploaded files in File & Document Studio** (PDF, DOCX, XLSX, ODS, CSV, TSV, TXT, MD, HTML, XML, JSON, images, ZIP, arbitrary files for hashing/compare) | Inspection, reading, editing, conversion, markup, comparison, archive creation | Browser RAM only (never uploaded by any studio tool) | **None** | Cleared on tab close, refresh, or explicit Clear | Never leaves device; original file on disk never overwritten; exports download locally |
| **Optional saved text file snapshots** (only when explicitly saved via legacy workspace flows) | Reopen small saved text notes/snapshots | Browser `localStorage` (`uvora_library_v1`, bounded by `MAX_SAVED_FILE_SNAPSHOTS`) | **None** | Until user deletes or clears site data | View/remove in Library or clear in **Settings → Privacy & Storage** |
| **Preferences, bookmarks, shortlist, How-To progress, reading list, pinned tools, optional recent searches, legacy Notes / Focus / Flashcards** | UI settings, saved state, convenience features | Browser `localStorage` (11 keys listed in Section 2) | **None** | Persistent in browser until cleared | Toggle recent searches / clear individual or all `uvora_*` keys in **Settings** or browser settings |
| **Lazy-chunk reload guard flag** | Prevent infinite reload loop after a new deploy | Browser `sessionStorage` (`uvora_chunk_reload_guard_v1`) | **None** | Current tab session only | Automatic on tab close |
| **App-shell cache (`uvora-shell-v2`)** | Faster repeat visits & shell fallback | Browser Cache Storage via `public/sw.js` | **None** (same-origin static assets only; `/api/` & cross-origin skipped) | Until cache version changes or browser clears site data | Clear site data / unregister service worker in browser DevTools |
| **Standard HTTP request metadata** (IP address, user agent, requested URL, timestamp, referrer) | Serving pages/assets, TLS termination, DDoS/network routing | Cloudflare edge logs (managed by host) | **Cloudflare Pages** (hosting/CDN) | Per Cloudflare's platform retention | Standard web hosting requirement; VPN/privacy browser applies |
| **Aggregate web analytics** (page path, referrer, browser/OS family, country, Core Web Vitals) | Aggregate traffic & performance measurement | Cloudflare Web Analytics (no cookies, no `localStorage`) | **Cloudflare Web Analytics** (`static.cloudflareinsights.com` / `cloudflareinsights.com/cdn-cgi/rum`) | Per Cloudflare Web Analytics retention | Content blocker / privacy browser settings; UVORA does not inject a second manual beacon |
| **Webfont requests** (`Bricolage Grotesque`, `Plus Jakarta Sans`, `Newsreader`, `JetBrains Mono`) | Loading display, body, serif, and monospace fonts | Browser HTTP cache (no cookies set by UVORA) | **Google Fonts** (`fonts.googleapis.com`, `fonts.gstatic.com`) — receives standard HTTP metadata (IP, user agent) | Per Google Fonts / browser cache | No file content or user input is sent; Unicode PDF font (`NotoSans-Regular.ttf`) is served **same-origin** |
| **Contact Us submission** (optional name, required reply email, category, optional subject, message, originating route path, honeypot check, SHA-256 hash of client idempotency key) | Receiving, reviewing, and responding to enquiries, support, copyright, or privacy requests | **Cloudflare D1 (`UVORA_DB`, database `uvora-admin`, table `submissions`)** — required in Production; optional plain-text notification via Resend/Brevo only after D1 confirms storage (no email-only or RAM fallback) | **Cloudflare Pages Functions + Cloudflare D1**; optionally **Resend** (or Brevo) → **operator inbox** | **Not yet finalized** — operator retention policy pending; no auto-deletion enabled | Explicit form submission only; if `UVORA_DB` is unbound (e.g., Preview) or fails, endpoint returns `503 STORAGE_UNAVAILABLE` before reading body (draft remains local). If D1 succeeds and optional email fails, saved record stays in D1 (`200`, `notificationStatus: 'failed'`). Google AI Studio / local static preview does not run Pages Functions. |
| **Feedback / Bug Report submission** (category, summary, details, optional reproduction steps, optional reply email, route path, client timestamp, **pre-selected / opt-out** browser context: `<Browser> · <OS> · <width>×<height>`) | Triaging bugs, UX feedback, and feature ideas | **Cloudflare D1 (`UVORA_DB`, database `uvora-admin`, table `submissions`)** — required in Production; `browser_context_json` is `null` if unchecked (no email-only or RAM fallback) | **Cloudflare Pages Functions + Cloudflare D1**; optionally **Resend** (or Brevo) → **operator inbox** | **Not yet finalized** — no auto-deletion enabled | Explicit form submission; user may **uncheck** browser context before submitting. Missing/unavailable `UVORA_DB` returns `503 STORAGE_UNAVAILABLE`; saved record is unaffected if optional email fails. **Legal review pending:** opt-out vs opt-in default |
| **Private administrator notes** (plain text, max 4,000 chars) | Operator triage context inside `/admin` | **Cloudflare D1 (`UVORA_DB`, table `submission_notes`)** | **Cloudflare D1** (never returned on public endpoints or email notifications) | Same as parent submission (removed atomically when parent submission is deleted; retention pending operator decision) | Authenticated single administrator only |
| **Operational governance & deletion audit logs (hashed/pseudonymous)** (`deletion_events`, `governance_events`: SHA-256 hash of submission ID, type, category, deleted note count, action/reason code or sanitized operator-entered hold reason, source, nullable run ID, timestamp; zero emails, names, subjects, messages, private notes, raw IDs, or IP addresses) | Auditable record of manual legal-hold/release actions and permanent submission deletions; separate `cleanup_runs` & `retention_locks` tables support isolated dry-run testing only | **Cloudflare D1 (`UVORA_DB`, via `migrations/0002_retention_and_deletion.sql` once applied in Production)** | **Cloudflare D1** (minimal operational metadata; **not** claimed as anonymous due to hashed IDs and operator reason text) | **Not yet finalized** — automatic scheduled deletion is **not implemented or enabled** (`DRY_RUN = "true"`, `policyApproved = false`, zero Cron Triggers, zero Production D1 binding on Worker) | Authenticated single administrator only (`PATCH /hold`, individual exact-ID `DELETE /:id`, read-only `GET /retention/*`) |
| **Administrator session & login throttle** (SHA-256 token hash in `admin_sessions`; HMAC-SHA-256 hashed IP key in `admin_login_attempts`) | Authenticating the sole administrator and temporarily throttling repeated failed sign-in attempts | **Cloudflare D1 (`UVORA_DB`)** + `__Host-uvora_admin_session` cookie (`HttpOnly; Secure; SameSite=Strict; Path=/`) | **Cloudflare D1** (zero raw IP addresses, zero raw tokens, zero passwords/hashes stored in DB) | Session: `8` h absolute TTL (purged opportunistically on expiry/logout); throttle rows > `24` h pruned opportunistically | Sign out revokes session in D1 and clears cookie; rotating `ADMIN_PASSWORD_HASH` requires clearing `admin_sessions` |
| **Abuse-protection IP hash** (HMAC-SHA-256 digest of validated `cf-connecting-ip`) | Per-isolate rate limiting (`5` requests / `10` min) on `/api/contact` & `/api/feedback` | Temporary Worker isolate RAM (`rateBuckets` `Map`) | **None** (not logged or persisted) | `10`-minute rolling window or isolate recycle | Only triggered when submitting Contact or Feedback forms |
| **Runtime error diagnostics** (`code`, `name`, `message`, `route`, `source`, `timestamp`) | Troubleshooting UI crashes / stale chunk loads | Visitor's local browser DevTools console only | **None** (no remote Sentry/telemetry configured) | Current console buffer | Local only; never transmitted externally |
| **Custom in-app analytics events** | Defined taxonomy in `src/lib/analytics/uvoraAnalytics.ts` | **Disabled by default** (`activeTransport = null`) | **None** | N/A | Zero network traffic emitted |

---

## 2. Exact Browser Storage Keys Audit

Confirmed via repo-wide search across `src/`, `public/`, and `functions/`:
- **Public visitor cookies set by UVORA:** `0` (`document.cookie` is never referenced in frontend code).
- **Admin-only server-set cookie:** `1` (`__Host-uvora_admin_session`, `HttpOnly; Secure; SameSite=Strict; Path=/`, issued exclusively by `POST /api/admin/login` on successful administrator authentication; never readable by JavaScript).
- **IndexedDB databases created by UVORA:** `0` (`indexedDB` is never referenced).
- **`localStorage` keys (`11`):**
  1. `uvora_settings_v1` — theme, accent, density, text size, accessibility toggles, dock mode, search preferences
  2. `uvora_theme_v1` — initial light/dark flash-prevention key (`public/theme-init.js`)
  3. `uvora_library_v1` — bookmarks, custom collections, reading history, and optional user-saved text file snapshots
  4. `uvora_recent_searches_v1` — optional recent search terms (toggleable in Settings)
  5. `uvora_notes_v1` — legacy Quick Notes content
  6. `uvora_focus_v1` — legacy Focus Timer tasks/preferences
  7. `uvora_flashcards_v1` — legacy Education flashcards
  8. `uvora_discover_shortlist_v1` — bookmarked Discover directory items
  9. `uvora_howto_progress_v1` — How-To guide step checkmarks
  10. `uvora_studio_prefs_v1` — pinned and recently opened File Studio tools
  11. `uvora_reading_list_v1` — saved How-To, Tech, and Explainer reading list items
- **`sessionStorage` keys (`1`):**
  1. `uvora_chunk_reload_guard_v1` — one-shot reload guard for lazy-loaded route recovery

All `12` keys match `src/pages/PrivacyPolicyPage.tsx` (verified by `scripts/verify-security-regressions.ts`).

---

## 3. Service Worker (`public/sw.js`) Behaviour

- Cache name: `uvora-shell-v2` (deletes older `uvora-shell-*` caches on activation).
- Pre-cached shell: `/`, `/theme-init.js`, `/manifest.webmanifest`, `/icon.svg`, `/pwa-192x192.png`, `/apple-touch-icon.png`.
- Handles **only** same-origin HTTP(S) `GET` requests.
- Explicitly **skips** `/api/*`, `/admin`, `/admin/*`, and all cross-origin requests.
- Navigation: network-first, falling back to cached shell on offline failure.
- Static assets (`.js`, `.mjs`, `.css`, images, fonts, `.webmanifest`, `/assets/*`, `/fonts/*`): stale-while-revalidate.
- Does **not** cache uploaded user files or authenticated admin responses.

---

## 4. Network Endpoints Invoked by Application Code

Verified via repo-wide search (`fetch(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource`):
- Client-side `fetch()`:
  1. `src/lib/files/engines/pdfUnicodeFont.ts` — same-origin `/fonts/NotoSans-Regular.ttf` (`credentials: 'same-origin'`)
  2. `src/lib/contact/submissionClient.ts` — same-origin `POST /api/contact` and `POST /api/feedback` (only on explicit submit)
  3. `src/lib/admin/adminApi.ts` — same-origin `/api/admin/*` (`credentials: 'same-origin'`, `cache: 'no-store'`, only on `/admin`)
  4. `src/features/tools/QrCodeStudioTool.tsx` — in-memory `data:` PNG URL conversion (no network request)
  5. `public/sw.js` — same-origin GET caching (skips `/api/*` and `/admin*`)
- Server-side `fetch()` (Cloudflare Pages Functions):
  1. `https://api.resend.com/emails` (when `EMAIL_PROVIDER=resend` and all secrets are set)
  2. `https://api.brevo.com/v3/smtp/email` (when `EMAIL_PROVIDER=brevo` and all secrets are set)
  3. `https://challenges.cloudflare.com/turnstile/v0/siteverify` (only when `TURNSTILE_SECRET_KEY` is set)
- Passive third-party browser requests:
  - `fonts.googleapis.com` / `fonts.gstatic.com` (from `index.html` stylesheet link)
  - `static.cloudflareinsights.com/beacon.min.js` + `POST cloudflareinsights.com/cdn-cgi/rum` (injected automatically by Cloudflare Pages when Web Analytics is enabled)

---

## 5. Confirmed Disclosure Fixes Applied (Through Stage 2)

- `src/pages/PrivacyPolicyPage.tsx`: updated Section 2 heading to avoid tension with Section 6 Cloudflare Web Analytics; disclosed optional text file snapshots under `uvora_library_v1`; corrected Feedback browser context wording from *"opt-in"* to *"pre-selected (opt-out)"* to match `FeedbackPage.tsx:57` (`useState(true)`); clarified same-origin `NotoSans-Regular.ttf`, `uvora-shell-v2` cache scope, in-memory HMAC/SHA-256 IP hashing for rate limiting, and local console-only error diagnostics; **added Stage 2 disclosure** for `deletion_events`, `governance_events`, and isolated dry-run `cleanup_runs`/`retention_locks` (explicitly described as minimal operational/pseudonymous records rather than anonymous).
- `src/pages/HelpPage.tsx`: updated Contact card wording and raised mobile search input font size to `text-base sm:text-sm` (`≥16px` mobile). Category filters are `aria-pressed` toggle buttons (not a `tablist`).
