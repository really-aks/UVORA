import { BookOpen, Compass, FolderOpen, Home, Menu } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useSettings } from '../../app/providers/SettingsContext';
import { normalizePathname } from '../../app/routing/navState';
import { prefersInstantMotion, setNavExiting } from '../../app/routing/smoothNavSignal';
import { AdaptiveGlassDock } from '../navigation/AdaptiveGlassDock';
import type { SlidingNavItem } from '../ui/SlidingGlassNav';

const NAV_HANDOFF_DELAY_MS = 190;

/**
 * 5-Tab V1 Mobile Navigation:
 * Home, Studio, Discover, How-To, More (hub reaching Tech, Explainers, Policies, Help, Settings).
 * Choreographs a brief, silky page exit while the Apple-style glass pill glides across tabs.
 */
export function MobileBottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { settings } = useSettings();

  const normalized = normalizePathname(pathname);
  const isHome = normalized === '/';
  const isStudio =
    normalized === '/files' ||
    normalized === '/files/tools' ||
    normalized.startsWith('/spaces/tools/');
  const isDiscover =
    normalized === '/discover' || normalized.startsWith('/discover/');
  const isHowTo = normalized === '/how-to' || normalized.startsWith('/how-to/');
  const isMore =
    normalized === '/more' ||
    normalized.startsWith('/tech') ||
    normalized.startsWith('/explainers') ||
    normalized === '/explore' ||
    normalized === '/help' ||
    normalized === '/about' ||
    normalized === '/contact' ||
    normalized === '/feedback' ||
    normalized === '/copyright' ||
    normalized === '/editorial-policy' ||
    normalized === '/about/editorial-policy' ||
    normalized === '/corrections' ||
    normalized === '/privacy' ||
    normalized === '/terms' ||
    normalized.startsWith('/settings') ||
    normalized.startsWith('/library');

  const routeActiveId = isHome
    ? 'home'
    : isStudio
      ? 'studio'
      : isDiscover
        ? 'discover'
        : isHowTo
          ? 'how-to'
          : isMore
            ? 'more'
            : null;

  const [optimisticId, setOptimisticId] = useState<string | null>(null);
  const navTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setOptimisticId(null);
    setNavExiting(false);
  }, [normalized]);

  useEffect(() => {
    return () => {
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
      }
      setNavExiting(false);
    };
  }, []);

  const navigateSmoothly = useCallback(
    (tabId: string, targetPath: string) => {
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
        navTimerRef.current = null;
      }

      const targetNormalized = normalizePathname(targetPath);
      if (targetNormalized === normalized) {
        setOptimisticId(null);
        setNavExiting(false);
        return;
      }

      if (prefersInstantMotion()) {
        setOptimisticId(null);
        setNavExiting(false);
        navigate(targetPath);
        return;
      }

      setOptimisticId(tabId);
      setNavExiting(true);
      navTimerRef.current = window.setTimeout(() => {
        navTimerRef.current = null;
        navigate(targetPath);
      }, NAV_HANDOFF_DELAY_MS);
    },
    [navigate, normalized]
  );

  const effectiveActiveId = optimisticId ?? routeActiveId;

  const items = useMemo<SlidingNavItem[]>(
    () => [
      {
        id: 'home',
        label: 'Home',
        icon: Home,
        active: effectiveActiveId === 'home',
        onSelect: () => navigateSmoothly('home', '/'),
      },
      {
        id: 'studio',
        label: 'Studio',
        icon: FolderOpen,
        active: effectiveActiveId === 'studio',
        onSelect: () => navigateSmoothly('studio', '/files'),
      },
      {
        id: 'discover',
        label: 'Discover',
        icon: Compass,
        active: effectiveActiveId === 'discover',
        onSelect: () => navigateSmoothly('discover', '/discover'),
      },
      {
        id: 'how-to',
        label: 'How-To',
        icon: BookOpen,
        active: effectiveActiveId === 'how-to',
        onSelect: () => navigateSmoothly('how-to', '/how-to'),
      },
      {
        id: 'more',
        label: 'More',
        icon: Menu,
        active: effectiveActiveId === 'more',
        onSelect: () => navigateSmoothly('more', '/more'),
      },
    ],
    [effectiveActiveId, navigateSmoothly]
  );

  return (
    <AdaptiveGlassDock
      items={items}
      activeNav={
        effectiveActiveId === 'home'
          ? 'home'
          : effectiveActiveId === 'studio'
            ? 'spaces'
            : effectiveActiveId === 'discover'
              ? 'discover'
              : effectiveActiveId === 'more' || effectiveActiveId === 'how-to'
                ? 'more'
                : null
      }
      activeSpaceId={effectiveActiveId === 'studio' ? 'tools' : null}
      mode={settings.dockMode}
    />
  );
}
