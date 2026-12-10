import { useEffect, useRef, useState } from 'react';

const NON_TEXT_INPUT_TYPES = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'range',
  'color',
  'file',
  'hidden',
  'image',
]);

export const KEYBOARD_OBSTRUCTION_CONFIG = {
  /** Minimum viewport shrinkage (px) to confirm a real soft keyboard vs browser URL bar (~56-80px) */
  SHOW_THRESHOLD_PX: 140,
  /** Hysteresis clear threshold (px) when dismissing the soft keyboard */
  CLEAR_THRESHOLD_PX: 100,
  /** Ignore pinch-zoomed visual viewports where height shrinks due to zoom rather than keyboard */
  MAX_UNZOOMED_SCALE: 1.05,
  /** Width delta (px) indicating an orientation change or split-screen resize */
  ORIENTATION_WIDTH_DELTA_PX: 40,
} as const;

export interface KeyboardObstructionMetrics {
  isTextInputFocused: boolean;
  modalOverlayOpen: boolean;
  windowInnerHeight: number;
  baselineViewportHeight: number;
  visualViewportHeight: number;
  visualViewportOffsetTop: number;
  visualViewportScale: number;
  wasObstructed: boolean;
}

export interface UseKeyboardObstructionOptions {
  /** Only attach listeners on mobile/tablet viewports (< 1024px) */
  enabled: boolean;
  /** True when UniversalSearchModal or SlideGlassDrawer is already open above the dock */
  modalOverlayOpen: boolean;
}

/**
 * Pure helper: determines whether a DOM element accepts soft-keyboard text entry.
 */
export function isTextEntryElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName.toUpperCase();
  if (tag === 'TEXTAREA') return true;
  if (el.getAttribute('contenteditable') === 'true') return true;
  if (typeof HTMLElement !== 'undefined' && el instanceof HTMLElement && el.isContentEditable) {
    return true;
  }
  if (tag === 'INPUT') {
    const type = (el.getAttribute('type') ?? 'text').toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(type);
  }
  return false;
}

/**
 * Pure helper: determines whether an on-screen soft keyboard is genuinely obstructing
 * the viewport.
 * - Never triggers solely from input focus (hardware keyboards produce ~0px occlusion).
 * - Accounts for both `resizes-visual` (iOS Safari) and `resizes-content` (Android Chrome)
 *   as well as `visualViewport.offsetTop` and pinch-zoom scale.
 * - Yields immediately when a full-screen modal overlay is open or focus leaves text input.
 */
export function evaluateKeyboardObstruction(
  metrics: KeyboardObstructionMetrics
): boolean {
  const {
    SHOW_THRESHOLD_PX,
    CLEAR_THRESHOLD_PX,
    MAX_UNZOOMED_SCALE,
  } = KEYBOARD_OBSTRUCTION_CONFIG;

  if (metrics.modalOverlayOpen || !metrics.isTextInputFocused) {
    return false;
  }

  // Pinch-zoom shrinks visualViewport.height without a soft keyboard; do not misclassify.
  if (
    Number.isFinite(metrics.visualViewportScale) &&
    metrics.visualViewportScale > MAX_UNZOOMED_SCALE
  ) {
    return false;
  }

  const effectiveBottom =
    metrics.visualViewportHeight + Math.max(0, metrics.visualViewportOffsetTop);
  const dropFromWindow = Math.max(0, metrics.windowInnerHeight - effectiveBottom);
  const dropFromBaseline = Math.max(
    0,
    metrics.baselineViewportHeight - metrics.visualViewportHeight
  );
  const occludedPx = Math.max(dropFromWindow, dropFromBaseline);

  const threshold = metrics.wasObstructed
    ? CLEAR_THRESHOLD_PX
    : SHOW_THRESHOLD_PX;

  return occludedPx >= threshold;
}

/**
 * Obstruction-verified soft-keyboard detector for the floating mobile dock.
 * Keeps the dock visible with hardware keyboards and non-text controls, restores
 * cleanly when the keyboard closes, and attaches zero listeners on desktop.
 */
export function useKeyboardObstruction({
  enabled,
  modalOverlayOpen,
}: UseKeyboardObstructionOptions): boolean {
  const [isObstructed, setIsObstructed] = useState(false);
  const isObstructedRef = useRef(false);
  const baselineWidthRef = useRef<number>(
    typeof window !== 'undefined' ? window.innerWidth : 0
  );
  const baselineHeightRef = useRef<number>(
    typeof window !== 'undefined' ? window.innerHeight : 0
  );

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      isObstructedRef.current = false;
      setIsObstructed(false);
      return;
    }

    baselineWidthRef.current = window.innerWidth;
    baselineHeightRef.current = window.innerHeight;

    let rafId: number | null = null;

    const evaluateNow = () => {
      rafId = null;
      const vv = window.visualViewport;
      const currentWidth = window.innerWidth;
      const currentHeight = window.innerHeight;
      const focusedText = isTextEntryElement(document.activeElement);

      // Reset baseline on orientation change or split-screen width change.
      if (
        Math.abs(currentWidth - baselineWidthRef.current) >
        KEYBOARD_OBSTRUCTION_CONFIG.ORIENTATION_WIDTH_DELTA_PX
      ) {
        baselineWidthRef.current = currentWidth;
        baselineHeightRef.current = currentHeight;
      } else if (!focusedText && currentHeight > baselineHeightRef.current) {
        // Track taller viewport once mobile browser URL bar collapses naturally.
        baselineHeightRef.current = currentHeight;
      }

      const next = evaluateKeyboardObstruction({
        isTextInputFocused: focusedText,
        modalOverlayOpen,
        windowInnerHeight: currentHeight,
        baselineViewportHeight: baselineHeightRef.current,
        visualViewportHeight: vv ? vv.height : currentHeight,
        visualViewportOffsetTop: vv ? vv.offsetTop : 0,
        visualViewportScale: vv ? vv.scale : 1,
        wasObstructed: isObstructedRef.current,
      });

      if (next !== isObstructedRef.current) {
        isObstructedRef.current = next;
        setIsObstructed(next);
      }
    };

    const scheduleEvaluate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(evaluateNow);
    };

    evaluateNow();

    const vv = window.visualViewport;
    vv?.addEventListener('resize', scheduleEvaluate);
    vv?.addEventListener('scroll', scheduleEvaluate);
    window.addEventListener('resize', scheduleEvaluate, { passive: true });
    window.addEventListener('orientationchange', scheduleEvaluate);
    document.addEventListener('focusin', scheduleEvaluate);
    document.addEventListener('focusout', scheduleEvaluate);

    return () => {
      vv?.removeEventListener('resize', scheduleEvaluate);
      vv?.removeEventListener('scroll', scheduleEvaluate);
      window.removeEventListener('resize', scheduleEvaluate);
      window.removeEventListener('orientationchange', scheduleEvaluate);
      document.removeEventListener('focusin', scheduleEvaluate);
      document.removeEventListener('focusout', scheduleEvaluate);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [enabled, modalOverlayOpen]);

  return isObstructed;
}
