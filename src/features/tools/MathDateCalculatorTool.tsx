import { RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import {
  addDaysToIsoDate,
  calcPercentChange,
  calcPercentOf,
  calcWhatPercent,
  calculateDateDifference,
  calculateDiscountAndTax,
  calculateNumberListStats,
  calculateRatio,
} from '../../lib/tools/calculators';

type CalcTab = 'percentage' | 'average' | 'ratio' | 'dates' | 'discount';

function formatNum(value: number): string {
  return Number(value.toPrecision(8)).toLocaleString('en-US', {
    maximumFractionDigits: 4,
  });
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const RATIO_PRESETS = [
  { label: '16:9 HD', a: '1920', b: '1080' },
  { label: '4:3 Classic', a: '1600', b: '1200' },
  { label: '1:1 Square', a: '1080', b: '1080' },
  { label: '9:16 Vertical', a: '1080', b: '1920' },
  { label: '21:9 Cinema', a: '2560', b: '1080' },
];

export default function MathDateCalculatorTool() {
  const [tab, setTab] = useState<CalcTab>('percentage');

  // Percentage state
  const [pctA, setPctA] = useState('15');
  const [pctB, setPctB] = useState('240');
  const [partA, setPartA] = useState('45');
  const [wholeB, setWholeB] = useState('180');
  const [fromVal, setFromVal] = useState('120');
  const [toVal, setToVal] = useState('150');

  // Average state
  const [numberList, setNumberList] = useState('12, 18, 24, 24, 30, 42');

  // Ratio state
  const [ratioA, setRatioA] = useState('1920');
  const [ratioB, setRatioB] = useState('1080');
  const [targetWidth, setTargetWidth] = useState('1280');

  // Date diff & offset state
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [offsetBaseDate, setOffsetBaseDate] = useState('2026-06-01');
  const [offsetDays, setOffsetDays] = useState('45');

  // Discount & Tax state
  const [basePrice, setBasePrice] = useState('149.99');
  const [discountPct, setDiscountPct] = useState('20');
  const [taxPct, setTaxPct] = useState('8.25');

  const pctOfRes = useMemo(() => calcPercentOf(Number(pctA), Number(pctB)), [pctA, pctB]);
  const whatPctRes = useMemo(() => calcWhatPercent(Number(partA), Number(wholeB)), [partA, wholeB]);
  const pctChangeRes = useMemo(() => calcPercentChange(Number(fromVal), Number(toVal)), [fromVal, toVal]);
  const statsRes = useMemo(() => calculateNumberListStats(numberList), [numberList]);
  const ratioRes = useMemo(
    () =>
      calculateRatio(
        Number(ratioA),
        Number(ratioB),
        targetWidth.trim() === '' ? undefined : Number(targetWidth)
      ),
    [ratioA, ratioB, targetWidth]
  );
  const dateRes = useMemo(
    () => calculateDateDifference(startDate, endDate),
    [startDate, endDate]
  );
  const offsetRes = useMemo(
    () => addDaysToIsoDate(offsetBaseDate, Number(offsetDays)),
    [offsetBaseDate, offsetDays]
  );
  const discountRes = useMemo(
    () => calculateDiscountAndTax(Number(basePrice), Number(discountPct), Number(taxPct)),
    [basePrice, discountPct, taxPct]
  );

  return (
    <div className="space-y-5">
      {/* Mode Selector */}
      <div role="tablist" aria-label="Calculator mode" className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'percentage', label: 'Percentage' },
            { id: 'average', label: 'Average & Stats' },
            { id: 'ratio', label: 'Ratio & Scale' },
            { id: 'dates', label: 'Date & Business Days' },
            { id: 'discount', label: 'Discount & Tax' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
              tab === item.id
                ? 'uv-accent-bg'
                : 'surface-subtle text-slate-700 dark:text-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Percentage Mode */}
      {tab === 'percentage' && (
        <div className="space-y-3">
          <div className="rounded-[16px] surface-subtle p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#0A1124] dark:text-white">
              What is X% of Y?
            </p>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <input
                type="number"
                aria-label="Percentage value"
                value={pctA}
                onChange={(e) => setPctA(e.target.value)}
                className="w-24 min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono tabular-nums"
              />
              <span>% of</span>
              <input
                type="number"
                aria-label="Base value"
                value={pctB}
                onChange={(e) => setPctB(e.target.value)}
                className="w-28 min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono tabular-nums"
              />
              <span>=</span>
              <span className="font-mono font-bold text-[#2563EB] dark:text-cyan-300 tabular-nums">
                {pctOfRes.ok && pctOfRes.data !== undefined ? formatNum(pctOfRes.data) : pctOfRes.error}
              </span>
            </div>
          </div>

          <div className="rounded-[16px] surface-subtle p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#0A1124] dark:text-white">
              X is what percent of Y?
            </p>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <input
                type="number"
                aria-label="Part value"
                value={partA}
                onChange={(e) => setPartA(e.target.value)}
                className="w-24 min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono tabular-nums"
              />
              <span>is what % of</span>
              <input
                type="number"
                aria-label="Whole value"
                value={wholeB}
                onChange={(e) => setWholeB(e.target.value)}
                className="w-28 min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono tabular-nums"
              />
              <span>=</span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  whatPctRes.ok
                    ? 'text-[#2563EB] dark:text-cyan-300'
                    : 'text-red-600 dark:text-red-400 text-xs font-sans'
                }`}
              >
                {whatPctRes.ok && whatPctRes.data !== undefined
                  ? `${formatNum(whatPctRes.data)}%`
                  : whatPctRes.error}
              </span>
            </div>
          </div>

          <div className="rounded-[16px] surface-subtle p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#0A1124] dark:text-white">
              Percentage change from X to Y
            </p>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span>From</span>
              <input
                type="number"
                aria-label="Starting value"
                value={fromVal}
                onChange={(e) => setFromVal(e.target.value)}
                className="w-24 min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono tabular-nums"
              />
              <span>to</span>
              <input
                type="number"
                aria-label="Ending value"
                value={toVal}
                onChange={(e) => setToVal(e.target.value)}
                className="w-24 min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono tabular-nums"
              />
              <span>=</span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  pctChangeRes.ok
                    ? 'text-[#2563EB] dark:text-cyan-300'
                    : 'text-red-600 dark:text-red-400 text-xs font-sans'
                }`}
              >
                {pctChangeRes.ok && pctChangeRes.data !== undefined
                  ? `${pctChangeRes.data > 0 ? '+' : ''}${formatNum(pctChangeRes.data)}%`
                  : pctChangeRes.error}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Average & Statistics Mode */}
      {tab === 'average' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="uvora-avg-list"
              className="text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Numbers (comma, space, or newline separated)
            </label>
            <Button variant="ghost" size="sm" onClick={() => setNumberList('')}>
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear</span>
            </Button>
          </div>
          <textarea
            id="uvora-avg-list"
            rows={3}
            value={numberList}
            onChange={(e) => setNumberList(e.target.value)}
            placeholder="e.g. 10, 20, 30, 45"
            className="w-full rounded-[16px] p-3.5 font-mono text-sm surface-subtle border border-slate-900/12 dark:border-white/12 text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />

          {statsRes.ok && statsRes.data ? (
            <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {[
                { label: 'Mean (Average)', value: formatNum(statsRes.data.mean) },
                { label: 'Median', value: formatNum(statsRes.data.median) },
                { label: 'Std Dev (σ)', value: formatNum(statsRes.data.stdDev) },
                {
                  label: 'Mode',
                  value:
                    statsRes.data.mode.length > 0
                      ? statsRes.data.mode.map(formatNum).join(', ')
                      : 'None',
                },
                { label: 'Sum', value: formatNum(statsRes.data.sum) },
                { label: 'Count', value: String(statsRes.data.count) },
                { label: 'Minimum', value: formatNum(statsRes.data.min) },
                { label: 'Maximum', value: formatNum(statsRes.data.max) },
                { label: 'Range', value: formatNum(statsRes.data.range) },
              ].map((stat) => (
                <div key={stat.label} className="rounded-[14px] surface-subtle p-3">
                  <dt className="text-[11px] text-slate-500 dark:text-slate-400">{stat.label}</dt>
                  <dd className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#0A1124] dark:text-white truncate">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p role="alert" className="text-xs sm:text-sm text-amber-700 dark:text-amber-300">
              {statsRes.error}
            </p>
          )}
        </div>
      )}

      {/* Ratio Mode */}
      {tab === 'ratio' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
              Presets:
            </span>
            {RATIO_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setRatioA(p.a);
                  setRatioB(p.b);
                }}
                className="min-h-[32px] px-2.5 rounded-lg surface-subtle surface-interactive text-xs font-medium text-[#0A1124] dark:text-slate-200 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="uvora-ratio-a" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Width / Value A
              </label>
              <input
                id="uvora-ratio-a"
                type="number"
                min="0"
                step="any"
                value={ratioA}
                onChange={(e) => setRatioA(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="uvora-ratio-b" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Height / Value B
              </label>
              <input
                id="uvora-ratio-b"
                type="number"
                min="0"
                step="any"
                value={ratioB}
                onChange={(e) => setRatioB(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="uvora-ratio-target" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Scale to New A (optional)
              </label>
              <input
                id="uvora-ratio-target"
                type="number"
                min="0"
                step="any"
                value={targetWidth}
                onChange={(e) => setTargetWidth(e.target.value)}
                placeholder="e.g. 1280"
                className="w-full min-h-[44px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 font-mono tabular-nums"
              />
            </div>
          </div>

          {ratioRes.ok && ratioRes.data ? (
            <div className="rounded-[16px] p-4 border border-blue-500/20 bg-blue-500/[0.06] dark:bg-cyan-500/[0.08] grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Simplified Ratio</p>
                <p className="font-mono text-xl font-bold tabular-nums text-[#0A1124] dark:text-white">
                  {ratioRes.data.simplifiedA}:{ratioRes.data.simplifiedB}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Decimal Ratio (A/B)</p>
                <p className="font-mono text-xl font-bold tabular-nums text-[#0A1124] dark:text-white">
                  {formatNum(ratioRes.data.decimalRatio)}
                </p>
              </div>
              {ratioRes.data.scaledTargetB !== undefined && (
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Scaled Height / B</p>
                  <p className="font-mono text-xl font-bold tabular-nums text-[#2563EB] dark:text-cyan-300">
                    {formatNum(ratioRes.data.scaledTargetB)}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p role="alert" className="text-xs sm:text-sm text-red-600 dark:text-red-400">
              {ratioRes.error}
            </p>
          )}
        </div>
      )}

      {/* Date Duration & Offset Mode */}
      {tab === 'dates' && (
        <div className="space-y-5">
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="uvora-start-date" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  Start Date
                </label>
                <input
                  id="uvora-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 font-mono text-sm text-[#0A1124] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="uvora-end-date" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  End Date
                </label>
                <input
                  id="uvora-end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 font-mono text-sm text-[#0A1124] dark:text-white"
                />
              </div>
            </div>

            {dateRes.ok && dateRes.data ? (
              <dl className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className="rounded-[14px] surface-subtle p-3.5">
                  <dt className="text-[11px] text-slate-500 dark:text-slate-400">Calendar Days</dt>
                  <dd className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[#0A1124] dark:text-white">
                    {dateRes.data.totalDays.toLocaleString('en-US')}
                  </dd>
                </div>
                <div className="rounded-[14px] surface-subtle p-3.5">
                  <dt className="text-[11px] text-slate-500 dark:text-slate-400">Business Days</dt>
                  <dd className="mt-0.5 font-mono text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {dateRes.data.businessDays.toLocaleString('en-US')}
                  </dd>
                </div>
                <div className="rounded-[14px] surface-subtle p-3.5">
                  <dt className="text-[11px] text-slate-500 dark:text-slate-400">Weekend Days</dt>
                  <dd className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#0A1124] dark:text-white">
                    {dateRes.data.weekendDays.toLocaleString('en-US')}
                  </dd>
                </div>
                <div className="rounded-[14px] surface-subtle p-3.5">
                  <dt className="text-[11px] text-slate-500 dark:text-slate-400">Weeks + Days</dt>
                  <dd className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#0A1124] dark:text-white">
                    {dateRes.data.weeks}w {dateRes.data.remainingDays}d
                  </dd>
                </div>
                <div className="rounded-[14px] surface-subtle p-3.5">
                  <dt className="text-[11px] text-slate-500 dark:text-slate-400">Total Hours</dt>
                  <dd className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#0A1124] dark:text-white">
                    {dateRes.data.totalHours.toLocaleString('en-US')}
                  </dd>
                </div>
              </dl>
            ) : (
              <p role="alert" className="text-xs sm:text-sm text-red-600 dark:text-red-400">
                {dateRes.error}
              </p>
            )}
          </div>

          {/* Add / Subtract Days Calculator */}
          <div className="rounded-[16px] surface-subtle border border-slate-900/10 dark:border-white/10 p-4 space-y-3">
            <p className="text-xs font-semibold text-[#0A1124] dark:text-white">
              Add or Subtract Days from a Date
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label htmlFor="uvora-offset-base" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Base Date
                </label>
                <input
                  id="uvora-offset-base"
                  type="date"
                  value={offsetBaseDate}
                  onChange={(e) => setOffsetBaseDate(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono text-xs text-[#0A1124] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="uvora-offset-days" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Offset Days (+ or −)
                </label>
                <input
                  id="uvora-offset-days"
                  type="number"
                  value={offsetDays}
                  onChange={(e) => setOffsetDays(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono text-xs tabular-nums text-[#0A1124] dark:text-white"
                />
              </div>
              <div className="rounded-xl bg-white/85 dark:bg-[#0A1020] px-3.5 py-2.5 border border-slate-900/10 dark:border-white/10">
                {offsetRes.ok && offsetRes.data ? (
                  <>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                      Resulting Date ({offsetRes.data.weekday})
                    </span>
                    <span className="font-mono text-sm font-bold text-[#2563EB] dark:text-cyan-300 tabular-nums">
                      {offsetRes.data.resultIso}
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-red-600 dark:text-red-400">{offsetRes.error}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Discount & Tax Mode */}
      {tab === 'discount' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="uvora-disc-price" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Original Price
              </label>
              <input
                id="uvora-disc-price"
                type="number"
                min="0"
                step="0.01"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="uvora-disc-pct" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Discount (%)
              </label>
              <input
                id="uvora-disc-pct"
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={discountPct}
                onChange={(e) => setDiscountPct(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="uvora-tax-pct" className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Sales Tax / VAT (%)
              </label>
              <input
                id="uvora-tax-pct"
                type="number"
                min="0"
                max="100"
                step="0.25"
                value={taxPct}
                onChange={(e) => setTaxPct(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 font-mono tabular-nums"
              />
            </div>
          </div>

          {discountRes.ok && discountRes.data ? (
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-[14px] surface-subtle p-3.5">
                <dt className="text-[11px] text-slate-500 dark:text-slate-400">You Save</dt>
                <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  −{formatMoney(discountRes.data.discountAmount)}
                </dd>
              </div>
              <div className="rounded-[14px] surface-subtle p-3.5">
                <dt className="text-[11px] text-slate-500 dark:text-slate-400">Subtotal</dt>
                <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#0A1124] dark:text-white">
                  {formatMoney(discountRes.data.afterDiscount)}
                </dd>
              </div>
              <div className="rounded-[14px] surface-subtle p-3.5">
                <dt className="text-[11px] text-slate-500 dark:text-slate-400">Tax Added</dt>
                <dd className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#0A1124] dark:text-white">
                  +{formatMoney(discountRes.data.taxAmount)}
                </dd>
              </div>
              <div className="rounded-[14px] border border-blue-500/25 bg-blue-500/[0.08] p-3.5">
                <dt className="text-[11px] text-slate-600 dark:text-slate-300">Final Total</dt>
                <dd className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[#2563EB] dark:text-cyan-300">
                  {formatMoney(discountRes.data.finalTotal)}
                </dd>
              </div>
            </dl>
          ) : (
            <p role="alert" className="text-xs sm:text-sm text-red-600 dark:text-red-400">
              {discountRes.error}
            </p>
          )}
        </div>
      )}

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        Date duration compares UTC calendar dates without daylight-saving drift. Business days count Monday–Friday excluding public holidays.
      </p>
    </div>
  );
}
