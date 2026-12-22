import type { TechArticle, TechTopic } from '../../types/knowledge';

export const TECH_TOPICS: readonly TechTopic[] = Object.freeze([
  'Web Platform & Browsers',
  'AI & Research',
  'Security & Privacy',
  'Document & Media Standards',
  'Open Source & Dev Tools',
  'India Tech Ecosystem',
]);

/**
 * Curated, low-volume, source-grounded editorial briefings.
 * Strictly zero fake breaking news, invented quotes, or copied articles.
 * Every entry separates confirmed facts from unknowns and links to primary sources.
 */
export const TECH_ARTICLES: readonly TechArticle[] = Object.freeze([
  {
    id: 'tech-webcrypto-wasm-local-tools',
    slug: 'browser-local-file-tools-web-platform',
    headline: 'How Modern Browser APIs Make Local-First File Utilities Practical Without Uploads',
    dek: 'WebAssembly, Web Crypto, and typed binary buffers now let browsers inspect PDFs, archives, images, and hashes directly in tab memory — with clear mobile memory trade-offs.',
    topic: 'Web Platform & Browsers',
    articleType: 'Analysis',
    tags: ['web-platform', 'privacy', 'webassembly', 'web-crypto'],
    featured: true,
    publishedAt: '2026-12-19',
    publishedDisplay: '19 Dec 2026',
    authorId: 'uvora-systems',
    editorId: 'uvora-editorial',
    whatHappened: [
      'Over the past several years, browser vendors standardised key low-level capabilities including WebAssembly, SubtleCrypto (Web Crypto API), structured cloning in Web Workers, and OffscreenCanvas.',
      'Together, these APIs allow everyday file utilities — PDF page reorganisation, SHA-256 hashing, ZIP central-directory inspection, and image transcoding — to execute completely on the user’s device inside a browser tab.',
    ],
    confirmedFacts: [
      'SubtleCrypto.digest() is supported across all modern evergreen browsers for SHA-256, SHA-384, and SHA-512 inside secure (HTTPS/localhost) contexts.',
      'WebAssembly provides predictable near-native execution speed for compression, image codecs, and document parsing libraries.',
      'Browser-local execution eliminates server-side file retention risk because raw document bytes are never transmitted over POST/PUT requests.',
    ],
    whatIsUnknown: [
      'Mobile browser tab memory limits vary sharply across iOS Safari, Android Chrome, and low-RAM devices, so very large multi-hundred-megabyte files can still hit OS tab eviction.',
      'Browser-local parsing cannot substitute for desktop antivirus scanning or cryptographic hardware verification against already-compromised operating systems.',
    ],
    whyItMatters: [
      'Most users who need to merge two PDFs, convert a WebP image, or verify a checksum previously had to choose between installing heavyweight software or uploading private records to unknown third-party servers.',
      'Local-first web tools shift the privacy default: you can inspect Network activity in DevTools (or disconnect Wi-Fi after loading) and verify directly that no file leaves your device.',
    ],
    whoIsAffected: 'Students, remote workers, journalists, legal/accounting teams, and everyday users handling sensitive files on web or mobile devices.',
    primarySources: [
      { label: 'MDN — Web Crypto API (SubtleCrypto)', url: 'https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto', sourceType: 'documentation', checkedAt: '2026-12-19' },
      { label: 'MDN — WebAssembly Overview', url: 'https://developer.mozilla.org/en-US/docs/WebAssembly', sourceType: 'documentation', checkedAt: '2026-12-19' },
    ],
    secondarySources: [
      { label: 'W3C — Web Cryptography API Recommendation', url: 'https://www.w3.org/TR/WebCryptoAPI/', sourceType: 'standard', checkedAt: '2026-12-19' },
    ],
    relatedDiscoverSlugs: ['squoosh', 'duckdb', 'firefox'],
    relatedExplainerSlugs: ['local-vs-cloud-file-processing', 'what-happens-when-you-upload-a-file'],
    relatedGuideSlugs: ['protect-private-files-online', 'merge-and-split-pdfs-locally'],
    correctionLog: [],
    status: 'published',
  },
  {
    id: 'tech-passkeys-webauthn',
    slug: 'passkeys-replacing-shared-passwords',
    headline: 'Passkeys and WebAuthn: Where Passwordless Sign-In Stands for Everyday Users',
    dek: 'Phishing-resistant public-key credentials built on FIDO2/WebAuthn reduce reliance on memorised secrets, though cross-ecosystem recovery still requires careful setup.',
    topic: 'Security & Privacy',
    articleType: 'Security Explainer',
    tags: ['passkeys', 'webauthn', 'authentication', 'phishing'],
    featured: false,
    publishedAt: '2026-12-17',
    publishedDisplay: '17 Dec 2026',
    authorId: 'uvora-editorial',
    editorId: 'uvora-systems',
    whatHappened: [
      'Major operating systems, browsers, and open-source password managers now support synced passkeys built on the W3C WebAuthn and FIDO2 specifications.',
      'Unlike traditional passwords, a passkey binds a unique cryptographic key pair directly to a website’s exact origin domain, preventing credential submission on lookalike phishing sites.',
    ],
    confirmedFacts: [
      'WebAuthn checks the browser’s exact origin string during authentication; a fake lookalike domain cannot trigger a valid signature for the real site.',
      'Only the public key is stored on the service provider’s server — a server breach does not expose a reusable password secret.',
      'Independent password managers such as Bitwarden allow storing and syncing passkeys across different operating systems rather than locking them inside one vendor account.',
    ],
    whatIsUnknown: [
      'Long-term interoperability of passkey export/import standards across competing consumer wallets continues to evolve.',
      'Account-recovery fallbacks on some services still rely on SMS or email reset links, which can weaken end-to-end phishing protection if left unhardened.',
    ],
    whyItMatters: [
      'Credential reuse and convincing phishing pages remain among the most common causes of everyday account takeover.',
      'Adopting passkeys — alongside a reliable backup recovery plan and a cross-platform password manager — removes the weakest link of typing static shared secrets.',
    ],
    whoIsAffected: 'Anyone maintaining email, banking, cloud storage, GitHub, or work accounts across phones and laptops.',
    primarySources: [
      { label: 'W3C — Web Authentication (WebAuthn) Specification', url: 'https://www.w3.org/TR/webauthn-2/', sourceType: 'standard', checkedAt: '2026-12-19' },
      { label: 'FIDO Alliance — Passkeys Overview', url: 'https://fidoalliance.org/passkeys/', sourceType: 'documentation', checkedAt: '2026-12-19' },
    ],
    secondarySources: [
      { label: 'MDN — Web Authentication API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Authentication_API', sourceType: 'documentation', checkedAt: '2026-12-19' },
    ],
    relatedDiscoverSlugs: ['bitwarden', 'github', 'firefox'],
    relatedExplainerSlugs: ['how-passkeys-work'],
    relatedGuideSlugs: ['verify-software-downloads'],
    correctionLog: [],
    status: 'published',
  },
  {
    id: 'tech-ai-citations-verification',
    slug: 'evaluating-ai-generated-citations-and-sources',
    headline: 'Why Source Verification Matters More as AI Assistants Embed Web Lookup',
    dek: 'Combining language models with web search reduces some recall failures, yet misattributed claims, stale pricing, and broken links still surface without manual checks.',
    topic: 'AI & Research',
    articleType: 'Briefing',
    tags: ['ai-literacy', 'citations', 'search', 'editorial-trust'],
    featured: false,
    publishedAt: '2026-12-15',
    publishedDisplay: '15 Dec 2026',
    authorId: 'uvora-editorial',
    editorId: 'uvora-systems',
    whatHappened: [
      'Modern AI assistants increasingly blend retrieval (fetching live web pages or uploaded PDFs) with language generation to produce cited summaries.',
      'While grounded answers are often more useful than pure memory generation, fluent prose and inline footnote markers can still give readers misplaced confidence if the cited source is misread or outdated.',
    ],
    confirmedFacts: [
      'Search engines and editorial standards explicitly advise evaluating usefulness, originality, and verifiable primary sourcing regardless of how a draft was produced.',
      'Generated summaries can drop qualifiers — such as regional pricing exclusions, beta status, or "may" vs "must" obligations in policies.',
    ],
    whatIsUnknown: [
      'No automated benchmark guarantees zero citation errors across open-ended real-world questions.',
      'Vendor retention and training defaults on consumer vs enterprise tiers change periodically and must be re-checked directly on official policy pages.',
    ],
    whyItMatters: [
      'When publishing product directories, technical tutorials, or policy guides, linking directly to primary documentation and stamping explicit verification dates gives readers an auditable trail.',
    ],
    whoIsAffected: 'Students, journalists, product researchers, software buyers, and editorial teams.',
    primarySources: [
      { label: 'Google Search Central — Guidance on Generative AI Content', url: 'https://developers.google.com/search/docs/fundamentals/using-gen-ai-content', sourceType: 'policy', checkedAt: '2026-12-19' },
    ],
    secondarySources: [
      { label: 'Anthropic Documentation & Privacy', url: 'https://www.anthropic.com/privacy', sourceType: 'policy', checkedAt: '2026-12-19' },
      { label: 'OpenAI Privacy Policy', url: 'https://openai.com/policies/privacy-policy/', sourceType: 'policy', checkedAt: '2026-12-19' },
    ],
    relatedDiscoverSlugs: ['claude', 'chatgpt', 'zotero', 'ollama'],
    relatedExplainerSlugs: ['how-ai-assistants-make-mistakes'],
    relatedGuideSlugs: ['verify-ai-research-claims'],
    correctionLog: [],
    status: 'published',
  },
  {
    id: 'tech-pdf-open-standards',
    slug: 'why-open-document-and-pdf-standards-endure',
    headline: 'Open Document Formats (PDF, ODF, Markdown, CSV) and Long-Term File Readability',
    dek: 'Choosing documented, non-proprietary container formats prevents vendor lock-in and makes local inspection possible years after an app changes pricing or shuts down.',
    topic: 'Document & Media Standards',
    articleType: 'Standards Update',
    tags: ['pdf', 'markdown', 'csv', 'opendocument', 'portability'],
    featured: false,
    publishedAt: '2026-12-12',
    publishedDisplay: '12 Dec 2026',
    authorId: 'uvora-systems',
    editorId: 'uvora-editorial',
    whatHappened: [
      'Cloud workspaces increasingly store notes, tables, and project specs in proprietary block schemas. Meanwhile, open standards — ISO PDF, OpenDocument (ODF), RFC 4180 CSV, RFC 8259 JSON, and CommonMark Markdown — remain readable across competing offline tools.',
    ],
    confirmedFacts: [
      'PDF is standardised internationally by ISO (via PDF Association stewardship), allowing independent viewers and libraries to read and write page trees.',
      'Plain UTF-8 Markdown, CSV, and JSON files can be opened, diffed, backed up, and parsed decades later with minimal tooling.',
      'Modern Office formats (.docx, .xlsx) and OpenDocument formats (.odt, .ods) are ZIP archives containing structured XML, making integrity inspection straightforward.',
    ],
    whatIsUnknown: [
      'Complex layout fidelity across independent office engines still varies when documents rely on proprietary fonts, embedded scripts, or macros.',
    ],
    whyItMatters: [
      'Keeping an export in an open standard format ensures your writing, datasets, and archives stay under your control regardless of subscription changes.',
    ],
    whoIsAffected: 'Writers, researchers, students, small businesses, and anyone archiving important records.',
    primarySources: [
      { label: 'PDF Association — Specification Archive', url: 'https://pdfa.org/pdf-specification-archive/', sourceType: 'standard', checkedAt: '2026-12-19' },
      { label: 'CommonMark Specification', url: 'https://spec.commonmark.org/', sourceType: 'standard', checkedAt: '2026-12-19' },
      { label: 'RFC 8259 — JSON Data Interchange Format', url: 'https://datatracker.ietf.org/doc/html/rfc8259', sourceType: 'standard', checkedAt: '2026-12-19' },
    ],
    secondarySources: [
      { label: 'The Document Foundation — LibreOffice & ODF', url: 'https://www.libreoffice.org', sourceType: 'official-page', checkedAt: '2026-12-19' },
    ],
    relatedDiscoverSlugs: ['libreoffice', 'obsidian', 'pandoc', 'typst'],
    relatedExplainerSlugs: ['how-image-formats-differ', 'local-vs-cloud-file-processing'],
    relatedGuideSlugs: ['merge-and-split-pdfs-locally', 'open-and-inspect-csv-safely', 'format-and-inspect-markdown'],
    correctionLog: [],
    status: 'published',
  },
  {
    id: 'tech-open-source-local-data-tools',
    slug: 'rise-of-local-first-open-source-developer-utilities',
    headline: 'Plain Files Over Mandatory Cloud Accounts: A Practical Look at Local-First Dev Tools',
    dek: 'Utilities like Bruno, DuckDB, and Obsidian gain traction by storing collections and datasets as inspectable local files compatible with Git and offline work.',
    topic: 'Open Source & Dev Tools',
    articleType: 'Open-Source Spotlight',
    tags: ['open-source', 'local-first', 'developer-tools', 'git'],
    featured: false,
    publishedAt: '2026-12-09',
    publishedDisplay: '9 Dec 2026',
    authorId: 'uvora-systems',
    editorId: 'uvora-editorial',
    whatHappened: [
      'A growing cohort of developer and knowledge tools intentionally keep state inside normal local folders: plain-text HTTP collections (Bruno), single-file SQL analytics (DuckDB), and Markdown vaults (Obsidian/Logseq).',
    ],
    confirmedFacts: [
      'Plain-text storage enables transparent version control, code review diffs, and automated backup scripts without relying on vendor cloud exports.',
      'Open-source licences (such as MIT, Apache-2.0, MPL-2.0, and GPL/AGPL) give teams inspectable terms, though each licence carries distinct redistribution or modification obligations.',
    ],
    whatIsUnknown: [
      'For large non-technical teams requiring granular real-time permissions and managed audit logs, hosted cloud suites often remain simpler operationally.',
    ],
    whyItMatters: [
      'Choosing local-first utilities reduces forced account sign-ups, lowers risk of unexpected workspace lockouts, and pairs naturally with browser-local inspection tools.',
    ],
    whoIsAffected: 'Independent developers, engineering teams, researchers, and technical writers.',
    primarySources: [
      { label: 'DuckDB Official Documentation', url: 'https://duckdb.org/docs/', sourceType: 'documentation', checkedAt: '2026-12-19' },
      { label: 'Bruno GitHub Repository', url: 'https://github.com/usebruno/bruno', sourceType: 'documentation', checkedAt: '2026-12-19' },
    ],
    secondarySources: [
      { label: 'Open Source Initiative — Licence Directory', url: 'https://opensource.org/licenses', sourceType: 'standard', checkedAt: '2026-12-19' },
    ],
    relatedDiscoverSlugs: ['bruno', 'duckdb', 'obsidian', 'logseq', 'syncthing'],
    relatedExplainerSlugs: ['how-open-source-licenses-work', 'how-apis-work'],
    relatedGuideSlugs: ['format-and-validate-json', 'compare-text-files-locally'],
    correctionLog: [],
    status: 'published',
  },
  {
    id: 'tech-india-dpdp-copyright-basics',
    slug: 'india-digital-publishing-privacy-and-copyright-basics',
    headline: 'Privacy and Copyright Basics for Independent Digital Platforms Operating in India',
    dek: 'An editorial overview of why transparent data practices, statutory fair-dealing awareness, and clear takedown workflows matter for Indian web publications and utilities.',
    topic: 'India Tech Ecosystem',
    articleType: 'Briefing',
    tags: ['india', 'privacy', 'copyright', 'dpdp', 'publishing'],
    featured: false,
    publishedAt: '2026-12-05',
    publishedDisplay: '5 Dec 2026',
    authorId: 'uvora-editorial',
    editorId: 'uvora-systems',
    whatHappened: [
      'Independent web platforms serving readers in India operate alongside two core legal frameworks: the Copyright Act, 1957 (including Section 52 fair-dealing provisions) and India’s Digital Personal Data Protection (DPDP) Act, 2023 framework.',
    ],
    confirmedFacts: [
      'Processing strictly minimal data — or running file utilities locally inside the browser with zero server upload — inherently shrinks personal data storage obligations.',
      'Original editorial writing, factual naming of products, and outbound linking to official sources are distinct from copying protected vendor copy, illustrations, or third-party articles.',
    ],
    whatIsUnknown: [
      'Subordinate rules, enforcement timelines, and compliance interpretations for commercial websites evolve over time; UVORA is not a law firm and this briefing is informational only, not legal advice.',
    ],
    whyItMatters: [
      'Publishing honest privacy policies, documenting copyright/attribution rules, and providing an accessible correction or takedown route builds reader trust from day one.',
    ],
    whoIsAffected: 'Independent publishers, developers, educators, and small product teams building web tools for Indian and global audiences.',
    primarySources: [
      { label: 'India Code — Copyright Act, 1957', url: 'https://www.indiacode.nic.in/handle/123456789/1367', sourceType: 'policy', checkedAt: '2026-12-19' },
      { label: 'MeitY — Digital Personal Data Protection Act, 2023', url: 'https://www.meity.gov.in/', sourceType: 'policy', checkedAt: '2026-12-19' },
    ],
    secondarySources: [],
    relatedDiscoverSlugs: ['cloudflare-pages', 'github'],
    relatedExplainerSlugs: ['how-open-source-licenses-work', 'local-vs-cloud-file-processing'],
    relatedGuideSlugs: ['protect-private-files-online'],
    correctionLog: [],
    status: 'published',
  },
]);

export function getTechArticleBySlug(slug: string): TechArticle | undefined {
  return TECH_ARTICLES.find((a) => a.slug === slug);
}

export function getTechArticlesByTopic(topic: TechTopic): TechArticle[] {
  return TECH_ARTICLES.filter((a) => a.topic === topic);
}
