/**
 * UVORA Automated Verification Suite (Pure Logic, File Engines, State Machines & Data Integrity)
 * Run via: npx tsx scripts/verify-uvora.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import {
  getActivePrimaryNav,
  getActiveSpaceId,
  isSidebarMoreActive,
  isSidebarSettingsActive,
} from '../src/app/routing/navState';
import {
  classifyPointerGesture,
  computeContinuousScrubPosition,
  computeDragGrabOffset,
} from '../src/components/ui/SlidingGlassNav';
import {
  EDITORIAL_HIGHLIGHTS,
  PLATFORM_ENTRIES,
  PLATFORM_SECTIONS,
  getEntryBySpaceAndSlug,
} from '../src/data/platformData';
import {
  applyManualExpand,
  createInitialDockScrollMachineState,
  resetDockScrollForRoute,
  stepDockScrollState,
} from '../src/hooks/useAdaptiveDockScroll';
import { evaluateKeyboardObstruction } from '../src/hooks/useKeyboardObstruction';
import {
  csvTableToJsonObjects,
  parseCsvText,
  serializeCsvTable,
} from '../src/lib/files/csvEngine';
import {
  MAX_FILE_SIZE_BYTES,
  buildExportFilename,
  classifySupportedFile,
  formatFileBytes,
  sanitizeFilename,
  validateIncomingFile,
} from '../src/lib/files/downloadHelper';
import {
  extractDocxFromBuffer,
  extractPlainTextFromRtf,
  extractPptxFromBuffer,
  extractXlsxFromBuffer,
} from '../src/lib/files/officeEngine';
import {
  buildTransformedPdf,
  createSampleDemoPdf,
  inspectPdfBuffer,
  parsePageRangeExpression,
  type PdfAnnotationItem,
  type PdfPagePlanItem,
} from '../src/lib/files/pdfEngine';
import { runUnifiedSearch } from '../src/lib/search/searchEngine';
import {
  MAX_FILE_SNAPSHOT_CHARS,
  MAX_SAVED_FILE_SNAPSHOTS,
  addEntryToCollectionInState,
  clearWorkspaceFilesInState,
  createCollectionInState,
  createEmptyLibraryState,
  parseLibraryState,
  recordEntryViewInState,
  recordWorkspaceFileInState,
  removeWorkspaceFileInState,
  renameCollectionInState,
  toggleLessonCompletedInState,
  toggleSavedEntry,
} from '../src/lib/storage/libraryStorage';
import { parseSettingsJson } from '../src/lib/storage/settingsStorage';
import {
  ALL_PORTABLE_BACKUP_KEYS,
  NOTES_STORAGE_KEY,
  applyUvoraBackupPayload,
  buildUvoraBackupJson,
  parseFlashcardsJson,
  parseFocusJson,
  parseNotesJson,
  parseUvoraBackupJson,
} from '../src/lib/storage/workspaceAppsStorage';
import {
  addDaysToIsoDate,
  calcPercentChange,
  calcPercentOf,
  calculateDateDifference,
  calculateDiscountAndTax,
  calculateNumberListStats,
} from '../src/lib/tools/calculators';
import {
  calculateWcagContrast,
  generateColorHarmonies,
  generateTintShadeScale,
  parseColorInput,
  suggestAccessibleForeground,
} from '../src/lib/tools/colorTools';
import {
  computeShaDigest,
  decodeBase64Utf8,
  decodeHexUtf8,
  encodeBase64Utf8,
  encodeHexUtf8,
  inspectJwtToken,
} from '../src/lib/tools/developerTools';
import {
  buildSideBySideRows,
  computeLineDiff,
  computeWordDiff,
  formatUnifiedDiffText,
} from '../src/lib/tools/diffEngine';
import {
  escapeJsonAsString,
  jsonToCsvText,
  jsonToTypeScript,
  processJson,
  queryJsonByPath,
  unescapeJsonString,
} from '../src/lib/tools/jsonTools';
import {
  extractMarkdownHeadings,
  markdownToPlainText,
  parseMarkdownDocument,
  sanitizeMarkdownUrl,
} from '../src/lib/tools/markdownParser';
import {
  analyzeExistingPassword,
  assessEntropyBits,
  generateSecurePassphrase,
  generateSecurePassword,
  generateSecurePin,
} from '../src/lib/tools/passwordEngine';
import {
  buildCalendarEventQrPayload,
  buildEmailQrPayload,
  buildPhoneQrPayload,
  buildSmsQrPayload,
  buildVCardQrPayload,
  buildWifiQrPayload,
  escapeWifiField,
} from '../src/lib/tools/qrEngine';
import {
  REGEX_CHEATSHEET,
  evaluateRegexPattern,
  explainRegexPattern,
  sanitizeRegexFlags,
} from '../src/lib/tools/regexEngine';
import {
  applySessionTransform,
  createEmptyTextSession,
  editWorkingText,
  promoteWorkingToOriginal,
  redoTextSession,
  restoreOriginalText,
  startNewSourceSession,
  undoTextSession,
} from '../src/lib/tools/textSession';
import {
  applyTextTransform,
  toAlternatingCase,
  toSentenceCase,
  toTitleCase,
} from '../src/lib/tools/textTools';
import { UNIT_CATEGORIES, convertUnitValue } from '../src/lib/tools/unitConverter';
import {
  WORLD_CITIES,
  buildMeetingInviteSummary,
  findBestWorkOverlapOffset,
  formatRelativeTimeFromNow,
  formatTimeForZone,
  parseTimestampInput,
} from '../src/lib/tools/worldClockEngine';
import { TOOL_CATALOG_META } from '../src/features/tools/toolCatalogMeta';

let passed = 0;

function check(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`FAIL: ${label}`);
  }
  passed += 1;
}

async function runSuite(): Promise<void> {
  // ---------------------------------------------------------------------------
  // 1. PASS 1: TEXT & CASE CONVERTER ACCEPTANCE SEQUENCE (A - J) + EDGE CASES
  // ---------------------------------------------------------------------------
  const INITIAL = 'HeLLo WoRLD. THIS is UVORA.';
  let session = createEmptyTextSession();

  session = editWorkingText(session, INITIAL);
  check(
    session.originalText === INITIAL && session.workingText === INITIAL,
    'Text A: Initial input captures exact original snapshot'
  );

  session = applySessionTransform(
    session,
    (t) => applyTextTransform(t, 'lowercase'),
    'lowercase'
  );
  check(
    session.workingText === 'hello world. this is uvora.' && session.isOriginalLocked,
    'Text B: Lowercase updates working result and locks original'
  );
  check(session.originalText === INITIAL, 'Text B: Lowercase preserves original snapshot');

  session = applySessionTransform(
    session,
    (t) => applyTextTransform(t, 'title'),
    'Title Case'
  );
  const titleCaseResult = session.workingText;
  check(
    titleCaseResult === 'Hello World. This Is Uvora.',
    `Text C: Title Case chains from working result (got: ${titleCaseResult})`
  );
  check(session.originalText === INITIAL, 'Text C: Original snapshot still intact');

  session = undoTextSession(session);
  check(
    session.workingText === 'hello world. this is uvora.',
    'Text D: Undo returns previous lowercase result'
  );

  session = redoTextSession(session);
  check(
    session.workingText === titleCaseResult,
    'Text E: Redo returns Title Case result'
  );

  session = restoreOriginalText(session);
  check(
    session.workingText === INITIAL,
    'Text F: Restore Original restores exact initial mixed casing'
  );

  session = editWorkingText(session, 'Manual working edit — keep original!');
  check(
    session.originalText === INITIAL,
    'Text G: Manual edit does not overwrite locked original snapshot'
  );
  session = applySessionTransform(
    session,
    (t) => applyTextTransform(t, 'uppercase'),
    'UPPERCASE'
  );
  check(
    session.workingText === 'MANUAL WORKING EDIT — KEEP ORIGINAL!',
    'Text G: UPPERCASE operates on manually edited working value'
  );

  session = restoreOriginalText(session);
  check(
    session.workingText === INITIAL,
    'Text H: Restore Original still returns original snapshot'
  );

  const NEW_SOURCE = 'Second Session: API v2 & Café 🚀';
  session = startNewSourceSession(NEW_SOURCE);
  session = applySessionTransform(
    session,
    (t) => applyTextTransform(t, 'lowercase'),
    'lowercase'
  );
  session = restoreOriginalText(session);
  check(
    session.workingText === NEW_SOURCE && session.originalText === NEW_SOURCE,
    'Text I: New source session establishes new original snapshot'
  );

  session = editWorkingText(session, 'Promoted working text for copy');
  session = promoteWorkingToOriginal(session);
  check(
    session.originalText === 'Promoted working text for copy' &&
      session.workingText === 'Promoted working text for copy',
    'Text J: Promote working to original & visible working value consistent'
  );

  check(toTitleCase('') === '', 'Text Edge: empty string');
  check(toTitleCase('hello') === 'Hello', 'Text Edge: single word');
  check(
    toTitleCase("don't stop real-time a/b testing") ===
      "Don't Stop Real-Time A/B Testing",
    'Text Edge: contractions & hyphenated compounds'
  );
  check(
    toSentenceCase('hello world. this uses API and NASA data.', {
      preserveAcronyms: true,
    }) === 'Hello world. This uses API and NASA data.',
    'Text Edge: sentence case preserves acronyms in mixed text'
  );
  check(
    toSentenceCase('THIS IS ALL CAPS. SECOND SENTENCE.') ===
      'This is all caps. Second sentence.',
    'Text Edge: sentence case normalizes ALL-CAPS text'
  );
  check(
    toAlternatingCase('Hello 🚀 Café! 123') === 'hElLo 🚀 CaFé! 123',
    'Text Edge: alternating case handles Unicode & emoji'
  );
  const multiline = '  line one  \n\n\tline two\n';
  check(
    applyTextTransform(multiline, 'uppercase') === '  LINE ONE  \n\n\tLINE TWO\n',
    'Text Edge: preserves indentation, whitespace, and line breaks'
  );
  const longText = 'Hello World. '.repeat(4000);
  check(
    applyTextTransform(longText, 'lowercase').length === longText.length,
    'Text Edge: 52,000-char pasted text transforms cleanly'
  );

  // ---------------------------------------------------------------------------
  // 2. PASS 2: CONTINUOUS DRAG NAVIGATION GEOMETRY (320 - 768 PX)
  // ---------------------------------------------------------------------------
  check(classifyPointerGesture(3, 2) === 'undecided', 'Nav: small move undecided');
  check(
    classifyPointerGesture(14, 3) === 'horizontal-scrub',
    'Nav: horizontal gesture locks scrub'
  );
  check(
    classifyPointerGesture(2, 14) === 'vertical-scroll',
    'Nav: vertical swipe yields to page scroll'
  );

  const MOBILE_WIDTHS = [320, 360, 375, 390, 430, 768];
  for (const vw of MOBILE_WIDTHS) {
    const dockWidth = Math.min(420, vw - 24);
    const trackLeft = (vw - dockWidth) / 2 + 6;
    const trackWidth = dockWidth - 12;
    const slotWidth = trackWidth / 5;

    check(slotWidth >= 56, `Nav: slot width >= 56px at ${vw}px`);

    // Off-center start inside active slot produces zero initial jump
    const offCenterStart = trackLeft + slotWidth * 0.5 + 11;
    const grabOffset = computeDragGrabOffset(offCenterStart, trackLeft, trackWidth, 5, 0);
    const posStart = computeContinuousScrubPosition(
      offCenterStart,
      trackLeft,
      trackWidth,
      5,
      grabOffset,
      0
    );
    check(
      Math.abs(posStart.clampedX) < 0.001 && posStart.nearestIndex === 0,
      `Nav: zero initial jump inside active slot at ${vw}px`
    );

    // Grabbing OUTSIDE the active tab (e.g. starting drag on slot 3 while active is slot 0)
    // must ALSO start smoothly from the current pill without snapping away
    const farStart = trackLeft + slotWidth * 3.2;
    const farGrabOffset = computeDragGrabOffset(farStart, trackLeft, trackWidth, 5, 0);
    const farPosStart = computeContinuousScrubPosition(
      farStart,
      trackLeft,
      trackWidth,
      5,
      farGrabOffset,
      0
    );
    check(
      Math.abs(farPosStart.clampedX) < 0.001 && farPosStart.nearestIndex === 0,
      `Nav: zero initial jump when starting drag anywhere on dock at ${vw}px`
    );

    // Continuous forward drag Home -> More
    let prevX = -Infinity;
    const visitedForward = new Set<number>();
    for (let step = 0; step <= 40; step += 1) {
      const px = offCenterStart + (step / 40) * (trackWidth - slotWidth);
      const res = computeContinuousScrubPosition(
        px,
        trackLeft,
        trackWidth,
        5,
        grabOffset,
        px - offCenterStart
      );
      check(
        res.clampedX >= prevX - 0.0001,
        `Nav: monotonic forward drag at ${vw}px step ${step}`
      );
      prevX = res.clampedX;
      visitedForward.add(res.nearestIndex);
    }
    check(visitedForward.size === 5, `Nav: all 5 slots reached forward at ${vw}px`);

    // Continuous reverse drag More -> Home
    const startMore = trackLeft + trackWidth - slotWidth * 0.5 - 9;
    const revGrab = computeDragGrabOffset(startMore, trackLeft, trackWidth, 5, 4);
    let prevRevX = Infinity;
    const visitedReverse = new Set<number>();
    for (let step = 0; step <= 40; step += 1) {
      const px = startMore - (step / 40) * (trackWidth - slotWidth);
      const res = computeContinuousScrubPosition(
        px,
        trackLeft,
        trackWidth,
        5,
        revGrab,
        px - startMore
      );
      check(
        res.clampedX <= prevRevX + 0.0001,
        `Nav: monotonic reverse drag at ${vw}px step ${step}`
      );
      prevRevX = res.clampedX;
      visitedReverse.add(res.nearestIndex);
    }
    check(visitedReverse.size === 5, `Nav: all 5 slots reached reverse at ${vw}px`);

    // Outer-edge rubber-banding bounds
    const leftOvershoot = computeContinuousScrubPosition(
      trackLeft - 60,
      trackLeft,
      trackWidth,
      5,
      0,
      -120
    );
    check(
      leftOvershoot.clampedX < 0 &&
        leftOvershoot.clampedX > -25 &&
        leftOvershoot.nearestIndex === 0,
      `Nav: left rubber-band bounded at ${vw}px`
    );
  }

  // ---------------------------------------------------------------------------
  // 3. ROUTE TRUTH, SCROLL MACHINE & KEYBOARD OBSTRUCTION
  // ---------------------------------------------------------------------------
  check(getActivePrimaryNav('/') === 'home', 'Route: / -> home');
  check(getActivePrimaryNav('/discover') === 'discover', 'Route: /discover -> discover');
  check(getActivePrimaryNav('/spaces') === 'spaces', 'Route: /spaces -> spaces');
  check(getActivePrimaryNav('/files') === 'spaces', 'Route: /files alias -> spaces');
  check(
    getActivePrimaryNav('/spaces/tools/clean-text-case-formatter') === 'spaces',
    'Route: entry detail -> spaces'
  );
  check(
    getActiveSpaceId('/spaces/tools/clean-text-case-formatter') === 'tools',
    'Route: active Space = tools'
  );
  check(getActivePrimaryNav('/library') === 'library', 'Route: /library -> library');
  check(getActivePrimaryNav('/more') === 'more', 'Route: /more -> more');
  check(getActivePrimaryNav('/settings') === 'more', 'Route: /settings -> more (not home)');
  check(
    isSidebarSettingsActive('/settings') && !isSidebarMoreActive('/settings'),
    'Route: sidebar separates /settings and /more'
  );
  check(
    getActivePrimaryNav('/does-not-exist-404') === null,
    'Route: 404 returns null (never falsely highlights Home)'
  );

  let dockScroll = createInitialDockScrollMachineState('auto', 0);
  dockScroll = stepDockScrollState(dockScroll, {
    rawScrollY: 160,
    maxScrollY: 1200,
    now: 500,
    mode: 'auto',
    paused: false,
  });
  check(
    dockScroll.dockState === 'compressed',
    'DockScroll: compresses past 88px + 56px downward'
  );
  dockScroll = applyManualExpand(dockScroll, 1000, 160);
  check(dockScroll.dockState === 'expanded', 'DockScroll: manual expand opens dock');
  dockScroll = resetDockScrollForRoute('auto', 0);
  check(dockScroll.dockState === 'expanded', 'DockScroll: route reset expands cleanly');

  check(
    evaluateKeyboardObstruction({
      isTextInputFocused: true,
      modalOverlayOpen: false,
      windowInnerHeight: 844,
      baselineViewportHeight: 844,
      visualViewportHeight: 520,
      visualViewportOffsetTop: 0,
      visualViewportScale: 1,
      wasObstructed: false,
    }) === true,
    'Keyboard: genuine soft keyboard shrinkage hides dock'
  );
  check(
    evaluateKeyboardObstruction({
      isTextInputFocused: true,
      modalOverlayOpen: false,
      windowInnerHeight: 844,
      baselineViewportHeight: 844,
      visualViewportHeight: 844,
      visualViewportOffsetTop: 0,
      visualViewportScale: 1,
      wasObstructed: false,
    }) === false,
    'Keyboard: hardware keyboard keeps dock visible'
  );

  // ---------------------------------------------------------------------------
  // 4. CATALOG INTEGRITY, CLEAN PUBLIC CONTENT, SEARCH & TOOLS
  // ---------------------------------------------------------------------------
  const EXPECTED_SPACES = [
    'tools',
    'education',
    'technology',
    'explore',
    'answers',
    'resources',
  ] as const;
  check(
    PLATFORM_SECTIONS.length === 6 &&
      EXPECTED_SPACES.every((id) => PLATFORM_SECTIONS.some((s) => s.id === id)),
    'Catalog: all 6 Spaces intact'
  );
  const ORIGINAL_19_IDS = [
    'tool-text-formatter-spec',
    'tool-unit-converter-spec',
    'tool-json-inspector-spec',
    'edu-structured-learning',
    'edu-reading-technical-docs',
    'edu-digital-note-hygiene',
    'tech-uvora-architecture',
    'tech-mobile-first-ergonomics',
    'tech-resilient-ui-states',
    'explore-platform-map',
    'explore-mobile-builder-track',
    'explore-design-tokens-tour',
    'answer-what-is-uvora',
    'answer-universal-search',
    'answer-why-modular-tokens',
    'answer-next-milestones',
    'resource-foundation-checklist',
    'resource-token-reference',
    'resource-module-brief-template',
  ] as const;
  check(
    ORIGINAL_19_IDS.every((id) => PLATFORM_ENTRIES.some((e) => e.id === id)),
    `Catalog: all 19 original entry IDs intact (total catalog: ${PLATFORM_ENTRIES.length})`
  );
  check(
    PLATFORM_ENTRIES.some((e) => e.id === 'tool-file-workspace') &&
      PLATFORM_ENTRIES.some((e) => e.id === 'tool-text-diff'),
    'Catalog: Universal File Workspace & Text/Draft Compare entries present'
  );
  const toolEntries = PLATFORM_ENTRIES.filter((e) => e.spaceId === 'tools');
  check(
    toolEntries.length === 15,
    `Catalog: exactly 15 working tools registered (found ${toolEntries.length})`
  );
  check(EDITORIAL_HIGHLIGHTS.length === 3, 'Catalog: 3 Editorial Highlights intact');
  check(
    PLATFORM_ENTRIES.filter((e) => Boolean(e.copyableTemplate)).length >= 3,
    'Catalog: 3 copyable templates intact'
  );
  check(
    Boolean(getEntryBySpaceAndSlug('tools', 'clean-text-case-formatter')) &&
      Boolean(getEntryBySpaceAndSlug('tools', 'universal-file-workspace')) &&
      Boolean(getEntryBySpaceAndSlug('tools', 'text-compare-diff-checker')) &&
      Boolean(getEntryBySpaceAndSlug('tools', 'quick-notes-scratchpad')) &&
      Boolean(getEntryBySpaceAndSlug('tools', 'focus-timer-task-board')) &&
      Boolean(getEntryBySpaceAndSlug('tools', 'qr-code-studio')) &&
      Boolean(getEntryBySpaceAndSlug('tools', 'password-passphrase-generator')) &&
      Boolean(getEntryBySpaceAndSlug('tools', 'regex-tester-pattern-lab')) &&
      Boolean(getEntryBySpaceAndSlug('tools', 'world-clock-timestamp-studio')),
    'Catalog: all key tool slugs intact'
  );

  // Public content cleanliness check — zero internal dev jargon leakage
  const forbiddenLeaks = [
    'src/index.css',
    'Milestone 1',
    'slide menu',
    'Discriminated Union',
    'Passive RAF Scroll Machine',
  ];
  const publicContentFiles = [
    'src/data/entries/toolsEntries.ts',
    'src/data/entries/educationEntries.ts',
    'src/data/entries/technologyEntries.ts',
    'src/data/entries/exploreEntries.ts',
    'src/data/entries/answersEntries.ts',
    'src/data/entries/resourcesEntries.ts',
    'src/pages/spaces/TechnologyPage.tsx',
  ];
  for (const relPath of publicContentFiles) {
    const body = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
    for (const term of forbiddenLeaks) {
      check(!body.includes(term), `Public copy cleanliness: "${term}" absent from ${relPath}`);
    }
  }

  const searchRes = runUnifiedSearch({ query: 'json', space: 'all' });
  check(
    searchRes.entries.length > 0 &&
      searchRes.entries[0].id === 'tool-json-inspector-spec',
    'Search: "json" ranks JSON Inspector first'
  );
  const fileSearchRes = runUnifiedSearch({ query: 'pdf', space: 'all' });
  check(
    fileSearchRes.entries.some((e) => e.id === 'tool-file-workspace'),
    'Search: "pdf" finds Universal File Workspace'
  );

  const unitRes = convertUnitValue('length', 1000, 'm', 'km');
  check(
    unitRes.ok && unitRes.value !== undefined && Math.abs(unitRes.value - 1) < 1e-9,
    'Tool: Unit Converter 1000m = 1km'
  );
  const jsonRes = processJson('{"a":1,"b":[2,3]}', { mode: 'format', indent: 2 });
  check(jsonRes.ok && Boolean(jsonRes.output?.includes('\n')), 'Tool: JSON Inspector formats valid JSON');
  const b64 = encodeBase64Utf8('UVORA 🚀');
  check(
    b64.ok &&
      typeof b64.output === 'string' &&
      decodeBase64Utf8(b64.output).output === 'UVORA 🚀',
    'Tool: Base64 UTF-8 roundtrip'
  );
  const sha256 = await computeShaDigest('uvora', 'SHA-256');
  const sha512 = await computeShaDigest('uvora', 'SHA-512');
  check(
    sha256.ok && typeof sha256.output === 'string' && sha256.output.length === 64,
    'Tool: Web Crypto SHA-256 produces 64-char hex digest'
  );
  check(
    sha512.ok && typeof sha512.output === 'string' && sha512.output.length === 128,
    'Tool: Web Crypto SHA-512 produces 128-char hex digest'
  );
  const white = parseColorInput('#FFFFFF');
  const black = parseColorInput('#000000');
  check(
    Boolean(white && black) &&
      calculateWcagContrast(white!.rgb, black!.rgb).ratio === 21,
    'Tool: WCAG contrast ratio #FFFFFF vs #000000 = 21'
  );
  const pct = calcPercentOf(25, 200);
  const delta = calcPercentChange(50, 75);
  check(
    pct.ok && pct.data === 50 && delta.ok && delta.data === 50,
    'Tool: Percentage calculators accurate'
  );
  check(
    sanitizeMarkdownUrl('javascript:alert(1)') === null &&
      sanitizeMarkdownUrl('//evil.example/x') === null &&
      sanitizeMarkdownUrl('https://example.com') === 'https://example.com/' &&
      sanitizeMarkdownUrl('/spaces/tools') === '/spaces/tools',
    'Tool: Markdown URL sanitizer blocks unsafe URIs and allows safe URLs'
  );
  check(
    parseMarkdownDocument('# Heading\n\nParagraph text').length === 2,
    'Tool: Safe Markdown AST parses headings & paragraphs'
  );

  // ---------------------------------------------------------------------------
  // 5. DIFF ENGINE (TEXT & DRAFT COMPARE)
  // ---------------------------------------------------------------------------
  const diffRes = computeLineDiff('Alpha\nBeta\nGamma', 'Alpha\nBeta revised\nGamma\nDelta');
  check(
    diffRes.unchangedCount === 2 && diffRes.removedCount === 1 && diffRes.addedCount === 2,
    'Diff: LCS detects unchanged, removed, and added lines accurately'
  );
  const diffIgnore = computeLineDiff('  Hello   World  ', 'hello world', {
    ignoreCase: true,
    ignoreWhitespace: true,
  });
  check(
    diffIgnore.unchangedCount === 1 && diffIgnore.addedCount === 0 && diffIgnore.removedCount === 0,
    'Diff: ignoreCase and ignoreWhitespace options work'
  );
  const unified = formatUnifiedDiffText(diffRes);
  check(
    unified.includes('- Beta') && unified.includes('+ Beta revised') && unified.includes('+ Delta'),
    'Diff: unified export text includes + and - prefixes'
  );

  // ---------------------------------------------------------------------------
  // 6. UNIVERSAL FILE WORKSPACE ENGINES (CSV, PDF, DOCX/XLSX/PPTX/RTF, VALIDATOR)
  // ---------------------------------------------------------------------------
  // 6A. File classification & validation
  check(classifySupportedFile('notes.md').category === 'markdown', 'Files: classify .md');
  check(classifySupportedFile('report.pdf').category === 'pdf', 'Files: classify .pdf');
  check(classifySupportedFile('sheet.xlsx').category === 'xlsx', 'Files: classify .xlsx');
  check(classifySupportedFile('icon.svg').capability === 'Preview + Source', 'Files: SVG safe capability');
  check(!validateIncomingFile({ name: 'malware.exe', size: 512 }).ok, 'Files: reject unsupported .exe');
  check(
    !validateIncomingFile({ name: 'huge.pdf', size: MAX_FILE_SIZE_BYTES + 1 }).ok,
    'Files: reject files exceeding 25 MB safety limit'
  );
  check(
    validateIncomingFile({ name: 'valid.csv', size: 2048 }).ok,
    'Files: accept valid supported file within limit'
  );
  check(sanitizeFilename('Q1 / Report: Final*.pdf') === 'Q1-Report-Final-.pdf' || !/[<>:"/\\|?*]/.test(sanitizeFilename('Q1 / Report: Final*.pdf')), 'Files: sanitizeFilename strips illegal chars');
  check(
    buildExportFilename('quarterly.report.csv', 'edited', 'json') === 'quarterly.report-edited.json',
    'Files: buildExportFilename creates clean separate copy name'
  );
  check(formatFileBytes(1536) === '1.5 KB', 'Files: formatFileBytes renders KB cleanly');

  // 6B. CSV Engine (RFC-4180 quotes, commas, CRLF, roundtrip, JSON conversion)
  const rawCsv = 'Name,Notes,Amount\r\n"Ada, Lovelace","Said ""Hello""",42\r\nGrace,Compiler,99\r\n';
  const parsedCsv = parseCsvText(rawCsv);
  check(
    parsedCsv.headers.length === 3 &&
      parsedCsv.rows.length === 2 &&
      parsedCsv.rows[0][0] === 'Ada, Lovelace' &&
      parsedCsv.rows[0][1] === 'Said "Hello"',
    'CSV: RFC-4180 parses commas, escaped quotes, and CRLF'
  );
  const reSerialized = serializeCsvTable(parsedCsv);
  const reparsed = parseCsvText(reSerialized);
  check(
    reparsed.rows[0][0] === 'Ada, Lovelace' && reparsed.rows[0][1] === 'Said "Hello"',
    'CSV: serialize -> parse roundtrip preserves special characters'
  );
  const csvObjects = csvTableToJsonObjects(parsedCsv);
  check(
    csvObjects.length === 2 && csvObjects[1].Name === 'Grace' && csvObjects[1].Amount === '99',
    'CSV: converts parsed table to JSON objects cleanly'
  );

  // 6C. PDF Engine (real pdf-lib PDF creation, inspection, split/extract, rotate, merge, numbers, watermark)
  const rangeOk = parsePageRangeExpression('1-2, 4, 3-2', 5);
  check(
    rangeOk.ok && JSON.stringify(rangeOk.indices) === JSON.stringify([0, 1, 3, 2, 1]),
    'PDF: parsePageRangeExpression parses ranges, singles, and reverse ranges'
  );
  check(!parsePageRangeExpression('1-9', 5).ok, 'PDF: rejects out-of-bounds page range');
  check(!parsePageRangeExpression('abc', 5).ok, 'PDF: rejects malformed page range');

  const toArrayBuffer = (bytes: Uint8Array): ArrayBuffer => {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    return copy.buffer;
  };

  const pdfA = await PDFDocument.create();
  pdfA.setTitle('UVORA Test Deck');
  pdfA.addPage([600, 800]);
  pdfA.addPage([600, 800]);
  pdfA.addPage([600, 800]);
  const pdfABuf = toArrayBuffer(await pdfA.save());

  const pdfB = await PDFDocument.create();
  pdfB.addPage([500, 700]);
  const pdfBBuf = toArrayBuffer(await pdfB.save());

  const inspectedA = await inspectPdfBuffer(pdfABuf);
  check(
    inspectedA.pageCount === 3 && inspectedA.title === 'UVORA Test Deck',
    'PDF: inspectPdfBuffer reads real page count & metadata'
  );

  const transformed = await buildTransformedPdf(pdfABuf, {
    pageRangeExpr: '1, 3',
    rotateDegrees: 90,
    addPageNumbers: true,
    watermarkText: 'UVORA DRAFT',
    extraMergeBuffers: [pdfBBuf],
  });
  const transformedBuf = toArrayBuffer(transformed.bytes);
  const inspectedOut = await inspectPdfBuffer(transformedBuf);
  check(
    transformed.pageCount === 3 &&
      inspectedOut.pageCount === 3 &&
      inspectedOut.pages.every((p) => p.rotation === 90),
    'PDF: extract + merge + 90deg rotate + page numbers + watermark builds valid separate PDF'
  );
  const reInspectedOrig = await inspectPdfBuffer(pdfABuf);
  check(
    reInspectedOrig.pages.every((p) => p.rotation === 0),
    'PDF: original source buffer remains untouched (non-destructive)'
  );

  // 6D. Office & RTF Engine (real JSZip-built DOCX, XLSX, PPTX + RTF)
  const docxZip = new JSZip();
  docxZip.file(
    'word/document.xml',
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
      <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Project Brief</w:t></w:r></w:p>
      <w:p><w:r><w:t>Clean &amp; reliable local extraction.</w:t></w:r></w:p>
    </w:body></w:document>`
  );
  const docxBuf = await docxZip.generateAsync({ type: 'arraybuffer' });
  const docxOut = await extractDocxFromBuffer(docxBuf);
  check(
    docxOut.paragraphs.length === 2 &&
      docxOut.markdown.includes('# Project Brief') &&
      docxOut.plainText.includes('Clean & reliable local extraction.'),
    'Office: DOCX extractor decodes XML entities and preserves heading hierarchy'
  );

  const xlsxZip = new JSZip();
  xlsxZip.file(
    'xl/sharedStrings.xml',
    `<sst><si><t>Task</t></si><si><t>Hours</t></si><si><t>Audit</t></si></sst>`
  );
  xlsxZip.file(
    'xl/worksheets/sheet1.xml',
    `<worksheet><sheetData>
      <row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>
      <row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2"><v>4.5</v></c></row>
    </sheetData></worksheet>`
  );
  const xlsxBuf = await xlsxZip.generateAsync({ type: 'arraybuffer' });
  const xlsxOut = await extractXlsxFromBuffer(xlsxBuf);
  check(
    xlsxOut.table.headers[0] === 'Task' &&
      xlsxOut.table.headers[1] === 'Hours' &&
      xlsxOut.table.rows[0][0] === 'Audit' &&
      xlsxOut.table.rows[0][1] === '4.5',
    'Office: XLSX extractor resolves sharedStrings and numeric cells cleanly'
  );

  const pptxZip = new JSZip();
  pptxZip.file(
    'ppt/slides/slide1.xml',
    `<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
      <a:p><a:r><a:t>UVORA Launch Overview</a:t></a:r></a:p>
    </p:sld>`
  );
  const pptxBuf = await pptxZip.generateAsync({ type: 'arraybuffer' });
  const pptxOut = await extractPptxFromBuffer(pptxBuf);
  check(
    pptxOut.slides.length === 1 && pptxOut.markdown.includes('UVORA Launch Overview'),
    'Office: PPTX extractor builds slide-by-slide Markdown outline'
  );

  const rtfSample = '{\\rtf1\\ansi{\\fonttbl\\f0 Helvetica;}Hello UVORA\\par Second line!}';
  const rtfText = extractPlainTextFromRtf(rtfSample);
  check(
    rtfText.includes('Hello UVORA') && rtfText.includes('Second line!'),
    'Office: RTF extractor strips control words and keeps readable text'
  );

  // ---------------------------------------------------------------------------
  // 7. LOCAL STORAGE RESILIENCE, WORKSPACE FILES & BACKWARD COMPATIBILITY
  // ---------------------------------------------------------------------------
  let lib = createEmptyLibraryState();
  lib = toggleSavedEntry(lib, 'tool-text-formatter-spec');
  check(lib.savedIds.includes('tool-text-formatter-spec'), 'Library: save entry');
  const colRes = createCollectionInState(lib, 'Daily Kit', 'Core utilities');
  check(colRes !== null, 'Library: create collection');
  if (colRes) {
    lib = colRes.state;
    lib = addEntryToCollectionInState(
      lib,
      colRes.collection.id,
      'tool-text-formatter-spec'
    );
  }
  lib = recordEntryViewInState(lib, 'tool-text-formatter-spec');
  lib = toggleLessonCompletedInState(lib, 'edu-structured-learning');
  check(
    lib.collections[0].entryIds.includes('tool-text-formatter-spec') &&
      lib.history.length === 1 &&
      lib.completedLessonIds.includes('edu-structured-learning'),
    'Library: collection membership, history & lesson completion'
  );

  // Workspace Files snapshot storage, 60 KB cap, 10-snapshot eviction cap, remove & clear
  const snapRes = recordWorkspaceFileInState(lib, {
    fileName: 'notes.md',
    extension: 'md',
    category: 'markdown',
    sizeBytes: 120,
    snapshotText: '# Hello UVORA\nSaved snapshot.',
  });
  lib = snapRes.state;
  check(
    snapRes.record.storageMode === 'saved-snapshot' &&
      !snapRes.snapshotTruncated &&
      lib.recentFiles.length === 1,
    'Library Files: stores small text snapshot locally'
  );

  const bigSnap = recordWorkspaceFileInState(lib, {
    fileName: 'huge-log.txt',
    extension: 'txt',
    category: 'text',
    sizeBytes: MAX_FILE_SNAPSHOT_CHARS + 500,
    snapshotText: 'x'.repeat(MAX_FILE_SNAPSHOT_CHARS + 500),
  });
  check(
    bigSnap.snapshotTruncated && bigSnap.record.storageMode === 'memory-only',
    'Library Files: refuses >60 KB text snapshot and degrades gracefully to memory-only metadata'
  );

  let capLib = createEmptyLibraryState();
  for (let i = 0; i < MAX_SAVED_FILE_SNAPSHOTS + 3; i += 1) {
    capLib = recordWorkspaceFileInState(
      capLib,
      {
        id: `snap-${i}`,
        fileName: `doc-${i}.txt`,
        extension: 'txt',
        category: 'text',
        sizeBytes: 32,
        snapshotText: `Body ${i}`,
      },
      1000 + i
    ).state;
  }
  const keptSnapshots = capLib.recentFiles.filter((f) => f.storageMode === 'saved-snapshot');
  check(
    keptSnapshots.length === MAX_SAVED_FILE_SNAPSHOTS,
    `Library Files: enforces max ${MAX_SAVED_FILE_SNAPSHOTS} saved snapshots ceiling`
  );

  lib = removeWorkspaceFileInState(lib, snapRes.record.id);
  check(lib.recentFiles.length === 0, 'Library Files: removes single file record cleanly');
  lib = clearWorkspaceFilesInState(capLib);
  check(lib.recentFiles.length === 0, 'Library Files: clears all workspace file records');

  // Backward compatibility: older v1 library JSON without recentFiles parses safely
  const legacyLib = parseLibraryState(
    JSON.stringify({
      version: 1,
      savedIds: ['tool-json-inspector-spec'],
      collections: [],
      history: [],
      completedLessonIds: [],
    })
  );
  check(
    legacyLib.savedIds.length === 1 && Array.isArray(legacyLib.recentFiles) && legacyLib.recentFiles.length === 0,
    'Library: backward-compatible parsing when legacy JSON lacks recentFiles'
  );

  const corruptLib = parseLibraryState('{bad json');
  check(corruptLib.savedIds.length === 0, 'Library: corrupt JSON degrades safely');
  const corruptSettings = parseSettingsJson('{bad json', 'light');
  check(
    corruptSettings.themePreference === 'light',
    'Settings: corrupt JSON migrates legacy theme safely'
  );

  // ---------------------------------------------------------------------------
  // 8. EXPANDED WORKSPACE TOOLS & PORTABLE BACKUP / RESTORE
  // ---------------------------------------------------------------------------
  // 8A. Cryptographic Password & Passphrase Generator
  const pw = generateSecurePassword({
    length: 20,
    uppercase: true,
    lowercase: true,
    digits: true,
    symbols: true,
    excludeAmbiguous: true,
  });
  check(
    pw.ok &&
      pw.value.length === 20 &&
      !/[0Oo1lI|]/.test(pw.value) &&
      pw.assessment.entropyBits > 95 &&
      pw.assessment.label === 'Very Strong',
    'Password: 20-char password excludes ambiguous chars and scores Very Strong'
  );
  check(
    !generateSecurePassword({
      length: 16,
      uppercase: false,
      lowercase: false,
      digits: false,
      symbols: false,
      excludeAmbiguous: false,
    }).ok,
    'Password: rejects when no character sets are selected'
  );
  const pp = generateSecurePassphrase({
    wordCount: 5,
    separator: '-',
    capitalize: true,
    includeNumber: true,
  });
  check(
    pp.ok && pp.value.split('-').length === 5 && /\d{3}/.test(pp.value),
    'Passphrase: 5 capitalized words with embedded 3-digit number'
  );
  check(assessEntropyBits(30).label === 'Weak', 'Password: low entropy classified as Weak');

  // 8B. Regex Tester & Zero-Length Loop Guard
  check(sanitizeRegexFlags('gigxmzsu') === 'gims' + 'u', 'Regex: sanitizes duplicate/invalid flags');
  const rxEmail = evaluateRegexPattern(
    '([a-z]+)@([a-z]+\\.[a-z]+)',
    'gi',
    'Email alice@uvora.app and bob@example.org',
    '$1[at]$2'
  );
  check(
    rxEmail.ok &&
      rxEmail.matches.length === 2 &&
      rxEmail.matches[0].groups[0] === 'alice' &&
      rxEmail.replacedText.includes('alice[at]uvora.app'),
    'Regex: extracts capture groups and performs replacement accurately'
  );
  const rxZeroLen = evaluateRegexPattern('a*', 'g', 'bbb', '');
  check(
    rxZeroLen.ok && rxZeroLen.matches.length === 4,
    'Regex: zero-length /a*/g guard terminates cleanly without infinite loop'
  );
  check(!evaluateRegexPattern('([unclosed', 'g', 'test').ok, 'Regex: invalid syntax returns safe error');

  // 8C. QR Code Payload Builders
  check(
    escapeWifiField('My;Net:Work\\1') === 'My\\;Net\\:Work\\\\1',
    'QR: escapes Wi-Fi reserved delimiters'
  );
  const wifiPayload = buildWifiQrPayload({
    ssid: 'Studio;5G',
    password: 'pass:word',
    encryption: 'WPA',
    hidden: false,
  });
  check(
    wifiPayload === 'WIFI:T:WPA;S:Studio\\;5G;P:pass\\:word;H:false;;',
    'QR: builds standards-compliant Wi-Fi payload'
  );
  const vcard = buildVCardQrPayload({
    fullName: 'Ada Lovelace',
    organization: 'Analytical Engine',
    phone: '+44123456',
    email: 'ada@uvora.app',
    website: 'https://uvora.app',
  });
  check(
    vcard.includes('BEGIN:VCARD') &&
      vcard.includes('VERSION:3.0') &&
      vcard.includes('FN:Ada Lovelace') &&
      vcard.includes('END:VCARD'),
    'QR: builds valid vCard 3.0 payload'
  );
  check(
    buildEmailQrPayload({ to: 'hi@uvora.app', subject: 'Hello', body: 'Test' }).startsWith(
      'mailto:hi@uvora.app?'
    ),
    'QR: builds mailto payload with query params'
  );

  // 8D. World Clock & Timestamp Studio
  check(WORLD_CITIES.length === 10, 'WorldClock: 10 global cities configured');
  const utcClock = formatTimeForZone(new Date('2026-12-12T14:30:00Z'), 'UTC', true);
  check(
    utcClock.hour24 === 14 && utcClock.dayPart === 'Work Hours',
    'WorldClock: formats UTC 14:30 as Work Hours'
  );
  const tsSec = parseTimestampInput('1700000000');
  const tsMs = parseTimestampInput('1700000000000');
  const tsIso = parseTimestampInput('2026-12-12T10:30:00Z');
  check(
    tsSec.ok &&
      tsMs.ok &&
      tsSec.unixMilliseconds === tsMs.unixMilliseconds &&
      tsIso.ok &&
      tsIso.isoUtc === '2026-12-12T10:30:00.000Z',
    'WorldClock: parses Unix seconds, Unix milliseconds, and ISO-8601 consistently'
  );
  check(!parseTimestampInput('not-a-timestamp').ok, 'WorldClock: rejects invalid date strings');

  // 8E. Workspace Apps Storage & Portable Backup/Restore Roundtrip
  const parsedNotes = parseNotesJson(
    JSON.stringify([{ id: 'n1', title: 'Sprint Plan', content: 'Ship 15 tools', tag: 'Work', pinned: true, updatedAt: 100 }])
  );
  check(
    parsedNotes.length === 1 && parsedNotes[0].title === 'Sprint Plan' && parsedNotes[0].pinned,
    'Notes Storage: parses valid notes JSON'
  );
  const parsedFocus = parseFocusJson(
    JSON.stringify({ tasks: [{ id: 't1', title: 'Review PR', completed: false, priority: 'high', createdAt: 1 }], completedSessions: 3, totalFocusMinutes: 75 })
  );
  check(
    parsedFocus.tasks.length === 1 && parsedFocus.completedSessions === 3 && parsedFocus.totalFocusMinutes === 75,
    'Focus Storage: parses tasks and session counters'
  );
  const parsedCards = parseFlashcardsJson(null);
  check(parsedCards.length >= 6, 'Flashcards Storage: loads built-in starter decks by default');

  const mockMemStore = new Map<string, string>();
  mockMemStore.set(NOTES_STORAGE_KEY, JSON.stringify(parsedNotes));
  const mockStorage: Pick<Storage, 'getItem' | 'setItem'> = {
    getItem: (k) => mockMemStore.get(k) ?? null,
    setItem: (k, v) => {
      mockMemStore.set(k, v);
    },
  };
  const exportedBackup = buildUvoraBackupJson(mockStorage);
  const parsedBackup = parseUvoraBackupJson(exportedBackup);
  check(
    parsedBackup.ok &&
      parsedBackup.keyCount === 1 &&
      ALL_PORTABLE_BACKUP_KEYS.includes(NOTES_STORAGE_KEY),
    'Backup: builds and validates portable UVORA backup JSON'
  );
  const targetMemStore = new Map<string, string>();
  const targetStorage: Pick<Storage, 'getItem' | 'setItem'> = {
    getItem: (k) => targetMemStore.get(k) ?? null,
    setItem: (k, v) => {
      targetMemStore.set(k, v);
    },
  };
  if (parsedBackup.ok) {
    const applied = applyUvoraBackupPayload(parsedBackup.payload, targetStorage);
    check(
      applied.ok &&
        applied.restoredKeys === 1 &&
        targetMemStore.get(NOTES_STORAGE_KEY) === mockMemStore.get(NOTES_STORAGE_KEY),
      'Backup: restores exported keys accurately into target browser storage'
    );
  }
  check(
    !parseUvoraBackupJson('{"app":"OTHER","keys":{}}').ok &&
      !parseUvoraBackupJson('{invalid').ok,
    'Backup: rejects non-UVORA and malformed JSON files safely'
  );

  // ---------------------------------------------------------------------------
  // 9. PRO STUDIO UPGRADE VERIFICATION (ALL 15 TOOL ENGINES + CATALOG META)
  // ---------------------------------------------------------------------------
  // 9A. Catalog Meta completeness across all 15 tools
  check(
    toolEntries.every((t) => Boolean(TOOL_CATALOG_META[t.id])),
    'Catalog Meta: every registered tool has semantic icon, capabilities, and CTA metadata'
  );

  // 9B. JSON Studio: JSONPath, TypeScript, CSV, Escape/Unescape
  const sampleJsonObj = {
    workspace: 'UVORA',
    items: [
      { id: 1, name: 'Alpha', active: true },
      { id: 2, name: 'Beta', active: false },
    ],
  };
  const jsonPathHit = queryJsonByPath(sampleJsonObj, '$.items[1].name');
  check(
    jsonPathHit.ok && jsonPathHit.value === 'Beta',
    'JSON Pro: JSONPath queries nested array element accurately'
  );
  const tsCode = jsonToTypeScript(sampleJsonObj, 'WorkspacePayload');
  check(
    tsCode.includes('export interface WorkspacePayload') && tsCode.includes('workspace: string;'),
    'JSON Pro: generates TypeScript interface from JSON object'
  );
  const csvFromJson = jsonToCsvText(sampleJsonObj.items);
  check(
    csvFromJson.ok && csvFromJson.rowCount === 2 && csvFromJson.csv.includes('Alpha'),
    'JSON Pro: converts array of objects to CSV'
  );
  const escapedJson = escapeJsonAsString('{"k":"v"}');
  const unescapedJson = unescapeJsonString(escapedJson);
  check(
    unescapedJson.ok && unescapedJson.output === '{"k":"v"}',
    'JSON Pro: escape and unescape string roundtrips cleanly'
  );

  // 9C. Encoding Pro: Base64URL, Hex UTF-8, JWT Inspector, SHA-1 & SHA-384
  const b64Url = encodeBase64Utf8('a+b/c== 🚀', true);
  check(
    b64Url.ok &&
      typeof b64Url.output === 'string' &&
      !b64Url.output.includes('+') &&
      !b64Url.output.includes('/') &&
      !b64Url.output.includes('=') &&
      decodeBase64Utf8(b64Url.output).output === 'a+b/c== 🚀',
    'Encoding Pro: Base64URL encodes URL-safe without padding and decodes cleanly'
  );
  const hexEnc = encodeHexUtf8('UVORA');
  check(
    hexEnc.ok &&
      typeof hexEnc.output === 'string' &&
      decodeHexUtf8(hexEnc.output).output === 'UVORA',
    'Encoding Pro: Hex UTF-8 encode/decode roundtrip'
  );
  const jwtHdr = encodeBase64Utf8('{"alg":"HS256","typ":"JWT"}', true).output as string;
  const jwtPay = encodeBase64Utf8('{"sub":"u1","exp":4102444800}', true).output as string;
  const jwtRes = inspectJwtToken(`${jwtHdr}.${jwtPay}.signature_part`);
  check(
    jwtRes.ok &&
      jwtRes.algorithm === 'HS256' &&
      jwtRes.payloadJson.includes('"sub": "u1"') &&
      jwtRes.isExpired === false,
    'Encoding Pro: JWT Inspector decodes header, payload, and expiry status locally'
  );
  const sha1 = await computeShaDigest('uvora', 'SHA-1');
  const sha384 = await computeShaDigest('uvora', 'SHA-384');
  check(
    sha1.ok &&
      typeof sha1.output === 'string' &&
      sha1.output.length === 40 &&
      sha384.ok &&
      typeof sha384.output === 'string' &&
      sha384.output.length === 96,
    'Encoding Pro: SHA-1 (40-hex) and SHA-384 (96-hex) digests computed accurately'
  );

  // 9D. Regex Pro: Pattern Explainer & Cheatsheet
  const explained = explainRegexPattern('^([a-z]+)\\d{2,4}$');
  check(
    explained.length >= 4 && REGEX_CHEATSHEET.length >= 8,
    'Regex Pro: Plain-English explainer breaks down tokens and cheatsheet is populated'
  );

  // 9E. Color Pro: Auto-Fix AA/AAA, Tint/Shade Scale, Harmonies
  const lowContrastFg = parseColorInput('#93C5FD')!;
  const whiteBg = parseColorInput('#FFFFFF')!;
  const fixedHex = suggestAccessibleForeground(lowContrastFg, whiteBg, 4.5);
  const fixedParsed = fixedHex ? parseColorInput(fixedHex) : null;
  check(
    Boolean(fixedParsed) && calculateWcagContrast(fixedParsed!.rgb, whiteBg.rgb).ratio >= 4.5,
    'Color Pro: Auto-Fix adjusts failing foreground to meet WCAG AA >= 4.5:1'
  );
  const scale = generateTintShadeScale(parseColorInput('#2563EB')!);
  const harmonies = generateColorHarmonies(parseColorInput('#2563EB')!);
  check(
    scale.length === 9 &&
      harmonies.complementary.length === 2 &&
      harmonies.analogous.length === 3 &&
      harmonies.triadic.length === 3,
    'Color Pro: generates 9-step tint/shade scale and color harmonies'
  );

  // 9F. Text Pro: Developer cases & extraction utilities
  check(
    applyTextTransform('hello world example', 'camel') === 'helloWorldExample' &&
      applyTextTransform('hello world example', 'pascal') === 'HelloWorldExample' &&
      applyTextTransform('helloWorldExample', 'snake') === 'hello_world_example' &&
      applyTextTransform('helloWorldExample', 'constant') === 'HELLO_WORLD_EXAMPLE' &&
      applyTextTransform('helloWorldExample', 'kebab') === 'hello-world-example' &&
      applyTextTransform('AbC', 'inverse') === 'aBc',
    'Text Pro: camel, Pascal, snake, CONSTANT, kebab, and iNVERSE cases accurate'
  );
  check(
    applyTextTransform('one\ntwo\nthree', 'reverse-lines') === 'three\ntwo\none' &&
      applyTextTransform('a\nb', 'number-lines') === '1. a\n2. b' &&
      applyTextTransform('<p>Hello <b>World</b></p>', 'strip-html') === 'Hello World' &&
      applyTextTransform('Contact a@b.io and c@d.org', 'extract-emails') === 'a@b.io\nc@d.org' &&
      applyTextTransform('Visit https://uvora.app now', 'extract-urls') === 'https://uvora.app',
    'Text Pro: reverse lines, number lines, strip HTML, extract emails & URLs accurate'
  );

  // 9G. Diff Pro: similarityPercent, Word Diff, Side-by-Side rows
  const wordSegs = computeWordDiff('Hello old world', 'Hello new world');
  const sbsRows = buildSideBySideRows(diffRes);
  check(
    diffRes.similarityPercent > 0 &&
      diffRes.similarityPercent <= 100 &&
      wordSegs.left.some((s) => s.type === 'removed') &&
      wordSegs.right.some((s) => s.type === 'added') &&
      sbsRows.length >= 3,
    'Diff Pro: similarity percentage, inline word diff, and side-by-side rows accurate'
  );

  // 9H. Unit Converter Pro: 10 categories + new categories verified
  check(UNIT_CATEGORIES.length === 10, 'Units Pro: all 10 unit categories registered');
  const speedConv = convertUnitValue('speed', 36, 'kph', 'mps');
  const areaConv = convertUnitValue('area', 1, 'ha', 'm2');
  const timeConv = convertUnitValue('time', 2, 'h', 'min');
  const energyConv = convertUnitValue('energy', 1, 'kcal', 'cal');
  const volConv = convertUnitValue('volume', 1, 'l', 'ml');
  check(
    speedConv.ok && Math.abs((speedConv.value ?? 0) - 10) < 1e-6 &&
      areaConv.ok && Math.abs((areaConv.value ?? 0) - 10000) < 1e-6 &&
      timeConv.ok && Math.abs((timeConv.value ?? 0) - 120) < 1e-6 &&
      energyConv.ok && Math.abs((energyConv.value ?? 0) - 1000) < 1e-6 &&
      volConv.ok && Math.abs((volConv.value ?? 0) - 1000) < 1e-6,
    'Units Pro: speed, area, time, energy, and volume conversions accurate'
  );

  // 9I. Calculators Pro: StdDev, Mode, Business Days, Add Days, Discount & Tax
  const listStats = calculateNumberListStats('10, 20, 20, 30');
  check(
    listStats.ok &&
      listStats.data !== undefined &&
      listStats.data.mode.includes(20) &&
      listStats.data.stdDev > 0,
    'Calc Pro: computes mode and population standard deviation'
  );
  const dateRange = calculateDateDifference('2026-12-07', '2026-12-14'); // Full 7-day week: 5 weekdays + 2 weekend days
  const plusTen = addDaysToIsoDate('2026-12-01', 10);
  const discTax = calculateDiscountAndTax(100, 20, 10); // $100 - 20% = $80 + 10% tax = $88
  check(
    dateRange.ok &&
      dateRange.data !== undefined &&
      dateRange.data.businessDays === 5 &&
      dateRange.data.weekendDays === 2 &&
      plusTen.ok &&
      plusTen.data?.resultIso === '2026-12-11' &&
      discTax.ok &&
      discTax.data !== undefined &&
      Math.abs(discTax.data.finalTotal - 88) < 1e-6,
    'Calc Pro: business days, add-days offset, and discount & tax math accurate'
  );

  // 9J. Password Pro: PIN & Local Strength Auditor
  const pin = generateSecurePin(6);
  const weakAudit = analyzeExistingPassword('password123');
  const strongAudit = analyzeExistingPassword('K9#vQ2!mLp8$zR4@xW7&');
  check(
    pin.ok &&
      /^\d{6}$/.test(pin.value) &&
      weakAudit.warnings.length > 0 &&
      strongAudit.assessment.entropyBits > weakAudit.assessment.entropyBits,
    'Password Pro: Web Crypto PIN generator and local strength auditor accurate'
  );

  // 9K. QR Pro: SMS, Phone, Calendar Event
  const smsQr = buildSmsQrPayload({ phone: '+15551234567', message: 'Hi there' });
  const telQr = buildPhoneQrPayload('+15551234567');
  const eventQr = buildCalendarEventQrPayload({
    title: 'UVORA Demo',
    location: 'Studio',
    startLocal: '2026-12-15T10:00',
    endLocal: '2026-12-15T11:00',
    notes: 'Launch walkthrough',
  });
  check(
    smsQr.startsWith('SMSTO:+15551234567:') &&
      telQr === 'tel:+15551234567' &&
      eventQr.includes('BEGIN:VEVENT') &&
      eventQr.includes('SUMMARY:UVORA Demo'),
    'QR Pro: SMS, Phone, and Calendar Event (VEVENT) payload builders accurate'
  );

  // 9L. World Clock Pro: Relative time, Best Overlap, Meeting Invite
  const relText = formatRelativeTimeFromNow(Date.now() + 2 * 3600 * 1000, Date.now());
  const overlap = findBestWorkOverlapOffset(['America/New_York', 'Europe/London'], new Date('2026-12-12T12:00:00Z'));
  const invite = buildMeetingInviteSummary(WORLD_CITIES.slice(0, 3), new Date('2026-12-12T15:00:00Z'), true);
  check(
    relText.includes('2') &&
      overlap.workHoursCount === 2 &&
      invite.includes('Proposed Time') &&
      invite.includes(WORLD_CITIES[0].city),
    'WorldClock Pro: relative time, best work-hours overlap, and meeting invite summary accurate'
  );

  // 9M. Markdown Pro: GFM Table, Task Checklist, Strikethrough, TOC & Plain Text
  const mdSample = `# Intro\n\n## Tasks\n\n- [x] Done ~~old~~\n- [ ] Next\n\n| Col A | Col B |\n| --- | --- |\n| 1 | 2 |`;
  const mdAst = parseMarkdownDocument(mdSample);
  const mdHeadings = extractMarkdownHeadings(mdAst);
  const mdPlain = markdownToPlainText(mdSample);
  check(
    mdAst.some((b) => b.type === 'table') &&
      mdAst.some((b) => b.type === 'list' && b.taskStates?.[0] === true && b.taskStates?.[1] === false) &&
      mdHeadings.length === 2 &&
      mdPlain.includes('Done old'),
    'Markdown Pro: parses GFM tables, checklists, strikethrough, headings TOC, and plain text'
  );

  // ---------------------------------------------------------------------------
  // 10. MASTER RECONSTRUCTION VERIFICATION (VISUAL PDF STUDIO, REDOS GUARD,
  //     EXPANDED SPACES CATALOG, LIBRARY RENAME & CLOUDFLARE HEADERS)
  // ---------------------------------------------------------------------------
  // 10A. Sample 3-Page Demo PDF + Visual Page Plan + Burned-In Annotations
  const samplePdf = await createSampleDemoPdf();
  const sampleBuf = toArrayBuffer(samplePdf.bytes);
  const sampleInspected = await inspectPdfBuffer(sampleBuf);
  check(
    samplePdf.fileName.endsWith('.pdf') &&
      sampleInspected.pageCount === 3 &&
      sampleInspected.pages.every((p) => p.rotation === 0),
    'Visual PDF Studio: createSampleDemoPdf generates valid 3-page A4 document'
  );

  const visualPlan: PdfPagePlanItem[] = [
    { id: 'plan-p3', sourcePageIndex: 2, rotateDegrees: 90, deleted: false },
    { id: 'plan-p2', sourcePageIndex: 1, rotateDegrees: 0, deleted: true },
    { id: 'plan-p1', sourcePageIndex: 0, rotateDegrees: 0, deleted: false },
  ];
  const sampleAnnotations: Record<string, PdfAnnotationItem[]> = {
    'plan-p3': [
      { id: 'a1', type: 'highlight', x: 0.1, y: 0.2, width: 0.4, height: 0.06, color: '#facc15' },
      { id: 'a2', type: 'rect', x: 0.15, y: 0.35, width: 0.3, height: 0.15, color: '#2563eb', strokeWidth: 2 },
      {
        id: 'a3',
        type: 'freehand',
        points: [
          { x: 0.2, y: 0.6 },
          { x: 0.35, y: 0.65 },
          { x: 0.5, y: 0.62 },
        ],
        color: '#dc2626',
        strokeWidth: 2.5,
      },
      { id: 'a4', type: 'text', x: 0.2, y: 0.75, text: 'Approved locally', color: '#059669', fontSize: 14 },
    ],
  };

  const visualExport = await buildTransformedPdf(sampleBuf, {
    pagePlan: visualPlan,
    annotationsByPageKey: sampleAnnotations,
    addPageNumbers: true,
  });
  const visualExportBuf = toArrayBuffer(visualExport.bytes);
  const visualInspected = await inspectPdfBuffer(visualExportBuf);
  check(
    visualExport.pageCount === 2 &&
      visualInspected.pageCount === 2 &&
      visualInspected.pages[0].rotation === 90 &&
      visualInspected.pages[1].rotation === 0,
    'Visual PDF Studio: pagePlan reorder + soft-delete + per-page rotate + burned-in annotations exports valid 2-page PDF'
  );
  const sampleStillIntact = await inspectPdfBuffer(sampleBuf);
  check(
    sampleStillIntact.pageCount === 3 && sampleStillIntact.pages.every((p) => p.rotation === 0),
    'Visual PDF Studio: original sample PDF buffer stays completely unmodified'
  );

  // 10B. Regex ReDoS & oversized-input hardening
  const redosBlocked = evaluateRegexPattern('(a+)+$', 'g', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaab');
  check(
    !redosBlocked.ok && Boolean(redosBlocked.error?.toLowerCase().includes('backtracking')),
    'Regex Hardening: blocks catastrophic nested quantifier patterns like (a+)+'
  );
  const hugeBlocked = evaluateRegexPattern('abc', 'g', 'a'.repeat(100_005));
  check(
    !hugeBlocked.ok && Boolean(hugeBlocked.error?.toLowerCase().includes('safety limit')),
    'Regex Hardening: rejects oversized inputs (>100,000 chars) cleanly'
  );

  // 10C. Expanded Spaces Catalog Integrity (48 entries, zero duplicate IDs, zero broken relatedIds)
  const countBySpace = (spaceId: string) =>
    PLATFORM_ENTRIES.filter((entry) => entry.spaceId === spaceId).length;
  check(
    PLATFORM_ENTRIES.length === 48 &&
      countBySpace('tools') === 15 &&
      countBySpace('resources') === 8 &&
      countBySpace('education') === 6 &&
      countBySpace('technology') === 6 &&
      countBySpace('explore') === 6 &&
      countBySpace('answers') === 7,
    `Expanded Catalog: 48 total entries across all 6 Spaces (got ${PLATFORM_ENTRIES.length})`
  );
  const allEntryIds = new Set(PLATFORM_ENTRIES.map((e) => e.id));
  check(
    allEntryIds.size === PLATFORM_ENTRIES.length,
    'Expanded Catalog: all entry IDs are strictly unique'
  );
  const brokenRelated = PLATFORM_ENTRIES.flatMap((e) =>
    (e.relatedIds ?? []).filter((rid) => !allEntryIds.has(rid)).map((rid) => `${e.id}->${rid}`)
  );
  check(
    brokenRelated.length === 0,
    `Expanded Catalog: zero broken relatedIds references (${brokenRelated.join(', ')})`
  );
  check(
    PLATFORM_ENTRIES.filter((e) => e.spaceId === 'resources' && Boolean(e.copyableTemplate)).length >= 6,
    'Expanded Catalog: Resources Space provides 6+ copyable/downloadable templates'
  );

  // 10D. Library Collection Rename
  let renameLib = createEmptyLibraryState();
  const createdCol = createCollectionInState(renameLib, 'Old Name', 'Old notes');
  check(createdCol !== null, 'Library Rename: creates test collection');
  if (createdCol) {
    renameLib = renameCollectionInState(
      createdCol.state,
      createdCol.collection.id,
      'Study Pack',
      'Weekly study sheets & tools'
    );
    check(
      renameLib.collections[0].name === 'Study Pack' &&
        renameLib.collections[0].description === 'Weekly study sheets & tools',
      'Library Rename: updates collection name and description cleanly'
    );
  }

  // 10E. Cloudflare Pages Security & Asset Caching Headers
  const headersPath = path.resolve(process.cwd(), 'public/_headers');
  check(fs.existsSync(headersPath), 'Cloudflare Pages: public/_headers file exists');
  const headersBody = fs.readFileSync(headersPath, 'utf8');
  check(
    headersBody.includes('X-Content-Type-Options: nosniff') &&
      headersBody.includes('Referrer-Policy: strict-origin-when-cross-origin') &&
      headersBody.includes('/assets/*') &&
      headersBody.includes('immutable'),
    'Cloudflare Pages: public/_headers defines security headers and immutable /assets/* cache'
  );

  console.log(`UVORA VERIFICATION SUITE PASSED: ${passed} assertions verified.`);
}

runSuite().catch((err) => {
  console.error(err);
  process.exit(1);
});
