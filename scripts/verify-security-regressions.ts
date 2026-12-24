/**
 * Pre-launch security, privacy, route-frame, CSP, and PWA regression checks.
 * Executed as part of `npm test`.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { D1Database, D1PreparedStatement, D1Result } from '../functions/lib/adminTypes';
import { parseCsvText, serializeCsvTable } from '../src/lib/files/csvEngine';
import { jsonToCsvText } from '../src/lib/tools/jsonTools';
import {
  DISCOVER_SHORTLIST_STORAGE_KEY,
  HOWTO_PROGRESS_STORAGE_KEY,
  KNOWN_UVORA_KEYS,
  KNOWN_UVORA_SESSION_KEYS,
  RECENT_SEARCHES_KEY,
  SETTINGS_STORAGE_KEY,
  THEME_LEGACY_KEY,
  clearAllUvoraLocalData,
  clearDiscoverShortlist,
  clearHowToProgress,
  clearUvoraAppShellCaches,
  hasPersistedSettings,
  measureUvoraAppShellCaches,
  notifyDiscoverShortlistUpdated,
  notifyHowToProgressUpdated,
  notifyRecentSearchesCleared,
  readDiscoverShortlist,
  readHowToProgress,
  subscribeDiscoverShortlist,
  subscribeHowToProgress,
  subscribeRecentSearches,
  writeDiscoverShortlist,
  writeHowToProgress,
} from '../src/lib/storage/settingsStorage';
import { LIBRARY_STORAGE_KEY } from '../src/lib/storage/libraryStorage';
import { READING_LIST_STORAGE_KEY } from '../src/lib/storage/readingListStorage';
import { STUDIO_PREFS_STORAGE_KEY } from '../src/lib/storage/studioPrefsStorage';
import {
  ALL_PORTABLE_BACKUP_KEYS,
  FLASHCARDS_STORAGE_KEY,
  FOCUS_STORAGE_KEY,
  MAX_BACKUP_BYTES,
  NOTES_STORAGE_KEY,
  applyUvoraBackupPayload,
  buildUvoraBackupJson,
  parseUvoraBackupJson,
} from '../src/lib/storage/workspaceAppsStorage';
import {
  evaluateEditorialFreshness,
  parseStrictIsoDateUtc,
} from './check-editorial-freshness';
import { DISCOVER_TOOLS, TECH_ARTICLES } from '../src/data/knowledge';
import { handleContactRequest } from '../functions/api/contact';
import { handleFeedbackRequest } from '../functions/api/feedback';
import {
  getTrustedClientIp,
  hashClientIdentifier,
  resetClientHashKeyForTests,
  resetInMemoryGuardsForTests,
} from '../functions/lib/submission';

const ROOT = process.cwd();
let passed = 0;

function check(condition: boolean, message: string): void {
  assert.ok(condition, message);
  passed += 1;
}

function readText(relPath: string): string {
  return fs.readFileSync(path.resolve(ROOT, relPath), 'utf8');
}

function readPngDimensions(relPath: string): { width: number; height: number } {
  const buf = fs.readFileSync(path.resolve(ROOT, relPath));
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  assert.ok(buf.length >= 24 && buf.subarray(0, 8).equals(sig), `${relPath} must have a valid PNG signature`);
  assert.equal(buf.subarray(12, 16).toString('ascii'), 'IHDR', `${relPath} must begin with IHDR chunk`);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

// 1. P0: No internal or third-party AI Studio files remain in public/assets/aistudio
const aistudioDir = path.resolve(ROOT, 'public/assets/aistudio');
check(
  !fs.existsSync(aistudioDir) || fs.readdirSync(aistudioDir).length === 0,
  'P0: public/assets/aistudio must be empty or removed'
);

// 2. P1: PDF.js v6 hardening — enableXfa: false in BOTH document-loading paths & password support preserved
// Note: pdfjs-dist v6.5.438 removed `isEvalSupported` from DocumentInitParameters and removed dynamic eval upstream.
const pdfDocEngine = readText('src/lib/files/engines/pdfDocumentEngine.ts');
check(
  /pdfjs\.getDocument\(\{[\s\S]*?enableXfa:\s*false[\s\S]*?\}\)/.test(pdfDocEngine),
  'P1 PDF Security: pdfDocumentEngine.ts explicitly passes enableXfa: false to pdfjs.getDocument'
);
check(
  /password:\s*options\.password/.test(pdfDocEngine),
  'P1 PDF Security: pdfDocumentEngine.ts preserves password-protected document loading'
);

const pdfCanvasRenderer = readText('src/lib/files/pdfCanvasRenderer.ts');
check(
  /pdfjs\.getDocument\(\{[\s\S]*?enableXfa:\s*false[\s\S]*?\}\)/.test(pdfCanvasRenderer),
  'P1 PDF Security: pdfCanvasRenderer.ts explicitly passes enableXfa: false to pdfjs.getDocument'
);
const pdfWorkerPath = path.resolve(ROOT, 'node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs');
if (fs.existsSync(pdfWorkerPath)) {
  const pdfWorkerSrc = fs.readFileSync(pdfWorkerPath, 'utf8');
  check(
    !pdfWorkerSrc.includes('new Function(') && !pdfWorkerSrc.includes('isEvalSupported'),
    'P1 PDF Security: installed pdfjs-dist v6 worker contains no dynamic new Function() eval or legacy isEvalSupported toggle'
  );
}

// 3. P1: Centralized formula-safe CSV export enabled by default
const dangerousTable = {
  headers: ['Name', 'Formula', 'Note'],
  rows: [
    ['Alice', '=SUM(1,2)', 'Plain text'],
    ['Bob', '+cmd|"/c calc"!A0', 'Comma, here'],
    ['Carol', '-1+2', 'Quote "here"'],
    ['Dan', '@IMPORTXML("x")', 'Line\nBreak'],
    ['Eve', '\t=1+1', 'Leading tab'],
    ['Frank', '\r=2+2', 'Leading CR'],
  ],
};

const safeCsv = serializeCsvTable(dangerousTable);
check(safeCsv.includes("'=SUM(1,2)"), 'P1 CSV Security: neutralizes = prefix by default');
check(safeCsv.includes("'+cmd|"), 'P1 CSV Security: neutralizes + prefix by default');
check(safeCsv.includes("'-1+2"), 'P1 CSV Security: neutralizes - prefix by default');
check(safeCsv.includes("'@IMPORTXML"), 'P1 CSV Security: neutralizes @ prefix by default');
check(safeCsv.includes("'\t=1+1"), 'P1 CSV Security: neutralizes leading tab prefix by default');
check(safeCsv.includes("'\r=2+2"), 'P1 CSV Security: neutralizes leading CR prefix by default');
check(safeCsv.includes('"Comma, here"'), 'P1 CSV Formatting: preserves quoting for embedded commas');
check(safeCsv.includes('"Quote ""here"""'), 'P1 CSV Formatting: preserves RFC-4180 escaped quotes');
check(safeCsv.includes('"Line\nBreak"'), 'P1 CSV Formatting: preserves embedded newlines');

const reparsedSafe = parseCsvText(safeCsv);
check(
  reparsedSafe.headers.join(',') === 'Name,Formula,Note' &&
    reparsedSafe.rows.length === dangerousTable.rows.length &&
    reparsedSafe.rows[0][1] === "'=SUM(1,2)",
  'P1 CSV Roundtrip: neutralized CSV re-parses cleanly with expected row count'
);

const rawCsv = serializeCsvTable(dangerousTable, { protectFormulas: false });
check(
  rawCsv.includes(',"=SUM(1,2)",') && !rawCsv.includes("'=SUM(1,2)"),
  'P1 CSV API: explicit protectFormulas: false opt-out preserves RFC-4180 quoting without neutralization'
);

const jsonCsvRes = jsonToCsvText([
  { name: 'Alice', expr: '=CMD()|"/c calc"', plus: '+1', minus: '-2', at: '@x' },
]);
check(
  jsonCsvRes.ok &&
    jsonCsvRes.csv.includes("'=CMD()") &&
    jsonCsvRes.csv.includes("'+1") &&
    jsonCsvRes.csv.includes("'-2") &&
    jsonCsvRes.csv.includes("'@x"),
  'P1 CSV Security: jsonToCsvText neutralizes dangerous formula prefixes by default'
);

const discoverPageSrc = readText('src/pages/DiscoverPage.tsx');
check(
  discoverPageSrc.includes('serializeSpreadsheetTable') &&
    !discoverPageSrc.includes('function csvCell'),
  'P1 CSV Security: DiscoverPage shortlist CSV export delegates to serializeSpreadsheetTable'
);

// 4. P1: Privacy policy discloses all active localStorage & sessionStorage keys + Newsreader font
const privacySrc = readText('src/pages/PrivacyPolicyPage.tsx');
const expectedStorageKeys = [
  'uvora_settings_v1',
  'uvora_theme_v1',
  'uvora_library_v1',
  'uvora_recent_searches_v1',
  'uvora_notes_v1',
  'uvora_focus_v1',
  'uvora_flashcards_v1',
  'uvora_discover_shortlist_v1',
  'uvora_howto_progress_v1',
  'uvora_studio_prefs_v1',
  'uvora_reading_list_v1',
  'uvora_chunk_reload_guard_v1',
];
for (const key of expectedStorageKeys) {
  check(privacySrc.includes(key), `P1 Privacy: PrivacyPolicyPage.tsx discloses storage key "${key}"`);
}
check(privacySrc.includes('Newsreader'), 'P1 Privacy: PrivacyPolicyPage.tsx discloses Newsreader font');

// 5. P1: All 6 dedicated File Studio pages use canonical FileToolPageFrame & zero legacy /spaces/tools back-links
const dedicatedPages = [
  'src/pages/spaces/PdfViewerPage.tsx',
  'src/pages/spaces/PdfOrganizerPage.tsx',
  'src/pages/spaces/PdfMarkupPage.tsx',
  'src/pages/spaces/PdfConvertPage.tsx',
  'src/pages/spaces/ZipArchiveStudioPage.tsx',
  'src/pages/spaces/FileInspectorHashPage.tsx',
];
for (const rel of dedicatedPages) {
  const src = readText(rel);
  check(src.includes('<FileToolPageFrame'), `P1 Architecture: ${rel} uses canonical FileToolPageFrame`);
  check(!src.includes('to="/spaces/tools"'), `P1 Architecture: ${rel} has no legacy /spaces/tools back-link`);
}

// 6. P1: Dynamic tool count + Footer mobile safe-area inset
const desktopHeaderSrc = readText('src/components/navigation/DesktopHeader.tsx');
const footerSrc = readText('src/components/layout/Footer.tsx');
check(!desktopHeaderSrc.includes('All 17 tools'), 'P1 Navigation: DesktopHeader uses dynamic tool count');
check(!footerSrc.includes('All 17 tools'), 'P1 Navigation: Footer uses dynamic tool count');
check(
  footerSrc.includes('env(safe-area-inset-bottom'),
  'P1 Mobile Safe Area: Footer accounts for env(safe-area-inset-bottom)'
);

// 7. P1: Security headers (CSP + X-Frame-Options) and zero inline executable scripts in index.html
const headersSrc = readText('public/_headers');
check(headersSrc.includes('Content-Security-Policy:'), 'P1 Headers: CSP header is configured');
const cspMatch = headersSrc.match(/^\s*Content-Security-Policy:\s*(.+)$/m);
const cspDirectives = new Map<string, string[]>();
if (cspMatch) {
  for (const part of cspMatch[1].split(';')) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    if (tokens.length > 0) {
      cspDirectives.set(tokens[0], tokens.slice(1));
    }
  }
}
const scriptSrc = cspDirectives.get('script-src') ?? [];
const connectSrc = cspDirectives.get('connect-src') ?? [];
check(
  scriptSrc.length === 2 &&
    scriptSrc.includes("'self'") &&
    scriptSrc.includes('https://static.cloudflareinsights.com'),
  'P1 Headers: script-src allows only self and https://static.cloudflareinsights.com'
);
check(
  !scriptSrc.includes("'unsafe-inline'") &&
    !scriptSrc.includes("'unsafe-eval'") &&
    !scriptSrc.some((t) => t.includes('*')),
  'P1 Headers: script-src excludes unsafe-inline, unsafe-eval, and wildcards'
);
check(
  connectSrc.length === 4 &&
    connectSrc.includes("'self'") &&
    connectSrc.includes('blob:') &&
    connectSrc.includes('data:') &&
    connectSrc.includes('https://cloudflareinsights.com'),
  'P1 Headers: connect-src allows only self, blob:, data:, and https://cloudflareinsights.com'
);
check(!connectSrc.some((t) => t.includes('*')), 'P1 Headers: connect-src excludes wildcards');
check(
  (cspDirectives.get('default-src') ?? []).join(' ') === "'self'" &&
    (cspDirectives.get('style-src') ?? []).join(' ') === "'self' 'unsafe-inline' https://fonts.googleapis.com" &&
    (cspDirectives.get('font-src') ?? []).join(' ') === "'self' data: https://fonts.gstatic.com" &&
    (cspDirectives.get('img-src') ?? []).join(' ') === "'self' data: blob:" &&
    (cspDirectives.get('worker-src') ?? []).join(' ') === "'self' blob:" &&
    (cspDirectives.get('object-src') ?? []).join(' ') === "'none'" &&
    (cspDirectives.get('base-uri') ?? []).join(' ') === "'self'" &&
    (cspDirectives.get('form-action') ?? []).join(' ') === "'self'" &&
    (cspDirectives.get('frame-src') ?? []).join(' ') === "'self'" &&
    (cspDirectives.get('frame-ancestors') ?? []).join(' ') === "'self'",
  'P1 Headers (IM-04): all existing CSP restrictions remain intact plus explicit frame-src \'self\''
);
check(headersSrc.includes('X-Frame-Options: SAMEORIGIN'), 'P1 Headers: X-Frame-Options header is configured');
check(headersSrc.includes('X-Content-Type-Options: nosniff'), 'P1 Headers: X-Content-Type-Options header is configured');
check(
  headersSrc.includes('Referrer-Policy: strict-origin-when-cross-origin'),
  'P1 Headers: Referrer-Policy header is configured'
);
check(
  headersSrc.includes('Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()'),
  'P1 Headers: Permissions-Policy header is configured'
);
check(
  headersSrc.includes('Strict-Transport-Security: max-age=31536000; includeSubDomains'),
  'P1 Headers: HSTS header is configured'
);

const indexHtml = readText('index.html');
const inlineScripts = [...indexHtml.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter((m) => {
  const attrs = m[1] ?? '';
  const body = (m[2] ?? '').trim();
  return body.length > 0 && !/type\s*=\s*["']application\/ld\+json["']/i.test(attrs);
});
check(inlineScripts.length === 0, 'P1 CSP: index.html has zero inline executable <script> tags');
check(indexHtml.includes('<script src="/theme-init.js"></script>'), 'P1 CSP: index.html loads external /theme-init.js');
check(fs.existsSync(path.resolve(ROOT, 'public/theme-init.js')), 'P1 CSP: public/theme-init.js exists');

// Guard against duplicate manual Cloudflare Web Analytics beacon and unused token placeholders
const mainTsx = readText('src/main.tsx');
const appTsx = readText('src/App.tsx');
const envExample = readText('.env.example');
const analyticsSrc = readText('src/lib/analytics/uvoraAnalytics.ts');
for (const [label, src] of [
  ['index.html', indexHtml],
  ['src/main.tsx', mainTsx],
  ['src/App.tsx', appTsx],
] as const) {
  check(
    !src.includes('cloudflareinsights') && !src.includes('beacon.min.js') && !src.includes('data-cf-beacon'),
    `P1 Analytics: ${label} does not hardcode a duplicate Cloudflare Web Analytics beacon`
  );
}
check(
  !envExample.includes('VITE_CF_WEB_ANALYTICS_TOKEN'),
  'P1 Analytics: .env.example removes unused VITE_CF_WEB_ANALYTICS_TOKEN'
);
check(
  !analyticsSrc.includes('getCloudflareAnalyticsToken') &&
    !analyticsSrc.includes('VITE_CF_WEB_ANALYTICS_TOKEN'),
  'P1 Analytics: uvoraAnalytics.ts removes unused token helper and reference'
);

// 8. P2: Valid PWA PNG icons & manifest
const expectedIcons: Array<{ path: string; width: number; height: number }> = [
  { path: 'public/apple-touch-icon.png', width: 180, height: 180 },
  { path: 'public/pwa-192x192.png', width: 192, height: 192 },
  { path: 'public/pwa-512x512.png', width: 512, height: 512 },
  { path: 'public/pwa-maskable-512x512.png', width: 512, height: 512 },
];
for (const icon of expectedIcons) {
  const dims = readPngDimensions(icon.path);
  check(
    dims.width === icon.width && dims.height === icon.height,
    `P2 PWA: ${icon.path} has exact dimensions ${icon.width}x${icon.height}`
  );
}

const manifest = JSON.parse(readText('public/manifest.webmanifest')) as {
  icons: Array<{ src: string; sizes: string; type: string; purpose: string }>;
};
check(
  manifest.icons.some((i) => i.src === '/pwa-192x192.png' && i.purpose === 'any') &&
    manifest.icons.some((i) => i.src === '/pwa-512x512.png' && i.purpose === 'any') &&
    manifest.icons.some((i) => i.src === '/pwa-maskable-512x512.png' && i.purpose === 'maskable'),
  'P2 PWA: manifest.webmanifest defines separate any and maskable PNG icons'
);

// 9. P1/P2: Canonical /spaces/tools redirect & zero legacy directory links
const routesSrc = readText('src/app/routes.tsx');
check(
  routesSrc.includes('path="spaces/tools" element={<Navigate to="/files/tools" replace />}') &&
    routesSrc.includes('path="explore" element={<Navigate to="/explainers" replace />}'),
  'P1 Canonical Routes: /spaces/tools redirects to /files/tools and /explore redirects to /explainers'
);
for (const rel of [
  'src/pages/LibraryPage.tsx',
  'src/pages/WhatsNewPage.tsx',
  'src/pages/spaces/EntryDetailPage.tsx',
]) {
  const s = readText(rel);
  check(
    !s.includes("'/spaces/tools'") && !s.includes('"/spaces/tools"'),
    `P1 Canonical Links: ${rel} points to canonical /files/tools instead of legacy /spaces/tools`
  );
}

// 10. P2: Service worker safety & canonical production SEO configuration
const swSrc = readText('public/sw.js');
check(
  swSrc.includes("url.origin !== self.location.origin") &&
    swSrc.includes("uvora-shell-v2") &&
    swSrc.includes("'/theme-init.js'"),
  'P2 PWA: sw.js stays same-origin only, uses uvora-shell-v2, and precaches /theme-init.js'
);
const robotsSrc = readText('public/robots.txt');
const sitemapSrc = readText('public/sitemap.xml');
check(
  robotsSrc.includes('https://uvora.pages.dev/sitemap.xml') &&
    sitemapSrc.includes('<loc>https://uvora.pages.dev/</loc>') &&
    sitemapSrc.includes('<loc>https://uvora.pages.dev/files/tools</loc>') &&
    !sitemapSrc.includes('<loc>https://uvora.pages.dev/spaces/tools</loc>'),
  'P2 Production SEO: robots.txt and sitemap.xml use canonical https://uvora.pages.dev/ without legacy /spaces/tools directory'
);

// 11. Phase 5.3.1: External testing & accessibility defect regressions (P53-01 .. P53-07)
const indexCss = readText('src/index.css');
check(
  indexCss.includes('@media (max-width: 639px), (hover: none) and (pointer: coarse)') &&
    indexCss.includes('font-size: 16px;'),
  'P53-01: src/index.css enforces >=16px editable form control font size on mobile/touch viewports'
);
const contactSrc = readText('src/pages/ContactPage.tsx');
const feedbackSrc = readText('src/pages/FeedbackPage.tsx');
check(
  contactSrc.includes('text-base sm:text-sm') && feedbackSrc.includes('text-base sm:text-sm'),
  'P53-01: ContactPage and FeedbackPage form controls use text-base sm:text-sm'
);
const csvViewSrc = readText('src/features/files/CsvTsvViewerView.tsx');
check(
  csvViewSrc.includes('text-base sm:text-sm font-mono'),
  'P53-01: CsvTsvViewerView editable cells use text-base sm:text-sm'
);

check(
  contactSrc.includes("aria-describedby={fieldErrors.email ? 'uvora-contact-email-error' : undefined}") &&
    contactSrc.includes('id="uvora-contact-email-error"') &&
    contactSrc.includes("aria-describedby={fieldErrors.message ? 'uvora-contact-message-error' : undefined}") &&
    contactSrc.includes('id="uvora-contact-message-error"'),
  'P53-02: ContactPage links invalid fields to stable error alert IDs via aria-describedby'
);
check(
  feedbackSrc.includes("aria-describedby={fieldErrors.summary ? 'uvora-fb-summary-error' : undefined}") &&
    feedbackSrc.includes('id="uvora-fb-summary-error"') &&
    feedbackSrc.includes("aria-describedby={fieldErrors.message ? 'uvora-fb-details-error' : undefined}") &&
    feedbackSrc.includes('id="uvora-fb-details-error"') &&
    feedbackSrc.includes("aria-describedby={fieldErrors.replyEmail ? 'uvora-fb-email-error' : undefined}") &&
    feedbackSrc.includes('id="uvora-fb-email-error"'),
  'P53-02: FeedbackPage links invalid fields to stable error alert IDs via aria-describedby'
);

const graphicsSrc = readText('src/components/graphics/UvoraGraphics.tsx');
const archSvgBlock = graphicsSrc.slice(
  graphicsSrc.indexOf('export function LocalArchitectureDiagram'),
  graphicsSrc.indexOf('</svg>')
);
check(
  archSvgBlock.includes('pointer-events-none') &&
    !archSvgBlock.includes('onClick=') &&
    !archSvgBlock.includes('cursor-pointer'),
  'P53-03: LocalArchitectureDiagram SVG is purely presentational with no mouse-only handlers inside role="img"'
);

const appShellSrc = readText('src/app/layouts/AppShell.tsx');
check(
  appShellSrc.includes('id="main-content"') && appShellSrc.includes('tabIndex={-1}'),
  'P53-04: AppShell #main-content target has tabIndex={-1} for skip-link focus transfer'
);

for (const [label, src] of [
  ['HomeStudioBand', readText('src/components/home/HomeStudioBand.tsx')],
  ['HomeDiscoverBand', readText('src/components/home/HomeDiscoverBand.tsx')],
  ['UvoraGraphics', graphicsSrc],
] as const) {
  check(
    src.includes("event.key === 'ArrowRight'") &&
      src.includes("event.key === 'ArrowLeft'") &&
      src.includes("event.key === 'Home'") &&
      src.includes("event.key === 'End'") &&
      src.includes('tabIndex={active ? 0 : -1}'),
    `P53-05: ${label} tablist implements ArrowRight/ArrowLeft/Home/End and roving tabIndex`
  );
}

check(
  contactSrc.includes("copyStatus === 'failed'") &&
    contactSrc.includes('Download .txt to save a copy of your enquiry'),
  'P53-06: ContactPage renders accessible fallback message when clipboard copy fails'
);

const discoverSrc = readText('src/pages/DiscoverPage.tsx');
check(
  !discoverSrc.includes('<footer') && discoverSrc.includes('role="note"'),
  'P53-07: DiscoverPage replaces nested <footer> with semantic note container'
);
check(
  csvViewSrc.includes('h-11 w-11 sm:h-8 sm:w-8'),
  'P53-07: CsvTsvViewerView delete-row button provides >=44x44px touch target on mobile'
);

// Phase 5.4.1: Feedback clipboard-failure alert, deselectable browser context, and Turnstile default safety
const feedbackCopyFailBlock = feedbackSrc.slice(feedbackSrc.indexOf("copyStatus === 'failed'"));
check(
  feedbackCopyFailBlock.includes('<p role="alert"') &&
    feedbackCopyFailBlock.includes('Copy from the preview panel or use Download .txt'),
  'P541-01: FeedbackPage clipboard-failure fallback announces via role="alert" without duplicate live-region nesting'
);
check(
  feedbackSrc.indexOf("copyStatus === 'failed'") > feedbackSrc.indexOf('aria-live="polite"') + 2000,
  'P541-01b: FeedbackPage clipboard-failure alert sits outside the aria-live="polite" submission status region'
);
check(
  feedbackSrc.includes('const [includeBrowserContext, setIncludeBrowserContext] = useState(true);') &&
    feedbackSrc.includes('checked={includeBrowserContext}') &&
    feedbackSrc.includes('setIncludeBrowserContext(e.target.checked)') &&
    feedbackSrc.includes("includeBrowserContext ? collectSafeBrowserContext() : ''"),
  'P541-02: FeedbackPage preserves pre-selected deselectable browser-context checkbox and omits context when unchecked'
);
check(
  /^\s*TURNSTILE_SECRET_KEY=\s*$/m.test(envExample) &&
    envExample.includes('LEAVE BLANK') &&
    envExample.includes('HTTP 403'),
  'P541-03: .env.example keeps TURNSTILE_SECRET_KEY blank and warns against enabling without frontend widget'
);

// 12. Phase 5.4.5: IM-01, IM-02, IM-03, IM-04 regressions
function createMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    map,
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    setItem(k: string, v: string) {
      map.set(k, String(v));
    },
    removeItem(k: string) {
      map.delete(k);
    },
  };
}

async function runPhase545Checks(): Promise<void> {
  // IM-01: Clear All clears all 11 localStorage keys + sessionStorage guard while preserving unrelated keys
  const localInitial: Record<string, string> = { unrelated_site_key: 'keep-me' };
  for (const { key } of KNOWN_UVORA_KEYS) {
    localInitial[key] = '{"demo":true}';
  }
  const sessionInitial: Record<string, string> = {
    unrelated_session_key: 'keep-session',
  };
  for (const { key } of KNOWN_UVORA_SESSION_KEYS) {
    sessionInitial[key] = '1';
  }
  const localMock = createMemoryStorage(localInitial);
  const sessionMock = createMemoryStorage(sessionInitial);
  check(KNOWN_UVORA_KEYS.length === 11, 'IM-01: KNOWN_UVORA_KEYS tracks exactly 11 localStorage keys');
  check(hasPersistedSettings(localMock), 'IM-01: hasPersistedSettings detects persisted settings keys');

  const clearRes = clearAllUvoraLocalData({ localStorage: localMock, sessionStorage: sessionMock });
  check(
    clearRes.ok &&
      clearRes.localStorageCleared &&
      clearRes.sessionStorageCleared &&
      clearRes.clearedLocalKeys.length === 11 &&
      clearRes.clearedSessionKeys.length === 1,
    'IM-01: clearAllUvoraLocalData clears all 11 localStorage keys and 1 sessionStorage key'
  );
  check(
    KNOWN_UVORA_KEYS.every(({ key }) => localMock.getItem(key) === null) &&
      localMock.getItem('unrelated_site_key') === 'keep-me' &&
      KNOWN_UVORA_SESSION_KEYS.every(({ key }) => sessionMock.getItem(key) === null) &&
      sessionMock.getItem('unrelated_session_key') === 'keep-session',
    'IM-01: clearAllUvoraLocalData preserves unrelated localStorage and sessionStorage keys'
  );
  check(!hasPersistedSettings(localMock), 'IM-01: hasPersistedSettings returns false after clear');

  const failingStorage = {
    removeItem() {
      throw new Error('blocked');
    },
  };
  const failRes = clearAllUvoraLocalData({ localStorage: failingStorage, sessionStorage: null });
  check(
    !failRes.ok && failRes.errors.length === 2,
    'IM-01: clearAllUvoraLocalData reports truthful errors when storage throws or is unavailable'
  );

  // IM-01: App-shell cache helper targets only uvora-shell-* caches
  const cacheSet = new Set(['uvora-shell-v2', 'uvora-shell-old', 'other-app-cache-v1']);
  const mockCaches = {
    async keys() {
      return [...cacheSet];
    },
    async delete(name: string) {
      return cacheSet.delete(name);
    },
  };
  const cacheMeas = await measureUvoraAppShellCaches(mockCaches);
  check(
    cacheMeas.supported && cacheMeas.count === 2 && !cacheMeas.names.includes('other-app-cache-v1'),
    'IM-01: measureUvoraAppShellCaches counts only uvora-shell-* caches'
  );
  const cacheClear = await clearUvoraAppShellCaches(mockCaches);
  check(
    cacheClear.ok &&
      cacheClear.deletedCount === 2 &&
      !cacheSet.has('uvora-shell-v2') &&
      !cacheSet.has('uvora-shell-old') &&
      cacheSet.has('other-app-cache-v1'),
    'IM-01: clearUvoraAppShellCaches deletes only uvora-shell-* caches and preserves unrelated caches'
  );
  const unsupportedCache = await clearUvoraAppShellCaches(null);
  check(
    !unsupportedCache.ok && !unsupportedCache.supported,
    'IM-01: clearUvoraAppShellCaches handles missing Cache Storage API truthfully'
  );
  const throwingCache = {
    async keys() {
      throw new Error('denied');
    },
    async delete() {
      return false;
    },
  };
  const errCache = await clearUvoraAppShellCaches(throwingCache);
  check(
    !errCache.ok && errCache.supported && Boolean(errCache.error),
    'IM-01: clearUvoraAppShellCaches reports Cache Storage rejection truthfully'
  );
  const partialCache = {
    async keys() {
      return ['uvora-shell-v2'];
    },
    async delete() {
      return false;
    },
  };
  const partialRes = await clearUvoraAppShellCaches(partialCache);
  check(
    !partialRes.ok && partialRes.failedNames.includes('uvora-shell-v2'),
    'IM-01: clearUvoraAppShellCaches reports failed cache deletions'
  );

  // IM-02: Provider & subscriber same-tab sync + no auto-rewrite traps
  const settingsCtxSrc = readText('src/app/providers/SettingsContext.tsx');
  const libraryCtxSrc = readText('src/app/providers/LibraryContext.tsx');
  check(
    settingsCtxSrc.includes('persistSuppressedRef') &&
      settingsCtxSrc.includes('clearSettingsWithoutPersist') &&
      settingsCtxSrc.includes('clearThemeKeyWithoutPersist'),
    'IM-02: SettingsContext guards persistence and exposes non-persisting clear methods'
  );
  check(
    libraryCtxSrc.includes('clearLibraryWithoutPersist'),
    'IM-02: LibraryContext exposes clearLibraryWithoutPersist'
  );
  check(
    !discoverPageSrc.includes('setItem(SHORTLIST_STORAGE_KEY') &&
      discoverPageSrc.includes('subscribeDiscoverShortlist') &&
      discoverPageSrc.includes('writeDiscoverShortlist'),
    'IM-02: DiscoverPage removed auto-persist useEffect and uses shared shortlist subscriber'
  );

  const subStore = createMemoryStorage();
  const seenShortlists: string[][] = [];
  const unsubSl = subscribeDiscoverShortlist((list) => seenShortlists.push(list));
  writeDiscoverShortlist(['obsidian', 'bitwarden'], subStore);
  check(
    readDiscoverShortlist(subStore).length === 2 && seenShortlists[0]?.length === 2,
    'IM-02: discover shortlist subscriber receives writes immediately'
  );
  clearDiscoverShortlist(subStore);
  unsubSl();
  check(
    subStore.getItem(DISCOVER_SHORTLIST_STORAGE_KEY) === null &&
      seenShortlists[1]?.length === 0,
    'IM-02: clearDiscoverShortlist removes key and notifies subscribers with []'
  );

  const seenProgress: Array<Record<string, string[]>> = [];
  const unsubProg = subscribeHowToProgress((map) => seenProgress.push(map));
  writeHowToProgress({ 'guide-a': ['step-1'] }, subStore);
  check(
    readHowToProgress(subStore)['guide-a']?.[0] === 'step-1' &&
      seenProgress[0]?.['guide-a']?.[0] === 'step-1',
    'IM-02: how-to progress subscriber receives writes immediately'
  );
  clearHowToProgress(subStore);
  unsubProg();
  check(
    subStore.getItem(HOWTO_PROGRESS_STORAGE_KEY) === null &&
      Object.keys(seenProgress[1] ?? {}).length === 0,
    'IM-02: clearHowToProgress removes key and notifies subscribers with {}'
  );

  const seenSearches: string[][] = [];
  const unsubSr = subscribeRecentSearches((list) => seenSearches.push(list));
  notifyRecentSearchesCleared();
  unsubSr();
  check(
    seenSearches.length === 1 && seenSearches[0].length === 0,
    'IM-02: recent searches subscriber receives clear notification'
  );

  // IM-03: Trusted IP parsing, ephemeral HMAC-SHA-256 rotation, and rate-limit-before-idempotency
  check(
    getTrustedClientIp(new Request('https://uvora.pages.dev/api/contact', { headers: { 'cf-connecting-ip': '203.0.113.10' } })) === '203.0.113.10',
    'IM-03: getTrustedClientIp accepts valid IPv4 cf-connecting-ip'
  );
  check(
    getTrustedClientIp(new Request('https://uvora.pages.dev/api/contact', { headers: { 'cf-connecting-ip': '2001:DB8::1' } })) === '2001:db8::1',
    'IM-03: getTrustedClientIp accepts valid IPv6 cf-connecting-ip'
  );
  check(
    getTrustedClientIp(new Request('https://uvora.pages.dev/api/contact', { headers: { 'cf-connecting-ip': '::ffff:192.0.2.1' } })) === '::ffff:192.0.2.1',
    'IM-03: getTrustedClientIp accepts valid IPv4-mapped IPv6 cf-connecting-ip'
  );
  check(
    getTrustedClientIp(new Request('https://uvora.pages.dev/api/contact', { headers: { 'x-forwarded-for': '198.51.100.7' } })) === 'unknown',
    'IM-03: getTrustedClientIp ignores untrusted x-forwarded-for when cf-connecting-ip is missing'
  );
  check(
    getTrustedClientIp(new Request('https://uvora.pages.dev/api/contact', { headers: { 'cf-connecting-ip': '999.999.1.1', 'x-forwarded-for': '198.51.100.7' } })) === 'unknown',
    'IM-03: getTrustedClientIp rejects malformed cf-connecting-ip without falling back to x-forwarded-for'
  );

  resetClientHashKeyForTests();
  const h1 = await hashClientIdentifier('203.0.113.10');
  const h2 = await hashClientIdentifier('203.0.113.10');
  resetClientHashKeyForTests();
  const h3 = await hashClientIdentifier('203.0.113.10');
  check(
    /^[0-9a-f]{64}$/.test(h1) && h1 === h2 && h1 !== h3 && !h1.includes('203.0.113.10'),
    'IM-03: hashClientIdentifier uses ephemeral per-isolate HMAC-SHA-256 and rotates across keys'
  );

  const mockEmailFetch: typeof fetch = async () =>
    new Response(JSON.stringify({ id: 'msg_test_123' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec(fs.readFileSync(path.resolve('migrations/0001_admin_v1.sql'), 'utf8'));
  sqlite.exec(fs.readFileSync(path.resolve('migrations/0002_retention_and_deletion.sql'), 'utf8'));
  const queryMap = new WeakMap<D1PreparedStatement, string>();
  const toParams = (values: unknown[]): SQLInputValue[] =>
    values.map((v) => {
      if (v === undefined || v === null) return null;
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'bigint') return v;
      if (v instanceof Uint8Array) return v;
      return String(v);
    });
  const makeStmt = (query: string, bound: unknown[] = []): D1PreparedStatement => {
    const stmtObj: D1PreparedStatement = {
      bind: (...values: unknown[]) => makeStmt(query, values),
      async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
        const row = sqlite.prepare(query).get(...toParams(bound)) as Record<string, unknown> | undefined;
        if (!row) return null;
        return column ? ((row[column] as T) ?? null) : (row as T);
      },
      async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
        return { results: sqlite.prepare(query).all(...toParams(bound)) as T[], success: true, meta: { changes: 0 } };
      },
      async run(): Promise<D1Result<Record<string, unknown>>> {
        const info = sqlite.prepare(query).run(...toParams(bound));
        return {
          results: [],
          success: true,
          meta: { changes: Number(info.changes ?? 0), last_row_id: Number(info.lastInsertRowid ?? 0) },
        };
      },
    };
    queryMap.set(stmtObj, query);
    return stmtObj;
  };
  const regDb: D1Database = {
    prepare: (q: string) => makeStmt(q),
    async batch<T = Record<string, unknown>>(stmts: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      sqlite.exec('BEGIN');
      try {
        const out: D1Result<T>[] = [];
        for (const s of stmts) {
          const sql = queryMap.get(s) ?? '';
          if (/^\s*(SELECT|WITH|PRAGMA)\b/i.test(sql)) {
            out.push(await s.all<T>());
          } else {
            out.push((await s.run()) as D1Result<T>);
          }
        }
        sqlite.exec('COMMIT');
        return out;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },
    async exec(q: string) {
      sqlite.exec(q);
      return { count: 1, duration: 0 };
    },
  };
  const okEnv = {
    UVORA_DB: regDb,
    EMAIL_PROVIDER: 'resend',
    RESEND_API_KEY: 're_test_dummy_key',
    CONTACT_FROM_EMAIL: 'noreply@example.com',
    CONTACT_RECIPIENT_EMAIL: 'inbox@example.com',
  };

  const postReq = (url: string, body: unknown, headers: Record<string, string> = {}) =>
    new Request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });

  // Contact: idempotency retry succeeds within limit, then 6th request with same key returns 429
  resetInMemoryGuardsForTests();
  const contactBody = {
    name: 'Test User',
    email: 'tester@example.com',
    category: 'general',
    subject: 'Regression check',
    message: 'Testing rate limit before idempotency lookup.',
    routePath: '/contact',
    idempotencyKey: 'idem-contact-1',
  };
  const c1 = await handleContactRequest(
    { request: postReq('https://uvora.pages.dev/api/contact', contactBody, { 'cf-connecting-ip': '203.0.113.42' }), env: okEnv },
    mockEmailFetch
  );
  const c1Json = (await c1.json()) as { ok: boolean; requestId: string };
  check(c1.status === 200 && c1Json.ok && !JSON.stringify(c1Json).includes('203.0.113.42'), 'IM-03: contact 1st request returns 200 without exposing raw IP');

  const c2 = await handleContactRequest(
    { request: postReq('https://uvora.pages.dev/api/contact', contactBody, { 'cf-connecting-ip': '203.0.113.42' }), env: okEnv },
    mockEmailFetch
  );
  const c2Json = (await c2.json()) as { ok: boolean; duplicate?: boolean; requestId: string };
  check(c2.status === 200 && c2Json.duplicate === true && c2Json.requestId === c1Json.requestId, 'IM-03: contact valid retry deduplicates inside rate limit');

  for (let i = 0; i < 3; i += 1) {
    await handleContactRequest(
      { request: postReq('https://uvora.pages.dev/api/contact', contactBody, { 'cf-connecting-ip': '203.0.113.42' }), env: okEnv },
      mockEmailFetch
    );
  }
  const c6 = await handleContactRequest(
    { request: postReq('https://uvora.pages.dev/api/contact', contactBody, { 'cf-connecting-ip': '203.0.113.42', 'x-forwarded-for': '198.51.100.99' }), env: okEnv },
    mockEmailFetch
  );
  check(c6.status === 429 && Boolean(c6.headers.get('Retry-After')), 'IM-03: contact 6th request with cached idempotencyKey and spoofed x-forwarded-for still returns 429');

  // Feedback: rate limit runs before idempotency lookup too
  resetInMemoryGuardsForTests();
  const feedbackBody = {
    category: 'bug_report',
    summary: 'Rate limit test',
    message: 'Testing feedback rate limit before idempotency lookup.',
    routePath: '/feedback',
    idempotencyKey: 'idem-feedback-1',
  };
  const f1 = await handleFeedbackRequest(
    { request: postReq('https://uvora.pages.dev/api/feedback', feedbackBody, { 'cf-connecting-ip': '203.0.113.55' }), env: okEnv },
    mockEmailFetch
  );
  check(f1.status === 200, 'IM-03: feedback 1st request returns 200');
  for (let i = 0; i < 4; i += 1) {
    await handleFeedbackRequest(
      { request: postReq('https://uvora.pages.dev/api/feedback', feedbackBody, { 'cf-connecting-ip': '203.0.113.55' }), env: okEnv },
      mockEmailFetch
    );
  }
  const f6 = await handleFeedbackRequest(
    { request: postReq('https://uvora.pages.dev/api/feedback', feedbackBody, { 'cf-connecting-ip': '203.0.113.55' }), env: okEnv },
    mockEmailFetch
  );
  check(f6.status === 429 && Boolean(f6.headers.get('Retry-After')), 'IM-03: feedback 6th request with cached idempotencyKey returns 429');

  // Preserve status codes: 400 honeypot, 403 origin, 403 Turnstile, 413 oversized, 415 type, 422 validation, 502 provider, 503 unconfigured
  resetInMemoryGuardsForTests();
  const badOrigin = await handleContactRequest(
    { request: postReq('https://uvora.pages.dev/api/contact', contactBody, { Origin: 'https://evil.example' }), env: okEnv },
    mockEmailFetch
  );
  const badCt = await handleContactRequest(
    { request: new Request('https://uvora.pages.dev/api/contact', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'hi' }), env: okEnv },
    mockEmailFetch
  );
  const bigBody = await handleContactRequest(
    { request: postReq('https://uvora.pages.dev/api/contact', { ...contactBody, message: 'x'.repeat(17000) }), env: okEnv },
    mockEmailFetch
  );
  const honey = await handleContactRequest(
    { request: postReq('https://uvora.pages.dev/api/contact', { ...contactBody, website: 'http://spam.test' }), env: okEnv },
    mockEmailFetch
  );
  const invalid = await handleContactRequest(
    { request: postReq('https://uvora.pages.dev/api/contact', { ...contactBody, email: 'not-an-email' }), env: okEnv },
    mockEmailFetch
  );
  const turnstileFail = await handleContactRequest(
    {
      request: postReq('https://uvora.pages.dev/api/contact', { ...contactBody, idempotencyKey: 'ts-1' }, { 'cf-connecting-ip': '203.0.113.70' }),
      env: { ...okEnv, TURNSTILE_SECRET_KEY: 'dummy-secret' },
    },
    async () => new Response(JSON.stringify({ success: false }), { status: 200 })
  );
  const unconfigured = await handleContactRequest(
    {
      request: postReq('https://uvora.pages.dev/api/contact', { ...contactBody, idempotencyKey: 'un-1' }, { 'cf-connecting-ip': '203.0.113.71' }),
      env: {},
    },
    mockEmailFetch
  );
  const providerErr = await handleContactRequest(
    {
      request: postReq('https://uvora.pages.dev/api/contact', { ...contactBody, idempotencyKey: 'pe-1' }, { 'cf-connecting-ip': '203.0.113.72' }),
      env: okEnv,
    },
    async () => new Response('down', { status: 500 })
  );
  const unconfiguredJson = (await unconfigured.json()) as { ok?: boolean; code?: string };
  const providerErrJson = (await providerErr.json()) as { ok?: boolean; stored?: boolean; notificationStatus?: string };
  check(
    badOrigin.status === 403 &&
      badCt.status === 415 &&
      bigBody.status === 413 &&
      honey.status === 400 &&
      invalid.status === 422 &&
      turnstileFail.status === 403 &&
      unconfigured.status === 503 &&
      unconfiguredJson.ok === false &&
      unconfiguredJson.code === 'STORAGE_UNAVAILABLE' &&
      providerErr.status === 200 &&
      providerErrJson.stored === true &&
      providerErrJson.notificationStatus === 'failed',
    'IM-03: preserves 400/403(origin)/403(turnstile)/413/415/422/503(STORAGE_UNAVAILABLE) and store-first notificationStatus=failed behaviors'
  );
  resetInMemoryGuardsForTests();

  // ---------------------------------------------------------------------------
  // 13. Phase 5.4.6: IM-06, IM-07, IM-05, IM-08 regressions
  // ---------------------------------------------------------------------------

  // IM-06: Decoupled editorial dates & freshness checker
  const knowledgeFiles = [
    'src/data/knowledge/taxonomy.ts',
    'src/data/knowledge/index.ts',
    'src/data/knowledge/discoverTools.ts',
    'src/data/knowledge/howToGuides.ts',
    'src/data/knowledge/techArticles.ts',
    'src/data/knowledge/explainers.ts',
  ];
  check(
    knowledgeFiles.every((f) => !readText(f).includes('KNOWLEDGE_VERIFIED_DATE')),
    'IM-06: no shared KNOWLEDGE_VERIFIED_DATE constant remains in src/data/knowledge/'
  );
  check(
    parseStrictIsoDateUtc('2026-12-19') !== null &&
      parseStrictIsoDateUtc('2026-02-31') === null &&
      parseStrictIsoDateUtc('2026-13-01') === null &&
      parseStrictIsoDateUtc('not-a-date') === null,
    'IM-06: parseStrictIsoDateUtc rejects impossible calendar dates'
  );
  const currentFreshness = evaluateEditorialFreshness({ asOf: '2026-12-22' });
  check(
    !currentFreshness.sharedConstantDetected &&
      currentFreshness.counts.missing === 0 &&
      currentFreshness.counts.invalid === 0 &&
      currentFreshness.counts.future === 0 &&
      currentFreshness.counts.overdue === 0 &&
      currentFreshness.counts.datesChecked === 225,
    'IM-06: all 225 editorial dates pass freshness validation with zero errors/overdue'
  );
  const syntheticBadTool = {
    ...DISCOVER_TOOLS[0],
    slug: 'synthetic-tool',
    pricingCheckedAt: '2026-02-31',
    lastVerifiedAt: '2027-01-15',
    sources: [{ ...DISCOVER_TOOLS[0].sources[0], checkedAt: '' }],
  };
  const badReport = evaluateEditorialFreshness({
    asOf: '2026-12-22',
    discoverTools: [syntheticBadTool],
    discoverCollections: [],
    howToGuides: [],
    techArticles: [],
    explainers: [],
    checkSharedConstant: false,
  });
  check(
    badReport.counts.invalid === 1 &&
      badReport.counts.future === 1 &&
      badReport.counts.missing === 1,
    'IM-06: freshness checker flags invalid, future, and missing dates independently'
  );
  const overdueReport = evaluateEditorialFreshness({
    asOf: '2027-04-01',
    discoverTools: [
      { ...DISCOVER_TOOLS[0], pricingCheckedAt: '2026-12-19', lastVerifiedAt: '2026-12-19', sources: [] },
    ],
    discoverCollections: [],
    howToGuides: [],
    techArticles: [
      {
        ...TECH_ARTICLES[0],
        primarySources: [
          {
            label: 'Policy source',
            url: 'https://example.com/policy',
            sourceType: 'policy' as const,
            checkedAt: '2026-12-19',
          },
          {
            label: 'Standard source',
            url: 'https://example.com/std',
            sourceType: 'standard' as const,
            checkedAt: '2026-12-19',
          },
        ],
        secondarySources: [],
      },
    ],
    explainers: [],
    checkSharedConstant: false,
  });
  check(
    overdueReport.findings.some((f) => f.collection === 'discover' && f.field === 'pricingCheckedAt' && f.status === 'overdue') &&
      overdueReport.findings.some((f) => f.collection === 'tech' && f.field.includes('primarySources[0]') && f.status === 'overdue') &&
      !overdueReport.findings.some((f) => f.collection === 'tech' && f.field.includes('primarySources[1]')),
    'IM-06: enforces 90d threshold for pricing/policy sources and 180d for standards sources'
  );

  // IM-07: THIRD_PARTY_NOTICES.md validation against lockfile
  const notices = readText('THIRD_PARTY_NOTICES.md');
  const lockJson = JSON.parse(readText('package-lock.json')) as {
    packages: Record<string, { version?: string; dev?: boolean }>;
  };
  const requiredNoticePackages = [
    'react',
    'react-dom',
    'react-router',
    'motion',
    'lucide-react',
    'pdfjs-dist',
    'pdf-lib',
    '@pdf-lib/fontkit',
    '@pdf-lib/standard-fonts',
    '@pdf-lib/upng',
    'jszip',
    'pako',
    'qrcode',
  ];
  for (const pkg of requiredNoticePackages) {
    const installedVer = lockJson.packages[`node_modules/${pkg}`]?.version;
    check(
      Boolean(installedVer) && notices.includes(pkg) && notices.includes(installedVer!),
      `IM-07: THIRD_PARTY_NOTICES.md lists ${pkg}@${installedVer}`
    );
  }
  check(
    notices.includes('not legal advice') &&
      notices.includes('Feather') &&
      notices.includes('MIT elected') &&
      notices.includes('MIT AND Zlib') &&
      notices.includes('Noto Sans') &&
      notices.includes('Bricolage Grotesque') &&
      notices.includes('Plus Jakarta Sans') &&
      notices.includes('JetBrains Mono') &&
      notices.includes('Newsreader') &&
      notices.includes('lightningcss') &&
      notices.includes('MPL-2.0') &&
      notices.includes('Unresolved / Verification-Required Items') &&
      notices.includes('aurora_*.jpg'),
    'IM-07: THIRD_PARTY_NOTICES.md includes required attributions, font licences, dual-licence choices, and unresolved items'
  );

  // IM-05: Dependency hygiene
  const pkgJson = JSON.parse(readText('package.json')) as {
    dependencies: Record<string, string>;
    devDependencies: Record<string, string>;
  };
  const metaJson = JSON.parse(readText('metadata.json')) as {
    majorCapabilities?: string[];
  };
  check(
    !('@types/qrcode' in pkgJson.dependencies) &&
      '@types/qrcode' in pkgJson.devDependencies &&
      lockJson.packages['node_modules/@types/qrcode']?.dev === true,
    'IM-05: @types/qrcode moved to devDependencies in package.json and package-lock.json'
  );
  check(
    Array.isArray(metaJson.majorCapabilities) &&
      metaJson.majorCapabilities.includes('MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API'),
    'IM-05: metadata.json preserves MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API capability'
  );

  // IM-08: Portable backup coverage, snapshot stripping, schema validation, backward compat & live sync
  check(
    ALL_PORTABLE_BACKUP_KEYS.length === 9 &&
      ALL_PORTABLE_BACKUP_KEYS.includes(STUDIO_PREFS_STORAGE_KEY) &&
      ALL_PORTABLE_BACKUP_KEYS.includes(READING_LIST_STORAGE_KEY) &&
      ALL_PORTABLE_BACKUP_KEYS.includes(DISCOVER_SHORTLIST_STORAGE_KEY) &&
      ALL_PORTABLE_BACKUP_KEYS.includes(HOWTO_PROGRESS_STORAGE_KEY) &&
      !(ALL_PORTABLE_BACKUP_KEYS as readonly string[]).includes(RECENT_SEARCHES_KEY) &&
      !(ALL_PORTABLE_BACKUP_KEYS as readonly string[]).includes(THEME_LEGACY_KEY) &&
      !(ALL_PORTABLE_BACKUP_KEYS as readonly string[]).includes('uvora_chunk_reload_guard_v1'),
    'IM-08: ALL_PORTABLE_BACKUP_KEYS covers all 9 approved keys and excludes session/legacy/search keys'
  );

  const backupSource = createMemoryStorage({
    unrelated_key: 'keep-outside-backup',
    [RECENT_SEARCHES_KEY]: JSON.stringify(['should not export']),
    [THEME_LEGACY_KEY]: 'light',
    [SETTINGS_STORAGE_KEY]: JSON.stringify({ version: 1, themePreference: 'light', accent: 'cyan' }),
    [LIBRARY_STORAGE_KEY]: JSON.stringify({
      version: 1,
      savedIds: ['doc-1'],
      collections: [],
      history: [],
      completedLessonIds: ['lesson-1'],
      recentFiles: [
        {
          id: 'file-1',
          fileName: 'private.txt',
          extension: 'txt',
          category: 'text',
          sizeBytes: 42,
          editedAt: 1700000000000,
          storageMode: 'saved-snapshot',
          snapshotText: 'SENSITIVE_LOCAL_FILE_CONTENT_DO_NOT_EXPORT',
        },
      ],
    }),
    [NOTES_STORAGE_KEY]: JSON.stringify([{ id: 'n1', title: 'Hi', content: 'Note', tag: 'General', pinned: false, updatedAt: 1 }]),
    [FOCUS_STORAGE_KEY]: JSON.stringify({ tasks: [], completedSessions: 2, totalFocusMinutes: 50 }),
    [FLASHCARDS_STORAGE_KEY]: JSON.stringify([{ id: 'c1', deck: 'D', front: 'Q', back: 'A', mastered: true }]),
    [STUDIO_PREFS_STORAGE_KEY]: JSON.stringify({ pinnedToolIds: ['pdf-merge'], recentTools: [{ id: 'json-formatter', visitedAt: 100 }] }),
    [READING_LIST_STORAGE_KEY]: JSON.stringify([{ kind: 'tech', slug: 'example', savedAt: 200 }]),
    [DISCOVER_SHORTLIST_STORAGE_KEY]: JSON.stringify(['tool-alpha', 'tool-beta']),
    [HOWTO_PROGRESS_STORAGE_KEY]: JSON.stringify({ 'guide-1': ['step-1', 'step-2'] }),
  });
  const exported9 = buildUvoraBackupJson(backupSource);
  check(
    !exported9.includes('SENSITIVE_LOCAL_FILE_CONTENT_DO_NOT_EXPORT') &&
      !exported9.includes(RECENT_SEARCHES_KEY) &&
      !exported9.includes(THEME_LEGACY_KEY) &&
      !exported9.includes('unrelated_key'),
    'IM-08: backup export excludes file snapshotText, recent searches, legacy theme mirror, and unrelated keys'
  );
  const parsed9 = parseUvoraBackupJson(exported9);
  check(
    parsed9.ok && parsed9.keyCount === 9,
    'IM-08: backup round-trip parses all 9 portable stores cleanly'
  );
  const backupTarget = createMemoryStorage({ unrelated_target: 'preserve-me' });
  if (parsed9.ok) {
    const applyRes = applyUvoraBackupPayload(parsed9.payload, backupTarget);
    const restoredLib = JSON.parse(backupTarget.getItem(LIBRARY_STORAGE_KEY) || '{}');
    check(
      applyRes.ok &&
        applyRes.restoredKeys === 9 &&
        backupTarget.getItem('unrelated_target') === 'preserve-me' &&
        restoredLib.savedIds?.[0] === 'doc-1' &&
        restoredLib.recentFiles?.[0]?.storageMode === 'memory-only' &&
        restoredLib.recentFiles?.[0]?.snapshotText === undefined,
      'IM-08: backup restore writes all 9 stores, preserves unrelated keys, and strips file snapshotText'
    );
  }

  // Backward compatibility: older 5-key v1 backup still restores cleanly
  const legacy5Backup = JSON.stringify({
    app: 'UVORA',
    version: 1,
    exportedAt: '2026-12-01T00:00:00.000Z',
    keys: {
      [SETTINGS_STORAGE_KEY]: JSON.stringify({ version: 1, themePreference: 'dark' }),
      [NOTES_STORAGE_KEY]: JSON.stringify([]),
      [FOCUS_STORAGE_KEY]: JSON.stringify({ tasks: [], completedSessions: 0, totalFocusMinutes: 0 }),
      [FLASHCARDS_STORAGE_KEY]: JSON.stringify([]),
      [LIBRARY_STORAGE_KEY]: JSON.stringify({
        version: 1,
        savedIds: ['legacy-id'],
        collections: [],
        history: [],
        completedLessonIds: [],
        recentFiles: [
          {
            id: 'f-leg',
            fileName: 'old.md',
            extension: 'md',
            category: 'text',
            sizeBytes: 12,
            editedAt: 100,
            storageMode: 'saved-snapshot',
            snapshotText: 'LEGACY_SNAPSHOT_STRIPPED_ON_IMPORT',
          },
        ],
      }),
    },
  });
  const parsedLegacy = parseUvoraBackupJson(legacy5Backup);
  check(
    parsedLegacy.ok &&
      parsedLegacy.keyCount === 5 &&
      !(parsedLegacy.payload.keys[LIBRARY_STORAGE_KEY] || '').includes('LEGACY_SNAPSHOT_STRIPPED_ON_IMPORT'),
    'IM-08: legacy 5-key v1 backup remains compatible and strips imported snapshotText'
  );

  // Validation rejections
  check(
    !parseUvoraBackupJson('{"app":"OTHER","version":1,"keys":{}}').ok &&
      !parseUvoraBackupJson('{"app":"UVORA","version":2,"keys":{"uvora_notes_v1":"[]"}}').ok &&
      !parseUvoraBackupJson('{"app":"UVORA","version":0,"keys":{"uvora_notes_v1":"[]"}}').ok &&
      !parseUvoraBackupJson('{"app":"UVORA","version":"1","keys":{"uvora_notes_v1":"[]"}}').ok &&
      !parseUvoraBackupJson('{"app":"UVORA","version":1,"keys":{}}').ok &&
      !parseUvoraBackupJson('{"app":"UVORA","version":1,"keys":{"uvora_notes_v1":"{not-json"}}').ok &&
      !parseUvoraBackupJson('{"app":"UVORA","version":1,"keys":{"uvora_discover_shortlist_v1":"[123]"}}').ok &&
      !parseUvoraBackupJson('{"app":"UVORA","version":1,"keys":{"uvora_reading_list_v1":"[{\\"kind\\":\\"bad\\",\\"slug\\":\\"x\\"}]"}}').ok &&
      !parseUvoraBackupJson('{"app":"UVORA","version":1,"keys":{"uvora_howto_progress_v1":"{\\"g\\":123}"}}').ok &&
      !parseUvoraBackupJson('{"app":"UVORA","version":1,"keys":{"uvora_studio_prefs_v1":"{\\"pinnedToolIds\\":[42]}"}}').ok &&
      !parseUvoraBackupJson('{"app":"UVORA","version":1,"keys":{"uvora_notes_v1":[]}}').ok &&
      !parseUvoraBackupJson('x'.repeat(MAX_BACKUP_BYTES + 10)).ok,
    'IM-08: parseUvoraBackupJson rejects wrong app, unsupported versions, empty keys, malformed/invalid store schemas, non-strings, and >5MB files'
  );

  // Subscriber notifications on restore
  let notifiedShortlist: string[] | null = null;
  let notifiedProgress: Record<string, string[]> | null = null;
  const unsubS = subscribeDiscoverShortlist((v) => {
    notifiedShortlist = v;
  });
  const unsubP = subscribeHowToProgress((v) => {
    notifiedProgress = v;
  });
  notifyDiscoverShortlistUpdated(backupTarget);
  notifyHowToProgressUpdated(backupTarget);
  unsubS();
  unsubP();
  check(
    Array.isArray(notifiedShortlist) &&
      (notifiedShortlist as string[]).includes('tool-alpha') &&
      Boolean(notifiedProgress) &&
      (notifiedProgress as unknown as Record<string, string[]>)['guide-1']?.[0] === 'step-1',
    'IM-08: restore notify helpers push updated shortlist and progress to active subscribers'
  );

  const settingsPageSrc = readText('src/pages/SettingsPage.tsx');
  check(
    settingsPageSrc.includes('reloadSettingsFromStorage()') &&
      settingsPageSrc.includes('reloadLibraryFromStorage()') &&
      settingsPageSrc.includes('notifyStudioPrefsUpdated()') &&
      settingsPageSrc.includes('notifyReadingListUpdated()') &&
      settingsPageSrc.includes('notifyDiscoverShortlistUpdated()') &&
      settingsPageSrc.includes('notifyHowToProgressUpdated()'),
    'IM-08: SettingsPage wires live state refresh for all restored stores without page reload'
  );

  const docMetaSrc = readText('src/hooks/useDocumentMetadata.ts');
  check(
    docMetaSrc.includes('noindex') &&
      docMetaSrc.includes('canonical?.remove()') &&
      docMetaSrc.includes("canonical.setAttribute('href', fullUrl)"),
    'SEO: useDocumentMetadata omits link[rel="canonical"] on noindex routes while retaining canonical URLs for indexable routes'
  );

  console.log(`Security & release regression checks passed: ${passed} assertions verified.`);
}

void runPhase545Checks().catch((err) => {
  console.error(err);
  process.exit(1);
});
