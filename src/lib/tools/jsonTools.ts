/**
 * Pure JSON validator, formatter, minifier, structural inspector, path query,
 * TypeScript interface generator, CSV converter, and string escape/unescape utility.
 * Uses native JSON.parse / JSON.stringify exclusively (never eval or Function).
 */

import { serializeSpreadsheetTable } from '../files/engines/spreadsheetEngine';

export interface JsonStats {
  rootType: 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';
  keyCount: number;
  arrayItems: number;
  maxDepth: number;
  byteSize: number;
}

export interface JsonProcessResult {
  ok: boolean;
  parsed?: unknown;
  output?: string;
  stats?: JsonStats;
  error?: string;
  errorLine?: number;
  errorColumn?: number;
}

function getUtf8ByteLength(value: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(value).length;
  }
  return value.length;
}

function sortJsonKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJsonKeys);
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort((a, b) => a.localeCompare(b))) {
      sorted[key] = sortJsonKeys(record[key]);
    }
    return sorted;
  }
  return value;
}

function inspectJsonStructure(value: unknown): Omit<JsonStats, 'byteSize'> {
  let keyCount = 0;
  let arrayItems = 0;
  let maxDepth = 0;

  const walk = (node: unknown, depth: number) => {
    if (depth > maxDepth) maxDepth = depth;
    if (Array.isArray(node)) {
      arrayItems += node.length;
      for (const item of node) {
        walk(item, depth + 1);
      }
    } else if (node !== null && typeof node === 'object') {
      const entries = Object.entries(node as Record<string, unknown>);
      keyCount += entries.length;
      for (const [, child] of entries) {
        walk(child, depth + 1);
      }
    }
  };

  walk(value, 1);

  const rootType: JsonStats['rootType'] =
    value === null
      ? 'null'
      : Array.isArray(value)
        ? 'array'
        : (typeof value as JsonStats['rootType']);

  return { rootType, keyCount, arrayItems, maxDepth };
}

function extractErrorPosition(
  input: string,
  message: string
): { line?: number; column?: number } {
  const lineColMatch = message.match(/line\s+(\d+)\s+column\s+(\d+)/i);
  if (lineColMatch) {
    return {
      line: Number(lineColMatch[1]),
      column: Number(lineColMatch[2]),
    };
  }

  const posMatch = message.match(/position\s+(\d+)/i);
  if (posMatch) {
    const pos = Math.min(Number(posMatch[1]), input.length);
    const slice = input.slice(0, pos);
    const lines = slice.split('\n');
    return {
      line: lines.length,
      column: (lines[lines.length - 1]?.length ?? 0) + 1,
    };
  }

  return {};
}

export function processJson(
  input: string,
  options: {
    mode: 'format' | 'minify';
    indent?: 2 | 4;
    sortKeys?: boolean;
  } = { mode: 'format', indent: 2, sortKeys: false }
): JsonProcessResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: 'Paste or type JSON input to validate and format.' };
  }

  try {
    const parsed: unknown = JSON.parse(trimmed);
    const normalized = options.sortKeys ? sortJsonKeys(parsed) : parsed;
    const output =
      options.mode === 'minify'
        ? JSON.stringify(normalized)
        : JSON.stringify(normalized, null, options.indent ?? 2);

    const structure = inspectJsonStructure(normalized);
    return {
      ok: true,
      parsed: normalized,
      output,
      stats: {
        ...structure,
        byteSize: getUtf8ByteLength(output),
      },
    };
  } catch (err) {
    const rawMessage = err instanceof Error ? err.message : 'Invalid JSON syntax.';
    const { line, column } = extractErrorPosition(trimmed, rawMessage);
    return {
      ok: false,
      error: rawMessage,
      errorLine: line,
      errorColumn: column,
    };
  }
}

/**
 * Evaluates a safe dot/bracket JSON path expression (e.g. `navigation.expandedTabs`, `spaces[0]`, `$.items[1].name`).
 */
export function queryJsonByPath(
  root: unknown,
  pathExpression: string
): { ok: true; value: unknown } | { ok: false; error: string } {
  const cleaned = pathExpression.trim().replace(/^\$\.?/, '');
  if (!cleaned) {
    return { ok: true, value: root };
  }

  const tokenRegex = /([^.[\]]+)|\[(\d+|"[^"]*"|'[^']*')\]/g;
  const tokens: Array<string | number> = [];
  let match: RegExpExecArray | null = tokenRegex.exec(cleaned);
  while (match !== null) {
    if (match[1] !== undefined) {
      tokens.push(match[1]);
    } else if (match[2] !== undefined) {
      const bracket = match[2];
      if (/^\d+$/.test(bracket)) {
        tokens.push(Number(bracket));
      } else {
        tokens.push(bracket.slice(1, -1));
      }
    }
    match = tokenRegex.exec(cleaned);
  }

  if (tokens.length === 0) {
    return { ok: false, error: 'Enter a valid path such as user.name or items[0].' };
  }

  let current: unknown = root;
  for (const token of tokens) {
    if (current === null || current === undefined) {
      return { ok: false, error: `Path segment “${token}” not found (reached null/undefined).` };
    }
    if (typeof token === 'number') {
      if (!Array.isArray(current) || token < 0 || token >= current.length) {
        return { ok: false, error: `Array index [${token}] is out of bounds.` };
      }
      current = current[token];
    } else if (typeof current === 'object' && !Array.isArray(current)) {
      const rec = current as Record<string, unknown>;
      if (!(token in rec)) {
        return { ok: false, error: `Key “${token}” does not exist at this level.` };
      }
      current = rec[token];
    } else {
      return { ok: false, error: `Cannot read property “${token}” from non-object value.` };
    }
  }

  return { ok: true, value: current };
}

function toSafeTypeName(raw: string): string {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
    .join('');
  return cleaned && /^[A-Za-z]/.test(cleaned) ? cleaned : `Type${cleaned || 'Value'}`;
}

/**
 * Generates clean, copy-ready TypeScript interfaces from any parsed JSON value.
 */
export function jsonToTypeScript(value: unknown, rootName = 'RootData'): string {
  const interfaces: string[] = [];
  const usedNames = new Set<string>();

  const reserveName = (candidate: string): string => {
    let base = toSafeTypeName(candidate);
    let unique = base;
    let counter = 2;
    while (usedNames.has(unique)) {
      unique = `${base}${counter++}`;
    }
    usedNames.add(unique);
    return unique;
  };

  const inferType = (node: unknown, hint: string, depth: number): string => {
    if (node === null) return 'null';
    if (depth > 8) return 'unknown';
    if (Array.isArray(node)) {
      if (node.length === 0) return 'unknown[]';
      const itemTypes = Array.from(
        new Set(node.slice(0, 12).map((item) => inferType(item, `${hint}Item`, depth + 1)))
      );
      return itemTypes.length === 1
        ? `${itemTypes[0]}[]`
        : `Array<${itemTypes.join(' | ')}>`;
    }
    if (typeof node === 'object') {
      const ifaceName = reserveName(hint);
      const entries = Object.entries(node as Record<string, unknown>);
      const lines = entries.map(([key, val]) => {
        const propKey = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : JSON.stringify(key);
        const childType = inferType(val, key, depth + 1);
        return `  ${propKey}: ${childType};`;
      });
      interfaces.push(`export interface ${ifaceName} {\n${lines.join('\n')}\n}`);
      return ifaceName;
    }
    return typeof node;
  };

  const rootType = inferType(value, rootName, 0);
  if (interfaces.length === 0) {
    return `export type ${toSafeTypeName(rootName)} = ${rootType};`;
  }
  return interfaces.reverse().join('\n\n');
}

/**
 * Converts a JSON array of objects (or single object) into RFC-4180 CSV text.
 */
export function jsonToCsvText(
  value: unknown,
  options: { protectFormulas?: boolean } = {}
): { ok: true; csv: string; rowCount: number } | { ok: false; error: string } {
  const rows = Array.isArray(value)
    ? value
    : value !== null && typeof value === 'object'
      ? [value]
      : null;

  if (!rows || rows.length === 0 || !rows.every((r) => r !== null && typeof r === 'object' && !Array.isArray(r))) {
    return {
      ok: false,
      error: 'CSV export requires a JSON object or a non-empty array of JSON objects.',
    };
  }

  const headerSet = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row as Record<string, unknown>)) {
      headerSet.add(key);
    }
  }
  const headers = Array.from(headerSet);
  const toCellString = (val: unknown): string => {
    if (val === null || val === undefined) return '';
    return typeof val === 'object' ? JSON.stringify(val) : String(val);
  };

  const { content } = serializeSpreadsheetTable(
    {
      headers,
      rows: rows.map((row) => {
        const rec = row as Record<string, unknown>;
        return headers.map((h) => toCellString(rec[h]));
      }),
      hasExplicitHeader: true,
    },
    {
      format: 'csv',
      includeHeaders: true,
      protectFormulas: options.protectFormulas ?? true,
    }
  );
  return { ok: true, csv: content, rowCount: rows.length };
}

export function escapeJsonAsString(input: string): string {
  return JSON.stringify(input);
}

export function unescapeJsonString(input: string): { ok: true; output: string } | { ok: false; error: string } {
  const trimmed = input.trim();
  if (!trimmed) return { ok: true, output: '' };
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (typeof parsed === 'string') {
      return { ok: true, output: parsed };
    }
    return { ok: true, output: JSON.stringify(parsed, null, 2) };
  } catch {
    return {
      ok: false,
      error: 'Input is not a valid JSON-escaped string (wrap with double quotes, e.g. "{\\"a\\":1}").',
    };
  }
}
