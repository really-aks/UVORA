import { ArrowLeftRight, Check, Copy, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { copyTextSafely } from '../../lib/clipboard';
import {
  UNIT_CATEGORIES,
  type UnitCategoryId,
  convertAllInCategory,
  convertUnitValue,
  getUnitCategory,
} from '../../lib/tools/unitConverter';

export default function UnitConverterTool() {
  const [categoryId, setCategoryId] = useState<UnitCategoryId>('length');
  const [rawInput, setRawInput] = useState('1');
  const [fromUnit, setFromUnit] = useState('m');
  const [toUnit, setToUnit] = useState('ft');
  const [rootFontPx, setRootFontPx] = useState('16');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [copiedUnitId, setCopiedUnitId] = useState<string | null>(null);

  const category = getUnitCategory(categoryId);

  const handleCategoryChange = (nextCategoryId: UnitCategoryId) => {
    const nextCat = getUnitCategory(nextCategoryId);
    setCategoryId(nextCategoryId);
    setFromUnit(nextCat.units[0]?.id ?? '');
    setToUnit(nextCat.units[Math.min(2, nextCat.units.length - 1)]?.id ?? nextCat.units[0]?.id ?? '');
    setRawInput(nextCategoryId === 'temperature' ? '25' : nextCategoryId === 'css' ? '16' : '1');
    setCopyState('idle');
  };

  const parsedInput = rawInput.trim() === '' ? NaN : Number(rawInput);
  const parsedRootFont = Number(rootFontPx);

  const outcome = useMemo(() => {
    if (rawInput.trim() === '') {
      return { ok: false, error: 'Enter a number above to calculate conversions.' };
    }
    if (categoryId === 'css' && (!Number.isFinite(parsedRootFont) || parsedRootFont <= 0)) {
      return { ok: false, error: 'Root font size must be a positive number in pixels.' };
    }
    return convertUnitValue(
      categoryId,
      parsedInput,
      fromUnit,
      toUnit,
      Number.isFinite(parsedRootFont) && parsedRootFont > 0 ? parsedRootFont : 16
    );
  }, [categoryId, parsedInput, rawInput, fromUnit, toUnit, parsedRootFont]);

  const allRows = useMemo(() => {
    if (!outcome.ok || !Number.isFinite(parsedInput)) return [];
    return convertAllInCategory(
      categoryId,
      parsedInput,
      fromUnit,
      Number.isFinite(parsedRootFont) && parsedRootFont > 0 ? parsedRootFont : 16
    );
  }, [outcome.ok, categoryId, parsedInput, fromUnit, parsedRootFont]);

  const fromUnitMeta = category.units.find((u) => u.id === fromUnit);
  const toUnitMeta = category.units.find((u) => u.id === toUnit);

  const handleSwap = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
    setCopyState('idle');
  };

  const handleCopyResult = async () => {
    if (!outcome.ok || !outcome.formatted || !toUnitMeta) return;
    const summary = `${rawInput.trim()} ${fromUnitMeta?.symbol ?? ''} = ${outcome.formatted} ${toUnitMeta.symbol}`;
    const res = await copyTextSafely(summary);
    setCopyState(res.ok ? 'copied' : 'failed');
    if (res.ok) {
      window.setTimeout(() => setCopyState('idle'), 2000);
    }
  };

  return (
    <div className="space-y-5">
      {/* Category Selector */}
      <div
        role="tablist"
        aria-label="Measurement category"
        className="flex flex-wrap gap-1.5"
      >
        {UNIT_CATEGORIES.map((cat) => {
          const active = cat.id === categoryId;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleCategoryChange(cat.id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                active
                  ? 'bg-[#2563EB] text-white'
                  : 'surface-subtle text-slate-700 dark:text-slate-200 hover:text-[#0A1124] dark:hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Main Input & Unit Selectors */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-4">
          <label
            htmlFor="uvora-unit-value"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
          >
            Value
          </label>
          <input
            id="uvora-unit-value"
            type="number"
            inputMode="decimal"
            step="any"
            value={rawInput}
            onChange={(e) => {
              setRawInput(e.target.value);
              setCopyState('idle');
            }}
            placeholder="0"
            className="w-full min-h-[44px] px-3.5 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 font-mono text-base tabular-nums text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
        </div>

        <div className="sm:col-span-3">
          <label
            htmlFor="uvora-unit-from"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
          >
            From
          </label>
          <select
            id="uvora-unit-from"
            value={fromUnit}
            onChange={(e) => {
              setFromUnit(e.target.value);
              setCopyState('idle');
            }}
            className="w-full min-h-[44px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          >
            {category.units.map((u) => (
              <option key={u.id} value={u.id} className="bg-white dark:bg-[#0D1324]">
                {u.label} ({u.symbol})
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2 flex justify-center">
          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap source and target units"
            className="min-h-[44px] w-full sm:w-[44px] rounded-xl surface-subtle surface-interactive flex items-center justify-center gap-1.5 text-xs font-semibold text-[#0A1124] dark:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
            <span className="sm:hidden">Swap units</span>
          </button>
        </div>

        <div className="sm:col-span-3">
          <label
            htmlFor="uvora-unit-to"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
          >
            To
          </label>
          <select
            id="uvora-unit-to"
            value={toUnit}
            onChange={(e) => {
              setToUnit(e.target.value);
              setCopyState('idle');
            }}
            className="w-full min-h-[44px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          >
            {category.units.map((u) => (
              <option key={u.id} value={u.id} className="bg-white dark:bg-[#0D1324]">
                {u.label} ({u.symbol})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Optional Root Font Size for CSS category */}
      {categoryId === 'css' && (
        <div className="flex items-center gap-3 flex-wrap rounded-[14px] surface-subtle px-4 py-3">
          <label
            htmlFor="uvora-root-font-px"
            className="text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            Root font size (px):
          </label>
          <input
            id="uvora-root-font-px"
            type="number"
            min="1"
            max="128"
            step="1"
            value={rootFontPx}
            onChange={(e) => setRootFontPx(e.target.value)}
            className="w-24 min-h-[38px] px-3 rounded-lg bg-white dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono text-sm tabular-nums text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Standard browser default is 16px.
          </span>
        </div>
      )}

      {/* Primary Result Box */}
      <div className="rounded-[18px] p-4 sm:p-5 border border-blue-500/20 dark:border-cyan-400/25 bg-blue-500/[0.06] dark:bg-cyan-500/[0.08]">
        {outcome.ok && outcome.formatted !== undefined ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {rawInput.trim()} {fromUnitMeta?.symbol} equals
              </p>
              <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#0A1124] dark:text-white break-all">
                {outcome.formatted}{' '}
                <span className="text-base font-semibold text-[#2563EB] dark:text-cyan-300">
                  {toUnitMeta?.symbol}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button variant="secondary" size="sm" onClick={handleCopyResult}>
                {copyState === 'copied' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setRawInput('1');
                  setCopyState('idle');
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </Button>
            </div>
          </div>
        ) : (
          <p role="alert" className="text-sm font-medium text-amber-700 dark:text-amber-300">
            {outcome.error}
          </p>
        )}
      </div>

      {/* Full Category Comparison Grid */}
      {allRows.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              All {category.label} Equivalents
            </p>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Click any row to copy
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {allRows.map(({ unit, formatted }) => {
              const isCopied = copiedUnitId === unit.id;
              return (
                <button
                  key={unit.id}
                  type="button"
                  onClick={async () => {
                    const res = await copyTextSafely(`${formatted} ${unit.symbol}`);
                    if (res.ok) {
                      setCopiedUnitId(unit.id);
                      window.setTimeout(
                        () => setCopiedUnitId((cur) => (cur === unit.id ? null : cur)),
                        1600
                      );
                    }
                  }}
                  className={`rounded-[12px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                    unit.id === toUnit
                      ? 'border border-blue-500/30 bg-blue-500/[0.07] dark:bg-cyan-500/[0.1]'
                      : 'surface-subtle surface-interactive'
                  }`}
                >
                  <span className="text-slate-600 dark:text-slate-300 truncate">
                    {unit.label}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-[#0A1124] dark:text-white shrink-0">
                    {isCopied ? (
                      <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                    ) : (
                      `${formatted} ${unit.symbol}`
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        {category.note} Calculations use IEEE-754 double-precision floating-point arithmetic formatted up to 10 significant figures.
      </p>
    </div>
  );
}
