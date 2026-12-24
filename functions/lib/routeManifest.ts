/**
 * Pure, zero-dependency route manifest for Cloudflare Pages Functions middleware.
 * Used to distinguish valid SPA routes (HTTP 200), legacy permanent redirects (HTTP 301),
 * missing static assets (HTTP 404 non-HTML), and unknown app paths (HTTP 404 + SPA NotFoundPage).
 *
 * Kept strictly dependency-free so the edge Worker bundle never pulls in React, pdfjs-dist,
 * or browser-only modules. Parity with src/ is enforced by scripts/verify-seo-routing.ts.
 */

export interface RedirectRule {
  path: string;
  hash?: string;
}

export const LEGACY_REDIRECTS: Readonly<Record<string, RedirectRule>> = {
  '/corrections': { path: '/editorial-policy', hash: '#corrections' },
  '/explore': { path: '/explainers' },
  '/spaces/tools': { path: '/files/tools' },
  '/legal/privacy': { path: '/privacy' },
  '/legal/terms': { path: '/terms' },
  '/about/editorial-policy': { path: '/editorial-policy' },
};

export const EXACT_APP_ROUTES: ReadonlySet<string> = new Set([
  // Core public & ecosystem routes
  '/',
  '/files',
  '/files/tools',
  '/search',
  '/discover',
  '/how-to',
  '/tech',
  '/explainers',
  '/about',
  '/help',
  '/contact',
  '/feedback',
  '/whats-new',
  '/privacy',
  '/terms',
  '/copyright',
  '/editorial-policy',

  // App utility & private routes (robots/noindex enforced elsewhere)
  '/more',
  '/library',
  '/settings',
  '/settings/appearance',
  '/settings/personalisation',
  '/settings/accessibility',
  '/settings/search',
  '/settings/privacy',
  '/admin',

  // Legacy Space hub routes (accessible, non-indexable)
  '/spaces',
  '/spaces/education',
  '/spaces/technology',
  '/spaces/explore',
  '/spaces/answers',
  '/spaces/resources',

  // 17 active File & Document Studio tools
  '/spaces/tools/text-viewer',
  '/spaces/tools/document-reader',
  '/spaces/tools/text-utilities',
  '/spaces/tools/csv-tsv-viewer',
  '/spaces/tools/spreadsheet-viewer',
  '/spaces/tools/pdf-viewer',
  '/spaces/tools/pdf-organizer',
  '/spaces/tools/pdf-markup',
  '/spaces/tools/pdf-convert',
  '/spaces/tools/image-inspector',
  '/spaces/tools/image-converter',
  '/spaces/tools/zip-archive-studio',
  '/spaces/tools/file-inspector-hash',
  '/spaces/tools/file-compare',
  '/spaces/tools/json-formatter',
  '/spaces/tools/xml-formatter',
  '/spaces/tools/base64-utility',

  // 48 Space entry detail routes (canonical slugs)
  '/spaces/tools/universal-file-workspace',
  '/spaces/tools/clean-text-case-formatter',
  '/spaces/tools/text-compare-diff-checker',
  '/spaces/tools/structured-data-json-formatter',
  '/spaces/tools/encoding-uuid-workbench',
  '/spaces/tools/everyday-unit-measurement-converter',
  '/spaces/tools/color-converter-wcag-contrast',
  '/spaces/tools/percentage-ratio-date-calculator',
  '/spaces/tools/safe-markdown-previewer',
  '/spaces/tools/quick-notes-scratchpad',
  '/spaces/tools/focus-timer-task-board',
  '/spaces/tools/qr-code-studio',
  '/spaces/tools/password-passphrase-generator',
  '/spaces/tools/regex-tester-pattern-lab',
  '/spaces/tools/world-clock-timestamp-studio',
  '/spaces/education/weekly-self-study-system',
  '/spaces/education/reading-technical-documentation-effectively',
  '/spaces/education/organizing-personal-knowledge-without-folder-sprawl',
  '/spaces/education/spaced-repetition-active-recall-guide',
  '/spaces/education/reading-charts-averages-percentages-critically',
  '/spaces/education/3-2-1-backup-rule-everyday-file-safety',
  '/spaces/technology/inside-uvora-modular-frontend-architecture',
  '/spaces/technology/mobile-first-ergonomics-touch-target-standards',
  '/spaces/technology/designing-honest-loading-empty-error-states',
  '/spaces/technology/how-browsers-urls-dns-https-protect-you',
  '/spaces/technology/image-formats-compared-png-jpg-webp-svg',
  '/spaces/technology/practical-ai-literacy-limits-verification',
  '/spaces/explore/six-pillars-of-uvora-explained',
  '/spaces/explore/building-digital-projects-on-mobile',
  '/spaces/explore/visual-language-design-token-tour',
  '/spaces/explore/student-study-exam-revision-kit',
  '/spaces/explore/working-with-pdfs-and-images-privately',
  '/spaces/explore/calm-daily-planning-focus-routine',
  '/spaces/answers/what-is-included-in-uvora-milestone-1',
  '/spaces/answers/how-does-universal-search-work-across-uvora',
  '/spaces/answers/how-are-design-tokens-maintained-as-uvora-grows',
  '/spaces/answers/how-will-new-tools-and-content-be-added-next',
  '/spaces/answers/why-pdfs-differ-from-word-documents',
  '/spaces/answers/png-vs-jpeg-vs-webp-when-exporting-images',
  '/spaces/answers/how-browser-storage-and-backups-work-in-uvora',
  '/spaces/resources/mobile-first-web-foundation-quality-checklist',
  '/spaces/resources/uvora-design-token-quick-reference',
  '/spaces/resources/new-platform-module-brief-template',
  '/spaces/resources/weekly-study-planner-template',
  '/spaces/resources/meeting-notes-action-tracker-template',
  '/spaces/resources/personal-monthly-budget-template',
  '/spaces/resources/clean-ats-friendly-resume-markdown-template',
  '/spaces/resources/exam-revision-countdown-checklist',

  // 48 Space entry detail routes (stable entry ID fallbacks supported by getEntryBySpaceAndSlug)
  '/spaces/tools/tool-file-workspace',
  '/spaces/tools/tool-text-formatter-spec',
  '/spaces/tools/tool-text-diff',
  '/spaces/tools/tool-json-inspector-spec',
  '/spaces/tools/tool-encoding-uuid',
  '/spaces/tools/tool-unit-converter-spec',
  '/spaces/tools/tool-color-contrast',
  '/spaces/tools/tool-math-date-calc',
  '/spaces/tools/tool-markdown-preview',
  '/spaces/tools/tool-quick-notes',
  '/spaces/tools/tool-focus-timer',
  '/spaces/tools/tool-qr-studio',
  '/spaces/tools/tool-password-generator',
  '/spaces/tools/tool-regex-tester',
  '/spaces/tools/tool-world-clock',
  '/spaces/education/edu-structured-learning',
  '/spaces/education/edu-reading-technical-docs',
  '/spaces/education/edu-digital-note-hygiene',
  '/spaces/education/edu-spaced-repetition-recall',
  '/spaces/education/edu-reading-charts-data',
  '/spaces/education/edu-backup-321-hygiene',
  '/spaces/technology/tech-uvora-architecture',
  '/spaces/technology/tech-mobile-first-ergonomics',
  '/spaces/technology/tech-resilient-ui-states',
  '/spaces/technology/tech-browsers-urls-https',
  '/spaces/technology/tech-image-formats-explained',
  '/spaces/technology/tech-ai-literacy-verification',
  '/spaces/explore/explore-platform-map',
  '/spaces/explore/explore-mobile-builder-track',
  '/spaces/explore/explore-design-tokens-tour',
  '/spaces/explore/explore-student-study-kit',
  '/spaces/explore/explore-pdf-image-privacy',
  '/spaces/explore/explore-daily-planning-stack',
  '/spaces/answers/answer-what-is-uvora',
  '/spaces/answers/answer-universal-search',
  '/spaces/answers/answer-why-modular-tokens',
  '/spaces/answers/answer-next-milestones',
  '/spaces/answers/answer-pdf-vs-word-editing',
  '/spaces/answers/answer-image-format-choice',
  '/spaces/answers/answer-browser-storage-backup',
  '/spaces/resources/resource-foundation-checklist',
  '/spaces/resources/resource-token-reference',
  '/spaces/resources/resource-module-brief-template',
  '/spaces/resources/resource-weekly-study-planner',
  '/spaces/resources/resource-meeting-notes-template',
  '/spaces/resources/resource-personal-budget-template',
  '/spaces/resources/resource-clean-resume-markdown',
  '/spaces/resources/resource-exam-revision-checklist',
]);

export const DISCOVER_SLUGS: ReadonlySet<string> = new Set([
  'claude',
  'chatgpt',
  'ollama',
  'obsidian',
  'notion',
  'logseq',
  'visual-studio-code',
  'github',
  'bruno',
  'figma',
  'penpot',
  'excalidraw',
  'squoosh',
  'gimp',
  'audacity',
  'libreoffice',
  '7-zip',
  'syncthing',
  'zotero',
  'anki',
  'mdn-web-docs',
  'pandoc',
  'typst',
  'cloudflare-pages',
  'duckdb',
  'db-browser-for-sqlite',
  'jupyterlab',
  'bitwarden',
  'firefox',
  'virustotal',
]);

export const HOW_TO_SLUGS: ReadonlySet<string> = new Set([
  'merge-and-split-pdfs-locally',
  'inspect-file-before-opening',
  'inspect-zip-archive-safely',
  'open-and-inspect-csv-safely',
  'format-and-validate-json',
  'choose-image-formats-web',
  'compare-text-files-locally',
  'format-and-inspect-markdown',
  'verify-ai-research-claims',
  'verify-software-downloads',
  'protect-private-files-online',
]);

export const TECH_SLUGS: ReadonlySet<string> = new Set([
  'browser-local-file-tools-web-platform',
  'passkeys-replacing-shared-passwords',
  'evaluating-ai-generated-citations-and-sources',
  'why-open-document-and-pdf-standards-endure',
  'rise-of-local-first-open-source-developer-utilities',
  'india-digital-publishing-privacy-and-copyright-basics',
]);

export const EXPLAINER_SLUGS: ReadonlySet<string> = new Set([
  'local-vs-cloud-file-processing',
  'what-happens-when-you-upload-a-file',
  'how-ai-assistants-make-mistakes',
  'how-apis-work',
  'how-passkeys-work',
  'how-image-formats-differ',
  'how-open-source-licenses-work',
]);

const STATIC_ASSET_EXT_RE =
  /\.(?:js|mjs|cjs|css|map|png|jpg|jpeg|webp|gif|avif|svg|ico|woff|woff2|ttf|otf|eot|json|webmanifest|xml|txt|pdf|wasm|zip)$/i;

const SINGLE_SAFE_SEGMENT_RE = /^[A-Za-z0-9._~-]{1,128}$/;
const ADMIN_SUBMISSION_ID_RE = /^[A-Za-z0-9_-]{1,128}$/;

export function normalizeRoutePath(pathname: string): string {
  const trimmed = pathname.trim();
  if (!trimmed || trimmed === '/') return '/';
  const collapsed = trimmed.replace(/\/+$/, '').toLowerCase();
  return collapsed || '/';
}

export function isApiPath(pathname: string): boolean {
  return pathname === '/api' || pathname.startsWith('/api/');
}

export function isAdminRoutePath(pathname: string): boolean {
  const normalized = normalizeRoutePath(pathname);
  return normalized === '/admin' || normalized.startsWith('/admin/');
}

export const GOOGLE_SITE_VERIFICATION_PATH = '/google7c6e43b8b93d01f1.html';
export const GOOGLE_SITE_VERIFICATION_CONTENT = 'google-site-verification: google7c6e43b8b93d01f1.html';

export function isGoogleSiteVerificationPath(pathname: string): boolean {
  return pathname === GOOGLE_SITE_VERIFICATION_PATH;
}

export function isStaticAssetPath(pathname: string): boolean {
  if (pathname.startsWith('/assets/') || pathname.startsWith('/fonts/')) {
    return true;
  }
  const lastSegment = pathname.split('/').pop() ?? '';
  return STATIC_ASSET_EXT_RE.test(lastSegment);
}

/**
 * Returns a strictly relative permanent redirect Location (preserving query string
 * before any #fragment) for known legacy/duplicate aliases, or null otherwise.
 */
export function resolveLegacyRedirect(pathname: string, search = ''): string | null {
  const normalized = normalizeRoutePath(pathname);
  const rule = LEGACY_REDIRECTS[normalized];
  if (!rule) return null;
  const query = search && search.startsWith('?') ? search : search ? `?${search}` : '';
  return `${rule.path}${query}${rule.hash ?? ''}`;
}

export function isKnownAppRoute(pathname: string): boolean {
  const normalized = normalizeRoutePath(pathname);

  if (EXACT_APP_ROUTES.has(normalized)) {
    return true;
  }

  const segments = normalized.split('/').filter(Boolean);
  if (segments.length === 2) {
    const [section, slug] = segments;
    if (section === 'discover') return DISCOVER_SLUGS.has(slug);
    if (section === 'how-to') return HOW_TO_SLUGS.has(slug);
    if (section === 'tech') return TECH_SLUGS.has(slug);
    if (section === 'explainers') return EXPLAINER_SLUGS.has(slug);
  }

  // Client-side localStorage collections (robots.txt Disallow: /library, noindex, nofollow)
  if (
    segments.length === 3 &&
    segments[0] === 'library' &&
    segments[1] === 'collections' &&
    SINGLE_SAFE_SEGMENT_RE.test(segments[2])
  ) {
    return true;
  }

  // Authenticated Admin submission detail view (robots.txt Disallow: /admin, noindex, no-store)
  if (
    segments.length === 3 &&
    segments[0] === 'admin' &&
    segments[1] === 'submissions' &&
    ADMIN_SUBMISSION_ID_RE.test(segments[2])
  ) {
    return true;
  }

  return false;
}
