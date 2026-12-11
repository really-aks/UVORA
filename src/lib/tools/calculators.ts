/**
 * Pure validated calculators: Percentage, Ratio, Statistics/Average, and Date Duration.
 * Explicitly guards division by zero, NaN, overflow, and invalid calendar dates.
 */

export interface CalcResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export function calcPercentOf(percent: number, base: number): CalcResult<number> {
  if (!Number.isFinite(percent) || !Number.isFinite(base)) {
    return { ok: false, error: 'Enter valid numbers for both fields.' };
  }
  const result = (percent / 100) * base;
  if (!Number.isFinite(result)) {
    return { ok: false, error: 'Result exceeds numeric limits.' };
  }
  return { ok: true, data: result };
}

export function calcWhatPercent(part: number, whole: number): CalcResult<number> {
  if (!Number.isFinite(part) || !Number.isFinite(whole)) {
    return { ok: false, error: 'Enter valid numbers for both fields.' };
  }
  if (whole === 0) {
    return { ok: false, error: 'Cannot divide by zero: whole value must not be 0.' };
  }
  const result = (part / whole) * 100;
  if (!Number.isFinite(result)) {
    return { ok: false, error: 'Result exceeds numeric limits.' };
  }
  return { ok: true, data: result };
}

export function calcPercentChange(fromValue: number, toValue: number): CalcResult<number> {
  if (!Number.isFinite(fromValue) || !Number.isFinite(toValue)) {
    return { ok: false, error: 'Enter valid numbers for both fields.' };
  }
  if (fromValue === 0) {
    return {
      ok: false,
      error: 'Percentage change from 0 is undefined (division by zero).',
    };
  }
  const result = ((toValue - fromValue) / Math.abs(fromValue)) * 100;
  if (!Number.isFinite(result)) {
    return { ok: false, error: 'Result exceeds numeric limits.' };
  }
  return { ok: true, data: result };
}

export interface AverageStats {
  count: number;
  sum: number;
  mean: number;
  median: number;
  min: number;
  max: number;
  range: number;
}

export function calculateNumberListStats(rawList: string): CalcResult<AverageStats> {
  const tokens = rawList
    .split(/[\s,;]+/)
    .map((item) => item.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    return { ok: false, error: 'Enter one or more numbers separated by commas or spaces.' };
  }

  const numbers: number[] = [];
  for (const token of tokens) {
    const parsed = Number(token);
    if (!Number.isFinite(parsed)) {
      return { ok: false, error: `“${token}” is not a valid number.` };
    }
    numbers.push(parsed);
  }

  const sorted = [...numbers].sort((a, b) => a - b);
  const sum = numbers.reduce((acc, n) => acc + n, 0);
  if (!Number.isFinite(sum)) {
    return { ok: false, error: 'Sum exceeds safe numeric limits.' };
  }

  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];

  return {
    ok: true,
    data: {
      count: numbers.length,
      sum,
      mean: sum / numbers.length,
      median,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      range: sorted[sorted.length - 1] - sorted[0],
    },
  };
}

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

export interface RatioSummary {
  simplifiedA: number;
  simplifiedB: number;
  decimalRatio: number;
  scaledTargetB?: number;
}

export function calculateRatio(
  a: number,
  b: number,
  targetA?: number
): CalcResult<RatioSummary> {
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) {
    return { ok: false, error: 'Both ratio values must be positive numbers greater than 0.' };
  }

  let simplifiedA = a;
  let simplifiedB = b;
  if (Number.isInteger(a) && Number.isInteger(b)) {
    const divisor = gcd(a, b);
    simplifiedA = a / divisor;
    simplifiedB = b / divisor;
  } else {
    const scale = 1000;
    const divisor = gcd(Math.round(a * scale), Math.round(b * scale));
    simplifiedA = Math.round(a * scale) / divisor;
    simplifiedB = Math.round(b * scale) / divisor;
  }

  let scaledTargetB: number | undefined;
  if (targetA !== undefined && Number.isFinite(targetA)) {
    if (targetA <= 0) {
      return { ok: false, error: 'Target width/value must be greater than 0.' };
    }
    scaledTargetB = (targetA * b) / a;
  }

  return {
    ok: true,
    data: {
      simplifiedA,
      simplifiedB,
      decimalRatio: a / b,
      scaledTargetB,
    },
  };
}

export interface DateDifferenceSummary {
  totalDays: number;
  weeks: number;
  remainingDays: number;
  totalHours: number;
  totalMinutes: number;
  direction: 'forward' | 'backward' | 'same';
  startIso: string;
  endIso: string;
}

function parseStrictIsoDate(iso: string): Date | null {
  const match = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return dt;
}

export function calculateDateDifference(
  startDateIso: string,
  endDateIso: string
): CalcResult<DateDifferenceSummary> {
  const start = parseStrictIsoDate(startDateIso);
  const end = parseStrictIsoDate(endDateIso);

  if (!start || !end) {
    return {
      ok: false,
      error: 'Select two valid calendar dates in YYYY-MM-DD format.',
    };
  }

  const diffMs = end.getTime() - start.getTime();
  const signedDays = Math.round(diffMs / 86_400_000);
  const totalDays = Math.abs(signedDays);
  const weeks = Math.floor(totalDays / 7);
  const remainingDays = totalDays % 7;

  return {
    ok: true,
    data: {
      totalDays,
      weeks,
      remainingDays,
      totalHours: totalDays * 24,
      totalMinutes: totalDays * 24 * 60,
      direction: signedDays > 0 ? 'forward' : signedDays < 0 ? 'backward' : 'same',
      startIso: startDateIso.trim(),
      endIso: endDateIso.trim(),
    },
  };
}
