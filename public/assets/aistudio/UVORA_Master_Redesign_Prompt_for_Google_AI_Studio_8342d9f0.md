# MASTER REDESIGN & CURATION PROMPT: UVORA (V1.0 ELEVATION)

## 1. ROLE & OBJECTIVE
Act as a Principal Product Designer, Creative Director, and Senior Frontend Architect. Your mission is to perform a comprehensive visual, spatial, and UX overhaul of **UVORA** — a calm, privacy-first, browser-local File & Document Studio paired with an independent software directory, practical How-To guides, Tech briefings, and Explainers.

**CRITICAL CONSTRAINT — PRESERVE ALL EXISTING FUNCTIONALITY:**
Do **not** strip away, mock, or downgrade any of UVORA’s real, working V1.0 functionality. Every single existing feature must remain 100% intact and operational:
- **File & Document Studio:** All 17 verified browser-local utilities across 8 categories (Text/Markdown/HTML Viewer & Editor, CSV/TSV Viewer & Editor, PDF Viewer & Reader, PDF Organizer, ZIP Archive Studio, File Inspector & SHA-256 Hash Calculator, Image Converter, DOCX Reader, Text Utilities, etc.).
- **Discover Directory:** All 30 real software listings with pricing, platform, account, and category filters, plus shortlisting/bookmarking and official outbound links.
- **Knowledge Ecosystem:** 11 How-To Guides (with Short Answer callouts, prerequisites, and step-by-step walkthroughs), 6 UVORA Tech briefings, and 7 Explainers & Research monographs.
- **Settings & Workspace Controls:** Midnight Aurora (Dark), Daylight Crystal (Light), and Follow System themes; 4 Accent Palettes (Aurora Blue, Nebula Violet, Glacier Cyan, Deep Indigo); Reduced Glass Transparency; High Contrast Borders; Interface Density (Comfortable/Compact); Mobile Adaptive Dock Behavior (Adaptive on Scroll, Always Expanded, Always Compact); Text Scale (100%, 112%, 125%); Motion Preference; Enhanced Keyboard Focus Rings; Local Storage Inspector; Portable Workspace Backup & Restore (`.json`); and Granular Data Controls.
- **Standards & Support:** About UVORA, Help Centre & FAQs (with Keyboard Shortcuts), Editorial Policy, Copyright & Attribution Policy, and the local-only Contact & Support Message Builder (`.txt` export).

Your job is to transform **how UVORA looks, feels, breathes, and flows** — elevating it from a dense, stacked utility site into a curated, atmospheric, editorial-grade digital flagship.

---

## 2. CURATED VISUAL DIRECTION (SYNTHESIZING THE DESIGN REFERENCES)
Unify the following design languages into one cohesive, unmistakable identity for UVORA. Do not create a fragmented collage; instead, extract the strongest architectural principle from each aesthetic:

1. **Architectural Editorial Hero & Spec-Sheet Precision:**
   - Adopt bold, high-impact display typography that commands the viewport, paired with moody, atmospheric architectural/spatial imagery.
   - Introduce crisp, high-contrast **technical data-spec panels** (inspired by architectural floorplan/metric split bars) to showcase UVORA’s core numbers (`17 TOOLS`, `30 PRODUCTS`, `11 GUIDES`, `0 BYTES UPLOADED`) with stark, scannable precision rather than generic rounded stat boxes.
2. **Industrial Precision Navigation & Controls:**
   - Replace cluttered headers with sleek, floating **dark glass pill navigation bars** featuring subtle hairline dividers separating the brand mark, primary links, and secondary utility actions.
   - Use dual-action segmented pill CTAs (e.g., `Launch Studio | Explore Directory`) with tactile hover states and crisp micro-copy.
3. **Technical Swiss Metadata & Tactile Layering:**
   - Infuse subtle, purposeful technical micro-typography (monospace labels, version tags like `V1.0 // BROWSER-LOCAL`, hairline horizontal rules, and coordinate-style section indices like `01 / STUDIO`, `02 / DIRECTORY`) to reinforce UVORA’s engineering-grade, zero-tracking credibility.
4. **Framed Spatial Viewport & Interactive Category Strips:**
   - Give the hero and major showcase sections a refined, framed presentation with generous breathing room.
   - Use a horizontal **interactive visual card strip** (where the active card expands to reveal a quick action or preview, while adjacent cards remain compact and rounded) for quick-jumping into popular tools (PDF Viewer, CSV Studio, Image Converter, Hash Inspector).
5. **Atmospheric Aurora Depth:**
   - Use deep, dark-mode obsidian/midnight canvases (`#05060A` to `#0B0E17`) illuminated by subtle, organic **aurora/nebula light trails** (blending Aurora Blue, Nebula Violet, and Glacier Cyan) behind key headlines and active workspace cards. Keep the glow restrained and sophisticated—never neon or garish.
6. **Luminous Specular Glassmorphism & Micro-Lighting:**
   - Upgrade all standard dark cards to **lit glass surfaces**. Feature subtle top-edge volumetric light falloff (as if illuminated from above), crisp `1px` specular border gradients (`rgba(255,255,255,0.14)` fading into `rgba(255,255,255,0.03)`), and delicate corner light-glints on active/featured cards (such as the Active Workspace Profile card or primary tool cards).
   - Ensure nested surfaces (cards inside cards) use distinct, well-calibrated luminance steps so text contrast always exceeds WCAG AA.
7. **Modern AI/SaaS Interactive Workspace Ergonomics:**
   - Structure the File Studio and individual tool pages like a premium modern workspace: clean 2x2 starter action grids, uncluttered dropzones, luminous focus states on inputs, and distraction-free editor canvases.
8. **Refined Mobile-First Ergonomics & Bento Grids:**
   - Polish the mobile experience with a clean, floating frosted-glass bottom dock that never awkwardly collides with page text, floating top search pills, and 2-column bento/masonry cards with crisp top-left category/status pills.

---

## 3. DESIGN SYSTEM & TOKEN ARCHITECTURE

### Typography
- **Display / Hero Headlines:** Geometric, high-craft sans-serif (e.g., `Plus Jakarta Sans`, `Space Grotesk`, or `Inter Display`) with tight letter-spacing (`-0.03em` to `-0.04em`), bold weight (`700–800`), and subtle gradient fills on 1–2 emphasis words (e.g., *"Fluid tools and independent knowledge, under one roof."*).
- **Body Copy:** Clean, highly legible sans-serif (`Inter`) with generous line-height (`1.6`) and muted secondary text (`#94A3B8` in dark mode) to prevent visual fatigue.
- **Technical / Metadata Labels:** Crisp monospace (`JetBrains Mono` or `IBM Plex Mono`), uppercase, wide tracking (`0.08em`), `11px–12px` for section indices, file extensions (`PDF`, `CSV`, `SHA-256`), and privacy badges (`LOCAL MEMORY ONLY`).

### Surface & Lighting Hierarchy (Midnight Aurora Default)
- **Canvas Base:** `#05070C` with ultra-subtle radial atmospheric mesh gradients at the top of the viewport.
- **Elevated Glass Surface:** `rgba(15, 19, 30, 0.65)` with `backdrop-filter: blur(20px) saturate(140%)`, subtle inner top-edge highlight (`inset 0 1px 0 rgba(255,255,255,0.12)`), and `1px solid rgba(255,255,255,0.08)`.
- **Featured / Active Card Lighting:** Add a soft, directional radial spotlight (`radial-gradient` from the top-center) behind the card border and header so key modules feel physically lit and dimensional.
- **Accessibility Overrides:** Ensure that toggling **Reduced Glass Transparency** cleanly swaps translucent layers for solid, high-legibility matte surfaces (`#0E121D`), and **High Contrast Borders** boosts all border opacities to crisp, unmistakable outlines.

---

## 4. HOME PAGE ARCHITECTURAL REDESIGN (SECTION-BY-SECTION)

Redesign the Home Page to eliminate the repetitive vertical card stack seen in the current build. Give it an editorial rhythm with alternating layouts and generous vertical spacing (`80px–120px` between major sections on desktop, `48px–64px` on mobile):

### A. Top Navigation Bar
- **Desktop:** Floating glass pill bar centered or split cleanly: `[U UVORA]` on the left, `[Studio | Discover | How-To | Tech | Explainers]` in a unified center pill, and `[Search ⌘K | Theme Toggle | Settings]` on the right.
- **Mobile:** Minimalist sticky glass header with `[U UVORA]`, quick Search trigger, and Theme Toggle. Ensure generous top padding so headlines never feel cramped against the browser chrome.

### B. Hero Section (Editorial + Functional)
- **Eyebrow Pill:** Subtle glass badge with a pulsing emerald dot: `V1.0 • 100% BROWSER-LOCAL PROCESSING`.
- **Headline:** Massive, crisp display typography: **"Fluid tools and independent knowledge, under one roof."** with a subtle aurora gradient on *"independent knowledge"*.
- **Unified Command Search Bar:** A centerpiece, glowing glass search input (`Search PDFs, CSV, passkeys, guides, or tools...`) with a sleek integrated `Search` button and keyboard shortcut hint (`⌘K`).
- **Interactive Quick-Jump Strip:** Directly beneath the search bar, replace plain text links with sleek, tactile glass pill chips or compact visual cards (`PDF Viewer`, `CSV Studio`, `Image Converter`, `Discover Directory`).
- **Architectural Spec-Sheet Strip:** Replace the current plain 5-item summary box with a sleek, high-contrast split showcase:
  - Left/Top: Curated atmospheric architectural visual representing UVORA’s calm, structured digital space, overlaid with a translucent glass badge (`0 Bytes Uploaded • Local RAM Execution`).
  - Right/Bottom: A stark, precision-engineered metric grid displaying `17` (*File Studio Tools*), `30` (*Verified Products*), `11` (*Practical Guides*), `06` (*Tech Briefings*), and `07` (*Research Explainers*) in bold display numerals with clickable jump arrows.

### C. Section 01: File & Document Studio (Bento Showcase)
- **Header:** Monospace index `01 // ACTIVE STUDIO • BROWSER-LOCAL`, bold title, concise 2-line description, and a dual-action pill CTA (`Launch Studio →` | `Browse all 17 tools`).
- **Curated Bento Grid (instead of a long vertical list):**
  - Feature a large, top-lit hero card for the flagship tool (e.g., **PDF Viewer & Organizer** or **Text, Markdown & HTML Studio**) with a subtle visual preview/schematic and file-type badges.
  - Pair it with a crisp 2-column (mobile) / 3-column (desktop) bento grid of top tools (`CSV/TSV Studio`, `ZIP Archive Studio`, `SHA-256 File Inspector`, `Image Converter`), each with a crisp icon, 1-line summary, format tags, and a subtle corner arrow that illuminates on hover.

### D. Section 02: Independent Directory (Discover Trusted Software)
- **Header:** `02 // INDEPENDENT DIRECTORY • OFFICIAL LINKS ONLY`, title *"Discover Trusted Software"*, and a clear trust callout (*"30 real tools • Zero fake ratings • Transparent pricing"*).
- **Curated Preview Cards:** Display a refined 2x2 or horizontal scrollable grid of featured software cards (e.g., `ChatGPT`, `Ollama`, `Obsidian`, `Notion`, `Logseq`) with clean category pills (`AI`, `Productivity`), pricing badges (`Freemium`, `Open Source`), offline capability indicators, and a clean `View Profile →` footer.
- **CTA:** Full-width subtle glass button: `Explore all 30 directory entries →`.

### E. Section 03 & 04: Knowledge Hub (Tech Briefings, How-To Guides & Explainers)
- Combine the editorial sections into a high-craft **Magazine / Research Layout**:
  - **How-To Guides:** Numbered (`01`, `02`, `03`, `04`) editorial rows separated by hairline dividers, showing difficulty level (`Beginner`), read time (`3 min`), crisp title, and a clean right-aligned arrow.
  - **Tech & Explainers:** A 2-column dark glass card grid with subtle atmospheric gradients and source-linked citation badges.

### F. Footer
- Clean, structured multi-column dark footer with generous bottom padding (`pb-28` on mobile) so the floating bottom dock **never** overlaps the copyright line, Privacy Policy, or Terms of Use links.

---

## 5. CORE WORKSPACE & SUB-PAGE REFINEMENTS

### 1. File Studio (`/file-studio`) & Interactive Tool Views (e.g., Text Editor)
- **Filter Bar:** Combine the search input, sort dropdown, and category filter pills (`All tools 17`, `Documents`, `Spreadsheets`, `PDFs`, `Images`, `Archives`) into a sticky, sleek glass toolbar.
- **Tool Workspace:** When a user opens a tool (like the Text/Markdown/HTML Editor):
  - Make the **File Dropzone** feel premium and inviting: a dashed luminous border, centered glowing icon, clear accepted formats (`TXT, MD, HTML • Max 5 MB`), and a prominent primary CTA (`Open text file`).
  - Place the editor controls (`TXT | MD | HTML` segmented switcher, `Undo / Redo / Clear`, `Find & Replace`) in a compact, cohesive toolbar attached directly to the editor frame.
  - Display live stats (`0 words • 0 characters • 0 lines • UTF-8`) in a clean monospace status bar at the bottom of the editor, followed by a sleek **Export & Download** card.

### 2. Discover Directory (`/discover`)
- Elevate the filter controls into a collapsible or compact glass control bar so the directory entries appear immediately above the fold.
- Give each software card clear visual hierarchy: Title + Maker on top, crisp 2-line description, OS/Platform tags (`Windows`, `macOS`, `Linux`), and a bottom action bar with Bookmark, Save, and `Profile →`.

### 3. Settings (`/settings`)
- **Active Workspace Profile Card:** Style this as the crown jewel of the Settings page using the **top-lit luminous glass card** aesthetic—showing the active theme, accent color dot, text scale, and dock mode at a glance.
- Keep the horizontal tab switcher (`Appearance`, `Personalisation`, `Accessibility`, `Search`, `Privacy & Storage`) sticky and smoothly scrollable with clear active pill highlighting.
- Ensure all toggles, radio cards, and storage progress bars have crisp tactile feedback and immediate visual updates.

---

## 6. FIXING NAVIGATION & MOBILE DOCK UX ISSUES
In the current build, the floating bottom dock on mobile occasionally overlaps the bottom-most content of pages and feels visually dense during its scroll-morph transition. Fix this decisively:
- **Safe-Area Clearance:** Add a global bottom padding buffer (`padding-bottom: 104px`) to the main layout container on mobile viewports so users can always scroll past the dock to cleanly read and tap footer links, export buttons, and form previews.
- **Refined Glass Pill Dock:** Slim down the dock height slightly, use a frosted translucent surface with a crisp `1px` specular top border, and ensure the active tab has a soft luminous pill backdrop rather than a heavy solid block.
- **Smooth Morphing:** When `Adaptive on Scroll` is active, animate the transition between the 5-tab dock (`Home`, `Studio`, `Discover`, `How-To`, `More`) and the compact search pill (`Menu | Search UVORA... | Back-to-Top`) using smooth CSS spring/cubic-bezier transitions (`cubic-bezier(0.22, 1, 0.36, 1)`) with zero layout jitter.

---

## 7. TECHNICAL & QUALITY GUARDRAILS
- **Responsive Excellence:** Ensure seamless scaling from `360px` mobile screens up to `1440px+` ultrawide desktops.
- **Performance:** Keep glassmorphism GPU-friendly; avoid excessive nested `backdrop-filter` layers inside long scrolling lists.
- **Accessibility:** Maintain full keyboard navigation (`Tab`, `Enter`, `Esc`, `⌘K`), respect `prefers-reduced-motion` and UVORA’s built-in Motion Preference toggle, and ensure all 4 Accent Palettes + Light/Dark modes maintain WCAG AA contrast ratios.
- **Honest Scope:** Never invent fake user counts, star ratings, or cloud-sync claims. Keep UVORA’s honest, browser-local, transparent voice intact across all UI copy.

---

## 8. EXECUTION INSTRUCTIONS
1. First, outline the updated CSS design tokens (colors, glass surfaces, lighting gradients, typography scale, spacing) and layout shell fixes (including the mobile dock clearance).
2. Next, implement the redesigned **Home Page** following the exact editorial + bento + spec-sheet architecture above.
3. Then, systematically apply the upgraded design system to **File Studio**, **Tool Workspaces**, **Discover**, **How-To**, **Settings**, and **More/Policy pages** so the entire application feels like one cohesive, museum-grade product.