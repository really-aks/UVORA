/**
 * Pure color format converter (HEX, RGB, HSL), WCAG 2.1 contrast calculator,
 * automatic accessible contrast fixer, 9-step tint/shade scale generator, and color harmonies.
 */

export interface RgbColor {
  r: number; // 0-255
  g: number; // 0-255
  b: number; // 0-255
}

export interface HslColor {
  h: number; // 0-360
  s: number; // 0-100
  l: number; // 0-100
}

export interface ParsedColor {
  rgb: RgbColor;
  hex: string;
  hsl: HslColor;
  rgbString: string;
  hslString: string;
}

export interface ContrastReport {
  ratio: number;
  ratioLabel: string;
  aaNormal: boolean; // >= 4.5
  aaLarge: boolean; // >= 3.0
  aaaNormal: boolean; // >= 7.0
  aaaLarge: boolean; // >= 4.5
}

export interface ColorSwatchStep {
  step: number;
  hex: string;
}

function clampByte(n: number): number {
  return Math.min(255, Math.max(0, Math.round(n)));
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const toHex = (v: number) => clampByte(v).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsl({ r, g, b }: RgbColor): HslColor {
  const rn = clampByte(r) / 255;
  const gn = clampByte(g) / 255;
  const bn = clampByte(b) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    if (max === rn) {
      h = 60 * (((gn - bn) / delta) % 6);
    } else if (max === gn) {
      h = 60 * ((bn - rn) / delta + 2);
    } else {
      h = 60 * ((rn - gn) / delta + 4);
    }
  }

  if (h < 0) h += 360;

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToRgb({ h, s, l }: HslColor): RgbColor {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.min(100, Math.max(0, s)) / 100;
  const ln = Math.min(100, Math.max(0, l)) / 100;

  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hn < 60) [r1, g1, b1] = [c, x, 0];
  else if (hn < 120) [r1, g1, b1] = [x, c, 0];
  else if (hn < 180) [r1, g1, b1] = [0, c, x];
  else if (hn < 240) [r1, g1, b1] = [0, x, c];
  else if (hn < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  return {
    r: clampByte((r1 + m) * 255),
    g: clampByte((g1 + m) * 255),
    b: clampByte((b1 + m) * 255),
  };
}

function buildParsedColor(rgb: RgbColor): ParsedColor {
  const hex = rgbToHex(rgb);
  const hsl = rgbToHsl(rgb);
  return {
    rgb,
    hex,
    hsl,
    rgbString: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
    hslString: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
  };
}

/**
 * Parses HEX (#RGB or #RRGGBB), rgb(r, g, b), or hsl(h, s%, l%).
 */
export function parseColorInput(input: string): ParsedColor | null {
  const raw = input.trim();
  if (!raw) return null;

  const hexMatch = raw.match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (hexMatch) {
    const digits = hexMatch[1];
    const expanded =
      digits.length === 3
        ? digits
            .split('')
            .map((d) => `${d}${d}`)
            .join('')
        : digits;
    return buildParsedColor({
      r: Number.parseInt(expanded.slice(0, 2), 16),
      g: Number.parseInt(expanded.slice(2, 4), 16),
      b: Number.parseInt(expanded.slice(4, 6), 16),
    });
  }

  const rgbMatch = raw.match(
    /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i
  );
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    if (r <= 255 && g <= 255 && b <= 255) {
      return buildParsedColor({ r, g, b });
    }
    return null;
  }

  const hslMatch = raw.match(
    /^hsl\(\s*(-?\d{1,3})\s*,\s*(\d{1,3})%\s*,\s*(\d{1,3})%\s*\)$/i
  );
  if (hslMatch) {
    const h = Number(hslMatch[1]);
    const s = Number(hslMatch[2]);
    const l = Number(hslMatch[3]);
    if (s <= 100 && l <= 100) {
      return buildParsedColor(hslToRgb({ h, s, l }));
    }
    return null;
  }

  return null;
}

/**
 * Exact WCAG 2.1 relative luminance (sRGB linearization).
 */
export function getRelativeLuminance({ r, g, b }: RgbColor): number {
  const linearize = (channel: number) => {
    const srgb = clampByte(channel) / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

export function calculateWcagContrast(fg: RgbColor, bg: RgbColor): ContrastReport {
  const l1 = getRelativeLuminance(fg);
  const l2 = getRelativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  const ratio = (lighter + 0.05) / (darker + 0.05);

  return {
    ratio,
    ratioLabel: `${ratio.toFixed(2)}:1`,
    aaNormal: ratio >= 4.5,
    aaLarge: ratio >= 3.0,
    aaaNormal: ratio >= 7.0,
    aaaLarge: ratio >= 4.5,
  };
}

/**
 * Finds the closest foreground color (preserving hue & saturation) that meets a target WCAG contrast ratio.
 */
export function suggestAccessibleForeground(
  fg: ParsedColor,
  bg: ParsedColor,
  targetRatio = 4.5
): string | null {
  const current = calculateWcagContrast(fg.rgb, bg.rgb);
  if (current.ratio >= targetRatio) return fg.hex;

  let bestHex: string | null = null;
  let bestDistance = Infinity;

  for (let l = 0; l <= 100; l += 1) {
    const candidateRgb = hslToRgb({ h: fg.hsl.h, s: fg.hsl.s, l });
    const report = calculateWcagContrast(candidateRgb, bg.rgb);
    if (report.ratio >= targetRatio) {
      const dist = Math.abs(l - fg.hsl.l);
      if (dist < bestDistance) {
        bestDistance = dist;
        bestHex = rgbToHex(candidateRgb);
      }
    }
  }
  return bestHex;
}

/**
 * Generates a 9-step design-system tint & shade scale (100..900) from a base color.
 */
export function generateTintShadeScale(base: ParsedColor): ColorSwatchStep[] {
  const lightnessStops: Array<{ step: number; l: number }> = [
    { step: 100, l: 95 },
    { step: 200, l: 86 },
    { step: 300, l: 74 },
    { step: 400, l: 61 },
    { step: 500, l: 50 },
    { step: 600, l: 41 },
    { step: 700, l: 32 },
    { step: 800, l: 22 },
    { step: 900, l: 13 },
  ];
  return lightnessStops.map(({ step, l }) => ({
    step,
    hex: rgbToHex(hslToRgb({ h: base.hsl.h, s: base.hsl.s, l })),
  }));
}

/**
 * Generates complementary, analogous, and triadic color harmonies.
 */
export function generateColorHarmonies(base: ParsedColor): {
  complementary: string[];
  analogous: string[];
  triadic: string[];
} {
  const shift = (deg: number) =>
    rgbToHex(hslToRgb({ h: (base.hsl.h + deg + 360) % 360, s: base.hsl.s, l: base.hsl.l }));
  return {
    complementary: [base.hex, shift(180)],
    analogous: [shift(-30), base.hex, shift(30)],
    triadic: [base.hex, shift(120), shift(240)],
  };
}
