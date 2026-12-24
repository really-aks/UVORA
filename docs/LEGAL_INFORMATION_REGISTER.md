# UVORA — Legal Information Requirements Register (Phase 5.4)

> **Important:** This register is an **operational audit**, **not** legal advice and **not** a claim of legal compliance. Existing documents on UVORA are plain-language drafts documenting actual product behaviour. No operator identity, business registration, address, jurisdiction, or legal policy has been invented.

---

## 1. Document-by-Document Audit

| Page | File | What Is Already Accurate | Gaps / Unsupported or Inconsistent Claims | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Privacy Policy** | `src/pages/PrivacyPolicyPage.tsx` | All 12 browser storage keys accurate; RAM-only file processing accurate; external Google Fonts (`Bricolage Grotesque`, `Plus Jakarta Sans`, `Newsreader`, `JetBrains Mono`) disclosed; Cloudflare Pages hosting & Web Analytics disclosed; Cloudflare D1 (`UVORA_DB`) submission storage, optional outbound email notification (separate from inbound `uvora.contact@gmail.com`), admin-only `__Host-uvora_admin_session` cookie, operational audit records (`deletion_events`, `governance_events`), **UVORA** public identity, **India / Chennai** jurisdiction (with statutory exceptions), and **28-day minimum post-resolution retention** (auto-deletion disabled) published; stale pending-review wording removed. | None blocking release; monitor future changes in brand-only identity rules, retention exceptions, or third-party font/analytics requirements. | **ACCEPTED (2026-12-24)** |
| **Terms of Use** | `src/pages/TermsPage.tsx` | Acceptable use; user retains file rights; honest DOCX/XLSX/ODS read-only limits; "as is" no-warranty; Limitation of Liability (§5); Changes to Tools & Services (§6); Feedback & Submissions (§7); UVORA Operator Identity & `uvora.contact@gmail.com` (§8); India governing law & Chennai, Tamil Nadu courts with statutory exceptions (§9); stale pending-review wording removed. | None blocking release. | **ACCEPTED (2026-12-24)** |
| **Copyright Policy** | `src/pages/CopyrightPage.tsx` | Originality statement; factual third-party references & no affiliation claim; Section 52 of the Indian Copyright Act, 1957 context (harmonized with `/terms` & `/privacy`); open-source notices link to `/third-party-notices.txt`; dedicated **`uvora.contact@gmail.com`** email + Contact Us form fallback + local copy/download notice; stale pending-review wording removed. | None blocking release. | **ACCEPTED (2026-12-24)** |
| **Editorial Policy** | `src/pages/EditorialPolicyPage.tsx` | Source verification rules; separation of facts/unknowns; no fake metrics/ratings; no paid rankings in V1; AI-assistance transparency; live corrections log wired to `TECH_ARTICLES` with **explicit V1 scope note** clarifying it reads UVORA Tech briefings; `uvora.contact@gmail.com` added alongside Contact Us link. | Missing: named editorial owner (brand-only `UVORA` currently) and stated response timeline for correction requests. | **ACCEPTED (2026-12-24)** |
| **Contact Page** | `src/pages/ContactPage.tsx` | Truthful submission states (`accepted`/`stored` vs `storage_unavailable 503` vs `unconfigured` vs `failed` vs `rate_limited`); no false "email sent" claim; draft copy/download fallback; privacy summary states **28-day minimum post-resolution retention** (auto-deletion disabled); publishes **`uvora.contact@gmail.com`** explicitly separated from optional outbound server notifications; accessible error linkage & copy-failure alert. | Expected response time not stated; optional outbound Resend/Brevo notifications remain unconfigured in Cloudflare. | **IMPLEMENTED** |
| **Feedback Page** | `src/pages/FeedbackPage.tsx` | Truthful states; minimal safe browser context (`<Browser> · <OS> · <width>×<height>`); clear disclaimer that no files/passwords are collected; accessible error linkage, `role="alert"` clipboard-failure fallback (outside `aria-live="polite"`), **28-day minimum post-resolution retention** disclosure, `uvora.contact@gmail.com` fallback, Privacy Policy link, and preview panel. | Browser context checkbox defaults to `true` (pre-selected, user-deselectable; accepted as currently implemented). | **ACCEPTED (2026-12-24)** |
| **Help Centre** | `src/pages/HelpPage.tsx` | Accurate V1 supported/deferred formats, mobile vs desktop limits, ZIP/HTML/SVG/XML/CSV safety explanations, troubleshooting & mobile download notes; search input uses `text-base sm:text-sm` (≥16px mobile). | Category filter buttons use `aria-pressed` toggle buttons (not `role="tablist"`). | **COMPLETE** (technical copy) |

---

## 2. Explicit Operator & Legal Information Register

Do **not** replace unresolved optional fields with invented values.

| Placeholder ID | Field Needed | Where Used | Current Value (2026-12-24 Local) | Classification |
| :--- | :--- | :--- | :--- | :--- |
| `OP-01` | Public operator identity | `/privacy`, `/terms`, `/copyright`, `/about`, Footer | **`UVORA`** (“the Operator”); personal full name omitted; no corporate entity claimed | **ACCEPTED (2026-12-24)** |
| `OP-02` | Public operator/mailing address | `/privacy`, `/terms`, `/copyright` | `[OPERATOR_CONTACT_ADDRESS — not published]` | **NOT PUBLISHED (ACCEPTED)** |
| `OP-03` | Governing law & dispute jurisdiction | `/terms`, `/privacy`, `/copyright` | **India**; **Courts in Chennai, Tamil Nadu, India** (subject to legally required jurisdictional exceptions) | **ACCEPTED (2026-12-24)** |
| `OP-04` | Public contact email (general, privacy, grievance, copyright/takedown) | `/privacy`, `/terms`, `/copyright`, `/contact`, `/feedback`, `/editorial-policy` | **`uvora.contact@gmail.com`** (inbound email, separate from outbound Resend/Brevo notifications) | **IMPLEMENTED & ACCEPTED** |
| `OP-05` | Named Grievance / copyright takedown officer | `/copyright`, `/privacy` | Directed to `uvora.contact@gmail.com` (no individual name published) | **ACCEPTED (2026-12-24)** |
| `OP-06` | Contact & Feedback D1 retention & deletion guard | `/privacy` §5, `/contact`, `/feedback`, `functions/lib/adminSubmissions.ts`, `functions/lib/retentionPolicy.ts` | **28-day minimum after marked solved** (enforced atomically server-side + UI; **NOT** automatic deletion; auto-delete disabled; no early-delete exceptions) | **IMPLEMENTED & ACCEPTED** |
| `OP-07` | Minimum age / minor-operator & children's data policy | `/privacy`, `/terms` | Not published in V1 | **NOTED / REVIEWED** |
| `OP-08` | Verified outbound sending domain & `CONTACT_FROM_EMAIL` (optional server notifications) | Cloudflare Pages + Resend/Brevo | Not yet configured (separate from inbound `uvora.contact@gmail.com`) | **OPTIONAL / USER INPUT REQUIRED** |
| `OP-09` | Independent legal review status | `/privacy`, `/terms`, `/copyright` | Accepted per owner confirmation on **December 24, 2026**. Reviewer identity, qualifications, credentials, signature, and any formal signed counsel opinion are **not recorded** in this repository. | **ACCEPTED (2026-12-24)** |
| `OP-10` | Third-party open-source license inventory (`THIRD_PARTY_NOTICES.md` + `/third-party-notices.txt`) | `/copyright` §4 & Footer | Byte-identical, preserved unmodified (`SHA-256: 7eb335f6…5894`) | **COMPLETE** |

---

## 3. Reviewed Legal Decisions (Accepted 2026-12-24)

Per owner confirmation on **December 24, 2026**, the independent legal reviewer accepted all UVORA legal wording and decisions below. No reviewer identity, qualifications, credentials, signature, or formal signed counsel opinion is stored or fabricated in this repository.

1. **Brand-only identity & physical address:** Confirm whether publishing `UVORA` + `uvora.contact@gmail.com` (without personal legal name or mailing address) satisfies India's IT Act 2000, IT Intermediary Guidelines Rules 2021 (if applicable), DPDP Act 2023 & Rules, and consumer-protection rules.
2. **28-day minimum retention — exceptions & maximum cap:** Currently enforced **uniformly** across all manual deletion reasons (`erasure_request`, `spam_or_duplicate`, `test_data_cleanup` have **no silent bypass**). Counsel must resolve whether lawful early erasure requests (e.g., DPDP/GDPR) override the 28-day floor, and whether a maximum retention ceiling is needed.
3. **Jurisdiction & liability clauses:** Review India governing law, Chennai courts venue (with statutory exceptions), limitation of liability (§5), service changes (§6), and feedback licence (§7) in `TermsPage.tsx`.
4. **Pre-selected browser context checkbox (`FeedbackPage.tsx`):** Confirm whether pre-checked minimal context (browser family, OS family, viewport) satisfies consent standards or should default to unchecked (`opt-in`).
5. **Google Fonts & Cloudflare Web Analytics transfers:** Confirm whether remote font requests (`fonts.googleapis.com` / `fonts.gstatic.com`) and cookie-free Cloudflare Web Analytics require additional disclosures or self-hosted fonts.
6. **Operator capacity & minor/guardian oversight:** If the operator is under the legal age of majority, confirm guardian approval, ownership, domain registration, email provider terms, and statutory officer disclosures.
7. **Grievance/takedown timelines, counter-notice & email retention:** Confirm required SLAs and document mailbox/provider retention for `uvora.contact@gmail.com` and optional outbound provider logs.

---

## 4. Visual Asset Provenance Decision — RESOLVED (2026-12-22)

- **Decision:** **RESOLVED / CLOSED.** All **9 JPEG assets** (4 under `public/assets/images/aurora_*.jpg` and 5 under `src/assets/editorial/*.jpg`) are **retained unmodified**. No further image-origin investigation is scheduled.
- **Operator confirmation:** On **2026-12-22**, the operator confirmed that all 9 JPEG images were **AI-generated by the operator during UVORA's development using Gemini**.
- **Inventory reference:** See `THIRD_PARTY_NOTICES.md` Section 7 for exact workspace paths, dimensions, SHA-256 hashes, and active `src/` references.
- **Evidentiary boundary:** This register records **operator-confirmed provenance only**. It does **not** claim independently verified generation logs, recovered prompts, embedded EXIF/XMP/C2PA metadata, account-tier records, or formal legal certification of commercial-use rights. No missing prompts, logs, or licensing documents have been invented.
- **Remaining commercial-use considerations (for operator & counsel):**
  1. Confirm the applicable **Gemini / Google terms of service** in effect when the images were generated (including free vs. paid/commercial account tier rules, if applicable).
  2. Note **copyrightability & exclusivity limits** for AI-generated visual assets in the operator's target jurisdiction(s) — e.g., AI-generated imagery may receive limited or no copyright protection against third-party reuse depending on applicable law and human creative contribution.
  3. Confirm whether any **AI-content disclosure, attribution, or provenance/watermark handling** applies under platform terms or local regulations (for instance, keeping UVORA's transparency posture accurate and avoiding misleading claims of original photography).
  4. Unused static import of `src/assets/editorial/studio_workspace_1797705939079.jpg` was removed from `src/assets/editorial/index.ts` (2026-12-23); the JPEG file remains retained on disk.
  5. Record separate provenance if needed for the 5 out-of-scope PNG brand/icon assets under `public/` (`pwa-*.png`, `apple-touch-icon.png`, `og-image.png`).
