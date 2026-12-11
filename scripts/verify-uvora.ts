/**
 * UVORA Automated Verification Suite (Pure Logic, State Machines & Data Integrity)
 * Run via: npx tsx scripts/verify-uvora.ts
 */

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
import { runUnifiedSearch } from '../src/lib/search/searchEngine';
import {
  addEntryToCollectionInState,
  createCollectionInState,
  createEmptyLibraryState,
  parseLibraryState,
  recordEntryViewInState,
  toggleLessonCompletedInState,
  toggleSavedEntry,
} from '../src/lib/storage/libraryStorage';
import { parseSettingsJson } from '../src/lib/storage/settingsStorage';
import { calcPercentChange, calcPercentOf } from '../src/lib/tools/calculators';
import { calculateWcagContrast, parseColorInput } from '../src/lib/tools/colorTools';
import { decodeBase64Utf8, encodeBase64Utf8 } from '../src/lib/tools/developerTools';
import { processJson } from '../src/lib/tools/jsonTools';
import { parseMarkdownDocument, sanitizeMarkdownUrl } from '../src/lib/tools/markdownParser';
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
import { convertUnitValue } from '../src/lib/tools/unitConverter';

let passed = 0;

function check(condition: boolean, label: string): void {
  if (!condition) {
    throw new Error(`FAIL: ${label}`);
  }
  passed += 1;
}

// ---------------------------------------------------------------------------
// 1. PASS 1: TEXT & CASE CONVERTER ACCEPTANCE SEQUENCE (A - J) + EDGE CASES
// ---------------------------------------------------------------------------
const INITIAL = 'HeLLo WoRLD. THIS is UVORA.';
let session = createEmptyTextSession();

// A. Enter initial mixed-case text (original tracks input until first transform locks it)
session = editWorkingText(session, INITIAL);
check(
  session.originalText === INITIAL && session.workingText === INITIAL,
  'Text A: Initial input captures exact original snapshot'
);

// B. Apply lowercase (locks original snapshot and transforms working text)
session = applySessionTransform(
  session,
  (t) => applyTextTransform(t, 'lowercase'),
  'lowercase'
);
check(
  session.workingText === 'hello world. this is uvora.' && session.isOriginalLocked,
  'Text B: Lowercase updates working result and locks original'
);
check(
  session.originalText === INITIAL,
  'Text B: Lowercase preserves original snapshot'
);

// C. Apply Title Case (chained from lowercase working result)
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

// D. Press Undo -> lowercase returns
session = undoTextSession(session);
check(
  session.workingText === 'hello world. this is uvora.',
  'Text D: Undo returns previous lowercase result'
);

// E. Press Redo -> Title Case returns
session = redoTextSession(session);
check(
  session.workingText === titleCaseResult,
  'Text E: Redo returns Title Case result'
);

// F. Press Restore Original -> exact initial mixed casing returns
session = restoreOriginalText(session);
check(
  session.workingText === INITIAL,
  'Text F: Restore Original restores exact initial mixed casing'
);

// G. Edit working result manually, then apply UPPERCASE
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

// H. Restore Original still returns initial snapshot, not manual edit
session = restoreOriginalText(session);
check(
  session.workingText === INITIAL,
  'Text H: Restore Original still returns original snapshot'
);

// I. Start a new source-text session with different text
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

// J. Promote working text to new original & verify current working text matches visible copy value
session = editWorkingText(session, 'Promoted working text for copy');
session = promoteWorkingToOriginal(session);
check(
  session.originalText === 'Promoted working text for copy' &&
    session.workingText === 'Promoted working text for copy',
  'Text J: Promote working to original & visible working value consistent'
);

// Edge cases: empty, single word, contractions, hyphens, multiline, whitespace, acronyms, Unicode/emoji, 52k chars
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

  // Off-center start produces zero initial jump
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
    `Nav: zero initial jump at ${vw}px`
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
// 4. CATALOG INTEGRITY, UNIFIED SEARCH, OTHER TOOLS & LOCAL STORAGE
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
check(EDITORIAL_HIGHLIGHTS.length === 3, 'Catalog: 3 Editorial Highlights intact');
check(
  PLATFORM_ENTRIES.filter((e) => Boolean(e.copyableTemplate)).length >= 3,
  'Catalog: 3 copyable templates intact'
);
check(
  Boolean(getEntryBySpaceAndSlug('tools', 'clean-text-case-formatter')),
  'Catalog: Text Formatter slug intact'
);

const searchRes = runUnifiedSearch({ query: 'json', space: 'all' });
check(
  searchRes.entries.length > 0 &&
    searchRes.entries[0].id === 'tool-json-inspector-spec',
  'Search: "json" ranks JSON Inspector first'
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

// Local storage resilience & state transitions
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
const corruptLib = parseLibraryState('{bad json');
check(corruptLib.savedIds.length === 0, 'Library: corrupt JSON degrades safely');
const corruptSettings = parseSettingsJson('{bad json', 'light');
check(
  corruptSettings.themePreference === 'light',
  'Settings: corrupt JSON migrates legacy theme safely'
);

console.log(`UVORA VERIFICATION SUITE PASSED: ${passed} assertions verified.`);
