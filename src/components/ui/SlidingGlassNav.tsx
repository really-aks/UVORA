import type { LucideIcon } from 'lucide-react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import {
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

export interface SlidingNavItem {
  id: string;
  label: string;
  icon?: LucideIcon;
  active: boolean;
  onSelect: () => void;
}

export interface SlidingGlassNavProps {
  items: SlidingNavItem[];
  ariaLabel: string;
  id?: string;
  variant?: 'bottom-dock' | 'top-pill';
  className?: string;
  /** Optional shared layoutId so the active lens can morph into the compressed Left Circle */
  lensLayoutId?: string;
  /** Notifies parent dock while user is actively horizontal-scrubbing so scroll morphing pauses */
  onScrubStateChange?: (isScrubbing: boolean) => void;
  /** Optional ref attached to the currently active tab button (or first tab) for keyboard focus handoff */
  activeButtonRef?: RefObject<HTMLButtonElement | null>;
}

export type GestureAxisDecision =
  | 'undecided'
  | 'horizontal-scrub'
  | 'vertical-scroll';

export const LENS_SNAP_SPRING = {
  type: 'spring',
  stiffness: 440,
  damping: 34,
  mass: 0.65,
} as const;

const SCRUB_AXIS_THRESHOLD_PX = 8;
const SCRUB_AXIS_RATIO = 1.25;
const EDGE_RUBBER_BAND_FACTOR = 0.18;

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Pure helper: disambiguates vertical page scrolling from horizontal dock scrubbing
 * so vertical swipes starting on the dock never fight browser scrolling.
 */
export function classifyPointerGesture(
  dx: number,
  dy: number,
  threshold = SCRUB_AXIS_THRESHOLD_PX
): GestureAxisDecision {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);

  if (absY >= threshold && absY >= absX) {
    return 'vertical-scroll';
  }
  if (absX >= threshold && absX > absY * SCRUB_AXIS_RATIO) {
    return 'horizontal-scrub';
  }
  return 'undecided';
}

/**
 * Pure helper: converts a pointer clientX into a continuous pixel lens offset
 * with soft rubber-banding past outer edges and exact nearest-tab resolution.
 */
export function computeContinuousScrubPosition(
  clientX: number,
  trackLeft: number,
  trackWidth: number,
  count: number
): { clampedX: number; nearestIndex: number; floatIndex: number } {
  if (count <= 0 || trackWidth <= 0) {
    return { clampedX: 0, nearestIndex: 0, floatIndex: 0 };
  }

  const slotWidth = trackWidth / count;
  const maxX = Math.max(0, trackWidth - slotWidth);
  const rawX = clientX - trackLeft - slotWidth / 2;

  let clampedX = rawX;
  if (rawX < 0) {
    clampedX = rawX * EDGE_RUBBER_BAND_FACTOR;
  } else if (rawX > maxX) {
    clampedX = maxX + (rawX - maxX) * EDGE_RUBBER_BAND_FACTOR;
  }

  const boundedForIndex = Math.min(maxX, Math.max(0, rawX));
  const floatIndex = Math.min(
    count - 1,
    Math.max(0, boundedForIndex / Math.max(slotWidth, 1))
  );
  const nearestIndex = Math.min(
    count - 1,
    Math.max(0, Math.round(floatIndex))
  );

  return { clampedX, nearestIndex, floatIndex };
}

/**
 * Optional progressive haptic detent cue.
 * Never relied upon for correctness; silently no-ops when unsupported or reduced motion is active.
 */
export function triggerOptionalHapticTick(prefersReducedMotion: boolean): void {
  if (prefersReducedMotion) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate(8);
  } catch {
    // Silent no-op on restricted browsers.
  }
}

/**
 * Click + Continuous Drag-to-Scrub Liquid Glass Navigation Pill
 * - Preserves direct single-tap & keyboard button navigation.
 * - Uses `touch-action: pan-y` + axis classification so vertical swipes scroll the page naturally.
 * - Tracks continuous finger coordinates via a `MotionValue` (`lensX`) with zero per-pixel
 *   React re-renders, snapping cleanly to the nearest destination on release.
 */
export function SlidingGlassNav({
  items,
  ariaLabel,
  id,
  variant = 'bottom-dock',
  className = '',
  lensLayoutId,
  onScrubStateChange,
  activeButtonRef,
}: SlidingGlassNavProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const innerTrackRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activePointerId = useRef<number | null>(null);
  const pointerStartX = useRef<number>(0);
  const pointerStartY = useRef<number>(0);
  const gestureDecision = useRef<GestureAxisDecision>('undecided');
  const trackMetricsRef = useRef<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });
  const suppressClickRef = useRef<boolean>(false);
  const suppressTimerRef = useRef<number | null>(null);
  const nearestIndexRef = useRef<number | null>(null);
  const animationRef = useRef<ReturnType<typeof animate> | null>(null);
  const hasMeasuredRef = useRef<boolean>(false);

  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubNearestIdx, setScrubNearestIdx] = useState<number | null>(null);
  const [trackWidth, setTrackWidth] = useState<number>(0);

  const lensX = useMotionValue(0);

  const count = items.length;
  const activeIdx = items.findIndex((item) => item.active);
  const visualIndex =
    isScrubbing && scrubNearestIdx !== null ? scrubNearestIdx : activeIdx;
  const hasActiveLens =
    count > 0 && (isScrubbing || (activeIdx >= 0 && activeIdx < count));
  const slotWidth = count > 0 && trackWidth > 0 ? trackWidth / count : 0;

  const stopLensAnimation = useCallback(() => {
    animationRef.current?.stop();
    animationRef.current = null;
  }, []);

  const moveLensToIndex = useCallback(
    (targetIdx: number, immediate: boolean) => {
      if (count <= 0 || targetIdx < 0 || targetIdx >= count) return;
      const width =
        innerTrackRef.current?.getBoundingClientRect().width ?? trackWidth;
      if (width <= 0) return;
      const targetX = (width / count) * targetIdx;
      stopLensAnimation();
      if (immediate || prefersReducedMotion) {
        lensX.set(targetX);
      } else {
        animationRef.current = animate(lensX, targetX, LENS_SNAP_SPRING);
      }
    },
    [count, lensX, prefersReducedMotion, stopLensAnimation, trackWidth]
  );

  // Measure inner track width via ResizeObserver so pixel lens math stays exact across breakpoints.
  useIsomorphicLayoutEffect(() => {
    const el = innerTrackRef.current;
    if (!el) return;

    const updateWidth = () => {
      const rect = el.getBoundingClientRect();
      trackMetricsRef.current = { left: rect.left, width: rect.width };
      setTrackWidth(rect.width);
      if (activeIdx >= 0 && count > 0 && rect.width > 0) {
        stopLensAnimation();
        lensX.set((rect.width / count) * activeIdx);
        hasMeasuredRef.current = true;
      }
    };

    updateWidth();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, [count]);

  // Synchronize lens position whenever active route index changes outside active scrubbing.
  useEffect(() => {
    if (isScrubbing) return;
    if (activeIdx >= 0 && activeIdx < count) {
      moveLensToIndex(activeIdx, !hasMeasuredRef.current);
      hasMeasuredRef.current = true;
    }
  }, [activeIdx, count, isScrubbing, moveLensToIndex]);

  // Clean up any timers, animations, and parent scrub flag on unmount.
  useEffect(() => {
    return () => {
      stopLensAnimation();
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
      onScrubStateChange?.(false);
    };
  }, [onScrubStateChange, stopLensAnimation]);

  const resetPointerState = useCallback(
    (element: HTMLElement | null, pointerId: number | null) => {
      activePointerId.current = null;
      gestureDecision.current = 'undecided';
      nearestIndexRef.current = null;
      setIsScrubbing(false);
      setScrubNearestIdx(null);
      onScrubStateChange?.(false);

      if (element && pointerId !== null) {
        try {
          if (element.hasPointerCapture(pointerId)) {
            element.releasePointerCapture(pointerId);
          }
        } catch {
          // Ignore release errors on unsupported browsers.
        }
      }
    },
    [onScrubStateChange]
  );

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (count === 0) return;

    const trackEl = innerTrackRef.current;
    if (trackEl) {
      const rect = trackEl.getBoundingClientRect();
      trackMetricsRef.current = { left: rect.left, width: rect.width };
      if (rect.width !== trackWidth) {
        setTrackWidth(rect.width);
      }
    }

    activePointerId.current = event.pointerId;
    pointerStartX.current = event.clientX;
    pointerStartY.current = event.clientY;
    gestureDecision.current = 'undecided';
    suppressClickRef.current = false;
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (activePointerId.current !== event.pointerId) return;

    if (gestureDecision.current === 'undecided') {
      const dx = event.clientX - pointerStartX.current;
      const dy = event.clientY - pointerStartY.current;
      const decision = classifyPointerGesture(dx, dy);

      if (decision === 'vertical-scroll') {
        // Yield cleanly to browser vertical page scroll without capturing pointer.
        activePointerId.current = null;
        gestureDecision.current = 'vertical-scroll';
        return;
      }

      if (decision === 'horizontal-scrub') {
        gestureDecision.current = 'horizontal-scrub';
        stopLensAnimation();
        setIsScrubbing(true);
        onScrubStateChange?.(true);

        const trackEl = innerTrackRef.current;
        if (trackEl) {
          const rect = trackEl.getBoundingClientRect();
          trackMetricsRef.current = { left: rect.left, width: rect.width };
        }

        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Ignore capture errors on unsupported browsers.
        }
      } else {
        return;
      }
    }

    if (gestureDecision.current === 'horizontal-scrub') {
      const { left, width } = trackMetricsRef.current;
      const { clampedX, nearestIndex } = computeContinuousScrubPosition(
        event.clientX,
        left,
        width,
        count
      );

      // Update pixel offset via MotionValue directly — zero React re-renders per pixel.
      lensX.set(clampedX);

      if (nearestIndexRef.current !== nearestIndex) {
        if (nearestIndexRef.current !== null) {
          triggerOptionalHapticTick(prefersReducedMotion);
        }
        nearestIndexRef.current = nearestIndex;
        setScrubNearestIdx(nearestIndex);
      }
    }
  };

  const finishGesture = (
    event: PointerEvent<HTMLElement>,
    commit: boolean
  ) => {
    if (activePointerId.current !== event.pointerId) return;

    const wasScrubbing = gestureDecision.current === 'horizontal-scrub';
    const capturedTargetIdx = nearestIndexRef.current;

    resetPointerState(event.currentTarget, event.pointerId);

    if (!wasScrubbing) return;

    // Prevent trailing synthetic click after a horizontal scrub gesture.
    suppressClickRef.current = true;
    if (suppressTimerRef.current !== null) {
      window.clearTimeout(suppressTimerRef.current);
    }
    suppressTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
      suppressTimerRef.current = null;
    }, 100);

    if (commit) {
      const { left, width } = trackMetricsRef.current;
      const targetIdx =
        capturedTargetIdx !== null
          ? capturedTargetIdx
          : computeContinuousScrubPosition(event.clientX, left, width, count)
              .nearestIndex;

      moveLensToIndex(targetIdx, false);
      if (targetIdx !== activeIdx) {
        items[targetIdx]?.onSelect();
      }
    } else if (activeIdx >= 0) {
      // Pointer cancelled: smoothly restore original active destination without navigating.
      moveLensToIndex(activeIdx, false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (count <= 1) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      const next = (idx + 1) % count;
      buttonRefs.current[next]?.focus();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev = (idx - 1 + count) % count;
      buttonRefs.current[prev]?.focus();
    }
  };

  const isBottom = variant === 'bottom-dock';
  const focusTargetIndex = activeIdx >= 0 ? activeIdx : 0;

  return (
    <nav
      id={id}
      aria-label={ariaLabel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishGesture(e, true)}
      onPointerCancel={(e) => finishGesture(e, false)}
      style={{ touchAction: 'pan-y' }}
      className={`relative select-none rounded-full overflow-hidden ${
        isBottom
          ? 'glass-deep h-[64px] min-[375px]:h-[66px] md:h-[68px] p-[5px] min-[375px]:p-[6px]'
          : 'glass-frosted h-[46px] p-1'
      } ${className}`}
    >
      {/* Delicate top aurora specular rim */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-5 top-0 h-px opacity-85"
        style={{
          background:
            'linear-gradient(90deg, transparent 5%, rgba(168, 85, 247, 0.62) 28%, rgba(59, 130, 246, 0.8) 52%, rgba(34, 211, 238, 0.62) 78%, transparent 95%)',
        }}
      />

      {/* Subtle bottom optical rim for layered glass depth */}
      {isBottom && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 bottom-0 h-px bg-slate-900/[0.06] dark:bg-white/[0.1]"
        />
      )}

      {/* Inner equal-width track so continuous pixel lens aligns mathematically */}
      <div
        ref={innerTrackRef}
        className="relative grid h-full w-full items-center"
        style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
      >
        {/* Continuous Refractive Liquid Glass Lens (hidden on unmatched 404 routes) */}
        {hasActiveLens && (
          <motion.div
            aria-hidden="true"
            layoutId={!isScrubbing ? lensLayoutId : undefined}
            animate={
              prefersReducedMotion
                ? { scaleX: 1, scaleY: 1 }
                : {
                    scaleX: isScrubbing ? 1.07 : 1,
                    scaleY: isScrubbing ? 1.05 : 1,
                  }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.08 }
                : { type: 'spring', stiffness: 420, damping: 32 }
            }
            style={{
              x: lensX,
              width: slotWidth > 0 ? `${slotWidth}px` : `${100 / count}%`,
              borderRadius: 9999,
            }}
            className="pointer-events-none absolute inset-y-0 left-0 rounded-full glass-lens will-change-transform overflow-hidden"
          >
            {/* Internal top crystal highlight inside the floating lens */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-2.5 top-0 h-px bg-white/80 dark:bg-white/45"
            />
          </motion.div>
        )}

        {items.map((item, idx) => {
          const Icon = item.icon;
          const isHighlighted = idx === visualIndex;

          return (
            <button
              key={item.id}
              ref={(node) => {
                buttonRefs.current[idx] = node;
                if (activeButtonRef && idx === focusTargetIndex) {
                  activeButtonRef.current = node;
                }
              }}
              type="button"
              onClick={() => {
                if (!suppressClickRef.current) {
                  item.onSelect();
                }
              }}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              aria-current={item.active ? 'page' : undefined}
              className={`relative z-10 h-full w-full min-w-0 rounded-full flex items-center justify-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                isBottom
                  ? 'flex-col gap-1 px-0.5 min-[375px]:px-1'
                  : 'flex-row gap-1.5 px-3 text-xs'
              } ${
                isHighlighted
                  ? 'text-[#0A1124] dark:text-white font-semibold'
                  : 'text-slate-600 dark:text-slate-300/90 hover:text-[#0A1124] dark:hover:text-white font-medium'
              }`}
            >
              {Icon && (
                <Icon
                  strokeWidth={isHighlighted ? 2.2 : 1.85}
                  className={`${
                    isBottom
                      ? 'w-[18px] h-[18px] min-[360px]:w-[19px] min-[360px]:h-[19px] min-[375px]:w-[20px] min-[375px]:h-[20px]'
                      : 'w-3.5 h-3.5'
                  } shrink-0 transition-[transform,color] duration-150 ${
                    isHighlighted
                      ? 'text-[#2563EB] dark:text-[#38BDF8]'
                      : ''
                  } ${
                    isHighlighted && isScrubbing && !prefersReducedMotion
                      ? 'scale-[1.12]'
                      : ''
                  }`}
                  aria-hidden="true"
                />
              )}
              <span
                className={`${
                  isBottom
                    ? 'text-[9.5px] min-[360px]:text-[10px] min-[375px]:text-[10.5px] md:text-[11px] leading-none tracking-[-0.015em] min-[375px]:tracking-[0.005em]'
                    : 'text-xs leading-none'
                } max-w-full whitespace-nowrap truncate`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
