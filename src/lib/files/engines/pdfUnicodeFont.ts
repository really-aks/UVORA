/**
 * Lazy-loaded local Unicode PDF font & strict glyph-coverage validator for UVORA Group 1.3.
 *
 * Design & Compliance Guarantees:
 * - `@pdf-lib/fontkit` is loaded ONLY via dynamic `import('@pdf-lib/fontkit')` so the initial
 *   UVORA application bundle pays zero fontkit cost.
 * - Loads unmodified `NotoSans-Regular.ttf` (SIL OFL 1.1, license notice at `public/fonts/OFL.txt`)
 *   strictly from the local origin (`/fonts/NotoSans-Regular.ttf`) — zero external CDN requests.
 * - Embeds with `{ subset: true }` so exported PDFs only include glyphs actually used (~15–35 KB).
 * - Checks EVERY non-whitespace Unicode code point before PDF embedding. If any character is not
 *   present in the bundled Noto Sans font (e.g., CJK, Devanagari, Arabic, emoji), throws a clear
 *   `FONT_ENCODING_ERROR` listing the exact unsupported characters and code points.
 * - NEVER silently strips, drops, or replaces unsupported Unicode characters.
 */

import type { PDFDocument, PDFFont } from 'pdf-lib';
import {
  UvoraFileError,
  createStructuredFileError,
  throwIfAborted,
} from '../core';

export const LOCAL_NOTO_SANS_FONT_URL = '/fonts/NotoSans-Regular.ttf';
export const LOCAL_NOTO_SANS_LICENSE_URL = '/fonts/OFL.txt';

export interface UnsupportedGlyphInfo {
  char: string;
  codePoint: number;
  codePointHex: string;
}

export interface UnicodeFontCoverageReport {
  supported: boolean;
  unsupportedGlyphs: UnsupportedGlyphInfo[];
}

interface FontkitGlyphChecker {
  familyName?: string;
  numGlyphs?: number;
  hasGlyphForCodePoint: (codePoint: number) => boolean;
}

interface FontkitModuleLike {
  create: (buffer: Uint8Array) => FontkitGlyphChecker;
}

export interface LoadedUnicodeFontBundle {
  fontkit: FontkitModuleLike;
  fontBytes: Uint8Array;
  checker: FontkitGlyphChecker;
  familyName: string;
  glyphCount: number;
}

export interface LoadUnicodeFontOptions {
  signal?: AbortSignal;
  /** Optional override for deterministic testing or preloaded font bytes */
  fontBytesOverride?: Uint8Array;
  /** Optional custom font URL (defaults to `/fonts/NotoSans-Regular.ttf`) */
  fontUrl?: string;
}

let cachedFontBytesPromise: Promise<Uint8Array> | null = null;
let cachedFontkitPromise: Promise<FontkitModuleLike> | null = null;
let cachedChecker: FontkitGlyphChecker | null = null;

/**
 * Dynamically imports `@pdf-lib/fontkit` so it stays strictly out of the initial app chunk.
 */
async function loadFontkitDynamic(): Promise<FontkitModuleLike> {
  if (!cachedFontkitPromise) {
    cachedFontkitPromise = import('@pdf-lib/fontkit').then((mod) => {
      const resolved = (mod.default ?? mod) as unknown as FontkitModuleLike;
      if (!resolved || typeof resolved.create !== 'function') {
        throw new UvoraFileError(
          createStructuredFileError(
            'FONT_ENCODING_ERROR',
            'The local PDF Unicode font engine could not be initialized.'
          )
        );
      }
      return resolved;
    });
  }
  return cachedFontkitPromise;
}

/**
 * Loads the unmodified local `NotoSans-Regular.ttf` bytes strictly from same-origin static assets
 * (or from local workspace `public/fonts/NotoSans-Regular.ttf` in headless Node verification).
 * Zero Google Fonts CDN or external network requests are ever made.
 */
async function loadLocalNotoSansBytes(
  fontUrl = LOCAL_NOTO_SANS_FONT_URL
): Promise<Uint8Array> {
  // Reject any non-local external font URL to preserve UVORA's zero-CDN privacy guarantee
  if (/^https?:\/\//i.test(fontUrl) || fontUrl.startsWith('//')) {
    throw new UvoraFileError(
      createStructuredFileError(
        'FONT_ENCODING_ERROR',
        'External font URLs are blocked. UVORA only loads fonts from local static assets.'
      )
    );
  }

  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    const response = await fetch(fontUrl, { credentials: 'same-origin' });
    if (!response.ok) {
      throw new UvoraFileError(
        createStructuredFileError(
          'FONT_ENCODING_ERROR',
          `Could not load local Unicode font asset (${fontUrl}, HTTP ${response.status}).`,
          {
            recoveryHint:
              'Reload the page or check that public/fonts/NotoSans-Regular.ttf is present in the build.',
          }
        )
      );
    }
    const buf = await response.arrayBuffer();
    if (buf.byteLength < 1024) {
      throw new UvoraFileError(
        createStructuredFileError(
          'FONT_ENCODING_ERROR',
          'Local Unicode font asset appears truncated or invalid.'
        )
      );
    }
    return new Uint8Array(buf);
  }

  // Headless Node verification path (no DOM/window): load directly from local public/fonts/
  // Uses a dynamic specifier so Vite browser builds do not bundle Node built-ins.
  const fsModuleName = 'node:fs/promises';
  const pathModuleName = 'node:path';
  const fsMod = (await import(/* @vite-ignore */ fsModuleName)) as {
    readFile: (p: string) => Promise<Uint8Array>;
  };
  const pathMod = (await import(/* @vite-ignore */ pathModuleName)) as {
    resolve: (...segments: string[]) => string;
  };
  const relativePath = fontUrl.replace(/^\/+/, '');
  const diskPath = pathMod.resolve(process.cwd(), 'public', relativePath);
  const bytes = await fsMod.readFile(diskPath);
  return new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

/**
 * Loads and caches `@pdf-lib/fontkit` + local `NotoSans-Regular.ttf` bytes and glyph checker.
 */
export async function loadLocalUnicodeFontBundle(
  options: LoadUnicodeFontOptions = {}
): Promise<LoadedUnicodeFontBundle> {
  throwIfAborted(options.signal, 'Loading local Unicode PDF font');

  const fontkit = await loadFontkitDynamic();
  throwIfAborted(options.signal, 'Loading local Unicode PDF font');

  const resolvedUrl = options.fontUrl ?? LOCAL_NOTO_SANS_FONT_URL;
  if (/^https?:\/\//i.test(resolvedUrl) || resolvedUrl.startsWith('//')) {
    throw new UvoraFileError(
      createStructuredFileError(
        'FONT_ENCODING_ERROR',
        'External font URLs are blocked. UVORA only loads fonts from local static assets.'
      )
    );
  }

  let fontBytes: Uint8Array;
  let checker: FontkitGlyphChecker;

  if (options.fontBytesOverride) {
    fontBytes = options.fontBytesOverride;
    checker = fontkit.create(fontBytes);
  } else if (resolvedUrl !== LOCAL_NOTO_SANS_FONT_URL) {
    fontBytes = await loadLocalNotoSansBytes(resolvedUrl);
    throwIfAborted(options.signal, 'Preparing Unicode glyph table');
    checker = fontkit.create(fontBytes);
  } else {
    if (!cachedFontBytesPromise) {
      cachedFontBytesPromise = loadLocalNotoSansBytes(LOCAL_NOTO_SANS_FONT_URL).catch((err) => {
        cachedFontBytesPromise = null;
        throw err;
      });
    }
    fontBytes = await cachedFontBytesPromise;
    throwIfAborted(options.signal, 'Preparing Unicode glyph table');
    if (!cachedChecker) {
      cachedChecker = fontkit.create(fontBytes);
    }
    checker = cachedChecker;
  }

  return {
    fontkit,
    fontBytes,
    checker,
    familyName: checker.familyName ?? 'Noto Sans',
    glyphCount: typeof checker.numGlyphs === 'number' ? checker.numGlyphs : 0,
  };
}

/**
 * Checks whether every non-control, non-whitespace Unicode character in the given text(s)
 * has a real glyph in the bundled Noto Sans font.
 */
export function inspectUnicodeGlyphCoverage(
  texts: string | readonly string[],
  checker: Pick<FontkitGlyphChecker, 'hasGlyphForCodePoint'>
): UnicodeFontCoverageReport {
  const inputs = typeof texts === 'string' ? [texts] : texts;
  const seenMissing = new Set<number>();
  const unsupportedGlyphs: UnsupportedGlyphInfo[] = [];

  for (const text of inputs) {
    for (const char of text) {
      const cp = char.codePointAt(0);
      if (cp === undefined) continue;
      // Ignore standard line breaks / tabs / spaces handled by layout engine
      if (cp === 0x09 || cp === 0x0a || cp === 0x0d || cp === 0x20 || cp === 0x00a0) {
        continue;
      }
      // Ignore zero-width formatting joiners only if preceded/standalone? No — flag them if unsupported
      // so we never silently swallow unexpected characters.
      if (!checker.hasGlyphForCodePoint(cp)) {
        if (!seenMissing.has(cp)) {
          seenMissing.add(cp);
          unsupportedGlyphs.push({
            char,
            codePoint: cp,
            codePointHex: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`,
          });
        }
      }
    }
  }

  return {
    supported: unsupportedGlyphs.length === 0,
    unsupportedGlyphs,
  };
}

/**
 * Validates that every character in `texts` is supported by the local Noto Sans font.
 * Throws a clear, accurate `FONT_ENCODING_ERROR` naming the exact unsupported characters
 * and code points — NEVER silently removing or replacing unsupported characters.
 */
export function assertUnicodeGlyphSupport(
  texts: string | readonly string[],
  checker: Pick<FontkitGlyphChecker, 'hasGlyphForCodePoint'>,
  contextLabel = 'PDF text'
): void {
  const report = inspectUnicodeGlyphCoverage(texts, checker);
  if (report.supported) return;

  const previewLimit = 8;
  const shown = report.unsupportedGlyphs
    .slice(0, previewLimit)
    .map((g) => `"${g.char}" (${g.codePointHex})`)
    .join(', ');
  const extraCount = report.unsupportedGlyphs.length - previewLimit;
  const suffix = extraCount > 0 ? `, and ${extraCount} more` : '';

  throw new UvoraFileError(
    createStructuredFileError(
      'FONT_ENCODING_ERROR',
      `${contextLabel} contains ${report.unsupportedGlyphs.length === 1 ? 'a character' : 'characters'} not included in the local Noto Sans font: ${shown}${suffix}. UVORA will not silently remove or replace unsupported characters.`,
      {
        title: 'Unsupported script or glyph in PDF text',
        recoveryHint:
          'The bundled Noto Sans font supports Latin, accented Latin/Latin-Extended (Ł, Café), Greek, Cyrillic, and currency symbols (₹, €, £, $). Remove unsupported scripts (such as CJK, Devanagari, Arabic, or emoji) and retry.',
      }
    )
  );
}

/**
 * Registers `@pdf-lib/fontkit` on `pdfDoc`, validates glyph coverage across all supplied text strings,
 * and embeds the local `NotoSans-Regular.ttf` font with `{ subset: true }`.
 */
export async function embedLocalUnicodeFont(
  pdfDoc: PDFDocument,
  textsToValidate: readonly string[],
  options: LoadUnicodeFontOptions & { contextLabel?: string; subset?: boolean } = {}
): Promise<{
  font: PDFFont;
  familyName: string;
  subsetEmbedded: boolean;
}> {
  const bundle = await loadLocalUnicodeFontBundle(options);

  if (textsToValidate.length > 0) {
    assertUnicodeGlyphSupport(
      textsToValidate,
      bundle.checker,
      options.contextLabel ?? 'PDF text'
    );
  }

  throwIfAborted(options.signal, 'Embedding Unicode PDF font');

  // Register fontkit cleanly on the PDFDocument instance
  pdfDoc.registerFontkit(bundle.fontkit as unknown as Parameters<PDFDocument['registerFontkit']>[0]);

  const subset = options.subset ?? true;
  const font = await pdfDoc.embedFont(bundle.fontBytes, { subset });

  return {
    font,
    familyName: bundle.familyName,
    subsetEmbedded: subset,
  };
}

/**
 * Convenience helper for UI components to pre-validate text before running PDF export.
 */
export async function validatePdfUnicodeText(
  texts: string | readonly string[],
  options: LoadUnicodeFontOptions = {}
): Promise<UnicodeFontCoverageReport> {
  const bundle = await loadLocalUnicodeFontBundle(options);
  return inspectUnicodeGlyphCoverage(texts, bundle.checker);
}
