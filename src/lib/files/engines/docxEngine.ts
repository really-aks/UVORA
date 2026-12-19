/**
 * Safe browser-local DOCX reader for UVORA File & Document Studio.
 * Parses `word/document.xml` (plus optional `word/numbering.xml` metadata)
 * strictly read-only via JSZip + XML DOMParser with decompression limits.
 *
 * - Never executes macros (`vbaProject.bin`), embedded scripts, or external relationships.
 * - Preserves headings, paragraphs, bold/italic emphasis, lists, and tables.
 * - Works cleanly in both browsers (`DOMParser`) and Node test contexts via a minimal XML helper.
 */

export interface DocxInlineRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
}

export type DocxBlock =
  | { type: 'heading'; level: 1 | 2 | 3 | 4; runs: DocxInlineRun[]; text: string }
  | { type: 'paragraph'; runs: DocxInlineRun[]; text: string }
  | { type: 'list-item'; ordered: boolean; level: number; runs: DocxInlineRun[]; text: string }
  | { type: 'table'; rows: string[][] };

export interface DocxReadResult {
  blocks: DocxBlock[];
  plainText: string;
  markdown: string;
  wordCount: number;
  paragraphCount: number;
  tableCount: number;
  hasMacros: boolean;
  hasImages: boolean;
}

const MAX_DOCX_XML_BYTES = 12 * 1024 * 1024;
const MAX_DOCX_ENTRIES = 2_000;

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

function getLocalName(el: Element): string {
  return (el.localName || el.tagName.split(':').pop() || '').toLowerCase();
}

function findDirectChild(parent: Element, localName: string): Element | null {
  for (const child of Array.from(parent.children)) {
    if (getLocalName(child) === localName) return child;
  }
  return null;
}

function getWordAttr(el: Element, localName: string): string | null {
  return el.getAttribute(`w:${localName}`) ?? el.getAttribute(localName);
}

function parseRunFormatting(rEl: Element): { bold: boolean; italic: boolean; underline: boolean } {
  const rPr = findDirectChild(rEl, 'rpr');
  if (!rPr) return { bold: false, italic: false, underline: false };

  const bEl = findDirectChild(rPr, 'b');
  const iEl = findDirectChild(rPr, 'i');
  const uEl = findDirectChild(rPr, 'u');

  const isEnabled = (el: Element | null) => {
    if (!el) return false;
    const val = (getWordAttr(el, 'val') ?? '').toLowerCase();
    return val !== '0' && val !== 'false' && val !== 'none';
  };

  return {
    bold: isEnabled(bEl),
    italic: isEnabled(iEl),
    underline: isEnabled(uEl),
  };
}

function extractParagraphContent(
  pEl: Element,
  orderedNumIds: ReadonlySet<string>
): DocxBlock | null {
  const pPr = findDirectChild(pEl, 'ppr');
  let headingLevel: 1 | 2 | 3 | 4 | null = null;
  let listLevel: number | null = null;
  let isOrdered = false;

  if (pPr) {
    const pStyle = findDirectChild(pPr, 'pstyle');
    const styleVal = (pStyle ? getWordAttr(pStyle, 'val') ?? '' : '').toLowerCase();
    if (styleVal === 'title' || styleVal === 'heading1' || styleVal === 'heading 1') {
      headingLevel = 1;
    } else if (styleVal === 'subtitle' || styleVal === 'heading2' || styleVal === 'heading 2') {
      headingLevel = 2;
    } else if (styleVal === 'heading3' || styleVal === 'heading 3') {
      headingLevel = 3;
    } else if (styleVal === 'heading4' || styleVal === 'heading 4') {
      headingLevel = 4;
    }

    const numPr = findDirectChild(pPr, 'numpr');
    if (numPr) {
      const ilvlEl = findDirectChild(numPr, 'ilvl');
      const numIdEl = findDirectChild(numPr, 'numid');
      const parsedLvl = ilvlEl ? Number.parseInt(getWordAttr(ilvlEl, 'val') ?? '0', 10) : 0;
      listLevel = Number.isFinite(parsedLvl) ? Math.max(0, Math.min(6, parsedLvl)) : 0;
      const numId = numIdEl ? getWordAttr(numIdEl, 'val') ?? '' : '';
      isOrdered = orderedNumIds.has(numId);
    }
  }

  const runs: DocxInlineRun[] = [];

  function visitInlineContainer(container: Element) {
    for (const child of Array.from(container.children)) {
      const name = getLocalName(child);
      if (name === 'r') {
        const fmt = parseRunFormatting(child);
        let runText = '';
        for (const rChild of Array.from(child.children)) {
          const rName = getLocalName(rChild);
          if (rName === 't') {
            runText += rChild.textContent ?? '';
          } else if (rName === 'tab') {
            runText += '\t';
          } else if (rName === 'br' || rName === 'cr') {
            runText += '\n';
          }
        }
        if (runText.length > 0) {
          runs.push({
            text: runText,
            ...(fmt.bold ? { bold: true } : {}),
            ...(fmt.italic ? { italic: true } : {}),
            ...(fmt.underline ? { underline: true } : {}),
          });
        }
      } else if (name === 'hyperlink' || name === 'ins' || name === 'sdtcontent' || name === 'smarttag') {
        visitInlineContainer(child);
      }
    }
  }

  visitInlineContainer(pEl);

  const text = runs.map((r) => r.text).join('').replace(/\u00a0/g, ' ').trim();
  if (!text) return null;

  if (headingLevel) {
    return { type: 'heading', level: headingLevel, runs, text };
  }
  if (listLevel !== null) {
    return { type: 'list-item', ordered: isOrdered, level: listLevel, runs, text };
  }
  return { type: 'paragraph', runs, text };
}

function extractTable(tblEl: Element): string[][] {
  const rows: string[][] = [];
  for (const child of Array.from(tblEl.children)) {
    if (getLocalName(child) !== 'tr') continue;
    const cells: string[] = [];
    for (const cellChild of Array.from(child.children)) {
      if (getLocalName(cellChild) !== 'tc') continue;
      const cellParagraphs: string[] = [];
      for (const tcChild of Array.from(cellChild.children)) {
        if (getLocalName(tcChild) === 'p') {
          const block = extractParagraphContent(tcChild, new Set());
          if (block && 'text' in block) {
            cellParagraphs.push(block.text);
          }
        }
      }
      cells.push(cellParagraphs.join(' ').trim());
    }
    if (cells.length > 0) {
      rows.push(cells);
    }
  }
  return rows;
}

function formatRunsAsMarkdown(runs: DocxInlineRun[]): string {
  return runs
    .map((run) => {
      if (!run.text.trim()) return run.text;
      let chunk = run.text;
      if (run.bold && run.italic) chunk = `***${chunk.trim()}***`;
      else if (run.bold) chunk = `**${chunk.trim()}**`;
      else if (run.italic) chunk = `*${chunk.trim()}*`;
      const lead = run.text.match(/^\s*/)?.[0] ?? '';
      const trail = run.text.match(/\s*$/)?.[0] ?? '';
      return `${lead}${chunk.trim()}${trail}`;
    })
    .join('')
    .trim();
}

function parseOrderedNumIdsFromXml(numberingXml: string | null): Set<string> {
  const ordered = new Set<string>();
  if (!numberingXml || typeof DOMParser === 'undefined') return ordered;
  try {
    const doc = new DOMParser().parseFromString(numberingXml, 'application/xml');
    if (doc.querySelector('parsererror')) return ordered;
    const abstractOrdered = new Set<string>();
    for (const el of Array.from(doc.getElementsByTagName('*'))) {
      const local = getLocalName(el);
      if (local === 'abstractnum') {
        const absId = getWordAttr(el, 'abstractNumId') ?? '';
        const firstLvl = Array.from(el.children).find((c) => getLocalName(c) === 'lvl');
        const fmtEl = firstLvl ? findDirectChild(firstLvl, 'numfmt') : null;
        const fmtVal = (fmtEl ? getWordAttr(fmtEl, 'val') ?? '' : '').toLowerCase();
        if (fmtVal && fmtVal !== 'bullet' && fmtVal !== 'none') {
          abstractOrdered.add(absId);
        }
      }
    }
    for (const el of Array.from(doc.getElementsByTagName('*'))) {
      if (getLocalName(el) === 'num') {
        const numId = getWordAttr(el, 'numId') ?? '';
        const absRef = findDirectChild(el, 'abstractnumid');
        const absId = absRef ? getWordAttr(absRef, 'val') ?? '' : '';
        if (numId && abstractOrdered.has(absId)) {
          ordered.add(numId);
        }
      }
    }
  } catch {
    return ordered;
  }
  return ordered;
}

function parseDocxFallbackWithoutDom(docXml: string): DocxBlock[] {
  const blocks: DocxBlock[] = [];
  const paragraphBlocks = docXml.match(/<w:p[\s>][\s\S]*?<\/w:p>/g) ?? [];
  for (const block of paragraphBlocks) {
    const isH1 = /w:val="(?:Heading1|Heading 1|Title)"/i.test(block);
    const isH2 = /w:val="(?:Heading2|Heading 2|Subtitle)"/i.test(block);
    const isH3 = /w:val="(?:Heading3|Heading 3)"/i.test(block);
    const isList = /<w:numPr[\s>]/i.test(block);
    const runs = Array.from(block.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)).map((m) => ({
      text: decodeXmlEntities(m[1]),
    }));
    const text = runs.map((r) => r.text).join('').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    if (isH1) blocks.push({ type: 'heading', level: 1, runs, text });
    else if (isH2) blocks.push({ type: 'heading', level: 2, runs, text });
    else if (isH3) blocks.push({ type: 'heading', level: 3, runs, text });
    else if (isList) blocks.push({ type: 'list-item', ordered: false, level: 0, runs, text });
    else blocks.push({ type: 'paragraph', runs, text });
  }
  return blocks;
}

export function buildDocxOutputs(
  blocks: DocxBlock[],
  hasMacros: boolean,
  hasImages: boolean
): DocxReadResult {
  const plainParts: string[] = [];
  const mdParts: string[] = [];
  let paragraphCount = 0;
  let tableCount = 0;

  for (const block of blocks) {
    if (block.type === 'heading') {
      paragraphCount += 1;
      plainParts.push(block.text);
      mdParts.push(`${'#'.repeat(Math.min(3, block.level))} ${block.text}`);
    } else if (block.type === 'paragraph') {
      paragraphCount += 1;
      plainParts.push(block.text);
      mdParts.push(formatRunsAsMarkdown(block.runs));
    } else if (block.type === 'list-item') {
      paragraphCount += 1;
      const indent = '  '.repeat(block.level);
      const bullet = block.ordered ? '1.' : '-';
      plainParts.push(`${indent}${bullet} ${block.text}`);
      mdParts.push(`${indent}${bullet} ${formatRunsAsMarkdown(block.runs)}`);
    } else if (block.type === 'table') {
      tableCount += 1;
      plainParts.push(block.rows.map((r) => r.join('\t')).join('\n'));
      if (block.rows.length > 0) {
        const colCount = Math.max(...block.rows.map((r) => r.length));
        const padded = block.rows.map((r) =>
          Array.from({ length: colCount }, (_, i) => (r[i] ?? '').replace(/\|/g, '\\|'))
        );
        const header = `| ${padded[0].join(' | ')} |`;
        const sep = `| ${Array.from({ length: colCount }, () => '---').join(' | ')} |`;
        const body = padded.slice(1).map((r) => `| ${r.join(' | ')} |`).join('\n');
        mdParts.push(body ? `${header}\n${sep}\n${body}` : `${header}\n${sep}`);
      }
    }
  }

  const plainText = plainParts.join('\n\n');
  const markdown = mdParts.join('\n\n');
  const wordCount = plainText.trim() ? plainText.trim().split(/\s+/).length : 0;

  return {
    blocks,
    plainText,
    markdown,
    wordCount,
    paragraphCount,
    tableCount,
    hasMacros,
    hasImages,
  };
}

/**
 * Reads a `.docx` ArrayBuffer safely using JSZip + XML DOMParser.
 */
export async function readDocxSafely(buffer: ArrayBuffer): Promise<DocxReadResult> {
  const { default: JSZip } = await import('jszip');
  let zip: import('jszip');
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    throw new Error('This file is corrupted or is not a valid ZIP-based .docx document.');
  }

  const entryNames = Object.keys(zip.files);
  if (entryNames.length > MAX_DOCX_ENTRIES) {
    throw new Error(`DOCX archive exceeds the safe entry limit (${MAX_DOCX_ENTRIES}).`);
  }

  const hasMacros = entryNames.some((n) => /vbaProject\.bin$/i.test(n));
  const hasImages = entryNames.some((n) => /^word\/media\//i.test(n));

  const docEntry = zip.file('word/document.xml');
  if (!docEntry) {
    throw new Error(
      'Missing word/document.xml. This file does not appear to be a valid .docx Word document (legacy .doc files are not supported).'
    );
  }

  const docXml = await docEntry.async('string');
  if (docXml.length > MAX_DOCX_XML_BYTES) {
    throw new Error('Document XML exceeds the safe 12 MB browser-local reading limit.');
  }
  if (/<!\s*(DOCTYPE|ENTITY)/i.test(docXml)) {
    throw new Error('Document XML contains disallowed DTD/ENTITY declarations.');
  }

  const numberingEntry = zip.file('word/numbering.xml');
  const numberingXml = numberingEntry
    ? (await numberingEntry.async('string')).slice(0, MAX_DOCX_XML_BYTES)
    : null;
  const orderedNumIds = parseOrderedNumIdsFromXml(numberingXml);

  if (typeof DOMParser === 'undefined') {
    return buildDocxOutputs(parseDocxFallbackWithoutDom(docXml), hasMacros, hasImages);
  }

  const doc = new DOMParser().parseFromString(docXml, 'application/xml');
  if (doc.querySelector('parsererror')) {
    throw new Error('Unable to parse word/document.xml — the document structure appears malformed.');
  }

  const body = Array.from(doc.getElementsByTagName('*')).find((el) => getLocalName(el) === 'body');
  if (!body) {
    throw new Error('Document body element is missing inside word/document.xml.');
  }

  const blocks: DocxBlock[] = [];
  for (const child of Array.from(body.children)) {
    const local = getLocalName(child);
    if (local === 'p') {
      const pBlock = extractParagraphContent(child, orderedNumIds);
      if (pBlock) blocks.push(pBlock);
    } else if (local === 'tbl') {
      const rows = extractTable(child);
      if (rows.length > 0) {
        blocks.push({ type: 'table', rows });
      }
    } else if (local === 'sdt') {
      const sdtContent = findDirectChild(child, 'sdtcontent');
      if (sdtContent) {
        for (const inner of Array.from(sdtContent.children)) {
          const iLocal = getLocalName(inner);
          if (iLocal === 'p') {
            const pBlock = extractParagraphContent(inner, orderedNumIds);
            if (pBlock) blocks.push(pBlock);
          } else if (iLocal === 'tbl') {
            const rows = extractTable(inner);
            if (rows.length > 0) blocks.push({ type: 'table', rows });
          }
        }
      }
    }
  }

  return buildDocxOutputs(blocks, hasMacros, hasImages);
}
