/**
 * Browser-local Image File Inspection, Conversion, Resize & Crop Engine.
 * Focused strictly on practical file-format operations (NOT a creative editor).
 * Enforces explicit pixel-allocation limits to protect mobile browser RAM.
 */

export type ImageOutputFormat = 'image/png' | 'image/jpeg' | 'image/webp';

export interface ImageInspectionDetails {
  width: number;
  height: number;
  aspectRatioLabel: string;
  megapixels: number;
  hasAlphaHint: boolean;
  isAnimatedGif: boolean;
  extension: string;
  outputSafeMime: string;
}

export interface ImageResizeCropSpec {
  sourceWidth: number;
  sourceHeight: number;
  cropX: number;
  cropY: number;
  cropWidth: number;
  cropHeight: number;
  targetWidth: number;
  targetHeight: number;
  outputFormat: ImageOutputFormat;
  /** Applied for JPEG and WebP only (0.1 .. 1.0) */
  quality: number;
  /** Used when converting transparent sources to JPEG */
  jpegBackgroundHex: string;
  maxEdgePx: number;
}

export const DEFAULT_IMAGE_MAX_EDGE_DESKTOP = 8192;
export const DEFAULT_IMAGE_MAX_EDGE_MOBILE = 4096;
export const MAX_IMAGE_MEGAPIXELS_MOBILE = 16.8;
export const MAX_IMAGE_MEGAPIXELS_DESKTOP = 40;

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function formatAspectRatio(width: number, height: number): string {
  if (width <= 0 || height <= 0) return 'Unknown';
  const divisor = gcd(width, height);
  const rw = Math.round(width / divisor);
  const rh = Math.round(height / divisor);
  if (rw > 100 || rh > 100) {
    return `${(width / height).toFixed(2)}:1`;
  }
  return `${rw}:${rh}`;
}

/**
 * Pure GIF87a/GIF89a multi-frame detector (checks for >= 2 Graphic Control / Image Descriptor blocks).
 */
export function detectAnimatedGifBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 14) return false;
  const sig = String.fromCharCode(
    bytes[0],
    bytes[1],
    bytes[2],
    bytes[3],
    bytes[4],
    bytes[5]
  );
  if (sig !== 'GIF87a' && sig !== 'GIF89a') return false;

  // Count image descriptor markers (0x2C) outside obvious header bytes
  let imageFrames = 0;
  let i = 10;
  const packed = bytes[i];
  const hasGct = (packed & 0x80) !== 0;
  const gctSize = hasGct ? 3 * (1 << ((packed & 0x07) + 1)) : 0;
  i = 13 + gctSize;

  while (i < bytes.length && imageFrames < 2) {
    const block = bytes[i];
    if (block === 0x3b) break; // Trailer
    if (block === 0x2c) {
      imageFrames += 1;
      if (i + 10 >= bytes.length) break;
      const localPacked = bytes[i + 9];
      const hasLct = (localPacked & 0x80) !== 0;
      const lctSize = hasLct ? 3 * (1 << ((localPacked & 0x07) + 1)) : 0;
      i += 10 + lctSize + 1; // Skip LZW minimum code size
      while (i < bytes.length) {
        const subLen = bytes[i];
        i += 1;
        if (subLen === 0) break;
        i += subLen;
      }
    } else if (block === 0x21) {
      // Extension block
      i += 2;
      while (i < bytes.length) {
        const subLen = bytes[i];
        i += 1;
        if (subLen === 0) break;
        i += subLen;
      }
    } else {
      break;
    }
  }

  return imageFrames >= 2;
}

/**
 * Validates and clamps crop + resize parameters before allocating any canvas.
 */
export function validateImageTransformSpec(
  spec: ImageResizeCropSpec
): { ok: true } | { ok: false; error: string } {
  if (spec.sourceWidth <= 0 || spec.sourceHeight <= 0) {
    return { ok: false, error: 'Source image dimensions must be positive.' };
  }
  if (
    spec.cropX < 0 ||
    spec.cropY < 0 ||
    spec.cropWidth < 1 ||
    spec.cropHeight < 1 ||
    spec.cropX + spec.cropWidth > spec.sourceWidth ||
    spec.cropY + spec.cropHeight > spec.sourceHeight
  ) {
    return { ok: false, error: 'Crop region exceeds source image bounds.' };
  }
  if (!Number.isInteger(spec.targetWidth) || !Number.isInteger(spec.targetHeight)) {
    return { ok: false, error: 'Target dimensions must be whole pixel integers.' };
  }
  if (spec.targetWidth < 1 || spec.targetHeight < 1) {
    return { ok: false, error: 'Target width and height must be at least 1 pixel.' };
  }
  if (spec.targetWidth > spec.maxEdgePx || spec.targetHeight > spec.maxEdgePx) {
    return {
      ok: false,
      error: `Output dimensions exceed the safe edge ceiling of ${spec.maxEdgePx.toLocaleString()} px.`,
    };
  }
  const mp = (spec.targetWidth * spec.targetHeight) / 1_000_000;
  const maxMp =
    spec.maxEdgePx <= DEFAULT_IMAGE_MAX_EDGE_MOBILE
      ? MAX_IMAGE_MEGAPIXELS_MOBILE
      : MAX_IMAGE_MEGAPIXELS_DESKTOP;
  if (mp > maxMp) {
    return {
      ok: false,
      error: `Output image (${mp.toFixed(1)} MP) exceeds the safe ${maxMp.toFixed(1)} MP allocation limit.`,
    };
  }
  if (spec.outputFormat === 'image/jpeg' && !/^#[0-9a-fA-F]{6}$/.test(spec.jpegBackgroundHex)) {
    return { ok: false, error: 'JPEG background fill must be a valid 6-digit hex color (e.g. #FFFFFF).' };
  }
  return { ok: true };
}

export function getExtensionForImageMime(mime: ImageOutputFormat): 'png' | 'jpg' | 'webp' {
  switch (mime) {
    case 'image/png':
      return 'png';
    case 'image/jpeg':
      return 'jpg';
    case 'image/webp':
      return 'webp';
  }
}

export async function loadImageElementFromBlob(
  blob: Blob
): Promise<{ img: HTMLImageElement; revoke: () => void }> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Browser could not decode this image file.'));
      el.src = url;
    });
    return { img, revoke: () => URL.revokeObjectURL(url) };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

/**
 * Checks if any pixel on a sampled canvas has transparency (alpha < 255).
 */
export function probeImageHasTransparency(img: HTMLImageElement): boolean {
  if (typeof document === 'undefined') return false;
  const sampleW = Math.min(64, Math.max(1, img.naturalWidth));
  const sampleH = Math.min(64, Math.max(1, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  ctx.drawImage(img, 0, 0, sampleW, sampleH);
  try {
    const data = ctx.getImageData(0, 0, sampleW, sampleH).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 255) return true;
    }
    return false;
  } catch {
    return false;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function renderTransformedImageBlob(
  blob: Blob,
  spec: ImageResizeCropSpec
): Promise<{ blob: Blob; width: number; height: number; mime: ImageOutputFormat }> {
  const validation = validateImageTransformSpec(spec);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const { img, revoke } = await loadImageElementFromBlob(blob);
  const canvas = document.createElement('canvas');
  canvas.width = spec.targetWidth;
  canvas.height = spec.targetHeight;

  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser Canvas 2D context is unavailable.');
    }
    if (spec.outputFormat === 'image/jpeg') {
      ctx.fillStyle = spec.jpegBackgroundHex;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(
      img,
      spec.cropX,
      spec.cropY,
      spec.cropWidth,
      spec.cropHeight,
      0,
      0,
      spec.targetWidth,
      spec.targetHeight
    );

    const quality =
      spec.outputFormat === 'image/png'
        ? undefined
        : Math.max(0.1, Math.min(1, spec.quality));

    const outBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, spec.outputFormat, quality)
    );

    if (!outBlob || outBlob.size === 0) {
      throw new Error('Image export produced an empty file. Try a smaller resolution or PNG format.');
    }

    return {
      blob: outBlob,
      width: spec.targetWidth,
      height: spec.targetHeight,
      mime: spec.outputFormat,
    };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    revoke();
  }
}
