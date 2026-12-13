/**
 * Safe local JavaScript Regular Expression testing, replacement, and plain-English token explainer.
 * Protects against infinite zero-length match loops and caps output for mobile responsiveness.
 */

export interface RegexMatchItem {
  index: number;
  endIndex: number;
  match: string;
  groups: string[];
}

export interface RegexEvaluationSuccess {
  ok: true;
  matches: RegexMatchItem[];
  truncated: boolean;
  replacedText: string;
}

export interface RegexEvaluationError {
  ok: false;
  error: string;
}

export type RegexEvaluationResult = RegexEvaluationSuccess | RegexEvaluationError;

export interface RegexPreset {
  id: string;
  label: string;
  pattern: string;
  flags: string;
  sample: string;
  replacement: string;
}

export interface RegexTokenExplanation {
  token: string;
  meaning: string;
}

export const REGEX_CHEATSHEET: Array<{ token: string; label: string }> = [
  { token: '\\d+', label: 'Digits' },
  { token: '\\w+', label: 'Word chars' },
  { token: '\\s+', label: 'Whitespace' },
  { token: '\\b', label: 'Word boundary' },
  { token: '[A-Za-z]+', label: 'Letters' },
  { token: '(?:...)', label: 'Non-capturing' },
  { token: '(...)', label: 'Capture group' },
  { token: '{2,4}', label: 'Repeat 2–4×' },
  { token: '^', label: 'Line start' },
  { token: '$', label: 'Line end' },
];

export const REGEX_PRESETS: RegexPreset[] = [
  {
    id: 'email',
    label: 'Email Addresses',
    pattern: '([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})',
    flags: 'g',
    sample: 'Contact support@uvora.app or team.lead+ops@example.org for review.',
    replacement: '$1 [at] $2',
  },
  {
    id: 'url',
    label: 'HTTP(S) URLs',
    pattern: 'https?:\\/\\/[\\w.-]+(?:\\/[\\w./?%&=-]*)?',
    flags: 'gi',
    sample: 'Docs live at https://uvora.app/spaces/tools and http://example.com/guide?v=2.',
    replacement: '<link>',
  },
  {
    id: 'iso-date',
    label: 'ISO Dates (YYYY-MM-DD)',
    pattern: '\\b(\\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])\\b',
    flags: 'g',
    sample: 'Milestones: 2026-03-14 kickoff, 2026-12-12 review, invalid 2026-19-40.',
    replacement: '$3/$2/$1',
  },
  {
    id: 'hex-color',
    label: 'HEX Colors',
    pattern: '#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\\b',
    flags: 'g',
    sample: 'Palette tokens: #2563EB (Aurora), #06B6D4 (Cyan), #FFF (White), #12345 (bad).',
    replacement: '[color:$&]',
  },
  {
    id: 'markdown-links',
    label: 'Markdown Links',
    pattern: '\\[([^\\]]+)\\]\\((https?:\\/\\/[^)]+)\\)',
    flags: 'g',
    sample: 'Read [UVORA Tools](https://uvora.app/spaces/tools) and [MDN](https://developer.mozilla.org).',
    replacement: '$1 ($2)',
  },
  {
    id: 'ipv4',
    label: 'IPv4 Addresses',
    pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\b',
    flags: 'g',
    sample: 'Nodes: 192.168.1.10, 10.0.0.1, 255.255.255.0, invalid 999.10.1.1.',
    replacement: '[redacted-ip]',
  },
];

const ALLOWED_FLAGS = new Set(['g', 'i', 'm', 's', 'u']);
const MAX_MATCHES = 500;
const MAX_INPUT_LENGTH = 100_000;
// Detects obvious catastrophic nested quantifiers like (a+)+ or (.*)* that can freeze browsers
const NESTED_QUANTIFIER_PATTERN = /\((?:[^()\\]|\\.)*[+*](?:[^()\\]|\\.)*\)[+*]/;

export function sanitizeRegexFlags(flags: string): string {
  const unique = new Set<string>();
  for (const ch of flags) {
    if (ALLOWED_FLAGS.has(ch)) unique.add(ch);
  }
  return Array.from(unique).join('');
}

export function evaluateRegexPattern(
  pattern: string,
  flagsInput: string,
  text: string,
  replacement = ''
): RegexEvaluationResult {
  const flags = sanitizeRegexFlags(flagsInput);
  if (!pattern) {
    return { ok: true, matches: [], truncated: false, replacedText: text };
  }

  if (text.length > MAX_INPUT_LENGTH) {
    return {
      ok: false,
      error: `Test text exceeds the ${MAX_INPUT_LENGTH.toLocaleString()}-character safety limit for live browser evaluation.`,
    };
  }

  if (NESTED_QUANTIFIER_PATTERN.test(pattern)) {
    return {
      ok: false,
      error:
        'Pattern contains nested quantifiers (such as (a+)+) that can cause catastrophic backtracking and freeze the browser. Simplify the quantifier first.',
    };
  }

  let regex: RegExp;
  try {
    regex = new RegExp(pattern, flags);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid regular expression.',
    };
  }

  const matches: RegexMatchItem[] = [];
  let truncated = false;

  if (flags.includes('g')) {
    let execRes = regex.exec(text);
    while (execRes !== null) {
      if (matches.length >= MAX_MATCHES) {
        truncated = true;
        break;
      }
      matches.push({
        index: execRes.index,
        endIndex: execRes.index + execRes[0].length,
        match: execRes[0],
        groups: execRes.slice(1).map((g) => g ?? ''),
      });
      // Guard against zero-length infinite loops (e.g. pattern /^/g or /a*/g)
      if (execRes[0].length === 0) {
        regex.lastIndex += 1;
        if (regex.lastIndex > text.length) break;
      }
      execRes = regex.exec(text);
    }
  } else {
    const execRes = regex.exec(text);
    if (execRes !== null) {
      matches.push({
        index: execRes.index,
        endIndex: execRes.index + execRes[0].length,
        match: execRes[0],
        groups: execRes.slice(1).map((g) => g ?? ''),
      });
    }
  }

  let replacedText = text;
  try {
    const replaceRegex = new RegExp(pattern, flags);
    replacedText = text.replace(replaceRegex, replacement);
  } catch {
    replacedText = text;
  }

  return { ok: true, matches, truncated, replacedText };
}

/**
 * Produces a concise, plain-English token-by-token explanation of a regular expression.
 */
export function explainRegexPattern(pattern: string): RegexTokenExplanation[] {
  if (!pattern) return [];
  const items: RegexTokenExplanation[] = [];
  let i = 0;

  while (i < pattern.length && items.length < 40) {
    const ch = pattern[i];

    if (ch === '\\' && i + 1 < pattern.length) {
      const next = pattern[i + 1];
      const tok = `\\${next}`;
      const map: Record<string, string> = {
        d: 'Matches any digit (0–9)',
        D: 'Matches any non-digit character',
        w: 'Matches any word character (letter, digit, or underscore)',
        W: 'Matches any non-word character',
        s: 'Matches any whitespace (space, tab, newline)',
        S: 'Matches any non-whitespace character',
        b: 'Asserts a word boundary position',
        B: 'Asserts a non-word boundary position',
        n: 'Matches a newline character',
        t: 'Matches a tab character',
      };
      items.push({
        token: tok,
        meaning: map[next] ?? `Matches literal character “${next}”`,
      });
      i += 2;
      continue;
    }

    if (ch === '[') {
      let end = i + 1;
      while (end < pattern.length && pattern[end] !== ']') {
        if (pattern[end] === '\\') end += 1;
        end += 1;
      }
      const cls = pattern.slice(i, Math.min(end + 1, pattern.length));
      const negated = cls.startsWith('[^');
      items.push({
        token: cls,
        meaning: negated
          ? `Matches any single character NOT in ${cls.slice(2, -1)}`
          : `Matches any single character in ${cls.slice(1, -1)}`,
      });
      i = end + 1;
      continue;
    }

    if (ch === '{') {
      const quantMatch = pattern.slice(i).match(/^\{(\d+)(,(\d*))?\}/);
      if (quantMatch) {
        const [full, min, hasComma, max] = quantMatch;
        const meaning = !hasComma
          ? `Repeats previous token exactly ${min} times`
          : max
            ? `Repeats previous token between ${min} and ${max} times`
            : `Repeats previous token ${min} or more times`;
        items.push({ token: full, meaning });
        i += full.length;
        continue;
      }
    }

    if (ch === '(') {
      if (pattern.startsWith('(?:', i)) {
        items.push({ token: '(?:', meaning: 'Starts a non-capturing group' });
        i += 3;
      } else if (pattern.startsWith('(?=', i)) {
        items.push({ token: '(?=', meaning: 'Starts a positive lookahead assertion' });
        i += 3;
      } else if (pattern.startsWith('(?!', i)) {
        items.push({ token: '(?!', meaning: 'Starts a negative lookahead assertion' });
        i += 3;
      } else {
        items.push({ token: '(', meaning: 'Starts a numbered capture group' });
        i += 1;
      }
      continue;
    }

    const simpleMap: Record<string, string> = {
      ')': 'Ends the current group',
      '^': 'Asserts start of string (or line with /m)',
      $: 'Asserts end of string (or line with /m)',
      '.': 'Matches any character except line breaks (or any char with /s)',
      '*': 'Repeats previous token 0 or more times',
      '+': 'Repeats previous token 1 or more times',
      '?': 'Makes previous token optional (or quantifier lazy)',
      '|': 'Alternation: matches left OR right expression',
    };

    if (simpleMap[ch]) {
      items.push({ token: ch, meaning: simpleMap[ch] });
      i += 1;
      continue;
    }

    // Group contiguous literal characters into a single clean entry
    let end = i + 1;
    while (
      end < pattern.length &&
      !'\\[]{}()^$.*+?|'.includes(pattern[end])
    ) {
      end += 1;
    }
    const literal = pattern.slice(i, end);
    items.push({ token: literal, meaning: `Matches literal text “${literal}”` });
    i = end;
  }

  return items;
}
