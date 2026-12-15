/**
 * Pure rotation-aware PDF visual-to-user-space coordinate geometry & stroke simplification engine
 * for UVORA Group 1.3 (`file-pdf-markup` & `file-pdf-convert`).
 *
 * Coordinate Conventions:
 * - Visual normalized coordinates `(u, v)` are in `[0, 1] × [0, 1]` with origin `(0, 0)` at the
 *   TOP-LEFT of the page as visually rendered on screen (after applying the page's `/Rotate` value).
 * - PDF user-space coordinates `(x, y)` have origin `(0, 0)` at the BOTTOM-LEFT of the unrotated
 *   MediaBox, shifted by the active CropBox / MediaBox origin `(originX, originY)`.
 * - Supports all four quarter-turn PDF page rotations (`0°`, `90°`, `180°`, `270°`) plus arbitrary
 *   CropBox offsets without drift or misplacement.
 */

export type PdfQuarterRotation = 0 | 90 | 180 | 270;

export interface PdfPageBox {
  originX: number;
  originY: number;
  width: number;
  height: number;
  rotation: PdfQuarterRotation;
}

export interface NormalizedPoint {
  x: number;
  y: number;
}

export interface NormalizedRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PdfPoint {
  x: number;
  y: number;
}

export interface PdfRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PdfImagePlacement {
  x: number;
  y: number;
  width: number;
  height: number;
  rotateDegrees: PdfQuarterRotation;
}

export interface PdfTextPlacement {
  x: number;
  y: number;
  rotateDegrees: number;
}

export type OverlayAnchorPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

/**
 * Normalizes any degree value into a canonical PDF quarter-turn (`0 | 90 | 180 | 270`).
 */
export function normalizeQuarterRotation(angle: number): PdfQuarterRotation {
  const normalized = ((Math.round(angle / 90) * 90) % 360 + 360) % 360;
  if (normalized === 90 || normalized === 180 || normalized === 270) {
    return normalized;
  }
  return 0;
}

/**
 * Clamps a numeric coordinate cleanly into `[min, max]`.
 */
export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

/**
 * Returns the visually rendered width and height (in PDF points) after accounting for `/Rotate`.
 */
export function getVisualPageDimensions(box: PdfPageBox): {
  visualWidth: number;
  visualHeight: number;
} {
  if (box.rotation === 90 || box.rotation === 270) {
    return {
      visualWidth: box.height,
      visualHeight: box.width,
    };
  }
  return {
    visualWidth: box.width,
    visualHeight: box.height,
  };
}

/**
 * Maps a visual normalized point `(u, v)` (`0..1`, top-left origin) to an exact PDF user-space point.
 */
export function visualNormalizedToPdfPoint(
  box: PdfPageBox,
  u: number,
  v: number
): PdfPoint {
  const ox = box.originX;
  const oy = box.originY;
  const w = box.width;
  const h = box.height;

  switch (box.rotation) {
    case 90:
      return {
        x: ox + v * w,
        y: oy + u * h,
      };
    case 180:
      return {
        x: ox + (1 - u) * w,
        y: oy + v * h,
      };
    case 270:
      return {
        x: ox + (1 - v) * w,
        y: oy + (1 - u) * h,
      };
    case 0:
    default:
      return {
        x: ox + u * w,
        y: oy + (1 - v) * h,
      };
  }
}

/**
 * Maps a visual coordinate in visual points `(vx, vy)` (origin top-left of rendered page)
 * into an exact PDF user-space point.
 */
export function visualPointsToPdfPoint(
  box: PdfPageBox,
  vx: number,
  vy: number
): PdfPoint {
  const { visualWidth, visualHeight } = getVisualPageDimensions(box);
  const u = visualWidth > 0 ? vx / visualWidth : 0;
  const v = visualHeight > 0 ? vy / visualHeight : 0;
  return visualNormalizedToPdfPoint(box, u, v);
}

/**
 * Inverse mapping: converts a PDF user-space point `(px, py)` back into visual normalized `(u, v)`.
 * Useful for roundtrip geometry verification and placement assertions.
 */
export function pdfPointToVisualNormalized(
  box: PdfPageBox,
  px: number,
  py: number
): NormalizedPoint {
  const dx = box.width > 0 ? (px - box.originX) / box.width : 0;
  const dy = box.height > 0 ? (py - box.originY) / box.height : 0;

  switch (box.rotation) {
    case 90:
      return { x: dy, y: dx };
    case 180:
      return { x: 1 - dx, y: dy };
    case 270:
      return { x: 1 - dy, y: 1 - dx };
    case 0:
    default:
      return { x: dx, y: 1 - dy };
  }
}

/**
 * Maps an axis-aligned visual normalized rectangle into an exact axis-aligned PDF rectangle
 * suitable for `page.drawRectangle({ x, y, width, height })` across all 4 rotations.
 */
export function visualRectToPdfRect(
  box: PdfPageBox,
  rect: NormalizedRect
): PdfRect {
  const u0 = clamp01(rect.x);
  const v0 = clamp01(rect.y);
  const u1 = clamp01(rect.x + Math.max(0, rect.width));
  const v1 = clamp01(rect.y + Math.max(0, rect.height));

  const c1 = visualNormalizedToPdfPoint(box, u0, v0);
  const c2 = visualNormalizedToPdfPoint(box, u1, v0);
  const c3 = visualNormalizedToPdfPoint(box, u0, v1);
  const c4 = visualNormalizedToPdfPoint(box, u1, v1);

  const minX = Math.min(c1.x, c2.x, c3.x, c4.x);
  const maxX = Math.max(c1.x, c2.x, c3.x, c4.x);
  const minY = Math.min(c1.y, c2.y, c3.y, c4.y);
  const maxY = Math.max(c1.y, c2.y, c3.y, c4.y);

  return {
    x: minX,
    y: minY,
    width: Math.max(0, maxX - minX),
    height: Math.max(0, maxY - minY),
  };
}

/**
 * Computes exact `page.drawImage(...)` placement parameters so an upright visual image
 * (such as a Visual Signature Stamp) lands cleanly inside the visual normalized rectangle
 * across `0°`, `90°`, `180°`, and `270°` page rotations.
 */
export function visualRectToPdfImagePlacement(
  box: PdfPageBox,
  rect: NormalizedRect
): PdfImagePlacement {
  const { visualWidth, visualHeight } = getVisualPageDimensions(box);
  const u0 = clamp01(rect.x);
  const v0 = clamp01(rect.y);
  const uw = Math.max(0.005, Math.min(1 - u0, rect.width));
  const vh = Math.max(0.005, Math.min(1 - v0, rect.height));

  // Visual bottom-left corner corresponds to pdf-lib's rotated image origin `(x, y)`
  const anchor = visualNormalizedToPdfPoint(box, u0, v0 + vh);

  return {
    x: anchor.x,
    y: anchor.y,
    width: uw * visualWidth,
    height: vh * visualHeight,
    rotateDegrees: box.rotation,
  };
}

/**
 * Computes exact `page.drawText(...)` baseline origin and rotation angle for upright text
 * positioned at visual point `(vx, vy)` (in visual points from top-left of rendered page),
 * where `vx` is the left edge of the text and `vy` is the text baseline distance from top.
 */
export function visualBaselineToPdfTextPlacement(
  box: PdfPageBox,
  vx: number,
  vyBaseline: number,
  extraVisualTiltCcwDeg = 0
): PdfTextPlacement {
  const pt = visualPointsToPdfPoint(box, vx, vyBaseline);
  const rotateDegrees = ((box.rotation + extraVisualTiltCcwDeg) % 360 + 360) % 360;
  return {
    x: pt.x,
    y: pt.y,
    rotateDegrees,
  };
}

/**
 * Computes exact `page.drawText(...)` placement so a text string of measured width `textWidthPt`
 * and cap-height `fontSizePt` is visually centered on visual normalized point `(centerU, centerV)`
 * tilted by `visualTiltCcwDeg` degrees counter-clockwise (e.g. `35°` diagonal watermark)
 * across ANY PDF page rotation (`0°`, `90°`, `180°`, `270°`).
 */
export function computeCenteredRotatedTextPlacement(
  box: PdfPageBox,
  centerU: number,
  centerV: number,
  textWidthPt: number,
  fontSizePt: number,
  visualTiltCcwDeg = 0
): PdfTextPlacement {
  const { visualWidth, visualHeight } = getVisualPageDimensions(box);
  const cx = centerU * visualWidth;
  const cy = centerV * visualHeight;

  const rad = (visualTiltCcwDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  // In visual screen coordinates (x right, y down):
  // Text baseline unit vector for CCW tilt `rad` is `(cos, -sin)`.
  // Text "up" unit vector is `(-sin, -cos)`, so "down" is `(sin, cos)`.
  // Shift backward along baseline by half width and downward by ~0.32 * fontSize
  // so the visual ink center sits squarely on `(cx, cy)`.
  const halfW = textWidthPt / 2;
  const baselineDrop = fontSizePt * 0.32;

  const startVx = cx - halfW * cos + baselineDrop * sin;
  const startVy = cy + halfW * sin + baselineDrop * cos;

  return visualBaselineToPdfTextPlacement(box, startVx, startVy, visualTiltCcwDeg);
}

/**
 * Computes exact rotation-safe PDF text placement for page numbers, headers, or footers
 * anchored to one of the 6 standard visual page edges (`top-left`, `bottom-center`, etc.).
 */
export function computeOverlayAnchorTextPlacement(
  box: PdfPageBox,
  position: OverlayAnchorPosition,
  textWidthPt: number,
  fontSizePt: number,
  marginPt = 28
): PdfTextPlacement {
  const { visualWidth, visualHeight } = getVisualPageDimensions(box);
  const safeMarginX = Math.min(marginPt, Math.max(8, visualWidth * 0.15));
  const safeMarginY = Math.min(marginPt, Math.max(10, visualHeight * 0.15));

  let vx: number;
  if (position.endsWith('left')) {
    vx = safeMarginX;
  } else if (position.endsWith('right')) {
    vx = Math.max(safeMarginX, visualWidth - safeMarginX - textWidthPt);
  } else {
    vx = Math.max(safeMarginX, (visualWidth - textWidthPt) / 2);
  }

  const vyBaseline = position.startsWith('top')
    ? safeMarginY + fontSizePt * 0.85
    : Math.max(fontSizePt + 4, visualHeight - safeMarginY);

  return visualBaselineToPdfTextPlacement(box, vx, vyBaseline, 0);
}

/**
 * Simplifies raw freehand pointer strokes (in normalized `0..1` coordinates) using a two-pass
 * minimum-distance filter + Ramer-Douglas-Peucker polyline reduction so dense touch/stylus input
 * (e.g. 500+ raw points) stays crisp while avoiding redundant PDF line operators.
 */
export function simplifyNormalizedStroke(
  points: readonly NormalizedPoint[],
  options: {
    minStepDistance?: number;
    rdpEpsilon?: number;
    maxPoints?: number;
  } = {}
): NormalizedPoint[] {
  if (points.length <= 2) {
    return points.map((p) => ({ x: clamp01(p.x), y: clamp01(p.y) }));
  }

  const minStep = options.minStepDistance ?? 0.0025;
  const epsilon = options.rdpEpsilon ?? 0.0018;
  const maxPoints = options.maxPoints ?? 180;

  // Pass 1: distance filter (always keeps first and last point)
  const filtered: NormalizedPoint[] = [
    { x: clamp01(points[0].x), y: clamp01(points[0].y) },
  ];
  const minStepSq = minStep * minStep;

  for (let i = 1; i < points.length - 1; i += 1) {
    const px = clamp01(points[i].x);
    const py = clamp01(points[i].y);
    const prev = filtered[filtered.length - 1];
    const dx = px - prev.x;
    const dy = py - prev.y;
    if (dx * dx + dy * dy >= minStepSq) {
      filtered.push({ x: px, y: py });
    }
  }

  const last = points[points.length - 1];
  const lastClamped = { x: clamp01(last.x), y: clamp01(last.y) };
  const tail = filtered[filtered.length - 1];
  if (tail.x !== lastClamped.x || tail.y !== lastClamped.y) {
    filtered.push(lastClamped);
  }

  if (filtered.length <= 2) {
    return filtered;
  }

  // Pass 2: iterative Ramer-Douglas-Peucker polyline simplification
  let simplified = rdpSimplify(filtered, epsilon);

  // Safety cap for extremely long strokes
  if (simplified.length > maxPoints) {
    const stride = (simplified.length - 1) / (maxPoints - 1);
    const decimated: NormalizedPoint[] = [];
    for (let i = 0; i < maxPoints - 1; i += 1) {
      decimated.push(simplified[Math.round(i * stride)]);
    }
    decimated.push(simplified[simplified.length - 1]);
    simplified = decimated;
  }

  return simplified;
}

function perpendicularDistance(
  pt: NormalizedPoint,
  lineStart: NormalizedPoint,
  lineEnd: NormalizedPoint
): number {
  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    const px = pt.x - lineStart.x;
    const py = pt.y - lineStart.y;
    return Math.sqrt(px * px + py * py);
  }
  const t = Math.max(
    0,
    Math.min(1, ((pt.x - lineStart.x) * dx + (pt.y - lineStart.y) * dy) / lenSq)
  );
  const projX = lineStart.x + t * dx;
  const projY = lineStart.y + t * dy;
  const ox = pt.x - projX;
  const oy = pt.y - projY;
  return Math.sqrt(ox * ox + oy * oy);
}

function rdpSimplify(
  pts: readonly NormalizedPoint[],
  epsilon: number
): NormalizedPoint[] {
  if (pts.length <= 2) return [...pts];

  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;

  const stack: Array<[number, number]> = [[0, pts.length - 1]];
  while (stack.length > 0) {
    const [start, end] = stack.pop()!;
    let maxDist = 0;
    let maxIndex = -1;

    for (let i = start + 1; i < end; i += 1) {
      const dist = perpendicularDistance(pts[i], pts[start], pts[end]);
      if (dist > maxDist) {
        maxDist = dist;
        maxIndex = i;
      }
    }

    if (maxDist > epsilon && maxIndex !== -1) {
      keep[maxIndex] = 1;
      stack.push([start, maxIndex]);
      stack.push([maxIndex, end]);
    }
  }

  const result: NormalizedPoint[] = [];
  for (let i = 0; i < pts.length; i += 1) {
    if (keep[i] === 1) {
      result.push(pts[i]);
    }
  }
  return result;
}
