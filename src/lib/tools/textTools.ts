/**
 * Pure, deterministic text analysis & transformation logic for UVORA's
 * Clean Text & Case Formatter tool.
 * Handles Unicode letters/graphemes cleanly without external dependencies.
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
  | 'slug'
  | 'trim-whitespace'
  | 'remove-blank-lines'
  | 'dedupe-lines'
  | 'dedupe-lines-ci'
  | 'sort-asc'
  | 'sort-desc';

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
 * Computes live metrics for arbitrary text.
 * Word count splits on whitespace after trimming so hyphenated words and
 * non-Latin Unicode words are counted consistently.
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

export function toTitleCase(input: string): string {
  const words = input.split(/(\s+)/);
  const nonSpaceIndices: number[] = [];
  words.forEach((token, idx) => {
    if (token.trim().length > 0) nonSpaceIndices.push(idx);
  });
  const firstWordIdx = nonSpaceIndices[0] ?? -1;
  const lastWordIdx = nonSpaceIndices[nonSpaceIndices.length - 1] ?? -1;

  return words
    .map((token, idx) => {
      if (!token.trim()) return token;
      const lower = token.toLocaleLowerCase();
      if (idx !== firstWordIdx && idx !== lastWordIdx && MINOR_TITLE_WORDS.has(lower)) {
        return lower;
      }
      return lower.replace(/^(\p{P}*)(\p{L})/u, (_, punct: string, first: string) => {
        return `${punct}${first.toLocaleUpperCase()}`;
      });
    })
    .join('');
}

export function toSentenceCase(input: string): string {
  const lower = input.toLocaleLowerCase();
  return lower.replace(
    /(^\s*|[.!?]\s+|\n+\s*)(\p{L})/gu,
    (_, prefix: string, letter: string) => `${prefix}${letter.toLocaleUpperCase()}`
  );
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

export function applyTextTransform(input: string, kind: TextTransformKind): string {
  if (!input) return '';
  switch (kind) {
    case 'uppercase':
      return input.toLocaleUpperCase();
    case 'lowercase':
      return input.toLocaleLowerCase();
    case 'title':
      return toTitleCase(input);
    case 'sentence':
      return toSentenceCase(input);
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
