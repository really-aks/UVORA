import { Bookmark, Compass, Home, LayoutGrid, MoreHorizontal } from 'lucide-react';
import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router';
import {
  getActivePrimaryNav,
  getActiveSpaceId,
} from '../../app/routing/navState';
import { useSettings } from '../../app/providers/SettingsContext';
import { AdaptiveGlassDock } from '../navigation/AdaptiveGlassDock';
import type { SlidingNavItem } from '../ui/SlidingGlassNav';

/**
 * 5-Destination Adaptive Liquid Glass Mobile Navigation
 * Approved destinations: Home, Discover, Spaces, Library, More.
 * Active state is derived exclusively from the React Router pathname via
 * `navState.ts` so overlays never hijack or desync route state.
 */
export function MobileBottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { settings } = useSettings();

  const activeNav = getActivePrimaryNav(pathname);
  const activeSpaceId = getActiveSpaceId(pathname);

  const items = useMemo<SlidingNavItem[]>(
    () => [
      {
        id: 'home',
        label: 'Home',
        icon: Home,
        active: activeNav === 'home',
        onSelect: () => navigate('/'),
      },
      {
        id: 'discover',
        label: 'Discover',
        icon: Compass,
        active: activeNav === 'discover',
        onSelect: () => navigate('/discover'),
      },
      {
        id: 'spaces',
        label: 'Spaces',
        icon: LayoutGrid,
        active: activeNav === 'spaces',
        onSelect: () => navigate('/spaces'),
      },
      {
        id: 'library',
        label: 'Library',
        icon: Bookmark,
        active: activeNav === 'library',
        onSelect: () => navigate('/library'),
      },
      {
        id: 'more',
        label: 'More',
        icon: MoreHorizontal,
        active: activeNav === 'more',
        onSelect: () => navigate('/more'),
      },
    ],
    [activeNav, navigate]
  );

  return (
    <AdaptiveGlassDock
      items={items}
      activeNav={activeNav}
      activeSpaceId={activeSpaceId}
      mode={settings.dockMode}
    />
  );
}
