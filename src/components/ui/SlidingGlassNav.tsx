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
  /** When true, omits the outer glass capsule so parent morphing shell provides a single backdrop-filter layer */
  bare?: boolean;
  /** When true, disables pointer/keyboard focus and freezes ResizeObserver updates while collapsed */
  inactive?: boolean;
  /** Keeps the inner track at its expanded pixel width while the parent capsule collapses */
  lockedWidth?: number;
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
  stiffness: 460,
  damping: 36,
  mass: 0.78,
} as const;

const SCRUB_AXIS_THRESHOLD_PX = 9;
const SCRUB_AXIS_RATIO = 1.15;
const LIQUID_DRAG_START_PX = 6;
const EDGE_RUBBER_BAND_FACTOR = 0.16;
const DROPLET_MAX_PULL_X_PX = 32;
const VERTICAL_CANCEL_PX = 22;
const VERTICAL_CANCEL_RATIO = 1.65;

/**
 * Nonlinear surface-tension rubber-band curve:
 * stretches smoothly up to `maxPull` without ever collapsing or clipping abruptly.
 */
function dampLiquidPull(overshoot: number, maxPull: number): number {
  if (overshoot === 0) return 0;
  const sign = overshoot > 0 ? 1 : -1;
  return sign * maxPull * (1 - Math.exp(-Math.abs(overshoot) / (maxPull * 1.15)));
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Pure helper: disambiguates vertical page scrolling from horizontal dock scrubbing
 * so vertical swipes starting on the dock never fight native page scrolling.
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
 * Pure helper: computes the initial finger offset relative to the currently
 * active lens center when a drag begins on the dock track.
 * - Touching inside the active slot preserves exact finger offset (0px jump).
 * - Touching another slot and dragging horizontally returns a bounded catch-up offset
 *   that decays smoothly over the first slot of travel so the lens glides instead of teleporting.
 */
export function computeDragGrabOffset(
  startClientX: number,
  trackLeft: number,
  trackWidth: number,
  count: number,
  activeIndex: number
): number {
  if (count <= 0 || trackWidth <= 0 || activeIndex < 0 || activeIndex >= count) {
    return 0;
  }
  const slotWidth = trackWidth / count;
  const activeSlotLeft = trackLeft + activeIndex * slotWidth;
  const activeSlotRight = activeSlotLeft + slotWidth;
  const activeCenter = activeSlotLeft + slotWidth / 2;
  const rawOffset = startClientX - activeCenter;

  if (startClientX >= activeSlotLeft && startClientX <= activeSlotRight) {
    const maxOffset = slotWidth * 0.48;
    return Math.max(-maxOffset, Math.min(maxOffset, rawOffset));
  }

  // Starting a drag outside the active slot still blends smoothly from the active
  // lens toward the finger rather than snapping abruptly across multiple tabs.
  return Math.max(-trackWidth * 0.75, Math.min(trackWidth * 0.75, rawOffset));
}

/**
 * Pure helper: converts a pointer clientX into a continuous pixel lens offset
 * derived strictly from the measured track geometry, with smooth grab-offset decay,
 * gentle outer-edge rubber-banding, and exact nearest-tab resolution.
 */
export function computeContinuousScrubPosition(
  clientX: number,
  trackLeft: number,
  trackWidth: number,
  count: number,
  grabOffset = 0,
  totalDx = 0
): { clampedX: number; nearestIndex: number; floatIndex: number } {
  if (count <= 0 || trackWidth <= 0) {
    return { clampedX: 0, nearestIndex: 0, floatIndex: 0 };
  }

  const slotWidth = trackWidth / count;
  const maxX = Math.max(0, trackWidth - slotWidth);

  // Decay any initial grab offset smoothly over the first ~1 slot of travel
  // so there is zero jump at drag start and exact 1:1 finger-centering as you glide.
  const decayDistance = Math.max(slotWidth * 0.9, 1);
  const decay = Math.max(0, 1 - Math.abs(totalDx) / decayDistance);
  const effectiveGrabOffset = grabOffset * decay;

  const rawX = clientX - trackLeft - slotWidth / 2 - effectiveGrabOffset;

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

const ACTIVE_ICON_ACCENTS: Record<string, string> = {
  home: 'text-[#5B21B6] dark:text-[#DDD6FE]',
  studio: 'text-[#0F766E] dark:text-[#5EEAD4]',
  spaces: 'text-[#0F766E] dark:text-[#5EEAD4]',
  discover: 'text-[#B45309] dark:text-[#FCD34D]',
  'how-to': 'text-[#15803D] dark:text-[#86EFAC]',
  tech: 'text-[#C23B2B] dark:text-[#FCA5A5]',
  explainers: 'text-[#3730A3] dark:text-[#C7D2FE]',
  more: 'text-[#3730A3] dark:text-[#C7D2FE]',
};

/**
 * Click + Continuous Drag-to-Scrub Liquid Glass Navigation Bar
 * - Active destination is strictly derived from React Router via `items[i].active`.
 * - Uses a single measured inner track coordinate system (`ResizeObserver` + `orientationchange`).
 * - Attaches window-level pointer tracking during active drags so sliding from Home to More
 *   tracks full length smoothly even if the finger drifts outside the capsule or iframe capture fails.
 * - Preserves instant taps, full keyboard navigation, and zero competing ripple bubbles.
 */
export function SlidingGlassNav({
  items,
  ariaLabel,
  id,
  variant = 'bottom-dock',
  className = '',
  bare = false,
  inactive = false,
  lockedWidth,
  onScrubStateChange,
  activeButtonRef,
}: SlidingGlassNavProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const isBottom = variant === 'bottom-dock';
  const navRef = useRef<HTMLElement | null>(null);
  const innerTrackRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const count = items.length;
  const activeIdx = items.findIndex((item) => item.active);

  const itemsRef = useRef<SlidingNavItem[]>(items);
  itemsRef.current = items;
  const activeIdxRef = useRef<number>(activeIdx);
  activeIdxRef.current = activeIdx;
  const countRef = useRef<number>(count);
  countRef.current = count;
  const prefersReducedMotionRef = useRef<boolean>(prefersReducedMotion);
  prefersReducedMotionRef.current = prefersReducedMotion;
  const inactiveRef = useRef<boolean>(inactive);
  inactiveRef.current = inactive;

  const activePointerId = useRef<number | null>(null);
  const pointerStartX = useRef<number>(0);
  const pointerStartY = useRef<number>(0);
  const grabOffsetRef = useRef<number>(0);
  const gestureDecision = useRef<GestureAxisDecision>('undecided');
  const isScrubbingRef = useRef<boolean>(false);
  const trackMetricsRef = useRef<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });
  const suppressClickRef = useRef<boolean>(false);
  const suppressTimerRef = useRef<number | null>(null);
  const nearestIndexRef = useRef<number | null>(null);
  const animationRef = useRef<ReturnType<typeof animate> | null>(null);
  const hasMeasuredRef = useRef<boolean>(false);
  const pendingNavIdxRef = useRef<number | null>(null);
  const windowCleanupRef = useRef<(() => void) | null>(null);

  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubNearestIdx, setScrubNearestIdx] = useState<number | null>(null);
  const [trackWidth, setTrackWidth] = useState<number>(0);
  const [isLensReady, setIsLensReady] = useState<boolean>(false);
  const [bounceState, setBounceState] = useState<{ idx: number; seq: number } | null>(null);

  const lensX = useMotionValue(0);
  const lensY = useMotionValue(0);
  const pulseScaleX = useMotionValue(1);
  const pulseScaleY = useMotionValue(1);
  const dropSkewX = useMotionValue(0);
  const dropSkewY = useMotionValue(0);
  const dropRadius = useMotionValue('9999px');
  const yAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const scaleXAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const scaleYAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const skewXAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const skewYAnimRef = useRef<ReturnType<typeof animate> | null>(null);
  const lastDragXRef = useRef<number>(0);

  const visualIndex =
    isScrubbing && scrubNearestIdx !== null ? scrubNearestIdx : activeIdx;
  const hasActiveLens =
    count > 0 && (isScrubbing || (activeIdx >= 0 && activeIdx < count));
  const slotWidth = count > 0 && trackWidth > 0 ? trackWidth / count : 0;

  const stopLensAnimation = useCallback(() => {
    animationRef.current?.stop();
    animationRef.current = null;
    yAnimRef.current?.stop();
    yAnimRef.current = null;
    scaleXAnimRef.current?.stop();
    scaleXAnimRef.current = null;
    scaleYAnimRef.current?.stop();
    scaleYAnimRef.current = null;
    skewXAnimRef.current?.stop();
    skewXAnimRef.current = null;
    skewYAnimRef.current?.stop();
    skewYAnimRef.current = null;
  }, []);

  const measureTrack = useCallback((): { left: number; width: number } => {
    const el = innerTrackRef.current;
    if (!el) return trackMetricsRef.current;
    const rect = el.getBoundingClientRect();
    const next = { left: rect.left, width: rect.width };
    trackMetricsRef.current = next;
    return next;
  }, []);

  const moveLensToIndex = useCallback(
    (targetIdx: number, immediate: boolean) => {
      const currentCount = countRef.current;
      if (currentCount <= 0 || targetIdx < 0 || targetIdx >= currentCount) return;
      const { width } = measureTrack();
      const effectiveWidth = width > 0 ? width : trackWidth;
      if (effectiveWidth <= 0) return;

      const slotW = effectiveWidth / currentCount;
      const targetX = slotW * targetIdx;
      const currentX = lensX.get();
      const jumpSlots = Math.abs(targetX - currentX) / Math.max(slotW, 1);

      stopLensAnimation();

      if (immediate || prefersReducedMotionRef.current) {
        lensX.set(targetX);
        lensY.set(0);
        pulseScaleX.set(1);
        pulseScaleY.set(1);
        dropSkewX.set(0);
        dropSkewY.set(0);
        dropRadius.set('9999px');
      } else {
        // Juicy water-droplet spring snap-back (slight organic wobble on settle)
        animationRef.current = animate(lensX, targetX, {
          type: 'spring',
          stiffness: 350,
          damping: 22,
          mass: 0.78,
        });
        yAnimRef.current = animate(lensY, 0, {
          type: 'spring',
          stiffness: 320,
          damping: 19,
          mass: 0.76,
        });
        skewXAnimRef.current = animate(dropSkewX, 0, {
          type: 'spring',
          stiffness: 340,
          damping: 20,
        });
        skewYAnimRef.current = animate(dropSkewY, 0, {
          type: 'spring',
          stiffness: 340,
          damping: 20,
        });
        dropRadius.set('9999px');

        // Volume-preserving liquid droplet bulge (NEVER shrinks below 1.0 when released or jumping)
        const peakX = jumpSlots > 0.25 ? Math.min(1.18, 1 + jumpSlots * 0.042) : 1.07;
        const peakY = jumpSlots > 0.25 ? Math.min(1.06, 1 + jumpSlots * 0.012) : 1.05;
        scaleXAnimRef.current = animate(pulseScaleX, [pulseScaleX.get(), peakX, 0.99, 1], {
          duration: 0.5,
          times: [0, 0.3, 0.7, 1],
          ease: [0.22, 1, 0.36, 1],
        });
        scaleYAnimRef.current = animate(pulseScaleY, [pulseScaleY.get(), 0.99, peakY, 1], {
          duration: 0.5,
          times: [0, 0.3, 0.7, 1],
          ease: [0.22, 1, 0.36, 1],
        });
      }
      setIsLensReady(true);
    },
    [
      dropRadius,
      dropSkewX,
      dropSkewY,
      lensX,
      lensY,
      measureTrack,
      pulseScaleX,
      pulseScaleY,
      stopLensAnimation,
      trackWidth,
    ]
  );

  const detachWindowListeners = useCallback(() => {
    if (windowCleanupRef.current) {
      windowCleanupRef.current();
      windowCleanupRef.current = null;
    }
  }, []);

  // Measure inner track via ResizeObserver + viewport resize/orientationchange using fresh activeIdxRef.
  useIsomorphicLayoutEffect(() => {
    const el = innerTrackRef.current;
    if (!el) return;

    const syncGeometry = () => {
      if (inactiveRef.current) return;
      const rect = el.getBoundingClientRect();
      const effectiveW =
        typeof lockedWidth === 'number' && lockedWidth > 0 ? lockedWidth : rect.width;
      if (effectiveW <= 0) return;

      trackMetricsRef.current = { left: rect.left, width: effectiveW };
      setTrackWidth(effectiveW);

      // Never overwrite lensX mid-scrub or while a click-initiated spring is flying.
      const currentActive = activeIdxRef.current;
      if (
        !isScrubbingRef.current &&
        pendingNavIdxRef.current === null &&
        currentActive >= 0 &&
        count > 0
      ) {
        stopLensAnimation();
        lensX.set((effectiveW / count) * currentActive);
        hasMeasuredRef.current = true;
        setIsLensReady(true);
      }
    };

    syncGeometry();

    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncGeometry) : null;
    observer?.observe(el);

    window.addEventListener('resize', syncGeometry, { passive: true });
    window.addEventListener('orientationchange', syncGeometry, { passive: true });

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', syncGeometry);
      window.removeEventListener('orientationchange', syncGeometry);
    };
  }, [count, lensX, lockedWidth, stopLensAnimation]);

  // Keep lockedWidth synchronized immediately when parent container measures/resizes.
  useEffect(() => {
    if (inactive) {
      if (activePointerId.current !== null) {
        detachWindowListeners();
        activePointerId.current = null;
        isScrubbingRef.current = false;
        setIsScrubbing(false);
        setScrubNearestIdx(null);
        onScrubStateChange?.(false);
      }
      return;
    }
    if (typeof lockedWidth === 'number' && lockedWidth > 0) {
      const el = innerTrackRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        trackMetricsRef.current = { left: rect.left, width: lockedWidth };
      }
      setTrackWidth(lockedWidth);
      if (!isScrubbingRef.current && activeIdxRef.current >= 0 && count > 0) {
        stopLensAnimation();
        lensX.set((lockedWidth / count) * activeIdxRef.current);
        hasMeasuredRef.current = true;
        setIsLensReady(true);
      }
    }
  }, [count, detachWindowListeners, inactive, lensX, lockedWidth, onScrubStateChange, stopLensAnimation]);

  // Synchronize lens position whenever router active index changes outside active scrubbing.
  useEffect(() => {
    if (isScrubbingRef.current) return;
    if (pendingNavIdxRef.current !== null && activeIdx === pendingNavIdxRef.current) {
      pendingNavIdxRef.current = null;
      hasMeasuredRef.current = true;
      setIsLensReady(true);
      return;
    }
    pendingNavIdxRef.current = null;
    if (activeIdx >= 0 && activeIdx < count) {
      moveLensToIndex(activeIdx, !hasMeasuredRef.current);
      hasMeasuredRef.current = true;
    }
  }, [activeIdx, count, moveLensToIndex]);

  // Clean up timers, window listeners, animations, and parent scrub flag on unmount.
  useEffect(() => {
    return () => {
      detachWindowListeners();
      stopLensAnimation();
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
      onScrubStateChange?.(false);
    };
  }, [detachWindowListeners, onScrubStateChange, stopLensAnimation]);

  const resetPointerState = useCallback(
    (pointerId: number | null) => {
      detachWindowListeners();
      activePointerId.current = null;
      gestureDecision.current = 'undecided';
      grabOffsetRef.current = 0;
      nearestIndexRef.current = null;
      isScrubbingRef.current = false;
      setIsScrubbing(false);
      setScrubNearestIdx(null);
      onScrubStateChange?.(false);

      const navEl = navRef.current;
      if (navEl && pointerId !== null) {
        try {
          if (navEl.hasPointerCapture(pointerId)) {
            navEl.releasePointerCapture(pointerId);
          }
        } catch {
          // Ignore release errors on unsupported browsers.
        }
      }
    },
    [detachWindowListeners, onScrubStateChange]
  );

  const processPointerMove = useCallback(
    (clientX: number, clientY: number, pointerId: number) => {
      if (activePointerId.current !== pointerId) return;

      const dx = clientX - pointerStartX.current;
      const dy = clientY - pointerStartY.current;
      const currentCount = countRef.current;

      if (gestureDecision.current === 'undecided') {
        let decision: GestureAxisDecision;
        if (isBottom) {
          // Strictly horizontal slide: yield cleanly when the user swipes vertically to scroll.
          const absX = Math.abs(dx);
          const absY = Math.abs(dy);
          if (absY >= VERTICAL_CANCEL_PX && absY > absX * VERTICAL_CANCEL_RATIO) {
            decision = 'vertical-scroll';
          } else if (absX >= LIQUID_DRAG_START_PX) {
            decision = 'horizontal-scrub';
          } else {
            decision = 'undecided';
          }
        } else {
          decision = classifyPointerGesture(dx, dy);
        }

        if (decision === 'vertical-scroll') {
          resetPointerState(pointerId);
          return;
        }

        if (decision === 'horizontal-scrub') {
          gestureDecision.current = 'horizontal-scrub';
          isScrubbingRef.current = true;
          pendingNavIdxRef.current = null;
          lastDragXRef.current = clientX;
          stopLensAnimation();
          setIsScrubbing(true);
          setIsLensReady(true);
          onScrubStateChange?.(true);

          const { left, width } = measureTrack();
          grabOffsetRef.current = computeDragGrabOffset(
            pointerStartX.current,
            left,
            width,
            currentCount,
            activeIdxRef.current
          );

          try {
            navRef.current?.setPointerCapture(pointerId);
          } catch {
            // Window listeners still guarantee full-length tracking when capture is unavailable.
          }
        } else {
          return;
        }
      }

      if (gestureDecision.current === 'horizontal-scrub') {
        const { left, width } = trackMetricsRef.current;
        const slotW = currentCount > 0 ? width / currentCount : 0;
        const maxX = Math.max(0, width - slotW);

        // Compute raw X with smooth initial grab-offset decay
        const decayDistance = Math.max(slotW * 0.9, 1);
        const decay = Math.max(0, 1 - Math.abs(dx) / decayDistance);
        const effectiveGrabOffset = grabOffsetRef.current * decay;
        const rawX = clientX - left - slotW / 2 - effectiveGrabOffset;

        // Horizontal pull: 1:1 across track, nonlinear elastic water-droplet pull beyond edges
        let overshootX = 0;
        let nextX = rawX;
        if (rawX < 0) {
          overshootX = rawX;
          nextX = dampLiquidPull(overshootX, DROPLET_MAX_PULL_X_PX);
        } else if (rawX > maxX) {
          overshootX = rawX - maxX;
          nextX = maxX + dampLiquidPull(overshootX, DROPLET_MAX_PULL_X_PX);
        }

        // Horizontal slide only — vertical axis stays strictly locked at 0
        const nextY = 0;
        const edgeRatioX = Math.min(1, Math.abs(overshootX) / 90);

        // Water droplet stays perfectly rounded and full-size (never shrinks or turns boxy at corners)
        const targetScaleX = 1.05 + edgeRatioX * 0.16;
        const targetScaleY = 1.03 + edgeRatioX * 0.04;

        lensX.set(nextX);
        lensY.set(nextY);
        pulseScaleX.set(targetScaleX);
        pulseScaleY.set(targetScaleY);
        dropSkewX.set(0);
        dropSkewY.set(0);
        dropRadius.set('9999px');

        const boundedForIndex = Math.min(maxX, Math.max(0, rawX));
        const nearestIndex = Math.min(
          currentCount - 1,
          Math.max(0, Math.round(boundedForIndex / Math.max(slotW, 1)))
        );

        if (nearestIndexRef.current !== nearestIndex) {
          if (nearestIndexRef.current !== null) {
            triggerOptionalHapticTick(prefersReducedMotionRef.current);
          }
          nearestIndexRef.current = nearestIndex;
          setScrubNearestIdx(nearestIndex);
        }
      }
    },
    [
      dropRadius,
      dropSkewX,
      dropSkewY,
      isBottom,
      lensX,
      lensY,
      measureTrack,
      onScrubStateChange,
      pulseScaleX,
      pulseScaleY,
      resetPointerState,
      stopLensAnimation,
    ]
  );

  const finishGesture = useCallback(
    (clientX: number, pointerId: number, commit: boolean) => {
      if (activePointerId.current !== pointerId) return;

      const wasScrubbing = gestureDecision.current === 'horizontal-scrub';
      const currentActive = activeIdxRef.current;
      const currentCount = countRef.current;

      resetPointerState(pointerId);

      if (!wasScrubbing) return;

      // Prevent trailing synthetic click after a completed horizontal drag gesture.
      suppressClickRef.current = true;
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
      suppressTimerRef.current = window.setTimeout(() => {
        suppressClickRef.current = false;
        suppressTimerRef.current = null;
      }, 260);

      if (commit) {
        // Snap directly to the exact tab physically under the user's finger on release
        // so dragging Home -> More always lands cleanly on More with zero pull-back.
        const measured = measureTrack();
        const effectiveWidth =
          measured.width > 0 ? measured.width : trackMetricsRef.current.width;
        const effectiveLeft =
          measured.width > 0 ? measured.left : trackMetricsRef.current.left;

        const slotW = currentCount > 0 ? effectiveWidth / currentCount : 0;
        const nearestIndex =
          effectiveWidth > 0 && currentCount > 0 && slotW > 0
            ? Math.max(
                0,
                Math.min(
                  currentCount - 1,
                  Math.round((clientX - effectiveLeft - slotW / 2) / slotW)
                )
              )
            : Math.max(0, currentActive);

        pendingNavIdxRef.current = nearestIndex !== currentActive ? nearestIndex : null;
        moveLensToIndex(nearestIndex, false);
        if (nearestIndex !== currentActive) {
          itemsRef.current[nearestIndex]?.onSelect();
        }
      } else if (currentActive >= 0) {
        pendingNavIdxRef.current = null;
        moveLensToIndex(currentActive, false);
      }
    },
    [measureTrack, moveLensToIndex, resetPointerState]
  );

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    if (inactiveRef.current) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (count === 0) return;

    detachWindowListeners();

    const { left, width } = measureTrack();
    if (width > 0 && width !== trackWidth) {
      setTrackWidth(width);
    }

    const pointerId = event.pointerId;
    activePointerId.current = pointerId;
    pointerStartX.current = event.clientX;
    pointerStartY.current = event.clientY;
    grabOffsetRef.current = computeDragGrabOffset(
      event.clientX,
      left,
      width,
      count,
      activeIdxRef.current
    );
    gestureDecision.current = 'undecided';
    suppressClickRef.current = false;

    // Attach window-level listeners so fast/long drags from Home all the way to More
    // never stop midway if the finger drifts slightly outside the 64px capsule.
    const onWinMove = (e: globalThis.PointerEvent) => {
      processPointerMove(e.clientX, e.clientY, e.pointerId);
    };
    const onWinUp = (e: globalThis.PointerEvent) => {
      finishGesture(e.clientX, e.pointerId, true);
    };
    const onWinCancel = (e: globalThis.PointerEvent) => {
      finishGesture(e.clientX, e.pointerId, false);
    };

    window.addEventListener('pointermove', onWinMove, { passive: true });
    window.addEventListener('pointerup', onWinUp, { passive: true });
    window.addEventListener('pointercancel', onWinCancel, { passive: true });

    windowCleanupRef.current = () => {
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', onWinUp);
      window.removeEventListener('pointercancel', onWinCancel);
    };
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
    } else if (event.key === 'Home') {
      event.preventDefault();
      buttonRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      buttonRefs.current[count - 1]?.focus();
    }
  };

  const focusTargetIndex = activeIdx >= 0 ? activeIdx : 0;
  const showLens = hasActiveLens && isLensReady && slotWidth > 0;

  return (
    <nav
      ref={navRef}
      id={id}
      data-no-ripple="true"
      aria-label={ariaLabel}
      aria-hidden={inactive || undefined}
      onPointerDown={handlePointerDown}
      style={{
        touchAction: isBottom ? 'none' : 'pan-y',
        WebkitTouchCallout: 'none',
        WebkitUserSelect: 'none',
      }}
      className={`relative select-none rounded-full overflow-visible ${
        bare
          ? 'h-full w-full p-[4px] min-[375px]:p-[5px]'
          : isBottom
            ? 'glass-dock-shell h-[58px] min-[375px]:h-[62px] md:h-[64px] p-[4px] min-[375px]:p-[5px]'
            : 'glass-frosted h-[46px] p-1'
      } ${className}`}
    >
      {/* Clean Apple crystal top specular rim (omitted when parent shell already renders it) */}
      {!bare && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 h-px opacity-90"
          style={{
            background:
              'linear-gradient(90deg, transparent 5%, rgba(255, 255, 255, 0.92) 50%, transparent 95%)',
          }}
        />
      )}

      {/* Inner equal-width track: single consistent coordinate system for continuous pixel lens */}
      <div
        ref={innerTrackRef}
        className="relative grid h-full items-center"
        style={{
          gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
          width:
            typeof lockedWidth === 'number' && lockedWidth > 0
              ? `${lockedWidth}px`
              : '100%',
        }}
      >
        {/* Continuous 2D Real Water Droplet Selection Bubble */}
        {hasActiveLens && (
          <motion.div
            aria-hidden="true"
            initial={false}
            style={{
              x: lensX,
              scaleX: pulseScaleX,
              scaleY: pulseScaleY,
              width: slotWidth > 0 ? `${slotWidth}px` : `${100 / count}%`,
              transformOrigin: 'center center',
            }}
            animate={{ opacity: showLens ? 1 : 0 }}
            transition={{ opacity: { duration: prefersReducedMotion ? 0 : 0.14 } }}
            className="pointer-events-none absolute inset-y-[1px] left-0 z-20 will-change-transform rounded-full"
          >
            <motion.div
              style={{
                borderRadius: '9999px',
                boxShadow: isScrubbing
                  ? '0 12px 24px -8px rgba(14, 116, 144, 0.28), 0 4px 10px rgba(15, 23, 42, 0.12), inset 0 2px 5px rgba(255, 255, 255, 0.85), inset 0 -3px 8px rgba(56, 189, 248, 0.22), inset 0 0 0 1px rgba(255, 255, 255, 0.68)'
                  : '0 6px 14px -6px rgba(15, 23, 42, 0.16), inset 0 1.5px 4px rgba(255, 255, 255, 0.82), inset 0 -3px 8px rgba(56, 189, 248, 0.15), inset 0 0 0 1px rgba(255, 255, 255, 0.56)',
                background:
                  'radial-gradient(120% 105% at 32% 18%, rgba(255, 255, 255, 0.28) 0%, rgba(224, 242, 254, 0.12) 46%, rgba(56, 189, 248, 0.06) 74%, rgba(14, 165, 233, 0.17) 100%)',
              }}
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: isScrubbing ? 0.98 : 0.94 }
              }
              transition={{ duration: 0.18 }}
              className="relative h-full w-full rounded-full overflow-hidden"
            >
              {/* Curved water meniscus top specular sheen */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-[12%] right-[12%] top-[3px] h-[38%] rounded-full"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0.14) 72%, rgba(255,255,255,0) 100%)',
                }}
              />
              {/* Tiny sharp curved glass window glint (top-left) */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-[16%] top-[18%] w-[18%] h-[14%] rounded-full -rotate-[18deg]"
                style={{
                  background: 'rgba(255,255,255,0.88)',
                  filter: 'blur(0.4px)',
                }}
              />
              {/* Bottom caustic light bounce inside water droplet */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-[20%] right-[20%] bottom-[2px] h-[22%] rounded-full"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 100%, rgba(186, 230, 253, 0.65) 0%, rgba(255,255,255,0) 75%)',
                }}
              />
            </motion.div>
          </motion.div>
        )}

        {items.map((item, idx) => {
          const Icon = item.icon;
          const isHighlighted = idx === visualIndex;
          const isBouncing = !prefersReducedMotion && bounceState?.idx === idx;
          const activeIconColor =
            ACTIVE_ICON_ACCENTS[item.id] ?? 'text-[#007AFF] dark:text-[#64D2FF]';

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
              tabIndex={inactive ? -1 : undefined}
              draggable={false}
              onClick={() => {
                if (!inactive && !suppressClickRef.current) {
                  setBounceState((prev) => ({ idx, seq: (prev?.seq ?? 0) + 1 }));
                  pendingNavIdxRef.current = idx;
                  moveLensToIndex(idx, false);
                  item.onSelect();
                }
              }}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              aria-current={item.active ? 'page' : undefined}
              className={`relative z-10 h-full w-full min-w-0 rounded-full flex items-center justify-center transition-colors duration-200 cursor-pointer active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] ${
                isBottom
                  ? 'flex-col gap-[3px] px-0.5 min-[375px]:px-1'
                  : 'flex-row gap-1.5 px-3 text-xs'
              } ${
                isHighlighted
                  ? 'text-[#0B1120] dark:text-white font-semibold'
                  : 'text-[#2C3547] dark:text-[#D1D9E6] hover:text-[#0B1120] dark:hover:text-white font-medium'
              }`}
            >
              {Icon && (
                <motion.span
                  key={isBouncing ? `bounce-${bounceState.seq}` : 'static'}
                  initial={false}
                  animate={
                    isBouncing
                      ? { scale: [1, 0.82, 1.15, 1] }
                      : isHighlighted && isScrubbing && !prefersReducedMotion
                        ? { scale: 1.12 }
                        : { scale: 1 }
                  }
                  transition={
                    isBouncing
                      ? { duration: 0.36, times: [0, 0.25, 0.62, 1], ease: [0.22, 1, 0.36, 1] }
                      : { type: 'spring', stiffness: 450, damping: 28 }
                  }
                  className="inline-flex items-center justify-center shrink-0"
                >
                  <Icon
                    strokeWidth={isHighlighted ? 2.2 : 1.8}
                    className={`${
                      isBottom
                        ? 'w-[18px] h-[18px] min-[360px]:w-[19px] min-[360px]:h-[19px] min-[375px]:w-[20px] min-[375px]:h-[20px]'
                        : 'w-3.5 h-3.5'
                    } transition-colors duration-200 ${
                      isHighlighted ? activeIconColor : ''
                    }`}
                    aria-hidden="true"
                  />
                </motion.span>
              )}
              <span
                className={`${
                  isBottom
                    ? 'text-[9.5px] min-[360px]:text-[10px] min-[375px]:text-[10.5px] md:text-[11px] leading-none tracking-[-0.015em] min-[375px]:tracking-[0.002em]'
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
