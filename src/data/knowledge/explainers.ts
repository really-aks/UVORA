import type { ExplainerArticle, ExplainerTopic } from '../../types/knowledge';

export const EXPLAINER_TOPICS: readonly ExplainerTopic[] = Object.freeze([
  'Privacy & Browser Architecture',
  'AI Literacy',
  'Web & Software Foundations',
  'Media & File Formats',
  'Open Source & Licensing',
]);

/**
 * 7 evergreen, original Explainers & Research guides written for UVORA.
 * Every slug matches cross-links from howToGuides.ts and techArticles.ts.
 */
export const EXPLAINER_ARTICLES: readonly ExplainerArticle[] = Object.freeze([
  {
    id: 'exp-local-vs-cloud',
    slug: 'local-vs-cloud-file-processing',
    title: 'Local vs Cloud File Processing: What Happens to Your Documents',
    subtitle: 'Understanding the architecture, privacy boundaries, speed trade-offs, and practical limits of browser-local utilities compared with server-side web apps.',
    topic: 'Privacy & Browser Architecture',
    tags: ['privacy', 'browser-local', 'cloud', 'webassembly', 'files'],
    readingMinutes: 6,
    abstract:
      'When you open a PDF, CSV, or image on a website, processing happens in one of two places: inside your own browser tab (local processing) or on a remote computer you do not control (cloud processing). This explainer breaks down how to tell them apart and when each approach makes sense.',
    keyTakeaways: [
      'Browser-local tools load application code once (GET requests) and execute on your file bytes strictly inside local RAM.',
      'Cloud tools send your file over the network (POST/PUT requests) to a server that reads, converts, and returns a result.',
      'Local processing protects sensitive records from server breaches and retention mistakes, while cloud processing helps with heavy compute jobs that exceed mobile RAM.',
      'You can verify a website’s claim directly using DevTools → Network tab with a harmless dummy file.',
    ],
    sections: [
      {
        id: 'where-work-runs',
        heading: 'Where the actual work runs',
        paragraphs: [
          'Every web app sends HTML, CSS, and JavaScript files to your device so the interface can appear on screen. The critical privacy difference happens after the page finishes loading, when you pick a file from disk.',
          'In a cloud-based converter, the browser packages your document into an HTTP upload and sends it to a remote API server. That server temporarily writes the file to memory or disk, runs a conversion program, and sends back a download link.',
          'In a local-first tool like UVORA File Studio, the JavaScript or WebAssembly library already lives inside your browser tab. When you pick a file, the browser reads its bytes into local memory, performs the merge, hash, conversion, or inspection right on your CPU, and creates a temporary local Blob URL for downloading.',
        ],
      },
      {
        id: 'trade-offs',
        heading: 'Practical trade-offs between local and cloud',
        paragraphs: [
          'Local processing is not automatically superior for every task. Mobile browsers cap tab memory far more tightly than servers, and operations such as OCR on huge scanned books, video transcoding, or multi-gigabyte AI inference often benefit from dedicated server or desktop hardware.',
        ],
        bullets: [
          'Choose local-first for sensitive IDs, receipts, private PDFs, internal CSVs, checksums, and fast everyday transforms.',
          'Choose desktop local software (like LibreOffice, 7-Zip, or GIMP) when files exceed browser RAM limits.',
          'Choose reputable cloud services only when collaboration, remote storage, or heavy compute justifies uploading — and read the retention policy first.',
        ],
        calloutTitle: 'Quick verification test',
        calloutText: 'Open DevTools (F12) → Network, select a tiny harmless dummy file, and watch for large POST or PUT requests. Loading static scripts is normal; uploading your file bytes shows up clearly in Network payload size.',
      },
      {
        id: 'what-local-cannot-do',
        heading: 'What local processing does not automatically guarantee',
        paragraphs: [
          'Running inside the browser prevents server-side leaks of your file contents, yet it does not make an unsafe file harmless if you later execute or open it in an unpatched desktop app. Likewise, browser extensions you have installed can still observe pages you visit depending on their permissions.',
        ],
      },
    ],
    glossary: [
      { term: 'Blob URL', definition: 'A temporary local browser address (starting with blob:) pointing to data held in your device’s tab memory.' },
      { term: 'WebAssembly (Wasm)', definition: 'A compact binary instruction format allowing near-native code (such as image codecs) to run safely inside a browser sandbox.' },
      { term: 'Retention window', definition: 'The period a cloud service keeps uploaded files or temporary copies on its servers before deletion.' },
    ],
    methodologyAndLimitations:
      'Grounded in standard W3C/MDN browser architecture documentation. Individual third-party sites may combine local previewing with cloud uploading for specific features, so always test the exact tool workflow you use.',
    sources: [
      { label: 'MDN — File API Overview', url: 'https://developer.mozilla.org/en-US/docs/Web/API/File_API', sourceType: 'documentation', checkedAt: '2026-12-19' },
      { label: 'Chrome DevTools — Network Inspection', url: 'https://developer.chrome.com/docs/devtools/network/', sourceType: 'documentation', checkedAt: '2026-12-19' },
    ],
    relatedDiscoverSlugs: ['squoosh', 'duckdb', 'ollama', 'syncthing'],
    relatedGuideSlugs: ['protect-private-files-online', 'merge-and-split-pdfs-locally'],
    relatedTechSlugs: ['browser-local-file-tools-web-platform'],
    relatedUvoraTools: [
      { label: 'File & Document Studio', to: '/files' },
      { label: 'File Inspector & Hash', to: '/spaces/tools/file-inspector-hash' },
    ],
    authorId: 'uvora-systems',
    reviewerId: 'uvora-editorial',
    researchDate: '2026-12-19',
    publishedAt: '2026-12-19',
    updatedAt: '2026-12-19',
    status: 'published',
  },
  {
    id: 'exp-file-upload-lifecycle',
    slug: 'what-happens-when-you-upload-a-file',
    title: 'What Actually Happens When You Upload a File to a Website',
    subtitle: 'Tracing the journey of a document from your Downloads folder across TLS transit, temporary server queues, logs, and backup retention.',
    topic: 'Privacy & Browser Architecture',
    tags: ['uploads', 'https', 'tls', 'privacy', 'metadata'],
    readingMinutes: 5,
    abstract:
      'Clicking "Upload" on a website feels instantaneous, yet several infrastructure layers touch a file once it leaves your device. Knowing those layers helps you decide what is safe to send — and what should stay local.',
    keyTakeaways: [
      'HTTPS/TLS encrypts your file in transit, protecting against eavesdroppers on Wi-Fi — it does not hide the file from the receiving website.',
      'Once uploaded, files often pass through CDNs, load balancers, temporary object buckets, and automated processing queues.',
      'Removing a file in the UI does not always immediately erase server backups, thumbnails, or security-scan caches.',
      'Check file metadata (like EXIF GPS location in photos) before sharing any file publicly.',
    ],
    sections: [
      {
        id: 'transit-vs-storage',
        heading: 'Encryption in transit vs privacy at rest',
        paragraphs: [
          'The padlock icon (HTTPS) confirms your connection uses TLS encryption while bytes travel from your phone or laptop to the destination server. That protects against local network snooping, such as public café Wi-Fi.',
          'The moment bytes arrive at the destination service, TLS ends so the server can read and process your PDF, photo, or spreadsheet. From that point onward, privacy depends on the operator’s software security, access controls, and retention policy.',
        ],
      },
      {
        id: 'hidden-copies',
        heading: 'Where temporary copies can linger',
        paragraphs: [
          'Even well-intentioned web services create derived artefacts: resized image previews, parsed search text indexes, crash-report traces, and rotating backup snapshots. Public threat-intelligence scanners such as VirusTotal also share uploaded samples with security researchers by design.',
        ],
        bullets: [
          'Never upload passports, bank statements, or private client contracts to public scanner sites — compute the SHA-256 hash locally and look up only the hash.',
          'Review whether a service promises immediate deletion vs multi-day retention windows.',
          'Use browser-local tools whenever the transformation itself does not require a server.',
        ],
      },
    ],
    glossary: [
      { term: 'TLS / HTTPS', definition: 'Cryptographic protocol encrypting traffic between your browser and a web server during transit.' },
      { term: 'SHA-256 Hash', definition: 'A fixed 64-character fingerprint derived from a file’s exact bytes; safe to search publicly without revealing file contents.' },
      { term: 'EXIF Metadata', definition: 'Hidden camera information embedded inside photos, sometimes including capture time and GPS coordinates.' },
    ],
    methodologyAndLimitations:
      'Describes general modern web infrastructure patterns. Exact server architecture varies by provider; consult each service’s published privacy and security documentation.',
    sources: [
      { label: 'MDN — Transport Layer Security (TLS)', url: 'https://developer.mozilla.org/en-US/docs/Web/Security/Transport_Layer_Security', sourceType: 'documentation', checkedAt: '2026-12-19' },
      { label: 'VirusTotal — How Sample Sharing Works', url: 'https://docs.virustotal.com/docs/how-it-works', sourceType: 'documentation', checkedAt: '2026-12-19' },
    ],
    relatedDiscoverSlugs: ['virustotal', 'firefox', 'syncthing'],
    relatedGuideSlugs: ['protect-private-files-online', 'inspect-file-before-opening'],
    relatedTechSlugs: ['browser-local-file-tools-web-platform'],
    relatedUvoraTools: [
      { label: 'File Inspector & Hash', to: '/spaces/tools/file-inspector-hash' },
      { label: 'Image Inspector', to: '/spaces/tools/image-inspector' },
    ],
    authorId: 'uvora-editorial',
    reviewerId: 'uvora-systems',
    researchDate: '2026-12-19',
    publishedAt: '2026-12-19',
    updatedAt: '2026-12-19',
    status: 'published',
  },
  {
    id: 'exp-ai-mistakes',
    slug: 'how-ai-assistants-make-mistakes',
    title: 'How AI Assistants Make Mistakes (and How to Spot Them Quickly)',
    subtitle: 'Why fluent language models fabricate citations, mix outdated facts, or drop policy nuances — and a practical checklist for reading AI output critically.',
    topic: 'AI Literacy',
    tags: ['ai-literacy', 'hallucinations', 'verification', 'research'],
    readingMinutes: 6,
    abstract:
      'Large language models generate plausible text by predicting likely token sequences conditioned on training patterns and context. Understanding that mechanism explains why they excel at structuring drafts while still inventing subtle factual errors.',
    keyTakeaways: [
      'Fluency is not accuracy: confident phrasing tells you nothing about whether a statement matches reality.',
      'Common failure modes include invented URLs, blended outdated pricing/steps, dropped legal qualifiers, and misread numbers.',
      'Retrieval-augmented answers (web search or attached PDFs) reduce guesswork but can still misquote the underlying source.',
      'Always verify high-stakes dates, citations, code commands, and legal/medical/financial claims against primary sources.',
    ],
    sections: [
      {
        id: 'prediction-vs-truth',
        heading: 'Pattern prediction is not a fact database',
        paragraphs: [
          'Unlike a spreadsheet or SQL query that retrieves an exact stored cell, a language model computes probability distributions over words and sub-words. When asked about a well-known standard, the model’s learned patterns closely match reality. When asked about obscure version numbers, local pricing, or recent policy edits, the model may seamlessly blend similar-sounding details.',
        ],
      },
      {
        id: 'five-checks',
        heading: 'Five quick checks before relying on an AI answer',
        bullets: [
          'Open every linked source directly to verify it loads and actually supports the sentence citing it.',
          'Check the publication or last-verified date for pricing, software UI steps, and laws.',
          'Verify exact numbers, units, and file paths against your own local files or primary documentation.',
          'Look for qualifiers like "optional", "free tier capped", or "beta only" that summaries tend to smooth over.',
          'Never treat AI output as authoritative legal, medical, or financial advice.',
        ],
      },
    ],
    glossary: [
      { term: 'Hallucination', definition: 'A fluent, plausible-sounding claim, citation, or detail generated by an AI model that is not grounded in reality or the provided source.' },
      { term: 'Context Window', definition: 'The maximum amount of text (prompt, attached docs, and conversation) a model can attend to at once.' },
      { term: 'Retrieval Grounding', definition: 'Supplying real documents or search snippets to an AI model so it drafts from provided material rather than memory alone.' },
    ],
    methodologyAndLimitations:
      'Conceptual educational overview focused on everyday consumer AI assistants. Model capabilities evolve rapidly, so specific failure rates differ across versions and prompts.',
    sources: [
      { label: 'Google Search Central — Using Generative AI Content', url: 'https://developers.google.com/search/docs/fundamentals/using-gen-ai-content', sourceType: 'policy', checkedAt: '2026-12-19' },
    ],
    relatedDiscoverSlugs: ['claude', 'chatgpt', 'ollama', 'zotero'],
    relatedGuideSlugs: ['verify-ai-research-claims'],
    relatedTechSlugs: ['evaluating-ai-generated-citations-and-sources'],
    relatedUvoraTools: [{ label: 'File Compare', to: '/spaces/tools/file-compare' }],
    authorId: 'uvora-editorial',
    reviewerId: 'uvora-systems',
    researchDate: '2026-12-19',
    publishedAt: '2026-12-19',
    updatedAt: '2026-12-19',
    status: 'published',
  },
  {
    id: 'exp-apis',
    slug: 'how-apis-work',
    title: 'How APIs Work: Requests, JSON Payloads, Status Codes, and Authentication',
    subtitle: 'A plain-language mental model for how websites, mobile apps, and developer tools exchange structured data over HTTP.',
    topic: 'Web & Software Foundations',
    tags: ['apis', 'http', 'json', 'rest', 'developers'],
    readingMinutes: 5,
    abstract:
      'Almost every modern web or mobile app communicates through Application Programming Interfaces (APIs). This guide explains HTTP methods, JSON payloads, status codes, and basic security hygiene without unnecessary jargon.',
    keyTakeaways: [
      'An HTTP API request pairs a URL endpoint and verb (GET, POST, PUT, DELETE) with optional headers and a body.',
      'JSON (RFC 8259) is the most common structured data format returned by web APIs.',
      'HTTP status codes quickly communicate success (2xx), redirects (3xx), client errors (4xx), or server failures (5xx).',
      'Never paste live API secret keys into public code repositories, browser client bundles, or shared chat logs.',
    ],
    sections: [
      {
        id: 'request-response',
        heading: 'The request and response cycle',
        paragraphs: [
          'When a weather app displays today’s forecast, it sends an HTTP GET request to a remote API URL. The server checks permissions, fetches the structured data, and sends back a response containing a status code (such as `200 OK`), response headers, and a JSON payload.',
        ],
        calloutTitle: 'Reading status codes at a glance',
        calloutText: '200–299 means success. 400 signals invalid input, 401/403 mean missing or denied authentication, 404 means not found, 429 means rate-limited, and 500–599 indicate a server-side issue.',
      },
      {
        id: 'working-safely',
        heading: 'Inspecting payloads safely',
        paragraphs: [
          'Tools like Bruno let you test endpoints locally in plain text files, while UVORA’s JSON Formatter validates syntax strictly with native JSON.parse and highlights line/column mistakes locally without sending data to a third party.',
        ],
      },
    ],
    glossary: [
      { term: 'JSON', definition: 'JavaScript Object Notation — a strict text format representing objects, arrays, strings, numbers, booleans, and null.' },
      { term: 'API Key', definition: 'A secret token identifying your app or account to a service; must stay private on servers when privileged.' },
      { term: 'Rate Limit', definition: 'A cap on how many requests a client may send in a time window, typically signalled by HTTP 429.' },
    ],
    methodologyAndLimitations:
      'Covers standard HTTP/JSON REST patterns; specialised protocols such as WebSockets, gRPC, and GraphQL build additional semantics on top of similar transport concepts.',
    sources: [
      { label: 'MDN — HTTP Overview', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview', sourceType: 'documentation', checkedAt: '2026-12-19' },
      { label: 'RFC 8259 — JSON Standard', url: 'https://datatracker.ietf.org/doc/html/rfc8259', sourceType: 'standard', checkedAt: '2026-12-19' },
    ],
    relatedDiscoverSlugs: ['bruno', 'visual-studio-code', 'mdn-web-docs'],
    relatedGuideSlugs: ['format-and-validate-json', 'compare-text-files-locally'],
    relatedTechSlugs: ['rise-of-local-first-open-source-developer-utilities'],
    relatedUvoraTools: [
      { label: 'JSON Formatter', to: '/spaces/tools/json-formatter' },
      { label: 'Base64 Utility', to: '/spaces/tools/base64-utility' },
    ],
    authorId: 'uvora-systems',
    reviewerId: 'uvora-editorial',
    researchDate: '2026-12-19',
    publishedAt: '2026-12-19',
    updatedAt: '2026-12-19',
    status: 'published',
  },
  {
    id: 'exp-passkeys',
    slug: 'how-passkeys-work',
    title: 'How Passkeys Work Without Giving Websites Your Password',
    subtitle: 'Public-key cryptography explained simply: why passkeys stop phishing domains and what to set up for safe device recovery.',
    topic: 'Privacy & Browser Architecture',
    tags: ['passkeys', 'webauthn', 'security', 'passwords'],
    readingMinutes: 5,
    abstract:
      'Passkeys replace shared text passwords with device-bound or synced cryptographic key pairs. When you unlock with your fingerprint, PIN, or hardware key, your private key signs a one-time challenge tied strictly to the genuine website.',
    keyTakeaways: [
      'A passkey creates two mathematically linked keys: a public key saved on the website and a private key kept safely on your device or password manager.',
      'Your biometric scan (Face ID, Touch ID, Windows Hello) stays strictly on your device — it is never sent to the website.',
      'Because browsers verify the exact domain name before signing, lookalike phishing sites cannot reuse a passkey.',
      'Keep an independent recovery method or cross-platform manager so losing one phone does not lock you out.',
    ],
    sections: [
      {
        id: 'key-pair-flow',
        heading: 'How signing in works under the hood',
        paragraphs: [
          'When you register a passkey, your device generates a unique public/private key pair for that exact domain (for example `github.com`). Only the harmless public key travels to the website.',
          'When you sign in later, the website sends a random one-time challenge. Your device checks that the domain matches, asks you to unlock locally (fingerprint, face, or device PIN), signs the challenge with the private key, and sends back only the proof.',
        ],
      },
      {
        id: 'recovery-advice',
        heading: 'Avoiding lockouts',
        paragraphs: [
          'Unlike hardware-only security keys, synced passkeys travel safely across your devices via Apple iCloud Keychain, Google Password Manager, or independent encrypted vaults like Bitwarden. Save recovery codes offline for critical email and developer accounts.',
        ],
      },
    ],
    glossary: [
      { term: 'Public-Key Cryptography', definition: 'Encryption/signing where a private secret creates a proof that anyone holding the paired public key can verify.' },
      { term: 'Origin Binding', definition: 'Browser security check ensuring a credential created for example.com never signs challenges from examp1e.com.' },
      { term: 'WebAuthn', definition: 'The W3C web standard allowing browsers and websites to use passkeys and hardware keys.' },
    ],
    methodologyAndLimitations:
      'Summarises standard FIDO2/WebAuthn mechanics; exact backup and recovery screens vary by operating system and website implementation.',
    sources: [
      { label: 'W3C — WebAuthn Specification', url: 'https://www.w3.org/TR/webauthn-2/', sourceType: 'standard', checkedAt: '2026-12-19' },
      { label: 'FIDO Alliance — Passkeys', url: 'https://fidoalliance.org/passkeys/', sourceType: 'documentation', checkedAt: '2026-12-19' },
    ],
    relatedDiscoverSlugs: ['bitwarden', 'github', 'firefox'],
    relatedGuideSlugs: ['verify-software-downloads'],
    relatedTechSlugs: ['passkeys-replacing-shared-passwords'],
    relatedUvoraTools: [{ label: 'File Inspector & Hash', to: '/spaces/tools/file-inspector-hash' }],
    authorId: 'uvora-editorial',
    reviewerId: 'uvora-systems',
    researchDate: '2026-12-19',
    publishedAt: '2026-12-19',
    updatedAt: '2026-12-19',
    status: 'published',
  },
  {
    id: 'exp-image-formats',
    slug: 'how-image-formats-differ',
    title: 'How PNG, JPEG, WebP, AVIF, and SVG Differ (and When to Use Each)',
    subtitle: 'Choosing the right image format avoids blurry screenshots, bloated web pages, and broken transparency.',
    topic: 'Media & File Formats',
    tags: ['png', 'jpeg', 'webp', 'avif', 'svg', 'images'],
    readingMinutes: 5,
    abstract:
      'Image formats fall into three practical categories: lossless raster (PNG), lossy/hybrid raster (JPEG, WebP, AVIF), and scalable vector markup (SVG). Picking the right one dramatically cuts file size while keeping visuals sharp.',
    keyTakeaways: [
      'PNG preserves exact pixels and transparency — ideal for UI screenshots, text graphics, and crisp icons.',
      'JPEG excels at photographs when universal legacy compatibility matters, but does not support transparency.',
      'WebP handles both photos and transparency at noticeably smaller sizes than JPEG/PNG across modern browsers.',
      'SVG stores geometric XML instructions that scale infinitely, though untrusted SVGs should be inspected because they can contain script elements.',
    ],
    sections: [
      {
        id: 'lossless-vs-lossy',
        heading: 'Lossless vs lossy compression',
        paragraphs: [
          'Lossless compression (PNG, lossless WebP) reconstructs every original pixel identically, which keeps sharp text and flat interface edges crisp. Lossy compression (JPEG, lossy WebP, AVIF) discards subtle visual detail human eyes rarely notice, shrinking rich camera photos dramatically.',
        ],
      },
      {
        id: 'raster-vs-vector',
        heading: 'Raster pixels vs vector paths',
        paragraphs: [
          'Photos consist of fixed pixel grids (raster). Logos, icons, and diagrams can be represented as XML curves and shapes (SVG), staying razor-sharp at any screen size. Because SVG is XML markup, UVORA’s Image Inspector explicitly scans uploaded SVGs for risky scripts or external references before rendering.',
        ],
      },
    ],
    glossary: [
      { term: 'Alpha Channel', definition: 'Extra pixel data encoding transparency (from invisible to opaque); supported by PNG, WebP, AVIF, and SVG — not JPEG.' },
      { term: 'Raster Image', definition: 'An image made of a fixed width × height grid of coloured pixels.' },
      { term: 'Vector Image', definition: 'Scalable math-based paths and shapes defined in markup such as SVG.' },
    ],
    methodologyAndLimitations:
      'Compression ratios depend heavily on image content; test side-by-side visually in Image Converter or Squoosh before publishing.',
    sources: [
      { label: 'MDN — Image File Type and Format Guide', url: 'https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types', sourceType: 'documentation', checkedAt: '2026-12-19' },
    ],
    relatedDiscoverSlugs: ['squoosh', 'gimp', 'figma', 'penpot'],
    relatedGuideSlugs: ['choose-image-formats-web'],
    relatedTechSlugs: ['why-open-document-and-pdf-standards-endure'],
    relatedUvoraTools: [
      { label: 'Image Inspector', to: '/spaces/tools/image-inspector' },
      { label: 'Image Converter', to: '/spaces/tools/image-converter' },
    ],
    authorId: 'uvora-editorial',
    reviewerId: 'uvora-systems',
    researchDate: '2026-12-19',
    publishedAt: '2026-12-19',
    updatedAt: '2026-12-19',
    status: 'published',
  },
  {
    id: 'exp-open-source-licenses',
    slug: 'how-open-source-licenses-work',
    title: 'How Open-Source Licences Work: MIT, Apache-2.0, MPL-2.0, GPL, and AGPL',
    subtitle: 'A plain-English orientation to what common software licences permit, require, and restrict — without legal jargon.',
    topic: 'Open Source & Licensing',
    tags: ['open-source', 'licenses', 'mit', 'gpl', 'apache', 'copyright'],
    readingMinutes: 6,
    abstract:
      'Open source does not mean "no rules." Every reputable project pairs public source code with a licence explaining whether you can reuse, modify, commercially distribute, or host modified versions.',
    keyTakeaways: [
      'Permissive licences (MIT, BSD, Apache-2.0) allow broad reuse and commercial bundling, usually requiring copyright notice and licence preservation.',
      'Apache-2.0 additionally includes an explicit patent licence grant and requires noting significant file changes.',
      'Weak copyleft (MPL-2.0, LGPL) requires sharing modifications to licensed source files themselves while letting larger projects mix components.',
      'Strong copyleft (GPL-3.0, AGPL-3.0) generally requires derivative distributed (or network-served for AGPL) works to release source under compatible terms.',
    ],
    sections: [
      {
        id: 'families',
        heading: 'Comparing the three practical licence families',
        bullets: [
          'Permissive (MIT, BSD-3-Clause, Apache-2.0): Minimal downstream obligations; keep the copyright & licence file intact.',
          'File/Library Copyleft (MPL-2.0, LGPL): Changes to the licensed library/files must stay open, while separate proprietary files can coexist.',
          'Strong Copyleft (GPL-3.0, AGPL-3.0): Derivative software — and for AGPL, modified web services accessed over a network — generally must share corresponding source code.',
        ],
      },
      {
        id: 'open-source-vs-freeware',
        heading: 'Open source is not the same as "freeware" or "public domain"',
        paragraphs: [
          'Some apps offer free desktop binaries while keeping source code closed or applying custom terms to trademarks, cloud sync, or hosted servers. Always inspect the project’s `LICENSE` file before redistributing code or assets.',
        ],
        calloutTitle: 'Informational only',
        calloutText: 'This guide offers high-level educational context, not legal advice. Consult a qualified lawyer before embedding open-source code inside commercial products.',
      },
    ],
    glossary: [
      { term: 'Copyleft', definition: 'A licensing principle requiring derivative works to remain under the same open licence terms.' },
      { term: 'Attribution', definition: 'Crediting original authors and preserving copyright/licence notices as required by the licence.' },
      { term: 'SPDX Identifier', definition: 'Short standardised code (such as MIT or Apache-2.0) identifying exact software licences cleanly.' },
    ],
    methodologyAndLimitations:
      'Summarises standard OSI-approved licences as general orientation. Always read the full text of the exact licence included inside a repository.',
    sources: [
      { label: 'Open Source Initiative — Approved Licences', url: 'https://opensource.org/licenses', sourceType: 'standard', checkedAt: '2026-12-19' },
      { label: 'Choose a License (GitHub)', url: 'https://choosealicense.com/', sourceType: 'documentation', checkedAt: '2026-12-19' },
    ],
    relatedDiscoverSlugs: ['github', 'libreoffice', 'ollama', 'bruno', 'duckdb'],
    relatedGuideSlugs: ['verify-software-downloads'],
    relatedTechSlugs: ['rise-of-local-first-open-source-developer-utilities', 'india-digital-publishing-privacy-and-copyright-basics'],
    relatedUvoraTools: [{ label: 'Text Editor & Viewer', to: '/spaces/tools/text-viewer' }],
    authorId: 'uvora-editorial',
    reviewerId: 'uvora-systems',
    researchDate: '2026-12-19',
    publishedAt: '2026-12-19',
    updatedAt: '2026-12-19',
    status: 'published',
  },
]);

export function getExplainerBySlug(slug: string): ExplainerArticle | undefined {
  return EXPLAINER_ARTICLES.find((e) => e.slug === slug);
}

export function getExplainersByTopic(topic: ExplainerTopic): ExplainerArticle[] {
  return EXPLAINER_ARTICLES.filter((e) => e.topic === topic);
}
