import { Compass, type LucideIcon } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import {
  type CSSProperties,
  type FocusEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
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
  mode?: DockScrollMode;
  isObstructedByKeyboard?: boolean;
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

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
 * Persistently-Mounted Two-State Fluid Morphing Floating Dock
 * - Never unmounts its frosted glass capsules during scroll morphs, so `backdrop-filter`
 *   blur remains continuously active on every single frame with zero unblurred flash.
 * - Expanded: Full-width 5-destination bar (`Home`, `Studio`, `Discover`, `How-To`, `More`).
 * - Compressed: Primary capsule smoothly contracts into the Active Destination Circle
 *   while the Universal Search Pill glides open beside it (plus optional Contextual Action Circle).
 * - Hidden at >= 1024px (lg:hidden).
 */
export function AdaptiveGlassDock({
  items,
  activeNav,
  activeSpaceId,
  mode = 'auto',
  isObstructedByKeyboard = false,
}: AdaptiveGlassDockProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const { isSearchOpen, openSearch } = useAppUI();
  const contextualAction = useContextualAction();

  const isMobileViewport = useMediaQuery('(max-width: 1023px)', true);
  const isShortLandscape = useMediaQuery('(max-height: 500px)', false);

  const detectedKeyboardObstruction = useKeyboardObstruction({
    enabled: isMobileViewport,
    modalOverlayOpen: isSearchOpen,
  });
  const effectiveKeyboardObstructed =
    isObstructedByKeyboard || detectedKeyboardObstruction;

  const [isScrubbing, setIsScrubbing] = useState(false);
  const [isFocusWithin, setIsFocusWithin] = useState(false);
  const [landscapeManualExpand, setLandscapeManualExpand] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [dockRowWidth, setDockRowWidth] = useState(0);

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
    paused: isSearchOpen || isScrubbing || isFocusWithin,
  });

  // Track full row width so the 5-tab inner track never squishes during capsule collapse.
  useIsomorphicLayoutEffect(() => {
    const el = dockContainerRef.current;
    if (!el) return;

    const measure = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setDockRowWidth(w);
    };

    measure();
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(el);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  useEffect(() => {
    if (!isShortLandscape) {
      setLandscapeManualExpand(false);
    }
  }, [isShortLandscape]);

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
    items.find((item) => item.active) ??
    (activeNav !== null ? items.find((item) => item.id === activeNav) ?? null : null);
  const ActiveIcon: LucideIcon = activeItem?.icon ?? Compass;
  const activeSpaceVisual = activeSpaceId ? SECTION_VISUALS[activeSpaceId] : null;

  const hasGenuineContextualAction =
    contextualAction !== null && contextualAction.visible !== false;
  const showRightCircle = isCompressed && hasGenuineContextualAction;

  // Inner track width accounts for Capsule 1's 1px left/right border (2px) plus
  // SlidingGlassNav horizontal padding (p-[5px] -> 10px, min-[375px]:p-[6px] -> 12px)
  const isWidePhone = useMediaQuery('(min-width: 375px)', true);
  const lockedInnerTrackWidth =
    dockRowWidth > 0 ? Math.max(0, dockRowWidth - (isWidePhone ? 14 : 12)) : undefined;

  const contextualToneClasses =
    contextualAction?.tone === 'success'
      ? 'text-emerald-600 dark:text-emerald-300'
      : contextualAction?.tone === 'accent' || contextualAction?.isActive
        ? 'text-[#6D28D9] dark:text-[#A78BFA]'
        : 'text-[#0F141E] dark:text-[#F4F6F9]';

  const morphClass = prefersReducedMotion ? '' : 'dock-morph-transition';
  const innerClass = prefersReducedMotion ? '' : 'dock-inner-transition';

  // Exact coordinated capsule widths so expanded <-> compressed glides smoothly as one unit
  const navShellStyle: CSSProperties = {
    width: isCompressed ? 'var(--dock-circle)' : '100%',
    height: isCompressed ? 'var(--dock-circle)' : 'var(--dock-bar-h)',
  };

  const searchShellStyle: CSSProperties = isCompressed
    ? {
        width: showRightCircle
          ? 'calc(100% - var(--dock-circle) - var(--dock-circle) - var(--dock-gap) - var(--dock-gap))'
          : 'calc(100% - var(--dock-circle) - var(--dock-gap))',
        marginLeft: 'var(--dock-gap)',
        height: 'var(--dock-circle)',
        borderWidth: '1px',
      }
    : {
        width: '0px',
        marginLeft: '0px',
        height: 'var(--dock-circle)',
        borderWidth: '0px',
        boxShadow: 'none',
      };

  const ctxShellStyle: CSSProperties = showRightCircle
    ? {
        width: 'var(--dock-circle)',
        marginLeft: 'var(--dock-gap)',
        height: 'var(--dock-circle)',
        borderWidth: '1px',
      }
    : {
        width: '0px',
        marginLeft: '0px',
        height: 'var(--dock-circle)',
        borderWidth: '0px',
        boxShadow: 'none',
      };

  return (
    <div
      role="region"
      aria-label="Primary navigation"
      aria-hidden={effectiveKeyboardObstructed || undefined}
      className={`lg:hidden fixed bottom-2.5 min-[375px]:bottom-3 md:bottom-4 left-2.5 right-2.5 min-[375px]:left-3 min-[375px]:right-3 min-[431px]:left-4 min-[431px]:right-4 md:left-6 md:right-6 z-40 pb-safe pointer-events-none transition-[opacity,transform] duration-200 ${
        effectiveKeyboardObstructed
          ? 'opacity-0 translate-y-6'
          : 'opacity-100 translate-y-0'
      }`}
    >
      <span className="sr-only" role="status" aria-live="polite">
        {liveAnnouncement}
      </span>

      <div
        ref={dockContainerRef}
        data-no-ripple="true"
        onFocusCapture={handleFocusCapture}
        onBlurCapture={handleBlurCapture}
        className={`w-full max-w-[440px] md:max-w-[460px] mx-auto flex items-center justify-center ${
          effectiveKeyboardObstructed
            ? 'pointer-events-none'
            : 'pointer-events-auto'
        }`}
      >
        {/* Capsule 1: Persistent Primary Nav Bar <-> Active Destination Circle */}
        <div
          style={navShellStyle}
          className={`relative shrink-0 overflow-hidden rounded-full glass-dock-shell ${morphClass}`}
        >
          {/* Delicate top aurora specular rim */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-0 h-px opacity-90 z-20"
            style={{
              background:
                'linear-gradient(90deg, transparent 5%, rgba(168, 85, 247, 0.56) 28%, rgba(59, 130, 246, 0.78) 52%, rgba(34, 211, 238, 0.62) 78%, transparent 95%)',
            }}
          />

          {/* Expanded 5-Tab Inner Surface (locked width so tabs never squish while collapsing) */}
          <div
            className={`absolute inset-0 ${innerClass} ${
              isCompressed
                ? 'opacity-0 scale-[0.9] pointer-events-none'
                : 'opacity-100 scale-100 pointer-events-auto'
            }`}
            style={{ transformOrigin: 'left center' }}
          >
            <SlidingGlassNav
              id="uvora-primary-dock"
              items={items}
              ariaLabel="Primary mobile navigation (tap or slide)"
              variant="bottom-dock"
              bare
              inactive={isCompressed}
              lockedWidth={lockedInnerTrackWidth}
              className="w-full h-full"
              onScrubStateChange={setIsScrubbing}
              activeButtonRef={activeTabButtonRef}
            />
          </div>

          {/* Compressed Active Destination Circle Button */}
          <button
            type="button"
            tabIndex={isCompressed ? undefined : -1}
            aria-hidden={!isCompressed || undefined}
            onClick={handleExpandFromCircle}
            aria-label={
              activeItem
                ? `Current section: ${activeItem.label}. Expand navigation bar`
                : 'Expand navigation bar'
            }
            aria-expanded={!isCompressed}
            aria-controls="uvora-primary-dock"
            className={`absolute inset-0 rounded-full flex items-center justify-center cursor-pointer active:scale-[0.93] ${innerClass} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] ${
              isCompressed
                ? 'opacity-100 scale-100 pointer-events-auto'
                : 'opacity-0 scale-[0.6] pointer-events-none'
            }`}
          >
            {activeItem !== null && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-[4px] rounded-full glass-lens"
              />
            )}
            <ActiveIcon
              strokeWidth={2.2}
              className={`relative z-10 w-[19px] h-[19px] ${
                activeItem !== null
                  ? 'text-[#6D28D9] dark:text-white'
                  : 'text-[#222C3F] dark:text-[#D8E0EE]'
              }`}
              aria-hidden="true"
            />
            {activeNav === 'spaces' && activeSpaceVisual && (
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute bottom-[7px] w-1.5 h-1.5 rounded-full bg-current ${activeSpaceVisual.accentText}`}
              />
            )}
          </button>
        </div>

        {/* Capsule 2: Persistent Universal Search Pill (smoothly glides open from the right) */}
        <div
          aria-hidden={!isCompressed || undefined}
          style={searchShellStyle}
          className={`relative shrink-0 overflow-hidden rounded-full glass-dock-search ${morphClass} ${
            isCompressed ? 'pointer-events-auto' : 'pointer-events-none'
          } ${isSearchOpen ? 'ring-2 ring-[var(--uvora-accent-ring)]' : ''}`}
        >
          <DockSearchPill
            isSearchOpen={isSearchOpen}
            isVisible={isCompressed}
            onOpenSearch={openSearch}
          />
        </div>

        {/* Capsule 3: Persistent Optional Contextual Action Circle */}
        <div
          aria-hidden={!showRightCircle || undefined}
          style={ctxShellStyle}
          className={`relative shrink-0 overflow-hidden rounded-full glass-dock-circle ${morphClass} ${
            showRightCircle ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          {contextualAction && (
            <button
              type="button"
              tabIndex={showRightCircle ? undefined : -1}
              onClick={contextualAction.onAction}
              disabled={contextualAction.disabled}
              aria-label={contextualAction.label}
              aria-pressed={contextualAction.ariaPressed}
              className={`w-full h-full rounded-full flex items-center justify-center cursor-pointer active:scale-[0.93] ${innerClass} disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] ${contextualToneClasses} ${
                showRightCircle ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.6]'
              }`}
            >
              <contextualAction.icon
                strokeWidth={2}
                className="w-[19px] h-[19px]"
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
