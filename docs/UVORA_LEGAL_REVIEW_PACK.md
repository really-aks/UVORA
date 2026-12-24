# UVORA — Consolidated Legal Review Pack

**Document Status:** Independent legal reviewer accepted all UVORA legal wording and decisions (**recorded December 24, 2026** per owner confirmation). Reviewer identity, qualifications, credentials, signature, and any formal signed counsel opinion are **not recorded** in this repository.  
**Prepared From:** Current local repository contents of `really-aks/UVORA` as of **2026-12-23**.  
**Public Website URL (configured canonical origin):** `https://uvora.pages.dev`  
**Output File:** `docs/UVORA_LEGAL_REVIEW_PACK.md`

> **How to read this document (for an independent reviewer new to UVORA):**  
> UVORA is a web application combining **(a)** a browser-local **File & Document Studio** (17 client-side tools that inspect, read, edit, convert, compare, and package files inside browser memory without uploading them to a server) and **(b)** a curated **Knowledge & Discovery** ecosystem (Discover software directory, How-To guides, Tech briefings, and Explainers). Public **Contact Us** and **Feedback** forms submit messages to a serverless Cloudflare Pages Function backed by a **Cloudflare D1** SQL database (`uvora-admin`), with optional transactional email notifications (Resend or Brevo). A password-protected single-operator `/admin` dashboard manages submissions, legal holds, manual deletion, and audit visibility.  
>
> **Critical deployment state distinction (verified 2026-12-23):**
> - **Repository / local workspace state** (used to compile this pack): includes the **9-file public content maturity cleanup** *and* **Stage 2 Production Operations Hardening** (`/api/admin/retention/deletions`, `/api/admin/retention/governance-events`, `/api/admin/sessions/revoke-all`, `/api/[[path]]` JSON 404 handler, email-failure visibility, and Admin Retention audit UI).
> - **Remote live deployment (`https://uvora.pages.dev`)**: last confirmed serving the **9-file public content maturity cleanup**; Stage 2 Operations Hardening exists locally in this workspace and `dist/` and has **not** yet been deployed to Production from this workspace.
> - **Remote Cloudflare state** (database contents, Dashboard WAF/rate-limit rules, live secrets, Preview isolation, DNS SPF/DKIM/DMARC, Web Analytics toggle, and absence of manually created Workers/Cron Triggers) **cannot be independently verified from repository files alone** and is explicitly labelled wherever relevant below.
>
> **No secrets or personal operator credentials** are included in this document. No missing operator details, addresses, emails, jurisdictions, retention periods, or legal approvals have been fabricated.

---

## Table of Contents

- [Executive Context & Document Scope](#executive-context--document-scope)
- [Part 1 — Complete Public Legal Documents (Exact Current Text)](#part-1--complete-public-legal-documents-exact-current-text)
  - [1.1 Terms of Use (`/terms`, alias `/legal/terms`)](#11-terms-of-use-terms-alias-legalterms)
  - [1.2 Privacy Policy (`/privacy`, alias `/legal/privacy`)](#12-privacy-policy-privacy-alias-legalprivacy)
  - [1.3 Copyright, Attribution & Takedown Policy (`/copyright`)](#13-copyright-attribution--takedown-policy-copyright)
  - [1.4 Editorial Policy, Verification & Corrections (`/editorial-policy`, aliases `/about/editorial-policy`, `/corrections`)](#14-editorial-policy-verification--corrections-editorial-policy-aliases-abouteditorial-policy-corrections)
  - [1.5 Third-Party Notices (`/third-party-notices.txt`)](#15-third-party-notices-third-party-noticestxt)
  - [1.6 Contact Us Privacy & Submission Disclosures (`/contact`)](#16-contact-us-privacy--submission-disclosures-contact)
  - [1.7 Feedback & Bug Report Privacy Disclosures (`/feedback`)](#17-feedback--bug-report-privacy-disclosures-feedback)
  - [1.8 Other Publicly Accessible Legal, Rights, Disclaimer & User-Protection Notices](#18-other-publicly-accessible-legal-rights-disclaimer--user-protection-notices)
- [Part 2 — Business and Operator Details Requiring Confirmation](#part-2--business-and-operator-details-requiring-confirmation)
- [Part 3 — Privacy and Data Handling (Actual Implementation)](#part-3--privacy-and-data-handling-actual-implementation)
  - [3.1 Architecture & End-to-End Data Flow](#31-architecture--end-to-end-data-flow)
  - [3.2 Browser-Local File Processing & Network Uploads](#32-browser-local-file-processing--network-uploads)
  - [3.3 Browser Storage, Local Snapshots & Service Worker Cache](#33-browser-storage-local-snapshots--service-worker-cache)
  - [3.4 Cloudflare D1 Database Schema & Server-Side Storage](#34-cloudflare-d1-database-schema--server-side-storage)
  - [3.5 Contact Us & Feedback Submissions](#35-contact-us--feedback-submissions)
  - [3.6 Admin Dashboard, Authentication, Cookies & Sessions](#36-admin-dashboard-authentication-cookies--sessions)
  - [3.7 Analytics, Fonts & Third-Party Services](#37-analytics-fonts--third-party-services)
  - [3.8 Email Notification Integrations (Optional / Adapter Status)](#38-email-notification-integrations-optional--adapter-status)
  - [3.9 Data Access, Correction, Deletion, Legal Holds & Retention](#39-data-access-correction-deletion-legal-holds--retention)
  - [3.10 Security Controls & Headers (Implemented vs Optional / Unconfigured)](#310-security-controls--headers-implemented-vs-optional--unconfigured)
- [Part 4 — Intellectual Property](#part-4--intellectual-property)
- [Part 5 — Product and Liability Review](#part-5--product-and-liability-review)
- [Part 6 — Reviewer Decision Checklist](#part-6--reviewer-decision-checklist)
- [Part 7 — Important Unresolved Items](#part-7--important-unresolved-items)
- [Part 8 — Reviewer's Final Sign-Off](#part-8--reviewers-final-sign-off)

---

## Executive Context & Document Scope

| Attribute | Verified Repository Value | Source / Evidence |
| :--- | :--- | :--- |
| Product Name | `UVORA` (pronounced *Yoo-VOR-ah*) | `metadata.json`, `src/pages/AboutPage.tsx:44` |
| Tagline | `One place. Endless possibilities.` | `src/pages/AboutPage.tsx:38`, `src/components/layout/Footer.tsx:33` |
| Release Label | `UVORA V1.0` | `src/pages/TermsPage.tsx:14`, `src/pages/PrivacyPolicyPage.tsx:78`, `src/pages/HelpPage.tsx:34` |
| Repository Identifier | `really-aks/UVORA` *(note: no `.git` directory exists in this workspace)* | `THIRD_PARTY_NOTICES.md:3`, `docs/OPERATIONAL_READINESS.md:3` |
| Hosting / Compute | Cloudflare Pages (`uvora`) + Cloudflare Pages Functions (`/api/*`) | `wrangler.toml:18-20`, `functions/` |
| Configured Production DB | Cloudflare D1 (`uvora-admin`, binding `UVORA_DB`, ID `d9cb6296-8163-4eec-938a-966c3759e37a`) | `wrangler.toml:25-29` |
| Preview DB Binding | Intentionally omitted (fail-closed `503 STORAGE_UNAVAILABLE`) | `wrangler.toml:7-8, 31-32` |
| Automated Cleanup Worker | `workers/retention-cleanup` — strictly dry-run only, **no Cron Trigger**, **no Production D1 binding** | `workers/retention-cleanup/wrangler.toml:1-30`, `workers/retention-cleanup/src/index.ts:1-56` |
| Active Studio Tools | **17** verified browser-local tools across **8** categories | `src/lib/files/core/capabilityRegistry.ts:45-122, 901-903` |
| Legal Review Status | **Accepted (2026-12-24)** — per owner confirmation; reviewer identity, credentials, and signed opinion not recorded in repo | `docs/LEGAL_INFORMATION_REGISTER.md` (`OP-09`) |

---

## Part 1 — Complete Public Legal Documents (Exact Current Text)

The subsections below reproduce the **exact current visitor-facing wording** extracted directly from the repository source files. JSX tags and Tailwind styling classes are converted to clean Markdown/text formatting without altering, summarizing, or omitting any words, disclosures, headings, or punctuation. Inline code formatting reflects `<code>` elements. Every source file path is preserved.

---

### 1.1 Terms of Use (`/terms`, alias `/legal/terms`)

**Source file:** `src/pages/TermsPage.tsx` (lines 1–162)  
**Routes:** `/terms` (canonical, `index, follow`) and `/legal/terms` (`noindex, follow`, canonical `/terms`) — `src/app/routes.tsx:470-477, 486-493`, `src/lib/seo/routeMetadata.ts:793-815`.

> Policy & Usage Guidelines
>
> # Terms of Use
>
> Usage guidelines for UVORA V1.0 and File & Document Studio.
>
> Effective December 23, 2026. These plain-language terms describe usage expectations for UVORA and should be read alongside the Privacy Policy and Copyright Policy.
>
> ## 1. Acceptable Use
>
> You may use UVORA’s browser-local tools only for lawful tasks and files you have the right to access, inspect, or convert. Do not attempt to abuse hosting infrastructure, redistribute malicious files, or bypass security restrictions.
>
> ## 2. Your Files & Rights
>
> Because File & Document Studio processes files directly in your browser without uploading them to a UVORA server, you retain all ownership and rights to your files and outputs. Keep your own backups of important originals.
>
> ## 3. Browser Compatibility & Technical Limits
>
> Tool performance and maximum file sizes depend on your browser, operating system, and available device memory. Read-only viewers (such as DOCX, XLSX, and ODS) extract core content and cached values only and may omit complex visual layouts, charts, macros, or embedded media.
>
> ## 4. No Warranty
>
> UVORA is provided “as is” without warranties of any kind, whether express or implied. Always independently verify critical outputs — including checksums, converted images, PDF exports, and spreadsheet conversions — before relying on them in legal, financial, medical, or safety-critical workflows.
>
> ## 5. Limitation of Liability
>
> To the fullest extent permitted by applicable law, UVORA and its Operator are not liable for any indirect, incidental, special, consequential, or punitive damages, or for any loss of data, files, revenue, or goodwill arising from your use of, or inability to use, UVORA’s website, tools, or reference content. Nothing in these terms limits any liability that cannot be excluded under applicable law.
>
> ## 6. Changes to Tools & Services
>
> UVORA may update, improve, restrict, suspend, or discontinue any tool, guide, feature, or page at any time, and may revise these terms by publishing an updated version with a new effective date. Continued use of UVORA after updated terms are posted indicates your acceptance of the revised terms.
>
> ## 7. Feedback & Submissions
>
> When you voluntarily submit feedback, bug reports, or suggestions through UVORA’s forms or email, you confirm that you have the right to share that content and grant UVORA permission to review and use non-personal ideas and suggestions to improve the platform without obligation or compensation. Personal details submitted with your message are handled solely in accordance with the Privacy Policy.
>
> ## 8. Operator Identity & Contact
>
> UVORA is published and operated independently under the public name **UVORA** (“the Operator”). UVORA does not represent itself as a registered company or corporate entity. For general support, privacy enquiries, grievances, or copyright/takedown requests, contact `uvora.contact@gmail.com` or use the Contact Us form (`/contact?from=/terms`).
>
> ## 9. Governing Law & Jurisdiction
>
> These terms are governed by the laws of India, without regard to conflict-of-law principles. Subject to any legally required jurisdictional exceptions or non-waivable statutory consumer protections, disputes arising in connection with UVORA are subject to the jurisdiction of the courts in Chennai, Tamil Nadu, India.
>
> *Internal navigation links:* Read Privacy Policy (`/privacy`) · Copyright Policy (`/copyright`) · Help Centre (`/help`) · Contact & Support (`/contact`)

---

### 1.2 Privacy Policy (`/privacy`, alias `/legal/privacy`)

**Source file:** `src/pages/PrivacyPolicyPage.tsx` (lines 1–309)  
**Routes:** `/privacy` (canonical, `index, follow`) and `/legal/privacy` (`noindex, follow`, canonical `/privacy`) — `src/app/routes.tsx:462-469, 478-485`, `src/lib/seo/routeMetadata.ts:786-807`.

> Effective December 23, 2026
>
> # Privacy Policy
>
> Plain-language description of how UVORA V1.0 handles files, browser storage, and external font requests.
>
> UVORA is operated independently under the public name UVORA (“the Operator”) and applies the laws of India, subject to legally required jurisdictional exceptions. For privacy, grievance, or data requests, email `uvora.contact@gmail.com`. This policy describes actual product practices.
>
> ## 1. Browser-Local File Processing (RAM Only)
>
> Every active tool in File & Document Studio processes your files strictly inside your browser’s temporary memory (RAM). Files you open, inspect, edit, convert, compare, or package into ZIP archives are **never uploaded** to a UVORA server. Closing or refreshing the tab clears active in-memory files.
>
> ## 2. No Accounts, Advertising, or Cross-Site Tracking
>
> UVORA V1.0 has no user accounts, no cloud file storage, no advertising scripts, and no third-party behavioral or cross-site analytics trackers. (See Section 6 for aggregate, cookie-free Cloudflare Web Analytics.) However, browser-local processing does not mean absolute network anonymity: loading the website itself sends standard HTTP request metadata (such as IP address, browser user agent, and requested page path) to the static hosting provider (Cloudflare Pages).
>
> ## 3. External Font Stylesheets & Offline Caching
>
> To load typography (`Bricolage Grotesque`, `Plus Jakarta Sans`, `Newsreader`, and `JetBrains Mono`), `index.html` currently requests stylesheet and font assets from Google Fonts (`fonts.googleapis.com` and `fonts.gstatic.com`). Like any standard web asset request, your browser sends standard HTTP metadata (such as IP address and user agent) to Google’s font CDN. No file contents or user inputs are ever shared in those requests.
>
> Unicode PDF exports fetch an open-licensed font (`NotoSans-Regular.ttf`) same-origin from UVORA’s host rather than from a third party. A same-origin service worker (`uvora-shell-v2`) caches core app-shell files and visited static assets to help screens reopen reliably; it skips `/api/` and cross-origin requests. UVORA does not claim guaranteed full offline operation on first visit or for uncached routes and external links.
>
> ## 4. Local Browser Storage Keys
>
> UVORA writes only to the following namespaced `localStorage` and `sessionStorage` keys in your browser (zero IndexedDB databases are created):
>
> | Key | Exact Stated Purpose |
> | :--- | :--- |
> | `uvora_settings_v1` | Stores your theme preference, accent color, layout density, text size, accessibility toggles, dock mode, and search preferences. |
> | `uvora_theme_v1` | Stores the initial light/dark theme mode read at page load to prevent visual flashing. |
> | `uvora_library_v1` | Stores locally saved bookmarks, custom collections, reading history, and optional user-saved text file snapshots (binary files remain RAM-only) from workspace routes. |
> | `uvora_recent_searches_v1` | Stores optional recent search terms inside your browser. Can be cleared anytime in Settings. |
> | `uvora_notes_v1` | Stores notes created inside the legacy Quick Notes tool locally on your device. |
> | `uvora_focus_v1` | Stores tasks and timer preferences created inside the legacy Focus Timer tool locally on your device. |
> | `uvora_flashcards_v1` | Stores custom study flashcards created inside the legacy Education view locally on your device. |
> | `uvora_discover_shortlist_v1` | Stores products you bookmark inside the Discover directory locally on your device. |
> | `uvora_howto_progress_v1` | Stores optional step-completion checkmarks inside How-To guides locally in this browser. |
> | `uvora_studio_prefs_v1` | Stores your pinned File & Document Studio tools and recently opened tools locally in this browser. |
> | `uvora_reading_list_v1` | Stores saved articles and reading-list bookmarks across How-To guides, Tech briefings, and Explainers locally in this browser. |
> | `uvora_chunk_reload_guard_v1 (sessionStorage)` | Prevents reload loops during lazy-loaded route recovery after a new deployment; cleared automatically when the tab closes. |
>
> ## 5. Contact Us & Feedback Form Submissions
>
> Unlike File & Document Studio (which runs strictly in local browser memory), using the Contact Us (`/contact`) or Feedback (`/feedback`) forms submits the details you choose to enter to UVORA’s serverless API endpoints (`/api/contact` and `/api/feedback`) hosted on Cloudflare Pages Functions:
>
> - **Information collected:** Optional name, reply email (required on Contact Us; optional on Feedback), enquiry or feedback category, optional subject/summary, message text, optional reproduction steps, originating page/tool route, submission timestamp, and pre-selected (opt-out) concise browser context on Feedback (browser family, OS family, and viewport size — uncheck before submitting to omit). For abuse protection, request IPs are HMAC/SHA-256 hashed using temporary or environment-held secrets and are not stored in raw form. Client idempotency keys are stored only as SHA-256 hashes to prevent accidental duplicate records. Uploaded file contents, filenames, document metadata, and passwords are never collected automatically.
> - **Purpose:** Receiving, reviewing, responding to, and resolving enquiries, bug reports, product feedback, and editorial, copyright, or privacy requests.
> - **Database storage & optional notifications:** When the operator binds the `UVORA_DB` Cloudflare D1 database, valid Contact and Feedback submissions are stored persistently in Cloudflare D1 (a Cloudflare serverless SQL database) and viewed only by the site operator inside the password-protected `/admin` inbox, along with optional private administrator notes. Public visitors receive zero cookies; a strict `HttpOnly; Secure; SameSite=Strict` session cookie (`__Host-uvora_admin_session`) is issued exclusively when the administrator signs in to `/admin`. An operator-configured transactional email provider (supported adapters: Resend or Brevo) may optionally send a plain-text notification after storage succeeds; optional bot verification may use Cloudflare Turnstile if enabled. On deployed Cloudflare Pages hosts, `UVORA_DB` database storage is required — there is no email-only or in-memory fallback. If `UVORA_DB` is unbound (such as in Preview deployments) or unavailable, the endpoint returns HTTP 503 (`STORAGE_UNAVAILABLE`) before reading the request body and preserves your draft locally. If storage succeeds and an optional email notification fails, your saved submission remains in Cloudflare D1. Static or local preview environments without serverless API support do not run Cloudflare Pages Functions; messages can still be copied or downloaded locally.
> - **Operational governance & deletion audit records:** Manual administrator actions record minimal operational logs in Cloudflare D1: `deletion_events` (written on individual record deletion) stores a SHA-256 hash of the submission ID (a hashed identifier, not the raw ID), submission type, category, deleted note count, fixed action/reason code, source (`admin_manual`), nullable run reference, and timestamp; `governance_events` (written when a legal hold is set or released) stores a SHA-256 hash of the submission ID, type, category, action, sanitized operator-supplied hold reason (operators are instructed not to enter personal data), source, and timestamp. Neither table stores message text, names, emails, subjects, private notes, raw submission IDs, or IP addresses. Two additional schema tables (`cleanup_runs` and `retention_locks`) exist for isolated dry-run cleanup testing only; automatic scheduled cleanup is not connected to Production and is not enabled. Because hashed identifiers and operator reason text exist, these records are described as minimal operational/pseudonymous records rather than anonymous data.
> - **Retention period:** Contact and Feedback submissions stored in Cloudflare D1 are kept for a **minimum of 28 days after an issue is marked solved**. This 28-day period is a minimum retention commitment — not an automatic deletion date. Automatic deletion remains disabled, and records stay stored until reviewed and manually removed after the minimum period. Legal holds, protected categories (privacy and copyright submissions), and applicable legal obligations are preserved. Inbound emails sent directly to `uvora.contact@gmail.com` (and any optional outbound server notification emails or provider logs, if enabled separately) are governed by the respective mailbox and provider retention settings outside D1.
> - **Privacy & grievance requests:** You may submit a privacy, data, or grievance request by emailing `uvora.contact@gmail.com` or using the Contact Us form (`/contact?from=/privacy`) (select “Privacy request”) when the submission service is active. Direct email is a separate inbound channel from optional automated notification emails sent by the server.
> - **Governing law & jurisdiction:** This policy is governed by the laws of India. Subject to legally required jurisdictional exceptions, privacy-related disputes fall under the jurisdiction of the courts in Chennai, Tamil Nadu, India.
>
> ## 6. Privacy-First Analytics
>
> Custom in-app event telemetry remains **disabled by default** in UVORA V1.0. For aggregate traffic and performance metrics (page views and Core Web Vitals), UVORA’s Content Security Policy permits Cloudflare Pages’ automatic **Cloudflare Web Analytics** integration when enabled on the deployed host. Cloudflare Web Analytics operates without cookies, `localStorage`, or cross-site fingerprinting, and its presence on any live deployment depends on the host configuration and the visitor’s browser privacy settings.
>
> UVORA never transmits file contents, filenames, document metadata, passwords, email addresses, raw search queries, or form message text to analytics. Application error boundaries write sanitized diagnostic codes only to your browser’s local console; no remote error-reporting service is configured.
>
> ## 7. Clearing Your Data
>
> You can inspect byte usage and clear saved local data at any time from Settings or via your browser’s site-data controls.
>
> *Internal link:* Open Privacy & Storage in Settings (`/settings`)

---

### 1.3 Copyright, Attribution & Takedown Policy (`/copyright`)

**Source file:** `src/pages/CopyrightPage.tsx` (lines 1–112)  
**Route:** `/copyright` (`index, follow`) — `src/app/routes.tsx:494-501`, `src/lib/seo/routeMetadata.ts:816-822`.

> *Back link:* Back to Home (`/`)
>
> Policy & Attribution · Last updated 2026-12-23
>
> # Copyright, Attribution & Takedown Policy
>
> How UVORA creates original content, references third-party software factually, handles attributions, and responds to rights-holder requests.
>
> ## 1. Original UVORA Content
>
> Unless attributed otherwise, UVORA’s product descriptions, How-To guides, Tech briefings, Explainers, interface design, and code are original works written or developed for UVORA. We do not scrape, mirror, or republish full third-party articles, vendor marketing copy, or paywalled research.
>
> ## 2. Third-Party Product Names & Official Links
>
> The Discover directory references real third-party tools and open-source projects strictly for factual identification, education, and comparison. All product names, trademarks, and trade names remain the property of their respective owners. UVORA does not claim affiliation, sponsorship, or endorsement from listed makers and links directly to official sites and primary documentation.
>
> UVORA intentionally avoids copying vendor logos or third-party promotional screenshots into the directory without permission or clear open licences.
>
> ## 3. Fair Dealing & Reference Context (India)
>
> UVORA operates with awareness of copyright principles including fair dealing for criticism, review, reporting, and private study under Section 52 of the Indian Copyright Act, 1957. References remain factual, proportionate, original in expression, and accompanied by clear outbound attribution. This summary is informational and does not constitute legal advice.
>
> ## 4. Open-Source Libraries & Assets
>
> UVORA’s browser-local utilities rely on open-source software packages distributed under their respective licences (such as MIT, Apache-2.0, MPL-2.0, and BSD). Individual licence terms stay preserved inside project dependency notices, and the compiled notice inventory is published at Third-Party Notices (`/third-party-notices.txt`).
>
> ## 5. Request a Correction or Takedown
>
> If you are a rights holder or maker and believe a UVORA page misstates factual information, uses protected material improperly, or needs removal or updated attribution, email `uvora.contact@gmail.com` or prepare a structured request via our Contact Us form. Include the exact URL, the nature of your claim, and the preferred correction or official replacement link.
>
> Direct email (`uvora.contact@gmail.com`) is UVORA’s dedicated public contact address for copyright, attribution, and takedown notices, separate from any optional server notification email service. You may also use the Contact Us form (category: “Copyright or content concern”); if the submission service is unavailable on this host, you can copy or download your structured notice locally.
>
> *Action button:* Open Contact & Takedown Form (`/contact?from=/copyright`)

---

### 1.4 Editorial Policy, Verification & Corrections (`/editorial-policy`, aliases `/about/editorial-policy`, `/corrections`)

**Source file:** `src/pages/EditorialPolicyPage.tsx` (lines 1–132)  
**Routes:** `/editorial-policy` (canonical, `index, follow`), `/about/editorial-policy` (`noindex, follow`, canonical `/editorial-policy`), `/corrections` (`index, follow`, renders same component) — `src/app/routes.tsx:502-525`, `src/lib/seo/routeMetadata.ts:823-844`.

> *Back link:* Back to Home (`/`)
>
> Editorial Standards · Last reviewed 2026-12-23
>
> # Editorial Policy, Verification & Corrections
>
> How UVORA researches, labels, verifies, and corrects entries across Discover, How-To, Tech, and Explainers.
>
> ## 1. Source Verification Rules
>
> Every Discover profile, Tech briefing, How-To tutorial, and Explainer cites primary references wherever possible — official product pages, pricing pages, privacy policies, standards specifications (ISO, IETF RFC, W3C), and official documentation repositories. We stamp explicit verification dates instead of implying live automated tracking.
>
> ## 2. Separation of Facts and Unknowns
>
> In UVORA Tech briefings, confirmed facts are separated visibly from open questions or changing details. Where pricing, mobile quotas, or vendor policies vary, entries explicitly direct readers to confirm current terms on the maker’s official page.
>
> ## 3. No Fake Metrics, Ratings, or Reviews
>
> UVORA never publishes invented star ratings, fabricated user counts, synthetic testimonials, fake view counters, or placeholder "trending" tickers. Product profiles describe real strengths, honest limitations, and who a tool does or does not fit.
>
> ## 4. Sponsorship, Affiliate & AI-Assistance Transparency
>
> - **No paid rankings in V1:** UVORA V1 does not run sponsored placements, affiliate links, or paid directory listings. If that changes in future releases, disclosures will appear explicitly on the relevant page.
> - **AI-assisted drafting:** Where drafting tools assist research structuring or editing, claims and outbound URLs are checked against primary references and kept accountable under UVORA’s editorial standards.
>
> ## Public Corrections Log
>
> Scope note: In V1.0, this automated log reads correction entries attached to UVORA Tech briefings. Factual corrections across Discover, How-To guides, and Explainers are also updated directly on the affected page when verified.
>
> *(Dynamic: renders `TECH_ARTICLES.flatMap((art) => art.correctionLog)`.)*  
> No substantive editorial corrections have been logged on UVORA Tech briefings since the V1 launch (2026-12-19). When factual updates or link fixes are made, they are recorded transparently here and on the affected page.
>
> *Links:* Report an error or outdated source → (`/contact?from=/editorial-policy`) · `uvora.contact@gmail.com`

*(Note for reviewer: The Public Corrections Log reads only `TECH_ARTICLES` (`src/data/knowledge/index.ts`), not Discover profiles, How-To guides, or Explainers.)*

---

### 1.5 Third-Party Notices (`/third-party-notices.txt`)

**Source files:** `THIRD_PARTY_NOTICES.md` and `public/third-party-notices.txt` — **byte-identical** (`22,015` bytes each, verified SHA-256: `7eb335f6c6570b32397b21620db80326372ebf010eebc997b889a0cca2ff5894`). Complete verbatim text below:

---

# Third-Party Notices

This document records third-party software libraries, bundled fonts, and externally loaded font families used by **UVORA** (`really-aks/UVORA`). Versions and licence identifiers were verified directly from the installed `node_modules` packages, `package-lock.json`, `public/fonts/OFL.txt`, and upstream font licence files as of **2026-12-21** (re-verified for `react`, `react-dom`, `react-router`, `motion`, `@pdf-lib/fontkit`, `wrangler`, and `playwright-core` on **2026-12-23**).

> **Important Notice:** This file is an engineering attribution inventory, **not legal advice and not a legal certification**. Final licence compliance review, trademark checks, and any unresolved items listed in Section 6 remain the responsibility of the project operator and qualified legal counsel prior to commercial distribution or policy publication.

---

#### 1. Browser-Distributed Direct Runtime Dependencies

These packages are directly imported by UVORA's browser application code and may be bundled into `dist/`.

| Package | Installed Version | Declared Licence | Copyright / Attribution Summary | Evidence Source |
| :--- | :--- | :--- | :--- | :--- |
| `react` | `19.3.1` | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. | `node_modules/react/LICENSE` |
| `react-dom` | `19.3.1` | MIT | Copyright (c) Meta Platforms, Inc. and affiliates. | `node_modules/react-dom/LICENSE` |
| `react-router` | `8.5.3` *(installed)* / `8.5.4` *(lockfile)* | MIT | Copyright (c) React Training LLC 2015-2019; Remix Software Inc. 2020-2021; Shopify Inc. 2022-2023. | `node_modules/react-router/LICENSE.md`; `package-lock.json` |
| `motion` | `12.43.0` | MIT | Copyright (c) 2024 Motion B.V. | `node_modules/motion/LICENSE.md` |
| `lucide-react` | `0.546.0` | ISC | Portions copyright (c) Cole Bemis 2013-2023 as part of Feather (MIT). All other copyright (c) Lucide Contributors 2025. | `node_modules/lucide-react/LICENSE` |
| `pdfjs-dist` | `6.5.438` | Apache-2.0 | Mozilla PDF.js distribution under Apache License, Version 2.0. | `node_modules/pdfjs-dist/LICENSE` |
| `pdf-lib` | `1.17.1` | MIT | Copyright (c) 2019 Andrew Dillon. | `node_modules/pdf-lib/LICENSE.md` |
| `@pdf-lib/fontkit` | `1.1.1` | MIT *(declared; see Section 6)* | Fork of `foliojs/fontkit` (upstream MIT, Copyright (c) 2014-present Devon Govett) maintained by Andrew Dillon. Standalone `LICENSE` file omitted from npm tarball and `Hopding/fontkit` repo root. | `node_modules/@pdf-lib/fontkit/package.json`, `README.md`; upstream `foliojs/fontkit` `LICENSE` |
| `jszip` | `3.10.2` | `(MIT OR GPL-3.0-or-later)` — **MIT elected** | Copyright (c) 2009-2016 Stuart Knightley, David Duponchel, Franz Buchinger, António Afonso. See Section 1.1. | `node_modules/jszip/LICENSE.markdown` |
| `qrcode` | `1.5.4` | MIT | Copyright (c) 2012 Ryan Day. | `node_modules/qrcode/license` |

##### 1.1 Dual-Licence Election — `jszip@3.10.2`

`jszip` is dual-licensed under **either** the MIT License **or** GPL-3.0-or-later (`"license": "(MIT OR GPL-3.0-or-later)"` and verified in `node_modules/jszip/LICENSE.markdown`: *"At your choice you may use it under the MIT license *or* the GPLv3 license."*).

**UVORA elects to use and redistribute `jszip@3.10.2` under the MIT License**, which is compatible with UVORA's proprietary/closed or permissive distribution options provided the copyright and permission notice are preserved.

---

#### 2. Browser-Distributed Transitive Runtime Dependencies

Key transitive dependencies pulled in by the direct runtime packages in Section 1 (59 total packages in the resolved runtime dependency tree):

| Package | Installed Version | Declared Licence | Pulled In By | Copyright / Attribution Summary |
| :--- | :--- | :--- | :--- | :--- |
| `scheduler` | `0.28.0` | MIT | `react-dom` | Copyright (c) Meta Platforms, Inc. and affiliates. |
| `@remix-run/route-pattern` | `0.22.1` | MIT | `react-router` | MIT (per `package.json`). |
| `cookie-es` | `3.1.1` | MIT | `react-router` | MIT (per `package.json`). |
| `framer-motion` | `12.43.0` | MIT | `motion` | Copyright (c) 2018 Framer B.V. |
| `motion-dom` | `12.43.0` | MIT | `framer-motion` | MIT (per `package.json`). |
| `motion-utils` | `12.39.0` | MIT | `framer-motion`, `motion-dom` | MIT (per `package.json`). |
| `tslib` | `2.9.1` | 0BSD | `motion`, `framer-motion`, `pdf-lib` | Copyright (c) Microsoft Corporation. |
| `@pdf-lib/standard-fonts` | `1.0.0` | MIT | `pdf-lib` | Copyright (c) 2018 Andrew Dillon. |
| `@pdf-lib/upng` | `1.0.1` | MIT | `pdf-lib` | Copyright (c) 2017 Photopea. |
| `pako` | `1.0.11` | `(MIT AND Zlib)` | `pdf-lib`, `@pdf-lib/*`, `jszip` | JavaScript port: Copyright (C) 2014-2017 Vitaly Puzrin and Andrey Tupitsin (MIT). Original zlib 1.2.8 port: Copyright (C) 1995-2013 Jean-loup Gailly and Mark Adler; (C) 2014-2017 Vitaly Puzrin and Andrey Tupitsin (Zlib). |
| `lie` | `3.3.0` | MIT | `jszip` | Copyright (c) 2014-2018 Calvin Metcalf, Jordan Harband. |
| `immediate` | `3.0.6` | MIT | `lie` | Copyright (c) 2012 Barnesandnoble.com, llc, Donavon West, Domenic Denicola, Brian Cavalier. |
| `readable-stream` | `2.3.8` | MIT | `jszip` | Copyright Node.js contributors. |
| `setimmediate` | `1.0.5` | MIT | `jszip` | Copyright (c) 2012 Barnesandnoble.com, llc, Donavon West, and Domenic Denicola. |
| `dijkstrajs` | `1.0.3` | MIT | `qrcode` | Copyright (C) 2008 Wyatt Baldwin. |
| `pngjs` | `5.0.0` | MIT | `qrcode` | pngjs2 original work Copyright (c) 2015 Luke Page & Original Contributors; derived work Copyright (c) 2012 Kuba Niegowski. |
| `core-util-is` | `1.0.3` | MIT | `readable-stream` | MIT. |
| `inherits` | `2.0.4` | ISC | `readable-stream` | ISC. |
| `isarray` | `1.0.0` | MIT | `readable-stream` | MIT. |
| `process-nextick-args` | `2.0.1` | MIT | `readable-stream` | MIT. |
| `safe-buffer` | `5.2.1` | MIT | `readable-stream`, `string_decoder` | MIT. |
| `string_decoder` | `1.1.1` | MIT | `readable-stream` | MIT. |
| `util-deprecate` | `1.0.2` | MIT | `readable-stream` | MIT. |

Note: `qrcode@1.5.4` also declares `yargs@15.4.1` (MIT) and its CLI helper tree (`cliui`, `decamelize`, `find-up`, `get-caller-file`, `require-directory`, `require-main-filename`, `set-blocking`, `string-width`, `which-module`, `y18n`, `yargs-parser`, `ansi-regex`, `ansi-styles`, `camelcase`, `color-convert`, `color-name`, `emoji-regex`, `is-fullwidth-code-point`, `locate-path`, `p-limit`, `p-locate`, `p-try`, `path-exists`, `strip-ansi`, `wrap-ansi` — all MIT or ISC). These are Node CLI dependencies of `qrcode` and are not imported by browser code.

---

#### 3. Bundled & Externally Loaded Fonts

##### 3.1 Bundled Font Asset (Served from `public/fonts/`)

| Font Family | File | Licence | Copyright Notice | Evidence Source |
| :--- | :--- | :--- | :--- | :--- |
| Noto Sans (Regular) | `public/fonts/NotoSans-Regular.ttf` | SIL Open Font License 1.1 (OFL-1.1) | Copyright 2022 The Noto Project Authors (`https://github.com/notofonts/latin-greek-cyrillic`) | `public/fonts/OFL.txt` (shipped alongside font) |

##### 3.2 Externally Loaded Google Fonts (Loaded via `index.html` stylesheet)

These fonts are requested directly from `fonts.googleapis.com` / `fonts.gstatic.com` at runtime and are **not** bundled inside `dist/`. Copyright headers verified from upstream `google/fonts` `OFL.txt` files:

| Font Family | Licence | Copyright Notice | Upstream Source |
| :--- | :--- | :--- | :--- |
| Bricolage Grotesque | SIL OFL 1.1 | Copyright 2022 The Bricolage Grotesque Project Authors (`https://github.com/ateliertriay/bricolage`) | `google/fonts` `ofl/bricolagegrotesque/OFL.txt` |
| Plus Jakarta Sans | SIL OFL 1.1 | Copyright 2020 The Plus Jakarta Sans Project Authors (`https://github.com/tokotype/PlusJakartaSans`) | `google/fonts` `ofl/plusjakartasans/OFL.txt` |
| JetBrains Mono | SIL OFL 1.1 | Copyright 2020 The JetBrains Mono Project Authors (`https://github.com/JetBrains/JetBrainsMono`) | `google/fonts` `ofl/jetbrainsmono/OFL.txt` |
| Newsreader | SIL OFL 1.1 | Copyright 2020 The Newsreader Project Authors (`http://github.com/productiontype/Newsreader`) | `google/fonts` `ofl/newsreader/OFL.txt` |

---

#### 4. Build-Only, Development, and Platform-Template Tooling (Not Bundled in Browser Output)

These packages exist in `package.json` / `package-lock.json` for local development, TypeScript checking, CSS compilation, Vite bundling, or platform template compatibility. They are **not** shipped inside the browser bundle in `dist/`:

| Package | Role | Notes |
| :--- | :--- | :--- |
| `vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `tailwindcss`, `autoprefixer`, `esbuild` | Build & CSS tooling | Compile-time only; never executed in the browser. |
| `lightningcss@1.33.0`, `lightningcss-linux-x64-gnu@1.33.0` | Transitive CSS compiler (`@tailwindcss/vite`) | **MPL-2.0**. Build-time tool only; no `lightningcss` runtime code is bundled into `dist/`. The compiled CSS emits `--lightningcss-light` / `--lightningcss-dark` custom property names (generated output for `light-dark()` support), and all `MPL-2.0` matches in `dist/` are editorial text inside `CopyrightPage` and knowledge articles referencing open-source licence names. |
| `typescript`, `tsx`, `@types/node`, `@types/react`, `@types/react-dom`, `@types/qrcode`, `@types/express` | TypeScript checking & test runner | Dev-only type definitions and script runner. |
| `wrangler@4.177.0` (`^4.177.0`) | Cloudflare local validation & build CLI (`devDependencies`) | **`MIT OR Apache-2.0`**. Dev-only CLI; never bundled into `dist/`. |
| `playwright-core@1.66.1` (`^1.66.1`) | Browser QA automation (`devDependencies`) | **`Apache-2.0`**. Dev-only QA tooling; never bundled into `dist/`. |
| `@google/genai`, `express`, `dotenv` | Platform template / server capability packages | Not imported anywhere in `src/` or `functions/`. Retained for compatibility with AI Studio platform metadata (`metadata.json` declares `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`). Not bundled into `dist/`. |

---

#### 5. Key Licence Texts & Mandatory Notices

##### 5.1 MIT License (Standard Text)

Applies to `react`, `react-dom`, `scheduler`, `react-router`, `motion`, `framer-motion`, `pdf-lib`, `@pdf-lib/standard-fonts`, `@pdf-lib/upng`, `jszip` (MIT option), `pako` (JS port portion), `qrcode`, and MIT transitive dependencies listed in Sections 1–2 with their respective copyright notices above.

> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

##### 5.2 ISC License (`lucide-react` & Feather Attribution)

> Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2023 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2025.
>
> Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.
>
> THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

##### 5.3 Zlib License (`pako@1.0.11` zlib 1.2.8 Port)

Applies to the zlib port portions of `pako` (`node_modules/pako/lib/zlib/`):

> Copyright (C) 1995-2013 Jean-loup Gailly and Mark Adler
> Copyright (C) 2014-2017 Vitaly Puzrin and Andrey Tupitsin
>
> This software is provided 'as-is', without any express or implied warranty. In no event will the authors be held liable for any damages arising from the use of this software.
>
> Permission is granted to anyone to use this software for any purpose, including commercial applications, and to alter it and redistribute it freely, subject to the following restrictions:
>
> 1. The origin of this software must not be misrepresented; you must not claim that you wrote the original software. If you use this software in a product, an acknowledgment in the product documentation would be appreciated but is not required.
> 2. Altered source versions must be plainly marked as such, and must not be misrepresented as being the original software.
> 3. This notice may not be removed or altered from any source distribution.

##### 5.4 Apache License 2.0 (`pdfjs-dist@6.5.438`)

Licensed under the **Apache License, Version 2.0** (January 2004). Full text is distributed in `node_modules/pdfjs-dist/LICENSE` and available at `https://www.apache.org/licenses/LICENSE-2.0`. UVORA uses `pdfjs-dist` unmodified via its standard build/worker artifacts.

##### 5.5 Zero-Clause BSD / 0BSD (`tslib@2.9.1`)

> Copyright (c) Microsoft Corporation.
>
> Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted.
>
> THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING FROM, OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

##### 5.6 SIL Open Font License 1.1 (`Noto Sans` & External Google Fonts)

The bundled `Noto Sans` font is accompanied by its complete licence text in `public/fonts/OFL.txt`. The four externally loaded Google Fonts (`Bricolage Grotesque`, `Plus Jakarta Sans`, `JetBrains Mono`, `Newsreader`) are licensed under SIL OFL 1.1 (full text at `https://openfontlicense.org` / `https://scripts.sil.org/OFL`).

---

#### 6. Unresolved / Verification-Required Items

The following items require explicit operator confirmation or legal review before launch and are **not** certified complete here:

1. **`@pdf-lib/fontkit@1.1.1` standalone licence file:** Both the installed npm tarball and the `Hopding/fontkit` repository root omit a standalone `LICENSE` file. `package.json` declares `"license": "MIT"`, and `README.md` documents it as a fork of `foliojs/fontkit` (whose upstream `LICENSE` is MIT, `Copyright (c) 2014-present Devon Govett`). **Action required:** Operator/legal counsel should confirm whether written acknowledgement of the fork's MIT status suffices or whether an upstream issue/alternative fontkit source should be evaluated.
2. **Transitive `cookie-es`, `@remix-run/route-pattern`, `motion-dom`, `motion-utils` licence file headers:** Declared `"MIT"` in `package.json`; individual copyright lines should be verified against upstream repositories if distributing source archives outside standard npm resolution.
3. **Visual asset provenance (`aurora_*.jpg` and `src/assets/editorial/*.jpg`) — RESOLVED (operator-confirmed, 2026-12-22):** Previously listed as unresolved under an incorrect path (`src/assets/`). The 4 `aurora_*.jpg` files actually reside in `public/assets/images/` alongside 5 editorial JPEGs in `src/assets/editorial/`. The operator has confirmed all 9 images were AI-generated during UVORA development using Gemini and elected to retain all 9 as-is. See **Section 7** for the exact inventory, decision status, and the distinction between operator confirmation and independently verified generation records or commercial-use terms.
4. **External Google Fonts runtime requests:** While Google Fonts families are SIL OFL 1.1 licensed, loading them from `fonts.googleapis.com` / `fonts.gstatic.com` transmits visitor IP/request metadata to Google — already documented as a privacy/GDPR decision item in UVORA's operational readiness records.
5. **Template dependencies (`@google/genai`, `express`, `dotenv`):** Retained for AI Studio platform metadata compatibility (`MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`). If UVORA is later maintained solely as a standalone static Cloudflare Pages repository, the operator may confirm whether to remove these unused packages and their transitive lockfile entries.
6. **Public hosting of `THIRD_PARTY_NOTICES.md`:** A plain-text copy is now published at `/third-party-notices.txt` (`public/third-party-notices.txt`) and linked from `/copyright` and the site Footer. Keep both files synchronized when updating dependencies.
7. **`react-router` patch-version drift in workspace:** `node_modules/react-router` is currently `8.5.3` while `package-lock.json` resolves `8.5.4` (re-verified `2026-12-23`; no network reinstall performed). Re-running `npm ci` in CI/release builds will align `node_modules` with `package-lock.json` (`8.5.4`).

---

#### 7. Project Visual Assets — Operator-Confirmed Provenance (Resolved 2026-12-22)

- **Decision status:** **RESOLVED / CLOSED** — operator elected to **retain all 9 JPEG assets unmodified**. No further image-origin investigation is scheduled.
- **Operator confirmation:** On **2026-12-22**, the project operator confirmed that all 9 JPEG images listed below were **AI-generated by the operator during UVORA's development using Gemini**.
- **Evidentiary distinction (important):** This entry records **operator-confirmed provenance**, **not** independently verified generation logs and **not** a legal certification of commercial-use rights. No generation prompts, model version IDs, account-tier records, embedded EXIF/XMP/C2PA metadata, or platform-side Gemini/AI Studio session logs exist inside this repository, and none have been reconstructed or invented.
- **Remaining commercial-use / legal considerations (for operator & counsel):** Applicable Gemini/Google terms of service in effect when each image was generated (including any account-tier distinctions), copyrightability / exclusivity limitations for AI-generated works in the target jurisdiction, and any platform watermarking/disclosure expectations (e.g., SynthID or AI-content policy if applicable). *(Update 2026-12-23: unused static import of `studio_workspace_1797705939079.jpg` was removed from `src/assets/editorial/index.ts`; image file retained on disk.)*

| # | Exact Workspace Path | Dimensions | SHA-256 | Current Usage | Provenance Basis |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `public/assets/images/aurora_workspace_hero_1797012911971.jpg` | 1376×768 | `49ca24180dc9978b7be71c64307c62a27145933d18b4e15821bec77d78ff2ba4` | `src/data/spaces.ts` (`HERO_MEDIA`, Explore), `src/data/collections.ts` | Operator-confirmed (AI-generated via Gemini); no independent log in repo |
| 2 | `public/assets/images/aurora_file_studio_1797012913271.jpg` | 1376×768 | `c4146c513f4ff5239dd4281369b3c97f2ab2d34984e9d85fe08761df48fbd3d9` | `src/data/spaces.ts` (`STUDIO_MEDIA.fileStudio`, Tools), `src/data/collections.ts`, `ToolsPage.tsx` | Operator-confirmed (AI-generated via Gemini); no independent log in repo |
| 3 | `public/assets/images/aurora_tech_systems_1797012913628.jpg` | 1376×768 | `7b44760f736e3796a38c708e344d0bb41ab9040f4dcf48fa4ebb774787f0c205` | `src/data/spaces.ts` (`STUDIO_MEDIA.techSystems`, Technology & Answers), `TechnologyPage.tsx` | Operator-confirmed (AI-generated via Gemini); no independent log in repo |
| 4 | `public/assets/images/aurora_learning_editorial_1797012913817.jpg` | 1376×768 | `b1cc56766220269f753c20f649fc8adea8fc150d028dfdde190cb5bb43f54715` | `src/data/spaces.ts` (`STUDIO_MEDIA.learningEditorial`, Education & Resources), `src/data/collections.ts`, `EducationPage.tsx` | Operator-confirmed (AI-generated via Gemini); no independent log in repo |
| 5 | `src/assets/editorial/studio_workspace_1797705939079.jpg` | 1376×768 | `584083e5b73ab84cf24f62dc1da80845336d77f04ee3b56b1624dd3843325956` | Retained on disk (unused static import removed from `src/assets/editorial/index.ts` on 2026-12-23) | Operator-confirmed (AI-generated via Gemini); no independent log in repo |
| 6 | `src/assets/editorial/hero_architecture_1797705940896.jpg` | 1376×768 | `18d50b7f66aaaafb215706fef209ef07c08af58440211ac5e85ef89413ce1b8c` | `src/components/home/HomeHero.tsx` | Operator-confirmed (AI-generated via Gemini); no independent log in repo |
| 7 | `src/assets/editorial/discover_editorial_1797705941670.jpg` | 1200×896 | `05e8f6207af5c5a07d2c91f787dedb5ed14f9b1b759c1560548887ee5e98ab05` | `src/pages/DiscoverPage.tsx` | Operator-confirmed (AI-generated via Gemini); no independent log in repo |
| 8 | `src/assets/editorial/explainers_monograph_1797705941719.jpg` | 1200×896 | `c4426c7abdd6968f650ce394e8fc85207b1bc76129afb7c327be391a7ac477b7` | `src/pages/knowledge/ExplainersIndexPage.tsx` | Operator-confirmed (AI-generated via Gemini); no independent log in repo |
| 9 | `src/assets/editorial/tech_masthead_1797705942153.jpg` | 1376×768 | `eb2adcd5253f27e9aed24d90d8d64d708db5151e2a941ad01f04fc4c17381e60` | `src/components/home/HomeKnowledgeBands.tsx`, `src/pages/knowledge/TechIndexPage.tsx` | Operator-confirmed (AI-generated via Gemini); no independent log in repo |

*(End of verbatim `THIRD_PARTY_NOTICES.md` / `public/third-party-notices.txt`.)*

---

### 1.6 Contact Us Privacy & Submission Disclosures (`/contact`)

**Source file:** `src/pages/ContactPage.tsx` (lines 158–161, 306, 455–478) & `src/lib/contact/submissionClient.ts` (lines 14–21, 134–231).

- **Header description (`ContactPage.tsx:158-161`):**
  > Send a general enquiry, technical support question, partnership message, copyright concern, or privacy request. Submitted securely via `/api/contact` to UVORA’s private inbox when database storage is enabled.
- **Categories offered (`submissionClient.ts:14-21`):** `General enquiry`, `Technical support`, `Business and partnership enquiry`, `Copyright or content concern`, `Privacy request`, `Other`.
- **Message input placeholder (`ContactPage.tsx:306`):**
  > Write your enquiry clearly. Do not include passwords, API keys, or sensitive personal documents.
- **Privacy & Security sidebar (`ContactPage.tsx:456-477`):**
  > **Privacy & Security**
  >
  > Only the fields you type above (plus the originating page path) are sent to `/api/contact`. File Studio documents, filenames, and passwords are never attached or collected.
  >
  > On deployed Cloudflare Pages with the required `UVORA_DB` database bound, your message is saved in UVORA’s private Cloudflare D1 database (and may optionally trigger a plain-text email notification if enabled). There is no email-only fallback if database storage is unavailable. No credentials live in browser code.
  >
  > Contact submissions are kept in Cloudflare D1 for a **minimum of 28 days after an issue is marked solved**. This is a minimum commitment, not an automatic deletion date — automatic deletion is disabled, and legal holds or legal requirements continue to apply. On static or local preview environments without serverless API support, use Copy Draft or Download .txt to save your enquiry.
  >
  > Direct email: `uvora.contact@gmail.com` (for general support, privacy, grievance, copyright, and takedown requests). Direct email is separate from optional outbound server notifications triggered by this form.
  >
  > *Link:* Read Privacy Policy → (`/privacy`)
- **Truthful status notices rendered on submit:** `Enquiry saved` / `Enquiry saved (optional email notification failed)` / `Accepted by delivery service (<provider>)`, `Submission storage unavailable` (HTTP `503 STORAGE_UNAVAILABLE`), `Submission API unavailable on this host` (non-JSON response on static/local preview), `Rate limited` (`429`), `Validation error` (`422`), `Submission failed`.

---

### 1.7 Feedback & Bug Report Privacy Disclosures (`/feedback`)

**Source file:** `src/pages/FeedbackPage.tsx` (lines 57, 90–93, 193–200, 322, 381–391, 543–563) & `src/lib/contact/submissionClient.ts` (lines 30–36, 89–115).

- **Header description (`FeedbackPage.tsx:193-200`):**
  > Share a bug report, feature suggestion, tool improvement, or UX note via `/api/feedback`, or copy/download the report locally as plain text. For general enquiries, copyright, or privacy requests, use Contact Us (`/contact`).
- **Categories offered (`submissionClient.ts:30-36`):** `Bug report`, `Feature suggestion`, `Tool improvement`, `UI/UX feedback`, `General feedback`.
- **Details placeholder (`FeedbackPage.tsx:322`):**
  > Describe the issue or suggestion without pasting file contents, passwords, or private data.
- **Browser context checkbox — defaults to CHECKED (`useState(true)`, `FeedbackPage.tsx:57, 381-391`):**
  > Include minimal browser context (`<Browser> · <OS> · <width>×<height>`). Never includes filenames, file contents, passwords, or browsing history.
- **Plain-text preview privacy footer (`FeedbackPage.tsx:92`):**
  > Privacy note: No uploaded file contents, filenames, document data, or passwords are collected.
- **Privacy & Data Handling sidebar (`FeedbackPage.tsx:544-562`):**
  > **Privacy & Data Handling**
  >
  > Only the fields you enter above (plus the optional minimal browser context if left checked) are sent to `/api/feedback`. Uploaded file contents, filenames, document data, and passwords are never collected.
  >
  > On deployed Cloudflare Pages, `UVORA_DB` (Cloudflare D1) storage is required — there is no email-only fallback if storage is unavailable. If optional server email notifications are enabled separately and fail, a saved report remains stored in D1. Feedback submissions are kept for a **minimum of 28 days after an issue is marked solved**; this is not an automatic deletion date, and automatic deletion remains disabled (legal holds and applicable legal requirements continue to apply).
  >
  > On static or local preview environments without serverless API support, use Copy Draft or Download .txt to save your report, or email `uvora.contact@gmail.com`.
  >
  > *Link:* Read Privacy Policy → (`/privacy`)

---

### 1.8 Other Publicly Accessible Legal, Rights, Disclaimer & User-Protection Notices

1. **Global Footer (`src/components/layout/Footer.tsx:38-40, 121-141`):**
   - `Files processed locally · 0 file bytes uploaded`
   - `© <current year> UVORA. Files processed locally inside your browser.`
   - Links: `Privacy Policy` (`/privacy`), `Terms of Use` (`/terms`), `Corrections Log` (`/corrections`), `Third-Party Notices` (`/third-party-notices.txt`), `Settings` (`/settings`), plus `Editorial Policy` (`/editorial-policy`), `Copyright & Attribution` (`/copyright`), `Contact Us` (`/contact`), `Feedback & Bugs` (`/feedback`), `Help Centre` (`/help`), `About UVORA` (`/about`).
2. **Discover Directory Transparency Note (`src/pages/DiscoverPage.tsx:962-981`):**
   - `All descriptions are independently written by UVORA. Third-party product names belong to their respective owners.`
   - Links: `Editorial Policy` (`/editorial-policy`), `Copyright` (`/copyright`), `Suggest correction` (`/contact?from=/discover`).
3. **File Inspector & Hash Export Receipt Disclaimer (`src/lib/files/engines/fileHashEngine.ts:496`):**
   - `"disclaimer": "Passive magic-byte inspection and Web Crypto hashing only — not an antivirus scan."`
4. **Home Architecture & Standards Band (`src/components/home/HomeStandardsBand.tsx:11-27, 46-48`):**
   - `Browser-local file processing`: "PDFs, spreadsheets, images, and ZIP archives are parsed and transformed inside your browser tab memory rather than uploaded to a UVORA server."
   - `Direct primary sources`: "Directory profiles link directly to official product pages, and technical briefings list the exact specifications, release notes, and documentation checked."
   - `Transparent limits`: "Every File Studio tool documents accepted formats and known browser constraints up front, alongside plain-language privacy and usage policies."
   - Lead copy: "No forced account walls, no sponsored directory placements, and no inflated counters. Everything runs transparently in your browser."
5. **Home Studio Band (`src/components/home/HomeStudioBand.tsx:128`):**
   - `17 operational utilities, zero server uploads.`
6. **About Page Principles (`src/pages/AboutPage.tsx:10-26, 44`):**
   - "UVORA (pronounced *Yoo-VOR-ah*) is a calm, browser-local platform built to handle everyday file workflows and independent software research without accounts, tracking, or unnecessary uploads."
   - "Focused scope": "Every tool listed in the directory genuinely works today. No placeholder buttons, no sample demos pretending to be results, and no inflated claims."
   - "Browser-local first": "Files are inspected, edited, converted, and packaged directly inside your browser memory. Original files on your device are never overwritten."
7. **Help Centre Security & Limits FAQs (`src/pages/HelpPage.tsx:32-88`):**
   - Exact statements on supported formats, deferred/excluded formats (`.doc`, `.xls`, `.ppt`, `RAR/7z/TAR.GZ`, YAML, OCR, PDF-to-Word editing, true PDF redaction, PKI digital signatures, password bypass/cracking, audio/video transcoding, AI rewriting), mobile vs desktop memory ceilings, local-only processing, ZIP traversal/bomb checks, HTML/SVG/XML sanitization, CSV formula-injection neutralization, and corrupt/password failure causes.
8. **Settings Privacy & Storage Notices (`src/pages/SettingsPage.tsx:1251-1253, 1387-1391, 1436-1439, 1510-1512`):**
   - Discloses `localStorage` keys, optional saved text snapshots (`uvora_library_v1`), RAM-only binary file processing, separate offline app-shell cache (`uvora-shell-*`), and portable JSON workspace backup/restore (explicitly excluding `snapshotText`, session guards, and recent search queries — `src/lib/storage/workspaceAppsStorage.ts:304, 342-344`).
9. **SEO / Meta Descriptions for Policy Routes (`src/lib/seo/routeMetadata.ts:751-844`):**
   - `/privacy`: "Plain-language disclosure of RAM-only file processing, exact browser storage keys, font requests, Contact/Feedback form handling, and analytics."
   - `/terms`: "Usage guidelines for UVORA’s browser-local utilities and editorial ecosystem, including device limits and warranty disclaimers."
   - `/copyright`: "Original content standards, factual third-party software naming, fair-dealing context, open-source notices, and rights-holder request instructions."
   - `/editorial-policy`: "How UVORA verifies primary sources, separates facts from unknowns, prohibits fake metrics, discloses AI assistance, and logs corrections."
10. **Editorial Note (distinguished from policy):** `src/data/knowledge/techArticles.ts:233-260` contains an educational briefing titled *"Privacy and Copyright Basics for Independent Digital Platforms Operating in India"* referencing India's Copyright Act, 1957 (Section 52) and Digital Personal Data Protection (DPDP) Act, 2023. That is **editorial knowledge content**, not a UVORA legal policy or compliance representation.

---

## Part 2 — Business and Operator Details Requiring Confirmation

None of the items below are published in the repository or invented here. Each requires direct operator/owner confirmation (and qualified legal counsel review) before wider public launch.

| ID | Detail Requiring Confirmation | Current Repository State | Legal / Regulatory Reason Needed |
| :--- | :--- | :--- | :--- |
| `OP-01` | **Operator's legal identity** (full legal name of individual, sole proprietorship, LLP, or company) | **Owner decision (2026-12-23):** Published publicly as **UVORA** (“the Operator”); personal full name intentionally omitted; no registered company claimed (`TermsPage.tsx`, `PrivacyPolicyPage.tsx`, `Footer.tsx:121`). | Counsel to confirm whether publishing only brand name + contact email satisfies statutory Data Fiduciary / intermediary / consumer-disclosure rules in India and target jurisdictions. |
| `OP-02` | **Individual vs. registered business operation** | **Explicitly disclosed as independent (non-corporate).** No CIN/LLPIN/GST/company claimed (`TermsPage.tsx` §8). | Determines tax, consumer-protection, data-controller, liability, and intermediary-rule obligations. |
| `OP-03` | **Business registration requirements** | **Not confirmed.** Repository assumes free/₹0 launch (`docs/OPERATIONAL_READINESS.md:26`), no paid plans or checkout exist. | Confirm whether free public utility/editorial site triggers registration, GST, shop/establishment, or similar rules if monetized later. |
| `OP-04` | **Public contact / mailing address** | **Not published.** Intentionally omitted (`docs/LEGAL_INFORMATION_REGISTER.md`). | Certain jurisdictions (e.g., EU/UK/India IT Rules, consumer/e-commerce rules, US CAN-SPAM if newsletters added) require a physical or registered office address. |
| `OP-05` | **Dedicated public privacy contact details** | **Published:** `uvora.contact@gmail.com` (`PrivacyPolicyPage.tsx`, `TermsPage.tsx`, `ContactPage.tsx`, `FeedbackPage.tsx`) alongside `/contact`. | Counsel to confirm whether a single Gmail-hosted contact address satisfies DPDP Act / GDPR / Grievance Officer requirements. |
| `OP-06` | **Dedicated copyright / takedown & grievance officer contact** | **Published:** `uvora.contact@gmail.com` (`CopyrightPage.tsx` §5) alongside `/contact?from=/copyright`. | Statutory safe-harbour frameworks (India IT Intermediary Guidelines Rules 2021, US DMCA §512 designation if applicable) may require a named officer and acknowledgment/resolution timelines. |
| `OP-07` | **Applicable governing law and jurisdiction** | **Harmonized (2026-12-23):** **India**, **Courts in Chennai, Tamil Nadu, India** (subject to legally required jurisdictional exceptions) across `/terms`, `/privacy`, and `/copyright` Section 52. | Counsel to confirm final wording, exclusive vs. non-exclusive venue, and consumer-law carve-outs. |
| `OP-08` | **Age restrictions & eligibility (users AND operator)** | **Not addressed** in `/terms` or `/privacy`. Internal register flags minor-operator / guardian oversight as `GUARDIAN / OPERATOR INPUT REQUIRED` (`docs/LEGAL_INFORMATION_REGISTER.md:33, 46`). | If users include children/minors, DPDP Act 2023 (India), GDPR Art. 8 (EU), and COPPA (US) impose parental-consent or data-minimization rules. If the operator is a minor, guardian consent/contractual capacity applies to hosting, domain, email provider, and statutory officer roles. |
| `OP-09` | **Consumer protection obligations** | **Not addressed.** UVORA V1.0 is free (`"price": "0"`, `index.html:84`) with no accounts, ads, subscriptions, or paid placements. | Even free digital services face rules against misleading claims, unfair contract terms, hidden data collection, and unenforceable total exclusions of liability (e.g., India CPA 2019, EU/UK consumer law, Australian Consumer Law). |
| `OP-10` | **Applicable website & digital service regulations** | **Unassessed by counsel.** No formal applicability memo exists. | Confirm applicability of: India IT Act 2000, IT Intermediary Guidelines Rules 2021, DPDP Act 2023 & Rules; EU/UK GDPR & ePrivacy Directive (Google Fonts IP transfer, Cloudflare Web Analytics, pre-checked Feedback context); US state privacy laws (CCPA/CPRA); accessibility laws (RPwD Act / WCAG / EAA / ADA as applicable). |

---

## Part 3 — Privacy and Data Handling (Actual Implementation)

All statements below are verified directly against source files in `src/`, `functions/`, `public/`, `migrations/`, `workers/`, and `index.html`. Unverified remote/Cloudflare states and optional/unconfigured integrations are explicitly marked.

### 3.1 Architecture & End-to-End Data Flow

```text
Visitor Browser
  ├── Static App (HTML/JS/CSS) <──── Cloudflare Pages (HTTPS / HTTP metadata logged by host)
  ├── Webfonts (4 families)    <──── Google Fonts CDN (fonts.googleapis.com / fonts.gstatic.com)
  ├── Unicode PDF Font         <──── Same-origin /fonts/NotoSans-Regular.ttf
  ├── Aggregate Analytics      ────> Cloudflare Web Analytics (automatic Pages injection, cookie-free)
  ├── 17 File Studio Tools     <───> Browser RAM ONLY (zero server upload)
  ├── UI Prefs & Snapshots     <───> Browser localStorage (11 keys) + sessionStorage (1 key)
  ├── Offline Shell Cache      <───> Service Worker Cache Storage (uvora-shell-v2; skips /api/, /admin)
  │
  ├── [Optional Submit] POST /api/contact or /api/feedback
  │     └── Cloudflare Pages Functions (same-origin, 16 KB cap, honeypot, RAM rate limit)
  │           ├── Required: Cloudflare D1 (UVORA_DB -> uvora-admin, table: submissions)
  │           │     └── Missing/unbound DB -> HTTP 503 STORAGE_UNAVAILABLE (fail-closed)
  │           ├── Optional (unconfigured in repo): Resend or Brevo HTTPS API -> Operator mailbox
  │           └── Optional (DO NOT enable alone): Cloudflare Turnstile verify API
  │
  └── [Operator Only] /admin -> /api/admin/*
        └── Cookie: __Host-uvora_admin_session (HttpOnly; Secure; SameSite=Strict)
              └── Cloudflare D1: admin_sessions, admin_login_attempts, submissions,
                                 submission_notes, deletion_events, governance_events,
                                 cleanup_runs (dry-run only), retention_locks (dry-run only)
```

### 3.2 Browser-Local File Processing & Network Uploads

- **Verified implementation:** All 17 active File & Document Studio tools carry `processingMode: 'browser-local'` (`src/lib/files/core/capabilityRegistry.ts`). None of the file-processing engines under `src/lib/files/engines/` import upload endpoints or invoke external network calls (verified exception: `pdfUnicodeFont.ts` fetches `/fonts/NotoSans-Regular.ttf` strictly same-origin, rejecting external URLs — `docs/PRIVACY_DATA_FLOW.md:71`).
- **Source file protection:** Original user files on disk are read via browser `File`/`Blob` APIs and never overwritten; outputs download as newly generated local copies (`src/lib/files/engines/pdfMarkupEngine.ts:6`, `src/pages/HelpPage.tsx:57`).
- **Zero-upload nuance:** While *file contents* are never uploaded, visitors still trigger standard HTTP metadata transmissions to Cloudflare Pages (hosting), Google Fonts (`index.html:92-97`), and Cloudflare Web Analytics (if enabled on the live host).

### 3.3 Browser Storage, Local Snapshots & Service Worker Cache

- **Cookies (public visitors):** `0` cookies set by frontend code (`document.cookie` is not referenced).
- **IndexedDB:** `0` databases created.
- **`localStorage` (`11` keys):** Exact match with Privacy Policy Section 4 (`uvora_settings_v1`, `uvora_theme_v1`, `uvora_library_v1`, `uvora_recent_searches_v1`, `uvora_notes_v1`, `uvora_focus_v1`, `uvora_flashcards_v1`, `uvora_discover_shortlist_v1`, `uvora_howto_progress_v1`, `uvora_studio_prefs_v1`, `uvora_reading_list_v1`).
- **`sessionStorage` (`1` key):** `uvora_chunk_reload_guard_v1` (one-shot lazy-chunk recovery guard; cleared on tab close).
- **Local text snapshots (`src/lib/storage/libraryStorage.ts:11-12`):** Capped at `MAX_SAVED_FILE_SNAPSHOTS = 10` and `MAX_FILE_SNAPSHOT_CHARS = 60_000` characters per snapshot inside `uvora_library_v1`. Binary files remain RAM-only. Note: portable `.json` workspace backup/restore explicitly strips `snapshotText`, session guards, and recent search queries (`src/lib/storage/workspaceAppsStorage.ts:304, 342-344`).
- **Service worker (`public/sw.js`):** Cache name `uvora-shell-v2`; pre-caches `/`, `/theme-init.js`, `/manifest.webmanifest`, `/icon.svg`, `/pwa-192x192.png`, `/apple-touch-icon.png`. Handles **same-origin HTTP(S) `GET` requests only**; explicitly bypasses `/api/*`, `/admin`, `/admin/*`, and all cross-origin requests (`public/sw.js:54-58`). Does not cache uploaded files or admin API responses.

### 3.4 Cloudflare D1 Database Schema & Server-Side Storage

Schema defined across two additive SQL migrations (`migrations/0001_admin_v1.sql` and `migrations/0002_retention_and_deletion.sql`):

| Table | Migration | Key Columns Stored | Personal Data Present? |
| :--- | :--- | :--- | :--- |
| `submissions` | `0001` + `0002` | `id`, `type`, `category`, `name`, `email`, `subject`, `message`, `steps`, `source_path`, `browser_context_json`, `status`, `notification_status`, `notification_provider`, `idempotency_key_hash` (UNIQUE), `created_at`, `updated_at`, `resolved_at`, `archived_at`, `reopened_at`, `retention_anchor_at`, `legal_hold`, `hold_reason`, `hold_set_at` | **Yes** — visitor-supplied `name`, `email`, `subject`, `message`, `steps`, optional `browser_context_json`. No raw IPs or uploaded files. |
| `submission_notes` | `0001` | `id`, `submission_id` (FK `ON DELETE CASCADE`), `note`, `created_at` | **Potentially** — private operator-entered text (max 4,000 chars); operator instructed to avoid duplicating extra PII. |
| `admin_sessions` | `0001` | `id`, `token_hash` (UNIQUE SHA-256), `created_at`, `expires_at`, `last_seen_at`, `revoked_at` | **No raw tokens** — opaque 256-bit token stored solely as SHA-256 digest. |
| `admin_login_attempts` | `0001` | `key_hash` (PK HMAC-SHA-256), `window_started_at`, `attempt_count`, `locked_until`, `updated_at` | **Pseudonymous** — HMAC-hashed IP key; no raw IP stored. |
| `deletion_events` | `0002` | `id`, `submission_id_hash` (SHA-256), `submission_type`, `submission_category`, `deleted_note_count`, `source`, `reason`, `cleanup_run_id`, `deleted_at` | **Minimal pseudonymous operational record** — no message, name, email, subject, note, raw ID, or IP. |
| `governance_events` | `0002` | `id`, `submission_id_hash` (SHA-256), `submission_type`, `submission_category`, `action`, `reason`, `source`, `created_at` | **Minimal pseudonymous operational record** — contains sanitized operator-entered `reason` (max 240 chars); operators told not to enter PII. |
| `cleanup_runs` | `0002` | `id`, `mode`, `status`, timestamps, counts, `error_code` | **No** — isolated dry-run testing metadata only. |
| `retention_locks` | `0002` | `lock_name`, `owner_run_id`, `acquired_at`, `expires_at` | **No** — isolated dry-run concurrency lock only. |

**Migration tracking note:** Operational records note that Production `uvora-admin` historically had `0001` and `0002` applied directly without a Wrangler `d1_migrations` tracking table (`docs/OPERATIONS_RUNBOOK.md:158-159`). Live Production row counts and schema state cannot be checked offline from this workspace.

### 3.5 Contact Us & Feedback Submissions

**Endpoints:** `POST /api/contact` (`functions/api/contact.ts`) and `POST /api/feedback` (`functions/api/feedback.ts`), shared logic in `functions/lib/submission.ts`.

- **Fail-closed storage requirement:** Missing/unbound `UVORA_DB` returns HTTP `503 STORAGE_UNAVAILABLE` **before** reading the request body. No email-only or in-memory fallback exists.
- **Request limits & anti-abuse:** Same-origin check (no wildcard CORS `*`; optional `ALLOWED_ORIGINS`), `application/json` required (`415`), `16 KB` body limit (`413`), hidden honeypot field `website` (`400 SPAM_DETECTED`), `idempotencyKey` hashed via SHA-256 to prevent duplicates, **per-isolate RAM** rate limit of `5` requests / `10` minutes (`429`) keyed by ephemeral HMAC-SHA-256 of `cf-connecting-ip` (not persisted, resets on isolate recycle / not shared globally across edge POPs).
- **Collected fields:** Contact collects optional `name` (max 120), required `email` (max 254), `category`, optional `subject` (max 140), required `message` (10–4,000), sanitized `routePath`. Feedback collects `category`, required `summary` (3–140), required `message` (10–4,000), optional `steps` (max 2,000), optional `replyEmail` (max 254), `routePath`, client `submittedAt`, and **pre-selected (opt-out)** `browserContext` (`<Browser> · <OS> · <width>×<height>`, `null`/omitted if unchecked).
- **Input/output hygiene:** CRLF/control characters stripped on headers and single-line fields; email adapter sends **plain text only** (no HTML rendering). No `console.*` logging in `functions/`.

### 3.6 Admin Dashboard, Authentication, Cookies & Sessions

- **Access model:** Single password-only administrator account (`/admin`, `/api/admin/*`). No multi-user accounts, RBAC, or MFA implemented in V1.
- **Password hashing (`functions/lib/adminAuth.ts`):** Web Crypto `PBKDF2-HMAC-SHA-256` at **`100,000` iterations** (Cloudflare Workers hard ceiling — `MAX_PBKDF2_ITERATIONS = 100_000`), optional `ADMIN_LOGIN_PEPPER` HMAC pre-hash. Hash stored exclusively as an encrypted Cloudflare Pages Production secret (`ADMIN_PASSWORD_HASH`), never in D1 or Git.
- **Login throttling (`functions/lib/adminSecurity.ts`):** D1-backed (`admin_login_attempts`), `5` failed attempts per `15`-minute window → temporary `15`-minute lock keyed by HMAC-SHA-256 IP hash.
- **Session cookie (`functions/lib/adminSession.ts`):** `__Host-uvora_admin_session`, flags `Secure; HttpOnly; SameSite=Strict; Path=/`, `8`-hour absolute TTL, 256-bit random token stored only as SHA-256 hash in `admin_sessions`.
- **CSRF & route protection:** Mutations require strict same-origin check plus custom header `X-UVORA-ADMIN-REQUEST: 1`. Responses carry `Cache-Control: no-store, private`, `Pragma: no-cache`, `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`. Unknown `/api/*` routes return JSON `404` via `functions/api/[[path]].ts` *(local workspace — pending deploy)*.
- **Global session revocation *(local workspace — pending deploy)*:** `POST /api/admin/sessions/revoke-all` (`functions/api/admin/sessions/revoke-all.ts`) requires authentication, same-origin + CSRF header, and strict `{ "confirm": true }`, immediately setting `revoked_at` on every active row in `admin_sessions` and clearing the caller's cookie.
- **Admin API endpoints (inventory):**
  - `GET /api/admin/session`, `POST /api/admin/login`, `POST /api/admin/logout`, `POST /api/admin/sessions/revoke-all` *(local)*
  - `GET /api/admin/submissions` (supports `notificationStatus` filter locally), `GET/DELETE /api/admin/submissions/[id]`, `PATCH /api/admin/submissions/[id]/status`, `POST /api/admin/submissions/[id]/notes`, `PATCH /api/admin/submissions/[id]/hold`
  - `GET /api/admin/retention/summary`, `GET /api/admin/retention/candidates`, `GET /api/admin/retention/runs`, `GET /api/admin/retention/deletions` *(local)*, `GET /api/admin/retention/governance-events` *(local)*

### 3.7 Analytics, Fonts & Third-Party Services

| Service | Role | Data Shared | Status |
| :--- | :--- | :--- | :--- |
| **Cloudflare Pages** | Static hosting, TLS, CDN, edge Functions | Standard HTTP metadata (IP, user agent, URL, timestamp, referrer) | Active (`https://uvora.pages.dev`) |
| **Cloudflare Web Analytics** | Aggregate traffic & Core Web Vitals | Page path, referrer, browser/OS family, country, performance timings (no cookies, no `localStorage`) | Permitted by CSP (`static.cloudflareinsights.com` / `cloudflareinsights.com/cdn-cgi/rum`); live toggle managed in Cloudflare Dashboard |
| **Google Fonts** | Runtime webfonts (4 families) | Standard HTTP request metadata (IP, user agent) to `fonts.googleapis.com` & `fonts.gstatic.com` | **Active** (`index.html:92-97`) |
| **Resend / Brevo** | Optional plain-text submission notification | Submission fields (excl. private admin notes) & operator mailbox | **Adapter implemented; Production config unverified/optional** |
| **Cloudflare Turnstile** | Optional bot challenge | Verification token + client IP | **Server verify code only; NOT enabled** (no frontend widget, no CSP allowlist) |
| **Custom in-app telemetry** | Event taxonomy (`src/lib/analytics/uvoraAnalytics.ts`) | None (`activeTransport = null`, `telemetryEnabled = false`; forbids `file`, `filename`, `content`, `password`, `email`, `message`, `query`, `metadata`, `exif`) | **Disabled by default** |
| **Remote error reporting** | e.g., Sentry | None — browser console only | **Not configured** |

### 3.8 Email Notification Integrations (Optional / Adapter Status)

- **Source file:** `functions/lib/emailProvider.ts`. Supports `resend` (`https://api.resend.com/emails`) and `brevo` (`https://api.brevo.com/v3/smtp/email`) with an 8-second timeout and plain-text payloads only.
- **No secrets in repo:** Configured solely via encrypted Cloudflare Pages environment variables (`.env.example:11-17`). Actual live status in Cloudflare Dashboard is **unverified from this workspace**.
- **Failure preservation:** If D1 storage succeeds and email fails, the submission stays in D1 (`notification_status = 'failed'`, HTTP `200`).
- **Delivery honesty invariant:** `notification_status = 'accepted'` means only that the provider API returned HTTP `2xx`; it **does not** guarantee inbox placement vs. spam filtering (`src/pages/admin/AdminSubmissionPage.tsx:44-45`).
- **Why automated/in-app email retry is disabled:** The adapter sends plain `POST` requests without an `Idempotency-Key` header, and D1 does not store `provider_message_id` or retry lock metadata. Blind retry risks duplicate emails (`src/pages/admin/AdminSubmissionPage.tsx:535-541`).

### 3.9 Data Access, Correction, Deletion, Legal Holds & Retention

- **Visitor-initiated rights requests:** Directed to **`uvora.contact@gmail.com`** or `/contact?from=/privacy` (category `privacy_request`). Direct inbound email provides a backup channel independent of `/api/contact` and `UVORA_DB`.
- **Automatic legal hold on protected categories:** Submissions in categories `privacy_request` and `copyright_content` are automatically marked `legal_hold = 1` on creation/backfill and are **hard-blocked from deletion** in both application code and SQL (`409 RECORD_PROTECTED`). Releasing the hold flag does *not* lift category protection.
- **Manual legal hold / release:** `PATCH /api/admin/submissions/:id/hold` sets or clears `legal_hold` with a sanitized reason (`5–240` chars) and writes a `governance_events` row. Releasing a hold requires explicit confirmation and **never deletes the record**.
- **28-day minimum post-resolution manual deletion guard (Stage 2 implemented 2026-12-23):** `DELETE /api/admin/submissions/:id` and `deleteSubmissionAtomically()` (`functions/lib/adminSubmissions.ts`, `functions/lib/retentionPolicy.ts`) atomically enforce `retention_anchor_at + 28 days <= now` on resolved records and archived records with a valid original resolution anchor (`409 RETENTION_WINDOW_ACTIVE`). Reopening resets `resolved_at` and `retention_anchor_at`, restarting the 28-day floor on re-resolution. Active (`new`/`reviewing`) and unanchored records are blocked from standard manual deletion. **No unapproved exceptions (`erasure_request`, `spam_or_duplicate`, `test_data_cleanup`) bypass the 28-day floor** until legal counsel confirms them. **No bulk-delete endpoint exists.**
- **Protected-category deletion limitation:** Erasure of an actual `privacy_request` or `copyright_content` record itself is intentionally blocked in the UI and API. Any post-legal-review erasure requires an owner-approved controlled manual D1 procedure (`docs/OPERATIONS_RUNBOOK.md`).
- **Automatic deletion remains DISABLED:** `evaluateRetentionEligibility()` unconditionally returns `eligible: false` (`policy_not_approved`) unless explicitly passed `policyApproved: true` and positive `retentionDays`. `updated_at` is never used as a retention clock. `workers/retention-cleanup` has **no Cron Trigger**, **no Production D1 binding**, and refuses live mode.
- **External mailbox / provider copy caveat:** Deleting a record in D1 does **not** delete emails in `uvora.contact@gmail.com` or optional Resend/Brevo notification logs. Manual cleanup is required.

### 3.10 Security Controls & Headers (Implemented vs Optional / Unconfigured)

| Control | Status | Evidence |
| :--- | :--- | :--- |
| HTTPS + HSTS (`max-age=31536000; includeSubDomains`) | Implemented (`public/_headers:6`) | Live TLS confirmed in prior audits |
| Strict CSP (`object-src 'none'`, `frame-ancestors 'self'`, `base-uri 'self'`, `form-action 'self'`) | Implemented (`public/_headers:7`) | Allows `'unsafe-inline'` in `style-src` and `static.cloudflareinsights.com` / `fonts.googleapis.com` / `fonts.gstatic.com` |
| `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy` | Implemented (`public/_headers:2-5`) | Disables camera, microphone, geolocation, payment |
| Admin `no-store, private`, `noindex, nofollow`, `same-origin` Referrer | Implemented (`public/_headers:38-60`, `adminSecurity.ts`) | Verified on `/admin` and `/api/admin/*` |
| Unknown `/api/*` JSON `404` (no SPA fallback) | Implemented locally (`functions/api/[[path]].ts`) | **Pending deployment** |
| Parameterised SQL queries & LIKE escaping | Implemented (`functions/lib/adminSubmissions.ts:6-7`) | Verified by security test suite |
| Global edge WAF / distributed Rate Limiting Rules | **Not configured in repo** | Only per-isolate RAM limiter exists (`5 req / 10 min`) |
| Cloudflare Turnstile CAPTCHA | **Server-only, NOT enabled** | Do NOT set `TURNSTILE_SECRET_KEY` without frontend widget + CSP update |
| Multi-Factor Authentication (MFA) for `/admin` | **Not implemented** | Single password-only login in V1 |
| Automated encrypted backups / disaster recovery | **Not configured** | Intentionally excluded from current ₹0 scope |

---

## Part 4 — Intellectual Property

### 4.1 UVORA Brand & Naming Considerations

- Brand name: **UVORA** (pronounced *Yoo-VOR-ah*), tagline *"One place. Endless possibilities."*
- **No trademark search or registration evidence** exists inside this repository (`THIRD_PARTY_NOTICES.md:5` notes trademark checks remain the operator's responsibility).
- Legal reviewer should evaluate trademark clearance across target classes (software/SaaS utilities, online publishing/education) and jurisdictions before major marketing or commercial launch.

### 4.2 Website Content Ownership

- Original written content (Discover profiles, How-To guides, Tech briefings, Explainers), UI design, and application code are claimed as original works developed for UVORA (`src/pages/CopyrightPage.tsx:30-35`).
- **Editorial AI-assistance disclosure:** `EditorialPolicyPage.tsx:83-86` explicitly discloses that drafting tools may assist research structuring or editing under human source verification. Reviewer should advise on copyrightability implications for AI-assisted editorial text in target jurisdiction(s).
- **Operator ownership gap:** Because no legal entity or individual owner is published, legal copyright holder attribution currently reads simply `© <year> UVORA.` (`src/components/layout/Footer.tsx:121`).

### 4.3 Software & Third-Party Dependency Licences

- Full compiled inventory of **10** direct browser runtime deps, **23+** key transitive browser runtime deps (`59` resolved packages), build-only tooling, and font licences appears verbatim in **Section 1.5** (`THIRD_PARTY_NOTICES.md` / `public/third-party-notices.txt`).
- **Key licence hygiene facts for counsel:**
  - `jszip@3.10.2` is dual-licensed `(MIT OR GPL-3.0-or-later)`; UVORA explicitly **elects MIT** (`THIRD_PARTY_NOTICES.md:26-30`).
  - `pdfjs-dist@6.5.438` is **Apache-2.0** (requires preserving licence notice and unmodified/marked status).
  - `pako@1.0.11` is `(MIT AND Zlib)`.
  - `lightningcss@1.33.0` is **MPL-2.0** (build-time CSS compiler only; not bundled as runtime code).
  - **`@pdf-lib/fontkit@1.1.1` gap:** `package.json` declares MIT, but standalone `LICENSE` file is omitted from the npm tarball and `Hopding/fontkit` repo root (upstream `foliojs/fontkit` is MIT).
  - **Transitive copyright header check:** `cookie-es`, `@remix-run/route-pattern`, `motion-dom`, and `motion-utils` declare MIT in `package.json`; individual copyright headers not separately archived.
  - **Unused template packages:** `@google/genai`, `express`, `dotenv` sit in `package.json` (not imported in `src/` or `functions/`); `wrangler` (`MIT OR Apache-2.0`) and `playwright-core` (`Apache-2.0`) are dev-only.
  - **Lockfile drift:** `node_modules/react-router` is `8.5.3` while `package-lock.json` resolves `8.5.4` (`npm ci` aligns).

### 4.4 Image Provenance & AI-Generated Asset Disclosures

- **9 JPEG visual assets** (4 in `public/assets/images/aurora_*.jpg` and 5 in `src/assets/editorial/*.jpg`; exact paths, dimensions, and SHA-256 hashes in **Section 1.5, item 7**) were **operator-confirmed on 2026-12-22 as AI-generated using Gemini** during UVORA development.
- **Unused import note:** `src/assets/editorial/studio_workspace_1797705939079.jpg` remains on disk though its static import was removed on 2026-12-23.
- **Evidentiary gap:** No generation prompts, model IDs, account-tier records (free vs. paid/commercial), EXIF/XMP/C2PA metadata, or platform session logs exist in the repository.
- **5 brand/icon PNG assets + 1 SVG not covered by the JPEG provenance entry** (`docs/LEGAL_INFORMATION_REGISTER.md:63`): `public/apple-touch-icon.png` (`14,819 B`), `public/og-image.png` (`476,965 B`), `public/pwa-192x192.png` (`17,030 B`), `public/pwa-512x512.png` (`61,376 B`), `public/pwa-maskable-512x512.png` (`40,612 B`), and `public/icon.svg` (`1,774 B`). Confirm authorship/creation tool separately if needed.
- **Missing public disclosure:** Public pages do **not** currently disclose that hero/editorial JPEG illustrations are AI-generated. Counsel should advise whether disclosure is required or advisable to avoid implying commissioned photography.
- **Commercial-use & copyrightability:** Confirm applicable Google/Gemini Terms of Service in effect at generation time and note that purely AI-generated images may receive limited or no copyright exclusivity depending on jurisdiction.

### 4.5 Copyright Complaint, Takedown & Counter-Notice Considerations

- Current public notice (`src/pages/CopyrightPage.tsx`) directs rights holders to **`uvora.contact@gmail.com`** or `/contact?from=/copyright` (category `copyright_content`) and requests: exact URL, nature of claim, and preferred correction or replacement link.
- **Remaining gaps for counsel:**
  - Confirm whether a named Grievance Officer / statutory agent designation (India IT Rules 2021 / US DMCA §512 if applicable) is required in addition to `uvora.contact@gmail.com`.
  - Confirm acknowledgment and takedown response SLA (e.g., 24 h / 15 days under Indian IT Rules if applicable) and counter-notice wording.
- **Jurisdiction harmonized (2026-12-23):** `/terms`, `/privacy`, and `/copyright` Section 52 now align on India governing law and courts in Chennai, Tamil Nadu, India (subject to legally required exceptions).

### 4.6 User-Submitted Content Ownership & Permitted Use

- **Studio files:** Processed locally in browser RAM; UVORA never receives them. Terms Section 2 states users retain all ownership and rights (`TermsPage.tsx:36-45`).
- **Contact & Feedback submissions:** Terms Section 7 now grants UVORA permission to review and use voluntary non-personal feedback/suggestions without obligation or compensation, while personal details stay governed by the Privacy Policy. Counsel should review licence scope.

---

## Part 5 — Product and Liability Review

### 5.1 Active File & Document Studio Capabilities (17 Tools)

Verified from `src/lib/files/core/capabilityRegistry.ts` (`ACTIVE_FILE_STUDIO_PRODUCTS`, all `processingMode: 'browser-local'`):

| # | Category | Tool Title | Route | Input Formats | Output Formats | Key Built-In Limitations (from registry) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Documents | Text, Markdown & HTML Viewer / Editor | `/spaces/tools/text-viewer` | TXT, MD, HTML (≤5 MB) | TXT, MD, HTML | UTF-8 only; HTML defaults to source, preview strips scripts/styles/forms/handlers/remote images; no RTF |
| 2 | Documents | DOCX Document Reader | `/spaces/tools/document-reader` | DOCX (magic-byte checked) | TXT, MD | Read-only; no legacy `.doc`, macros, or encrypted files; complex layout/headers/footers/pagination omitted |
| 3 | Documents | Text Utilities | `/spaces/tools/text-utilities` | Text / TXT / MD (≤2 MB) | TXT | Deterministic transforms only; no AI rewriting, grammar, or translation |
| 4 | Spreadsheets | CSV / TSV Viewer & Editor | `/spaces/tools/csv-tsv-viewer` | CSV, TSV | CSV, TSV, JSON | Raw string values (preserves leading zeros); formula-injection apostrophe prefix enabled by default on export |
| 5 | Spreadsheets | XLSX & ODS Spreadsheet Viewer | `/spaces/tools/spreadsheet-viewer` | XLSX, ODS (magic-byte checked) | CSV | Read-only; no macros/VBA, charts/pivots, or formula recalculation (cached values only); caps: 30 sheets, 20,000 rows, 200 cols, 250,000 cells |
| 6 | PDF | PDF Viewer & Reader | `/spaces/tools/pdf-viewer` | PDF (magic-byte checked) | TXT | Read-only; no OCR, no editing, no password bypass; embedded PDF JS disabled |
| 7 | PDF | PDF Organizer (Merge, Split & Reorder) | `/spaces/tools/pdf-organizer` | PDF (1–20 files) | PDF, ZIP | Password-encrypted PDFs must be unlocked first; outputs new copy |
| 8 | PDF | PDF Markup & Watermark | `/spaces/tools/pdf-markup` | PDF (magic-byte checked) | PDF | **Visual overlays do NOT redact underlying text and are NOT cryptographic PKI signatures**; does not edit existing paragraph text |
| 9 | PDF | PDF Converter | `/spaces/tools/pdf-convert` | PDF, PNG, JPG, WebP, TXT, MD (≤30 files) | PDF, PNG, JPEG, ZIP | Device-tier batch page caps; no OCR; no PDF-to-editable Office |
| 10 | Images | Image Viewer & Inspector | `/spaces/tools/image-inspector` | PNG, JPG, WebP, GIF, BMP, SVG | TXT, JSON | Sanitized SVG preview (strips scripts, DTD/ENTITY, handlers, external URLs); no EXIF editing |
| 11 | Images | Image Converter, Resize & Crop | `/spaces/tools/image-converter` | PNG, JPG, WebP, GIF, BMP (≤25 files) | PNG, JPG, WebP, ZIP | Animated GIF exports static first frame only; pixel caps 4096 px/16.8 MP mobile, 8192 px/40 MP desktop |
| 12 | Archives | ZIP Archive Inspector & Creator | `/spaces/tools/zip-archive-studio` | ZIP (or files to pack) | ZIP, extracted files | Standard ZIP only (no RAR/7z/TAR.GZ); encrypted entries & zip-bomb/traversal paths blocked |
| 13 | Utilities | File Inspector & Hash Calculator | `/spaces/tools/file-inspector-hash` | Any file (≤10 files) | TXT, JSON | Web Crypto single-buffer (MD5 omitted); **passive inspection only — NOT antivirus** |
| 14 | Utilities | Text & File Comparison | `/spaces/tools/file-compare` | TXT, MD, JSON, XML, CSV, Code (≤2 files, ≤2 MB each) | DIFF, TXT | Textual line diff only (no binary/PDF visual diff); caps LCS diff at 800 lines |
| 15 | Structured | JSON Formatter & Validator | `/spaces/tools/json-formatter` | JSON / Text (≤5 MB) | JSON, CSV, TS | Standard `JSON.parse` only; no comments or JS eval |
| 16 | Structured | XML Formatter & Validator | `/spaces/tools/xml-formatter` | XML / Text (≤5 MB) | XML | Rejects `<!DOCTYPE>` and `<!ENTITY>` to block XXE/DTD expansion |
| 17 | Structured | Base64 Text & File Utility | `/spaces/tools/base64-utility` | UTF-8 Text / Small Files (≤2 MB) | TXT | Encoding only, **not encryption**; decoded output never executed |

**RESOLVED (2026-12-23) — `src/pages/WhatsNewPage.tsx`:** Updated to match the active 17-tool `ACTIVE_FILE_STUDIO_PRODUCTS` registry across 8 categories (multi-file workflows, Discover, How-To, Tech, Explainers, Library, Search, and Settings). Outdated claims about `"15 Client-Side Browser Utilities"`, PPTX/RTF, Flashcards, Focus Timer, and six legacy spaces were removed.

### 5.2 Browser, Device & Document Processing Limitations

Verified from `src/lib/files/core/deviceLimits.ts:47-79`:
- **Mobile tier** (`≤768 px`, `deviceMemory ≤ 4 GB`, or coarse pointer): soft warning `10 MB`; standard hard limit `25 MB`; tables `15 MB`; checksum `50 MB`; batch `40 MB`; ZIP uncompressed `40 MB` / `2,000` entries; PDF→Image `20` pages @ 2x / `40` pages @ 1x; canvas edge `4,096 px`.
- **Desktop tier:** soft warning `20 MB`; standard hard limit `50 MB`; tables `30 MB`; checksum `150 MB`; batch `100 MB`; ZIP uncompressed `100 MB` / `5,000` entries; PDF→Image `60` pages @ 2x / `120` pages @ 1x; canvas edge `4,096 px`.
- **Physical device QA gap:** Automated checks ran in headless Chromium; real iOS Safari, Android Chrome, TalkBack, VoiceOver, and NVDA tests remain **`PENDING MANUAL TEST`** (`docs/LAUNCH_CHECKLIST.md:20-26, 82-84`).
- **Known legal-risk misunderstanding areas:**
  - *Visual PDF markup ≠ redaction*: black rectangle overlays leave selectable text inside the PDF stream; accidental exposure of confidential data if users mistake markup for redaction.
  - *Graphical signature stamp ≠ legal digital signature*: image overlays lack PKI/cryptographic binding or statutory e-sign certification (e.g., IT Act DSC / eIDAS QES).
  - *Spreadsheet cached values*: XLSX/ODS viewer shows last-saved cached values without recalculating formulas — stale totals could mislead financial decisions.
  - *Hash / magic-byte inspection ≠ malware scan*: clean header/SHA-256 does not prove safety.

### 5.3 Accuracy, Disclaimers, Warranty & Missing Liability Protections

- **Present in `/terms` Section 4:** Plain-language `"as is"` disclaimer advising independent verification for *"legal, financial, medical, or safety-critical workflows."*
- **Missing from `/terms`:**
  - Express **limitation of liability / exclusion of consequential damages** clause (and statutory carve-out where non-excludable by law).
  - **Indemnification** clause (if appropriate for commercial/wider launch).
  - **Service availability / modification / discontinuation** clause (right to update or retire free tools or site).
  - **External third-party links disclaimer** (Discover directory, Tech briefings, How-To guides link out to third-party sites UVORA does not control).
  - **No professional advice** clause (knowledge briefings, including Indian privacy/copyright explainer article, are informational only).
  - **User submission / feedback licence** clause.
  - **Severability, entire agreement, and changes-to-terms notice** clause.
  - **Accessibility statement** (if desired/required in target jurisdictions).

### 5.4 Data-Loss, Service Interruption & Security Representations

- **Data-loss risks:** Users rely on ephemeral browser RAM for file edits and `localStorage` for optional notes/snapshots/preferences. Clearing browser data, private/incognito sessions, tab crashes, or storage-quota limits wipe local state permanently. No cloud sync or backup exists.
- **Submission loss / interruption risks:** If `UVORA_DB` is unavailable, forms fail closed (`503`) and preserve drafts in browser state only (not across reloads). If email fails after D1 insert, the record stays in D1, but operators may miss it if they do not check `/admin`.
- **Statements across the site that could be interpreted as guarantees (flagged for legal review):**

| Exact Public Statement | File & Line | Potential Legal Risk / Nuance |
| :--- | :--- | :--- |
| `"Files processed locally · 0 file bytes uploaded"` | `src/components/layout/Footer.tsx:39` | Updated 2026-12-23 to clarify that zero *file* bytes are uploaded (distinct from Contact/Feedback forms, Google Fonts, and cookie-free Cloudflare Web Analytics). |
| `"17 operational utilities, zero server uploads."` | `src/components/home/HomeStudioBand.tsx:128` | Accurate for tool inputs; clarify scope does not cover hosting/font requests or Contact/Feedback forms. |
| `"never uploaded to a UVORA server"` | `src/pages/PrivacyPolicyPage.tsx:97`, `TermsPage.tsx:41-42` | Accurate for File Studio; ensure consistent qualifier for `/contact` and `/feedback`. |
| `"Submitted securely via /api/contact to UVORA’s private inbox"` | `src/pages/ContactPage.tsx:159-160` | *"Securely"* is broad; technically means HTTPS + same-origin + D1 storage + password-protected admin. Could be read as an absolute security guarantee. |
| `"Saved securely in the UVORA inbox."` | `src/lib/contact/submissionClient.ts:162` | Same nuance regarding absolute security wording; also D1 has no operator-managed encrypted backups. |
| `"Never includes filenames, file contents, passwords, or browsing history."` | `src/pages/FeedbackPage.tsx:389` | True for automatic `browserContext` collection — *however*, users can manually type those into the free-text `details` or `steps` fields. |
| `"Every tool listed in the directory genuinely works today."` | `src/pages/AboutPage.tsx:14` | Accurate for `/files/tools`, but `/whats-new` (`WhatsNewPage.tsx:18-28`) lists stale legacy features (RTF/PPTX/Password Generator/etc.). |
| `"no tracking"` / `"without accounts, tracking, or unnecessary uploads"` | `src/pages/AboutPage.tsx:44` | Nuanced by automatic Cloudflare Web Analytics (cookie-free aggregate) and Google Fonts IP requests. |

---

## Part 6 — Reviewer Decision Checklist

Use the **Reviewer Decision** column to record `Approve`, `Amend`, `Replace`, `Hold`, or `Escalate` with notes.

| # | Priority | Issue / Question to Decide | Current Wording or Implementation | Why Review Is Needed | Relevant File(s) | Recommended Correction (if any) | Reviewer Decision |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Critical** | Operator legal identity & business structure | Not published (`© <year> UVORA.`) | Required for enforceable Terms, Privacy Controller/Data Fiduciary identity, and statutory compliance. | `TermsPage.tsx`, `PrivacyPolicyPage.tsx`, `Footer.tsx:121`, `index.html:56` | Insert confirmed legal name/entity & address (or legally permissible contact alternative for individual/minor). | `[ ]` |
| 2 | **Critical** | Governing law & jurisdiction harmonization | Unset in `/terms` & `/privacy`; India Copyright Act s.52 cited in `/copyright` | Cross-document inconsistency creates legal ambiguity and unenforceable dispute/liability rules. | `TermsPage.tsx:19-21`, `PrivacyPolicyPage.tsx:84-86`, `CopyrightPage.tsx:57-64` | Decide primary governing jurisdiction and align all 3 policy pages consistently. | `[ ]` |
| 3 | **Critical** | Operator age / guardian oversight & capacity | Not disclosed publicly; flagged internally | Contracting capacity for hosting, domain, email provider, statutory officers, and privacy liability. | `docs/LEGAL_INFORMATION_REGISTER.md:33,46` | Confirm adult legal operator or formally document guardian oversight & ownership. | `[ ]` |
| 4 | **Critical** | Dedicated public privacy, copyright & grievance email | Omitted; directs exclusively to `/contact` web form | Single point of failure if D1/API is down; statutory rules (IT Rules / DPDP / DMCA) often require published email/officer contact. | `PrivacyPolicyPage.tsx:254-261`, `CopyrightPage.tsx:97-101` | Publish verified dedicated contact email(s) and named officer if legally required. | `[ ]` |
| 5 | **Critical** | Enforceable Terms clauses (liability cap, indemnity, termination, dispute resolution, submission licence) | Plain-language `"as is"` only (Section 4) | Missing limitation of liability, third-party link disclaimer, modification/discontinuation, professional-advice disclaimer, and feedback licence. | `TermsPage.tsx:1-86` | Add counsel-drafted standard clauses tailored to chosen jurisdiction and free-service status. | `[ ]` |
| 6 | **High** | Retention schedule & automatic deletion approval | `"Not yet established"`; automatic deletion disabled; protected categories hard-blocked | Indefinite storage of personal data (Contact/Feedback emails, names, messages, operator notes) conflicts with data-minimization principles (DPDP/GDPR). | `PrivacyPolicyPage.tsx:247-252`, `functions/lib/retentionPolicy.ts`, `workers/retention-cleanup/` | Approve fixed retention periods per category (including email mailbox/provider logs and pseudonymous audit tables) and lawful erasure workflow for protected records. | `[ ]` |
| 7 | **High** | Protected-category (`privacy_request`, `copyright_content`) erasure workflow | Hard-blocked from deletion in UI & SQL (`409 RECORD_PROTECTED`) | If a requester validly demands erasure of their own request record after resolution/statutory hold expires, no UI procedure exists. | `functions/lib/adminSubmissions.ts:728-735`, `docs/OPERATIONS_RUNBOOK.md:102` | Define legal hold expiry criteria and documented, owner-approved manual erasure SOP (plus audit entry). | `[ ]` |
| 8 | **High** | Google Fonts external CDN IP transfer | Runtime requests to `fonts.googleapis.com` & `fonts.gstatic.com` | EU/EEA courts have scrutinized unconsented visitor IP transmission to Google Fonts. | `index.html:92-97`, `PrivacyPolicyPage.tsx:117-131` | Decide whether current disclosure suffices or recommend self-hosting the 4 OFL fonts same-origin (matching `NotoSans-Regular.ttf`). | `[ ]` |
| 9 | **High** | Pre-checked Feedback browser context checkbox | Defaults to `true` (opt-out) | GDPR/ePrivacy & strict consent regimes may prefer opt-in (`false`) for optional device telemetry. | `FeedbackPage.tsx:57, 381-391`, `PrivacyPolicyPage.tsx:185-187` | Confirm opt-out is lawful in target regions or switch default to `useState(false)` (opt-in). | `[ ]` |
| 10 | **High** | Children's data & minimum user age policy | Silent | DPDP Act 2023 (India), GDPR, and COPPA impose rules on processing children's personal data (even via Contact/Feedback). | `TermsPage.tsx`, `PrivacyPolicyPage.tsx` | Add explicit minimum-age / parental-guidance clause suitable for a free utility & educational site. | `[ ]` |
| 11 | **High** | Stale `/whats-new` feature claims | Resolved 2026-12-23 (`WhatsNewPage.tsx` updated to match 17 active File & Document Studio tools) | None — legacy claims removed. | `src/pages/WhatsNewPage.tsx` | Resolved. | `[x]` |
| 12 | **Medium** | Global Footer `"0 bytes uploaded"` & `"securely"` phrasing | Footer shows `Browser-local RAM · 0 bytes uploaded`; Contact says `Submitted securely` | Could be interpreted as an absolute guarantee covering forms/hosting/analytics or security breach immunity. | `Footer.tsx:39`, `HomeStudioBand.tsx:128`, `ContactPage.tsx:159`, `submissionClient.ts:162` | Qualify Footer label (e.g., `File Studio: browser-local RAM`) and replace `"securely"` with factual phrasing (e.g., `over HTTPS`). | `[ ]` |
| 13 | **Medium** | PDF Markup visual-only / non-redaction & non-PKI warning visibility | Disclosed in registry & Terms; confirm in-tool prominence | High user risk if someone treats black rectangles as irreversible redaction or image stamps as legal digital signatures. | `capabilityRegistry.ts:514-517`, `pdfMarkupEngine.ts:10-12` | Confirm in-tool warning text is sufficiently prominent before export for legal/confidential workflows. | `[ ]` |
| 14 | **Medium** | AI-generated visual assets & AI-assisted editorial text | 9 JPEGs operator-confirmed Gemini-generated (no logs/EXIF); no public image disclosure | Terms-of-service compliance, limited copyright exclusivity, and avoiding misleading claims of original photography. | `THIRD_PARTY_NOTICES.md` §7, `EditorialPolicyPage.tsx:83-86` | Verify Gemini ToS/tier for commercial reuse; decide whether to add a short AI-illustration disclosure on `/copyright` or `/editorial-policy`. | `[ ]` |
| 15 | **Medium** | PNG/SVG brand asset provenance | 5 PNGs + `icon.svg` not covered by JPEG provenance note | Completeness of IP chain-of-title. | `public/*.png`, `public/icon.svg`, `docs/LEGAL_INFORMATION_REGISTER.md:63` | Operator to record authorship/tool confirmation in `THIRD_PARTY_NOTICES.md`. | `[ ]` |
| 16 | **Medium** | `@pdf-lib/fontkit@1.1.1` missing standalone `LICENSE` file | Declared MIT in `package.json`; no `LICENSE` in npm tarball | Formal licence-compliance audit trail. | `THIRD_PARTY_NOTICES.md` §1 & §6.1 | Confirm documented upstream `foliojs/fontkit` MIT attribution suffices or evaluate alternative. | `[ ]` |
| 17 | **Medium** | Copyright takedown SLA & counter-notice language | Requests URL/claim/correction; no timelines or counter-notice | Statutory safe-harbour expectations (India IT Rules / DMCA if applicable). | `CopyrightPage.tsx:87-108` | Add acknowledgment/resolution targets if applicable and clarify scope (editorial/reference content). | `[ ]` |
| 18 | **Medium** | Cloudflare Web Analytics & privacy notice accuracy | Permitted in CSP; disclosed as host-dependent, cookie-free | Confirm live Dashboard status and whether EU/regional ePrivacy requires any banner or opt-out note. | `PrivacyPolicyPage.tsx:269-277`, `public/_headers:7` | Verify live status and confirm cookie-free wording aligns with current Cloudflare Web Analytics spec. | `[ ]` |
| 19 | **Medium** | Public Corrections Log scope | Reads only `TECH_ARTICLES`, not Discover/How-To/Explainers | Implies corrections across *all* publications appear there (`EditorialPolicyPage.tsx:96-103`). | `EditorialPolicyPage.tsx:9-16` | Clarify scope in text or wire corrections from all knowledge collections. | `[ ]` |
| 20 | **Medium** | Trademark clearance for `"UVORA"` | No trademark search in repo | Risk of conflict with existing registrations in software/publishing classes. | `THIRD_PARTY_NOTICES.md:5` | Conduct formal trademark clearance search before wider branding/monetization. | `[ ]` |
| 21 | **Low** | `PrivacyPolicyPage` effective date vs draft/unreviewed notice | Displays `Effective December 19, 2026` alongside unreviewed disclaimer | Clarify update/effective date once counsel signs off and Stage 2 changes deploy. | `PrivacyPolicyPage.tsx:72,83-87` | Update effective date & remove pre-review notice only upon completed legal sign-off. | `[ ]` |
| 22 | **Low** | Transitive MIT headers & unused template packages (`@google/genai`, `express`, `dotenv`) | Present in `package.json`; not bundled into `dist/` | Repository hygiene and simpler third-party notice maintenance. | `package.json`, `THIRD_PARTY_NOTICES.md` §4 & §6.2, §6.5 | Archive headers if distributing source; consider removing unused packages if moving off template. | `[ ]` |
| 23 | **Low** | `react-router` install vs lockfile drift (`8.5.3` vs `8.5.4`) | Noted in `THIRD_PARTY_NOTICES.md` §6.7 | Reproducible release build provenance. | `package-lock.json`, `THIRD_PARTY_NOTICES.md:167` | Run `npm ci` in clean release CI environment. | `[ ]` |
| 24 | **Low** | Accessibility statement & physical device testing | Automated Chromium checks pass; real iOS/Android/screen-reader tests pending | Accuracy of accessibility commitments & regional accessibility expectations. | `docs/LAUNCH_CHECKLIST.md:20-26, 82-84` | Complete manual TalkBack/VoiceOver/NVDA checks before claiming full screen-reader support. | `[ ]` |
| 25 | **Low** | Admin session / credential / WAF operational hardening | Stage 2 built locally, **not yet deployed**; RAM-only rate limiter; password-only admin (no MFA) | Ensure published privacy/security posture matches deployed Production reality. | `functions/api/[[path]].ts`, `functions/api/admin/sessions/revoke-all.ts`, `docs/OPERATIONS_RUNBOOK.md` | Deploy Stage 2 with owner approval; verify live WAF/rate limits on Cloudflare Dashboard. | `[ ]` |

---

## Part 7 — Important Unresolved Items

Summary of status and remaining operational items as of **2026-12-24**:

1. **Legal-name & address sufficiency (Accepted 2026-12-24):** Public identity is set to **UVORA** (“the Operator”) with `uvora.contact@gmail.com`; personal full name, entity registration, and physical address remain unpublished (`OP-01`–`OP-04`).
2. **Terms, Privacy & Copyright wording (Accepted 2026-12-24):** Independent legal reviewer acceptance of the published wording and decisions is recorded per owner confirmation on December 24, 2026. Reviewer identity, qualifications, credentials, signature, and formal signed opinion are **not recorded** in this repository.
3. **28-day minimum retention — uniform enforcement (Accepted 2026-12-24):** Backend & Admin UI strictly enforce a 28-day minimum after resolution across **all** manual deletion reasons (`erasure_request`, `spam_or_duplicate`, `test_data_cleanup` have **no silent bypass**). Automatic deletion remains disabled.
4. **Protected-category deletion (`privacy_request`, `copyright_content`):** Hard-blocked from UI/API deletion (`409 RECORD_PROTECTED`); counsel to approve post-hold manual erasure SOP.
5. **Automatic deletion remains DISABLED:** `workers/retention-cleanup` has no Cron Trigger, no Production D1 binding, and no live-deletion SQL path.
6. **Outbound email configuration vs. inbound contact email:** Public inbound contact email (`uvora.contact@gmail.com`) is separate from server-side outbound Resend/Brevo notifications (`EMAIL_PROVIDER`, `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `CONTACT_RECIPIENT_EMAIL`), which remain unconfigured/unverified in Cloudflare Pages.
7. **Deployment delta (local vs. live):** Stage 2 Operations Hardening and Stage 2 Legal & Retention Implementation are built and tested locally — **not** yet synced to GitHub or deployed to `https://uvora.pages.dev`.
8. **Remote Cloudflare Dashboard items (unverified from workspace):** Live Git commit SHA, D1 migration table status, Preview D1/secret isolation, WAF/rate-limit rules, live Cloudflare Web Analytics toggle, and absence of manually created Cron Triggers.
9. **Age eligibility & minor-operator/guardian status:** Not yet confirmed or documented in public policies (`OP-08`).
10. **Visual & software IP follow-ups:** No independent generation logs/tier records for the 9 Gemini-generated JPEG assets; 5 PNG + 1 SVG brand assets not separately documented; `@pdf-lib/fontkit@1.1.1` omits a standalone `LICENSE` file; no trademark clearance performed for `"UVORA"`.
11. **Google Fonts CDN & Feedback pre-checked context:** Ongoing EU/international privacy evaluation items pending counsel guidance.
12. **Manual device accessibility testing:** Physical iOS Safari, Android Chrome, TalkBack, VoiceOver, and NVDA tests remain `PENDING MANUAL TEST`.

---

## Part 8 — Reviewer's Final Sign-Off

*Acceptance status recorded **December 24, 2026** per owner confirmation: the independent legal reviewer accepted all UVORA legal wording and decisions. The sign-off fields below are intentionally left blank because reviewer identity, qualifications, credentials, firm details, and a signed copy were not supplied to this repository and are never invented.*

| Field | Entry |
| :--- | :--- |
| **Reviewer Full Name** | `_______________________________________________` |
| **Professional Qualification / Bar / Practising ID** | `_______________________________________________` |
| **Firm / Organization (if applicable)** | `_______________________________________________` |
| **Jurisdiction(s) Reviewed** | `_______________________________________________` |
| **Date of Review** | `_______________________________________________` |

**Documents & Materials Reviewed** *(check all inspected)*:
- [ ] Terms of Use (`src/pages/TermsPage.tsx`, `/terms`)
- [ ] Privacy Policy (`src/pages/PrivacyPolicyPage.tsx`, `/privacy`)
- [ ] Copyright, Attribution & Takedown Policy (`src/pages/CopyrightPage.tsx`, `/copyright`)
- [ ] Editorial Policy, Verification & Corrections (`src/pages/EditorialPolicyPage.tsx`, `/editorial-policy`, `/corrections`)
- [ ] Third-Party Notices (`THIRD_PARTY_NOTICES.md` / `/third-party-notices.txt`)
- [ ] Contact Us & Feedback Disclosures (`src/pages/ContactPage.tsx`, `src/pages/FeedbackPage.tsx`)
- [ ] Auxiliary Notices (Footer, Discover transparency note, About, Help, Settings, File Hash disclaimer)
- [ ] Live Site / Staging Walkthrough (`https://uvora.pages.dev`)
- [ ] Supporting Operator Information Supplied Separately *(specify)*: `___________________________________`

**Required Amendments Before Wider Public Launch** *(list item numbers from Part 6 and specific drafting instructions)*:

1. `__________________________________________________________________________________`
2. `__________________________________________________________________________________`
3. `__________________________________________________________________________________`
4. `__________________________________________________________________________________`
5. `__________________________________________________________________________________`

**Outstanding Risks Accepted / Noted by Operator**:

- `__________________________________________________________________________________`
- `__________________________________________________________________________________`
- `__________________________________________________________________________________`

**Overall Recommendation** *(check one)*:
- [ ] **APPROVE** — Ready for wider public launch without legal amendments
- [ ] **APPROVE WITH CONDITIONS** — Ready for wider public launch *after* listed required amendments are implemented and verified
- [ ] **HOLD / DEFER** — Do not proceed to wider public launch until critical unresolved items are resolved and re-reviewed
- [ ] **REJECT** — Material legal or regulatory barriers prevent launch in the current form

**Reviewer Signature:** `_____________________________________` &nbsp;&nbsp;&nbsp;&nbsp; **Date:** `____ / ____ / ________`

---

*End of UVORA Consolidated Legal Review Pack (`docs/UVORA_LEGAL_REVIEW_PACK.md`). Compiled solely from verified repository contents; acceptance status updated December 24, 2026 per owner confirmation without inventing reviewer identity, credentials, or signatures.*
