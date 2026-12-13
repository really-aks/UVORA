/**
 * Local-first PDF inspection, visual page planning, annotation embedding,
 * and non-destructive export powered by `pdf-lib`.
 * Lazily imports `pdf-lib` ONLY when a PDF operation runs so the initial bundle stays light.
 * Never mutates the original file buffer — always generates a separate output Uint8Array.
 */

export interface PdfInspectionSummary {
  pageCount: number;
  title: string | null;
  author: string | null;
  pages: Array<{ index: number; widthPt: number; heightPt: number; rotation: number }>;
}

export type PdfQuarterTurn = 0 | 90 | 180 | 270;

export interface PdfPagePlanItem {
  id: string;
  /** 0-indexed page index in the source PDF document */
  sourcePageIndex: number;
  /** Additional clockwise rotation applied visually by the user */
  rotateDegrees: PdfQuarterTurn;
  /** Soft-deleted pages are omitted from export unless restored */
  deleted?: boolean;
}

export type PdfAnnotationItem =
  | {
      id: string;
      type: 'highlight';
      /** Normalized top-left coordinates [0..1] in the visual page frame */
      x: number;
      y: number;
      width: number;
      height: number;
      color: string;
    }
  | {
      id: string;
      type: 'rect';
      x: number;
      y: number;
      width: number;
      height: number;
      color: string;
      strokeWidth: number;
    }
  | {
      id: string;
      type: 'freehand';
      points: Array<{ x: number; y: number }>;
      color: string;
      strokeWidth: number;
    }
  | {
      id: string;
      type: 'text';
      x: number;
      y: number;
      text: string;
      color: string;
      fontSize: number;
    };

/**
 * Pure parser for human-friendly page ranges like "1-3, 5, 7-8" (1-indexed).
 * Returns user-ordered 0-indexed page numbers, or an error message if invalid.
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

function parseHexToRgbTuple(hex: string): [number, number, number] {
  const cleaned = hex.replace('#', '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return [
      parseInt(cleaned.slice(0, 2), 16) / 255,
      parseInt(cleaned.slice(2, 4), 16) / 255,
      parseInt(cleaned.slice(4, 6), 16) / 255,
    ];
  }
  return [0.15, 0.39, 0.92];
}

/**
 * Maps a normalized visual point (u, v) in [0..1] from top-left of the rendered visual
 * page back into PDF unrotated user-space coordinates (xPt, yPt) with bottom-left origin.
 */
function mapVisualPointToPdf(
  u: number,
  v: number,
  widthPt: number,
  heightPt: number,
  totalRotationDeg: number
): { x: number; y: number } {
  const normRot = ((totalRotationDeg % 360) + 360) % 360;
  if (normRot === 90) {
    // Visual top-left corresponds to PDF bottom-left; visual x -> PDF +y, visual y -> PDF +x
    return {
      x: v * widthPt,
      y: u * heightPt,
    };
  }
  if (normRot === 180) {
    return {
      x: (1 - u) * widthPt,
      y: v * heightPt,
    };
  }
  if (normRot === 270) {
    return {
      x: (1 - v) * widthPt,
      y: (1 - u) * heightPt,
    };
  }
  // 0 degrees: standard PDF bottom-left origin
  return {
    x: u * widthPt,
    y: (1 - v) * heightPt,
  };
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
  /** Structured visual page order, per-page rotation, and deletion plan */
  pagePlan?: PdfPagePlanItem[];
  /** Optional annotations keyed by PdfPagePlanItem.id or String(sourcePageIndex) */
  annotationsByPageKey?: Record<string, PdfAnnotationItem[]>;
  /** Legacy/advanced range expression override when pagePlan is not provided */
  pageRangeExpr?: string;
  /** Additional global rotation delta (applied on top of per-page rotation if provided) */
  rotateDegrees?: PdfQuarterTurn;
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

  interface ResolvedPlanEntry {
    sourcePageIndex: number;
    rotateDelta: number;
    annotationKey: string;
  }

  let resolvedEntries: ResolvedPlanEntry[] = [];

  if (options.pagePlan && options.pagePlan.length > 0) {
    const kept = options.pagePlan.filter((item) => !item.deleted);
    if (kept.length === 0) {
      throw new Error('At least one page must remain selected before exporting a PDF.');
    }
    for (const item of kept) {
      if (item.sourcePageIndex < 0 || item.sourcePageIndex >= srcCount) {
        throw new Error(`Invalid page index ${item.sourcePageIndex + 1} in page plan.`);
      }
      resolvedEntries.push({
        sourcePageIndex: item.sourcePageIndex,
        rotateDelta: (item.rotateDegrees + (options.rotateDegrees ?? 0)) % 360,
        annotationKey: item.id,
      });
    }
  } else {
    let selectedIndices: number[] = Array.from({ length: srcCount }, (_, i) => i);
    if (options.pageRangeExpr && options.pageRangeExpr.trim()) {
      const parsed = parsePageRangeExpression(options.pageRangeExpr, srcCount);
      if (!parsed.ok) {
        throw new Error(parsed.error);
      }
      selectedIndices = parsed.indices;
    }
    resolvedEntries = selectedIndices.map((idx) => ({
      sourcePageIndex: idx,
      rotateDelta: options.rotateDegrees ?? 0,
      annotationKey: String(idx),
    }));
  }

  const copiedPages = await outDoc.copyPages(
    srcDoc,
    resolvedEntries.map((e) => e.sourcePageIndex)
  );

  for (const page of copiedPages) {
    outDoc.addPage(page);
  }

  const primaryPageCount = copiedPages.length;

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
  const hasAnyAnnotations = Boolean(
    options.annotationsByPageKey &&
      Object.values(options.annotationsByPageKey).some((list) => list && list.length > 0)
  );
  const needsFont = Boolean(
    options.addPageNumbers || options.watermarkText?.trim() || hasAnyAnnotations
  );
  const font = needsFont ? await outDoc.embedFont(StandardFonts.Helvetica) : null;
  const watermark = options.watermarkText?.trim() ?? '';

  allPages.forEach((page, idx) => {
    const planEntry = idx < primaryPageCount ? resolvedEntries[idx] : null;
    const extraRot = planEntry ? planEntry.rotateDelta : (options.rotateDegrees ?? 0);

    if (extraRot !== 0) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + extraRot) % 360));
    }

    const totalRot = ((page.getRotation().angle % 360) + 360) % 360;
    const { width, height } = page.getSize();

    // Burn visual annotations directly into the exported PDF page
    if (planEntry && options.annotationsByPageKey) {
      const pageAnns =
        options.annotationsByPageKey[planEntry.annotationKey] ??
        options.annotationsByPageKey[String(planEntry.sourcePageIndex)] ??
        [];

      for (const ann of pageAnns) {
        const [r, g, b] = parseHexToRgbTuple(ann.color);
        const pdfColor = rgb(r, g, b);

        if (ann.type === 'highlight' || ann.type === 'rect') {
          const p1 = mapVisualPointToPdf(ann.x, ann.y, width, height, totalRot);
          const p2 = mapVisualPointToPdf(
            ann.x + ann.width,
            ann.y + ann.height,
            width,
            height,
            totalRot
          );
          const rectX = Math.min(p1.x, p2.x);
          const rectY = Math.min(p1.y, p2.y);
          const rectW = Math.max(1, Math.abs(p2.x - p1.x));
          const rectH = Math.max(1, Math.abs(p2.y - p1.y));

          if (ann.type === 'highlight') {
            page.drawRectangle({
              x: rectX,
              y: rectY,
              width: rectW,
              height: rectH,
              color: pdfColor,
              opacity: 0.34,
            });
          } else {
            page.drawRectangle({
              x: rectX,
              y: rectY,
              width: rectW,
              height: rectH,
              borderColor: pdfColor,
              borderWidth: Math.max(1, Math.min(8, ann.strokeWidth)),
              opacity: 0,
              borderOpacity: 0.92,
            });
          }
        } else if (ann.type === 'freehand' && ann.points.length >= 2) {
          const thickness = Math.max(1, Math.min(8, ann.strokeWidth));
          for (let i = 1; i < ann.points.length; i += 1) {
            const start = mapVisualPointToPdf(
              ann.points[i - 1].x,
              ann.points[i - 1].y,
              width,
              height,
              totalRot
            );
            const end = mapVisualPointToPdf(
              ann.points[i].x,
              ann.points[i].y,
              width,
              height,
              totalRot
            );
            page.drawLine({
              start,
              end,
              thickness,
              color: pdfColor,
              opacity: 0.92,
            });
          }
        } else if (ann.type === 'text' && font && ann.text.trim()) {
          const pos = mapVisualPointToPdf(ann.x, ann.y, width, height, totalRot);
          const safeText = ann.text.replace(/[^\x20-\x7E]/g, ' ').trim().slice(0, 140);
          if (safeText) {
            const size = Math.max(9, Math.min(32, ann.fontSize));
            page.drawText(safeText, {
              x: Math.max(12, Math.min(width - 24, pos.x)),
              y: Math.max(12, Math.min(height - size - 8, pos.y - size * 0.8)),
              size,
              font,
              color: pdfColor,
              rotate: degrees(totalRot === 0 ? 0 : (360 - totalRot) % 360),
            });
          }
        }
      }
    }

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
      const safeWatermark = watermark.replace(/[^\x20-\x7E]/g, ' ').slice(0, 60);
      if (safeWatermark) {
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
    }
  });

  const bytes = await outDoc.save();
  return { bytes, pageCount: allPages.length };
}

/**
 * Generates a clean 3-page sample PDF completely in browser memory so users can test
 * visual page rendering, thumbnails, rotation, reordering, annotations, and export immediately.
 */
export async function createSampleDemoPdf(): Promise<{
  bytes: Uint8Array;
  fileName: string;
}> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  doc.setTitle('UVORA Sample Project Brief');
  doc.setAuthor('UVORA Local Workspace');

  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const pageSpecs = [
    {
      badge: 'PAGE 1 OF 3 · OVERVIEW',
      title: 'Quarterly Product Review Brief',
      accent: rgb(0.15, 0.39, 0.92),
      lines: [
        'Prepared locally inside UVORA Visual PDF Studio.',
        '',
        'Key Objectives:',
        '1. Review visual page thumbnails and verify reading order.',
        '2. Test per-page rotation, reordering, or extracting selected pages.',
        '3. Try adding a highlight, rectangle, freehand note, or text callout.',
        '4. Export a clean new PDF copy without altering the original file.',
      ],
    },
    {
      badge: 'PAGE 2 OF 3 · SCHEDULE & MILESTONES',
      title: 'Delivery Schedule & Local Checklist',
      accent: rgb(0.03, 0.57, 0.7),
      lines: [
        'Week 1 — Gather reference PDFs, spreadsheets, and screenshots.',
        'Week 2 — Merge supporting appendices and apply page numbers.',
        'Week 3 — Annotate review items directly on document pages.',
        'Week 4 — Export clean final package and archive JSON backup.',
        '',
        'Tip: Select only Page 2 in the thumbnail bar and click Extract Selected',
        'to download a single-page schedule sheet.',
      ],
    },
    {
      badge: 'PAGE 3 OF 3 · NOTES & SIGN-OFF',
      title: 'Review Notes & Action Summary',
      accent: rgb(0.49, 0.23, 0.93),
      lines: [
        'Use the annotation tools above the viewer to mark this page:',
        '- Highlight key deadlines in translucent yellow or cyan.',
        '- Draw boxes around priority sections or add a text note.',
        '- Rotate or delete this page if you want a 2-page summary export.',
        '',
        'All processing occurs 100% inside your browser memory.',
      ],
    },
  ];

  for (const spec of pageSpecs) {
    const page = doc.addPage([595, 842]); // A4 portrait
    const { width, height } = page.getSize();

    // Subtle header accent bar
    page.drawRectangle({
      x: 48,
      y: height - 96,
      width: width - 96,
      height: 6,
      color: spec.accent,
    });

    page.drawText(spec.badge, {
      x: 48,
      y: height - 124,
      size: 10,
      font: fontBold,
      color: spec.accent,
    });

    page.drawText(spec.title, {
      x: 48,
      y: height - 156,
      size: 22,
      font: fontBold,
      color: rgb(0.05, 0.08, 0.16),
    });

    // Subtle card frame
    page.drawRectangle({
      x: 48,
      y: height - 470,
      width: width - 96,
      height: 280,
      color: rgb(0.97, 0.98, 1),
      borderColor: rgb(0.84, 0.88, 0.94),
      borderWidth: 1,
    });

    let cursorY = height - 222;
    for (const line of spec.lines) {
      if (line.trim()) {
        page.drawText(line, {
          x: 68,
          y: cursorY,
          size: 12,
          font: fontRegular,
          color: rgb(0.18, 0.23, 0.32),
        });
      }
      cursorY -= 24;
    }

    page.drawText('UVORA · Local-First Browser File Studio (Zero Uploads)', {
      x: 48,
      y: 42,
      size: 9,
      font: fontRegular,
      color: rgb(0.45, 0.51, 0.6),
    });
  }

  const bytes = await doc.save();
  return {
    bytes,
    fileName: 'uvora-sample-3page-brief.pdf',
  };
}
