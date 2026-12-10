import { Compass, type LucideIcon } from 'lucide-react';
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from 'motion/react';
import {
  type CSSProperties,
  type FocusEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useAppUI } from '../../app/providers/AppUIContext';
import { useContextualAction } from '../../app/providers/ContextualActionContext';
import {
  type DockScrollMode,
  useAdaptiveDockScroll,
} from '../../hooks/useAdaptiveDockScroll';
import { useKeyboardObstruction } from '../../hooks/useKeyboardObstruction';
import type { CoreSpaceId, PrimaryNavId } from '../../types/platform';
import {
  SlidingGlassNav,
  type SlidingNavItem,
} from '../ui/SlidingGlassNav';
import { SECTION_VISUALS } from '../ui/UvoraBrand';
import { DockSearchPill } from './DockSearchPill';

export interface AdaptiveGlassDockProps {
  items: SlidingNavItem[];
  activeNav: PrimaryNavId | null;
  activeSpaceId: CoreSpaceId | null;
  /** Future Phase 5 Settings seam; defaults to `'auto'` with no Settings UI built yet */
  mode?: DockScrollMode;
  /** Optional external hide signal layered with automatic soft-keyboard obstruction detection */
  isObstructedByKeyboard?: boolean;
}

const MORPH_SPRING = {
  type: 'spring',
  stiffness: 380,
  damping: 32,
  mass: 0.85,
} as const;

const REDUCED_TRANSITION = {
  duration: 0.08,
  ease: 'linear',
} as const;

function useMediaQuery(query: string, fallback: boolean): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return fallback;
    }
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [query]);

  return matches;
}

/**
 * Two-State Adaptive Liquid Glass Mobile Navigation Dock
 * - Expanded: Clean single-row 5-destination Liquid Glass dock
 *   (Home, Discover, Spaces, Library, More) with continuous drag-to-scrub lens.
 *   No Search pill is rendered in Expanded mode (Search stays accessible via
 *   TopContextBar, SlideGlassDrawer, and Cmd/Ctrl+K).
 * - Compressed: Single horizontal row with Active Destination Circle (Left),
 *   Universal Search Pill (Center), and a conditional Contextual Action Circle
 *   (Right) rendered ONLY when the active route declares a genuine working action.
 * - Hidden at `>= 1024px` (`lg:hidden`) so DesktopSidebar & TopContextBar stay untouched.
 */
export function AdaptiveGlassDock({
  items,
  activeNav,
  activeSpaceId,
  mode = 'auto',
  isObstructedByKeyboard = false,
}: AdaptiveGlassDockProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { isSearchOpen, openSearch, isDrawerOpen } = useAppUI();
  const contextualAction = useContextualAction();

  // Only attach window scroll & keyboard obstruction listeners on mobile/tablet viewports (< 1024px).
  const isMobileViewport = useMediaQuery('(max-width: 1023px)', true);
  // Short landscape phones default to compact until manually expanded.
  const isShortLandscape = useMediaQuery('(max-height: 500px)', false);

  const detectedKeyboardObstruction = useKeyboardObstruction({
    enabled: isMobileViewport,
    modalOverlayOpen: isSearchOpen || isDrawerOpen,
  });
  const effectiveKeyboardObstructed =
    isObstructedByKeyboard || detectedKeyboardObstruction;

  const [isScrubbing, setIsScrubbing] = useState(false);
  const [isFocusWithin, setIsFocusWithin] = useState(false);
  const [landscapeManualExpand, setLandscapeManualExpand] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const dockContainerRef = useRef<HTMLDivElement | null>(null);
  const activeTabButtonRef = useRef<HTMLButtonElement | null>(null);
  const pendingFocusRestoreRef = useRef<boolean>(false);

  const effectiveMode: DockScrollMode =
    mode === 'auto' && isShortLandscape && !landscapeManualExpand
      ? 'compact'
      : mode;

  const { isCompressed, expandManually } = useAdaptiveDockScroll({
    mode: effectiveMode,
    enabled: isMobileViewport && !effectiveKeyboardObstructed,
    paused: isSearchOpen || isDrawerOpen || isScrubbing || isFocusWithin,
  });

  // Reset temporary landscape manual override if viewport leaves short landscape
  useEffect(() => {
    if (!isShortLandscape) {
      setLandscapeManualExpand(false);
    }
  }, [isShortLandscape]);

  // Transfer keyboard focus smoothly into the active tab after expanding from Compressed Left Circle
  useEffect(() => {
    if (!isCompressed && pendingFocusRestoreRef.current) {
      pendingFocusRestoreRef.current = false;
      const raf = window.requestAnimationFrame(() => {
        activeTabButtonRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(raf);
    }
  }, [isCompressed]);

  const handleFocusCapture = useCallback(() => {
    setIsFocusWithin(true);
  }, []);

  const handleBlurCapture = useCallback((event: FocusEvent<HTMLDivElement>) => {
    const nextFocused = event.relatedTarget as Node | null;
    if (!dockContainerRef.current?.contains(nextFocused)) {
      setIsFocusWithin(false);
    }
  }, []);

  const handleExpandFromCircle = useCallback(() => {
    if (isShortLandscape) {
      setLandscapeManualExpand(true);
    }
    pendingFocusRestoreRef.current = true;
    expandManually();
    setLiveAnnouncement('Navigation bar expanded');
  }, [expandManually, isShortLandscape]);

  const activeItem =
    activeNav !== null ? items.find((item) => item.id === activeNav) ?? null : null;
  const ActiveIcon: LucideIcon = activeItem?.icon ?? Compass;
  const activeSpaceVisual = activeSpaceId ? SECTION_VISUALS[activeSpaceId] : null;

  const hasGenuineContextualAction =
    contextualAction !== null && contextualAction.visible !== false;
  const showRightCircle = isCompressed && hasGenuineContextualAction;
  const transition = prefersReducedMotion ? REDUCED_TRANSITION : MORPH_SPRING;

  const gridStyle: CSSProperties = isCompressed
    ? {
        display: 'grid',
        gridTemplateColumns: showRightCircle
          ? 'var(--dock-circle) minmax(0, 1fr) var(--dock-circle)'
          : 'var(--dock-circle) minmax(0, 1fr)',
        columnGap: 'var(--dock-gap)',
        alignItems: 'center',
      }
    : {
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)',
        alignItems: 'center',
      };

  const searchGridStyle: CSSProperties = {
    gridRow: 1,
    gridColumn: showRightCircle ? '2 / 3' : '2 / -1',
  };

  const contextualToneClasses =
    contextualAction?.tone === 'success'
      ? 'text-emerald-600 dark:text-emerald-300'
      : contextualAction?.tone === 'accent' || contextualAction?.isActive
        ? 'text-[#2563EB] dark:text-[#38BDF8]'
        : 'text-[#0A1124] dark:text-slate-100';

  return (
    <div
      role="region"
      aria-label="Primary navigation"
      aria-hidden={effectiveKeyboardObstructed || undefined}
      className={`lg:hidden fixed bottom-2.5 min-[375px]:bottom-3 md:bottom-4 left-2.5 right-2.5 min-[375px]:left-3 min-[375px]:right-3 min-[431px]:left-4 min-[431px]:right-4 md:left-6 md:right-6 z-40 pb-safe pointer-events-none transition-[opacity,transform] duration-150 ${
        effectiveKeyboardObstructed
          ? 'opacity-0 translate-y-6'
          : 'opacity-100 translate-y-0'
      }`}
    >
      {/* Polite screen-reader status announcer for explicit expand/collapse */}
      <span className="sr-only" role="status" aria-live="polite">
        {liveAnnouncement}
      </span>

      <div
        ref={dockContainerRef}
        onFocusCapture={handleFocusCapture}
        onBlurCapture={handleBlurCapture}
        className={`w-full max-w-[440px] md:max-w-[460px] mx-auto ${
          effectiveKeyboardObstructed
            ? 'pointer-events-none'
            : 'pointer-events-auto'
        }`}
      >
        <LayoutGroup id="uvora-adaptive-dock">
          <div style={gridStyle}>
            {/* Mutually Exclusive Ternary: Compressed 3/2-Element Row <-> Expanded 5-Destination Dock */}
            {isCompressed ? (
              <>
                {/* Left: Active Destination Circle */}
                <div
                  style={{ gridRow: 1, gridColumn: '1 / 2' }}
                  className="relative w-[var(--dock-circle)] h-[var(--dock-circle)] shrink-0"
                >
                  <motion.button
                    type="button"
                    onClick={handleExpandFromCircle}
                    aria-label={
                      activeItem
                        ? `Current section: ${activeItem.label}. Expand navigation bar`
                        : 'Expand navigation bar'
                    }
                    aria-expanded={false}
                    aria-controls="uvora-primary-dock"
                    initial={
                      activeNav === null || prefersReducedMotion
                        ? { opacity: 0, scale: prefersReducedMotion ? 1 : 0.88 }
                        : false
                    }
                    animate={{ opacity: 1, scale: 1 }}
                    transition={transition}
                    className="relative w-full h-full rounded-full glass-dock-circle flex items-center justify-center cursor-pointer active:scale-[0.96] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                  >
                    {/* Shared-origin refractive lens fill morphing from active expanded tab */}
                    {activeNav !== null && (
                      <motion.span
                        aria-hidden="true"
                        layoutId={
                          prefersReducedMotion ? undefined : 'uvora-active-pill'
                        }
                        transition={transition}
                        style={{ borderRadius: 9999 }}
                        className="pointer-events-none absolute inset-[4px] rounded-full glass-lens"
                      />
                    )}
                    <ActiveIcon
                      strokeWidth={2.15}
                      className={`relative z-10 w-[19px] h-[19px] ${
                        activeNav !== null
                          ? 'text-[#2563EB] dark:text-[#38BDF8]'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                      aria-hidden="true"
                    />
                    {/* Subtle Space indicator dot when deep inside a specific Space */}
                    {activeNav === 'spaces' && activeSpaceVisual && (
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute bottom-[7px] w-1.5 h-1.5 rounded-full bg-current ${activeSpaceVisual.accentText}`}
                      />
                    )}
                  </motion.button>
                </div>

                {/* Centre: Compressed Universal Search Pill */}
                <DockSearchPill
                  key="uvora-dock-search"
                  isSearchOpen={isSearchOpen}
                  onOpenSearch={openSearch}
                  gridStyle={searchGridStyle}
                />

                {/* Right: Conditional Contextual Action Circle (genuine working actions only) */}
                <AnimatePresence mode="popLayout">
                  {showRightCircle && contextualAction && (
                    <motion.div
                      key={`ctx-circle-${contextualAction.id}`}
                      layout={prefersReducedMotion ? false : 'position'}
                      initial={{
                        opacity: 0,
                        scale: prefersReducedMotion ? 1 : 0.8,
                      }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{
                        opacity: 0,
                        scale: prefersReducedMotion ? 1 : 0.8,
                      }}
                      transition={
                        prefersReducedMotion
                          ? REDUCED_TRANSITION
                          : { duration: 0.14, ease: [0.16, 1, 0.3, 1] }
                      }
                      style={{ gridRow: 1, gridColumn: '3 / 4' }}
                      className="relative w-[var(--dock-circle)] h-[var(--dock-circle)] shrink-0"
                    >
                      <button
                        type="button"
                        onClick={contextualAction.onAction}
                        disabled={contextualAction.disabled}
                        aria-label={contextualAction.label}
                        aria-pressed={contextualAction.ariaPressed}
                        className={`w-full h-full rounded-full glass-dock-circle flex items-center justify-center cursor-pointer active:scale-[0.95] transition-transform disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${contextualToneClasses}`}
                      >
                        <contextualAction.icon
                          strokeWidth={2}
                          className="w-[19px] h-[19px]"
                          aria-hidden="true"
                        />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            ) : (
              /* Expanded: Pure, balanced 5-destination Liquid Glass floating dock (no Search pill) */
              <div style={{ gridRow: 1, gridColumn: '1 / -1' }} className="min-w-0">
                <SlidingGlassNav
                  id="uvora-primary-dock"
                  items={items}
                  ariaLabel="Primary mobile navigation (tap or slide)"
                  variant="bottom-dock"
                  className="w-full"
                  lensLayoutId={
                    prefersReducedMotion ? undefined : 'uvora-active-pill'
                  }
                  onScrubStateChange={setIsScrubbing}
                  activeButtonRef={activeTabButtonRef}
                />
              </div>
            )}
          </div>
        </LayoutGroup>
      </div>
    </div>
  );
}
