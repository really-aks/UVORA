/**
 * Pure RFC-4180-compatible CSV parser, serializer, and JSON converter.
 * Handles quoted fields, escaped quotes (""), embedded commas, and CRLF/LF newlines safely.
 */

import { serializeSpreadsheetTable } from './engines/spreadsheetEngine';

export interface ParsedCsvTable {
  headers: string[];
  rows: string[][];
}

export function parseCsvText(input: string): ParsedCsvTable {
  const normalized = input.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (!normalized.trim()) {
    return { headers: [], rows: [] };
  }

  const records: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      records.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    records.push(row);
  }

  // Drop trailing completely empty lines
  while (
    records.length > 0 &&
    records[records.length - 1].every((value) => value === '')
  ) {
    records.pop();
  }

  if (records.length === 0) {
    return { headers: [], rows: [] };
  }

  const maxCols = Math.max(1, ...records.map((r) => r.length));
  const rawHeaders = records[0];
  const headers = Array.from({ length: maxCols }, (_, idx) => {
    const h = (rawHeaders[idx] ?? '').trim();
    return h || `Column ${idx + 1}`;
  });

  const rows = records.slice(1).map((r) =>
    Array.from({ length: maxCols }, (_, idx) => r[idx] ?? '')
  );

  return { headers, rows };
}

export interface SerializeCsvOptions {
  /** Neutralize leading spreadsheet formula triggers (`=`, `+`, `-`, `@`, `\t`, `\r`). Defaults to true. */
  protectFormulas?: boolean;
}

export function serializeCsvTable(
  table: ParsedCsvTable,
  options: SerializeCsvOptions = {}
): string {
  const { content } = serializeSpreadsheetTable(
    {
      headers: table.headers,
      rows: table.rows,
      hasExplicitHeader: true,
    },
    {
      format: 'csv',
      includeHeaders: true,
      protectFormulas: options.protectFormulas ?? true,
    }
  );
  return content;
}

export function csvTableToJsonObjects(table: ParsedCsvTable): Record<string, string>[] {
  return table.rows.map((row) => {
    const obj: Record<string, string> = {};
    table.headers.forEach((header, idx) => {
      const key = header.trim() || `column_${idx + 1}`;
      obj[key] = row[idx] ?? '';
    });
    return obj;
  });
}
