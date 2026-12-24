# UVORA — Accessibility Testing Guide & Public Launch Checklist (Christmas Launch Sprint · Stage 2)

> Manual device and screen-reader tests below remain **`PENDING MANUAL TEST`** until executed and recorded by a human tester on real hardware. Automated Chromium tests do **not** replace assistive-technology testing.

---

## 1. Automated vs Untested Coverage

### Verified Automatically (Phase 5.3.4 & Phase 5.3.6)
- Mobile viewport overflow sweep (`360×800`, `375×812`, `390×844`, `412×915`, `430×932`, `844×390`) on core routes: **0 overflows**.
- All **17 canonical File Studio tools** at `360×800`: **0 overflows**, **1 `<h1>` each**, **0 heading skips**, **0 `<16px` inputs**, **0 unlabeled buttons/inputs**.
- Skip link moves keyboard focus to `MAIN#main-content` (`tabIndex="-1"`).
- All 3 Home tablists (`Filter File Studio tools`, `Filter Discover directory`, `Inspect architecture stage`) pass `ArrowRight`, `ArrowLeft`, `Home`, `End`, wrap-around, focus movement, and roving `tabIndex`.
- `UvoraGraphics` `<svg role="img">` has `pointer-events: none` and zero clickable children.
- Contact & Feedback form validation errors link via `aria-describedby` + `aria-invalid` and clear when valid.
- Contact copy-failure fallback shows `role="alert"` and clears on reset.
- Discover has 1 `<footer>`, 0 nested footers, and `<div role="note" aria-label="Editorial transparency">`.
- CSV/TSV viewer preserves leading zeros (`00123`) and provides `44×44` mobile delete-row touch targets (`16px` cell inputs).

### Still Untested / Gaps Noted
- Real **iOS Safari** viewport auto-zoom, file picker, Share sheet, download manager, PDF preview/export, safe-area insets (`env(safe-area-inset-bottom)`).
- Real **Android Chrome** keyboard resize (`dvh`), soft-keyboard visibility over sticky bars/forms, download notifications, back gesture.
- Real screen-reader announcements (**TalkBack**, **VoiceOver**, **NVDA**) for live regions (`aria-live="polite"`, `role="alert"`), form errors, modals, and File Studio result panels.
- Color contrast & zoom reflow at **200% browser zoom** and Windows High Contrast / forced-colors mode.
- Modal focus trap & restoration manual test on `UniversalSearchModal` (`Cmd+K` / `Ctrl+K`) with screen readers.
- Feedback clipboard-failure fallback now carries `role="alert"` outside the `aria-live="polite"` status region (**fixed in Phase 5.4.1**; verify live screen-reader announcement during manual pass).

---

## 2. Practical Manual-Testing Guide

### A. Android Chrome + TalkBack (`PENDING MANUAL TEST`)
1. Open **Settings → Accessibility → TalkBack** and enable it.
2. Open `https://uvora.pages.dev` in **Chrome**.
3. Swipe right through the header, confirm **Skip to main content** is reachable first and double-tapping moves reading focus into `<main>`.
4. On Home, double-tap a category tab in **File Studio** and **Discover**; confirm TalkBack announces selected state (`selected`).
5. Tap inputs on Home search, `/files`, `/discover`, `/contact`, `/feedback`; verify the soft keyboard does not cover the active field and sticky bottom dock behaves cleanly.
6. Submit `/contact` empty; confirm TalkBack reads the error messages when moving to Reply Email and Message.
7. Open **CSV / TSV Viewer** and **PDF Viewer** with a small sample file from device storage; verify file picker opens, text is announced, delete-row button is easy to tap, and download triggers properly.
8. Rotate to landscape (`~844×390`); confirm no clipped headers, overlapping bars, or unexpected zoom.
9. Turn TalkBack off and record device model, Android version, Chrome version, and pass/fail notes.

### B. iPhone Safari + VoiceOver (`PENDING MANUAL TEST`)
1. Enable **Settings → Accessibility → VoiceOver** (or triple-click side button).
2. Open `https://uvora.pages.dev` in **Safari** (test both standard browser tab and Add to Home Screen if desired).
3. Tap **every** input/select/textarea on Home, `/files`, `/discover`, `/contact`, `/feedback`, and CSV/TSV viewer — confirm **Safari does NOT auto-zoom the viewport** on focus (portrait **and** landscape).
4. Scroll to bottom and confirm the sticky bottom navigation respects the home-indicator safe-area inset.
5. Open `Cmd/search` modal; confirm VoiceOver focus stays inside and returns to trigger on close.
6. Test **PDF Viewer / PDF Organizer / Image Converter / CSV Viewer** file picker (Files & Photos), processing, and download/share sheet (confirm files appear cleanly in Safari Downloads).
7. Navigate `/contact` and `/feedback` with invalid entries; verify errors are read aloud and announced clearly.
8. Record iPhone model, iOS version, and pass/fail notes.

### C. Desktop NVDA (Windows) or VoiceOver (macOS) (`PENDING MANUAL TEST`)
1. Open `https://uvora.pages.dev` in Chrome/Firefox (NVDA) or Safari (VoiceOver).
2. Press `Tab` once from page load → confirm **Skip to main content** is visible and pressing `Enter` moves focus to `<main id="main-content">`.
3. Open **Headings list** (`H` / NVDA Elements List / VoiceOver Rotor): confirm one logical `H1` per page and no skipped levels across `/`, `/files`, `/discover`, `/contact`, `/feedback`, and 2–3 tools.
4. Open **Landmarks list**: confirm header, nav, main, and single footer (`0` nested footers on `/discover`).
5. Use `ArrowLeft`, `ArrowRight`, `Home`, `End` on all 3 Home tablists; verify selection and announcements update together.
6. Open Search (`Ctrl+K` / `⌘+K`), tab inside, press `Escape`, confirm focus returns cleanly to the search trigger button.
7. Test `/contact` and `/feedback` invalid submission (`aria-invalid` + `aria-describedby` read aloud) and correction (error cleared).
8. Test at **200% browser zoom** and with **Reduced Motion** enabled (`prefers-reduced-motion: reduce`).
9. Record OS, browser, screen-reader version, and pass/fail notes.

---

## 3. Classified Public-Launch Checklist

| Item | Classification |
| :--- | :--- |
| Static hosting, TLS, strict CSP, security headers (`public/_headers`) | **COMPLETE** |
| SEO files (`robots.txt`, `sitemap.xml` with 87 URLs, JSON-LD, OG image) | **COMPLETE** |
| Public open-source notices (`public/third-party-notices.txt`, linked from `/copyright` & Footer) | **COMPLETE** |
| Cloudflare Pages automatic Web Analytics (`POST /cdn-cgi/rum => [204]`) | **COMPLETE** |
| All 17 File Studio tools local-only & verified in headless Chromium | **COMPLETE** |
| Accessibility remediation (`P53-01`–`P53-07`) & Stage 2 mobile input `≥16px` fixes | **COMPLETE** (automated) |
| Data-flow inventory & Privacy Policy factual alignment (`docs/PRIVACY_DATA_FLOW.md`, `0002` audit-table disclosure) | **COMPLETE** |
| Confirm Cloudflare Pages dashboard latest production deploy SHA matches approved `main` commit (`.git` absent in this workspace; cannot verify remotely) | **USER INPUT REQUIRED** |
| Configure Cloudflare WAF Rate Limiting Rules manually for `POST /api/contact`, `POST /api/feedback`, and `POST /api/admin/login` (free tier; supplements per-isolate RAM limiter) | **USER INPUT REQUIRED** (manual recommendation, not configured) |
| Optional ₹0+ path: Purchase/verify sender domain & DNS (SPF/DKIM/DMARC) for Resend *(not required for initial ₹0 D1-inbox launch)* | **OPTIONAL / BLOCKED** (if email notifications desired) |
| Optional: Set Cloudflare Pages encrypted email secrets (`EMAIL_PROVIDER`, `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_RECIPIENT_EMAIL`) *(not required for ₹0 D1-inbox launch)* | **OPTIONAL / AWAITING CONFIGURATION** |
| Run one authorized live end-to-end `/api/contact` & `/api/feedback` D1 persistence test (and optional email test only if configured) | **PENDING MANUAL TEST** |
| Physical Android Chrome + TalkBack test pass | **PENDING MANUAL TEST** |
| Physical iPhone Safari + VoiceOver test pass | **PENDING MANUAL TEST** |
| Desktop NVDA or VoiceOver test pass | **PENDING MANUAL TEST** |
| Public identity (`UVORA`), single contact email (`uvora.contact@gmail.com`), India governing law & Chennai jurisdiction, and 28-day minimum post-resolution retention guard implemented locally | **COMPLETE** (local — pending sync/deploy) |
| Legal wording & decisions review (Privacy Policy, Terms of Use, Copyright Policy, identity/email/jurisdiction/retention) | **ACCEPTED (2026-12-24)** — per owner confirmation; reviewer identity, credentials, and signed opinion not recorded in repo |
| Add `role="alert"` on `FeedbackPage.tsx` copy-failure fallback (Phase 5.4.1) | **COMPLETE** (automated; verify live announcement in manual pass) |
| Confirm Cloudflare D1 database `uvora-admin` is bound as `UVORA_DB` **only in Production** (Preview has **no** D1 binding and fails closed with `503 STORAGE_UNAVAILABLE`), and confirm `migrations/0001_admin_v1.sql` is applied | **USER INPUT REQUIRED** (verify in Cloudflare Dashboard; do not enable paid plans) |
| Keep `workers/retention-cleanup/` unattached to Production D1 with no Cron Trigger and automatic deletion **disabled**; confirm `0002_retention_and_deletion.sql` schema state before deploying Stage 2 updates | **USER INPUT REQUIRED** |
| Verify `/admin` Retention tab (overview, non-PII candidates with 28-day minimum eligibility dates, hold/release confirmation, exact-ID delete, audit & cleanup history) against Production after approved deploy | **PENDING MANUAL TEST** |
| Generate `ADMIN_PASSWORD_HASH` locally via `npx tsx scripts/hash-admin-password.ts` and configure `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET` (and optional `ADMIN_LOGIN_PEPPER`) as encrypted Cloudflare Pages **Production** secrets only | **USER INPUT REQUIRED** |
| Run one live `/admin` sign-in, Contact/Feedback persistence, status update, note save, and logout check in Production, plus verify a live Preview deployment returns `503 STORAGE_UNAVAILABLE` on `/api/contact` and `/api/feedback` | **PENDING MANUAL TEST** |
| Enforce 28-day minimum post-resolution retention floor uniformly across all deletion reasons (`erasure_request`, `spam_or_duplicate`, `test_data_cleanup`) with automatic deletion disabled | **COMPLETE & ACCEPTED (2026-12-24)** |
| Optional: submit `sitemap.xml` to Google Search Console | **USER INPUT REQUIRED** |
