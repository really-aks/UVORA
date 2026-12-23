# Third-Party Notices

This document records third-party software libraries, bundled fonts, and externally loaded font families used by **UVORA** (`really-aks/UVORA`). Versions and licence identifiers were verified directly from the installed `node_modules` packages, `package-lock.json`, `public/fonts/OFL.txt`, and upstream font licence files as of **2026-12-21** (re-verified for `react`, `react-dom`, `react-router`, `motion`, `@pdf-lib/fontkit`, `wrangler`, and `playwright-core` on **2026-12-23**).

> **Important Notice:** This file is an engineering attribution inventory, **not legal advice and not a legal certification**. Final licence compliance review, trademark checks, and any unresolved items listed in Section 6 remain the responsibility of the project operator and qualified legal counsel prior to commercial distribution or policy publication.

---

## 1. Browser-Distributed Direct Runtime Dependencies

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

### 1.1 Dual-Licence Election — `jszip@3.10.2`

`jszip` is dual-licensed under **either** the MIT License **or** GPL-3.0-or-later (`"license": "(MIT OR GPL-3.0-or-later)"` and verified in `node_modules/jszip/LICENSE.markdown`: *"At your choice you may use it under the MIT license *or* the GPLv3 license."*).

**UVORA elects to use and redistribute `jszip@3.10.2` under the MIT License**, which is compatible with UVORA's proprietary/closed or permissive distribution options provided the copyright and permission notice are preserved.

---

## 2. Browser-Distributed Transitive Runtime Dependencies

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

## 3. Bundled & Externally Loaded Fonts

### 3.1 Bundled Font Asset (Served from `public/fonts/`)

| Font Family | File | Licence | Copyright Notice | Evidence Source |
| :--- | :--- | :--- | :--- | :--- |
| Noto Sans (Regular) | `public/fonts/NotoSans-Regular.ttf` | SIL Open Font License 1.1 (OFL-1.1) | Copyright 2022 The Noto Project Authors (`https://github.com/notofonts/latin-greek-cyrillic`) | `public/fonts/OFL.txt` (shipped alongside font) |

### 3.2 Externally Loaded Google Fonts (Loaded via `index.html` stylesheet)

These fonts are requested directly from `fonts.googleapis.com` / `fonts.gstatic.com` at runtime and are **not** bundled inside `dist/`. Copyright headers verified from upstream `google/fonts` `OFL.txt` files:

| Font Family | Licence | Copyright Notice | Upstream Source |
| :--- | :--- | :--- | :--- |
| Bricolage Grotesque | SIL OFL 1.1 | Copyright 2022 The Bricolage Grotesque Project Authors (`https://github.com/ateliertriay/bricolage`) | `google/fonts` `ofl/bricolagegrotesque/OFL.txt` |
| Plus Jakarta Sans | SIL OFL 1.1 | Copyright 2020 The Plus Jakarta Sans Project Authors (`https://github.com/tokotype/PlusJakartaSans`) | `google/fonts` `ofl/plusjakartasans/OFL.txt` |
| JetBrains Mono | SIL OFL 1.1 | Copyright 2020 The JetBrains Mono Project Authors (`https://github.com/JetBrains/JetBrainsMono`) | `google/fonts` `ofl/jetbrainsmono/OFL.txt` |
| Newsreader | SIL OFL 1.1 | Copyright 2020 The Newsreader Project Authors (`http://github.com/productiontype/Newsreader`) | `google/fonts` `ofl/newsreader/OFL.txt` |

---

## 4. Build-Only, Development, and Platform-Template Tooling (Not Bundled in Browser Output)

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

## 5. Key Licence Texts & Mandatory Notices

### 5.1 MIT License (Standard Text)

Applies to `react`, `react-dom`, `scheduler`, `react-router`, `motion`, `framer-motion`, `pdf-lib`, `@pdf-lib/standard-fonts`, `@pdf-lib/upng`, `jszip` (MIT option), `pako` (JS port portion), `qrcode`, and MIT transitive dependencies listed in Sections 1–2 with their respective copyright notices above.

> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

### 5.2 ISC License (`lucide-react` & Feather Attribution)

> Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2023 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2025.
>
> Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.
>
> THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

### 5.3 Zlib License (`pako@1.0.11` zlib 1.2.8 Port)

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

### 5.4 Apache License 2.0 (`pdfjs-dist@6.5.438`)

Licensed under the **Apache License, Version 2.0** (January 2004). Full text is distributed in `node_modules/pdfjs-dist/LICENSE` and available at `https://www.apache.org/licenses/LICENSE-2.0`. UVORA uses `pdfjs-dist` unmodified via its standard build/worker artifacts.

### 5.5 Zero-Clause BSD / 0BSD (`tslib@2.9.1`)

> Copyright (c) Microsoft Corporation.
>
> Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted.
>
> THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

### 5.6 SIL Open Font License 1.1 (`Noto Sans` & External Google Fonts)

The bundled `Noto Sans` font is accompanied by its complete licence text in `public/fonts/OFL.txt`. The four externally loaded Google Fonts (`Bricolage Grotesque`, `Plus Jakarta Sans`, `JetBrains Mono`, `Newsreader`) are licensed under SIL OFL 1.1 (full text at `https://openfontlicense.org` / `https://scripts.sil.org/OFL`).

---

## 6. Unresolved / Verification-Required Items

The following items require explicit operator confirmation or legal review before launch and are **not** certified complete here:

1. **`@pdf-lib/fontkit@1.1.1` standalone licence file:** Both the installed npm tarball and the `Hopding/fontkit` repository root omit a standalone `LICENSE` file. `package.json` declares `"license": "MIT"`, and `README.md` documents it as a fork of `foliojs/fontkit` (whose upstream `LICENSE` is MIT, `Copyright (c) 2014-present Devon Govett`). **Action required:** Operator/legal counsel should confirm whether written acknowledgement of the fork's MIT status suffices or whether an upstream issue/alternative fontkit source should be evaluated.
2. **Transitive `cookie-es`, `@remix-run/route-pattern`, `motion-dom`, `motion-utils` licence file headers:** Declared `"MIT"` in `package.json`; individual copyright lines should be verified against upstream repositories if distributing source archives outside standard npm resolution.
3. **Visual asset provenance (`aurora_*.jpg` and `src/assets/editorial/*.jpg`) — RESOLVED (operator-confirmed, 2026-12-22):** Previously listed as unresolved under an incorrect path (`src/assets/`). The 4 `aurora_*.jpg` files actually reside in `public/assets/images/` alongside 5 editorial JPEGs in `src/assets/editorial/`. The operator has confirmed all 9 images were AI-generated during UVORA development using Gemini and elected to retain all 9 as-is. See **Section 7** for the exact inventory, decision status, and the distinction between operator confirmation and independently verified generation records or commercial-use terms.
4. **External Google Fonts runtime requests:** While Google Fonts families are SIL OFL 1.1 licensed, loading them from `fonts.googleapis.com` / `fonts.gstatic.com` transmits visitor IP/request metadata to Google — already documented as a privacy/GDPR decision item in UVORA's operational readiness records.
5. **Template dependencies (`@google/genai`, `express`, `dotenv`):** Retained for AI Studio platform metadata compatibility (`MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`). If UVORA is later maintained solely as a standalone static Cloudflare Pages repository, the operator may confirm whether to remove these unused packages and their transitive lockfile entries.
6. **Public hosting of `THIRD_PARTY_NOTICES.md`:** A plain-text copy is now published at `/third-party-notices.txt` (`public/third-party-notices.txt`) and linked from `/copyright` and the site Footer. Keep both files synchronized when updating dependencies.
7. **`react-router` patch-version drift in workspace:** `node_modules/react-router` is currently `8.5.3` while `package-lock.json` resolves `8.5.4` (re-verified `2026-12-23`; no network reinstall performed). Re-running `npm ci` in CI/release builds will align `node_modules` with `package-lock.json` (`8.5.4`).

---

## 7. Project Visual Assets — Operator-Confirmed Provenance (Resolved 2026-12-22)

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
