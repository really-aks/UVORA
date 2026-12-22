# UVORA — Legal Information Requirements Register (Phase 5.4)

> **Important:** This register is an **operational audit**, **not** legal advice and **not** a claim of legal compliance. Existing documents on UVORA are plain-language drafts documenting actual product behaviour. No operator identity, business registration, address, jurisdiction, or legal policy has been invented.

---

## 1. Document-by-Document Audit

| Page | File | What Is Already Accurate | Gaps / Unsupported or Inconsistent Claims | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Privacy Policy** | `src/pages/PrivacyPolicyPage.tsx` | All 12 browser storage keys accurate; RAM-only file processing accurate; external Google Fonts (`Bricolage Grotesque`, `Plus Jakarta Sans`, `Newsreader`, `JetBrains Mono`) disclosed; Cloudflare Pages hosting & Web Analytics disclosed; Cloudflare D1 (`UVORA_DB`) submission storage, optional email notification, and admin-only `__Host-uvora_admin_session` cookie disclosed; draft warning banner present. | **Fixed in Phase 5.4 & Admin V1:** Section 2 heading, Feedback pre-selected (opt-out) browser context, `uvora_library_v1` text snapshots, same-origin `NotoSans-Regular.ttf`, `uvora-shell-v2` scope, HMAC/SHA-256 IP hashing, console-only errors, and D1 persistence disclosure. **Still missing:** operator legal entity, governing jurisdiction, public privacy contact email, formal retention schedule, DPDP/GDPR/regional rights & grievance procedure, children's privacy / age policy. | **LEGAL REVIEW REQUIRED** / **USER INPUT REQUIRED** |
| **Terms of Use** | `src/pages/TermsPage.tsx` | Honest draft notice (`not reviewed by legal counsel`); acceptable use; user retains file rights; honest DOCX/XLSX/ODS read-only limits; "as is" no-warranty disclaimer. | Missing: operator legal entity, governing law & dispute venue, limitation of liability (enforceable wording per jurisdiction), service modification/discontinuation terms, Contact/Feedback submission licensing/conduct terms, external-link disclaimer, minimum-age / guardian terms if applicable. | **LEGAL REVIEW REQUIRED** / **USER INPUT REQUIRED** |
| **Copyright Policy** | `src/pages/CopyrightPage.tsx` | Originality statement; factual third-party references & no affiliation claim; open-source library notice; honest note omitting placeholder legal email; draft warning present. | **Cross-document inconsistency:** Section 3 references **Section 52 of the Indian Copyright Act, 1957**, while Privacy Policy and Terms state governing jurisdiction is **not yet finalized**. Verify whether Indian law applies as operator jurisdiction. Also missing: named copyright/grievance contact email and formal notice/counter-notice timelines (plus any statutory DMCA/IT Rules requirements if applicable). Also consider publishing a generated third-party OSS license notice page or link. | **LEGAL REVIEW REQUIRED** / **USER INPUT REQUIRED** |
| **Editorial Policy** | `src/pages/EditorialPolicyPage.tsx` | Source verification rules; separation of facts/unknowns; no fake metrics/ratings; no paid rankings in V1; AI-assistance transparency; live corrections log wired to `TECH_ARTICLES`. | Missing: named editorial owner/accountable person; response timeline for correction requests; clarification that V1 corrections log currently reads only `TECH_ARTICLES` (not Discover/How-To/Explainer entries if edited later). | **USER INPUT REQUIRED** |
| **Contact Page** | `src/pages/ContactPage.tsx` | Truthful submission states (`accepted`/`stored` vs `unconfigured 503` vs `failed` vs `rate_limited`); no false "email sent" claim; draft copy/download fallback; privacy summary matches D1 + optional email implementation; accessible error linkage & copy-failure alert. | No public email address shown (deliberate until verified sender/domain exists). Expected response time not stated. | **IMPLEMENTED, AWAITING D1 / CONFIGURATION** |
| **Feedback Page** | `src/pages/FeedbackPage.tsx` | Truthful states; minimal safe browser context (`<Browser> · <OS> · <width>×<height>`); clear disclaimer that no files/passwords are collected; accessible error linkage, `role="alert"` clipboard-failure fallback (Phase 5.4.1, outside `aria-live="polite"`), and preview panel. | Browser context checkbox defaults to `true` (pre-selected, user-deselectable; sends `""` / `"Omitted"` when unchecked) — Privacy Policy matches this accurately. **Legal review required:** confirm whether defaulting to `false` (opt-in) is preferable under target privacy law. | **IMPLEMENTED, AWAITING D1 / CONFIGURATION** |
| **Help Centre** | `src/pages/HelpPage.tsx` | Accurate V1 supported/deferred formats, mobile vs desktop limits, ZIP/HTML/SVG/XML/CSV safety explanations, troubleshooting & mobile download notes. | **Fixed in Phase 5.4:** Added tablist arrow-key shortcuts and updated Contact card copy from *"Prepare a local support message draft"* to *"Send an enquiry or download a local draft"*. Note: FAQ does not explain `/api/contact` availability status while unconfigured. | **COMPLETE** (technical copy) |

---

## 2. Explicit Operator & Legal Information Placeholders Register

Do **not** replace these placeholders with invented values. Populate only with confirmed real details (and review with qualified legal counsel / parent or guardian where applicable).

| Placeholder ID | Field Needed | Where Used | Current Value in Production | Classification |
| :--- | :--- | :--- | :--- | :--- |
| `OP-01` | Operator legal name (individual, sole proprietor, or registered entity) | `/privacy`, `/terms`, `/copyright`, `/about` | `[OPERATOR_LEGAL_NAME — not published]` | **USER INPUT REQUIRED** / **GUARDIAN / OPERATOR INPUT REQUIRED** |
| `OP-02` | Public operator/mailing address (if legally required) | `/privacy`, `/terms`, `/copyright` | `[OPERATOR_CONTACT_ADDRESS — not published]` | **GUARDIAN / OPERATOR INPUT REQUIRED** / **LEGAL REVIEW REQUIRED** |
| `OP-03` | Governing law & dispute jurisdiction (confirm India vs other) | `/terms`, `/privacy`, `/copyright` | Inconsistent: unset on `/privacy` & `/terms`; India referenced on `/copyright` | **LEGAL REVIEW REQUIRED** / **USER INPUT REQUIRED** |
| `OP-04` | Verified public privacy & support email address | `/privacy`, `/contact`, `/terms` | Omitted intentionally (uses `/contact` form) | **USER INPUT REQUIRED** |
| `OP-05` | Grievance / copyright takedown officer name & contact (if required under IT Rules / DPDP / DMCA) | `/copyright`, `/privacy` | `[GRIEVANCE_OFFICER_CONTACT — not published]` | **LEGAL REVIEW REQUIRED** / **GUARDIAN / OPERATOR INPUT REQUIRED** |
| `OP-06` | Contact & Feedback D1 database & optional email retention period and deletion process | `/privacy` Section 5 | `"Not yet finalized by the site operator"` (no auto-deletion enabled) | **USER INPUT REQUIRED** / **LEGAL REVIEW REQUIRED** |
| `OP-07` | Minimum age / minor-operator & children's data policy (e.g., DPDP verifiable parental consent rules if applicable) | `/privacy`, `/terms` | Not yet addressed | **GUARDIAN / OPERATOR INPUT REQUIRED** / **LEGAL REVIEW REQUIRED** |
| `OP-08` | Verified sending domain & `CONTACT_FROM_EMAIL` (optional for Admin V1 storage) | Cloudflare Pages + Resend | Not yet configured | **USER INPUT REQUIRED** |
| `OP-09` | Final counsel review & effective-date sign-off | `/privacy`, `/terms`, `/copyright` | Draft banners visible (`Effective December 19, 2026` on `/privacy`) | **LEGAL REVIEW REQUIRED** |
| `OP-10` | Third-party open-source license inventory file (`THIRD_PARTY_NOTICES.md` or route) | `/copyright` Section 4 | `THIRD_PARTY_NOTICES.md` exists in repository root; public web exposure still optional | **USER INPUT REQUIRED** (optional V1.1 polish) |

---

## 3. Specific Items Requiring Qualified Legal Review

1. **Jurisdiction alignment:** Confirm whether UVORA operates under **Indian law** (IT Act 2000, IT Intermediary Guidelines Rules 2021, DPDP Act 2023 & Rules, Copyright Act 1957 Section 52) and whether international visitor obligations (e.g., GDPR/ePrivacy, CCPA/CPRA) apply.
2. **Pre-selected browser context checkbox (`FeedbackPage.tsx`):** Confirm whether pre-checked minimal context (browser family, OS family, viewport) satisfies consent standards in target jurisdictions or should default to unchecked.
3. **Google Fonts & Cloudflare Web Analytics transfers:** Confirm whether remote font requests (`fonts.googleapis.com` / `fonts.gstatic.com`) and cookie-free Cloudflare Web Analytics require additional disclosures or self-hosted fonts in target regions (note: EU courts have scrutinized unconsented Google Fonts IP transfers).
4. **Terms of Use liability & warranty clauses:** Review enforceability of "as is" disclaimers and add appropriate limitation-of-liability / indemnification / dispute-resolution terms.
5. **Operator capacity & minor/guardian oversight:** If the project operator is under the legal age of majority, confirm guardian approval, ownership, domain registration, Resend account terms, and statutory officer disclosures with a qualified lawyer and parent/guardian.
6. **Grievance/takedown timelines & safe harbour:** Confirm whether a named Grievance Officer, acknowledgment deadline, and takedown procedure are required under applicable law.
7. **Retention & deletion workflow:** Document how Contact/Feedback emails arriving in Gmail are retained, archived, or deleted upon a privacy request.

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
  4. Revisit whether the unused static import `src/assets/editorial/studio_workspace_1797705939079.jpg` needs to remain bundled in `dist/assets/` during any future cleanup release.
  5. Record separate provenance if needed for the 5 out-of-scope PNG brand/icon assets under `public/` (`pwa-*.png`, `apple-touch-icon.png`, `og-image.png`).
