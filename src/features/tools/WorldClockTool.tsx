import { Check, Clock, Copy, RotateCcw, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { copyTextSafely } from '../../lib/clipboard';
import {
  WORLD_CITIES,
  buildMeetingInviteSummary,
  findBestWorkOverlapOffset,
  formatRelativeTimeFromNow,
  formatTimeForZone,
  parseTimestampInput,
} from '../../lib/tools/worldClockEngine';

const CORE_CITY_IDS = ['sf', 'nyc', 'lon', 'del'];

export default function WorldClockTool() {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [hourOffset, setHourOffset] = useState(0);
  const [use24Hour, setUse24Hour] = useState(false);
  const [selectedCityIds, setSelectedCityIds] = useState<string[]>(() =>
    WORLD_CITIES.map((c) => c.id)
  );
  const [tsInput, setTsInput] = useState(() => String(Math.floor(Date.now() / 1000)));
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const displayDate = useMemo(
    () => new Date(nowMs + hourOffset * 3600 * 1000),
    [nowMs, hourOffset]
  );

  const visibleCities = useMemo(
    () => WORLD_CITIES.filter((c) => selectedCityIds.includes(c.id)),
    [selectedCityIds]
  );

  const workOverlapCount = useMemo(() => {
    return visibleCities.filter(
      (c) => formatTimeForZone(displayDate, c.timeZone, true).dayPart === 'Work Hours'
    ).length;
  }, [visibleCities, displayDate]);

  const parsedTs = useMemo(() => parseTimestampInput(tsInput), [tsInput]);

  const toggleCity = (id: string) => {
    setSelectedCityIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const handleFindBestOverlap = () => {
    const rec = findBestWorkOverlapOffset(
      visibleCities.map((c) => c.timeZone),
      new Date(nowMs)
    );
    setHourOffset(rec.offsetHours);
  };

  const handleCopy = async (key: string, val: string) => {
    const res = await copyTextSafely(val);
    if (res.ok) {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1600);
    }
  };

  return (
    <div className="space-y-6">
      {/* Meeting Planner Offset Bar */}
      <div className="rounded-2xl surface-subtle border border-slate-900/10 dark:border-white/10 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 uv-accent-text" aria-hidden="true" />
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold text-[#0A1124] dark:text-white">
                Global Timezone &amp; Meeting Overlap Planner
              </h2>
              <p className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                {workOverlapCount} / {visibleCities.length} selected cities in Work Hours (09:00–18:00)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={handleFindBestOverlap}>
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Find Best Overlap</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                handleCopy(
                  'invite',
                  buildMeetingInviteSummary(visibleCities, displayDate, use24Hour)
                )
              }
            >
              {copiedKey === 'invite' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                  <span>Copied Invite</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Meeting Times</span>
                </>
              )}
            </Button>
            <button
              type="button"
              onClick={() => setUse24Hour((v) => !v)}
              className="min-h-[34px] px-3 rounded-lg bg-white/75 dark:bg-white/[0.06] text-xs font-semibold text-[#0A1124] dark:text-white cursor-pointer"
            >
              {use24Hour ? '24-Hour' : '12-Hour'}
            </button>
            {hourOffset !== 0 && (
              <Button variant="ghost" size="sm" onClick={() => setHourOffset(0)}>
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Live Now</span>
              </Button>
            )}
          </div>
        </div>

        {/* Team City Selector */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
            Cities:
          </span>
          {WORLD_CITIES.map((c) => {
            const active = selectedCityIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleCity(c.id)}
                className={`min-h-[28px] px-2.5 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                  active
                    ? 'uv-accent-bg'
                    : 'bg-white/70 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300'
                }`}
              >
                {c.city}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() =>
              setSelectedCityIds(
                selectedCityIds.length === WORLD_CITIES.length
                  ? CORE_CITY_IDS
                  : WORLD_CITIES.map((c) => c.id)
              )
            }
            className="text-[11px] font-semibold uv-accent-text hover:underline ml-1 cursor-pointer"
          >
            {selectedCityIds.length === WORLD_CITIES.length ? 'Focus 4 Cities' : 'Show All 10'}
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            <label htmlFor="tz-offset-slider">
              Slide to plan a meeting time across cities:
            </label>
            <span className="font-mono font-semibold tabular-nums uv-accent-text">
              {hourOffset === 0
                ? 'Live Current Time'
                : `${hourOffset > 0 ? '+' : ''}${hourOffset}h from now`}
            </span>
          </div>
          <input
            id="tz-offset-slider"
            type="range"
            min={-12}
            max={12}
            step={0.5}
            value={hourOffset}
            onChange={(e) => setHourOffset(Number(e.target.value))}
            className="w-full accent-[var(--uvora-accent)]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
          {visibleCities.map((city) => {
            const formatted = formatTimeForZone(displayDate, city.timeZone, use24Hour);
            const toneClass =
              formatted.dayPart === 'Work Hours'
                ? 'text-emerald-700 dark:text-emerald-400'
                : formatted.dayPart === 'Morning / Evening'
                  ? 'text-amber-700 dark:text-amber-300'
                  : 'text-slate-500 dark:text-slate-400';

            return (
              <div
                key={city.id}
                className="p-3.5 rounded-xl bg-white/80 dark:bg-[#0A1020] border border-slate-900/8 dark:border-white/10 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-[#0A1124] dark:text-white truncate">
                    {city.city}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {city.region} · {formatted.dateText}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-sm font-bold tabular-nums text-[#0A1124] dark:text-white">
                    {formatted.timeText}
                  </p>
                  <p className={`text-[10px] font-semibold ${toneClass}`}>
                    {formatted.dayPart}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Unix Timestamp & ISO-8601 Converter */}
      <div className="rounded-2xl surface-subtle border border-slate-900/10 dark:border-white/10 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm sm:text-base font-bold text-[#0A1124] dark:text-white">
            Unix Epoch &amp; ISO-8601 Timestamp Converter
          </h2>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setTsInput(String(Math.floor(Date.now() / 1000)))}
          >
            Use Current Unix Time
          </Button>
        </div>

        <input
          type="text"
          value={tsInput}
          onChange={(e) => setTsInput(e.target.value)}
          placeholder="e.g. 1765500000 or 2026-12-12T10:30:00Z"
          aria-label="Unix timestamp or ISO date string"
          className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/85 dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
        />

        {!parsedTs.ok ? (
          <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
            {parsedTs.error}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(
              [
                { key: 'sec', label: 'Unix Seconds', value: String(parsedTs.unixSeconds) },
                { key: 'ms', label: 'Unix Milliseconds', value: String(parsedTs.unixMilliseconds) },
                {
                  key: 'rel',
                  label: 'Relative to Now',
                  value: formatRelativeTimeFromNow(parsedTs.unixMilliseconds, nowMs),
                },
                { key: 'iso', label: 'ISO-8601 (UTC)', value: parsedTs.isoUtc },
                { key: 'utc', label: 'RFC / UTC Readable', value: parsedTs.utcReadable },
              ] as const
            ).map((row) => (
              <div
                key={row.key}
                className="p-3 rounded-xl bg-white/80 dark:bg-[#0A1020] border border-slate-900/8 dark:border-white/10 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {row.label}
                  </p>
                  <p className="font-mono text-xs font-semibold text-[#0A1124] dark:text-white truncate">
                    {row.value}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(row.key, row.value)}
                  aria-label={`Copy ${row.label}`}
                  className="min-h-[34px] min-w-[34px] rounded-lg surface-subtle flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 cursor-pointer"
                >
                  {copiedKey === row.key ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
