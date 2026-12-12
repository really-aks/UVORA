/**
 * Local-first PDF inspection and page operations powered by `pdf-lib`.
 * Lazily imports `pdf-lib` ONLY when a PDF file is opened or exported so the initial bundle stays light.
 * Never mutates the original file buffer — always generates a separate output Uint8Array.
 */

export interface PdfInspectionSummary {
  pageCount: number;
  title: string | null;
  author: string | null;
  pages: Array<{ index: number; widthPt: number; heightPt: number; rotation: number }>;
}

/**
 * Pure parser for human-friendly page ranges like "1-3, 5, 7-8" (1-indexed).
 * Returns sorted or user-ordered 0-indexed page numbers, or an error message if invalid.
 */
export function parsePageRangeExpression(
  expr: string,
  pageCount: number
): { ok: true; indices: number[] } | { ok: false; error: string } {
  const trimmed = expr.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter at least one page number or range (e.g. 1-3, 5).' };
  }
  if (pageCount <= 0) {
    return { ok: false, error: 'This PDF has no readable pages.' };
  }

  const indices: number[] = [];
  const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      const pageNum = Number.parseInt(part, 10);
      if (pageNum < 1 || pageNum > pageCount) {
        return {
          ok: false,
          error: `Page ${pageNum} is out of range (this PDF has ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}).`,
        };
      }
      indices.push(pageNum - 1);
    } else if (/^\d+\s*-\s*\d+$/.test(part)) {
      const [startStr, endStr] = part.split('-').map((s) => s.trim());
      const start = Number.parseInt(startStr, 10);
      const end = Number.parseInt(endStr, 10);
      if (start < 1 || end < 1 || start > pageCount || end > pageCount) {
        return {
          ok: false,
          error: `Range "${part}" exceeds the document bounds (1–${pageCount}).`,
        };
      }
      const step = start <= end ? 1 : -1;
      for (let p = start; step > 0 ? p <= end : p >= end; p += step) {
        indices.push(p - 1);
      }
    } else {
      return {
        ok: false,
        error: `Could not understand "${part}". Use numbers and ranges like "1-3, 5".`,
      };
    }
  }

  if (indices.length === 0) {
    return { ok: false, error: 'No pages selected.' };
  }
  return { ok: true, indices };
}

export async function inspectPdfBuffer(buffer: ArrayBuffer): Promise<PdfInspectionSummary> {
  const { PDFDocument } = await import('pdf-lib');
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: false });
  const pages = doc.getPages().map((page, idx) => {
    const { width, height } = page.getSize();
    return {
      index: idx + 1,
      widthPt: Math.round(width),
      heightPt: Math.round(height),
      rotation: page.getRotation().angle,
    };
  });
  return {
    pageCount: pages.length,
    title: doc.getTitle() ?? null,
    author: doc.getAuthor() ?? null,
    pages,
  };
}

export interface PdfTransformOptions {
  pageRangeExpr?: string;
  rotateDegrees?: 0 | 90 | 180 | 270;
  addPageNumbers?: boolean;
  watermarkText?: string;
  extraMergeBuffers?: ArrayBuffer[];
}

export async function buildTransformedPdf(
  sourceBuffer: ArrayBuffer,
  options: PdfTransformOptions
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const { PDFDocument, StandardFonts, degrees, rgb } = await import('pdf-lib');
  const srcDoc = await PDFDocument.load(sourceBuffer, { ignoreEncryption: false });
  const outDoc = await PDFDocument.create();

  const srcCount = srcDoc.getPageCount();
  let selectedIndices: number[] = Array.from({ length: srcCount }, (_, i) => i);

  if (options.pageRangeExpr && options.pageRangeExpr.trim()) {
    const parsed = parsePageRangeExpression(options.pageRangeExpr, srcCount);
    if (!parsed.ok) {
      throw new Error(parsed.error);
    }
    selectedIndices = parsed.indices;
  }

  const copiedPages = await outDoc.copyPages(srcDoc, selectedIndices);
  for (const page of copiedPages) {
    outDoc.addPage(page);
  }

  // Optional local PDF merge with additional uploaded PDFs
  if (options.extraMergeBuffers && options.extraMergeBuffers.length > 0) {
    for (const extraBuf of options.extraMergeBuffers) {
      const extraDoc = await PDFDocument.load(extraBuf, { ignoreEncryption: false });
      const extraIndices = extraDoc.getPageIndices();
      const extraPages = await outDoc.copyPages(extraDoc, extraIndices);
      for (const page of extraPages) {
        outDoc.addPage(page);
      }
    }
  }

  const allPages = outDoc.getPages();
  const font =
    options.addPageNumbers || options.watermarkText?.trim()
      ? await outDoc.embedFont(StandardFonts.Helvetica)
      : null;

  const rotateDelta = options.rotateDegrees ?? 0;
  const watermark = options.watermarkText?.trim() ?? '';

  allPages.forEach((page, idx) => {
    if (rotateDelta !== 0) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + rotateDelta) % 360));
    }

    const { width, height } = page.getSize();

    if (font && options.addPageNumbers) {
      const label = `${idx + 1} / ${allPages.length}`;
      const textWidth = font.widthOfTextAtSize(label, 10);
      page.drawText(label, {
        x: Math.max(18, (width - textWidth) / 2),
        y: 18,
        size: 10,
        font,
        color: rgb(0.32, 0.36, 0.44),
      });
    }

    if (font && watermark) {
      const safeWatermark = watermark.slice(0, 60);
      const fontSize = Math.max(20, Math.min(44, Math.floor(width / 14)));
      const w = font.widthOfTextAtSize(safeWatermark, fontSize);
      page.drawText(safeWatermark, {
        x: Math.max(24, (width - w) / 2),
        y: height / 2,
        size: fontSize,
        font,
        color: rgb(0.45, 0.52, 0.65),
        opacity: 0.24,
        rotate: degrees(32),
      });
    }
  });

  const bytes = await outDoc.save();
  return { bytes, pageCount: allPages.length };
}
