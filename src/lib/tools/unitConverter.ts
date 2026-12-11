/**
 * Pure, verified conversion engine for UVORA's Everyday Unit & Measurement Converter.
 * Covers Length, Mass, Temperature, Digital Storage (SI & IEC), and Responsive CSS units.
 */

export type UnitCategoryId = 'length' | 'mass' | 'temperature' | 'data' | 'css';

export interface UnitDefinition {
  id: string;
  symbol: string;
  label: string;
  /** Factor to convert 1 unit into category base unit (unused for temperature). */
  toBaseFactor?: number;
}

export interface UnitCategory {
  id: UnitCategoryId;
  label: string;
  note: string;
  units: UnitDefinition[];
}

export const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'length',
    label: 'Length',
    note: 'Exact SI and international yard/inch constants (1 in = 25.4 mm).',
    units: [
      { id: 'mm', symbol: 'mm', label: 'Millimeters', toBaseFactor: 0.001 },
      { id: 'cm', symbol: 'cm', label: 'Centimeters', toBaseFactor: 0.01 },
      { id: 'm', symbol: 'm', label: 'Meters', toBaseFactor: 1 },
      { id: 'km', symbol: 'km', label: 'Kilometers', toBaseFactor: 1000 },
      { id: 'in', symbol: 'in', label: 'Inches', toBaseFactor: 0.0254 },
      { id: 'ft', symbol: 'ft', label: 'Feet', toBaseFactor: 0.3048 },
      { id: 'yd', symbol: 'yd', label: 'Yards', toBaseFactor: 0.9144 },
      { id: 'mi', symbol: 'mi', label: 'Miles', toBaseFactor: 1609.344 },
    ],
  },
  {
    id: 'mass',
    label: 'Mass',
    note: 'International avoirdupois pound (1 lb = 0.45359237 kg).',
    units: [
      { id: 'mg', symbol: 'mg', label: 'Milligrams', toBaseFactor: 0.000001 },
      { id: 'g', symbol: 'g', label: 'Grams', toBaseFactor: 0.001 },
      { id: 'kg', symbol: 'kg', label: 'Kilograms', toBaseFactor: 1 },
      { id: 'oz', symbol: 'oz', label: 'Ounces', toBaseFactor: 0.028349523125 },
      { id: 'lb', symbol: 'lb', label: 'Pounds', toBaseFactor: 0.45359237 },
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    note: 'Validates physical lower bound at absolute zero (0 K / -273.15 °C).',
    units: [
      { id: 'c', symbol: '°C', label: 'Celsius' },
      { id: 'f', symbol: '°F', label: 'Fahrenheit' },
      { id: 'k', symbol: 'K', label: 'Kelvin' },
    ],
  },
  {
    id: 'data',
    label: 'Digital Storage',
    note: 'Supports both decimal SI units (KB = 1,000 B) and binary IEC units (KiB = 1,024 B).',
    units: [
      { id: 'b', symbol: 'B', label: 'Bytes', toBaseFactor: 1 },
      { id: 'kb', symbol: 'KB', label: 'Kilobytes (SI)', toBaseFactor: 1_000 },
      { id: 'mb', symbol: 'MB', label: 'Megabytes (SI)', toBaseFactor: 1_000_000 },
      { id: 'gb', symbol: 'GB', label: 'Gigabytes (SI)', toBaseFactor: 1_000_000_000 },
      { id: 'tb', symbol: 'TB', label: 'Terabytes (SI)', toBaseFactor: 1_000_000_000_000 },
      { id: 'kib', symbol: 'KiB', label: 'Kibibytes (IEC)', toBaseFactor: 1024 },
      { id: 'mib', symbol: 'MiB', label: 'Mebibytes (IEC)', toBaseFactor: 1024 ** 2 },
      { id: 'gib', symbol: 'GiB', label: 'Gibibytes (IEC)', toBaseFactor: 1024 ** 3 },
      { id: 'tib', symbol: 'TiB', label: 'Tebibytes (IEC)', toBaseFactor: 1024 ** 4 },
    ],
  },
  {
    id: 'css',
    label: 'CSS & Typography',
    note: 'Converts px, rem, em, and CSS points (1 pt = 4/3 px) using your root font size.',
    units: [
      { id: 'px', symbol: 'px', label: 'Pixels', toBaseFactor: 1 },
      { id: 'rem', symbol: 'rem', label: 'Root em (rem)' },
      { id: 'em', symbol: 'em', label: 'Element em (em)' },
      { id: 'pt', symbol: 'pt', label: 'CSS Points', toBaseFactor: 4 / 3 },
    ],
  },
];

export interface ConversionOutcome {
  ok: boolean;
  value?: number;
  formatted?: string;
  error?: string;
}

const MAX_SAFE_MAGNITUDE = 1e15;

export function getUnitCategory(categoryId: UnitCategoryId): UnitCategory {
  return UNIT_CATEGORIES.find((cat) => cat.id === categoryId) ?? UNIT_CATEGORIES[0];
}

export function formatConvertedNumber(value: number): string {
  if (!Number.isFinite(value)) return 'Overflow';
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e12 || abs < 1e-6) {
    return value.toExponential(6).replace(/\.?0+e/, 'e');
  }
  const rounded = Number(value.toPrecision(10));
  return rounded.toLocaleString('en-US', {
    maximumFractionDigits: 6,
    useGrouping: true,
  });
}

export function convertUnitValue(
  categoryId: UnitCategoryId,
  rawValue: number,
  fromUnitId: string,
  toUnitId: string,
  rootFontSizePx = 16
): ConversionOutcome {
  if (!Number.isFinite(rawValue)) {
    return { ok: false, error: 'Enter a valid finite number.' };
  }
  if (Math.abs(rawValue) > MAX_SAFE_MAGNITUDE) {
    return {
      ok: false,
      error: 'Number exceeds safe conversion magnitude (±1,000,000,000,000,000).',
    };
  }

  const category = getUnitCategory(categoryId);
  const fromUnit = category.units.find((u) => u.id === fromUnitId);
  const toUnit = category.units.find((u) => u.id === toUnitId);

  if (!fromUnit || !toUnit) {
    return {
      ok: false,
      error: 'Incompatible or unknown units selected for this category.',
    };
  }

  if (categoryId === 'temperature') {
    let celsius: number;
    if (fromUnitId === 'c') celsius = rawValue;
    else if (fromUnitId === 'f') celsius = ((rawValue - 32) * 5) / 9;
    else celsius = rawValue - 273.15;

    if (celsius < -273.15 - 1e-9) {
      return {
        ok: false,
        error: 'Temperature cannot be below absolute zero (-273.15 °C / 0 K).',
      };
    }

    let result: number;
    if (toUnitId === 'c') result = celsius;
    else if (toUnitId === 'f') result = (celsius * 9) / 5 + 32;
    else result = celsius + 273.15;

    return { ok: true, value: result, formatted: formatConvertedNumber(result) };
  }

  if (categoryId === 'css') {
    const baseFont = Number.isFinite(rootFontSizePx) && rootFontSizePx > 0 ? rootFontSizePx : 16;
    const toPx = (unitId: string) => {
      if (unitId === 'rem' || unitId === 'em') return baseFont;
      if (unitId === 'pt') return 4 / 3;
      return 1;
    };
    const pxValue = rawValue * toPx(fromUnitId);
    const result = pxValue / toPx(toUnitId);
    return { ok: true, value: result, formatted: formatConvertedNumber(result) };
  }

  if (categoryId === 'data' && rawValue < 0) {
    return { ok: false, error: 'Digital storage sizes cannot be negative.' };
  }

  const fromFactor = fromUnit.toBaseFactor;
  const toFactor = toUnit.toBaseFactor;
  if (!fromFactor || !toFactor) {
    return { ok: false, error: 'Missing conversion factor for selected units.' };
  }

  const baseValue = rawValue * fromFactor;
  const result = baseValue / toFactor;

  if (!Number.isFinite(result)) {
    return { ok: false, error: 'Result overflowed safe numeric precision.' };
  }

  return { ok: true, value: result, formatted: formatConvertedNumber(result) };
}

export function convertAllInCategory(
  categoryId: UnitCategoryId,
  rawValue: number,
  fromUnitId: string,
  rootFontSizePx = 16
): Array<{ unit: UnitDefinition; formatted: string }> {
  const category = getUnitCategory(categoryId);
  const rows: Array<{ unit: UnitDefinition; formatted: string }> = [];
  for (const unit of category.units) {
    const outcome = convertUnitValue(
      categoryId,
      rawValue,
      fromUnitId,
      unit.id,
      rootFontSizePx
    );
    if (outcome.ok && outcome.formatted !== undefined) {
      rows.push({ unit, formatted: outcome.formatted });
    }
  }
  return rows;
}
