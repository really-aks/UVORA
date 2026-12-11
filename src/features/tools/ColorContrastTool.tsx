import { ArrowLeftRight, Check, CheckCircle2, Copy, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { copyTextSafely } from '../../lib/clipboard';
import { calculateWcagContrast, parseColorInput } from '../../lib/tools/colorTools';

export default function ColorContrastTool() {
  const [fgInput, setFgInput] = useState('#F8FAFC');
  const [bgInput, setBgInput] = useState('#0D1324');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const fgColor = useMemo(() => parseColorInput(fgInput), [fgInput]);
  const bgColor = useMemo(() => parseColorInput(bgInput), [bgInput]);

  const contrast = useMemo(() => {
    if (!fgColor || !bgColor) return null;
    return calculateWcagContrast(fgColor.rgb, bgColor.rgb);
  }, [fgColor, bgColor]);

  const handleSwap = () => {
    setFgInput(bgInput);
    setBgInput(fgInput);
  };

  const handleCopy = async (label: string, value: string) => {
    const res = await copyTextSafely(value);
    if (res.ok) {
      setCopiedField(label);
      window.setTimeout(() => setCopiedField((cur) => (cur === label ? null : cur)), 1800);
    }
  };

  return (
    <div className="space-y-5">
      {/* Dual Color Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          {
            id: 'uvora-fg-color',
            label: 'Foreground (Text)',
            value: fgInput,
            setValue: setFgInput,
            parsed: fgColor,
          },
          {
            id: 'uvora-bg-color',
            label: 'Background (Surface)',
            value: bgInput,
            setValue: setBgInput,
            parsed: bgColor,
          },
        ].map((field) => (
          <div key={field.id} className="rounded-[16px] surface-subtle p-4 space-y-3">
            <label
              htmlFor={field.id}
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              {field.label}
            </label>
            <div className="flex items-center gap-2.5">
              <input
                type="color"
                aria-label={`Pick ${field.label} color`}
                value={field.parsed?.hex ?? '#2563EB'}
                onChange={(e) => field.setValue(e.target.value.toUpperCase())}
                className="w-11 h-11 rounded-xl border border-slate-900/15 dark:border-white/15 bg-transparent cursor-pointer shrink-0"
              />
              <input
                id={field.id}
                type="text"
                value={field.value}
                onChange={(e) => field.setValue(e.target.value)}
                placeholder="#2563EB or rgb(37, 99, 235)"
                className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#0A1020] border border-slate-900/12 dark:border-white/12 font-mono text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              />
            </div>

            {field.parsed ? (
              <div className="space-y-1.5 text-xs">
                {(
                  [
                    { key: `${field.id}-hex`, name: 'HEX', val: field.parsed.hex },
                    { key: `${field.id}-rgb`, name: 'RGB', val: field.parsed.rgbString },
                    { key: `${field.id}-hsl`, name: 'HSL', val: field.parsed.hslString },
                  ] as const
                ).map((fmt) => (
                  <div
                    key={fmt.key}
                    className="flex items-center justify-between gap-2 py-1 border-t border-slate-900/6 dark:border-white/8"
                  >
                    <span className="font-mono text-slate-600 dark:text-slate-300 truncate">
                      <span className="text-slate-400 dark:text-slate-500 mr-1.5">{fmt.name}</span>
                      {fmt.val}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(fmt.key, fmt.val)}
                      className="min-h-[30px] px-2 rounded-lg text-[11px] font-semibold text-[#2563EB] dark:text-cyan-300 hover:bg-blue-500/10 inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {copiedField === fmt.key ? (
                        <>
                          <Check className="w-3 h-3" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                Enter a valid HEX (#RGB / #RRGGBB), rgb(r,g,b), or hsl(h,s%,l%) value.
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Swap & Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" size="sm" onClick={handleSwap}>
          <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Swap Colors</span>
        </Button>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => {
              setFgInput('#F8FAFC');
              setBgInput('#0D1324');
            }}
            className="min-h-[34px] px-2.5 rounded-lg surface-subtle cursor-pointer text-slate-700 dark:text-slate-200"
          >
            UVORA Dark
          </button>
          <button
            type="button"
            onClick={() => {
              setFgInput('#0A1124');
              setBgInput('#FFFFFF');
            }}
            className="min-h-[34px] px-2.5 rounded-lg surface-subtle cursor-pointer text-slate-700 dark:text-slate-200"
          >
            UVORA Light
          </button>
          <button
            type="button"
            onClick={() => {
              setFgInput('#FFFFFF');
              setBgInput('#2563EB');
            }}
            className="min-h-[34px] px-2.5 rounded-lg surface-subtle cursor-pointer text-slate-700 dark:text-slate-200"
          >
            Accent CTA
          </button>
        </div>
      </div>

      {/* Live Preview & WCAG 2.1 Grades */}
      {contrast && fgColor && bgColor && (
        <div className="space-y-4">
          <div
            className="rounded-[18px] p-5 sm:p-6 border border-slate-900/12 dark:border-white/12 space-y-2"
            style={{ backgroundColor: bgColor.hex, color: fgColor.hex }}
          >
            <p className="font-display text-xl sm:text-2xl font-bold leading-snug">
              Large Heading Preview (24px Bold)
            </p>
            <p className="text-sm sm:text-base leading-relaxed">
              Normal body text preview: One place. Endless possibilities. Check legibility before shipping UI tokens.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div className="col-span-2 sm:col-span-1 rounded-[14px] surface-subtle p-3.5">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Contrast Ratio</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0A1124] dark:text-white">
                {contrast.ratioLabel}
              </p>
            </div>
            {(
              [
                { label: 'AA Normal (4.5:1)', pass: contrast.aaNormal },
                { label: 'AA Large (3.0:1)', pass: contrast.aaLarge },
                { label: 'AAA Normal (7.0:1)', pass: contrast.aaaNormal },
                { label: 'AAA Large (4.5:1)', pass: contrast.aaaLarge },
              ] as const
            ).map((item) => (
              <div key={item.label} className="rounded-[14px] surface-subtle p-3.5">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.label}</p>
                <p
                  className={`mt-1 inline-flex items-center gap-1.5 text-xs font-bold ${
                    item.pass
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-700 dark:text-red-400'
                  }`}
                >
                  {item.pass ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{item.pass ? 'Pass' : 'Fail'}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        Uses the exact WCAG 2.1 sRGB relative luminance formula. Alpha transparency over multi-layered glass surfaces must be evaluated against the composited background color.
      </p>
    </div>
  );
}
