# UVORA — Email Delivery Setup Guide (Resend + Cloudflare Pages)

> **Security rule:** Never paste API keys, passwords, or private tokens into chat, Git commits, `.env.example`, or any `VITE_*` frontend variable. Enter secrets **only** inside Cloudflare Pages' encrypted environment-variables UI.

---

## 1. Current Configuration Status

| Setting | Current State | Status |
| :--- | :--- | :--- |
| Email adapter code (`functions/lib/emailProvider.ts`) | Resend & Brevo REST adapters implemented (`fetch()`) | **COMPLETE** |
| Server endpoints (`/api/contact`, `/api/feedback`) | Deployed via Cloudflare Pages Functions; **require** `UVORA_DB` (`uvora-admin`, Production only) and return `503 STORAGE_UNAVAILABLE` if unbound/unavailable. Email notifications are optional and currently disabled in Production. | **IMPLEMENTED (MANDATORY D1; EMAIL OPTIONAL)** |
| Intended provider (`EMAIL_PROVIDER`) | `resend` | **USER INPUT REQUIRED** (not yet set in Cloudflare) |
| Intended recipient (`CONTACT_RECIPIENT_EMAIL`) | Operator Gmail inbox (configured **only** in Cloudflare dashboard secrets, never committed to Git) | **USER INPUT REQUIRED** (not yet set in Cloudflare) |
| Sender domain | Not purchased / not DNS-verified yet | **BLOCKED / USER INPUT REQUIRED** |
| Sender address (`CONTACT_FROM_EMAIL`) | Not configured yet (must be on a verified sender domain, e.g., `noreply@<your-domain>`) | **BLOCKED / USER INPUT REQUIRED** |
| `RESEND_API_KEY` | Not configured in Cloudflare Pages | **USER INPUT REQUIRED** |
| Cloudflare Turnstile (`TURNSTILE_SECRET_KEY`) | **Leave blank** until frontend widget + CSP updates are implemented | **NOT ENABLED** |

> **Inbound vs. outbound separation:** The public inbound contact email published on UVORA is **`uvora.contact@gmail.com`** (used for direct visitor support, privacy, grievance, copyright, and takedown emails). It is **separate** from the optional server-side outbound notification system described below (`EMAIL_PROVIDER`, `RESEND_API_KEY`/`BREVO_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_RECIPIENT_EMAIL`). Publishing `uvora.contact@gmail.com` does **not** configure or verify Resend/Brevo sending.
>
> **Important:** Do **not** fabricate a verified sender address or set `CONTACT_FROM_EMAIL` to `@gmail.com` — Resend rejects unverified sender domains and inbox placement requires SPF/DKIM/DMARC verification on a domain you own.

---

## 2. Exact Cloudflare Pages Configuration Steps

### Prerequisite: Verified Sender Domain in Resend
1. Acquire/use a domain you (or a parent/guardian) legitimately own and control DNS for. *(No purchase is performed automatically by UVORA.)*
2. Sign in to **Resend** → **Domains** → **Add Domain** (using a dedicated subdomain such as `mail.<your-domain>` keeps main-domain mail clean).
3. Add the DNS records Resend displays (SPF `TXT`, DKIM `TXT`/`CNAME`, and a DMARC `TXT` record such as `_dmarc` with `v=DMARC1; p=none;`).
4. Wait until Resend shows the domain status as **Verified**.
5. In **Resend** → **API Keys** → **Create API Key**, create a **Sending access**-scoped key restricted to your verified domain (minimum privilege).

### Configure Encrypted Variables in Cloudflare Pages
1. Open **Cloudflare Dashboard** → **Workers & Pages** → select the **UVORA** Pages project.
2. Go to **Settings** → **Environment variables** → **Production** (optionally configure **Preview** separately with non-production test values if desired).
3. Add each variable below (**Encrypt** secret values so they cannot be read back in plaintext):

| Variable Name | Type | Value to Enter |
| :--- | :--- | :--- |
| `EMAIL_PROVIDER` | Plaintext | `resend` |
| `RESEND_API_KEY` | **Secret (Encrypted)** | Your Resend sending-scoped API key *(never share in chat)* |
| `CONTACT_FROM_EMAIL` | Plaintext | Verified sender address on your domain (e.g., `noreply@mail.<your-domain>`) |
| `CONTACT_RECIPIENT_EMAIL` | **Secret (Encrypted)** | Your intended destination Gmail inbox |
| `ALLOWED_ORIGINS` | Plaintext *(optional)* | Leave **blank** (same-origin only) unless you intentionally serve a second trusted domain |
| `TURNSTILE_SECRET_KEY` | **Leave blank** | **Do NOT set** until the frontend Turnstile widget & CSP updates exist |

4. **Redeploy** the latest Production deployment (Cloudflare Pages applies updated environment variables on the **next** deployment/build).

---

## 3. Safe Secret-Entry Checklist

- [ ] API key created with **Sending access** only (not full account admin).
- [ ] Key scoped to the verified sender domain in Resend.
- [ ] `RESEND_API_KEY` saved as **Encrypted / Secret** in Cloudflare Pages Production (never `VITE_RESEND_API_KEY`).
- [ ] `CONTACT_RECIPIENT_EMAIL` saved as **Encrypted / Secret** in Cloudflare Pages (not committed to Git or `.env.example`).
- [ ] `TURNSTILE_SECRET_KEY` left **unset** (to avoid breaking submissions with `403 TURNSTILE_FAILED`).
- [ ] No secrets pasted into AI chats, issues, PRs, screenshots, or local `.txt` files.
- [ ] After redeploy, run **one authorized** live submission test via `/contact` and `/feedback` and check both the provider log (Resend dashboard) and Gmail inbox/spam folder.
- [ ] **Manual Cloudflare WAF recommendation (not configured):** add Cloudflare WAF Rate Limiting Rules for `POST /api/contact`, `POST /api/feedback`, and `POST /api/admin/login` (the code's `5 req / 10 min` public limiter is per Worker isolate RAM only and does not provide distributed global limiting).

---

## 4. Expected Honest Failure States

- **Missing/unbound `UVORA_DB` (including Preview deployments) or D1 write failure:** server returns HTTP **`503 STORAGE_UNAVAILABLE`** without leaking environment variable names, database IDs, or secrets (and with no email-only or RAM fallback). When `UVORA_DB` is unbound, the guard runs before reading the request body. UI labels this as **Submission storage unavailable** and preserves the user's draft locally for **Copy Draft** and **Download .txt**.
- **Static or local preview hosts (such as Google AI Studio preview or Vite dev):** Cloudflare Pages Functions are not reachable, so the UI receives non-JSON HTML and labels this as **Submission API unavailable on this host**, preserving the draft locally.
- **Unconfigured email notifications (when `UVORA_DB` succeeds):** server saves the submission in D1 and returns HTTP **`200`** with `stored: true` and `notificationStatus: 'not_configured'`.
- **Unverified sender / rejected key / provider outage / 8 s timeout (when `UVORA_DB` succeeds):** server preserves the saved D1 record and returns HTTP **`200`** with `stored: true` and `notificationStatus: 'failed'` (no provider internals or secrets leaked). The submission is **not** lost.
- **Invalid fields / honeypot / cross-origin / rate limit:** returns **`422`**, **`400`**, **`403`**, or **`429`** (`Retry-After`) respectively.
- **Accepted by Resend (`2xx`, when `UVORA_DB` succeeds):** returns **`200`** with `stored: true`, `notificationStatus: 'accepted'`, a reference ID (`uvc_*` / `uvf_*`), and explicitly notes that inbox placement depends on destination mail filtering.

---

## 5. If You Enable Cloudflare Turnstile Later

Enabling Turnstile requires **all four** steps together (never just the secret):
1. Add the client Turnstile widget to `ContactPage.tsx` and `FeedbackPage.tsx` and pass `turnstileToken` in the JSON payload.
2. Add a public site key (`VITE_TURNSTILE_SITE_KEY`) in Cloudflare Pages.
3. Update `public/_headers` CSP to allow `https://challenges.cloudflare.com` in `script-src` and `frame-src`.
4. Set `TURNSTILE_SECRET_KEY` (encrypted) in Cloudflare Pages and redeploy.
