/**
 * Pure World Clock, Timezone Meeting Planner & Unix Timestamp conversion utilities.
 * Uses built-in Intl.DateTimeFormat for accurate DST-aware global timezone formatting.
 */

export interface WorldCityConfig {
  id: string;
  city: string;
  region: string;
  timeZone: string;
}

export const WORLD_CITIES: WorldCityConfig[] = [
  { id: 'utc', city: 'UTC', region: 'Coordinated Universal', timeZone: 'UTC' },
  { id: 'sf', city: 'San Francisco', region: 'US Pacific', timeZone: 'America/Los_Angeles' },
  { id: 'nyc', city: 'New York', region: 'US Eastern', timeZone: 'America/New_York' },
  { id: 'lon', city: 'London', region: 'United Kingdom', timeZone: 'Europe/London' },
  { id: 'ber', city: 'Berlin', region: 'Central Europe', timeZone: 'Europe/Berlin' },
  { id: 'dxb', city: 'Dubai', region: 'Gulf Standard', timeZone: 'Asia/Dubai' },
  { id: 'del', city: 'New Delhi', region: 'India Standard', timeZone: 'Asia/Kolkata' },
  { id: 'sin', city: 'Singapore', region: 'Southeast Asia', timeZone: 'Asia/Singapore' },
  { id: 'tok', city: 'Tokyo', region: 'Japan Standard', timeZone: 'Asia/Tokyo' },
  { id: 'syd', city: 'Sydney', region: 'Australia Eastern', timeZone: 'Australia/Sydney' },
];

export interface FormattedCityClock {
  timeText: string;
  dateText: string;
  hour24: number;
  dayPart: 'Work Hours' | 'Morning / Evening' | 'Night';
}

export function formatTimeForZone(
  date: Date,
  timeZone: string,
  use24Hour = false
): FormattedCityClock {
  try {
    const timeText = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: !use24Hour,
    }).format(date);

    const dateText = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(date);

    const hourParts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date);
    const hourVal = Number.parseInt(
      hourParts.find((p) => p.type === 'hour')?.value ?? '12',
      10
    );
    const hour24 = Number.isFinite(hourVal) ? hourVal % 24 : 12;

    const dayPart: FormattedCityClock['dayPart'] =
      hour24 >= 9 && hour24 < 18
        ? 'Work Hours'
        : (hour24 >= 7 && hour24 < 9) || (hour24 >= 18 && hour24 < 22)
          ? 'Morning / Evening'
          : 'Night';

    return { timeText, dateText, hour24, dayPart };
  } catch {
    return {
      timeText: date.toISOString().slice(11, 19),
      dateText: date.toISOString().slice(0, 10),
      hour24: date.getUTCHours(),
      dayPart: 'Work Hours',
    };
  }
}

export interface ParsedTimestampResult {
  ok: true;
  unixSeconds: number;
  unixMilliseconds: number;
  isoUtc: string;
  utcReadable: string;
}

export function parseTimestampInput(
  rawInput: string
): ParsedTimestampResult | { ok: false; error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter a Unix timestamp (seconds or ms) or ISO-8601 date string.' };
  }

  let date: Date;
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    const num = Number(trimmed);
    if (!Number.isFinite(num)) {
      return { ok: false, error: 'Timestamp number is out of range.' };
    }
    // Treat >= 1e12 or <= -1e12 as milliseconds, otherwise seconds
    const ms = Math.abs(num) >= 1e12 ? num : num * 1000;
    date = new Date(ms);
  } else {
    date = new Date(trimmed);
  }

  if (Number.isNaN(date.getTime())) {
    return {
      ok: false,
      error: 'Could not parse timestamp. Try e.g. 1765500000 or 2026-12-12T10:30:00Z.',
    };
  }

  return {
    ok: true,
    unixSeconds: Math.floor(date.getTime() / 1000),
    unixMilliseconds: date.getTime(),
    isoUtc: date.toISOString(),
    utcReadable: date.toUTCString(),
  };
}

export function formatRelativeTimeFromNow(targetMs: number, nowMs = Date.now()): string {
  const diffSec = Math.round((targetMs - nowMs) / 1000);
  const abs = Math.abs(diffSec);
  if (abs < 10) return 'just now';
  const suffix = diffSec >= 0 ? 'from now' : 'ago';
  if (abs < 60) return `${abs}s ${suffix}`;
  if (abs < 3600) return `${Math.round(abs / 60)} min ${suffix}`;
  if (abs < 86_400) return `${(abs / 3600).toFixed(1).replace(/\.0$/, '')} hr ${suffix}`;
  if (abs < 86_400 * 30) return `${Math.round(abs / 86_400)} days ${suffix}`;
  if (abs < 86_400 * 365) return `${Math.round(abs / (86_400 * 30))} months ${suffix}`;
  return `${(abs / (86_400 * 365.25)).toFixed(1).replace(/\.0$/, '')} years ${suffix}`;
}

export interface OverlapRecommendation {
  offsetHours: number;
  workHoursCount: number;
  awakeCount: number;
  totalCities: number;
}

export function findBestWorkOverlapOffset(
  timeZones: string[],
  baseDate: Date
): OverlapRecommendation {
  if (timeZones.length === 0) {
    return { offsetHours: 0, workHoursCount: 0, awakeCount: 0, totalCities: 0 };
  }
  let best: OverlapRecommendation = {
    offsetHours: 0,
    workHoursCount: -1,
    awakeCount: -1,
    totalCities: timeZones.length,
  };

  for (let offset = -12; offset <= 12; offset += 1) {
    const candidate = new Date(baseDate.getTime() + offset * 3_600_000);
    let workHoursCount = 0;
    let awakeCount = 0;
    for (const tz of timeZones) {
      const info = formatTimeForZone(candidate, tz, true);
      if (info.dayPart === 'Work Hours') {
        workHoursCount += 1;
        awakeCount += 1;
      } else if (info.dayPart === 'Morning / Evening') {
        awakeCount += 1;
      }
    }
    const isBetter =
      workHoursCount > best.workHoursCount ||
      (workHoursCount === best.workHoursCount && awakeCount > best.awakeCount) ||
      (workHoursCount === best.workHoursCount &&
        awakeCount === best.awakeCount &&
        Math.abs(offset) < Math.abs(best.offsetHours));

    if (isBetter) {
      best = { offsetHours: offset, workHoursCount, awakeCount, totalCities: timeZones.length };
    }
  }
  return best;
}

export function buildMeetingInviteSummary(
  cities: WorldCityConfig[],
  targetDate: Date,
  use24Hour = false
): string {
  const lines = [`Proposed Time (${targetDate.toISOString().slice(0, 16).replace('T', ' ')} UTC):`];
  for (const c of cities) {
    const formatted = formatTimeForZone(targetDate, c.timeZone, use24Hour);
    lines.push(`- ${c.city} (${c.region}): ${formatted.dateText} · ${formatted.timeText} [${formatted.dayPart}]`);
  }
  return lines.join('\n');
}
