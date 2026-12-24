/**
 * UVORA Automated Verification Suite (Pure Logic, File Engines, State Machines & Data Integrity)
 * Run via: npx tsx scripts/verify-uvora.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import JSZip from 'jszip';
import { PDFDocument, StandardFonts, degrees } from 'pdf-lib';
import {
  CHUNK_RELOAD_COOLDOWN_MS,
  CHUNK_RELOAD_STORAGE_KEY,
  attemptGuardedChunkReload,
  canAttemptChunkReload,
  formatSafeErrorDiagnostics,
  installVitePreloadErrorRecovery,
  isChunkLoadError,
  sanitizeDiagnosticMessage,
} from '../src/app/chunkRecovery';
import {
  getActivePrimaryNav,
  getActiveSpaceId,
  isSidebarMoreActive,
  isSidebarSettingsActive,
} from '../src/app/routing/navState';
import { getRouteMeta } from '../src/components/navigation/TopContextBar';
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
  DISCOVER_CATEGORIES,
  DISCOVER_COLLECTIONS,
  DISCOVER_TOOLS,
  EXPLAINER_ARTICLES,
  HOW_TO_GUIDES,
  TECH_ARTICLES,
  searchKnowledgeEcosystem,
} from '../src/data/knowledge';
import {
  applyManualExpand,
  createInitialDockScrollMachineState,
  resetDockScrollForRoute,
  stepDockScrollState,
} from '../src/hooks/useAdaptiveDockScroll';
import { resolveRouteMetadata } from '../src/hooks/useDocumentMetadata';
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
import {
  ACTIVE_FILE_STUDIO_PRODUCTS,
  DESKTOP_FILE_LIMITS,
  FILE_STUDIO_CAPABILITY_REGISTRY,
  FILE_STUDIO_CATEGORIES,
  FILE_STUDIO_PRODUCT_LIST,
  FileSessionStore,
  MOBILE_FILE_LIMITS,
  MULTI_FILE_WORKFLOWS,
  ObjectUrlRegistry,
  SAFE_MOBILE_REVOKE_DELAY_MS,
  UvoraFileError,
  buildMultiFileZip,
  computeExportSummary,
  createStructuredFileError,
  deduplicateEntryNames,
  detectDeviceProfileTier,
  evaluateZipSafety,
  getDeviceFileLimits,
  getFileProductCapability,
  getFileProductCapabilityByRoute,
  getFileProductsByCategory,
  getFileProductsByGroup,
  getFileProductsForFormat,
  getRelatedFileProducts,
  ingestBrowserFiles,
  inspectBlobMagicBytes,
  inspectMagicBytesSync,
  normalizeUnknownFileError,
  runManagedFileTask,
  sanitizeDownloadFilename,
  sanitizeZipEntryName,
  throwIfAborted,
  useFileTask,
  validateZipEntryPath,
  type IntakeFileLike,
  type TaskProgress,
} from '../src/lib/files/core';
import {
  isSafeAnchorHref,
  sanitizeUntrustedHtml,
  sanitizeUntrustedSvg,
} from '../src/lib/files/engines/htmlSanitizer';
import { readDocxSafely } from '../src/lib/files/engines/docxEngine';
import {
  neutralizeFormulaCell,
  parseDelimitedRecords,
  readOdsWorkbookSafely,
  readXlsxWorkbookSafely,
  recordsToSpreadsheetTable,
  serializeSpreadsheetTable,
  spreadsheetTableToJson,
} from '../src/lib/files/engines/spreadsheetEngine';
import { validateAndFormatXml } from '../src/lib/files/engines/xmlEngine';
import {
  DEFAULT_IMAGE_MAX_EDGE_DESKTOP,
  DEFAULT_IMAGE_MAX_EDGE_MOBILE,
  detectAnimatedGifBytes,
  formatAspectRatio,
  getExtensionForImageMime,
  validateImageTransformSpec,
} from '../src/lib/files/engines/imageFileEngine';
import {
  analyzeFileDiscrepancies,
  buildInspectionReceiptJson,
  buildInspectionReceiptText,
  compareExpectedChecksum,
  compareTwoFileDigests,
  computeFileDigests,
  createSampleInspectorFile,
  formatHexToSafeAscii,
} from '../src/lib/files/engines/fileHashEngine';
import {
  MAX_ZIP_CREATE_FILES,
  createSampleDemoZip,
  createZipArchive,
  extractZipEntrySafely,
  inspectZipArchive,
  previewSafeZipTextEntry,
} from '../src/lib/files/engines/zipEngine';
import {
  assembleTextFromPdfItems,
  computePdfFitScale,
  computeSafeCanvasRenderMetrics,
  createBoundedTaskQueue,
  createSampleReaderPdfFile,
  formatExtractedPdfTextExport,
  loadPdfDocumentSession,
  normalizePdfRotation,
  searchExtractedPdfPages,
  validatePdfInputPreRead,
} from '../src/lib/files/engines/pdfDocumentEngine';
import {
  computeCenteredRotatedTextPlacement,
  computeOverlayAnchorTextPlacement,
  getVisualPageDimensions,
  pdfPointToVisualNormalized,
  simplifyNormalizedStroke,
  visualNormalizedToPdfPoint,
  visualRectToPdfImagePlacement,
  visualRectToPdfRect,
  type PdfPageBox,
} from '../src/lib/files/engines/pdfGeometryEngine';
import {
  assertUnicodeGlyphSupport,
  inspectUnicodeGlyphCoverage,
  loadLocalUnicodeFontBundle,
} from '../src/lib/files/engines/pdfUnicodeFont';
import {
  TILED_WATERMARK_CENTERS,
  clearAnnotationsOnPage,
  computeClampedTextPopoverPosition,
  computePreviewStrokeWidthPx,
  exportMarkedUpPdf,
  formatPageNumberLabel,
  getWatermarkPreviewCenters,
  undoLastAnnotationOnPage,
  validateSignatureImageBytes,
  type PdfMarkupAnnotation,
} from '../src/lib/files/engines/pdfMarkupEngine';
import {
  MAX_IMAGES_TO_PDF_COUNT,
  MAX_TEXT_TO_PDF_BYTES,
  getPdfToImagesPageCap,
  imagesToPdf,
  pdfPagesToImages,
  reorderImageQueue,
  resolveAndValidatePdfImagePageIndices,
  shouldBundlePdfImagesAsZip,
  textMarkdownToPdf,
  validateAndReadImageFilesPreRead,
  validateTextFilePreRead,
  type PreReadImageFileLike,
} from '../src/lib/files/engines/pdfConvertEngine';
import {
  buildFixedIntervalSplitGroups,
  buildOrganizedPdf,
  clearOrganizerSelection,
  computeEffectivePdfRotation,
  createOrganizerPagesForSource,
  loadOrganizerPdfSource,
  mergeOrganizerPdfSources,
  moveOrganizerPageById,
  parseOrganizerSplitGroups,
  parseStrictOrganizerRange,
  pruneOrganizerSelection,
  reorderOrganizerPages,
  restoreAllOrganizerPages,
  rotateOrganizerPages,
  selectAllActiveOrganizerPages,
  softDeleteOrganizerPages,
  splitOrganizedPdfIntoParts,
} from '../src/lib/files/engines/pdfOrganizerEngine';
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

  // ---------------------------------------------------------------------------
  // 11. GROUP 1.0 — SHARED FILE SERVICES FOUNDATION
  // ---------------------------------------------------------------------------

  // 11A. Device Tier & Tiered Memory Limits
  check(
    detectDeviceProfileTier({ innerWidth: 390, deviceMemoryGb: 8, coarsePointer: false }) === 'mobile' &&
      detectDeviceProfileTier({ innerWidth: 1440, deviceMemoryGb: 4, coarsePointer: false }) === 'mobile' &&
      detectDeviceProfileTier({ innerWidth: 1280, deviceMemoryGb: 8, coarsePointer: true }) === 'mobile' &&
      detectDeviceProfileTier({ innerWidth: 1440, deviceMemoryGb: 16, coarsePointer: false }) === 'desktop',
    'Group 1.0 DeviceLimits: accurately classifies mobile vs desktop profiles'
  );
  const mobileLimits = getDeviceFileLimits('mobile');
  const desktopLimits = getDeviceFileLimits('desktop');
  check(
    mobileLimits === MOBILE_FILE_LIMITS &&
      desktopLimits === DESKTOP_FILE_LIMITS &&
      mobileLimits.standardHardLimitBytes < desktopLimits.standardHardLimitBytes &&
      mobileLimits.tableHardLimitBytes < desktopLimits.tableHardLimitBytes &&
      mobileLimits.checksumHardLimitBytes < desktopLimits.checksumHardLimitBytes &&
      mobileLimits.totalBatchLimitBytes < desktopLimits.totalBatchLimitBytes &&
      mobileLimits.maxZipUncompressedBytes < desktopLimits.maxZipUncompressedBytes &&
      mobileLimits.maxZipEntryCount < desktopLimits.maxZipEntryCount &&
      mobileLimits.maxPdfImageExportPagesHighDpi < desktopLimits.maxPdfImageExportPagesHighDpi,
    'Group 1.0 DeviceLimits: mobile ceilings are strictly conservative relative to desktop'
  );

  // 11B. Magic-Byte Inspection, Extension Spoofing & Zip-Slip / Zip-Bomb Guards
  const enc = new TextEncoder();
  const pdfAt0 = inspectMagicBytesSync(enc.encode('%PDF-1.7\n1 0 obj'), 'report.pdf');
  const pdfWithPrefix = new Uint8Array(160);
  pdfWithPrefix.fill(0x20, 0, 128);
  pdfWithPrefix.set(enc.encode('%PDF-1.4\n'), 128);
  const pdfAt128 = inspectMagicBytesSync(pdfWithPrefix, 'offset.pdf');
  check(
    pdfAt0.detectedFormat === 'pdf' &&
      !pdfAt0.extensionMismatch &&
      pdfAt128.detectedFormat === 'pdf' &&
      !pdfAt128.extensionMismatch,
    'Group 1.0 MagicBytes: detects %PDF- at offset 0 and within first 1,024 bytes'
  );

  const pngSig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
  const jpgSig = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]);
  const webpSig = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);
  const gifSig = enc.encode('GIF89a\x01\x00');
  const bmpSig = new Uint8Array([0x42, 0x4d, 0x36, 0x00]);
  const ole2Sig = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
  const gzipSig = new Uint8Array([0x1f, 0x8b, 0x08, 0x00]);
  const rtfSig = enc.encode('{\\rtf1\\ansi Hello}');
  check(
    inspectMagicBytesSync(pngSig, 'a.png').detectedFormat === 'png' &&
      inspectMagicBytesSync(jpgSig, 'a.jpg').detectedFormat === 'jpeg' &&
      inspectMagicBytesSync(webpSig, 'a.webp').detectedFormat === 'webp' &&
      inspectMagicBytesSync(gifSig, 'a.gif').detectedFormat === 'gif' &&
      inspectMagicBytesSync(bmpSig, 'a.bmp').detectedFormat === 'bmp' &&
      inspectMagicBytesSync(ole2Sig, 'legacy.doc').detectedFormat === 'legacy-ole2' &&
      inspectMagicBytesSync(gzipSig, 'bundle.gz').detectedFormat === 'gzip' &&
      inspectMagicBytesSync(rtfSig, 'memo.rtf').detectedFormat === 'rtf',
    'Group 1.0 MagicBytes: detects PNG, JPEG, WebP, GIF, BMP, OLE2, GZIP, and RTF headers'
  );

  const peSig = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]);
  const elfSig = new Uint8Array([0x7f, 0x45, 0x4c, 0x46, 0x02, 0x01]);
  const machoSig = new Uint8Array([0xcf, 0xfa, 0xed, 0xfe, 0x07, 0x00]);
  const shebangSpoof = enc.encode('#!/bin/sh\nrm -rf /');
  check(
    inspectMagicBytesSync(peSig, 'invoice.pdf').isExecutable &&
      inspectMagicBytesSync(peSig, 'invoice.pdf').extensionMismatch &&
      inspectMagicBytesSync(elfSig, 'tool.bin').isExecutable &&
      inspectMagicBytesSync(machoSig, 'app.bin').isExecutable &&
      inspectMagicBytesSync(shebangSpoof, 'fake.pdf').isExecutable,
    'Group 1.0 MagicBytes: detects PE/MZ, ELF, Mach-O, and spoofed shebang executables'
  );

  const htmlAsPdf = inspectMagicBytesSync(
    enc.encode('<!DOCTYPE html><html><body>Login required</body></html>'),
    'statement.pdf'
  );
  const pngAsJpg = inspectMagicBytesSync(pngSig, 'photo.jpg');
  const svgCheck = inspectMagicBytesSync(enc.encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>'), 'icon.svg');
  check(
    htmlAsPdf.detectedFormat === 'html' &&
      htmlAsPdf.extensionMismatch &&
      Boolean(htmlAsPdf.mismatchExplanation?.includes('HTML web page')) &&
      pngAsJpg.detectedFormat === 'png' &&
      pngAsJpg.extensionMismatch &&
      svgCheck.detectedFormat === 'svg' &&
      !svgCheck.extensionMismatch,
    'Group 1.0 MagicBytes: catches HTML-renamed-to-PDF and PNG-renamed-to-JPG spoofing'
  );

  // Layer 2 ZIP container refinement (DOCX, XLSX, ODT, generic ZIP)
  const makeZipBlob = async (entries: Record<string, string>) => {
    const z = new JSZip();
    for (const [k, v] of Object.entries(entries)) z.file(k, v);
    const bytes = await z.generateAsync({ type: 'uint8array' });
    return new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
      type: 'application/zip',
    });
  };
  const docxBlob = await makeZipBlob({ 'word/document.xml': '<w:document/>' });
  const xlsxBlob = await makeZipBlob({ 'xl/workbook.xml': '<workbook/>' });
  const odtBlob = await makeZipBlob({
    mimetype: 'application/vnd.oasis.opendocument.text',
    'content.xml': '<office:document-content/>',
  });
  const plainZipBlob = await makeZipBlob({ 'readme.txt': 'hello uvora' });

  const docxMagic = await inspectBlobMagicBytes(docxBlob, 'letter.docx');
  const xlsxMagic = await inspectBlobMagicBytes(xlsxBlob, 'budget.xlsx');
  const odtMagic = await inspectBlobMagicBytes(odtBlob, 'essay.odt');
  const plainZipMagic = await inspectBlobMagicBytes(plainZipBlob, 'files.zip');
  const docxSpoofedAsZip = await inspectBlobMagicBytes(docxBlob, 'archive.zip');
  check(
    docxMagic.detectedFormat === 'docx' &&
      docxMagic.confidence === 'container' &&
      xlsxMagic.detectedFormat === 'xlsx' &&
      odtMagic.detectedFormat === 'odt' &&
      plainZipMagic.detectedFormat === 'zip' &&
      docxSpoofedAsZip.detectedFormat === 'docx' &&
      docxSpoofedAsZip.extensionMismatch,
    'Group 1.0 MagicBytes Layer 2: distinguishes DOCX, XLSX, ODT, and generic ZIP via central directory'
  );

  // Layer 3 Zip-Slip & Zip-Bomb Guards
  check(
    !validateZipEntryPath('../evil.txt').safe &&
      !validateZipEntryPath('folder/../../escape.sh').safe &&
      !validateZipEntryPath('/etc/passwd').safe &&
      !validateZipEntryPath('C:\\Windows\\win.ini').safe &&
      !validateZipEntryPath('bad\0name.txt').safe &&
      validateZipEntryPath('docs/notes.txt').safe &&
      validateZipEntryPath('docs/notes.txt').sanitizedFlatName === 'notes.txt',
    'Group 1.0 MagicBytes Layer 3: zip-slip guard blocks traversal, absolute paths, drive letters, and NUL bytes'
  );

  const hugeEntryList = Array.from({ length: mobileLimits.maxZipEntryCount + 1 }, (_, i) => ({
    path: `f-${i}.txt`,
    compressedBytes: 10,
    uncompressedBytes: 20,
  }));
  const tooManyReport = evaluateZipSafety(hugeEntryList, mobileLimits);
  const bombUncompressed = evaluateZipSafety(
    [{ path: 'bomb.txt', compressedBytes: 50_000, uncompressedBytes: 45 * 1024 * 1024 }],
    mobileLimits
  );
  const suspiciousRatioOkOnDesktop = evaluateZipSafety(
    [{ path: 'zeros.bin', compressedBytes: 100_000, uncompressedBytes: 20 * 1024 * 1024 }],
    desktopLimits
  );
  const zipSlipReport = evaluateZipSafety(
    [{ path: '../../evil.txt', compressedBytes: 20, uncompressedBytes: 50 }],
    mobileLimits
  );
  check(
    !tooManyReport.ok &&
      tooManyReport.error?.code === 'ZIP_BOMB_GUARD' &&
      !bombUncompressed.ok &&
      bombUncompressed.error?.code === 'ZIP_BOMB_GUARD' &&
      suspiciousRatioOkOnDesktop.ok &&
      suspiciousRatioOkOnDesktop.suspiciousRatioWarning &&
      zipSlipReport.unsafePaths.length === 1,
    'Group 1.0 MagicBytes Layer 3: zip-bomb guard enforces entry counts, uncompressed ceilings, ratio warnings, and unsafe paths'
  );

  // 11C. Task Lifecycle, Real Progress, Cancellation, Error Mapping & LIFO Cleanup
  const progressLog: Array<TaskProgress | null> = [];
  const cleanupOrder: string[] = [];
  const okHandle = runManagedFileTask(
    async (ctx) => {
      ctx.registerCleanup(() => {
        cleanupOrder.push('first');
      });
      ctx.registerCleanup(() => {
        cleanupOrder.push('second');
      });
      ctx.reportProgress(0, 0, 'Indeterminate warm-up');
      ctx.reportProgress(1, 2, 'Step 1 of 2');
      ctx.reportProgress(2, 2, 'Step 2 of 2');
      return 'done-value';
    },
    {
      onSnapshot: (snap) => {
        progressLog.push(snap.progress);
      },
    }
  );
  const okSnap = await okHandle.promise;
  check(
    okSnap.phase === 'succeeded' &&
      okSnap.result === 'done-value' &&
      okSnap.error === null &&
      progressLog.some((p) => p?.percent === null && p?.stageLabel === 'Indeterminate warm-up') &&
      progressLog.some((p) => p?.percent === 50 && p?.completed === 1 && p?.total === 2) &&
      cleanupOrder.join(',') === 'second,first',
    'Group 1.0 TaskLifecycle: reports real determinate/indeterminate progress and runs LIFO cleanups on success'
  );

  let cancelCleanupRan = false;
  const cancelHandle = runManagedFileTask(async (ctx) => {
    ctx.registerCleanup(() => {
      cancelCleanupRan = true;
    });
    ctx.reportProgress(1, 5, 'Starting loop');
    await new Promise((resolve) => setTimeout(resolve, 25));
    throwIfAborted(ctx.signal, 'Step 2');
    return 'never';
  });
  cancelHandle.cancel();
  const cancelSnap = await cancelHandle.promise;
  check(
    cancelSnap.phase === 'cancelled' &&
      cancelSnap.error?.code === 'CANCELLED' &&
      cancelSnap.result === null &&
      cancelCleanupRan,
    'Group 1.0 TaskLifecycle: AbortController cancellation transitions cleanly to cancelled and runs cleanup'
  );

  let failCleanupRan = false;
  const failHandle = runManagedFileTask(async (ctx) => {
    ctx.registerCleanup(() => {
      failCleanupRan = true;
    });
    throw new Error('PasswordException: Document is encrypted');
  });
  const failSnap = await failHandle.promise;
  check(
    failSnap.phase === 'failed' &&
      failSnap.error?.code === 'ENCRYPTED_FILE' &&
      failCleanupRan &&
      normalizeUnknownFileError(new Error('Out of memory during allocation')).code === 'MEMORY_LIMIT' &&
      normalizeUnknownFileError(new Error('WinAnsi cannot encode glyph')).code === 'FONT_ENCODING_ERROR' &&
      normalizeUnknownFileError(new Error('Invalid PDF structure')).code === 'CORRUPT_INPUT' &&
      normalizeUnknownFileError(new Error('QuotaExceededError: storage full')).code === 'STORAGE_QUOTA' &&
      normalizeUnknownFileError(new UvoraFileError(createStructuredFileError('ZIP_SLIP_BLOCKED', 'bad path'))).code === 'ZIP_SLIP_BLOCKED',
    'Group 1.0 TaskLifecycle: normalizes errors into typed FileErrorCode taxonomy and runs cleanup on failure'
  );

  // 11D. Shared Export Service, ZIP Bundling & ObjectUrlRegistry
  const summaryShrink = computeExportSummary({
    fileName: 'clean.pdf',
    outputBytes: 600,
    sourceBytes: 1000,
    lossyNotice: 'Rasterized at 144 DPI.',
  });
  const summaryGrow = computeExportSummary({
    fileName: 'expanded.zip',
    outputBytes: 1500,
    sourceBytes: 1000,
  });
  check(
    SAFE_MOBILE_REVOKE_DELAY_MS === 10_000 &&
      summaryShrink.byteDelta === -400 &&
      summaryShrink.percentDelta === -40 &&
      summaryShrink.signedDeltaLabel === '-40%' &&
      summaryShrink.lossyNotice === 'Rasterized at 144 DPI.' &&
      summaryGrow.signedDeltaLabel === '+50%' &&
      sanitizeDownloadFilename('  my:bad/report?.PDF  ') === 'my-bad-report.pdf' &&
      sanitizeZipEntryName('../../C:\\secret\\../notes.txt') === 'secret/notes.txt',
    'Group 1.0 ExportService: computes size deltas, enforces 10s mobile revoke delay, and sanitizes filenames/paths'
  );

  const deduped = deduplicateEntryNames([
    'notes.txt',
    'NOTES.TXT',
    'notes.txt',
    'pages/p1.png',
    'pages/p1.png',
  ]);
  check(
    deduped[0] === 'notes.txt' &&
      deduped[1] === 'NOTES (2).txt' &&
      deduped[2] === 'notes (3).txt' &&
      deduped[3] === 'pages/p1.png' &&
      deduped[4] === 'pages/p1 (2).png',
    'Group 1.0 ExportService: deduplicates ZIP entry names case-insensitively with suffixes'
  );

  let fakeUrlSeq = 0;
  const revokedUrls: string[] = [];
  const testUrlRegistry = new ObjectUrlRegistry({
    createObjectURL: () => `blob:test-${++fakeUrlSeq}`,
    revokeObjectURL: (u) => {
      revokedUrls.push(u);
    },
  });
  const u1 = testUrlRegistry.create(new Blob(['a']));
  const u2 = testUrlRegistry.create(new Blob(['b']));
  check(testUrlRegistry.size === 2 && testUrlRegistry.has(u1), 'Group 1.0 ObjectUrlRegistry: tracks created blob URLs');
  testUrlRegistry.revoke(u1);
  const releasedAllCount = testUrlRegistry.revokeAll();
  check(
    testUrlRegistry.size === 0 &&
      releasedAllCount === 1 &&
      revokedUrls.includes(u1) &&
      revokedUrls.includes(u2),
    'Group 1.0 ObjectUrlRegistry: revokes individual and remaining blob URLs deterministically'
  );

  const zipProgressSteps: number[] = [];
  const builtZip = await buildMultiFileZip(
    [
      { name: 'doc.txt', data: 'First file' },
      { name: 'doc.txt', data: 'Second file' },
      { name: '../nested/data.json', data: '{"ok":true}' },
    ],
    {
      archiveFileName: 'export-pack.zip',
      onProgress: (completed) => zipProgressSteps.push(completed),
    }
  );
  const inspectedZip = await JSZip.loadAsync(builtZip.bytes);
  check(
    builtZip.entryCount === 3 &&
      builtZip.entryNames.includes('doc.txt') &&
      builtZip.entryNames.includes('doc (2).txt') &&
      builtZip.entryNames.includes('nested/data.json') &&
      (await inspectedZip.file('doc (2).txt')?.async('string')) === 'Second file' &&
      zipProgressSteps.length >= 3,
    'Group 1.0 ExportService: buildMultiFileZip produces valid deduplicated, zip-slip-safe archive with real progress'
  );

  const abortedZipCtrl = new AbortController();
  abortedZipCtrl.abort();
  let zipCancelCode = '';
  try {
    await buildMultiFileZip([{ name: 'a.txt', data: 'x' }], { signal: abortedZipCtrl.signal });
  } catch (err) {
    zipCancelCode = normalizeUnknownFileError(err).code;
  }
  check(
    zipCancelCode === 'CANCELLED',
    'Group 1.0 ExportService: buildMultiFileZip honors AbortSignal cancellation'
  );

  // 11E. Shared File Intake Service & FileSessionStore
  const makeTestFile = (
    name: string,
    content: Uint8Array | string,
    type = ''
  ): IntakeFileLike => {
    const rawBytes = typeof content === 'string' ? enc.encode(content) : content;
    const blob = new Blob(
      [rawBytes.buffer.slice(rawBytes.byteOffset, rawBytes.byteOffset + rawBytes.byteLength) as ArrayBuffer],
      { type }
    );
    return Object.assign(blob, { name, lastModified: 1_700_000_000_000 });
  };

  const pdfViewerPolicy = getFileProductCapability('file-pdf-viewer').buildIntakePolicy('mobile');
  const validPdfFile = makeTestFile('manual.pdf', '%PDF-1.7\n%valid', 'application/pdf');
  const emptyPdfFile = makeTestFile('empty.pdf', '', 'application/pdf');
  const spoofExePdfFile = makeTestFile('invoice.pdf', peSig, 'application/pdf');
  const spoofHtmlPdfFile = makeTestFile(
    'receipt.pdf',
    '<!DOCTYPE html><html><body>Error 403</body></html>',
    'application/pdf'
  );
  const legacyDocFile = makeTestFile('old.doc', ole2Sig, 'application/msword');

  // Oversized mock file whose bytes MUST NOT be read when rejected by preflight size guard
  let oversizedReadAttempted = false;
  const fakeHugePdf = {
    name: 'massive.pdf',
    size: pdfViewerPolicy.maxSingleFileBytes + 1024,
    type: 'application/pdf',
    lastModified: Date.now(),
    slice: () => {
      oversizedReadAttempted = true;
      throw new Error('Should not slice oversized file');
    },
    arrayBuffer: async () => {
      oversizedReadAttempted = true;
      throw new Error('Should not read oversized file');
    },
    bytes: async () => new Uint8Array(),
    stream: () => new ReadableStream(),
    text: async () => '',
  } as unknown as IntakeFileLike;

  const intakeValid = await ingestBrowserFiles([validPdfFile], pdfViewerPolicy, {
    limits: mobileLimits,
  });
  const intakeRejects = await ingestBrowserFiles(
    [emptyPdfFile, fakeHugePdf, spoofExePdfFile, spoofHtmlPdfFile, legacyDocFile],
    { ...pdfViewerPolicy, maxFiles: 10 },
    { limits: mobileLimits }
  );
  check(
    intakeValid.accepted.length === 1 &&
      intakeValid.rejected.length === 0 &&
      intakeValid.accepted[0].inspection.detectedFormat === 'pdf' &&
      !oversizedReadAttempted &&
      intakeRejects.accepted.length === 0 &&
      intakeRejects.rejected.map((r) => r.error.code).join(',') ===
        'EMPTY_FILE,SIZE_EXCEEDED,BLOCKED_EXECUTABLE_SIGNATURE,FORMAT_MISMATCH,UNSUPPORTED_FORMAT',
    'Group 1.0 FileIntake: validates magic bytes and rejects empty, oversized (pre-read), executable, spoofed, and legacy OLE2 files'
  );

  // Batch count & cumulative memory ceiling guard + soft warning
  const batchOverflow = await ingestBrowserFiles(
    [validPdfFile, validPdfFile],
    { ...pdfViewerPolicy, maxFiles: 1 },
    { limits: mobileLimits }
  );
  const softWarnPolicy = { ...pdfViewerPolicy, softWarningBytes: 4 };
  const softWarnRes = await ingestBrowserFiles([validPdfFile], softWarnPolicy, {
    limits: mobileLimits,
  });
  const inspectorPolicy = getFileProductCapability('file-inspector-hash').buildIntakePolicy('mobile');
  const inspectorRes = await ingestBrowserFiles(
    [emptyPdfFile, spoofExePdfFile],
    inspectorPolicy,
    { limits: mobileLimits }
  );
  check(
    batchOverflow.accepted.length === 1 &&
      batchOverflow.rejected.length === 1 &&
      batchOverflow.rejected[0].error.code === 'BATCH_LIMIT_EXCEEDED' &&
      softWarnRes.accepted.length === 1 &&
      softWarnRes.warnings.some((w) => w.code === 'LARGE_FILE_SOFT_WARNING') &&
      inspectorRes.accepted.length === 2 &&
      inspectorRes.warnings.some((w) => w.code === 'EXTENSION_MISMATCH_ADVISORY'),
    'Group 1.0 FileIntake: enforces batch caps, emits soft memory warnings, and allows arbitrary/empty files in Inspector mode'
  );

  // Mid-batch intake cancellation
  const intakeCancelCtrl = new AbortController();
  intakeCancelCtrl.abort();
  let intakeCancelCode = '';
  try {
    await ingestBrowserFiles([validPdfFile], pdfViewerPolicy, {
      signal: intakeCancelCtrl.signal,
    });
  } catch (err) {
    intakeCancelCode = normalizeUnknownFileError(err).code;
  }
  check(
    intakeCancelCode === 'CANCELLED',
    'Group 1.0 FileIntake: honors AbortSignal cancellation cleanly'
  );

  // FileSessionStore tracking & deterministic cleanup
  const storeRevoked: string[] = [];
  let storeUrlSeq = 0;
  const sessionStore = new FileSessionStore(
    new ObjectUrlRegistry({
      createObjectURL: () => `blob:session-${++storeUrlSeq}`,
      revokeObjectURL: (u) => {
        storeRevoked.push(u);
      },
    })
  );
  const recA = intakeValid.accepted[0];
  sessionStore.add(recA);
  const recAUrl = sessionStore.getOrCreateObjectUrl(recA.id);
  const recAUrlCached = sessionStore.getOrCreateObjectUrl(recA.id);
  check(
    sessionStore.count() === 1 &&
      sessionStore.totalBytes() === recA.sizeBytes &&
      recAUrl !== null &&
      recAUrl === recAUrlCached &&
      sessionStore.activeObjectUrlCount === 1,
    'Group 1.0 FileSessionStore: stores ingested records and caches bound blob URLs'
  );
  sessionStore.release(recA.id);
  check(
    sessionStore.count() === 0 &&
      sessionStore.totalBytes() === 0 &&
      sessionStore.activeObjectUrlCount === 0 &&
      storeRevoked.includes(recAUrl!),
    'Group 1.0 FileSessionStore: release(id) clears memory record and revokes bound blob URL'
  );
  sessionStore.addMany(inspectorRes.accepted);
  sessionStore.getOrCreateObjectUrl(inspectorRes.accepted[0].id);
  sessionStore.releaseAll();
  check(
    sessionStore.count() === 0 && sessionStore.activeObjectUrlCount === 0,
    'Group 1.0 FileSessionStore: releaseAll() deterministically clears all records and blob URLs'
  );

  // 11F. Capability Registry Integrity for all 17 active UVORA V1.0 File Studio tools
  const expectedV1Ids = [
    'file-text-viewer',
    'file-doc-reader-convert',
    'file-text-utilities',
    'file-csv-tsv-viewer',
    'file-table-studio',
    'file-pdf-viewer',
    'file-pdf-organizer',
    'file-pdf-markup',
    'file-pdf-convert',
    'file-image-inspector',
    'file-image-converter',
    'file-archive-inspector',
    'file-inspector-hash',
    'file-text-compare',
    'file-json-formatter',
    'file-xml-formatter',
    'file-base64-utility',
  ] as const;
  const uniqueRoutes = new Set(FILE_STUDIO_PRODUCT_LIST.map((p) => p.routePath));
  check(
    FILE_STUDIO_PRODUCT_LIST.length === 17 &&
      ACTIVE_FILE_STUDIO_PRODUCTS.length === 17 &&
      FILE_STUDIO_CATEGORIES.length === 8 &&
      MULTI_FILE_WORKFLOWS.length === 5 &&
      expectedV1Ids.every((id) => Boolean(FILE_STUDIO_CAPABILITY_REGISTRY[id])) &&
      uniqueRoutes.size === 17 &&
      FILE_STUDIO_PRODUCT_LIST.every(
        (p) =>
          p.parentCategoryId === 'cat-files' &&
          p.processingMode === 'browser-local' &&
          p.implementationStatus === 'active' &&
          p.routePath.startsWith('/spaces/tools/') &&
          p.knownLimitations.length > 0 &&
          p.buildIntakePolicy('mobile').maxSingleFileBytes <=
            p.buildIntakePolicy('desktop').maxSingleFileBytes
      ) &&
      getFileProductsByGroup('1.1').length === 2 &&
      getFileProductsByGroup('1.2').length === 2 &&
      getFileProductsByGroup('1.3').length === 2 &&
      getFileProductsByGroup('1.4').length === 11 &&
      getFileProductsByCategory('sub-files-docs').length === 3 &&
      getFileProductsByCategory('sub-files-tables').length === 2 &&
      getFileProductsByCategory('sub-files-pdf').length === 4 &&
      getFileProductsByCategory('sub-files-images').length === 2 &&
      getFileProductsByCategory('sub-files-archive').length === 1 &&
      getFileProductsByCategory('sub-files-inspect').length === 2 &&
      getFileProductsByCategory('sub-files-structured').length === 3 &&
      getFileProductsForFormat('pdf').length >= 4 &&
      getRelatedFileProducts('file-pdf-viewer', 3).length === 3,
    'UVORA V1.0 CapabilityRegistry: all 17 active browser-local tools across 8 categories and 5 workflows registered with unique routes and device-tiered policies'
  );

  // ---------------------------------------------------------------------------
  // 12. GROUP 1.1 — FILE TYPE & CHECKSUM INSPECTOR + ZIP ARCHIVE STUDIO
  // ---------------------------------------------------------------------------

  // 12A. File Inspector: Independent NIST FIPS-180-4 SHA-256 & SHA-512 Test Vectors
  const emptyBlob = new Blob([], { type: 'application/octet-stream' });
  const emptyDigests = await computeFileDigests(emptyBlob, ['SHA-256', 'SHA-512']);
  check(
    emptyDigests['SHA-256']?.hex ===
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' &&
      emptyDigests['SHA-512']?.hex ===
        'cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc83f4a921d36ce9ce47d0d13c5d85f2b0ff8318d2877eec2f63b931bd47417a81a538327af927da3e',
    'Group 1.1 FileInspector: 0-byte empty file matches exact NIST SHA-256 and SHA-512 vectors'
  );

  const abcBlob = new Blob([enc.encode('abc')], { type: 'text/plain' });
  const abcDigests = await computeFileDigests(abcBlob, ['SHA-256', 'SHA-512', 'SHA-384', 'SHA-1']);
  check(
    abcDigests['SHA-256']?.hex ===
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad' &&
      abcDigests['SHA-512']?.hex ===
        'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f' &&
      abcDigests['SHA-1']?.isLegacy === true &&
      abcDigests['SHA-256']?.isLegacy === false,
    'Group 1.1 FileInspector: "abc" matches exact NIST FIPS-180-4 SHA-256 & SHA-512 vectors and flags SHA-1 as legacy'
  );

  const uvoraBlob = new Blob([enc.encode('uvora')], { type: 'text/plain' });
  const uvoraFileDigests = await computeFileDigests(uvoraBlob, ['SHA-256']);
  const uvoraToolDigest = await computeShaDigest('uvora', 'SHA-256');
  check(
    uvoraToolDigest.ok && uvoraFileDigests['SHA-256']?.hex === uvoraToolDigest.output,
    'Group 1.1 FileInspector: "uvora" file digest matches existing computeShaDigest identically'
  );

  // Zero unnecessary memory duplication: single arrayBuffer() read across 4 hash algorithms
  let bufferReadCount = 0;
  const singleReadPayload = enc.encode('UVORA single-read memory efficiency payload').buffer;
  const spyBlob = {
    size: singleReadPayload.byteLength,
    type: 'text/plain',
    arrayBuffer: async () => {
      bufferReadCount += 1;
      return singleReadPayload;
    },
  } as unknown as Blob;
  const multiAlgoDigests = await computeFileDigests(spyBlob, [
    'SHA-256',
    'SHA-512',
    'SHA-384',
    'SHA-1',
  ]);
  check(
    bufferReadCount === 1 &&
      Boolean(multiAlgoDigests['SHA-256']?.hex) &&
      Boolean(multiAlgoDigests['SHA-512']?.hex) &&
      Boolean(multiAlgoDigests['SHA-384']?.hex) &&
      Boolean(multiAlgoDigests['SHA-1']?.hex),
    'Group 1.1 FileInspector: reads file ArrayBuffer exactly once across all 4 hash algorithms (no memory duplication)'
  );

  // Misleading extensions & MIME mismatch detection
  const pdfAsTxtInspection = inspectMagicBytesSync(enc.encode('%PDF-1.7\n1 0 obj'), 'fake.txt');
  const pdfAsTxtDisc = analyzeFileDiscrepancies('fake.txt', 'text/plain', pdfAsTxtInspection);
  const pngWrongMimeInspection = inspectMagicBytesSync(pngSig, 'photo.png');
  const pngWrongMimeDisc = analyzeFileDiscrepancies('photo.png', 'image/jpeg', pngWrongMimeInspection);
  const exeAsPdfInspection = inspectMagicBytesSync(peSig, 'invoice.pdf');
  const exeAsPdfDisc = analyzeFileDiscrepancies('invoice.pdf', 'application/pdf', exeAsPdfInspection);
  check(
    pdfAsTxtDisc.declaredExtensionLabel === '.txt' &&
      pdfAsTxtDisc.detectedTypeLabel === 'PDF Document' &&
      pdfAsTxtDisc.hasExtensionMismatch &&
      pdfAsTxtDisc.hasMimeMismatch &&
      !pngWrongMimeDisc.hasExtensionMismatch &&
      pngWrongMimeDisc.hasMimeMismatch &&
      exeAsPdfDisc.severity === 'danger' &&
      exeAsPdfDisc.hasExtensionMismatch &&
      exeAsPdfDisc.hasMimeMismatch,
    'Group 1.1 FileInspector: clearly separates filename extension, browser MIME hint, and detected magic-byte type'
  );

  // Expected checksum comparison + 2-file comparison + receipt builders + safe ASCII
  const upperPaddedSha256 = `  ${abcDigests['SHA-256']!.hex.toUpperCase()} \n`;
  const flippedSha256 = `${abcDigests['SHA-256']!.hex.slice(0, -1)}0`;
  const cmpMatch = compareExpectedChecksum(upperPaddedSha256, abcDigests);
  const cmpMismatch = compareExpectedChecksum(flippedSha256, abcDigests);
  const cmpInvalid = compareExpectedChecksum('not-a-valid-hex-hash!!', abcDigests);
  const twoSame = compareTwoFileDigests(
    { fileName: 'a.txt', sizeBytes: 3, digests: abcDigests },
    { fileName: 'b.txt', sizeBytes: 3, digests: abcDigests }
  );
  const twoDiff = compareTwoFileDigests(
    { fileName: 'a.txt', sizeBytes: 3, digests: abcDigests },
    { fileName: 'empty.txt', sizeBytes: 0, digests: emptyDigests }
  );
  check(
    cmpMatch.status === 'match' &&
      cmpMatch.matchedAlgorithm === 'SHA-256' &&
      cmpMismatch.status === 'mismatch' &&
      cmpInvalid.status === 'invalid-format' &&
      twoSame.comparable &&
      twoSame.identical &&
      twoDiff.comparable &&
      !twoDiff.identical,
    'Group 1.1 FileInspector: expected checksum normalizer and 2-file hash comparison work accurately'
  );

  // Oversized & unsupported binary intake in File Inspector
  const inspectorMobilePolicy = getFileProductCapability('file-inspector-hash').buildIntakePolicy('mobile');
  const unknownBinaryFile = makeTestFile(
    'mystery.dat',
    new Uint8Array([0xde, 0xad, 0xbe, 0xef, 0x00, 0x01, 0x02]),
    'application/octet-stream'
  );
  const hugeInspectorMock = {
    name: 'huge.iso',
    size: inspectorMobilePolicy.maxSingleFileBytes + 1024,
    type: 'application/octet-stream',
    slice: () => {
      throw new Error('Should not slice oversized inspector file');
    },
    arrayBuffer: async () => {
      throw new Error('Should not read oversized inspector file');
    },
  } as unknown as IntakeFileLike;
  const inspectorBatch = await ingestBrowserFiles(
    [unknownBinaryFile, emptyPdfFile, hugeInspectorMock],
    inspectorMobilePolicy,
    { limits: mobileLimits }
  );
  check(
    inspectorBatch.accepted.length === 2 &&
      inspectorBatch.accepted[0].inspection.detectedFormat === 'unknown-binary' &&
      inspectorBatch.rejected.length === 1 &&
      inspectorBatch.rejected[0].error.code === 'SIZE_EXCEEDED',
    'Group 1.1 FileInspector: accepts unknown binary & empty files passively while rejecting >mobile limit pre-read'
  );

  // Receipt TXT + JSON + safe ASCII + sample generator + cancellation cleanup
  const sampleInspectorFile = createSampleInspectorFile();
  const sampleInspectorIntake = await ingestBrowserFiles([sampleInspectorFile], inspectorMobilePolicy, {
    limits: mobileLimits,
  });
  const sampleInspectorRec = sampleInspectorIntake.accepted[0];
  const sampleInspectorDigests = await computeFileDigests(sampleInspectorRec.file, ['SHA-256']);
  const sampleDisc = analyzeFileDiscrepancies(
    sampleInspectorRec.originalName,
    sampleInspectorRec.file.type,
    sampleInspectorRec.inspection
  );
  const receiptTxt = buildInspectionReceiptText(sampleInspectorRec, sampleDisc, sampleInspectorDigests, cmpMatch);
  const receiptJson = JSON.parse(
    buildInspectionReceiptJson(sampleInspectorRec, sampleDisc, sampleInspectorDigests, cmpMatch)
  );
  check(
    receiptTxt.includes('SHA-256:') &&
      receiptTxt.includes('not an antivirus') &&
      receiptJson.schema === 'uvora.file-inspection-receipt.v1' &&
      receiptJson.digests['SHA-256'].hex === sampleInspectorDigests['SHA-256']?.hex &&
      formatHexToSafeAscii('4D 5A 00 41') === 'MZ.A',
    'Group 1.1 FileInspector: builds structured TXT/JSON verification receipts and safe printable ASCII previews'
  );

  let hashCancelCleanupRan = false;
  const hashCancelHandle = runManagedFileTask(async (ctx) => {
    ctx.registerCleanup(() => {
      hashCancelCleanupRan = true;
    });
    await new Promise((r) => setTimeout(r, 20));
    return computeFileDigests(abcBlob, ['SHA-256', 'SHA-512'], { signal: ctx.signal });
  });
  hashCancelHandle.cancel();
  const hashCancelSnap = await hashCancelHandle.promise;
  check(
    hashCancelSnap.phase === 'cancelled' &&
      hashCancelSnap.error?.code === 'CANCELLED' &&
      hashCancelCleanupRan,
    'Group 1.1 FileInspector: task cancellation aborts hashing cleanly and runs resource cleanup'
  );

  // 12B. ZIP Archive Inspector & Builder
  // 1) Create archive with nested dirs + duplicate filenames + binary PNG, then reopen & verify byte-for-byte
  const createProgress: number[] = [];
  const createdArchive = await createZipArchive(
    [
      { name: 'docs/readme.txt', data: 'First readme content' },
      { name: 'docs/readme.txt', data: 'Second duplicate readme content' },
      { name: 'data/config.json', data: '{"studio":"uvora","group":"1.1"}' },
      { name: 'assets/pixel.png', data: pngSig },
    ],
    {
      archiveFileName: 'roundtrip-pack',
      preset: 'balanced',
      limits: mobileLimits,
      onProgress: (completed) => createProgress.push(completed),
    }
  );
  const reopenedInspection = await inspectZipArchive(
    createdArchive.blob,
    createdArchive.summary.fileName,
    { limits: mobileLimits }
  );
  const extractedDup = await extractZipEntrySafely(createdArchive.blob, 'docs/readme (2).txt', {
    limits: mobileLimits,
  });
  const extractedPng = await extractZipEntrySafely(createdArchive.blob, 'assets/pixel.png', {
    limits: mobileLimits,
  });
  check(
    createdArchive.summary.fileName === 'roundtrip-pack.zip' &&
      createProgress.length >= 4 &&
      reopenedInspection.fileCount === 4 &&
      reopenedInspection.unsafeEntryCount === 0 &&
      new TextDecoder().decode(extractedDup.bytes) === 'Second duplicate readme content' &&
      extractedDup.safeDownloadName === 'readme-(2).txt' &&
      !extractedDup.safeDownloadName.includes('/') &&
      !extractedDup.safeDownloadName.includes('..') &&
      extractedPng.bytes.length === pngSig.length &&
      extractedPng.bytes.every((b, idx) => b === pngSig[idx]),
    'Group 1.1 ZipArchive: roundtrips nested directories, duplicate filenames, and binary files byte-identically'
  );

  // 2) Valid empty ZIP (0 entries)
  const emptyZipBytes = await new JSZip().generateAsync({ type: 'uint8array' });
  const emptyZipBlob = new Blob(
    [emptyZipBytes.buffer.slice(emptyZipBytes.byteOffset, emptyZipBytes.byteOffset + emptyZipBytes.byteLength) as ArrayBuffer],
    { type: 'application/zip' }
  );
  const emptyZipInspection = await inspectZipArchive(emptyZipBlob, 'empty.zip', {
    limits: mobileLimits,
  });
  check(
    emptyZipInspection.isEmptyArchive &&
      emptyZipInspection.fileCount === 0 &&
      emptyZipInspection.entries.length === 0,
    'Group 1.1 ZipArchive: handles valid 0-entry empty ZIP archives gracefully'
  );

  // 3) Malformed, truncated, and 0-byte archives
  const truncatedZipBlob = new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x99])], {
    type: 'application/zip',
  });
  let malformedCode = '';
  try {
    await inspectZipArchive(truncatedZipBlob, 'broken.zip', { limits: mobileLimits });
  } catch (err) {
    malformedCode = normalizeUnknownFileError(err).code;
  }
  let zeroZipCode = '';
  try {
    await inspectZipArchive(emptyBlob, 'zero.zip', { limits: mobileLimits });
  } catch (err) {
    zeroZipCode = normalizeUnknownFileError(err).code;
  }
  check(
    malformedCode === 'CORRUPT_INPUT' && zeroZipCode === 'EMPTY_FILE',
    'Group 1.1 ZipArchive: rejects malformed/truncated archives (CORRUPT_INPUT) and 0-byte files (EMPTY_FILE)'
  );

  // 4) Zip-slip traversal blocking & passive non-executing extraction
  const hostileZip = new JSZip();
  hostileZip.file('../../evil.txt', 'escape attempt');
  hostileZip.file('/etc/passwd', 'root:x:0:0');
  hostileZip.file('safe/notes.txt', 'clean plain text');
  hostileZip.file('web/page.html', '<html><script>alert(1)</script></html>');
  hostileZip.file('bin/prog.exe', peSig);
  const hostileZipBytes = await hostileZip.generateAsync({ type: 'uint8array' });
  const hostileZipBlob = new Blob(
    [hostileZipBytes.buffer.slice(hostileZipBytes.byteOffset, hostileZipBytes.byteOffset + hostileZipBytes.byteLength) as ArrayBuffer],
    { type: 'application/zip' }
  );
  const hostileInspection = await inspectZipArchive(hostileZipBlob, 'hostile.zip', {
    limits: mobileLimits,
  });
  let slipBlockCode1 = '';
  let slipBlockCode2 = '';
  let slipBlockCodeNormalized = '';
  try {
    await extractZipEntrySafely(hostileZipBlob, '../../evil.txt', { limits: mobileLimits });
  } catch (err) {
    slipBlockCode1 = normalizeUnknownFileError(err).code;
  }
  try {
    await extractZipEntrySafely(hostileZipBlob, '/etc/passwd', { limits: mobileLimits });
  } catch (err) {
    slipBlockCode2 = normalizeUnknownFileError(err).code;
  }
  try {
    await extractZipEntrySafely(hostileZipBlob, 'evil.txt', { limits: mobileLimits });
  } catch (err) {
    slipBlockCodeNormalized = normalizeUnknownFileError(err).code;
  }
  const safeExtractedHtml = await extractZipEntrySafely(hostileZipBlob, 'web/page.html', {
    limits: mobileLimits,
  });
  const safeExtractedExe = await extractZipEntrySafely(hostileZipBlob, 'bin/prog.exe', {
    limits: mobileLimits,
  });
  let htmlPreviewBlockedCode = '';
  try {
    await previewSafeZipTextEntry(hostileZipBlob, 'web/page.html');
  } catch (err) {
    htmlPreviewBlockedCode = normalizeUnknownFileError(err).code;
  }
  const safeTxtPreview = await previewSafeZipTextEntry(hostileZipBlob, 'safe/notes.txt');
  check(
    hostileInspection.unsafeEntryCount >= 2 &&
      hostileInspection.entries.some((e) => e.path === '../../evil.txt' && !e.isSafePath) &&
      hostileInspection.entries.some((e) => e.path === '/etc/passwd' && !e.isSafePath) &&
      slipBlockCode1 === 'ZIP_SLIP_BLOCKED' &&
      slipBlockCode2 === 'ZIP_SLIP_BLOCKED' &&
      slipBlockCodeNormalized === 'ZIP_SLIP_BLOCKED' &&
      safeExtractedHtml.safeDownloadName === 'page.html' &&
      safeExtractedHtml.blob.type === 'application/octet-stream' &&
      safeExtractedExe.blob.type === 'application/octet-stream' &&
      safeExtractedExe.isExecutable &&
      htmlPreviewBlockedCode === 'UNSUPPORTED_FORMAT' &&
      safeTxtPreview.text === 'clean plain text',
    'Group 1.1 ZipArchive: blocks zip-slip extraction (including normalized keys), neutralizes active HTML/EXE MIME, and restricts text preview safely'
  );

  // 5) Suspicious compression ratio (>100x), uncompressed-size cap & mobile memory constraints
  const highlyCompressible = new Uint8Array(2 * 1024 * 1024); // 2 MB of zeroes compresses >500x!
  const ratioZip = new JSZip();
  ratioZip.file('zeros.bin', highlyCompressible);
  const ratioZipBytes = await ratioZip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });
  const ratioZipBlob = new Blob(
    [ratioZipBytes.buffer.slice(ratioZipBytes.byteOffset, ratioZipBytes.byteOffset + ratioZipBytes.byteLength) as ArrayBuffer],
    { type: 'application/zip' }
  );
  const ratioInspection = await inspectZipArchive(ratioZipBlob, 'high-ratio.zip', {
    limits: mobileLimits,
  });
  let tightCapInspectCode = '';
  try {
    await inspectZipArchive(ratioZipBlob, 'high-ratio.zip', {
      limits: { ...mobileLimits, maxZipUncompressedBytes: 512 * 1024 },
    });
  } catch (err) {
    tightCapInspectCode = normalizeUnknownFileError(err).code;
  }
  let tightCapExtractCode = '';
  try {
    await extractZipEntrySafely(ratioZipBlob, 'zeros.bin', {
      maxExtractBytes: 64 * 1024,
    });
  } catch (err) {
    tightCapExtractCode = normalizeUnknownFileError(err).code;
  }
  // Create-mode file count & mobile batch memory limits
  const tooManyCreateEntries = Array.from({ length: MAX_ZIP_CREATE_FILES + 1 }, (_, i) => ({
    name: `item-${i}.txt`,
    data: 'a',
  }));
  let createCountLimitCode = '';
  try {
    await createZipArchive(tooManyCreateEntries, { archiveFileName: 'too-many.zip', limits: mobileLimits });
  } catch (err) {
    createCountLimitCode = normalizeUnknownFileError(err).code;
  }
  let createBatchByteLimitCode = '';
  try {
    await createZipArchive([{ name: 'big.bin', data: new Uint8Array(2048) }], {
      archiveFileName: 'over-budget.zip',
      limits: { ...mobileLimits, totalBatchLimitBytes: 1024 },
    });
  } catch (err) {
    createBatchByteLimitCode = normalizeUnknownFileError(err).code;
  }
  check(
    ratioInspection.suspiciousRatioWarning &&
      tightCapInspectCode === 'ZIP_BOMB_GUARD' &&
      tightCapExtractCode === 'ZIP_BOMB_GUARD' &&
      createCountLimitCode === 'BATCH_LIMIT_EXCEEDED' &&
      createBatchByteLimitCode === 'BATCH_LIMIT_EXCEEDED',
    'Group 1.1 ZipArchive: detects >100x suspicious ratios and enforces uncompressed, entry-count, and mobile batch ceilings'
  );

  // 6) Cancellation & Sample Demo ZIP
  const zipInspectAbort = new AbortController();
  zipInspectAbort.abort();
  let zipInspectCancelCode = '';
  try {
    await inspectZipArchive(createdArchive.blob, 'roundtrip-pack.zip', {
      signal: zipInspectAbort.signal,
    });
  } catch (err) {
    zipInspectCancelCode = normalizeUnknownFileError(err).code;
  }
  const sampleZipFile = await createSampleDemoZip();
  const sampleZipInspected = await inspectZipArchive(sampleZipFile, sampleZipFile.name, {
    limits: mobileLimits,
  });
  check(
    zipInspectCancelCode === 'CANCELLED' &&
      sampleZipInspected.fileCount === 3 &&
      sampleZipInspected.unsafeEntryCount === 0,
    'Group 1.1 ZipArchive: honors AbortSignal cancellation and builds a clean 3-file sample ZIP'
  );

  // 12C. Group 1.1 Independent Audit Hardening Regression Suite
  // 1) Independent NIST FIPS-180-4 vectors for ALL 4 algorithms (including SHA-384 & SHA-1 on "" and "abc")
  const emptyAll4 = await computeFileDigests(emptyBlob, ['SHA-256', 'SHA-512', 'SHA-384', 'SHA-1']);
  check(
    emptyAll4['SHA-384']?.hex ===
      '38b060a751ac96384cd9327eb1b1e36a21fdb71114be07434c0cc7bf63f6e1da274edebfe76f65fbd51ad2f14898b95b' &&
      emptyAll4['SHA-1']?.hex === 'da39a3ee5e6b4b0d3255bfef95601890afd80709' &&
      abcDigests['SHA-384']?.hex ===
        'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7' &&
      abcDigests['SHA-1']?.hex === 'a9993e364706816aba3e25717850c26c9cd0d89d',
    'Group 1.1 Audit: "" and "abc" match exact NIST FIPS-180-4 vectors for SHA-384 and SHA-1'
  );

  // 2) Corrupted payload byte (bit-rot) inside a structurally valid ZIP must fail CRC-32 check with CORRUPT_INPUT
  const crcBaseZip = new JSZip();
  crcBaseZip.file('hello.txt', 'hello integrity world', { compression: 'STORE' });
  const crcCorruptBytes = new Uint8Array(await crcBaseZip.generateAsync({ type: 'uint8array' }));
  // Local File Header is 30 bytes + 9 bytes filename ('hello.txt') => payload starts at offset 39; flip a payload byte
  crcCorruptBytes[39] ^= 0xff;
  const crcCorruptBlob = new Blob([crcCorruptBytes], { type: 'application/zip' });
  let crcRejectCode = '';
  try {
    await extractZipEntrySafely(crcCorruptBlob, 'hello.txt', { limits: mobileLimits });
  } catch (err) {
    crcRejectCode = normalizeUnknownFileError(err).code;
  }
  check(
    crcRejectCode === 'CORRUPT_INPUT',
    'Group 1.1 Audit: ZIP extraction verifies IEEE 802.3 CRC-32 per entry and rejects payload bit-rot with CORRUPT_INPUT'
  );

  // 3) Forged uncompressed-size header zip-bomb (declares 16 bytes for a 2 MB zero stream) must trip ZIP_BOMB_GUARD mid-stream
  const forgedBombBytes = new Uint8Array(ratioZipBytes);
  const forgedView = new DataView(forgedBombBytes.buffer);
  // Overwrite Local File Header uncompressed size (offset 22) to 16 bytes
  forgedView.setUint32(22, 16, true);
  // Find Central Directory Header signature 0x02014b50 and overwrite its uncompressed size (offset +24) to 16 bytes
  for (let i = 0; i <= forgedBombBytes.length - 46; i += 1) {
    if (forgedView.getUint32(i, true) === 0x02014b50) {
      forgedView.setUint32(i + 24, 16, true);
      break;
    }
  }
  const forgedBombBlob = new Blob([forgedBombBytes], { type: 'application/zip' });
  let forgedBombCode = '';
  try {
    await extractZipEntrySafely(forgedBombBlob, 'zeros.bin', {
      maxExtractBytes: 64 * 1024,
    });
  } catch (err) {
    forgedBombCode = normalizeUnknownFileError(err).code;
  }
  check(
    forgedBombCode === 'ZIP_BOMB_GUARD',
    'Group 1.1 Audit: forged uncompressed-size header zip-bomb is aborted mid-stream with ZIP_BOMB_GUARD'
  );

  // 4) Unicode filenames + nested ZIP inside ZIP (treated as opaque leaf, never recursively unpacked)
  const innerZip = new JSZip();
  innerZip.file('inner-secret.txt', 'nested payload');
  const innerZipBytes = await innerZip.generateAsync({ type: 'uint8array' });
  const outerZip = new JSZip();
  outerZip.file('日本語/café-🚀.txt', 'Unicode OK');
  outerZip.file('nested/inner.zip', innerZipBytes);
  const outerZipBytes = await outerZip.generateAsync({ type: 'uint8array' });
  const outerZipBlob = new Blob(
    [outerZipBytes.buffer.slice(outerZipBytes.byteOffset, outerZipBytes.byteOffset + outerZipBytes.byteLength) as ArrayBuffer],
    { type: 'application/zip' }
  );
  const outerInspection = await inspectZipArchive(outerZipBlob, 'unicode-nested.zip', {
    limits: mobileLimits,
  });
  const unicodeExtracted = await extractZipEntrySafely(outerZipBlob, '日本語/café-🚀.txt', {
    limits: mobileLimits,
  });
  check(
    outerInspection.fileCount === 2 &&
      outerInspection.unsafeEntryCount === 0 &&
      !outerInspection.entries.some((e) => e.path.includes('inner-secret.txt')) &&
      new TextDecoder().decode(unicodeExtracted.bytes) === 'Unicode OK' &&
      unicodeExtracted.safeDownloadName === 'café-🚀.txt',
    'Group 1.1 Audit: handles Unicode paths cleanly and keeps nested ZIP archives opaque (no recursive unpack)'
  );

  // 5) Hardened ZIP path validation: deep nesting (>32), oversized path (>512), encoded traversal, BiDi spoofing, and duplicate normalized paths
  const deepPath = `${Array.from({ length: 35 }, (_, i) => `d${i}`).join('/')}/leaf.txt`;
  const longPath = `${'a'.repeat(520)}.txt`;
  const bidiName = `invoice\u202Efdp.exe`;
  const dupCaseZip = new JSZip();
  dupCaseZip.file('docs/report.txt', 'lower');
  dupCaseZip.file('DOCS/REPORT.TXT', 'upper');
  const dupCaseBytes = await dupCaseZip.generateAsync({ type: 'uint8array' });
  const dupCaseBlob = new Blob(
    [dupCaseBytes.buffer.slice(dupCaseBytes.byteOffset, dupCaseBytes.byteOffset + dupCaseBytes.byteLength) as ArrayBuffer],
    { type: 'application/zip' }
  );
  const dupCaseInspection = await inspectZipArchive(dupCaseBlob, 'dup-case.zip', {
    limits: mobileLimits,
  });
  check(
    !validateZipEntryPath(deepPath).safe &&
      !validateZipEntryPath(longPath).safe &&
      !validateZipEntryPath('%2e%2e/evil.txt').safe &&
      !validateZipEntryPath('dir/..%2fescape.txt').safe &&
      !validateZipEntryPath(bidiName).safe &&
      !sanitizeDownloadFilename(bidiName).includes('\u202E') &&
      dupCaseInspection.duplicatePathCount === 2,
    'Group 1.1 Audit: blocks >32-level nesting, >512-char paths, encoded traversal, and BiDi spoofing; tracks duplicate normalized paths'
  );

  // ---------------------------------------------------------------------------
  // 13. GROUP 1.2 — PDF READER & TEXT EXTRACTOR + PDF ORGANIZER
  // ---------------------------------------------------------------------------

  // Helper: create a tiny valid 1x1 PNG buffer for image-only scanned PDF testing
  const tinyPngBase64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const tinyPngBytes = Uint8Array.from(Buffer.from(tinyPngBase64, 'base64'));

  // Helper: build a custom multi-page PDF with exact page labels, sizes, and initial rotations
  const makeCustomPdfBytes = async (
    specs: Array<{
      label?: string;
      width?: number;
      height?: number;
      rotation?: 0 | 90 | 180 | 270;
      embedImageOnly?: boolean;
    }>,
    meta?: { title?: string; author?: string }
  ): Promise<Uint8Array> => {
    const doc = await PDFDocument.create();
    if (meta?.title) doc.setTitle(meta.title);
    if (meta?.author) doc.setAuthor(meta.author);
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const embeddedPng = specs.some((s) => s.embedImageOnly)
      ? await doc.embedPng(tinyPngBytes)
      : null;

    for (const s of specs) {
      const page = doc.addPage([s.width ?? 595, s.height ?? 842]);
      if (s.rotation) {
        page.setRotation(degrees(s.rotation));
      }
      if (s.embedImageOnly && embeddedPng) {
        page.drawImage(embeddedPng, { x: 40, y: 40, width: 200, height: 200 });
      } else if (s.label) {
        page.drawText(s.label, { x: 48, y: 740, size: 16, font });
      }
    }
    return doc.save();
  };

  // Helper: minimal syntactically-valid encrypted PDF with exact xref byte offsets (/Encrypt dict)
  const syntheticEncryptedPdfBytes = (() => {
    const header = '%PDF-1.7\n';
    const obj1 = '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
    const obj2 = '2 0 obj\n<< /Type /Pages /Kids [] /Count 0 >>\nendobj\n';
    const obj3 =
      '3 0 obj\n<< /Filter /Standard /V 1 /R 2 /O (aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa) /U (bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb) /P -4 >>\nendobj\n';
    const off1 = header.length;
    const off2 = off1 + obj1.length;
    const off3 = off2 + obj2.length;
    const xrefOff = off3 + obj3.length;
    const pad = (n: number) => String(n).padStart(10, '0');
    const xref =
      `xref\n0 4\n0000000000 65535 f \n` +
      `${pad(off1)} 00000 n \n` +
      `${pad(off2)} 00000 n \n` +
      `${pad(off3)} 00000 n \n`;
    const trailer =
      `trailer\n<< /Size 4 /Root 1 0 R /Encrypt 3 0 R /ID [<0123456789abcdef> <0123456789abcdef>] >>\n` +
      `startxref\n${xrefOff}\n%%EOF\n`;
    return enc.encode(header + obj1 + obj2 + obj3 + xref + trailer);
  })();

  // --- 13A. PDF READER & TEXT EXTRACTOR ---
  const samplePdfDemo = await createSampleDemoPdf();
  const sampleReaderFile = await createSampleReaderPdfFile();
  const readerSession = await loadPdfDocumentSession(samplePdfDemo.bytes, {
    fileName: samplePdfDemo.fileName,
    limits: mobileLimits,
  });
  const dimP1 = await readerSession.getPageDimensions(0);
  const dimP3 = await readerSession.getPageDimensions(2);
  let outOfBoundsDimCode = '';
  try {
    await readerSession.getPageDimensions(99);
  } catch (err) {
    outOfBoundsDimCode = normalizeUnknownFileError(err).code;
  }
  check(
    sampleReaderFile.size > 1000 &&
      sampleReaderFile.type === 'application/pdf' &&
      readerSession.pageCount === 3 &&
      readerSession.metadata.title === 'UVORA Sample Project Brief' &&
      readerSession.metadata.author === 'UVORA Local Workspace' &&
      dimP1.widthPt === 595 &&
      dimP1.heightPt === 842 &&
      dimP3.rotation === 0 &&
      outOfBoundsDimCode === 'CORRUPT_INPUT',
    'Group 1.2 PdfReader: opens valid PDF, exposes real metadata & page dimensions, and guards page boundaries'
  );

  // Validation: empty, truncated/malformed, wrong MIME/extension with valid vs invalid signature, executable spoof, oversized pre-read, encrypted
  const renamedValidPdf = makeTestFile('notes.txt', samplePdfDemo.bytes, 'text/plain');
  let validRenamedAccepted = false;
  try {
    await validatePdfInputPreRead(renamedValidPdf, renamedValidPdf.name, mobileLimits);
    validRenamedAccepted = true;
  } catch {
    validRenamedAccepted = false;
  }

  let emptyReaderCode = '';
  try {
    await loadPdfDocumentSession(new Uint8Array(0), { fileName: 'empty.pdf', limits: mobileLimits });
  } catch (err) {
    emptyReaderCode = normalizeUnknownFileError(err).code;
  }

  let truncatedReaderCode = '';
  try {
    await loadPdfDocumentSession(enc.encode('%PDF-1.7\n1 0 obj\n<< /Broken'), {
      fileName: 'truncated.pdf',
      limits: mobileLimits,
    });
  } catch (err) {
    truncatedReaderCode = normalizeUnknownFileError(err).code;
  }

  let htmlSpoofReaderCode = '';
  try {
    await loadPdfDocumentSession(enc.encode('<!DOCTYPE html><html><body>Login</body></html>'), {
      fileName: 'statement.pdf',
      limits: mobileLimits,
    });
  } catch (err) {
    htmlSpoofReaderCode = normalizeUnknownFileError(err).code;
  }

  let exeSpoofReaderCode = '';
  try {
    await loadPdfDocumentSession(peSig, { fileName: 'invoice.pdf', limits: mobileLimits });
  } catch (err) {
    exeSpoofReaderCode = normalizeUnknownFileError(err).code;
  }

  let oversizedReaderReadAttempted = false;
  const fakeHugeReaderPdf = {
    size: mobileLimits.standardHardLimitBytes + 2048,
    slice: () => {
      oversizedReaderReadAttempted = true;
      throw new Error('Should not slice oversized PDF');
    },
    arrayBuffer: async () => {
      oversizedReaderReadAttempted = true;
      throw new Error('Should not read oversized PDF');
    },
  } as unknown as Blob;
  let oversizedReaderCode = '';
  try {
    await validatePdfInputPreRead(fakeHugeReaderPdf, 'massive.pdf', mobileLimits);
  } catch (err) {
    oversizedReaderCode = normalizeUnknownFileError(err).code;
  }

  let encryptedReaderCode = '';
  try {
    await loadPdfDocumentSession(syntheticEncryptedPdfBytes, {
      fileName: 'locked.pdf',
      limits: mobileLimits,
    });
  } catch (err) {
    encryptedReaderCode = normalizeUnknownFileError(err).code;
  }

  check(
    validRenamedAccepted &&
      emptyReaderCode === 'EMPTY_FILE' &&
      truncatedReaderCode === 'CORRUPT_INPUT' &&
      htmlSpoofReaderCode === 'FORMAT_MISMATCH' &&
      exeSpoofReaderCode === 'BLOCKED_EXECUTABLE_SIGNATURE' &&
      oversizedReaderCode === 'SIZE_EXCEEDED' &&
      !oversizedReaderReadAttempted &&
      encryptedReaderCode === 'ENCRYPTED_FILE',
    'Group 1.2 PdfReader: validates %PDF- signature regardless of wrong MIME/ext and rejects empty, truncated, spoofed, oversized (pre-read), and encrypted PDFs'
  );

  // Zoom, fit-to-width, fit-to-page, rotation normalization, and device-safe canvas pixel capping
  const fitW = computePdfFitScale(595, 842, 360, 640, 'fit-width');
  const fitP = computePdfFitScale(595, 842, 1200, 600, 'fit-page');
  const cappedCanvas = computeSafeCanvasRenderMetrics(2000, 3000, 3, 3, mobileLimits);
  const boundedQueue = createBoundedTaskQueue(2);
  let maxObservedConcurrent = 0;
  let currentConcurrent = 0;
  await Promise.all(
    [1, 2, 3, 4, 5].map(() =>
      boundedQueue.enqueue(async () => {
        currentConcurrent += 1;
        maxObservedConcurrent = Math.max(maxObservedConcurrent, currentConcurrent);
        await new Promise((r) => setTimeout(r, 8));
        currentConcurrent -= 1;
      })
    )
  );
  check(
    fitW > 0.5 &&
      fitW < 0.7 &&
      fitP > 0.65 &&
      fitP < 0.78 &&
      cappedCanvas.pixelWidth <= mobileLimits.maxCanvasEdgePx &&
      cappedCanvas.pixelHeight <= mobileLimits.maxCanvasEdgePx &&
      cappedCanvas.effectiveDpr <= mobileLimits.maxCanvasDpr &&
      normalizePdfRotation(-90) === 270 &&
      normalizePdfRotation(450) === 90 &&
      maxObservedConcurrent <= 2,
    'Group 1.2 PdfReader: computes accurate Fit-Width/Fit-Page scales, caps canvas pixels <=4096px & DPR <=2, normalizes rotations, and bounds thumbnail concurrency'
  );

  // Full text extraction, Unicode preservation, local search (matches + no-match + case toggle), and UTF-8 export
  const readerProgress: number[] = [];
  const extractedSample = await readerSession.extractAllText({
    onProgress: (completed) => readerProgress.push(completed),
  });
  const searchWeek3 = searchExtractedPdfPages(extractedSample.pages, 'week 3');
  const searchWeek3CaseMiss = searchExtractedPdfPages(extractedSample.pages, 'week 3', {
    caseSensitive: true,
  });
  const searchNoMatch = searchExtractedPdfPages(extractedSample.pages, 'nonexistent-xyz-token');
  const searchEmpty = searchExtractedPdfPages(extractedSample.pages, '   ');
  const unicodeAssembled = assembleTextFromPdfItems([
    { str: 'Résumé — 日本語 café €42', hasEOL: true, transform: [1, 0, 0, 1, 0, 700] },
    { str: 'Line 2 🚀', hasEOL: false, transform: [1, 0, 0, 1, 0, 680] },
  ]);
  const exportedAllTxt = formatExtractedPdfTextExport(extractedSample.pages, { scope: 'all' });
  const exportedPage2Txt = formatExtractedPdfTextExport(extractedSample.pages, {
    scope: 'current',
    currentPageNumber: 2,
  });
  check(
    extractedSample.hasAnyText &&
      extractedSample.textPageCount === 3 &&
      readerProgress.length >= 3 &&
      extractedSample.pages[0].text.includes('Quarterly Product Review Brief') &&
      extractedSample.pages[2].text.includes('Review Notes & Action Summary') &&
      searchWeek3.totalMatches === 1 &&
      searchWeek3.matches[0].pageNumber === 2 &&
      searchWeek3CaseMiss.totalMatches === 0 &&
      searchNoMatch.totalMatches === 0 &&
      searchEmpty.totalMatches === 0 &&
      unicodeAssembled.includes('Résumé — 日本語 café €42') &&
      unicodeAssembled.includes('Line 2 🚀') &&
      exportedAllTxt.includes('--- Page 1 of 3 ---') &&
      exportedAllTxt.includes('--- Page 3 of 3 ---') &&
      exportedPage2Txt.includes('--- Page 2 of 3 ---') &&
      !exportedPage2Txt.includes('--- Page 1 of 3 ---'),
    'Group 1.2 PdfReader: extracts text with progress, preserves Unicode, searches case-insensitively/sensitively, and formats clean UTF-8 .txt exports'
  );

  // Image-only scanned PDF & blank page honest detection (no fake OCR)
  const scannedAndBlankBytes = await makeCustomPdfBytes([
    { embedImageOnly: true },
    {}, // empty page
  ]);
  const scannedSession = await loadPdfDocumentSession(scannedAndBlankBytes, {
    fileName: 'scanned-and-blank.pdf',
    limits: mobileLimits,
  });
  const scannedExtraction = await scannedSession.extractAllText();
  const scannedExportTxt = formatExtractedPdfTextExport(scannedExtraction.pages, { scope: 'all' });
  await scannedSession.destroy();
  check(
    !scannedExtraction.hasAnyText &&
      scannedExtraction.pages[0].kind === 'image-only-likely' &&
      scannedExtraction.pages[0].imageOpCount >= 1 &&
      scannedExtraction.pages[1].kind === 'empty' &&
      scannedExportTxt.includes('likely a scanned or image-only page') &&
      scannedSession.isDestroyed,
    'Group 1.2 PdfReader: distinguishes image-only scanned pages from empty pages honestly without claiming OCR'
  );

  // Cancellation & post-destroy cleanup
  const abortReaderCtrl = new AbortController();
  abortReaderCtrl.abort();
  let readerCancelCode = '';
  try {
    await loadPdfDocumentSession(samplePdfDemo.bytes, {
      fileName: 'cancel.pdf',
      signal: abortReaderCtrl.signal,
    });
  } catch (err) {
    readerCancelCode = normalizeUnknownFileError(err).code;
  }
  await readerSession.destroy();
  let postDestroyCode = '';
  try {
    await readerSession.extractPageText(0);
  } catch (err) {
    postDestroyCode = normalizeUnknownFileError(err).code;
  }
  check(
    readerCancelCode === 'CANCELLED' &&
      readerSession.isDestroyed &&
      postDestroyCode === 'CANCELLED',
    'Group 1.2 PdfReader: honors AbortSignal cancellation and tears down PDF.js session deterministically on destroy'
  );

  // --- 13B. PDF ORGANIZER ---
  // 1) Pure page model: reorder, stable selection, select all, clear, delete, restore, repeated rotation
  const multiOrientBytes = await makeCustomPdfBytes([
    { label: 'ALPHA-P1-PORTRAIT-0', width: 595, height: 842, rotation: 0 },
    { label: 'ALPHA-P2-ROT90', width: 595, height: 842, rotation: 90 },
    { label: 'ALPHA-P3-LANDSCAPE-180', width: 842, height: 595, rotation: 180 },
  ]);
  const snapshotBeforeOrganizer = new Uint8Array(multiOrientBytes);
  const srcAlpha = await loadOrganizerPdfSource(multiOrientBytes, 'alpha.pdf', {
    limits: mobileLimits,
  });
  const initPages = createOrganizerPagesForSource(srcAlpha);
  const p2OriginalId = initPages[1].id;
  let workingPages = moveOrganizerPageById(initPages, p2OriginalId, 'earlier'); // [P2, P1, P3]
  const selStable = new Set([p2OriginalId]);
  workingPages = rotateOrganizerPages(workingPages, selStable, 90); // P2: base 90 + extra 90 = 180
  // Rotate P1 four times (+360°) -> must return cleanly to 0° with zero drift
  const p1Id = workingPages[1].id;
  for (let k = 0; k < 4; k += 1) {
    workingPages = rotateOrganizerPages(workingPages, new Set([p1Id]), 90);
  }
  const allSel = selectAllActiveOrganizerPages(workingPages);
  const clearedSel = clearOrganizerSelection();
  const afterDeleteP3 = softDeleteOrganizerPages(workingPages, new Set([workingPages[2].id]));
  const prunedSel = pruneOrganizerSelection(afterDeleteP3, allSel);
  const afterRestore = restoreAllOrganizerPages(afterDeleteP3);
  const invalidMoveUnchanged = reorderOrganizerPages(workingPages, -1, 5);
  check(
    workingPages[0].id === p2OriginalId &&
      workingPages[0].sourcePageIndex === 1 &&
      computeEffectivePdfRotation(workingPages[0].baseRotation, workingPages[0].extraRotation) === 180 &&
      computeEffectivePdfRotation(workingPages[1].baseRotation, workingPages[1].extraRotation) === 0 &&
      allSel.size === 3 &&
      clearedSel.size === 0 &&
      prunedSel.size === 2 &&
      !prunedSel.has(workingPages[2].id) &&
      afterRestore.every((p) => !p.deleted) &&
      invalidMoveUnchanged.length === 3,
    'Group 1.2 PdfOrganizer: deterministic page model keeps selection stable across reorder, handles select/clear/delete/restore, and avoids cumulative rotation drift'
  );

  // 2) Export rotated & reordered PDF, reopen to verify exact page order, rotations, dimensions & source immutability
  const alphaMap = new Map([[srcAlpha.sourceDocId, srcAlpha]]);
  const orgExport = await buildOrganizedPdf(alphaMap, afterDeleteP3, {
    outputFileName: '  my:bad/alpha-out?.PDF ',
    limits: mobileLimits,
  });
  const reopenedOrg = await loadOrganizerPdfSource(orgExport.bytes, orgExport.summary.fileName, {
    limits: mobileLimits,
  });
  const reopenedOrgSession = await loadPdfDocumentSession(orgExport.bytes, {
    fileName: orgExport.summary.fileName,
    limits: mobileLimits,
  });
  const reopenedOrgText = await reopenedOrgSession.extractAllText();
  await reopenedOrgSession.destroy();

  // Empty export guard (all pages deleted)
  const allDeletedPages = softDeleteOrganizerPages(workingPages, allSel);
  let emptyOrgExportCode = '';
  try {
    await buildOrganizedPdf(alphaMap, allDeletedPages, {
      outputFileName: 'empty.pdf',
      limits: mobileLimits,
    });
  } catch (err) {
    emptyOrgExportCode = normalizeUnknownFileError(err).code;
  }

  check(
    orgExport.summary.fileName === 'my-bad-alpha-out.pdf' &&
      reopenedOrg.pageCount === 2 &&
      reopenedOrg.pageRotations[0] === 180 &&
      reopenedOrg.pageRotations[1] === 0 &&
      reopenedOrgText.pages[0].text.includes('ALPHA-P2-ROT90') &&
      reopenedOrgText.pages[1].text.includes('ALPHA-P1-PORTRAIT-0') &&
      emptyOrgExportCode === 'EMPTY_FILE' &&
      multiOrientBytes.every((b, idx) => b === snapshotBeforeOrganizer[idx]),
    'Group 1.2 PdfOrganizer: exports sanitized PDF with exact reopened order/rotations, prevents empty PDF export, and leaves source bytes 100% immutable'
  );

  // 3) Strict 1-based page range validation (rejects reversed, zero, out-of-range, malformed, empty)
  const rOk = parseStrictOrganizerRange('1-2, 3', 3);
  const rReversed = parseStrictOrganizerRange('3-1', 3);
  const rZero = parseStrictOrganizerRange('0-2', 3);
  const rOutOfBounds = parseStrictOrganizerRange('1-4', 3);
  const rEmpty = parseStrictOrganizerRange('   ', 3);
  const rGarbage = parseStrictOrganizerRange('1-a', 3);
  const rGroupsOk = parseOrganizerSplitGroups('1-2; 3-4; 5', 5);
  const rIntervalOk = buildFixedIntervalSplitGroups(5, 2);
  const rIntervalBad = buildFixedIntervalSplitGroups(5, 0);
  check(
    rOk.ok &&
      rOk.indices.join(',') === '0,1,2' &&
      !rReversed.ok &&
      !rZero.ok &&
      !rOutOfBounds.ok &&
      !rEmpty.ok &&
      !rGarbage.ok &&
      rGroupsOk.ok &&
      rGroupsOk.groups.length === 3 &&
      rIntervalOk.ok &&
      rIntervalOk.groups.map((g) => g.activeIndices.length).join(',') === '2,2,1' &&
      !rIntervalBad.ok,
    'Group 1.2 PdfOrganizer: strict 1-based page range & split parser rejects reversed/zero/out-of-range/empty syntax cleanly'
  );

  // 4) Single-page extraction (first, last, single-page doc) + 5-page Split into ZIP + reopen verification
  const fivePageBytes = await makeCustomPdfBytes([
    { label: 'SPLIT-PAGE-1' },
    { label: 'SPLIT-PAGE-2' },
    { label: 'SPLIT-PAGE-3' },
    { label: 'SPLIT-PAGE-4' },
    { label: 'SPLIT-PAGE-5' },
  ]);
  const srcFive = await loadOrganizerPdfSource(fivePageBytes, 'five-page.pdf', {
    limits: mobileLimits,
  });
  const fivePages = createOrganizerPagesForSource(srcFive);
  const fiveMap = new Map([[srcFive.sourceDocId, srcFive]]);
  const extractFirst = await buildOrganizedPdf(fiveMap, [fivePages[0]], {
    outputFileName: 'first.pdf',
    limits: mobileLimits,
  });
  const extractLast = await buildOrganizedPdf(fiveMap, [fivePages[4]], {
    outputFileName: 'last.pdf',
    limits: mobileLimits,
  });
  const splitRes = await splitOrganizedPdfIntoParts(
    fiveMap,
    fivePages,
    rIntervalOk.ok ? rIntervalOk.groups : [],
    { baseFileName: 'five-page.pdf', limits: mobileLimits }
  );
  const reopenedPart2 = await loadOrganizerPdfSource(splitRes.parts[1].bytes, splitRes.parts[1].fileName, {
    limits: mobileLimits,
  });
  const reopenedPart3 = await loadOrganizerPdfSource(splitRes.parts[2].bytes, splitRes.parts[2].fileName, {
    limits: mobileLimits,
  });
  const splitZipLoaded = await JSZip.loadAsync(splitRes.zipBundle!.bytes);
  check(
    extractFirst.pageCount === 1 &&
      extractLast.pageCount === 1 &&
      splitRes.parts.length === 3 &&
      splitRes.parts.map((p) => p.pageCount).join(',') === '2,2,1' &&
      reopenedPart2.pageCount === 2 &&
      reopenedPart3.pageCount === 1 &&
      splitRes.zipBundle?.entryCount === 3 &&
      Object.keys(splitZipLoaded.files).length === 3,
    'Group 1.2 PdfOrganizer: extracts first/last single pages and splits 5-page PDF into verified [2,2,1] PDFs + clean ZIP bundle'
  );

  // 5) Multi-PDF merge (preserving user order, duplicate input names, 1-file merge honesty, malformed/encrypted isolation, batch cap, cancellation)
  const docOneBytes = await makeCustomPdfBytes([{ label: 'MERGE-DOC-1-ONLY' }]);
  const docTwoBytes = await makeCustomPdfBytes([
    { label: 'MERGE-DOC-2-A' },
    { label: 'MERGE-DOC-2-B' },
  ]);
  const srcMerge1 = await loadOrganizerPdfSource(docOneBytes, 'receipt.pdf', { limits: mobileLimits });
  const srcMerge2 = await loadOrganizerPdfSource(docTwoBytes, 'receipt.pdf', { limits: mobileLimits }); // duplicate input filename

  const oneFileMerge = await mergeOrganizerPdfSources([srcMerge1], {
    outputFileName: 'single-copy.pdf',
    limits: mobileLimits,
  });
  const multiMerge = await mergeOrganizerPdfSources([srcMerge2, srcMerge1], {
    outputFileName: 'combined-receipts.pdf',
    limits: mobileLimits,
  });
  const mergedSess = await loadPdfDocumentSession(multiMerge.bytes, {
    fileName: multiMerge.summary.fileName,
    limits: mobileLimits,
  });
  const mergedText = await mergedSess.extractAllText();
  await mergedSess.destroy();

  // Encrypted & malformed PDF rejection in Organizer
  let orgEncryptedCode = '';
  try {
    await loadOrganizerPdfSource(syntheticEncryptedPdfBytes, 'secret.pdf', { limits: mobileLimits });
  } catch (err) {
    orgEncryptedCode = normalizeUnknownFileError(err).code;
  }
  let orgCorruptCode = '';
  try {
    await loadOrganizerPdfSource(enc.encode('%PDF-1.7\nGARBAGE'), 'corrupt.pdf', {
      limits: mobileLimits,
    });
  } catch (err) {
    orgCorruptCode = normalizeUnknownFileError(err).code;
  }

  // Batch memory ceiling enforcement & AbortSignal cancellation
  let orgBatchLimitCode = '';
  try {
    await mergeOrganizerPdfSources([srcMerge1, srcMerge2], {
      outputFileName: 'over-budget.pdf',
      limits: { ...mobileLimits, totalBatchLimitBytes: 100 },
    });
  } catch (err) {
    orgBatchLimitCode = normalizeUnknownFileError(err).code;
  }
  const orgAbortCtrl = new AbortController();
  orgAbortCtrl.abort();
  let orgCancelCode = '';
  try {
    await mergeOrganizerPdfSources([srcMerge1, srcMerge2], {
      outputFileName: 'aborted.pdf',
      signal: orgAbortCtrl.signal,
    });
  } catch (err) {
    orgCancelCode = normalizeUnknownFileError(err).code;
  }

  check(
    oneFileMerge.pageCount === 1 &&
      oneFileMerge.operationLabel.includes('Single-file PDF copy') &&
      multiMerge.pageCount === 3 &&
      multiMerge.sourceFileCount === 2 &&
      mergedText.pages[0].text.includes('MERGE-DOC-2-A') &&
      mergedText.pages[1].text.includes('MERGE-DOC-2-B') &&
      mergedText.pages[2].text.includes('MERGE-DOC-1-ONLY') &&
      orgEncryptedCode === 'ENCRYPTED_FILE' &&
      orgCorruptCode === 'CORRUPT_INPUT' &&
      orgBatchLimitCode === 'BATCH_LIMIT_EXCEEDED' &&
      orgCancelCode === 'CANCELLED',
    'Group 1.2 PdfOrganizer: merges multiple PDFs (including duplicate names) in exact order, handles 1-file merge honestly, isolates encrypted/corrupt inputs, and enforces batch limits & cancellation'
  );

  // --- 13C. GROUP 1.2 ACCEPTANCE AUDIT REGRESSION COVERAGE ---
  // H2: geometry-aware split-word preservation (kerned/accented glyphs stay joined, separate words get space)
  const kernedWordText = assembleTextFromPdfItems([
    { str: 'Caf', width: 18, transform: [12, 0, 0, 12, 50, 700] },
    { str: 'é', width: 6, transform: [12, 0, 0, 12, 68, 700] },
    { str: 'Menu', width: 30, transform: [12, 0, 0, 12, 82, 700] },
  ]);
  // H3: single-page export preserves full document page count in header
  const currentPageExportWithTotal = formatExtractedPdfTextExport([extractedSample.pages[1]], {
    scope: 'current',
    currentPageNumber: 2,
    totalPages: 3,
  });
  // H4: duplicate single or overlapping pages inside a single range are rejected cleanly
  const rDupSingle = parseStrictOrganizerRange('1, 1', 3);
  const rDupOverlap = parseStrictOrganizerRange('1-3, 2-4', 5);
  const rNegative = parseStrictOrganizerRange('-1', 3);
  // Separate semicolon split groups may still intentionally share pages across distinct output PDFs
  const rMultiGroupOverlap = parseOrganizerSplitGroups('1-2; 2-3', 3);

  check(
    kernedWordText === 'Café Menu' &&
      currentPageExportWithTotal.startsWith('--- Page 2 of 3 ---') &&
      !rDupSingle.ok &&
      !rDupOverlap.ok &&
      !rNegative.ok &&
      rMultiGroupOverlap.ok &&
      rMultiGroupOverlap.groups.length === 2,
    'Group 1.2 Audit: preserves kerned/accented words without false spaces, formats single-page export total count accurately, and rejects duplicate/negative ranges'
  );

  // Task 8: real RC4-40 encrypted PDF — no password fails, wrong password fails with "Incorrect PDF password", correct password decrypts & extracts text, Organizer rejects cleanly
  const { createHash } = await import('node:crypto');
  const buildRealEncryptedPdfFixture = (
    userPwd: string,
    ownerPwd: string,
    pageText: string
  ): Uint8Array => {
    const padTable = Buffer.from([
      0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41, 0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08,
      0x2e, 0x2e, 0x00, 0xb6, 0xd0, 0x68, 0x3e, 0x80, 0x2f, 0x0c, 0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a,
    ]);
    const padPwd = (pwd: string) =>
      Buffer.concat([Buffer.from(pwd, 'latin1').subarray(0, 32), padTable]).subarray(0, 32);
    const rc4 = (key: Buffer, data: Buffer): Buffer => {
      const s = new Uint8Array(256);
      for (let i = 0; i < 256; i += 1) s[i] = i;
      let j = 0;
      for (let i = 0; i < 256; i += 1) {
        j = (j + s[i] + key[i % key.length]) & 255;
        const t = s[i];
        s[i] = s[j];
        s[j] = t;
      }
      const out = Buffer.alloc(data.length);
      let i = 0;
      j = 0;
      for (let k = 0; k < data.length; k += 1) {
        i = (i + 1) & 255;
        j = (j + s[i]) & 255;
        const t = s[i];
        s[i] = s[j];
        s[j] = t;
        out[k] = data[k] ^ s[(s[i] + s[j]) & 255];
      }
      return out;
    };
    const fileId = Buffer.from('0123456789abcdef0123456789abcdef', 'hex');
    const P = -4;
    const pBuf = Buffer.alloc(4);
    pBuf.writeInt32LE(P, 0);
    const ownerKey = createHash('md5').update(padPwd(ownerPwd)).digest().subarray(0, 5);
    const O = rc4(ownerKey, padPwd(userPwd));
    const encKey = createHash('md5')
      .update(padPwd(userPwd))
      .update(O)
      .update(pBuf)
      .update(fileId)
      .digest()
      .subarray(0, 5);
    const U = rc4(encKey, padTable);
    const obj4Key = createHash('md5')
      .update(encKey)
      .update(Buffer.from([4, 0, 0, 0, 0]))
      .digest()
      .subarray(0, 10);
    const encStream = rc4(
      obj4Key,
      Buffer.from(`BT /F1 14 Tf 48 720 Td (${pageText}) Tj ET\n`, 'latin1')
    );

    const chunks: Buffer[] = [];
    const offsets: number[] = [];
    let pos = 0;
    const push = (b: Buffer | string) => {
      const buf = typeof b === 'string' ? Buffer.from(b, 'latin1') : b;
      chunks.push(buf);
      pos += buf.length;
    };
    const pushObj = (num: number, body: Buffer | string) => {
      offsets[num] = pos;
      push(`${num} 0 obj\n`);
      push(body);
      push('\nendobj\n');
    };
    push('%PDF-1.4\n');
    pushObj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    pushObj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    pushObj(
      3,
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>'
    );
    pushObj(
      4,
      Buffer.concat([
        Buffer.from(`<< /Length ${encStream.length} >>\nstream\n`, 'latin1'),
        encStream,
        Buffer.from('\nendstream', 'latin1'),
      ])
    );
    pushObj(5, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    pushObj(
      6,
      `<< /Filter /Standard /V 1 /R 2 /Length 40 /O <${O.toString('hex')}> /U <${U.toString('hex')}> /P ${P} >>`
    );
    const xrefPos = pos;
    push('xref\n0 7\n0000000000 65535 f \n');
    for (let n = 1; n <= 6; n += 1) {
      push(`${String(offsets[n]).padStart(10, '0')} 00000 n \n`);
    }
    push(
      `trailer\n<< /Size 7 /Root 1 0 R /Encrypt 6 0 R /ID [<${fileId.toString('hex')}> <${fileId.toString('hex')}>] >>\nstartxref\n${xrefPos}\n%%EOF\n`
    );
    return new Uint8Array(Buffer.concat(chunks));
  };

  const realLockedPdf = buildRealEncryptedPdfFixture(
    'uvora-audit-2026',
    'owner-audit',
    'DECRYPTED AUDIT PAYLOAD 99'
  );
  let realEncMissingPwd = '';
  try {
    await loadPdfDocumentSession(realLockedPdf, { fileName: 'real-locked.pdf', limits: mobileLimits });
  } catch (err) {
    realEncMissingPwd = normalizeUnknownFileError(err).code;
  }
  let realEncWrongTitle = '';
  try {
    await loadPdfDocumentSession(realLockedPdf, {
      fileName: 'real-locked.pdf',
      password: 'wrong-password',
      limits: mobileLimits,
    });
  } catch (err) {
    realEncWrongTitle = normalizeUnknownFileError(err).title;
  }
  const realUnlockedSess = await loadPdfDocumentSession(realLockedPdf, {
    fileName: 'real-locked.pdf',
    password: 'uvora-audit-2026',
    limits: mobileLimits,
  });
  const realUnlockedPage = await realUnlockedSess.extractPageText(0);
  await realUnlockedSess.destroy();
  let realEncOrgCode = '';
  try {
    await loadOrganizerPdfSource(realLockedPdf, 'real-locked.pdf', { limits: mobileLimits });
  } catch (err) {
    realEncOrgCode = normalizeUnknownFileError(err).code;
  }

  check(
    realEncMissingPwd === 'ENCRYPTED_FILE' &&
      realEncWrongTitle === 'Incorrect PDF password' &&
      realUnlockedSess.metadata.isEncrypted &&
      realUnlockedPage.text.includes('DECRYPTED AUDIT PAYLOAD 99') &&
      realEncOrgCode === 'ENCRYPTED_FILE',
    'Group 1.2 Audit: real encrypted PDF rejects missing/wrong passwords, unlocks with correct password in Reader, and is rejected cleanly in Organizer'
  );

  // Task 10 + Task 4: full 5-orientation rotation/geometry matrix verified across pdf-lib & PDF.js + SVG/ELF/Mach-O/shell spoof checks
  const geoAuditBytes = await makeCustomPdfBytes([
    { label: 'GEO-P1-PORT-0', width: 595, height: 842, rotation: 0 },
    { label: 'GEO-P2-LAND-0', width: 842, height: 595, rotation: 0 },
    { label: 'GEO-P3-PORT-90', width: 595, height: 842, rotation: 90 },
    { label: 'GEO-P4-PORT-180', width: 595, height: 842, rotation: 180 },
    { label: 'GEO-P5-LAND-270', width: 842, height: 595, rotation: 270 },
  ]);
  const geoAuditSrc = await loadOrganizerPdfSource(geoAuditBytes, 'geo-audit.pdf', {
    limits: mobileLimits,
  });
  let geoAuditPages = createOrganizerPagesForSource(geoAuditSrc);
  const geoDeltas: Array<90 | -90 | 180> = [90, -90, 90, 180, 90];
  for (let i = 0; i < geoDeltas.length; i += 1) {
    geoAuditPages = rotateOrganizerPages(geoAuditPages, new Set([geoAuditPages[i].id]), geoDeltas[i]);
  }
  const geoAuditOut = await buildOrganizedPdf(
    new Map([[geoAuditSrc.sourceDocId, geoAuditSrc]]),
    geoAuditPages,
    { outputFileName: 'geo-audit-out.pdf', limits: mobileLimits }
  );
  const geoReopenLib = await loadOrganizerPdfSource(geoAuditOut.bytes, 'geo-audit-out.pdf', {
    limits: mobileLimits,
  });
  const geoReopenJs = await loadPdfDocumentSession(geoAuditOut.bytes, {
    fileName: 'geo-audit-out.pdf',
    limits: mobileLimits,
  });
  const expectedGeoRots = [90, 270, 180, 0, 0];
  const expectedVisualDims: Array<[number, number]> = [
    [842, 595],
    [595, 842],
    [595, 842],
    [595, 842],
    [842, 595],
  ];
  let allGeoExact = true;
  for (let i = 0; i < expectedGeoRots.length; i += 1) {
    const jsDim = await geoReopenJs.getPageDimensions(i);
    if (
      geoReopenLib.pageRotations[i] !== expectedGeoRots[i] ||
      jsDim.rotation !== expectedGeoRots[i] ||
      jsDim.widthPt !== expectedVisualDims[i][0] ||
      jsDim.heightPt !== expectedVisualDims[i][1]
    ) {
      allGeoExact = false;
    }
  }
  await geoReopenJs.destroy();

  const spoofProbes: Array<[string, Uint8Array, string]> = [
    ['svg.pdf', enc.encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>'), 'FORMAT_MISMATCH'],
    ['elf.pdf', new Uint8Array([0x7f, 0x45, 0x4c, 0x46, 0x02, 0x01]), 'BLOCKED_EXECUTABLE_SIGNATURE'],
    ['sh.pdf', enc.encode('#!/bin/sh\necho hi\n'), 'BLOCKED_EXECUTABLE_SIGNATURE'],
  ];
  let allSpoofsBlocked = true;
  for (const [name, buf, expectedCode] of spoofProbes) {
    try {
      await validatePdfInputPreRead(buf, name, mobileLimits);
      allSpoofsBlocked = false;
    } catch (err) {
      if (normalizeUnknownFileError(err).code !== expectedCode) {
        allSpoofsBlocked = false;
      }
    }
  }

  check(
    allGeoExact && allSpoofsBlocked,
    'Group 1.2 Audit: 5-orientation rotation/geometry matrix agrees across pdf-lib & PDF.js and SVG/ELF/shell spoofs are blocked pre-read'
  );

  // ---------------------------------------------------------------------------
  // 14. GROUP 1.3 — PDF MARKUP, UNICODE FONTKIT, VISUAL SIGNATURE & PDF CONVERT
  // ---------------------------------------------------------------------------

  // 14A. Package license, local unmodified Noto Sans font asset & SIL OFL 1.1 notice verification
  const fontkitPkgPath = path.resolve(process.cwd(), 'node_modules/@pdf-lib/fontkit/package.json');
  const fontkitPkg = JSON.parse(fs.readFileSync(fontkitPkgPath, 'utf-8')) as {
    name?: string;
    version?: string;
    license?: string;
  };
  const notoFontPath = path.resolve(process.cwd(), 'public/fonts/NotoSans-Regular.ttf');
  const oflPath = path.resolve(process.cwd(), 'public/fonts/OFL.txt');
  const notoDiskBytes = fs.readFileSync(notoFontPath);
  const oflText = fs.readFileSync(oflPath, 'utf-8');
  const isTrueTypeHeader =
    notoDiskBytes.byteLength > 100_000 &&
    notoDiskBytes[0] === 0x00 &&
    notoDiskBytes[1] === 0x01 &&
    notoDiskBytes[2] === 0x00 &&
    notoDiskBytes[3] === 0x00;
  check(
    fontkitPkg.name === '@pdf-lib/fontkit' &&
      fontkitPkg.version === '1.1.1' &&
      fontkitPkg.license === 'MIT' &&
      isTrueTypeHeader &&
      oflText.includes('SIL OPEN FONT LICENSE Version 1.1') &&
      oflText.includes('The Noto Project Authors'),
    'Group 1.3 Compliance: @pdf-lib/fontkit@1.1.1 (MIT), local NotoSans-Regular.ttf (TTF header), and complete SIL OFL 1.1 notice verified'
  );

  // 14B. Rotation-aware PDF geometry matrix (0/90/180/270 deg + CropBox offset) & 500-point stroke simplification
  const rotationsToVerify = [0, 90, 180, 270] as const;
  let geometryRoundtripExact = true;
  for (const rot of rotationsToVerify) {
    const box: PdfPageBox = {
      originX: 24,
      originY: 36,
      width: 595,
      height: 842,
      rotation: rot,
    };
    const visualDims = getVisualPageDimensions(box);
    const expectedDimsOk =
      rot === 90 || rot === 270
        ? visualDims.visualWidth === 842 && visualDims.visualHeight === 595
        : visualDims.visualWidth === 595 && visualDims.visualHeight === 842;

    const ptPdf = visualNormalizedToPdfPoint(box, 0.25, 0.7);
    const ptBack = pdfPointToVisualNormalized(box, ptPdf.x, ptPdf.y);
    const rectPdf = visualRectToPdfRect(box, { x: 0.1, y: 0.2, width: 0.3, height: 0.15 });
    const imgPlace = visualRectToPdfImagePlacement(box, {
      x: 0.6,
      y: 0.75,
      width: 0.25,
      height: 0.12,
    });
    const pnPlace = computeOverlayAnchorTextPlacement(box, 'bottom-center', 40, 10, 26);
    const pnVisual = pdfPointToVisualNormalized(box, pnPlace.x, pnPlace.y);
    const wmPlace = computeCenteredRotatedTextPlacement(box, 0.5, 0.5, 120, 36, 35);

    if (
      !expectedDimsOk ||
      Math.abs(ptBack.x - 0.25) > 1e-6 ||
      Math.abs(ptBack.y - 0.7) > 1e-6 ||
      rectPdf.width <= 0 ||
      rectPdf.height <= 0 ||
      imgPlace.rotateDegrees !== rot ||
      pnPlace.rotateDegrees !== rot ||
      pnVisual.y < 0.85 || // bottom-center must ALWAYS sit near visual bottom regardless of rotation!
      wmPlace.rotateDegrees !== (rot + 35) % 360
    ) {
      geometryRoundtripExact = false;
    }
  }

  const raw500Points = Array.from({ length: 500 }, (_, i) => {
    const t = i / 499;
    return {
      x: 0.1 + t * 0.8,
      y: 0.5 + Math.sin(t * Math.PI * 2) * 0.18,
    };
  });
  const simplifiedStroke = simplifyNormalizedStroke(raw500Points);
  check(
    geometryRoundtripExact &&
      simplifiedStroke.length >= 6 &&
      simplifiedStroke.length < 180 &&
      Math.abs(simplifiedStroke[0].x - raw500Points[0].x) < 1e-6 &&
      Math.abs(simplifiedStroke[simplifiedStroke.length - 1].x - raw500Points[499].x) < 1e-6,
    'Group 1.3 Geometry: 0/90/180/270 deg + CropBox transforms, rotation-safe page numbers, and 500-point stroke simplification pass cleanly'
  );

  // 14C. Local Unicode font bundle, glyph coverage (₹, €, Ł, accented Latin, Greek, Cyrillic), & strict unsupported-glyph rejection
  const unicodeBundle = await loadLocalUnicodeFontBundle();
  const supportedUnicodeSample = 'Café naïve über señor €49 ₹500 Łódź Gdańsk Αθήνα Ω β Привет мир';
  const supportedCoverage = inspectUnicodeGlyphCoverage(supportedUnicodeSample, unicodeBundle.checker);
  const unsupportedCoverage = inspectUnicodeGlyphCoverage('Valid ₹ € — 中文 नमस्ते 🚀', unicodeBundle.checker);

  let unsupportedErrCode = '';
  let unsupportedErrMsg = '';
  try {
    assertUnicodeGlyphSupport('Header 中 न 🚀', unicodeBundle.checker, 'Markup note');
  } catch (err) {
    const norm = normalizeUnknownFileError(err);
    unsupportedErrCode = norm.code;
    unsupportedErrMsg = norm.detail;
  }

  let externalCdnBlockedCode = '';
  try {
    await loadLocalUnicodeFontBundle({
      fontUrl: 'https://fonts.gstatic.com/s/notosans/v1/NotoSans-Regular.ttf',
    });
  } catch (err) {
    externalCdnBlockedCode = normalizeUnknownFileError(err).code;
  }

  check(
    unicodeBundle.familyName.includes('Noto Sans') &&
      unicodeBundle.glyphCount > 3000 &&
      supportedCoverage.supported &&
      !unsupportedCoverage.supported &&
      unsupportedCoverage.unsupportedGlyphs.some((g) => g.codePointHex === 'U+4E2D') &&
      unsupportedCoverage.unsupportedGlyphs.some((g) => g.codePointHex === 'U+0928') &&
      unsupportedCoverage.unsupportedGlyphs.some((g) => g.codePointHex === 'U+1F680') &&
      unsupportedErrCode === 'FONT_ENCODING_ERROR' &&
      unsupportedErrMsg.includes('U+4E2D') &&
      unsupportedErrMsg.includes('U+0928') &&
      unsupportedErrMsg.includes('U+1F680') &&
      externalCdnBlockedCode === 'FONT_ENCODING_ERROR',
    'Group 1.3 UnicodeFont: verifies ₹/€/Ł/Latin/Greek/Cyrillic coverage, blocks external CDN URLs, and rejects CJK/Devanagari/emoji with exact code points'
  );

  // 14D. PDF Markup Engine: 0° & 90° rotated pages, annotations, PNG visual signature, Unicode notes/watermarks/page numbers, metadata, and REAL PDF reopen check
  const markupSourceDoc = await PDFDocument.create();
  const baseFont = await markupSourceDoc.embedFont(StandardFonts.Helvetica);
  const mp1 = markupSourceDoc.addPage([595.28, 841.89]);
  mp1.drawText('Base Page 1 Upright', { x: 48, y: 780, size: 14, font: baseFont });
  const mp2 = markupSourceDoc.addPage([595.28, 841.89]);
  mp2.setRotation(degrees(90));
  mp2.drawText('Base Page 2 Rotated 90', {
    x: 90,
    y: 100,
    size: 14,
    font: baseFont,
    rotate: degrees(90),
  });
  const markupSourceBytes = await markupSourceDoc.save();
  const markupSourceSnapshotCopy = new Uint8Array(markupSourceBytes);

  // Minimal valid 2×2 RGBA PNG (real PNG encoded bytes with valid IHDR, IDAT, IEND CRCs)
  const validPng2x2 = new Uint8Array(
    Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC',
      'base64'
    )
  );
  // Minimal valid 1×1 JPEG
  const validJpg1x1 = new Uint8Array(
    Buffer.from(
      '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
      'base64'
    )
  );

  const markupAnnotations: PdfMarkupAnnotation[] = [
    {
      id: 'hl-1',
      kind: 'highlight',
      pageIndex: 0,
      rect: { x: 0.08, y: 0.1, width: 0.4, height: 0.05 },
      colorHex: '#FACC15',
    },
    {
      id: 'box-1',
      kind: 'rect',
      pageIndex: 0,
      rect: { x: 0.1, y: 0.25, width: 0.35, height: 0.18 },
      colorHex: '#2563EB',
      strokeWidthPt: 2.5,
    },
    {
      id: 'ink-1',
      kind: 'freehand',
      pageIndex: 0,
      points: raw500Points,
      colorHex: '#E11D48',
      strokeWidthPt: 2,
    },
    {
      id: 'txt-1',
      kind: 'text',
      pageIndex: 0,
      x: 0.1,
      y: 0.5,
      text: 'Café €49 ₹500 Łódź Αθήνα Привет',
      colorHex: '#0F172A',
      fontSizePt: 13,
    },
    {
      id: 'sig-1',
      kind: 'signature',
      pageIndex: 0,
      rect: { x: 0.6, y: 0.78, width: 0.22, height: 0.08 },
      imageBytes: validPng2x2,
      imageFormat: 'png',
      label: 'visual-signature.png',
    },
    {
      id: 'txt-2',
      kind: 'text',
      pageIndex: 1,
      x: 0.12,
      y: 0.25,
      text: 'Rotated 90° Note: ₹999 €12 Łódź',
      colorHex: '#0F172A',
      fontSizePt: 12,
    },
  ];

  const markupResult = await exportMarkedUpPdf({
    sourceBytes: markupSourceBytes,
    sourceFileName: 'contract-review.pdf',
    annotations: markupAnnotations,
    pageNumbers: {
      enabled: true,
      position: 'bottom-center',
      format: 'slash',
      startNumber: 1,
      fontSizePt: 10,
      colorHex: '#334155',
      opacity: 0.9,
    },
    watermark: {
      enabled: true,
      text: 'CONFIDENTIAL — €49 ₹500',
      fontSizePt: 36,
      colorHex: '#475569',
      opacity: 0.2,
      angleDegrees: 35,
      layout: 'diagonal-center',
    },
    headerFooter: {
      enabled: true,
      headerText: 'UVORA Local Review — Αθήνα',
      footerText: 'Привет мир',
      fontSizePt: 9,
      colorHex: '#475569',
      opacity: 0.85,
    },
    metadata: {
      title: 'Reviewed Contract 2026',
      author: 'UVORA QA',
      subject: 'Group 1.3 Markup Verification',
      keywords: 'pdf, markup, unicode',
    },
    limits: mobileLimits,
  });

  // Reopen the ACTUAL exported PDF with BOTH pdf-lib AND pdfjs-dist!
  const reopenedMarkupLib = await PDFDocument.load(markupResult.bytes);
  let hasEmbeddedNotoSubsetFont = false;
  let hasEmbeddedFontDescriptor = false;
  for (const [, obj] of reopenedMarkupLib.context.enumerateIndirectObjects()) {
    const repr = obj.toString();
    if (repr.includes('/FontDescriptor')) {
      hasEmbeddedFontDescriptor = true;
    }
    if (repr.includes('NotoSans') && repr.includes('/BaseFont')) {
      hasEmbeddedNotoSubsetFont = true;
    }
  }
  const hasSubsetFontEmbedded = hasEmbeddedNotoSubsetFont && hasEmbeddedFontDescriptor;
  const reopenedMarkupSession = await loadPdfDocumentSession(markupResult.bytes, {
    fileName: markupResult.summary.fileName,
    limits: mobileLimits,
  });
  const reopenedMarkupText = await reopenedMarkupSession.extractAllText();
  await reopenedMarkupSession.destroy();
  const p1Extracted = reopenedMarkupText.pages[0]?.text ?? '';
  const p2Extracted = reopenedMarkupText.pages[1]?.text ?? '';
  const sourceUnmutated =
    markupSourceBytes.byteLength === markupSourceSnapshotCopy.byteLength &&
    markupSourceBytes.every((b, idx) => b === markupSourceSnapshotCopy[idx]);

  check(
    markupResult.pageCount === 2 &&
      markupResult.appliedAnnotationCount === 6 &&
      markupResult.embeddedUnicodeFont &&
      markupResult.usedSubsetEmbedding &&
      markupResult.bytes.byteLength > markupSourceBytes.byteLength &&
      markupResult.bytes.byteLength < 90_000 && // subset embedding stays compact (<90 KB vs 608 KB raw TTF)
      hasSubsetFontEmbedded &&
      reopenedMarkupLib.getTitle() === 'Reviewed Contract 2026' &&
      reopenedMarkupLib.getAuthor() === 'UVORA QA' &&
      reopenedMarkupLib.getSubject() === 'Group 1.3 Markup Verification' &&
      p1Extracted.includes('Café') &&
      p1Extracted.includes('€49') &&
      p1Extracted.includes('₹500') &&
      p1Extracted.includes('Łódź') &&
      p1Extracted.includes('Αθήνα') &&
      p1Extracted.includes('Привет') &&
      p1Extracted.includes('CONFIDENTIAL') &&
      p1Extracted.includes('1 / 2') &&
      p2Extracted.includes('₹999') &&
      p2Extracted.includes('€12') &&
      p2Extracted.includes('Łódź') &&
      p2Extracted.includes('2 / 2') &&
      sourceUnmutated,
    'Group 1.3 PdfMarkup: reopened PDF confirms subset-embedded Noto Sans, ₹/€/Ł/Latin/Greek/Cyrillic text, 90° page numbers, watermark, PNG stamp, metadata, and source immutability'
  );

  // 14E. Markup Undo/Clear isolation, signature validation, unsupported glyph rejection, encrypted PDF guard & cancellation
  const afterUndoP0 = undoLastAnnotationOnPage(markupAnnotations, 0);
  const afterClearP0 = clearAnnotationsOnPage(markupAnnotations, 0);
  let badSigCode = '';
  try {
    validateSignatureImageBytes(enc.encode('not-an-image'), 'fake.png');
  } catch (err) {
    badSigCode = normalizeUnknownFileError(err).code;
  }
  let oversizeSigCode = '';
  try {
    const bigPng = new Uint8Array(2 * 1024 * 1024 + 64);
    bigPng.set(validPng2x2, 0);
    validateSignatureImageBytes(bigPng, 'huge.png');
  } catch (err) {
    oversizeSigCode = normalizeUnknownFileError(err).code;
  }
  let markupUnsupportedGlyphCode = '';
  try {
    await exportMarkedUpPdf({
      sourceBytes: markupSourceBytes,
      sourceFileName: 'contract.pdf',
      watermark: {
        enabled: true,
        text: 'DRAFT 中文 🚀',
        fontSizePt: 36,
        colorHex: '#334155',
        opacity: 0.2,
        angleDegrees: 35,
        layout: 'diagonal-center',
      },
      limits: mobileLimits,
    });
  } catch (err) {
    markupUnsupportedGlyphCode = normalizeUnknownFileError(err).code;
  }
  const markupCancelAc = new AbortController();
  markupCancelAc.abort();
  let markupCancelCode = '';
  try {
    await exportMarkedUpPdf({
      sourceBytes: markupSourceBytes,
      sourceFileName: 'contract.pdf',
      annotations: markupAnnotations,
      signal: markupCancelAc.signal,
      limits: mobileLimits,
    });
  } catch (err) {
    markupCancelCode = normalizeUnknownFileError(err).code;
  }
  check(
    afterUndoP0.length === 5 &&
      !afterUndoP0.some((a) => a.id === 'sig-1') &&
      afterUndoP0.some((a) => a.id === 'txt-2') &&
      afterClearP0.length === 1 &&
      afterClearP0[0].pageIndex === 1 &&
      formatPageNumberLabel(2, 5, 'page-of') === 'Page 2 of 5' &&
      validateSignatureImageBytes(validPng2x2, 'sig.png') === 'png' &&
      validateSignatureImageBytes(validJpg1x1, 'sig.jpg') === 'jpeg' &&
      badSigCode === 'UNSUPPORTED_FORMAT' &&
      oversizeSigCode === 'SIZE_EXCEEDED' &&
      markupUnsupportedGlyphCode === 'FONT_ENCODING_ERROR' &&
      markupCancelCode === 'CANCELLED',
    'Group 1.3 PdfMarkup: per-page Undo/Clear, signature PNG/JPEG magic & 2 MB guards, unsupported-glyph rejection, and AbortSignal cancellation pass'
  );

  // 14F. PDF Convert — Images -> PDF (A4, Fit-to-Image, reorder, rotation, WebP transcode hook, caps & cancellation)
  const imgItems = [
    { id: 'i1', fileName: 'first.png', bytes: validPng2x2, rotation: 0 as const },
    { id: 'i2', fileName: 'second.jpg', bytes: validJpg1x1, rotation: 90 as const },
    { id: 'i3', fileName: 'third.png', bytes: validPng2x2, rotation: 180 as const },
  ];
  const reorderedImages = reorderImageQueue(imgItems, 2, 0);
  const a4ImagesRes = await imagesToPdf({
    images: reorderedImages,
    pageSize: 'a4',
    orientation: 'portrait',
    margin: 'standard',
    outputFileName: 'receipts-pack.pdf',
    limits: mobileLimits,
  });
  const reopenedA4Doc = await PDFDocument.load(a4ImagesRes.bytes);
  const a4Page0 = reopenedA4Doc.getPage(0).getSize();

  const fitImagesRes = await imagesToPdf({
    images: [
      { id: 'f1', fileName: 'square.png', bytes: validPng2x2 },
      { id: 'f2', fileName: 'pixel.jpg', bytes: validJpg1x1 },
    ],
    pageSize: 'fit-image',
    orientation: 'auto',
    margin: 'none',
    limits: mobileLimits,
  });
  const reopenedFitDoc = await PDFDocument.load(fitImagesRes.bytes);

  // WebP magic-byte header (RIFF....WEBP) using custom transcoder hook in Node
  const fakeWebpHeader = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
  ]);
  const webpPdfRes = await imagesToPdf({
    images: [{ id: 'w1', fileName: 'photo.webp', bytes: fakeWebpHeader }],
    pageSize: 'letter',
    orientation: 'auto',
    margin: 'small',
    limits: mobileLimits,
    transcodeWebpToPng: async () => validPng2x2,
  });

  let badImgConvertCode = '';
  try {
    await imagesToPdf({
      images: [{ id: 'bad', fileName: 'fake.png', bytes: enc.encode('<html>not png</html>') }],
      pageSize: 'a4',
      orientation: 'auto',
      margin: 'standard',
      limits: mobileLimits,
    });
  } catch (err) {
    badImgConvertCode = normalizeUnknownFileError(err).code;
  }
  let tooManyImgCode = '';
  try {
    const overBatch = Array.from({ length: MAX_IMAGES_TO_PDF_COUNT + 1 }, (_, i) => ({
      id: `m-${i}`,
      fileName: `img-${i}.png`,
      bytes: validPng2x2,
    }));
    await imagesToPdf({
      images: overBatch,
      pageSize: 'a4',
      orientation: 'auto',
      margin: 'standard',
      limits: mobileLimits,
    });
  } catch (err) {
    tooManyImgCode = normalizeUnknownFileError(err).code;
  }

  check(
    reorderedImages[0].id === 'i3' &&
      reorderedImages[1].id === 'i1' &&
      reorderedImages[2].id === 'i2' &&
      a4ImagesRes.pageCount === 3 &&
      reopenedA4Doc.getPageCount() === 3 &&
      Math.abs(a4Page0.width - 595.28) < 0.5 &&
      Math.abs(a4Page0.height - 841.89) < 0.5 &&
      reopenedFitDoc.getPageCount() === 2 &&
      webpPdfRes.pageCount === 1 &&
      webpPdfRes.transcodedWebpCount === 1 &&
      badImgConvertCode === 'UNSUPPORTED_FORMAT' &&
      tooManyImgCode === 'BATCH_LIMIT_EXCEEDED',
    'Group 1.3 PdfConvert (Images->PDF): verifies A4/Letter/Fit sizing, reorder, rotation, WebP transcoding, spoofed image & batch-count guards'
  );

  // 14G. PDF Convert — PDF -> Images device page-cap & range guards
  let mobileHighDpiCapCode = '';
  try {
    resolveAndValidatePdfImagePageIndices(50, '', 2, mobileLimits);
  } catch (err) {
    mobileHighDpiCapCode = normalizeUnknownFileError(err).code;
  }
  let invalidRangeCode = '';
  try {
    resolveAndValidatePdfImagePageIndices(10, '5-2', 1, mobileLimits);
  } catch (err) {
    invalidRangeCode = normalizeUnknownFileError(err).code;
  }
  const validRangeIndices = resolveAndValidatePdfImagePageIndices(10, '1-3, 5', 2, mobileLimits);
  check(
    getPdfToImagesPageCap(2, mobileLimits) === 20 &&
      getPdfToImagesPageCap(1, mobileLimits) === 40 &&
      getPdfToImagesPageCap(2, desktopLimits) === 60 &&
      mobileHighDpiCapCode === 'MEMORY_LIMIT' &&
      invalidRangeCode === 'UNSUPPORTED_FORMAT' &&
      validRangeIndices.join(',') === '0,1,2,4',
    'Group 1.3 PdfConvert (PDF->Images): enforces mobile/desktop page ceilings and strict 1-based page range validation'
  );

  // 14H. PDF Convert — UTF-8 Text/Markdown -> Paginated PDF + REAL PDF reopen Unicode check + unsupported glyph guard
  const longUnicodeMarkdown = [
    '# UVORA Multilingual Specification',
    '',
    '## Currencies & Scripts',
    '- Indian Rupee: ₹1,250.50 and Euro: €49.90',
    '- Polish & Accented Latin: Łódź, Café, naïve, über, señor',
    '- Greek: Αθήνα Ω β',
    '- Cyrillic: Привет мир',
    '',
    '> Quoted note with em-dash — verified locally.',
    '',
    '```',
    'const locale = "₹ € Ł Αθήνα Привет";',
    '```',
    '',
    ...Array.from(
      { length: 48 },
      (_, idx) =>
        `Paragraph ${idx + 1}: Café €${idx + 10} ₹${(idx + 1) * 100} Łódź Αθήνα Привет — local pagination line wrapping verification across multiple pages.`
    ),
  ].join('\n');

  const mdPdfResult = await textMarkdownToPdf({
    text: longUnicodeMarkdown,
    mode: 'markdown',
    pageSize: 'a4',
    margin: 'standard',
    fontSizePt: 11,
    documentTitle: 'UVORA Unicode Report',
    includePageNumbers: true,
    outputFileName: 'unicode-report.pdf',
  });

  const reopenedMdSession = await loadPdfDocumentSession(mdPdfResult.bytes, {
    fileName: mdPdfResult.summary.fileName,
    limits: mobileLimits,
  });
  const reopenedMdText = await reopenedMdSession.extractAllText();
  await reopenedMdSession.destroy();
  const fullMdExtracted = reopenedMdText.pages.map((p) => p.text).join('\n');

  let mdUnsupportedGlyphCode = '';
  try {
    await textMarkdownToPdf({
      text: 'Hello ₹ €\nUnsupported CJK: 中文 and Devanagari: नमस्ते',
      mode: 'plain',
      pageSize: 'a4',
      margin: 'standard',
    });
  } catch (err) {
    mdUnsupportedGlyphCode = normalizeUnknownFileError(err).code;
  }

  let mdOversizeCode = '';
  try {
    await textMarkdownToPdf({
      text: 'a'.repeat(MAX_TEXT_TO_PDF_BYTES + 16),
      mode: 'plain',
      pageSize: 'a4',
      margin: 'standard',
    });
  } catch (err) {
    mdOversizeCode = normalizeUnknownFileError(err).code;
  }

  const mdCancelAc = new AbortController();
  mdCancelAc.abort();
  let mdCancelCode = '';
  try {
    await textMarkdownToPdf({
      text: 'Cancel test',
      mode: 'plain',
      pageSize: 'a4',
      margin: 'standard',
      signal: mdCancelAc.signal,
    });
  } catch (err) {
    mdCancelCode = normalizeUnknownFileError(err).code;
  }

  check(
    mdPdfResult.pageCount >= 2 &&
      mdPdfResult.usedSubsetEmbedding &&
      mdPdfResult.embeddedFontFamily.includes('Noto Sans') &&
      fullMdExtracted.includes('UVORA Unicode Report') &&
      fullMdExtracted.includes('₹1,250.50') &&
      fullMdExtracted.includes('€49.90') &&
      fullMdExtracted.includes('Łódź') &&
      fullMdExtracted.includes('Café') &&
      fullMdExtracted.includes('Αθήνα') &&
      fullMdExtracted.includes('Привет мир') &&
      fullMdExtracted.includes(`Page 1 / ${mdPdfResult.pageCount}`) &&
      mdUnsupportedGlyphCode === 'FONT_ENCODING_ERROR' &&
      mdOversizeCode === 'SIZE_EXCEEDED' &&
      mdCancelCode === 'CANCELLED',
    'Group 1.3 PdfConvert (Text/MD->PDF): multi-page UTF-8 Markdown PDF reopens cleanly with ₹/€/Ł/Latin/Greek/Cyrillic and rejects unsupported glyphs & oversize inputs'
  );

  // 14I. UVORA V1.0 Capability Registry Check (PDF + Document Reader + Spreadsheet Viewer active)
  const g13MarkupCap = getFileProductCapability('file-pdf-markup');
  const g13ConvertCap = getFileProductCapability('file-pdf-convert');
  const g14DocCap = getFileProductCapability('file-doc-reader-convert');
  const g14TableCap = getFileProductCapability('file-table-studio');
  check(
    g13MarkupCap.implementationStatus === 'active' &&
      g13MarkupCap.routePath === '/spaces/tools/pdf-markup' &&
      g13ConvertCap.implementationStatus === 'active' &&
      g13ConvertCap.routePath === '/spaces/tools/pdf-convert' &&
      g14DocCap.implementationStatus === 'active' &&
      g14DocCap.routePath === '/spaces/tools/document-reader' &&
      g14TableCap.implementationStatus === 'active' &&
      g14TableCap.routePath === '/spaces/tools/spreadsheet-viewer',
    'UVORA V1.0 Scope: PDF Markup, PDF Convert, Document Reader, and Spreadsheet Viewer are active on dedicated routes'
  );

  // 14J. Remediation Regression (Defect 1): Rectangle preview stroke-width parity without altering exported PDF geometry
  const markupViewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/features/files/PdfMarkupView.tsx'),
    'utf8'
  );
  const rectOnlyExport = await exportMarkedUpPdf({
    sourceBytes: markupSourceBytes,
    sourceFileName: 'rect-geometry.pdf',
    annotations: [
      {
        id: 'rect-parity-1',
        kind: 'rect',
        pageIndex: 0,
        rect: { x: 0.1, y: 0.2, width: 0.3, height: 0.15 },
        colorHex: '#2563EB',
        strokeWidthPt: 3,
      },
    ],
    limits: mobileLimits,
  });
  const reopenedRectDoc = await PDFDocument.load(rectOnlyExport.bytes);
  check(
    computePreviewStrokeWidthPx(3, 1) === 3 &&
      computePreviewStrokeWidthPx(3, 1.5) === 4.5 &&
      computePreviewStrokeWidthPx(3, 2) === 6 &&
      computePreviewStrokeWidthPx(1.75, 0.75) === 1.5 &&
      !markupViewSrc.includes('strokeWidthPt * 0.16') &&
      markupViewSrc.includes('computePreviewStrokeWidthPx(item.strokeWidthPt, zoom)') &&
      markupViewSrc.includes('computePreviewStrokeWidthPx(activePreset.strokePt, zoom)') &&
      rectOnlyExport.appliedAnnotationCount === 1 &&
      reopenedRectDoc.getPageCount() === 2,
    'Group 1.3 Defect 1 Regression: rectangle preview stroke scales consistently with zoom and freehand without altering exported PDF geometry'
  );

  // 14K. Remediation Regression (Defect 2): Tiled watermark preview accurately matches exported 5-point tiled layout
  const tiledCenters = getWatermarkPreviewCenters('tiled-grid');
  const diagonalCenters = getWatermarkPreviewCenters('diagonal-center');
  const tiledExport = await exportMarkedUpPdf({
    sourceBytes: markupSourceBytes,
    sourceFileName: 'tiled-wm.pdf',
    watermark: {
      enabled: true,
      text: 'UVORA-TILED-MARK',
      fontSizePt: 28,
      colorHex: '#475569',
      opacity: 0.2,
      angleDegrees: 35,
      layout: 'tiled-grid',
    },
    limits: mobileLimits,
  });
  const tiledSession = await loadPdfDocumentSession(tiledExport.bytes, {
    fileName: tiledExport.summary.fileName,
    limits: mobileLimits,
  });
  const tiledExtracted = await tiledSession.extractAllText();
  await tiledSession.destroy();
  const page1TiledMatches = (tiledExtracted.pages[0]?.text.match(/UVORA-TILED-MARK/g) ?? []).length;
  check(
    tiledCenters === TILED_WATERMARK_CENTERS &&
      tiledCenters.length === 5 &&
      diagonalCenters.length === 1 &&
      diagonalCenters[0][0] === 0.5 &&
      diagonalCenters[0][1] === 0.5 &&
      page1TiledMatches === 5 &&
      markupViewSrc.includes('getWatermarkPreviewCenters(watermark.layout)'),
    'Group 1.3 Defect 2 Regression: tiled-grid watermark preview and exported PDF both place all 5 centered tiles from shared layout coordinates'
  );

  // 14L. Remediation Regression (Defect 3): Mobile Text Note popover clamps strictly inside available viewport
  const mobileEdgeTap = computeClampedTextPopoverPosition({
    anchorX: 330,
    anchorY: 430,
    containerWidth: 336,
    containerHeight: 460,
    desiredWidth: 260,
    estimatedHeight: 224,
    padding: 8,
  });
  const ultraNarrowTap = computeClampedTextPopoverPosition({
    anchorX: 200,
    anchorY: 180,
    containerWidth: 240,
    containerHeight: 320,
    desiredWidth: 260,
    estimatedHeight: 224,
    padding: 8,
  });
  const desktopMidTap = computeClampedTextPopoverPosition({
    anchorX: 300,
    anchorY: 180,
    containerWidth: 900,
    containerHeight: 620,
    desiredWidth: 260,
    estimatedHeight: 224,
    padding: 8,
  });
  check(
    mobileEdgeTap.left >= 8 &&
      mobileEdgeTap.left + mobileEdgeTap.width <= 336 - 8 &&
      mobileEdgeTap.top >= 8 &&
      mobileEdgeTap.top + 224 <= 460 - 8 &&
      ultraNarrowTap.width <= 240 - 16 &&
      ultraNarrowTap.left === 8 &&
      ultraNarrowTap.left + ultraNarrowTap.width <= 240 - 8 &&
      desktopMidTap.left === 300 &&
      desktopMidTap.top === 180 &&
      desktopMidTap.width === 260 &&
      markupViewSrc.includes('computeClampedTextPopoverPosition') &&
      !markupViewSrc.includes('Math.min(62, pendingTextAnchor.x'),
    'Group 1.3 Defect 3 Regression: Text Note popover stays strictly clamped within narrow mobile and edge-tap viewports'
  );

  // 14M. Remediation Regression (Defect 4): Single-page PDF-to-image downloads image directly; multi-page preserves ZIP
  const convertViewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/features/files/PdfConvertView.tsx'),
    'utf8'
  );
  const singlePagePdfDoc = await PDFDocument.create();
  singlePagePdfDoc.addPage([595.28, 841.89]);
  const singlePagePdfBytes = await singlePagePdfDoc.save();

  const singlePagePngRes = await pdfPagesToImages({
    sourceBytes: singlePagePdfBytes,
    sourceFileName: 'invoice.pdf',
    format: 'png',
    scale: 1,
    limits: mobileLimits,
    rasterizePageOverride: async () => ({
      bytes: validPng2x2,
      widthPx: 2,
      heightPx: 2,
    }),
  });
  const singleSelectedRangeJpgRes = await pdfPagesToImages({
    sourceBytes: markupSourceBytes,
    sourceFileName: 'contract.pdf',
    format: 'jpeg',
    scale: 1,
    pageRangeExpression: '2',
    limits: mobileLimits,
    rasterizePageOverride: async () => ({
      bytes: validJpg1x1,
      widthPx: 1,
      heightPx: 1,
    }),
  });
  const multiPagePngRes = await pdfPagesToImages({
    sourceBytes: markupSourceBytes,
    sourceFileName: 'contract.pdf',
    format: 'png',
    scale: 1,
    limits: mobileLimits,
    rasterizePageOverride: async () => ({
      bytes: validPng2x2,
      widthPx: 2,
      heightPx: 2,
    }),
  });
  const multiZipReopened = multiPagePngRes.zipBundle
    ? await JSZip.loadAsync(multiPagePngRes.zipBundle.bytes)
    : null;
  check(
    !shouldBundlePdfImagesAsZip(1) &&
      shouldBundlePdfImagesAsZip(2) &&
      singlePagePngRes.zipBundle === null &&
      singlePagePngRes.images.length === 1 &&
      singlePagePngRes.summary.fileName.endsWith('.png') &&
      singlePagePngRes.images[0].blob.type === 'image/png' &&
      singleSelectedRangeJpgRes.zipBundle === null &&
      singleSelectedRangeJpgRes.images.length === 1 &&
      singleSelectedRangeJpgRes.images[0].pageNumber === 2 &&
      singleSelectedRangeJpgRes.summary.fileName.endsWith('.jpg') &&
      singleSelectedRangeJpgRes.images[0].blob.type === 'image/jpeg' &&
      multiPagePngRes.zipBundle !== null &&
      multiPagePngRes.images.length === 2 &&
      multiPagePngRes.summary.fileName.endsWith('.zip') &&
      Boolean(multiZipReopened?.file('page-001.png')) &&
      Boolean(multiZipReopened?.file('page-002.png')) &&
      !convertViewSrc.includes('buildZip: true'),
    'Group 1.3 Defect 4 Regression: single-page PDF-to-image downloads PNG/JPG directly while multi-page output bundles into a valid ZIP'
  );

  // 14N. Remediation Regression (Defect 5): Clear SIZE_EXCEEDED error when TXT/Markdown input exceeds 500 KB
  const exactLimitErr = validateTextFilePreRead({
    name: 'exact-500kb.md',
    size: MAX_TEXT_TO_PDF_BYTES,
  });
  const overLimitTextErr = validateTextFilePreRead({
    name: 'oversized-notes.md',
    size: MAX_TEXT_TO_PDF_BYTES + 1,
  });
  check(
    exactLimitErr === null &&
      overLimitTextErr !== null &&
      overLimitTextErr.code === 'SIZE_EXCEEDED' &&
      overLimitTextErr.detail.includes('oversized-notes.md') &&
      convertViewSrc.includes('validateTextFilePreRead(file)') &&
      convertViewSrc.includes('setTextLoadError(preReadError)') &&
      convertViewSrc.includes('oversizeEditorTextError'),
    'Group 1.3 Defect 5 Regression: TXT/Markdown inputs over 500 KB produce a clear SIZE_EXCEEDED alert before reading'
  );

  // 14O. Remediation Regression (Defect 6): Image file.size and cumulative batch limits reject oversized files BEFORE calling arrayBuffer()
  let oversizedReadCalls = 0;
  let overBatchReadCalls = 0;
  let overCountReadCalls = 0;
  let emptyReadCalls = 0;
  let validReadCalls = 0;

  const makeSpyImageFile = (
    name: string,
    size: number,
    onRead: () => ArrayBuffer
  ): PreReadImageFileLike => ({
    name,
    size,
    arrayBuffer: async () => onRead(),
  });

  const validPngCopyBuf = validPng2x2.buffer.slice(
    validPng2x2.byteOffset,
    validPng2x2.byteOffset + validPng2x2.byteLength
  ) as ArrayBuffer;

  const singleOversizeRes = await validateAndReadImageFilesPreRead(
    [
      makeSpyImageFile('valid-small.png', validPng2x2.byteLength, () => {
        validReadCalls += 1;
        return validPngCopyBuf;
      }),
      makeSpyImageFile('huge-photo.png', mobileLimits.standardHardLimitBytes + 4096, () => {
        oversizedReadCalls += 1;
        throw new Error('Oversized file arrayBuffer() must never be called');
      }),
    ],
    { existingCount: 0, existingTotalBytes: 0, limits: mobileLimits }
  );

  const batchOverflowRes = await validateAndReadImageFilesPreRead(
    [
      makeSpyImageFile('batch-pusher.jpg', 20_000, () => {
        overBatchReadCalls += 1;
        throw new Error('Batch-exceeding file arrayBuffer() must never be called');
      }),
    ],
    {
      existingCount: 2,
      existingTotalBytes: mobileLimits.totalBatchLimitBytes - 10_000,
      limits: mobileLimits,
    }
  );

  const countOverflowRes = await validateAndReadImageFilesPreRead(
    [
      makeSpyImageFile('31st-image.png', 1024, () => {
        overCountReadCalls += 1;
        throw new Error('Count-exceeding file arrayBuffer() must never be called');
      }),
    ],
    {
      existingCount: MAX_IMAGES_TO_PDF_COUNT,
      existingTotalBytes: 100_000,
      limits: mobileLimits,
    }
  );

  const emptyImgRes = await validateAndReadImageFilesPreRead(
    [
      makeSpyImageFile('empty.png', 0, () => {
        emptyReadCalls += 1;
        throw new Error('Empty file arrayBuffer() must never be called');
      }),
    ],
    { existingCount: 0, existingTotalBytes: 0, limits: mobileLimits }
  );

  check(
    validReadCalls === 1 &&
      oversizedReadCalls === 0 &&
      overBatchReadCalls === 0 &&
      overCountReadCalls === 0 &&
      emptyReadCalls === 0 &&
      singleOversizeRes.loaded.length === 1 &&
      singleOversizeRes.rejectedCount === 1 &&
      singleOversizeRes.rejectedError?.code === 'SIZE_EXCEEDED' &&
      batchOverflowRes.loaded.length === 0 &&
      batchOverflowRes.rejectedError?.code === 'BATCH_LIMIT_EXCEEDED' &&
      countOverflowRes.loaded.length === 0 &&
      countOverflowRes.rejectedError?.code === 'BATCH_LIMIT_EXCEEDED' &&
      emptyImgRes.loaded.length === 0 &&
      emptyImgRes.rejectedError?.code === 'EMPTY_FILE' &&
      convertViewSrc.includes('validateAndReadImageFilesPreRead(files,'),
    'Group 1.3 Defect 6 Regression: oversized, over-batch, over-count, and empty images are rejected strictly before arrayBuffer() is called'
  );

  // =========================================================================
  // 15. P0 PRODUCTION STABILITY REMEDIATION REGRESSIONS
  // =========================================================================

  // 15A. Actual React hook-level regression tests for useFileTask (TDZ, snapshots, cancel, stale-run, reset, unmount)
  function mountReactHookForTest<T>(useHook: () => T) {
    type EffectRecord = {
      deps: unknown[] | undefined;
      create: () => void | (() => void);
      cleanup?: void | (() => void);
    };
    const internals = (
      React as unknown as {
        __CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE: { H: unknown };
      }
    ).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;

    const slots: unknown[] = [];
    const pendingEffects: Array<{ idx: number; create: () => void | (() => void); deps: unknown[] | undefined }> = [];
    let cursor = 0;
    let mounted = true;
    let renderCount = 0;
    let currentValue!: T;

    const depsChanged = (prev: unknown[] | undefined, next: unknown[] | undefined) => {
      if (!prev || !next || prev.length !== next.length) return true;
      for (let i = 0; i < prev.length; i += 1) {
        if (!Object.is(prev[i], next[i])) return true;
      }
      return false;
    };

    const dispatcher = {
      useState<S>(initial: S | (() => S)) {
        const idx = cursor++;
        if (!(idx in slots)) {
          slots[idx] = typeof initial === 'function' ? (initial as () => S)() : initial;
        }
        const setState = (next: S | ((prev: S) => S)) => {
          const prev = slots[idx] as S;
          const resolved = typeof next === 'function' ? (next as (p: S) => S)(prev) : next;
          if (!Object.is(prev, resolved)) {
            slots[idx] = resolved;
            if (mounted) render();
          }
        };
        return [slots[idx] as S, setState] as const;
      },
      useRef<R>(initial: R) {
        const idx = cursor++;
        if (!(idx in slots)) {
          slots[idx] = { current: initial };
        }
        return slots[idx] as { current: R };
      },
      useCallback<F extends (...args: never[]) => unknown>(fn: F, deps: unknown[]) {
        const idx = cursor++;
        const prev = slots[idx] as { fn: F; deps: unknown[] } | undefined;
        if (!prev || depsChanged(prev.deps, deps)) {
          slots[idx] = { fn, deps };
        }
        return (slots[idx] as { fn: F }).fn;
      },
      useMemo<V>(factory: () => V, deps: unknown[] | undefined) {
        const idx = cursor++;
        const prev = slots[idx] as { val: V; deps?: unknown[] } | undefined;
        if (!prev || depsChanged(prev.deps, deps)) {
          slots[idx] = { val: factory(), deps };
        }
        return (slots[idx] as { val: V }).val;
      },
      useEffect(create: () => void | (() => void), deps?: unknown[]) {
        const idx = cursor++;
        const prev = slots[idx] as EffectRecord | undefined;
        if (!prev || depsChanged(prev.deps, deps)) {
          pendingEffects.push({ idx, create, deps });
        }
      },
    };

    const render = () => {
      cursor = 0;
      const prevDispatcher = internals.H;
      internals.H = dispatcher;
      try {
        currentValue = useHook();
        renderCount += 1;
      } finally {
        internals.H = prevDispatcher;
      }
      while (pendingEffects.length > 0) {
        const eff = pendingEffects.shift()!;
        const existing = slots[eff.idx] as EffectRecord | undefined;
        if (existing?.cleanup) existing.cleanup();
        const cleanup = eff.create();
        slots[eff.idx] = { deps: eff.deps, create: eff.create, cleanup };
      }
    };

    render();

    return {
      get current() {
        return currentValue;
      },
      get renderCount() {
        return renderCount;
      },
      unmount() {
        mounted = false;
        for (const slot of slots) {
          if (slot && typeof slot === 'object' && 'cleanup' in slot) {
            const rec = slot as EffectRecord;
            if (typeof rec.cleanup === 'function') rec.cleanup();
          }
        }
      },
    };
  }

  // 15A-1: Initial state, synchronous 'running' snapshot without TDZ crash, progress, and success
  const hook1 = mountReactHookForTest(() => useFileTask<string>());
  check(
    hook1.current.snapshot.phase === 'idle' && !hook1.current.isBusy,
    'P0 useFileTask Hook: initializes in idle phase with isBusy=false'
  );

  let releaseRun1!: (value: string) => void;
  let capturedCtx1: { reportProgress: (completed: number, total: number, label: string) => void } | null = null;
  let syncTdzError: unknown = null;
  let run1Promise: Promise<unknown> | null = null;
  try {
    run1Promise = hook1.current.run(
      (ctx) =>
        new Promise<string>((resolve) => {
          capturedCtx1 = ctx;
          releaseRun1 = resolve;
        }),
      'Inspecting file…'
    );
  } catch (err) {
    syncTdzError = err;
  }

  check(
    syncTdzError === null &&
      hook1.current.snapshot.phase === 'running' &&
      hook1.current.snapshot.progress?.stageLabel === 'Inspecting file…' &&
      hook1.current.isBusy === true,
    'P0 useFileTask Hook: run() emits synchronous initial running snapshot without ReferenceError TDZ crash'
  );

  (capturedCtx1 as { reportProgress: (completed: number, total: number, label: string) => void } | null)?.reportProgress(
    3,
    5,
    'Computing SHA-256…'
  );
  check(
    hook1.current.snapshot.phase === 'running' &&
      hook1.current.snapshot.progress?.percent === 60 &&
      hook1.current.snapshot.progress?.stageLabel === 'Computing SHA-256…',
    'P0 useFileTask Hook: progress updates re-render hook state accurately'
  );

  releaseRun1('sha256-ok');
  await run1Promise;
  check(
    hook1.current.snapshot.phase === 'succeeded' &&
      hook1.current.snapshot.result === 'sha256-ok' &&
      hook1.current.isBusy === false,
    'P0 useFileTask Hook: resolves into succeeded state with result and isBusy=false'
  );

  // 15A-2: Failure propagation
  const hookFailSnap = await hook1.current.run(async () => {
    throw new UvoraFileError(createStructuredFileError('CORRUPT_INPUT', 'Damaged payload'));
  }, 'Validating…');
  check(
    hookFailSnap.phase === 'failed' &&
      hook1.current.snapshot.phase === 'failed' &&
      hook1.current.snapshot.error?.code === 'CORRUPT_INPUT' &&
      hook1.current.isBusy === false,
    'P0 useFileTask Hook: captures structured UvoraFileError into failed state'
  );

  // 15A-3: Cancellation & cleanup
  let cancelCleanupCalled = false;
  const cancelRunPromise = hook1.current.run(async (ctx) => {
    ctx.registerCleanup(() => {
      cancelCleanupCalled = true;
    });
    await new Promise((r) => setTimeout(r, 40));
    throwIfAborted(ctx.signal);
    return 'never-reached';
  }, 'Running cancellable task…');
  hook1.current.cancel();
  const cancelledSnap = await cancelRunPromise;
  check(
    cancelledSnap.phase === 'cancelled' &&
      hook1.current.snapshot.phase === 'cancelled' &&
      hook1.current.snapshot.error?.code === 'CANCELLED' &&
      cancelCleanupCalled &&
      hook1.current.isBusy === false,
    'P0 useFileTask Hook: cancel() aborts active task, triggers cleanup, and updates React state to cancelled'
  );

  // 15A-4: Overlapping stale-run protection
  let finishStale!: (v: string) => void;
  let finishFresh!: (v: string) => void;
  let staleAborted = false;
  const stalePromise = hook1.current.run(
    (ctx) =>
      new Promise<string>((resolve) => {
        ctx.signal.addEventListener('abort', () => {
          staleAborted = true;
        });
        finishStale = resolve;
      }),
    'Stale run 1'
  );
  const freshPromise = hook1.current.run(
    () =>
      new Promise<string>((resolve) => {
        finishFresh = resolve;
      }),
    'Fresh run 2'
  );
  check(
    staleAborted &&
      hook1.current.snapshot.phase === 'running' &&
      hook1.current.snapshot.progress?.stageLabel === 'Fresh run 2',
    'P0 useFileTask Hook: starting overlapping run cancels prior run and reflects only the newest run'
  );
  finishStale('stale-result');
  await stalePromise;
  check(
    hook1.current.snapshot.phase === 'running' &&
      hook1.current.snapshot.progress?.stageLabel === 'Fresh run 2',
    'P0 useFileTask Hook: late settlement of cancelled stale run does not overwrite newer active run'
  );
  finishFresh('fresh-result');
  await freshPromise;
  check(
    hook1.current.snapshot.phase === 'succeeded' &&
      hook1.current.snapshot.result === 'fresh-result',
    'P0 useFileTask Hook: newest overlapping run commits its succeeded result cleanly'
  );

  // 15A-5: reset() while busy returns to idle without cancelled overwrite
  const resetBusyPromise = hook1.current.run(async (ctx) => {
    await new Promise((r) => setTimeout(r, 30));
    throwIfAborted(ctx.signal);
    return 'should-not-commit';
  }, 'Busy before reset');
  hook1.current.reset();
  await resetBusyPromise;
  check(
    hook1.current.snapshot.phase === 'idle' && hook1.current.isBusy === false,
    'P0 useFileTask Hook: reset() during an active task cancels it and keeps hook state cleanly idle'
  );

  // 15A-6: Unmount cancels active task and suppresses post-unmount state updates
  let unmountAborted = false;
  let unmountSettle!: (v: string) => void;
  const unmountPromise = hook1.current.run(
    (ctx) =>
      new Promise<string>((resolve) => {
        ctx.signal.addEventListener('abort', () => {
          unmountAborted = true;
        });
        unmountSettle = resolve;
      }),
    'Active before unmount'
  );
  const rendersBeforeUnmount = hook1.renderCount;
  hook1.unmount();
  unmountSettle('post-unmount');
  await unmountPromise;
  check(
    unmountAborted && hook1.renderCount === rendersBeforeUnmount,
    'P0 useFileTask Hook: unmount cancels active task and emits zero post-unmount React state updates'
  );

  // 15B. Stale-chunk deployment recovery & ErrorBoundary regressions
  check(
    isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://uvora.pages.dev/assets/ToolsPage-abc.js')) &&
      isChunkLoadError(new Error('Importing a module script failed.')) &&
      isChunkLoadError(new Error('Unable to preload CSS for /assets/ToolsPage-abc.css')) &&
      isChunkLoadError({ name: 'ChunkLoadError', message: 'Loading chunk 4 failed' }) &&
      !isChunkLoadError(new ReferenceError("Cannot access 'handle' before initialization")) &&
      !isChunkLoadError(new Error('Regular rendering bug')),
    'P0 ChunkRecovery: accurately distinguishes chunk/preload errors from normal runtime errors'
  );

  const memStore = new Map<string, string>();
  const chunkMockStorage = {
    getItem: (k: string) => memStore.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memStore.set(k, v);
    },
    removeItem: (k: string) => {
      memStore.delete(k);
    },
  };
  let reloadCount = 0;
  const t0 = 1_700_000_000_000;
  const firstReload = attemptGuardedChunkReload({
    pathname: '/spaces/tools',
    storage: chunkMockStorage,
    reload: () => {
      reloadCount += 1;
    },
    now: t0,
  });
  const secondImmediateReload = attemptGuardedChunkReload({
    pathname: '/spaces/tools',
    storage: chunkMockStorage,
    reload: () => {
      reloadCount += 1;
    },
    now: t0 + 2_000,
  });
  const differentPathReload = attemptGuardedChunkReload({
    pathname: '/spaces/tools/pdf-viewer',
    storage: chunkMockStorage,
    reload: () => {
      reloadCount += 1;
    },
    now: t0 + 3_000,
  });
  const afterCooldownReload = attemptGuardedChunkReload({
    pathname: '/spaces/tools/pdf-viewer',
    storage: chunkMockStorage,
    reload: () => {
      reloadCount += 1;
    },
    now: t0 + 3_000 + CHUNK_RELOAD_COOLDOWN_MS + 100,
  });
  check(
    firstReload === true &&
      secondImmediateReload === false &&
      differentPathReload === true &&
      afterCooldownReload === true &&
      reloadCount === 3 &&
      memStore.has(CHUNK_RELOAD_STORAGE_KEY) &&
      !canAttemptChunkReload('/spaces/tools/pdf-viewer', chunkMockStorage, t0 + 3_000 + CHUNK_RELOAD_COOLDOWN_MS + 200),
    'P0 ChunkRecovery: one-shot guarded reload prevents infinite reload loops while allowing fresh path or post-cooldown recovery'
  );

  const redactedMsg = sanitizeDiagnosticMessage(
    'Failed loading blob:https://uvora.pages.dev/secret-id?token=abc and data:application/pdf;base64,JVBERi0xLjQ='
  );
  const safeDiag = formatSafeErrorDiagnostics(
    new TypeError('Failed to fetch dynamically imported module: /assets/ToolsPage-old.js?secret=1'),
    { pathname: '/spaces/tools?q=private', source: 'vite:preloadError' }
  );
  check(
    !redactedMsg.includes('JVBERi0') &&
      !redactedMsg.includes('token=abc') &&
      redactedMsg.includes('blob:[redacted]') &&
      redactedMsg.includes('data:[redacted]') &&
      safeDiag.code === 'UVORA-CHUNK-LOAD' &&
      safeDiag.route === '/spaces/tools' &&
      !safeDiag.message.includes('secret=1'),
    'P0 ChunkRecovery: production error diagnostics redact blob/data URIs and query parameters'
  );

  // Test installVitePreloadErrorRecovery listener dispatch + preventDefault + loop suppression
  const listenerStore = new Map<string, string>();
  const listenerStorage = {
    getItem: (k: string) => listenerStore.get(k) ?? null,
    setItem: (k: string, v: string) => {
      listenerStore.set(k, v);
    },
  };
  let preloadReloadCalls = 0;
  const preloadListeners: Array<(ev: Event) => void> = [];
  const fakeWindow = {
    location: {
      pathname: '/spaces/tools',
      reload: () => {
        preloadReloadCalls += 1;
      },
    },
    addEventListener: (name: string, fn: (ev: Event) => void) => {
      if (name === 'vite:preloadError') preloadListeners.push(fn);
    },
    removeEventListener: (name: string, fn: (ev: Event) => void) => {
      if (name === 'vite:preloadError') {
        const idx = preloadListeners.indexOf(fn);
        if (idx >= 0) preloadListeners.splice(idx, 1);
      }
    },
  } as unknown as Window;

  const uninstallPreload = installVitePreloadErrorRecovery(fakeWindow, {
    storage: listenerStorage,
  });
  let ev1Prevented = false;
  let ev2Prevented = false;
  for (const fn of [...preloadListeners]) {
    fn({
      payload: new TypeError('Failed to fetch dynamically imported module'),
      preventDefault: () => {
        ev1Prevented = true;
      },
    } as unknown as Event);
  }
  for (const fn of [...preloadListeners]) {
    fn({
      payload: new TypeError('Failed to fetch dynamically imported module'),
      preventDefault: () => {
        ev2Prevented = true;
      },
    } as unknown as Event);
  }
  uninstallPreload();

  const mainTsxSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/main.tsx'), 'utf8');
  const appShellSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/app/layouts/AppShell.tsx'), 'utf8');
  const errorBoundarySrc = fs.readFileSync(path.resolve(process.cwd(), 'src/app/layouts/ErrorBoundary.tsx'), 'utf8');
  check(
    preloadReloadCalls === 1 &&
      ev1Prevented &&
      !ev2Prevented &&
      preloadListeners.length === 0 &&
      mainTsxSrc.includes('installVitePreloadErrorRecovery()') &&
      appShellSrc.includes('<ErrorBoundary resetKey={pathname} variant="route">') &&
      errorBoundarySrc.includes('componentDidUpdate') &&
      errorBoundarySrc.includes('isChunkLoadError'),
    'P0 ChunkRecovery: vite:preloadError reloads once, prevents loop on repeat, and AppShell mounts route-scoped resetting ErrorBoundary'
  );

  // 15C. Cloudflare Pages asset 404 fallback & caching rules
  const redirectsPath = path.resolve(process.cwd(), 'public/_redirects');
  const redirectsContent = fs.existsSync(redirectsPath) ? fs.readFileSync(redirectsPath, 'utf8') : '';
  const hasCatchAllRedirect = redirectsContent
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .some((l) => l.startsWith('/*') || /\b200\b$/.test(l));
  const root404Exists = fs.existsSync(path.resolve(process.cwd(), 'public/404.html'));
  const assets404Exists = fs.existsSync(path.resolve(process.cwd(), 'public/assets/404.html'));
  const fonts404Exists = fs.existsSync(path.resolve(process.cwd(), 'public/fonts/404.html'));
  const headersContent = fs.readFileSync(path.resolve(process.cwd(), 'public/_headers'), 'utf8');
  check(
    !hasCatchAllRedirect &&
      !root404Exists &&
      assets404Exists &&
      fonts404Exists &&
      headersContent.includes('Cache-Control: public, max-age=0, must-revalidate') &&
      headersContent.includes('/index.html') &&
      headersContent.includes('/assets/*\n  ! Cache-Control\n  Cache-Control: public, max-age=31536000, immutable') &&
      headersContent.includes('/assets/404.html\n  ! Cache-Control\n  Cache-Control: no-store') &&
      headersContent.includes('/fonts/404.html\n  ! Cache-Control\n  Cache-Control: no-store'),
    'P0 Cloudflare Pages: native SPA fallback preserved (no root 404.html, no catch-all _redirects), subdirectory 404.html returns 404 for missing assets, and headers revalidate HTML while scoping immutable strictly to /assets/*'
  );

  // 15D. Legacy PDF.js migration (single legacy bundle across entire app)
  const pdfCanvasRendererSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/lib/files/pdfCanvasRenderer.ts'),
    'utf8'
  );
  check(
    pdfCanvasRendererSrc.includes("pdfjs-dist/legacy/build/pdf.mjs") &&
      pdfCanvasRendererSrc.includes("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url") &&
      !pdfCanvasRendererSrc.includes("pdfjs-dist/build/pdf.worker") &&
      !pdfCanvasRendererSrc.includes("import('pdfjs-dist')"),
    'P0 PDF.js Legacy Migration: pdfCanvasRenderer uses official legacy build and legacy local worker matching pdfDocumentEngine'
  );

  // 15E. Dedicated Group 1.1–1.3 route titles & breadcrumbs regressions
  const expectedDedicatedRoutes: Array<{ path: string; expectedTitlePart: string }> = [
    { path: '/spaces/tools/file-inspector-hash', expectedTitlePart: 'File Inspector & Hash Calculator' },
    { path: '/spaces/tools/zip-archive-studio', expectedTitlePart: 'ZIP Archive Inspector & Creator' },
    { path: '/spaces/tools/pdf-viewer', expectedTitlePart: 'PDF Viewer & Reader' },
    { path: '/spaces/tools/pdf-organizer', expectedTitlePart: 'PDF Organizer (Merge, Split & Reorder)' },
    { path: '/spaces/tools/pdf-markup', expectedTitlePart: 'PDF Markup & Watermark' },
    { path: '/spaces/tools/pdf-convert', expectedTitlePart: 'PDF Converter' },
  ];

  for (const item of expectedDedicatedRoutes) {
    const cap = getFileProductCapabilityByRoute(item.path);
    const docMeta = resolveRouteMetadata(item.path, '', []);
    const barMeta = getRouteMeta(item.path);
    check(
      cap !== undefined &&
        docMeta.title === `${item.expectedTitlePart} · Tools · UVORA` &&
        !docMeta.title.includes('Not Found') &&
        barMeta.title === item.expectedTitlePart &&
        barMeta.mobileTitle === cap.shortTitle &&
        barMeta.parentPath === '/spaces/tools' &&
        barMeta.crumbs.length === 3 &&
        barMeta.crumbs[0].label === 'Spaces' &&
        barMeta.crumbs[1].label === 'Tools' &&
        barMeta.crumbs[2].label === item.expectedTitlePart,
      `P0/P1 Route Metadata: ${item.path} resolves accurate title, mobile shortTitle, and breadcrumbs`
    );
  }

  // Confirm active V1.0 document-reader route resolves metadata while truly nonexistent routes stay Not Found
  const docReaderMeta = resolveRouteMetadata('/spaces/tools/document-reader', '', []);
  const docReaderBarMeta = getRouteMeta('/spaces/tools/document-reader');
  const nonexistentMeta = getRouteMeta('/spaces/tools/does-not-exist-xyz');
  const existingToolMeta = resolveRouteMetadata('/spaces/tools/universal-file-workspace', '', []);
  const existingToolBarMeta = getRouteMeta('/spaces/tools/universal-file-workspace');
  check(
    getFileProductCapabilityByRoute('/spaces/tools/document-reader')?.id === 'file-doc-reader-convert' &&
      !docReaderMeta.title.includes('Not Found') &&
      docReaderBarMeta.parentPath === '/spaces/tools' &&
      nonexistentMeta.title === 'Page Not Found' &&
      existingToolMeta.title.includes('Universal File Workspace') &&
      existingToolBarMeta.mobileTitle === 'Tools' &&
      !existingToolMeta.title.includes('Not Found'),
    'V1.0 Route Metadata: resolves active tool routes including document-reader while keeping unknown routes honestly Not Found'
  );

  // =========================================================================
  // 16. P1 Mobile Reliability, Usability & Acceptance Hardening Regressions
  // =========================================================================

  // 16A. Narrow 320px Fit-to-Width scaling prevents horizontal canvas overflow
  const narrowReaderFit = computePdfFitScale(595.28, 841.89, 228, 440, 'fit-width', 0.25, 2.5);
  const narrowMarkupFit = computePdfFitScale(595.28, 841.89, 248, 440, 'fit-width', 0.25, 1.5);
  const ultraNarrowFit = computePdfFitScale(841.89, 595.28, 160, 440, 'fit-width', 0.25, 1.5);
  check(
    narrowReaderFit * 595.28 <= 229 &&
      narrowMarkupFit * 595.28 <= 249 &&
      ultraNarrowFit >= 0.25 &&
      narrowReaderFit < 0.4,
    'P1 Mobile Fit-to-Width: narrow 320px stages scale below legacy 0.4 floor without overflowing container'
  );

  // 16B. GlassModal dynamic viewport (dvh) & safe-area top inset constraints
  const glassModalSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ui/GlassModal.tsx'),
    'utf8'
  );
  check(
    glassModalSrc.includes('dvh') &&
      !glassModalSrc.includes('90vh') &&
      !glassModalSrc.includes('92vh') &&
      !glassModalSrc.includes('88vh') &&
      glassModalSrc.includes('env(safe-area-inset-top'),
    'P1 Mobile Modals: GlassModal uses dynamic dvh height ceilings and safe-area top clearance'
  );

  // 16C. PDF Viewer & PDF Markup eliminate competing vertical inner scroll boxes and auto-fit mobile widths
  const pdfReaderViewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/features/files/PdfReaderView.tsx'),
    'utf8'
  );
  const pdfMarkupViewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/features/files/PdfMarkupView.tsx'),
    'utf8'
  );
  check(
    !pdfReaderViewSrc.includes('max-h-[76vh]') &&
      !pdfMarkupViewSrc.includes('max-h-[72vh]') &&
      pdfMarkupViewSrc.includes("zoomMode === 'fit'") &&
      pdfMarkupViewSrc.includes('scrollIntoView') &&
      pdfMarkupViewSrc.includes('grid-cols-1 sm:grid-cols-3') &&
      pdfMarkupViewSrc.includes('grid-cols-1 sm:grid-cols-2'),
    'P1 PDF Mobile Usability: removes competing vertical stage scroll caps, enables default Fit-to-Width in Markup, centers Text Note popover, and stacks mobile overlay grids'
  );

  // 16D. useFileTask stabilizes returned reference via useMemo & Inspector/ZIP mobile safety fixes
  const useFileTaskSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/lib/files/core/useFileTask.ts'),
    'utf8'
  );
  const inspectorViewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/features/files/FileInspectorHashView.tsx'),
    'utf8'
  );
  const zipViewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/features/files/ZipArchiveStudioView.tsx'),
    'utf8'
  );
  check(
    useFileTaskSrc.includes('useMemo(') &&
      inspectorViewSrc.includes('sm:max-w-[280px] min-w-0 max-w-full') &&
      inspectorViewSrc.includes('if (next.length === 0)') &&
      zipViewSrc.includes('finally {\n      setExtractingPath(null);') &&
      zipViewSrc.includes('min-w-[44px]'),
    'P1 Hook & View Stability: useFileTask memoizes handle, Inspector prevents Compare select overflow, and ZIP Studio cleans extraction state safely'
  );

  // =========================================================================
  // 17. UVORA V1.0 BALANCED FILE STUDIO ENGINES & SECURITY CHECKS
  // =========================================================================

  // 17A. HTML & SVG Sanitizer (XSS, scripts, event handlers, javascript:, DOCTYPE/ENTITY)
  const dirtyHtml = `
    <div>
      <h1>Report</h1>
      <p onclick="alert(1)" style="color:red">Hello <a href="https://example.com">Safe</a> <a href="javascript:alert(2)">Bad</a></p>
      <script>alert('xss')</script>
      <iframe src="https://evil.test"></iframe>
      <img src="https://tracker.test/p.png" onerror="alert(3)" />
    </div>
  `;
  const htmlSanitized = sanitizeUntrustedHtml(dirtyHtml);
  check(
    !htmlSanitized.safeHtml.toLowerCase().includes('<script') &&
      !htmlSanitized.safeHtml.toLowerCase().includes('<iframe') &&
      !htmlSanitized.safeHtml.toLowerCase().includes('onclick') &&
      !htmlSanitized.safeHtml.toLowerCase().includes('onerror') &&
      !htmlSanitized.safeHtml.toLowerCase().includes('javascript:') &&
      htmlSanitized.safeHtml.includes('Hello') &&
      htmlSanitized.removedElements >= 2 &&
      htmlSanitized.removedAttributes >= 2 &&
      isSafeAnchorHref('https://example.com') &&
      isSafeAnchorHref('mailto:test@example.com') &&
      !isSafeAnchorHref('javascript:alert(1)') &&
      !isSafeAnchorHref('data:text/html,<script>x</script>'),
    'V1.0 HTML Sanitizer (Node fallback): strips script/iframe/event-handlers/style/unsafe URLs while keeping safe text'
  );

  const dirtySvg = `<!DOCTYPE svg [<!ENTITY xxe "boom">]><svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>`;
  let svgDtdBlocked = false;
  try {
    sanitizeUntrustedSvg(dirtySvg);
  } catch (err) {
    svgDtdBlocked = /dtd|entity/i.test(err instanceof Error ? err.message : '');
  }
  const scriptSvg = `<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(2)</script><rect width="10" height="10"/></svg>`;
  const svgSanitized = sanitizeUntrustedSvg(scriptSvg);
  check(
    svgDtdBlocked &&
      !svgSanitized.safeHtml.toLowerCase().includes('<script') &&
      !svgSanitized.safeHtml.toLowerCase().includes('onload'),
    'V1.0 SVG Sanitizer: throws on DOCTYPE/ENTITY and strips script/event handlers'
  );

  // 17B. XML Formatter & XXE Protection
  const validXml = `<root><item id="1">Alpha</item><item id="2">Beta</item></root>`;
  const xmlPretty = validateAndFormatXml(validXml, 2);
  const xmlMin = validateAndFormatXml(xmlPretty.ok ? xmlPretty.output : '', 0);
  const xmlBad = validateAndFormatXml('<root><unclosed></root>', 2);
  const xmlXxe = validateAndFormatXml('<?xml version="1.0"?><!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><foo>&xxe;</foo>', 2);
  check(
    xmlPretty.ok &&
      xmlPretty.rootTag === 'root' &&
      xmlPretty.elementCount === 3 &&
      xmlPretty.output.includes('\n  <item') &&
      xmlMin.ok &&
      !xmlMin.output.includes('\n') &&
      !xmlBad.ok &&
      !xmlXxe.ok &&
      /doctype|entity/i.test(xmlXxe.error),
    'V1.0 XML Engine: pretty-prints, minifies, reports counts, rejects malformed XML, and blocks DOCTYPE/ENTITY XXE'
  );

  // 17C. Spreadsheet Engine: RFC-4180 CSV/TSV, leading zeros, header toggle, formula neutralization
  const v1CsvSample = `id,name,notes,formula\n00123,"Alice, Bob","Line 1\nLine 2",=CMD|' /C calc'!A0\n00456,Charlie,Plain,+1+2`;
  const v1ParsedCsv = parseDelimitedRecords(v1CsvSample, ',');
  const tableWithHeader = recordsToSpreadsheetTable(v1ParsedCsv, true);
  const tableNoHeader = recordsToSpreadsheetTable(v1ParsedCsv, false);
  const exportedSafeCsv = serializeSpreadsheetTable(tableWithHeader, {
    format: 'csv',
    includeHeaders: true,
    protectFormulas: true,
  });
  const exportedJson = spreadsheetTableToJson(tableWithHeader);
  check(
    v1ParsedCsv.length === 3 &&
      tableWithHeader.headers[0] === 'id' &&
      tableWithHeader.rows[0][0] === '00123' &&
      tableWithHeader.rows[0][1] === 'Alice, Bob' &&
      tableWithHeader.rows[0][2] === 'Line 1\nLine 2' &&
      tableNoHeader.rows.length === 3 &&
      tableNoHeader.hasExplicitHeader === false &&
      neutralizeFormulaCell('=SUM(A1:A2)').neutralized &&
      neutralizeFormulaCell('@evil').neutralized &&
      !neutralizeFormulaCell('normal').neutralized &&
      exportedSafeCsv.neutralizedCells === 2 &&
      exportedSafeCsv.content.includes("'=CMD") &&
      exportedJson.includes('"00123"'),
    'V1.0 Spreadsheet Engine: preserves RFC-4180 quotes/newlines/leading zeros, supports header toggle, and neutralizes formula injection on export'
  );

  // 17D. Multi-sheet XLSX & ODS Readers (built with JSZip)
  const v1XlsxZip = new JSZip();
  v1XlsxZip.file(
    'xl/workbook.xml',
    `<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Sales" sheetId="1" r:id="rId1"/><sheet name="Summary" sheetId="2" r:id="rId2"/></sheets></workbook>`
  );
  v1XlsxZip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/></Relationships>`
  );
  v1XlsxZip.file(
    'xl/sharedStrings.xml',
    `<?xml version="1.0"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>Region</t></si><si><t>North</t></si><si><t>Total</t></si></sst>`
  );
  v1XlsxZip.file(
    'xl/worksheets/sheet1.xml',
    `<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>2</v></c></row><row r="2"><c r="A2" t="s"><v>1</v></c><c r="B2"><f>10+20</f><v>30</v></c></row></sheetData></worksheet>`
  );
  v1XlsxZip.file(
    'xl/worksheets/sheet2.xml',
    `<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>OK</t></is></c></row></sheetData></worksheet>`
  );
  v1XlsxZip.file('xl/vbaProject.bin', new Uint8Array([1, 2, 3]));
  const v1XlsxBuf = await v1XlsxZip.generateAsync({ type: 'arraybuffer' });
  const xlsxParsed = await readXlsxWorkbookSafely(v1XlsxBuf);
  check(
    xlsxParsed.format === 'xlsx' &&
      xlsxParsed.sheets.length === 2 &&
      xlsxParsed.sheets[0].name === 'Sales' &&
      xlsxParsed.sheets[0].table.rows[0]?.[0] === 'North' &&
      xlsxParsed.sheets[0].table.rows[0]?.[1] === '30' &&
      xlsxParsed.hasMacros &&
      xlsxParsed.hasFormulas &&
      xlsxParsed.sheets[1].name === 'Summary',
    'V1.0 XLSX Reader: reads multi-sheet XML, shared strings, cached formula values, and flags macros safely'
  );

  const odsZip = new JSZip();
  odsZip.file(
    'content.xml',
    `<?xml version="1.0"?><office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"><office:body><office:spreadsheet><table:table table:name="SheetOne"><table:table-row><table:table-cell><text:p>ColA</text:p></table:table-cell><table:table-cell><text:p>ColB</text:p></table:table-cell></table:table-row><table:table-row><table:table-cell><text:p>42</text:p></table:table-cell><table:table-cell table:formula="of:=1+1"><text:p>2</text:p></table:table-cell></table:table-row></table:table></office:spreadsheet></office:body></office:document-content>`
  );
  const odsBuf = await odsZip.generateAsync({ type: 'arraybuffer' });
  if (typeof DOMParser !== 'undefined') {
    const odsParsed = await readOdsWorkbookSafely(odsBuf);
    check(
      odsParsed.format === 'ods' &&
        odsParsed.sheets.length === 1 &&
        odsParsed.sheets[0].name === 'SheetOne' &&
        odsParsed.sheets[0].table.rows[0]?.[0] === '42' &&
        odsParsed.hasFormulas,
      'V1.0 ODS Reader: parses OpenDocument worksheets and cached formula values safely'
    );
  } else {
    let odsNodeMsg = '';
    try {
      await readOdsWorkbookSafely(odsBuf);
    } catch (err) {
      odsNodeMsg = err instanceof Error ? err.message : '';
    }
    check(
      /DOMParser/i.test(odsNodeMsg),
      'V1.0 ODS Reader (Node): fails explicitly when browser DOMParser is absent'
    );
  }

  // 17E. Safe Read-Only DOCX Reader (built with JSZip)
  const v1DocxZip = new JSZip();
  v1DocxZip.file(
    'word/document.xml',
    `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Project Brief</w:t></w:r></w:p><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Bold intro</w:t></w:r><w:r><w:t> text.</w:t></w:r></w:p><w:tbl><w:tr><w:tc><w:p><w:r><w:t>Key</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Value</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body></w:document>`
  );
  v1DocxZip.file('word/vbaProject.bin', new Uint8Array([0, 1]));
  const v1DocxBuf = await v1DocxZip.generateAsync({ type: 'arraybuffer' });
  const docxParsed = await readDocxSafely(v1DocxBuf);
  check(
    docxParsed.plainText.includes('Project Brief') &&
      docxParsed.markdown.includes('# Project Brief') &&
      (typeof DOMParser === 'undefined' || docxParsed.markdown.includes('**Bold intro**')) &&
      docxParsed.hasMacros &&
      docxParsed.wordCount >= 4,
    'V1.0 DOCX Reader: extracts text/headings safely and detects macro payload (full DOM tables/runs verified in Chromium)'
  );

  // 17F. Image File Engine (pure aspect ratio, GIF animation detection, transform bounds)
  const singleFrameGif = new Uint8Array([
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00,
    0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x02, 0x00,
    0x3b,
  ]);
  const twoFrameGif = new Uint8Array([
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00,
    0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x02, 0x00,
    0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x02, 0x00,
    0x3b,
  ]);
  const validSpec = validateImageTransformSpec({
    sourceWidth: 1920,
    sourceHeight: 1080,
    cropX: 0,
    cropY: 0,
    cropWidth: 1920,
    cropHeight: 1080,
    targetWidth: 1280,
    targetHeight: 720,
    outputFormat: 'image/webp',
    quality: 0.85,
    jpegBackgroundHex: '#FFFFFF',
    maxEdgePx: DEFAULT_IMAGE_MAX_EDGE_DESKTOP,
  });
  const oversizeSpec = validateImageTransformSpec({
    sourceWidth: 1000,
    sourceHeight: 1000,
    cropX: 0,
    cropY: 0,
    cropWidth: 1000,
    cropHeight: 1000,
    targetWidth: DEFAULT_IMAGE_MAX_EDGE_MOBILE + 500,
    targetHeight: 1000,
    outputFormat: 'image/png',
    quality: 0.9,
    jpegBackgroundHex: '#FFFFFF',
    maxEdgePx: DEFAULT_IMAGE_MAX_EDGE_MOBILE,
  });
  check(
    formatAspectRatio(1920, 1080) === '16:9' &&
      !detectAnimatedGifBytes(singleFrameGif) &&
      detectAnimatedGifBytes(twoFrameGif) &&
      getExtensionForImageMime('image/jpeg') === 'jpg' &&
      validSpec.ok &&
      !oversizeSpec.ok,
    'V1.0 Image Engine: computes aspect ratio, detects animated GIF frames, and enforces mobile/desktop pixel limits'
  );

  // 17G. V1.0 Honesty & Safety Static Source Checks (zero sample buttons, sandboxed HTML preview)
  const plainTextViewSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/features/files/PlainTextEditorView.tsx'),
    'utf8'
  );
  const newViewFiles = [
    'PlainTextEditorView.tsx',
    'DocxReaderView.tsx',
    'TextUtilitiesView.tsx',
    'CsvTsvViewerView.tsx',
    'SpreadsheetViewerView.tsx',
    'ImageInspectorView.tsx',
    'ImageConverterView.tsx',
    'FileCompareView.tsx',
    'JsonFileFormatterView.tsx',
    'XmlFormatterView.tsx',
    'Base64UtilityView.tsx',
  ];
  const anyUnsafeHtmlSink = newViewFiles.some((f) =>
    fs.readFileSync(path.resolve(process.cwd(), 'src/features/files', f), 'utf8').includes('dangerouslySetInnerHTML')
  );
  const existingViewFiles = [
    'FileInspectorHashView.tsx',
    'ZipArchiveStudioView.tsx',
    'PdfReaderView.tsx',
    'PdfOrganizerView.tsx',
    'PdfMarkupView.tsx',
    'PdfConvertView.tsx',
  ];
  const anySampleButtonRemaining = existingViewFiles.some((f) =>
    fs.readFileSync(path.resolve(process.cwd(), 'src/features/files', f), 'utf8').includes('onLoadSample')
  );
  check(
    !anyUnsafeHtmlSink &&
      !anySampleButtonRemaining &&
      plainTextViewSrc.includes('sandbox=""') &&
      plainTextViewSrc.includes('srcDoc='),
    'V1.0 Safety & Honesty: zero dangerouslySetInnerHTML across all new views, HTML preview is sandboxed, and zero sample file loaders remain in File Studio views'
  );

  // ---------------------------------------------------------------------------
  // 18. UVORA V1 KNOWLEDGE & DISCOVERY ECOSYSTEM VERIFICATION
  // ---------------------------------------------------------------------------
  check(
    DISCOVER_TOOLS.length === 30 &&
      DISCOVER_CATEGORIES.length === 10 &&
      DISCOVER_COLLECTIONS.length === 6 &&
      HOW_TO_GUIDES.length === 11 &&
      TECH_ARTICLES.length === 6 &&
      EXPLAINER_ARTICLES.length === 7,
    `Knowledge Ecosystem: expected 30 Discover / 10 categories / 6 collections / 11 How-To / 6 Tech / 7 Explainers (got ${DISCOVER_TOOLS.length}/${DISCOVER_CATEGORIES.length}/${DISCOVER_COLLECTIONS.length}/${HOW_TO_GUIDES.length}/${TECH_ARTICLES.length}/${EXPLAINER_ARTICLES.length})`
  );

  // Zero empty Discover categories (primary or secondary)
  const emptyCategories = DISCOVER_CATEGORIES.filter(
    (c) => !DISCOVER_TOOLS.some((t) => t.primaryCategory === c.id || t.secondaryCategories.includes(c.id))
  );
  check(emptyCategories.length === 0, 'Knowledge Ecosystem: zero empty Discover categories');

  // Unique slugs across all collections
  const uniqueSet = (arr: string[]) => new Set(arr).size === arr.length;
  check(
    uniqueSet(DISCOVER_TOOLS.map((t) => t.slug)) &&
      uniqueSet(HOW_TO_GUIDES.map((g) => g.slug)) &&
      uniqueSet(TECH_ARTICLES.map((a) => a.slug)) &&
      uniqueSet(EXPLAINER_ARTICLES.map((e) => e.slug)),
    'Knowledge Ecosystem: all slugs are strictly unique inside Discover, How-To, Tech, and Explainers'
  );

  // All official URLs are HTTPS and zero fake star-rating fields exist
  check(
    DISCOVER_TOOLS.every(
      (t) =>
        t.officialUrl.startsWith('https://') &&
        t.sources.every((s) => s.url.startsWith('https://')) &&
        !('rating' in t) &&
        !('stars' in t) &&
        !('userCount' in t)
    ),
    'Knowledge Ecosystem: every Discover entry uses HTTPS official URLs and contains zero fake ratings or user counts'
  );

  // Full cross-link integrity across Discover, How-To, Tech, Explainers & File Studio routes
  const discoverSlugs = new Set(DISCOVER_TOOLS.map((t) => t.slug));
  const guideSlugs = new Set(HOW_TO_GUIDES.map((g) => g.slug));
  const techSlugs = new Set(TECH_ARTICLES.map((a) => a.slug));
  const explainerSlugs = new Set(EXPLAINER_ARTICLES.map((e) => e.slug));
  const studioRoutes = new Set(ACTIVE_FILE_STUDIO_PRODUCTS.map((t) => t.routePath));

  const brokenCrossLinks: string[] = [];
  for (const t of DISCOVER_TOOLS) {
    for (const alt of t.alternatives) if (!discoverSlugs.has(alt)) brokenCrossLinks.push(`discover:${t.slug}->alt:${alt}`);
    for (const g of t.relatedGuideSlugs) if (!guideSlugs.has(g)) brokenCrossLinks.push(`discover:${t.slug}->guide:${g}`);
    for (const p of t.relatedUvoraStudioPaths) if (!studioRoutes.has(p)) brokenCrossLinks.push(`discover:${t.slug}->studio:${p}`);
  }
  for (const col of DISCOVER_COLLECTIONS) {
    for (const s of col.toolSlugs) if (!discoverSlugs.has(s)) brokenCrossLinks.push(`collection:${col.slug}->${s}`);
  }
  for (const g of HOW_TO_GUIDES) {
    for (const s of g.relatedDiscoverSlugs) if (!discoverSlugs.has(s)) brokenCrossLinks.push(`guide:${g.slug}->discover:${s}`);
    for (const s of g.relatedGuideSlugs) if (!guideSlugs.has(s)) brokenCrossLinks.push(`guide:${g.slug}->guide:${s}`);
    for (const s of g.relatedExplainerSlugs) if (!explainerSlugs.has(s)) brokenCrossLinks.push(`guide:${g.slug}->explainer:${s}`);
  }
  for (const a of TECH_ARTICLES) {
    for (const s of a.relatedDiscoverSlugs) if (!discoverSlugs.has(s)) brokenCrossLinks.push(`tech:${a.slug}->discover:${s}`);
    for (const s of a.relatedExplainerSlugs) if (!explainerSlugs.has(s)) brokenCrossLinks.push(`tech:${a.slug}->explainer:${s}`);
    for (const s of a.relatedGuideSlugs) if (!guideSlugs.has(s)) brokenCrossLinks.push(`tech:${a.slug}->guide:${s}`);
  }
  for (const e of EXPLAINER_ARTICLES) {
    for (const s of e.relatedDiscoverSlugs) if (!discoverSlugs.has(s)) brokenCrossLinks.push(`explainer:${e.slug}->discover:${s}`);
    for (const s of e.relatedGuideSlugs) if (!guideSlugs.has(s)) brokenCrossLinks.push(`explainer:${e.slug}->guide:${s}`);
    for (const s of e.relatedTechSlugs) if (!techSlugs.has(s)) brokenCrossLinks.push(`explainer:${e.slug}->tech:${s}`);
  }
  check(
    brokenCrossLinks.length === 0,
    `Knowledge Ecosystem: zero broken cross-links (${brokenCrossLinks.join(', ')})`
  );

  // Unified search spans all 5 content ecosystems
  const allUnified = searchKnowledgeEcosystem('');
  const pdfSearch = searchKnowledgeEcosystem('pdf');
  const kindsFound = new Set(allUnified.map((r) => r.kind));
  check(
    allUnified.length === 17 + 30 + 11 + 6 + 7 &&
      kindsFound.has('studio-tool') &&
      kindsFound.has('discover-tool') &&
      kindsFound.has('how-to') &&
      kindsFound.has('tech') &&
      kindsFound.has('explainer') &&
      pdfSearch.length >= 5,
    'Knowledge Ecosystem: unified search indexes all 71 items across all 5 content types'
  );

  // Routes, metadata & JSON-LD checks
  const routesSource = fs.readFileSync(path.resolve(process.cwd(), 'src/app/routes.tsx'), 'utf8');
  const requiredRouteSnippets = [
    'path="discover/:slug"',
    'path="how-to"',
    'path="how-to/:slug"',
    'path="tech"',
    'path="tech/:slug"',
    'path="explainers"',
    'path="explainers/:slug"',
    'path="explore"',
    'path="copyright"',
    'path="editorial-policy"',
    'path="about/editorial-policy"',
    'path="corrections"',
  ];
  check(
    requiredRouteSnippets.every((r) => routesSource.includes(r)),
    'Knowledge Ecosystem: all canonical knowledge, alias, and policy routes registered in AppRoutes'
  );

  const sampleMetaChecks = [
    resolveRouteMetadata('/discover/claude', '', []),
    resolveRouteMetadata('/how-to/merge-and-split-pdfs-locally', '', []),
    resolveRouteMetadata('/tech/browser-local-file-tools-web-platform', '', []),
    resolveRouteMetadata('/explainers/local-vs-cloud-file-processing', '', []),
    resolveRouteMetadata('/copyright', '', []),
    resolveRouteMetadata('/editorial-policy', '', []),
  ];
  check(
    sampleMetaChecks.every((m) => !m.title.includes('Not Found') && m.canonicalPath.startsWith('/') && Boolean(m.jsonLd)),
    'Knowledge Ecosystem: resolveRouteMetadata returns titles, canonical paths, and JSON-LD for all new route families'
  );

  // Zero dangerouslySetInnerHTML across all new knowledge & policy pages and metadata hook
  const knowledgeFiles = [
    'src/components/knowledge/KnowledgeShared.tsx',
    'src/pages/DiscoverPage.tsx',
    'src/pages/knowledge/DiscoverToolDetailPage.tsx',
    'src/pages/knowledge/HowToIndexPage.tsx',
    'src/pages/knowledge/HowToDetailPage.tsx',
    'src/pages/knowledge/TechIndexPage.tsx',
    'src/pages/knowledge/TechArticlePage.tsx',
    'src/pages/knowledge/ExplainersIndexPage.tsx',
    'src/pages/knowledge/ExplainerDetailPage.tsx',
    'src/pages/CopyrightPage.tsx',
    'src/pages/EditorialPolicyPage.tsx',
    'src/hooks/useDocumentMetadata.ts',
  ];
  const unsafeKnowledgeFile = knowledgeFiles.find((rel) =>
    fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8').includes('dangerouslySetInnerHTML')
  );
  check(
    !unsafeKnowledgeFile,
    `Knowledge Ecosystem Safety: zero dangerouslySetInnerHTML across all new pages & SEO hook (${unsafeKnowledgeFile ?? 'clean'})`
  );

  // Robots & sitemap files exist and reference real domain
  const robotsTxt = fs.readFileSync(path.resolve(process.cwd(), 'public/robots.txt'), 'utf8');
  const sitemapXml = fs.readFileSync(path.resolve(process.cwd(), 'public/sitemap.xml'), 'utf8');
  check(
    robotsTxt.includes('Sitemap: https://uvora.pages.dev/sitemap.xml') &&
      sitemapXml.includes('<loc>https://uvora.pages.dev/discover/claude</loc>') &&
      sitemapXml.includes('<loc>https://uvora.pages.dev/how-to/merge-and-split-pdfs-locally</loc>') &&
      sitemapXml.includes('<loc>https://uvora.pages.dev/tech/browser-local-file-tools-web-platform</loc>') &&
      sitemapXml.includes('<loc>https://uvora.pages.dev/explainers/local-vs-cloud-file-processing</loc>'),
    'Knowledge Ecosystem SEO: public/robots.txt and public/sitemap.xml cover all canonical V1 sections'
  );

  console.log(`UVORA VERIFICATION SUITE PASSED: ${passed} assertions verified.`);
}

runSuite().catch((err) => {
  console.error(err);
  process.exit(1);
});
