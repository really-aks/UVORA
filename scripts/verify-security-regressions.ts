/**
 * Pre-launch security, privacy, route-frame, CSP, and PWA regression checks.
 * Executed as part of `npm test`.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseCsvText, serializeCsvTable } from '../src/lib/files/csvEngine';
import { jsonToCsvText } from '../src/lib/tools/jsonTools';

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
    (cspDirectives.get('frame-ancestors') ?? []).join(' ') === "'self'",
  'P1 Headers: all existing CSP restrictions remain intact'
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

console.log(`Security & release regression checks passed: ${passed} assertions verified.`);
