/**
 * Pure, deterministic text analysis & transformation logic for UVORA's
 * Clean Text & Case Formatter tool.
 * Preserves line breaks, spacing, punctuation, and Unicode characters unless
 * an operation explicitly targets whitespace/lines.
 */

export interface TextMetrics {
  characters: number;
  charactersNoSpaces: number;
  words: number;
  lines: number;
  nonEmptyLines: number;
  paragraphs: number;
  estimatedReadingMinutes: number;
}

export type TextTransformKind =
  | 'uppercase'
  | 'lowercase'
  | 'title'
  | 'sentence'
  | 'alternating'
  | 'inverse'
  | 'camel'
  | 'pascal'
  | 'snake'
  | 'constant'
  | 'kebab'
  | 'slug'
  | 'trim-whitespace'
  | 'remove-blank-lines'
  | 'dedupe-lines'
  | 'dedupe-lines-ci'
  | 'sort-asc'
  | 'sort-desc'
  | 'reverse-lines'
  | 'number-lines'
  | 'strip-html'
  | 'extract-emails'
  | 'extract-urls';

export interface TextTransformOptions {
  /** When true, Sentence case preserves standalone 2+ letter ALL-CAPS acronyms (e.g. UVORA, API) in mixed-case text. */
  preserveAcronyms?: boolean;
}

const MINOR_TITLE_WORDS = new Set([
  'a',
  'an',
  'and',
  'as',
  'at',
  'but',
  'by',
  'for',
  'from',
  'in',
  'into',
  'nor',
  'of',
  'on',
  'or',
  'per',
  'the',
  'to',
  'with',
]);

/**
 * Computes live metrics for arbitrary text without mutating or trimming input.
 */
export function analyzeText(input: string): TextMetrics {
  if (!input) {
    return {
      characters: 0,
      charactersNoSpaces: 0,
      words: 0,
      lines: 0,
      nonEmptyLines: 0,
      paragraphs: 0,
      estimatedReadingMinutes: 0,
    };
  }

  const normalized = input.replace(/\r\n?/g, '\n');
  const characters = Array.from(normalized).length;
  const charactersNoSpaces = Array.from(normalized.replace(/\s+/g, '')).length;
  const trimmed = normalized.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  const lineList = normalized.split('\n');
  const lines = lineList.length;
  const nonEmptyLines = lineList.filter((line) => line.trim().length > 0).length;
  const paragraphs = trimmed
    ? trimmed.split(/\n\s*\n+/).filter((block) => block.trim().length > 0).length
    : 0;
  const estimatedReadingMinutes = words === 0 ? 0 : Math.max(1, Math.ceil(words / 200));

  return {
    characters,
    charactersNoSpaces,
    words,
    lines,
    nonEmptyLines,
    paragraphs,
    estimatedReadingMinutes,
  };
}

function capitalizeWordPart(part: string, forceCapitalize: boolean): string {
  const lower = part.toLocaleLowerCase();
  const coreLetters = lower.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  if (!forceCapitalize && coreLetters && MINOR_TITLE_WORDS.has(coreLetters)) {
    return lower;
  }
  // Capitalize first Unicode letter while preserving leading punctuation and apostrophe contractions (don't, it's)
  return lower.replace(/^([^\p{L}]*)(\p{L})/u, (_, prefix: string, first: string) => {
    return `${prefix}${first.toLocaleUpperCase()}`;
  });
}

/**
 * Title Case: handles multi-line text, preserves exact spacing & line breaks,
 * handles hyphenated compounds (real-time -> Real-Time), keeps apostrophe
 * contractions natural (don't -> Don't), and lowercases common English minor words
 * when not first or last on a line.
 */
export function toTitleCase(input: string): string {
  if (!input) return '';

  return input
    .split(/(\r\n|\n|\r)/)
    .map((lineOrBreak) => {
      if (lineOrBreak === '\n' || lineOrBreak === '\r\n' || lineOrBreak === '\r') {
        return lineOrBreak;
      }

      const tokens = lineOrBreak.split(/([ \t]+)/);
      const wordIndices: number[] = [];
      tokens.forEach((tok, idx) => {
        if (tok.trim().length > 0) wordIndices.push(idx);
      });
      const firstIdx = wordIndices[0] ?? -1;
      const lastIdx = wordIndices[wordIndices.length - 1] ?? -1;

      return tokens
        .map((token, idx) => {
          if (!token.trim()) return token;
          const isBoundary = idx === firstIdx || idx === lastIdx;

          if (token.includes('-') || token.includes('/')) {
            const parts = token.split(/([-/])/);
            let wordPos = 0;
            const wordCount = parts.filter((p) => p !== '-' && p !== '/').length;
            return parts
              .map((part) => {
                if (part === '-' || part === '/') return part;
                const forceCap =
                  isBoundary || wordPos === 0 || wordPos === wordCount - 1;
                wordPos += 1;
                return capitalizeWordPart(part, forceCap);
              })
              .join('');
          }

          return capitalizeWordPart(token, isBoundary);
        })
        .join('');
    })
    .join('');
}

/**
 * Sentence case: capitalizes the first letter after start-of-text, line breaks,
 * or terminal punctuation (. ! ?). Preserves exact whitespace and line breaks.
 * When `preserveAcronyms` is enabled on mixed-case text, keeps standalone 2+
 * uppercase-letter acronyms (e.g. UVORA, API) intact.
 */
export function toSentenceCase(
  input: string,
  options: { preserveAcronyms?: boolean } = {}
): string {
  if (!input) return '';

  const { preserveAcronyms = false } = options;

  // Preserve acronyms only when text actually contains lowercase letters (so ALL-CAPS shouts still normalize cleanly)
  const hasLowercase = /\p{Ll}/u.test(input);
  const acronymMap = new Map<string, string>();
  let working = input;

  if (preserveAcronyms && hasLowercase) {
    let idx = 0;
    working = input.replace(/(^|[^\p{L}\p{N}])(\p{Lu}{2,})(?=$|[^\p{L}\p{N}])/gu, (match, lead: string, word: string) => {
      const placeholder = `\uE000acr${idx++}\uE001`;
      acronymMap.set(placeholder, word);
      return `${lead}${placeholder}`;
    });
  }

  let transformed = working.toLocaleLowerCase();
  transformed = transformed.replace(
    /(^\s*|[.!?…]+["'”’)\]]*\s+|\r?\n\s*)(\p{L})/gu,
    (_, prefix: string, letter: string) => `${prefix}${letter.toLocaleUpperCase()}`
  );

  if (acronymMap.size > 0) {
    acronymMap.forEach((word, placeholder) => {
      transformed = transformed.replace(placeholder, word);
    });
  }

  return transformed;
}

/**
 * Alternating case (e.g. "Hello World" -> "hElLo WoRlD").
 * Advances alternation strictly on Unicode letters so spaces, numbers,
 * punctuation, and emoji stay untouched and rhythm stays consistent.
 */
export function toAlternatingCase(input: string): string {
  if (!input) return '';
  let upperNext = false;
  const result: string[] = [];

  for (const ch of Array.from(input)) {
    if (/\p{L}/u.test(ch)) {
      result.push(upperNext ? ch.toLocaleUpperCase() : ch.toLocaleLowerCase());
      upperNext = !upperNext;
    } else {
      result.push(ch);
    }
  }

  return result.join('');
}

export function toUrlSlug(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

export function cleanWhitespace(input: string): string {
  return input
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function removeBlankLines(input: string): string {
  return input
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .join('\n');
}

export function dedupeLines(input: string, caseInsensitive = false): string {
  const seen = new Set<string>();
  const output: string[] = [];
  for (const line of input.replace(/\r\n?/g, '\n').split('\n')) {
    const key = caseInsensitive ? line.toLocaleLowerCase() : line;
    if (!seen.has(key)) {
      seen.add(key);
      output.push(line);
    }
  }
  return output.join('\n');
}

export function sortLines(input: string, direction: 'asc' | 'desc' = 'asc'): string {
  const lines = input.replace(/\r\n?/g, '\n').split('\n');
  const sorted = [...lines].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
  );
  return (direction === 'desc' ? sorted.reverse() : sorted).join('\n');
}

function splitIdentifierWords(line: string): string[] {
  return line
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_\-/.]+/g, ' ')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function transformLines(input: string, fn: (line: string) => string): string {
  return input
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => (line.trim().length === 0 ? '' : fn(line)))
    .join('\n');
}

export function toCamelCase(input: string): string {
  return transformLines(input, (line) => {
    const words = splitIdentifierWords(line);
    return words
      .map((w, idx) => {
        const lower = w.toLocaleLowerCase();
        return idx === 0 ? lower : lower.charAt(0).toLocaleUpperCase() + lower.slice(1);
      })
      .join('');
  });
}

export function toPascalCase(input: string): string {
  return transformLines(input, (line) => {
    const words = splitIdentifierWords(line);
    return words
      .map((w) => {
        const lower = w.toLocaleLowerCase();
        return lower.charAt(0).toLocaleUpperCase() + lower.slice(1);
      })
      .join('');
  });
}

export function toSnakeCase(input: string): string {
  return transformLines(input, (line) =>
    splitIdentifierWords(line)
      .map((w) => w.toLocaleLowerCase())
      .join('_')
  );
}

export function toConstantCase(input: string): string {
  return transformLines(input, (line) =>
    splitIdentifierWords(line)
      .map((w) => w.toLocaleUpperCase())
      .join('_')
  );
}

export function toKebabCase(input: string): string {
  return transformLines(input, (line) =>
    splitIdentifierWords(line)
      .map((w) => w.toLocaleLowerCase())
      .join('-')
  );
}

export function toInverseCase(input: string): string {
  return Array.from(input)
    .map((ch) => {
      if (/\p{Lu}/u.test(ch)) return ch.toLocaleLowerCase();
      if (/\p{Ll}/u.test(ch)) return ch.toLocaleUpperCase();
      return ch;
    })
    .join('');
}

export function reverseLines(input: string): string {
  return input.replace(/\r\n?/g, '\n').split('\n').reverse().join('\n');
}

export function numberLines(input: string): string {
  const lines = input.replace(/\r\n?/g, '\n').split('\n');
  const pad = String(lines.length).length;
  return lines.map((line, i) => `${String(i + 1).padStart(pad, ' ')}. ${line}`).join('\n');
}

export function stripHtmlTags(input: string): string {
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function extractEmails(input: string): string {
  const matches = input.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? [];
  const unique = Array.from(new Set(matches));
  return unique.join('\n');
}

export function extractUrls(input: string): string {
  const matches = input.match(/https?:\/\/[^\s<>"')\]}]+/gi) ?? [];
  const cleaned = matches.map((url) => url.replace(/[.,;:!?]+$/, ''));
  const unique = Array.from(new Set(cleaned));
  return unique.join('\n');
}

export function applyTextTransform(
  input: string,
  kind: TextTransformKind,
  options: TextTransformOptions = {}
): string {
  if (!input) return '';
  switch (kind) {
    case 'uppercase':
      return input.toLocaleUpperCase();
    case 'lowercase':
      return input.toLocaleLowerCase();
    case 'title':
      return toTitleCase(input);
    case 'sentence':
      return toSentenceCase(input, { preserveAcronyms: options.preserveAcronyms });
    case 'alternating':
      return toAlternatingCase(input);
    case 'inverse':
      return toInverseCase(input);
    case 'camel':
      return toCamelCase(input);
    case 'pascal':
      return toPascalCase(input);
    case 'snake':
      return toSnakeCase(input);
    case 'constant':
      return toConstantCase(input);
    case 'kebab':
      return toKebabCase(input);
    case 'slug':
      return toUrlSlug(input);
    case 'trim-whitespace':
      return cleanWhitespace(input);
    case 'remove-blank-lines':
      return removeBlankLines(input);
    case 'dedupe-lines':
      return dedupeLines(input, false);
    case 'dedupe-lines-ci':
      return dedupeLines(input, true);
    case 'sort-asc':
      return sortLines(input, 'asc');
    case 'sort-desc':
      return sortLines(input, 'desc');
    case 'reverse-lines':
      return reverseLines(input);
    case 'number-lines':
      return numberLines(input);
    case 'strip-html':
      return stripHtmlTags(input);
    case 'extract-emails':
      return extractEmails(input);
    case 'extract-urls':
      return extractUrls(input);
  }
}

export interface FindReplaceResult {
  output: string;
  replacements: number;
}

/**
 * Literal find-and-replace (safe from ReDoS; escapes regex metacharacters).
 */
export function findAndReplaceText(
  input: string,
  find: string,
  replaceWith: string,
  caseSensitive = false
): FindReplaceResult {
  if (!input || !find) {
    return { output: input, replacements: 0 };
  }
  const escaped = find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(escaped, caseSensitive ? 'g' : 'gi');
  let replacements = 0;
  const output = input.replace(regex, () => {
    replacements += 1;
    return replaceWith;
  });
  return { output, replacements };
}
