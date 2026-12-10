import { Bookmark, Compass, Home, LayoutGrid, MoreHorizontal } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { getActivePrimaryNav } from '../../app/routing/navState';
import {
  SlidingGlassNav,
  type SlidingNavItem,
} from '../ui/SlidingGlassNav';

/**
 * 5-Destination Click + Slide Liquid Glass Mobile Navigation Bar
 * Approved destinations: Home, Discover, Spaces, Library, More.
 * Active state is derived exclusively from the React Router pathname via
 * `getActivePrimaryNav` so overlays never hijack or desync route state.
 */
export function MobileBottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const activeNav = getActivePrimaryNav(pathname);

  const items: SlidingNavItem[] = [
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
  ];

  return (
    <div className="lg:hidden fixed bottom-3 left-3 right-3 z-40 pb-safe pointer-events-none">
      <div className="pointer-events-auto max-w-[420px] mx-auto">
        <SlidingGlassNav
          items={items}
          ariaLabel="Primary mobile navigation (tap or slide)"
          variant="bottom-dock"
          className="w-full"
        />
      </div>
    </div>
  );
}
