import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { normalizePathname } from '../app/routing/navState';

export type DockVisualState = 'expanded' | 'compressed';
export type DockScrollMode = 'auto' | 'expanded' | 'compact';

/**
 * Adaptive dock scroll thresholds.
 *
 * Interaction contract between MIN_COMPRESS_SCROLL_Y (88px),
 * COMPRESS_ACCUM_THRESHOLD (56px), and MANUAL_LOCK_OVERRIDE_DOWN_PX (96px):
 *
 * 1. Top snap (`clampedY <= 28px`) always restores `'expanded'` immediately,
 *    clearing accumulators and any active manual-expand grace lock.
 * 2. Position gate (`clampedY < 88px`) always prevents compression—even if
 *    downward travel exceeded 56px or 96px.
 * 3. While a manual-expand grace lock is active (`now < manualLockUntil`):
 *    - Normal 56px compression is suppressed (`accumulatedDelta` stays 0).
 *    - `manualLockDownwardAccum` tracks continuous downward scroll; any upward
 *      scroll resets `manualLockDownwardAccum` to 0.
 *    - Reaching `manualLockDownwardAccum >= 96px` AND `clampedY >= 88px` breaks
 *      the lock and transitions immediately to `'compressed'` (no extra 56px wait).
 *    - Once `now >= manualLockUntil`, the lock expires cleanly and normal 56px
 *      accumulation begins fresh from 0 (no stale drift from during the lock).
 * 4. Outside a manual-expand lock (`now >= manualLockUntil`):
 *    - Compression requires `clampedY >= 88px` AND `accumulatedDelta >= 56px`
 *      AND `now - lastTransitionAt >= 260ms`.
 *    - Expansion requires `accumulatedDelta <= -36px` AND cooldown elapsed.
 */
export const ADAPTIVE_DOCK_SCROLL_CONFIG = {
  TOP_SNAP_ZONE: 28,
  MIN_COMPRESS_SCROLL_Y: 88,
  DEAD_ZONE_DELTA: 4,
  COMPRESS_ACCUM_THRESHOLD: 56,
  EXPAND_ACCUM_THRESHOLD: 36,
  STATE_COOLDOWN_MS: 260,
  MANUAL_EXPAND_LOCK_MS: 1800,
  MANUAL_LOCK_OVERRIDE_DOWN_PX: 96,
} as const;

export interface DockScrollMachineState {
  dockState: DockVisualState;
  lastScrollY: number;
  accumulatedDelta: number;
  lastTransitionAt: number;
  manualLockUntil: number;
  manualLockDownwardAccum: number;
}

export interface DockScrollSample {
  rawScrollY: number;
  maxScrollY: number;
  now: number;
  mode?: DockScrollMode;
  paused?: boolean;
}

export interface UseAdaptiveDockScrollOptions {
  /** Behavior mode; defaults to `'auto'` (Phase 5 Settings seam, no UI yet). */
  mode?: DockScrollMode;
  /** Disable window scroll listener completely (e.g., on desktop viewports). */
  enabled?: boolean;
  /** Freeze automatic transitions while overlays, scrubbing, or dock focus are active. */
  paused?: boolean;
}

export interface UseAdaptiveDockScrollResult {
  dockState: DockVisualState;
  isCompressed: boolean;
  expandManually: () => void;
  resetScrollState: () => void;
}

/**
 * Clamps scrollY to `[0, max(0, maxScrollY)]` so iOS/trackpad top & bottom
 * elastic overscroll bounce never generates false direction reversals.
 */
export function clampScrollY(rawScrollY: number, maxScrollY: number): number {
  if (!Number.isFinite(rawScrollY)) return 0;
  const safeMax = Number.isFinite(maxScrollY) ? Math.max(0, maxScrollY) : 0;
  return Math.min(safeMax, Math.max(0, rawScrollY));
}

export function createInitialDockScrollMachineState(
  mode: DockScrollMode = 'auto',
  initialScrollY = 0
): DockScrollMachineState {
  return {
    dockState: mode === 'compact' ? 'compressed' : 'expanded',
    lastScrollY: Math.max(0, initialScrollY),
    accumulatedDelta: 0,
    lastTransitionAt: -ADAPTIVE_DOCK_SCROLL_CONFIG.STATE_COOLDOWN_MS,
    manualLockUntil: 0,
    manualLockDownwardAccum: 0,
  };
}

/**
 * Pure helper: resets all accumulated scroll momentum and manual locks cleanly
 * on route navigation.
 */
export function resetDockScrollForRoute(
  mode: DockScrollMode = 'auto',
  initialScrollY = 0
): DockScrollMachineState {
  return createInitialDockScrollMachineState(mode, initialScrollY);
}

/**
 * Pure helper: expands the dock on explicit user tap (Compressed Left Circle)
 * and starts a timestamp-based grace lock (zero setTimeout timers).
 */
export function applyManualExpand(
  prev: DockScrollMachineState,
  now: number,
  currentScrollY?: number
): DockScrollMachineState {
  return {
    dockState: 'expanded',
    lastScrollY:
      typeof currentScrollY === 'number' && Number.isFinite(currentScrollY)
        ? Math.max(0, currentScrollY)
        : prev.lastScrollY,
    accumulatedDelta: 0,
    lastTransitionAt: now,
    manualLockUntil: now + ADAPTIVE_DOCK_SCROLL_CONFIG.MANUAL_EXPAND_LOCK_MS,
    manualLockDownwardAccum: 0,
  };
}

/**
 * Pure state-machine step executed on each clamped window scroll sample.
 */
export function stepDockScrollState(
  prev: DockScrollMachineState,
  sample: DockScrollSample
): DockScrollMachineState {
  const {
    TOP_SNAP_ZONE,
    MIN_COMPRESS_SCROLL_Y,
    DEAD_ZONE_DELTA,
    COMPRESS_ACCUM_THRESHOLD,
    EXPAND_ACCUM_THRESHOLD,
    STATE_COOLDOWN_MS,
    MANUAL_LOCK_OVERRIDE_DOWN_PX,
  } = ADAPTIVE_DOCK_SCROLL_CONFIG;

  const mode = sample.mode ?? 'auto';
  const clampedY = clampScrollY(sample.rawScrollY, sample.maxScrollY);

  // Fixed modes override automatic scroll transitions
  if (mode === 'expanded') {
    return {
      ...prev,
      dockState: 'expanded',
      lastScrollY: clampedY,
      accumulatedDelta: 0,
      manualLockUntil: 0,
      manualLockDownwardAccum: 0,
    };
  }

  if (mode === 'compact') {
    return {
      ...prev,
      dockState: 'compressed',
      lastScrollY: clampedY,
      accumulatedDelta: 0,
      manualLockUntil: 0,
      manualLockDownwardAccum: 0,
    };
  }

  // While paused (search open, drawer open, scrubbing, or dock focus-within),
  // keep lastScrollY synced without accumulating deltas or flipping state.
  if (sample.paused) {
    return {
      ...prev,
      lastScrollY: clampedY,
      accumulatedDelta: 0,
    };
  }

  const delta = clampedY - prev.lastScrollY;

  // 1. Top snap zone always restores Expanded immediately and clears locks.
  if (clampedY <= TOP_SNAP_ZONE) {
    return {
      ...prev,
      dockState: 'expanded',
      lastScrollY: clampedY,
      accumulatedDelta: 0,
      manualLockUntil: 0,
      manualLockDownwardAccum: 0,
      lastTransitionAt:
        prev.dockState !== 'expanded' ? sample.now : prev.lastTransitionAt,
    };
  }

  // 2. Reject micro-jitter without altering direction accumulation or state.
  if (Math.abs(delta) < DEAD_ZONE_DELTA) {
    return prev;
  }

  // 3. Handle manual-expand grace lock window (timestamp-based, zero timers).
  const isManualLockActive =
    prev.manualLockUntil > 0 && sample.now < prev.manualLockUntil;

  if (isManualLockActive) {
    if (delta < 0) {
      // Upward scroll during lock resets downward override progress.
      return {
        ...prev,
        dockState: 'expanded',
        lastScrollY: clampedY,
        accumulatedDelta: 0,
        manualLockDownwardAccum: 0,
      };
    }

    const nextLockDownAccum = prev.manualLockDownwardAccum + delta;

    // Deliberate >= 96px downward scroll past the 88px position gate breaks the lock
    // and compresses immediately (without needing an extra 56px afterward).
    if (
      nextLockDownAccum >= MANUAL_LOCK_OVERRIDE_DOWN_PX &&
      clampedY >= MIN_COMPRESS_SCROLL_Y
    ) {
      return {
        dockState: 'compressed',
        lastScrollY: clampedY,
        accumulatedDelta: 0,
        lastTransitionAt: sample.now,
        manualLockUntil: 0,
        manualLockDownwardAccum: 0,
      };
    }

    // Lock still holds: keep normal accumulatedDelta at 0 so drift during the lock
    // never bleeds into a sudden snap once the lock expires.
    return {
      ...prev,
      dockState: 'expanded',
      lastScrollY: clampedY,
      accumulatedDelta: 0,
      manualLockDownwardAccum: nextLockDownAccum,
    };
  }

  // If a previous manual lock has just expired, clear its metadata cleanly and
  // start normal accumulation fresh from this delta.
  const baseAccum =
    prev.manualLockUntil > 0
      ? 0
      : prev.accumulatedDelta !== 0 &&
          Math.sign(delta) !== Math.sign(prev.accumulatedDelta)
        ? 0
        : prev.accumulatedDelta;

  const nextAccum = baseAccum + delta;
  const cooldownElapsed = sample.now - prev.lastTransitionAt >= STATE_COOLDOWN_MS;

  // 4. Normal downward compression: requires both position >= 88px and travel >= 56px.
  if (
    prev.dockState === 'expanded' &&
    delta > 0 &&
    clampedY >= MIN_COMPRESS_SCROLL_Y &&
    nextAccum >= COMPRESS_ACCUM_THRESHOLD &&
    cooldownElapsed
  ) {
    return {
      dockState: 'compressed',
      lastScrollY: clampedY,
      accumulatedDelta: 0,
      lastTransitionAt: sample.now,
      manualLockUntil: 0,
      manualLockDownwardAccum: 0,
    };
  }

  // 5. Normal upward expansion: requires upward travel >= 36px and cooldown elapsed.
  if (
    prev.dockState === 'compressed' &&
    delta < 0 &&
    nextAccum <= -EXPAND_ACCUM_THRESHOLD &&
    cooldownElapsed
  ) {
    return {
      dockState: 'expanded',
      lastScrollY: clampedY,
      accumulatedDelta: 0,
      lastTransitionAt: sample.now,
      manualLockUntil: 0,
      manualLockDownwardAccum: 0,
    };
  }

  return {
    ...prev,
    lastScrollY: clampedY,
    accumulatedDelta: nextAccum,
    manualLockUntil: 0,
    manualLockDownwardAccum: 0,
  };
}

function getCurrentTimestamp(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function readWindowScrollMetrics(): { rawScrollY: number; maxScrollY: number } {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { rawScrollY: 0, maxScrollY: 0 };
  }
  const rawScrollY = window.scrollY || window.pageYOffset || 0;
  const maxScrollY = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight
  );
  return { rawScrollY, maxScrollY };
}

/**
 * Window-first adaptive dock scroll hook.
 * - Uses a single `{ passive: true }` `window` scroll listener coalesced via RAF.
 * - Zero `setTimeout` / `setInterval` timers and zero nested/capture scroll listeners.
 * - Automatically resets accumulated scroll state on React Router pathname changes.
 */
export function useAdaptiveDockScroll({
  mode = 'auto',
  enabled = true,
  paused = false,
}: UseAdaptiveDockScrollOptions = {}): UseAdaptiveDockScrollResult {
  const { pathname } = useLocation();
  const normalizedPath = normalizePathname(pathname);

  const machineRef = useRef<DockScrollMachineState>(
    createInitialDockScrollMachineState(mode, 0)
  );
  const [dockState, setDockState] = useState<DockVisualState>(
    machineRef.current.dockState
  );

  const modeRef = useRef<DockScrollMode>(mode);
  const pausedRef = useRef<boolean>(paused);
  modeRef.current = mode;
  pausedRef.current = paused;

  const commitMachine = useCallback((next: DockScrollMachineState) => {
    const prevDockState = machineRef.current.dockState;
    machineRef.current = next;
    if (next.dockState !== prevDockState) {
      setDockState(next.dockState);
    }
  }, []);

  // Reset accumulated scroll state cleanly on route navigation or mode changes.
  useEffect(() => {
    const { rawScrollY, maxScrollY } = readWindowScrollMetrics();
    const clampedY = clampScrollY(rawScrollY, maxScrollY);
    commitMachine(resetDockScrollForRoute(mode, clampedY));
  }, [normalizedPath, mode, commitMachine]);

  // Attach single passive window scroll listener only when enabled in 'auto' mode.
  useEffect(() => {
    if (!enabled || mode !== 'auto' || typeof window === 'undefined') {
      return;
    }

    let rafId: number | null = null;

    const processScrollFrame = () => {
      rafId = null;
      const { rawScrollY, maxScrollY } = readWindowScrollMetrics();
      const next = stepDockScrollState(machineRef.current, {
        rawScrollY,
        maxScrollY,
        now: getCurrentTimestamp(),
        mode: modeRef.current,
        paused: pausedRef.current,
      });
      commitMachine(next);
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(processScrollFrame);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [enabled, mode, commitMachine]);

  const expandManually = useCallback(() => {
    if (modeRef.current === 'compact') return;
    const { rawScrollY, maxScrollY } = readWindowScrollMetrics();
    const clampedY = clampScrollY(rawScrollY, maxScrollY);
    commitMachine(
      applyManualExpand(machineRef.current, getCurrentTimestamp(), clampedY)
    );
  }, [commitMachine]);

  const resetScrollState = useCallback(() => {
    const { rawScrollY, maxScrollY } = readWindowScrollMetrics();
    const clampedY = clampScrollY(rawScrollY, maxScrollY);
    commitMachine(resetDockScrollForRoute(modeRef.current, clampedY));
  }, [commitMachine]);

  return {
    dockState,
    isCompressed: dockState === 'compressed',
    expandManually,
    resetScrollState,
  };
}
