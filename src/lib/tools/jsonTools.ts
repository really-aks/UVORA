/**
 * Pure JSON validator, formatter, minifier, and structural inspector.
 * Uses native JSON.parse / JSON.stringify exclusively (never eval or Function).
 */

export interface JsonStats {
  rootType: 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';
  keyCount: number;
  arrayItems: number;
  maxDepth: number;
  byteSize: number;
}

export interface JsonProcessResult {
  ok: boolean;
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
