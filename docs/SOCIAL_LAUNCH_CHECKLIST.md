# UVORA Social & Distribution Launch Checklist

No social accounts have been created, no handles are claimed, and no posts have been published. Use this checklist when the operator is ready to announce UVORA publicly.

## Implemented Sharing Assets & Tags

- **Primary OG / Twitter card image:** `/og-image.png` (`1200×630` PNG, exact 1.91:1 ratio, dark slate canvas, UVORA geometric mark, `"One place. Endless possibilities."`, zero fake badges or counts).
- **Favicons & PWA icons:** `/icon.svg`, `/pwa-192x192.png`, `/pwa-512x512.png`, `/pwa-maskable-512x512.png`, `/apple-touch-icon.png`.
- **Static & dynamic metadata:** `<title>`, `<meta name="description">`, `<meta name="robots">`, `og:title`, `og:description`, `og:type`, `og:url`, `og:locale`, `og:image`, `og:image:width`, `og:image:height`, `og:image:alt`, `twitter:card` (`summary_large_image`), `twitter:title`, `twitter:description`, `twitter:image`, `twitter:image:alt`, and self-referencing canonical URLs.
- **Footer entry points:** Clear links to File Studio, Discover, How-To, Tech, Explainers, Library, Search, About, Help Centre, **Contact Us** (`/contact`), **Feedback & Bugs** (`/feedback`), Editorial Policy, Copyright, Privacy, Terms, and Corrections Log.

## Asset Checklist for External Profiles (Operator-Created)

- [ ] Profile avatar: `512×512` PNG (use `/pwa-512x512.png`).
- [ ] Banner / header image: `1500×500` (X) or `1584×396` (LinkedIn), adapted from `/og-image.png` with safe margins.
- [ ] Bio tagline: `"One place. Endless possibilities. Browser-local File & Document Studio paired with source-verified software discovery and practical guides."`
- [ ] Canonical link: `https://uvora.pages.dev/` (or verified custom domain once migrated).
- [ ] Never publish fake user counts, fake ratings, or unverified partnership claims.

## Post-Deploy Link Preview Verification

- [ ] Verify `/` preview renders `og-image.png` (`1200×630`) on Slack, Discord, WhatsApp, LinkedIn, and X Card Validator.
- [ ] Verify sample deep links (`/files`, `/discover`, `/how-to`, `/tech`) display clean fallback metadata (and note SPA limitations for non-JS scrapers).
- [ ] Verify `https://uvora.pages.dev/robots.txt` and `https://uvora.pages.dev/sitemap.xml` respond HTTP `200`.
