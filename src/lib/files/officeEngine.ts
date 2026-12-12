/**
 * Local-first Office (DOCX, XLSX, PPTX) & RTF safe inspector/extractor.
 * Lazily imports `jszip` ONLY when an Office archive is opened so initial app bundle stays minimal.
 * Enforces zip-bomb/decompression byte ceilings and NEVER executes macros or embedded scripts.
 */

import type { ParsedCsvTable } from './csvEngine';

const MAX_EXTRACTED_XML_BYTES = 12 * 1024 * 1024; // 12 MB safety ceiling against zip bombs

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num: string) => {
      const code = Number.parseInt(num, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

async function readZipTextSafely(
  zip: import('jszip'),
  entryPath: string
): Promise<string | null> {
  const entry = zip.file(entryPath);
  if (!entry) return null;
  const text = await entry.async('string');
  if (text.length > MAX_EXTRACTED_XML_BYTES) {
    throw new Error('Archive entry exceeds safe local memory limit (12 MB).');
  }
  return text;
}

export interface DocxExtractionResult {
  paragraphs: string[];
  markdown: string;
  plainText: string;
  wordCount: number;
}

export async function extractDocxFromBuffer(
  buffer: ArrayBuffer
): Promise<DocxExtractionResult> {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(buffer);
  const docXml = await readZipTextSafely(zip, 'word/document.xml');
  if (!docXml) {
    throw new Error('This file does not appear to be a valid DOCX archive (missing word/document.xml).');
  }

  const paragraphBlocks = docXml.match(/<w:p[\s>][\s\S]*?<\/w:p>/g) ?? [];
  const paragraphs: string[] = [];
  const markdownLines: string[] = [];

  for (const block of paragraphBlocks) {
    const isHeading1 = /w:val="Heading1"|w:val="Title"/i.test(block);
    const isHeading2 = /w:val="Heading2"|w:val="Subtitle"/i.test(block);
    const isHeading3 = /w:val="Heading3"/i.test(block);
    const runs = Array.from(block.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)).map((m) =>
      decodeXmlEntities(m[1])
    );
    const text = runs.join('').replace(/\s+/g, ' ').trim();
    if (!text) continue;

    paragraphs.push(text);
    if (isHeading1) markdownLines.push(`# ${text}`);
    else if (isHeading2) markdownLines.push(`## ${text}`);
    else if (isHeading3) markdownLines.push(`### ${text}`);
    else markdownLines.push(text);
  }

  const plainText = paragraphs.join('\n\n');
  const markdown = markdownLines.join('\n\n');
  const wordCount = plainText.trim() ? plainText.trim().split(/\s+/).length : 0;

  return { paragraphs, markdown, plainText, wordCount };
}

function columnLettersToIndex(letters: string): number {
  let index = 0;
  for (let i = 0; i < letters.length; i += 1) {
    index = index * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, index - 1);
}

export interface XlsxExtractionResult {
  sheetName: string;
  sheetCount: number;
  table: ParsedCsvTable;
}

export async function extractXlsxFromBuffer(
  buffer: ArrayBuffer
): Promise<XlsxExtractionResult> {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(buffer);

  const sheetPaths = Object.keys(zip.files)
    .filter((p) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(p))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  if (sheetPaths.length === 0) {
    throw new Error('This file does not appear to be a valid XLSX workbook (no worksheet XML found).');
  }

  const sharedStringsXml = await readZipTextSafely(zip, 'xl/sharedStrings.xml');
  const sharedStrings: string[] = [];
  if (sharedStringsXml) {
    const siMatches = sharedStringsXml.match(/<si[\s>][\s\S]*?<\/si>/g) ?? [];
    for (const si of siMatches) {
      const parts = Array.from(si.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)).map((m) =>
        decodeXmlEntities(m[1])
      );
      sharedStrings.push(parts.join(''));
    }
  }

  const sheetXml = await readZipTextSafely(zip, sheetPaths[0]);
  if (!sheetXml) {
    throw new Error('Unable to read the primary worksheet from this XLSX file.');
  }

  const rowBlocks = sheetXml.match(/<row[\s>][\s\S]*?<\/row>/g) ?? [];
  const rawRows: string[][] = [];
  let maxCols = 0;

  for (const rowXml of rowBlocks) {
    const cells = rowXml.match(/<c[\s>][\s\S]*?<\/c>/g) ?? [];
    const currentRow: string[] = [];
    for (const cellXml of cells) {
      const refMatch = cellXml.match(/\br="([A-Z]+)\d+"/i);
      const colIdx = refMatch ? columnLettersToIndex(refMatch[1].toUpperCase()) : currentRow.length;
      const typeMatch = cellXml.match(/\bt="([^"]+)"/);
      const cellType = typeMatch ? typeMatch[1] : '';

      let value = '';
      if (cellType === 'inlineStr') {
        const inlineParts = Array.from(cellXml.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)).map((m) =>
          decodeXmlEntities(m[1])
        );
        value = inlineParts.join('');
      } else {
        const vMatch = cellXml.match(/<v>([\s\S]*?)<\/v>/);
        const rawVal = vMatch ? decodeXmlEntities(vMatch[1]) : '';
        if (cellType === 's') {
          const idx = Number.parseInt(rawVal, 10);
          value = Number.isFinite(idx) && sharedStrings[idx] !== undefined ? sharedStrings[idx] : '';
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
    if (currentRow.some((c) => c.trim() !== '')) {
      rawRows.push(currentRow);
    }
  }

  if (rawRows.length === 0 || maxCols === 0) {
    return {
      sheetName: 'Sheet 1',
      sheetCount: sheetPaths.length,
      table: { headers: ['Column 1'], rows: [] },
    };
  }

  const headers = Array.from({ length: maxCols }, (_, i) => {
    const label = (rawRows[0][i] ?? '').trim();
    return label || `Column ${i + 1}`;
  });
  const rows = rawRows.slice(1).map((r) =>
    Array.from({ length: maxCols }, (_, i) => r[i] ?? '')
  );

  return {
    sheetName: 'Sheet 1',
    sheetCount: sheetPaths.length,
    table: { headers, rows },
  };
}

export interface PptxExtractionResult {
  slides: Array<{ index: number; lines: string[] }>;
  markdown: string;
}

export async function extractPptxFromBuffer(
  buffer: ArrayBuffer
): Promise<PptxExtractionResult> {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(buffer);
  const slidePaths = Object.keys(zip.files)
    .filter((p) => /^ppt\/slides\/slide\d+\.xml$/i.test(p))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  if (slidePaths.length === 0) {
    throw new Error('This file does not appear to be a valid PPTX deck (no slide XML found).');
  }

  const slides: Array<{ index: number; lines: string[] }> = [];
  for (let i = 0; i < slidePaths.length; i += 1) {
    const xml = await readZipTextSafely(zip, slidePaths[i]);
    if (!xml) continue;
    const paraBlocks = xml.match(/<a:p[\s>][\s\S]*?<\/a:p>/g) ?? [];
    const lines: string[] = [];
    for (const para of paraBlocks) {
      const texts = Array.from(para.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)).map((m) =>
        decodeXmlEntities(m[1])
      );
      const joined = texts.join('').replace(/\s+/g, ' ').trim();
      if (joined) lines.push(joined);
    }
    slides.push({ index: i + 1, lines });
  }

  const markdown = slides
    .map((s) => `## Slide ${s.index}\n\n${s.lines.length > 0 ? s.lines.map((l) => `- ${l}`).join('\n') : '_No extractable text on this slide_'}`)
    .join('\n\n');

  return { slides, markdown };
}

/**
 * Pure local RTF plain-text extractor (strips RTF control words & groups cleanly).
 */
export function extractPlainTextFromRtf(rtf: string): string {
  if (!rtf.trimStart().startsWith('{\\rtf')) {
    return rtf;
  }
  return rtf
    .replace(/\{\\\*\\[^{}]*\}/g, ' ')
    .replace(/\{\\(fonttbl|colortbl|stylesheet|info|pict)[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g, ' ')
    .replace(/\\par[d]?\b ?/g, '\n')
    .replace(/\\line\b ?/g, '\n')
    .replace(/\\tab\b ?/g, '\t')
    .replace(/\\'([0-9a-fA-F]{2})/g, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16))
    )
    .replace(/\\[a-z]+-?\d* ?/gi, '')
    .replace(/[{}]/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
