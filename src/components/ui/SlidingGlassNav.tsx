import type { LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { type PointerEvent, useRef, useState } from 'react';

export interface SlidingNavItem {
  id: string;
  label: string;
  icon?: LucideIcon;
  active: boolean;
  onSelect: () => void;
}

interface SlidingGlassNavProps {
  items: SlidingNavItem[];
  ariaLabel: string;
  variant?: 'bottom-dock' | 'top-pill';
  className?: string;
}

const LENS_SPRING = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
  mass: 0.7,
} as const;

/**
 * Click + Slide Liquid Glass Navigation Pill
 * - Tap / click any button directly (native button click stays unblocked).
 * - Press & slide horizontally across the pill bar to glide the refractive
 *   Liquid Glass lens live under your finger/cursor and select on release.
 */
export function SlidingGlassNav({
  items,
  ariaLabel,
  variant = 'bottom-dock',
  className = '',
}: SlidingGlassNavProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pointerStartX = useRef<number | null>(null);
  const activePointerId = useRef<number | null>(null);
  const didSlide = useRef(false);
  const suppressClick = useRef(false);

  const [isSliding, setIsSliding] = useState(false);
  const [slideIndex, setSlideIndex] = useState<number | null>(null);

  const activeIdx = items.findIndex((item) => item.active);
  const visualIndex = isSliding && slideIndex !== null ? slideIndex : activeIdx;
  const hasActiveLens = visualIndex >= 0 && visualIndex < items.length;
  const count = items.length;

  const getIndexFromClientX = (clientX: number): number => {
    const el = trackRef.current;
    if (!el || count === 0) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = (clientX - rect.left) / Math.max(rect.width, 1);
    return Math.min(count - 1, Math.max(0, Math.floor(ratio * count)));
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    activePointerId.current = event.pointerId;
    pointerStartX.current = event.clientX;
    didSlide.current = false;
    suppressClick.current = false;
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== event.pointerId) return;
    if (pointerStartX.current === null) return;
    const delta = Math.abs(event.clientX - pointerStartX.current);

    if (!didSlide.current && delta > 6) {
      didSlide.current = true;
      setIsSliding(true);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture errors on unsupported browsers.
      }
    }

    if (didSlide.current) {
      setSlideIndex(getIndexFromClientX(event.clientX));
    }
  };

  const finishGesture = (event: PointerEvent<HTMLDivElement>, commit: boolean) => {
    if (activePointerId.current !== event.pointerId) return;

    if (commit && didSlide.current) {
      const targetIdx =
        slideIndex !== null ? slideIndex : getIndexFromClientX(event.clientX);
      suppressClick.current = true;
      window.setTimeout(() => {
        suppressClick.current = false;
      }, 80);
      items[targetIdx]?.onSelect();
    }

    activePointerId.current = null;
    pointerStartX.current = null;
    didSlide.current = false;
    setIsSliding(false);
    setSlideIndex(null);

    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release errors.
    }
  };

  const isBottom = variant === 'bottom-dock';

  return (
    <div
      ref={trackRef}
      role="navigation"
      aria-label={ariaLabel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishGesture(e, true)}
      onPointerCancel={(e) => finishGesture(e, false)}
      style={{ touchAction: 'none' }}
      className={`relative select-none rounded-full overflow-hidden ${
        isBottom
          ? 'glass-deep h-[64px] p-1.5'
          : 'glass-frosted h-[46px] p-1'
      } ${className}`}
    >
      {/* Delicate top aurora specular rim */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 top-0 h-px opacity-80"
        style={{
          background:
            'linear-gradient(90deg, transparent 5%, rgba(168, 85, 247, 0.65) 30%, rgba(59, 130, 246, 0.78) 54%, rgba(34, 211, 238, 0.65) 78%, transparent 95%)',
        }}
      />

      {/* Inner equal-width track so the sliding liquid lens aligns mathematically */}
      <div
        className="relative grid h-full w-full items-center"
        style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
      >
        {/* Refractive Sliding Liquid Glass Lens (hidden if no route matches) */}
        {hasActiveLens && (
          <motion.div
            aria-hidden="true"
            animate={{
              x: `${visualIndex * 100}%`,
              scale: isSliding ? 1.04 : 1,
            }}
            transition={LENS_SPRING}
            style={{ width: `${100 / count}%` }}
            className="pointer-events-none absolute inset-y-0 left-0 rounded-full glass-lens"
          />
        )}

        {items.map((item, idx) => {
          const Icon = item.icon;
          const isHighlighted = idx === visualIndex;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (!suppressClick.current) {
                  item.onSelect();
                }
              }}
              aria-current={item.active ? 'page' : undefined}
              className={`relative z-10 h-full w-full rounded-full flex items-center justify-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                isBottom
                  ? 'flex-col gap-0.5 px-1'
                  : 'flex-row gap-1.5 px-3 text-xs'
              } ${
                isHighlighted
                  ? 'text-[#0A1124] dark:text-white font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-[#0A1124] dark:hover:text-slate-200 font-medium'
              }`}
            >
              {Icon && (
                <Icon
                  className={`${
                    isBottom ? 'w-[19px] h-[19px]' : 'w-3.5 h-3.5'
                  } shrink-0 transition-transform duration-150 ${
                    isHighlighted && isSliding ? 'scale-110' : ''
                  }`}
                  aria-hidden="true"
                />
              )}
              <span
                className={`${
                  isBottom ? 'text-[10.5px] leading-none' : 'text-xs leading-none'
                } whitespace-nowrap truncate`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
