import { motion, useReducedMotion } from 'motion/react';

export interface SlidingFilterOption<T extends string = string> {
  value: T;
  label: string;
  count?: number;
}

interface SlidingFilterPillsProps<T extends string = string> {
  layoutId: string;
  options: SlidingFilterOption<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  className?: string;
}

/**
 * Reusable spring-animated filter pill bar with safe isolate + z-0/z-10 stacking context.
 */
export function SlidingFilterPills<T extends string = string>({
  layoutId,
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: SlidingFilterPillsProps<T>) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`isolate inline-flex flex-wrap items-center gap-1.5 p-1 rounded-[16px] glass-lit border border-black/[0.06] dark:border-white/[0.09] ${className ?? ''}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-[12.5px] font-medium transition-colors cursor-pointer select-none ${
              active
                ? 'text-white dark:text-[#05070C]'
                : 'text-[#4B5565] dark:text-[#A4B0C2] hover:text-[#0F141E] dark:hover:text-[#F4F6F9]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 460, damping: 34, mass: 0.85 }
                }
                className="absolute inset-0 z-0 rounded-[9px] bg-[#0F172A] dark:bg-[#E2ECFF] shadow-sm"
              />
            )}
            <span className="relative z-10 whitespace-nowrap">{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span
                className={`relative z-10 text-[11px] tabular-nums ${
                  active ? 'text-white/75 dark:text-[#0F172A]/70' : 'text-[#6E7A8D] dark:text-[#7D8AA0]'
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
