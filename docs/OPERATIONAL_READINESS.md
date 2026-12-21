# UVORA Phase 5 — Operational Readiness, Email Delivery & Analytics Runbook

## 1. Contact Us & Feedback Email Delivery Architecture

### Provider Comparison (for Cloudflare Pages Functions → Gmail Inbox)

| Option | Free Tier (2026) | Outbound from Pages Functions? | Custom Domain Required? | Verdict |
| :--- | :--- | :--- | :--- | :--- |
| **Resend** (`https://api.resend.com/emails`) | `3,000` emails/month, `100`/day hard cap | **Yes** (HTTPS `fetch()`) | **Yes** (DNS SPF/DKIM/DMARC; up to 3 domains free) | **Recommended** if operator has a custom domain |
| **Brevo** (`https://api.brevo.com/v3/smtp/email`) | `300` emails/day (~9,000/mo, no rollover) | **Yes** (HTTPS `fetch()`) | Strongly recommended (DNS auth required for Gmail deliverability) | **Good alternative** (implemented adapter) |
| **Cloudflare Email Routing** | Free | **No** (inbound forwarding only) | Yes | Pair with Gmail/domain alias for *inbound* mail only; cannot send contact forms alone |
| **Cloudflare Native Email Sending** | Free Workers plan restricted to *verified destination addresses only* | Yes (via binding) | Yes | Viable alternative once onboarded on a custom domain, since forms only email the operator |
| **Gmail SMTP (`smtp.gmail.com`)** | Free | **Poor fit** (Workers/Pages Functions lack classic raw-TCP SMTP ergonomics; app password management risk) | No | Not recommended in serverless edge functions |

> **Important honesty note:** Neither Resend nor Brevo permits sending *From* `@gmail.com` directly. To reach ₹0/month reliable delivery, you need either a verified custom domain (Resend/Brevo) or Cloudflare's verified-destination Email Sending binding on your domain. Without a custom domain, no permanent zero-cost transactional sender offers reliable Gmail inbox placement.

### Required Cloudflare Pages Environment Variables (Encrypted Secrets)

Set these in **Cloudflare Dashboard → Pages → Project → Settings → Environment variables** (Production):

| Variable | Required | Description |
| :--- | :--- | :--- |
| `EMAIL_PROVIDER` | Yes | `resend` or `brevo` |
| `RESEND_API_KEY` | If `resend` | Secret API key from Resend |
| `BREVO_API_KEY` | If `brevo` | Secret API key from Brevo |
| `CONTACT_FROM_EMAIL` | Yes | Verified sender address on your custom domain |
| `CONTACT_RECIPIENT_EMAIL` | Yes | Operator's Gmail inbox (or forwarded alias) |
| `ALLOWED_ORIGINS` | Optional | Comma-separated extra origins if needed (blank = same-origin only) |
| `TURNSTILE_SECRET_KEY` | Optional | Cloudflare Turnstile server secret (if Turnstile widget is enabled) |

- **Never** prefix secrets with `VITE_`.
- **Never** commit real keys or personal Gmail addresses to Git.
- Rate limiting inside `functions/lib/submission.ts` is per-isolate best-effort (`5` requests / `10` min per hashed IP). For distributed edge protection across all PoPs, add a **Cloudflare WAF Rate Limiting Rule** on `/api/contact` and `/api/feedback`.

### If You Enable Cloudflare Turnstile Later
Update `Content-Security-Policy` in `public/_headers` to add `https://challenges.cloudflare.com` to `script-src` and `frame-src`, add the Turnstile client widget + site key (`VITE_TURNSTILE_SITE_KEY`), and set `TURNSTILE_SECRET_KEY` on Cloudflare Pages.

---

## 2. Analytics Provider Comparison

| Provider | Cost | Cookies | Custom Events | Privacy & Banner | Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Cloudflare Web Analytics** | **Free** | None | **No** (page views + Core Web Vitals only) | Zero fingerprinting; typically no cookie banner needed | **Recommended initial baseline** |
| **Google Analytics 4 (GA4)** | Free | Yes (cookies / identifiers) | Yes | Higher compliance & consent-banner overhead; ad-tech ecosystem | Avoid for privacy-first V1 |
| **Plausible / Umami** | Paid SaaS or self-hosted | None | Yes | Privacy-friendly; requires paid plan or hosted server | Optional Phase 6 upgrade if custom event funnels are needed |

- UVORA ships with custom in-app event telemetry **disabled by default**.
- `src/lib/analytics/uvoraAnalytics.ts` defines the privacy-safe allowlisted event taxonomy (`page_view`, `section_visit`, `discover_search`, `howto_engagement`, `studio_tool_open`, `studio_task_success`, `studio_task_error`, `nav_usage`) and unconditionally drops forbidden keys (`file`, `filename`, `content`, `text`, `password`, `email`, `message`, `query`, `metadata`, `exif`).
- Aggregate traffic metrics use **Cloudflare Pages automatic Web Analytics injection** (enabled in the Cloudflare Pages dashboard, no client token env var or manual beacon needed). `public/_headers` permits `https://static.cloudflareinsights.com` in `script-src` and `https://cloudflareinsights.com` in `connect-src`. Verify beacon loading and `/cdn-cgi/rum` requests in browser DevTools after deployment.

---

## 3. SPA SEO & Prerendering Evaluation

- Current stack is a pure client-side Vite SPA hosted on Cloudflare Pages (`index.html` + `public/sitemap.xml` + `public/robots.txt` + dynamic `useDocumentMetadata`).
- **Limitation:** Non-JS crawlers (and some social scrapers on deep links) only receive the static `index.html` shell tags. Googlebot executes JavaScript via a delayed rendering queue, so indexing works less deterministically than SSR/SSG.
- **Recommendation:** Keep V1 SPA stable for launch (zero build fragility), submit `https://uvora.pages.dev/sitemap.xml` to Google Search Console and inspect live rendered URLs. If organic search traffic from deep `/how-to/*`, `/tech/*`, `/explainers/*`, and `/discover/*` articles becomes a priority in Phase 6, evaluate build-time static prerendering (`vite-plugin-ssg` or a small Playwright/HTML-snapshot post-build script) on a staging branch.

---

## 4. Operator & Legal Information Still Required Before Commercial Launch

Do **not** invent these values. The site operator must supply and review with qualified legal counsel:

1. **Legal entity name** (individual/sole proprietor/registered company).
2. **Registered business/contact address** (if required in your jurisdiction).
3. **Governing law & jurisdiction** (confirm India / IT Act / DPDP Act obligations as applicable).
4. **Verified Gmail destination address** (`CONTACT_RECIPIENT_EMAIL` in Cloudflare Pages secrets).
5. **Custom sending domain & verified sender email** (`CONTACT_FROM_EMAIL`, DNS SPF/DKIM/DMARC).
6. **Public privacy contact & copyright/grievance officer contact details** (if publishing an email directly on `/privacy`, `/copyright`, and `/terms`).
7. **Submission retention policy** (how long Contact/Feedback emails are retained and deletion procedure).
8. **Legal counsel review & sign-off** on `PrivacyPolicyPage.tsx`, `TermsPage.tsx`, and `CopyrightPage.tsx`.
9. **Custom domain decision** (if moving off `uvora.pages.dev`, update `SITE_ORIGIN` in `src/lib/seo/routeMetadata.ts`, `index.html`, `public/robots.txt`, and re-run `npx tsx scripts/generate-sitemap.ts`).
10. **Analytics decision** (whether to enable Cloudflare Web Analytics in the Cloudflare dashboard).
