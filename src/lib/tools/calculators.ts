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
  stdDev: number;
  mode: number[];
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

  const mean = sum / numbers.length;
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];

  const variance =
    numbers.reduce((acc, n) => acc + (n - mean) ** 2, 0) / numbers.length;
  const stdDev = Math.sqrt(variance);

  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const n of numbers) {
    const count = (freq.get(n) ?? 0) + 1;
    freq.set(n, count);
    if (count > maxFreq) maxFreq = count;
  }
  const mode =
    maxFreq > 1
      ? Array.from(freq.entries())
          .filter(([, c]) => c === maxFreq)
          .map(([val]) => val)
          .sort((a, b) => a - b)
      : [];

  return {
    ok: true,
    data: {
      count: numbers.length,
      sum,
      mean,
      median,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      range: sorted[sorted.length - 1] - sorted[0],
      stdDev,
      mode,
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
  businessDays: number;
  weekendDays: number;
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

function countWeekdaysInSpan(earlier: Date, totalDays: number): {
  businessDays: number;
  weekendDays: number;
} {
  if (totalDays === 0) return { businessDays: 0, weekendDays: 0 };
  const fullWeeks = Math.floor(totalDays / 7);
  const rem = totalDays % 7;
  let businessDays = fullWeeks * 5;
  let weekendDays = fullWeeks * 2;
  const startDow = earlier.getUTCDay(); // 0=Sun..6=Sat
  for (let offset = 0; offset < rem; offset += 1) {
    const dow = (startDow + offset) % 7;
    if (dow === 0 || dow === 6) weekendDays += 1;
    else businessDays += 1;
  }
  return { businessDays, weekendDays };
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
  const earlier = signedDays >= 0 ? start : end;
  const { businessDays, weekendDays } = countWeekdaysInSpan(earlier, totalDays);

  return {
    ok: true,
    data: {
      totalDays,
      businessDays,
      weekendDays,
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

export interface DateOffsetSummary {
  resultIso: string;
  weekday: string;
  deltaDays: number;
}

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function addDaysToIsoDate(
  startDateIso: string,
  deltaDays: number
): CalcResult<DateOffsetSummary> {
  const start = parseStrictIsoDate(startDateIso);
  if (!start) {
    return { ok: false, error: 'Select a valid base date in YYYY-MM-DD format.' };
  }
  if (!Number.isFinite(deltaDays) || Math.abs(deltaDays) > 365_000) {
    return { ok: false, error: 'Enter a day offset within ±365,000 days.' };
  }
  const rounded = Math.trunc(deltaDays);
  const target = new Date(start.getTime() + rounded * 86_400_000);
  const resultIso = target.toISOString().slice(0, 10);
  return {
    ok: true,
    data: {
      resultIso,
      weekday: WEEKDAY_NAMES[target.getUTCDay()] ?? 'Day',
      deltaDays: rounded,
    },
  };
}

export interface DiscountTaxSummary {
  originalPrice: number;
  discountAmount: number;
  afterDiscount: number;
  taxAmount: number;
  finalTotal: number;
  netSavings: number;
}

export function calculateDiscountAndTax(
  price: number,
  discountPct: number,
  taxPct: number
): CalcResult<DiscountTaxSummary> {
  if (!Number.isFinite(price) || !Number.isFinite(discountPct) || !Number.isFinite(taxPct)) {
    return { ok: false, error: 'Enter valid numbers for price, discount, and tax.' };
  }
  if (price < 0) {
    return { ok: false, error: 'Original price cannot be negative.' };
  }
  if (discountPct < 0 || discountPct > 100) {
    return { ok: false, error: 'Discount percentage must be between 0% and 100%.' };
  }
  if (taxPct < 0 || taxPct > 100) {
    return { ok: false, error: 'Tax percentage must be between 0% and 100%.' };
  }
  const discountAmount = price * (discountPct / 100);
  const afterDiscount = price - discountAmount;
  const taxAmount = afterDiscount * (taxPct / 100);
  const finalTotal = afterDiscount + taxAmount;
  return {
    ok: true,
    data: {
      originalPrice: price,
      discountAmount,
      afterDiscount,
      taxAmount,
      finalTotal,
      netSavings: discountAmount,
    },
  };
}
