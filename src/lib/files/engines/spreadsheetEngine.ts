/**
 * Browser-local Spreadsheet & Delimited Data Engine for UVORA V1.0.
 *
 * - RFC-4180 CSV & TSV parsing with quoted fields, escaped quotes, CRLF/LF, and Unicode.
 * - Explicit header-row toggle (never forces first row silently).
 * - Preserves raw strings (no silent numeric, leading-zero, or date coercion).
 * - Formula-injection mitigation option on CSV/TSV export (`=`, `+`, `-`, `@`, `\t`, `\r`).
 * - Safe DOMParser-based XLSX & ODS multi-sheet read-only viewer via existing JSZip (MIT).
 *   Zero vulnerable third-party spreadsheet packages; never executes macros or formulas.
 */

export type DelimitedFormat = 'csv' | 'tsv';

export interface SpreadsheetTable {
  /** Column labels shown in UI headers */
  headers: string[];
  /** Data rows (strictly strings — identifiers and leading zeros stay untouched) */
  rows: string[][];
  hasExplicitHeader: boolean;
}

export interface SpreadsheetSheetData {
  name: string;
  table: SpreadsheetTable;
  rowCount: number;
  columnCount: number;
  truncatedRows: boolean;
  truncatedCols: boolean;
}

export interface WorkbookReadResult {
  format: 'xlsx' | 'ods';
  sheets: SpreadsheetSheetData[];
  hasMacros: boolean;
  hasFormulas: boolean;
}

export const SPREADSHEET_LIMITS = {
  maxSheets: 30,
  maxRowsPerSheet: 20_000,
  maxColumnsPerSheet: 200,
  maxCellsPerSheet: 250_000,
  maxXmlEntryBytes: 12 * 1024 * 1024,
  maxArchiveEntries: 3_000,
} as const;

const FORMULA_TRIGGER_RE = /^[=+\-@\t\r]/;

/**
 * Neutralizes spreadsheet formula-injection cells (`=cmd|...`, `+SUM(...)`, `-1`, `@...`)
 * by prefixing a leading apostrophe when enabled during CSV/TSV export.
 */
export function neutralizeFormulaCell(value: string): { value: string; neutralized: boolean } {
  if (!value) return { value, neutralized: false };
  if (FORMULA_TRIGGER_RE.test(value)) {
    return { value: `'${value}`, neutralized: true };
  }
  return { value, neutralized: false };
}

/**
 * Parses CSV or TSV text into raw string records without coercing values.
 */
export function parseDelimitedRecords(
  input: string,
  delimiter: ',' | '\t'
): string[][] {
  const normalized = input.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (!normalized.trim()) return [];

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
    } else if (ch === '"' && cell.length === 0) {
      inQuotes = true;
    } else if (ch === delimiter) {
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

  while (
    records.length > 0 &&
    records[records.length - 1].every((v) => v === '')
  ) {
    records.pop();
  }

  return records;
}

/**
 * Converts raw records into a `SpreadsheetTable` using an explicit header-row toggle.
 */
export function recordsToSpreadsheetTable(
  records: readonly string[][],
  firstRowIsHeader: boolean
): SpreadsheetTable {
  if (records.length === 0) {
    return { headers: [], rows: [], hasExplicitHeader: firstRowIsHeader };
  }

  const maxCols = Math.max(1, ...records.map((r) => r.length));
  if (firstRowIsHeader) {
    const rawHeaders = records[0];
    const headers = Array.from({ length: maxCols }, (_, i) => {
      const h = (rawHeaders[i] ?? '').trim();
      return h || `Column ${i + 1}`;
    });
    const rows = records.slice(1).map((r) =>
      Array.from({ length: maxCols }, (_, i) => r[i] ?? '')
    );
    return { headers, rows, hasExplicitHeader: true };
  }

  const headers = Array.from({ length: maxCols }, (_, i) => `Column ${i + 1}`);
  const rows = records.map((r) =>
    Array.from({ length: maxCols }, (_, i) => r[i] ?? '')
  );
  return { headers, rows, hasExplicitHeader: false };
}

export function detectDelimitedFormat(fileName: string, sampleText: string): DelimitedFormat {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.tsv') || lower.endsWith('.tab')) return 'tsv';
  if (lower.endsWith('.csv')) return 'csv';
  const firstLine = sampleText.split(/\r?\n/)[0] ?? '';
  const tabCount = (firstLine.match(/\t/g) ?? []).length;
  const commaCount = (firstLine.match(/,/g) ?? []).length;
  return tabCount > commaCount ? 'tsv' : 'csv';
}

function escapeDelimitedCell(value: string, delimiter: ',' | '\t'): string {
  const needsQuotes =
    value.includes(delimiter) ||
    value.includes('"') ||
    value.includes('\n') ||
    value.includes('\r');
  if (needsQuotes) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export interface SerializeDelimitedOptions {
  format: DelimitedFormat;
  includeHeaders: boolean;
  protectFormulas: boolean;
}

export function serializeSpreadsheetTable(
  table: SpreadsheetTable,
  options: SerializeDelimitedOptions
): { content: string; neutralizedCells: number } {
  const delimiter: ',' | '\t' = options.format === 'tsv' ? '\t' : ',';
  const lines: string[][] = options.includeHeaders
    ? [table.headers, ...table.rows]
    : [...table.rows];
  let neutralizedCells = 0;

  const serialized = lines
    .map((row) =>
      row
        .map((raw) => {
          let cellVal = raw ?? '';
          if (options.protectFormulas) {
            const safe = neutralizeFormulaCell(cellVal);
            if (safe.neutralized) neutralizedCells += 1;
            cellVal = safe.value;
          }
          return escapeDelimitedCell(cellVal, delimiter);
        })
        .join(delimiter)
    )
    .join('\n');

  return { content: serialized, neutralizedCells };
}

export function spreadsheetTableToJson(table: SpreadsheetTable): string {
  const objects = table.rows.map((row) => {
    const obj: Record<string, string> = {};
    table.headers.forEach((h, i) => {
      const key = h.trim() || `column_${i + 1}`;
      obj[key] = row[i] ?? '';
    });
    return obj;
  });
  return JSON.stringify(objects, null, 2);
}

/* ---------- Shared XML & Archive Helpers ---------- */

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&#(\d+);/g, (_, num: string) => {
      const code = Number.parseInt(num, 10);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    });
}

function colLettersToIndex(letters: string): number {
  let idx = 0;
  for (let i = 0; i < letters.length; i += 1) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, idx - 1);
}

function getLocalName(el: Element): string {
  return (el.localName || el.tagName.split(':').pop() || '').toLowerCase();
}

function parseXmlSafely(xmlText: string, label: string): Document {
  if (xmlText.length > SPREADSHEET_LIMITS.maxXmlEntryBytes) {
    throw new Error(`${label} exceeds the safe 12 MB browser-local XML limit.`);
  }
  if (/<!\s*(DOCTYPE|ENTITY)/i.test(xmlText)) {
    throw new Error(`${label} contains disallowed DTD/ENTITY declarations.`);
  }
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  if (doc.querySelector('parsererror')) {
    throw new Error(`Malformed XML structure in ${label}.`);
  }
  return doc;
}

function normalizeZipPath(baseDir: string, target: string): string {
  const cleaned = target.replace(/\\/g, '/');
  const joined = cleaned.startsWith('/')
    ? cleaned.slice(1)
    : `${baseDir}${cleaned}`;
  const out: string[] = [];
  for (const seg of joined.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') out.pop();
    else out.push(seg);
  }
  return out.join('/');
}

/* ---------- Safe XLSX Multi-Sheet Reader ---------- */

function parseXlsxSharedStrings(xml: string | null): string[] {
  if (!xml) return [];
  const doc = parseXmlSafely(xml, 'xl/sharedStrings.xml');
  const strings: string[] = [];
  for (const el of Array.from(doc.getElementsByTagName('*'))) {
    if (getLocalName(el) !== 'si') continue;
    const parts: string[] = [];
    for (const tEl of Array.from(el.getElementsByTagName('*'))) {
      if (getLocalName(tEl) === 't') {
        parts.push(tEl.textContent ?? '');
      }
    }
    strings.push(parts.join(''));
  }
  return strings;
}

function parseXlsxSharedStringsFallback(xml: string | null): string[] {
  if (!xml) return [];
  const out: string[] = [];
  const sis = xml.match(/<si[\s>][\s\S]*?<\/si>/g) ?? [];
  for (const si of sis) {
    const parts = Array.from(si.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)).map((m) =>
      decodeXmlEntities(m[1])
    );
    out.push(parts.join(''));
  }
  return out;
}

function parseXlsxSheetXml(
  sheetXml: string,
  sharedStrings: readonly string[],
  sheetName: string
): { sheet: SpreadsheetSheetData; hasFormulas: boolean } {
  let rawRows: string[][] = [];
  let maxCols = 0;
  let truncatedRows = false;
  let truncatedCols = false;
  let hasFormulas = false;

  if (typeof DOMParser !== 'undefined') {
    const doc = parseXmlSafely(sheetXml, `worksheet "${sheetName}"`);
    const rowEls = Array.from(doc.getElementsByTagName('*')).filter(
      (el) => getLocalName(el) === 'row'
    );
    if (rowEls.length > SPREADSHEET_LIMITS.maxRowsPerSheet) {
      truncatedRows = true;
    }
    const boundedRows = rowEls.slice(0, SPREADSHEET_LIMITS.maxRowsPerSheet);
    let totalCells = 0;

    for (const rowEl of boundedRows) {
      const currentRow: string[] = [];
      let nextColIdx = 0;
      for (const cEl of Array.from(rowEl.children)) {
        if (getLocalName(cEl) !== 'c') continue;
        const ref = cEl.getAttribute('r') ?? '';
        const refMatch = ref.match(/^([A-Z]+)\d+$/i);
        const colIdx = refMatch
          ? colLettersToIndex(refMatch[1].toUpperCase())
          : nextColIdx;
        nextColIdx = colIdx + 1;

        if (colIdx >= SPREADSHEET_LIMITS.maxColumnsPerSheet) {
          truncatedCols = true;
          continue;
        }
        totalCells += 1;
        if (totalCells > SPREADSHEET_LIMITS.maxCellsPerSheet) {
          truncatedRows = true;
          break;
        }

        const cellType = cEl.getAttribute('t') ?? '';
        let value = '';
        for (const child of Array.from(cEl.children)) {
          const childName = getLocalName(child);
          if (childName === 'f') {
            hasFormulas = true;
          } else if (childName === 'is' && cellType === 'inlineStr') {
            const tParts: string[] = [];
            for (const sub of Array.from(child.getElementsByTagName('*'))) {
              if (getLocalName(sub) === 't') tParts.push(sub.textContent ?? '');
            }
            value = tParts.join('');
          } else if (childName === 'v') {
            const rawVal = child.textContent ?? '';
            if (cellType === 's') {
              const idx = Number.parseInt(rawVal, 10);
              value = Number.isFinite(idx) ? sharedStrings[idx] ?? '' : '';
            } else if (cellType === 'b') {
              value = rawVal === '1' ? 'TRUE' : 'FALSE';
            } else {
              value = rawVal;
            }
          }
        }

        while (currentRow.length <= colIdx) currentRow.push('');
        currentRow[colIdx] = value;
        if (colIdx + 1 > maxCols) maxCols = colIdx + 1;
      }
      if (currentRow.some((c) => c !== '')) {
        rawRows.push(currentRow);
      }
      if (totalCells > SPREADSHEET_LIMITS.maxCellsPerSheet) break;
    }
  } else {
    const rowBlocks = sheetXml.match(/<row[\s>][\s\S]*?<\/row>/g) ?? [];
    if (rowBlocks.length > SPREADSHEET_LIMITS.maxRowsPerSheet) truncatedRows = true;
    for (const rowXml of rowBlocks.slice(0, SPREADSHEET_LIMITS.maxRowsPerSheet)) {
      if (/<f[\s>]/i.test(rowXml)) hasFormulas = true;
      const cells = rowXml.match(/<c[\s>][\s\S]*?<\/c>/g) ?? [];
      const currentRow: string[] = [];
      let nextCol = 0;
      for (const cellXml of cells) {
        const refMatch = cellXml.match(/\br="([A-Z]+)\d+"/i);
        const colIdx = refMatch ? colLettersToIndex(refMatch[1].toUpperCase()) : nextCol;
        nextCol = colIdx + 1;
        if (colIdx >= SPREADSHEET_LIMITS.maxColumnsPerSheet) {
          truncatedCols = true;
          continue;
        }
        const cellType = cellXml.match(/\bt="([^"]+)"/)?.[1] ?? '';
        let value = '';
        if (cellType === 'inlineStr') {
          value = Array.from(cellXml.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g))
            .map((m) => decodeXmlEntities(m[1]))
            .join('');
        } else {
          const rawVal = decodeXmlEntities(cellXml.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? '');
          if (cellType === 's') {
            const idx = Number.parseInt(rawVal, 10);
            value = Number.isFinite(idx) ? sharedStrings[idx] ?? '' : '';
          } else if (cellType === 'b') {
            value = rawVal === '1' ? 'TRUE' : 'FALSE';
          } else {
            value = rawVal;
          }
        }
        while (currentRow.length <= colIdx) currentRow.push('');
        currentRow[colIdx] = value;
        if (colIdx + 1 > maxCols) maxCols = colIdx + 1;
      }
      if (currentRow.some((c) => c !== '')) rawRows.push(currentRow);
    }
  }

  rawRows = rawRows.map((r) => Array.from({ length: maxCols }, (_, i) => r[i] ?? ''));
  const table = recordsToSpreadsheetTable(rawRows, true);

  return {
    sheet: {
      name: sheetName,
      table,
      rowCount: table.rows.length,
      columnCount: table.headers.length,
      truncatedRows,
      truncatedCols,
    },
    hasFormulas,
  };
}

export async function readXlsxWorkbookSafely(buffer: ArrayBuffer): Promise<WorkbookReadResult> {
  const { default: JSZip } = await import('jszip');
  let zip: import('jszip');
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    throw new Error('This file is corrupted or is not a valid ZIP-based .xlsx workbook.');
  }

  const allPaths = Object.keys(zip.files);
  if (allPaths.length > SPREADSHEET_LIMITS.maxArchiveEntries) {
    throw new Error(`Workbook archive exceeds the safe entry limit (${SPREADSHEET_LIMITS.maxArchiveEntries}).`);
  }

  const hasMacros = allPaths.some((p) => /vbaProject\.bin$/i.test(p));
  const relsEntry = zip.file('xl/_rels/workbook.xml.rels');
  const wbEntry = zip.file('xl/workbook.xml');

  const sheetSpecs: Array<{ name: string; path: string }> = [];

  if (wbEntry && relsEntry) {
    const relsMap = new Map<string, string>();
    const relsXml = await relsEntry.async('string');
    const relMatches = relsXml.matchAll(/<Relationship\b[^>]*>/gi);
    for (const m of relMatches) {
      const tag = m[0];
      const id = tag.match(/\bId="([^"]+)"/i)?.[1];
      const target = tag.match(/\bTarget="([^"]+)"/i)?.[1];
      if (id && target) {
        relsMap.set(id, normalizeZipPath('xl/', decodeXmlEntities(target)));
      }
    }

    const wbXml = await wbEntry.async('string');
    const sheetMatches = wbXml.matchAll(/<sheet\b[^>]*>/gi);
    for (const m of sheetMatches) {
      const tag = m[0];
      const name = decodeXmlEntities(tag.match(/\bname="([^"]+)"/i)?.[1] ?? 'Sheet');
      const rId = tag.match(/\br:id="([^"]+)"/i)?.[1];
      const resolvedPath = rId ? relsMap.get(rId) : undefined;
      if (resolvedPath && zip.file(resolvedPath)) {
        sheetSpecs.push({ name, path: resolvedPath });
      }
    }
  }

  if (sheetSpecs.length === 0) {
    const fallbackPaths = allPaths
      .filter((p) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(p))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    fallbackPaths.forEach((p, idx) => sheetSpecs.push({ name: `Sheet ${idx + 1}`, path: p }));
  }

  if (sheetSpecs.length === 0) {
    throw new Error('No worksheets found inside this .xlsx workbook.');
  }

  const boundedSpecs = sheetSpecs.slice(0, SPREADSHEET_LIMITS.maxSheets);
  const ssEntry = zip.file('xl/sharedStrings.xml');
  const ssXml = ssEntry ? await ssEntry.async('string') : null;
  const sharedStrings =
    typeof DOMParser !== 'undefined'
      ? parseXlsxSharedStrings(ssXml)
      : parseXlsxSharedStringsFallback(ssXml);

  const sheets: SpreadsheetSheetData[] = [];
  let hasFormulas = false;

  for (const spec of boundedSpecs) {
    const entry = zip.file(spec.path);
    if (!entry) continue;
    const sheetXml = await entry.async('string');
    const parsed = parseXlsxSheetXml(sheetXml, sharedStrings, spec.name);
    if (parsed.hasFormulas) hasFormulas = true;
    sheets.push(parsed.sheet);
  }

  return {
    format: 'xlsx',
    sheets,
    hasMacros,
    hasFormulas,
  };
}

/* ---------- Safe ODS Multi-Sheet Reader ---------- */

export async function readOdsWorkbookSafely(buffer: ArrayBuffer): Promise<WorkbookReadResult> {
  const { default: JSZip } = await import('jszip');
  let zip: import('jszip');
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    throw new Error('This file is corrupted or is not a valid ZIP-based .ods spreadsheet.');
  }

  const allPaths = Object.keys(zip.files);
  if (allPaths.length > SPREADSHEET_LIMITS.maxArchiveEntries) {
    throw new Error(`ODS archive exceeds the safe entry limit (${SPREADSHEET_LIMITS.maxArchiveEntries}).`);
  }

  const hasMacros = allPaths.some((p) => /^Basic\//i.test(p) || /script/i.test(p));
  const contentEntry = zip.file('content.xml');
  if (!contentEntry) {
    throw new Error('Missing content.xml inside this .ods spreadsheet.');
  }
  const contentXml = await contentEntry.async('string');

  if (typeof DOMParser === 'undefined') {
    throw new Error('ODS parsing requires browser XML DOMParser support.');
  }

  const doc = parseXmlSafely(contentXml, 'content.xml');
  const tableEls = Array.from(doc.getElementsByTagName('*'))
    .filter((el) => getLocalName(el) === 'table')
    .slice(0, SPREADSHEET_LIMITS.maxSheets);

  if (tableEls.length === 0) {
    throw new Error('No spreadsheet tables found inside this .ods file.');
  }

  const sheets: SpreadsheetSheetData[] = [];
  let hasFormulas = false;

  for (let sIdx = 0; sIdx < tableEls.length; sIdx += 1) {
    const tblEl = tableEls[sIdx];
    const name = tblEl.getAttribute('table:name') || tblEl.getAttribute('name') || `Sheet ${sIdx + 1}`;
    const rawRows: string[][] = [];
    let maxCols = 0;
    let truncatedRows = false;
    let truncatedCols = false;
    let totalCells = 0;

    const rowEls = Array.from(tblEl.children).filter((el) => getLocalName(el) === 'table-row');
    if (rowEls.length > SPREADSHEET_LIMITS.maxRowsPerSheet) truncatedRows = true;

    for (const rowEl of rowEls.slice(0, SPREADSHEET_LIMITS.maxRowsPerSheet)) {
      const currentRow: string[] = [];
      for (const cellEl of Array.from(rowEl.children)) {
        if (getLocalName(cellEl) !== 'table-cell') continue;
        if (cellEl.hasAttribute('table:formula')) hasFormulas = true;
        const repeatRaw = cellEl.getAttribute('table:number-columns-repeated');
        const repeat = repeatRaw
          ? Math.max(1, Math.min(SPREADSHEET_LIMITS.maxColumnsPerSheet, Number.parseInt(repeatRaw, 10) || 1))
          : 1;

        const textParts = Array.from(cellEl.getElementsByTagName('*'))
          .filter((el) => getLocalName(el) === 'p')
          .map((el) => el.textContent ?? '');
        const cellVal = textParts.join('\n').trim();

        // Do not expand huge trailing empty column repeats
        const effectiveRepeat =
          cellVal === '' && currentRow.length + repeat > SPREADSHEET_LIMITS.maxColumnsPerSheet
            ? 0
            : repeat;

        for (let r = 0; r < effectiveRepeat; r += 1) {
          if (currentRow.length >= SPREADSHEET_LIMITS.maxColumnsPerSheet) {
            truncatedCols = true;
            break;
          }
          totalCells += 1;
          if (totalCells > SPREADSHEET_LIMITS.maxCellsPerSheet) {
            truncatedRows = true;
            break;
          }
          currentRow.push(cellVal);
        }
        if (totalCells > SPREADSHEET_LIMITS.maxCellsPerSheet) break;
      }

      // Trim trailing empty cells per row
      while (currentRow.length > 0 && currentRow[currentRow.length - 1] === '') {
        currentRow.pop();
      }
      if (currentRow.length > 0) {
        if (currentRow.length > maxCols) maxCols = currentRow.length;
        rawRows.push(currentRow);
      }
      if (totalCells > SPREADSHEET_LIMITS.maxCellsPerSheet) break;
    }

    const paddedRows = rawRows.map((r) => Array.from({ length: maxCols }, (_, i) => r[i] ?? ''));
    const table = recordsToSpreadsheetTable(paddedRows, true);
    sheets.push({
      name,
      table,
      rowCount: table.rows.length,
      columnCount: table.headers.length,
      truncatedRows,
      truncatedCols,
    });
  }

  return {
    format: 'ods',
    sheets,
    hasMacros,
    hasFormulas,
  };
}
