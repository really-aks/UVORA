import { Bookmark, Compass, Home, LayoutGrid, MoreHorizontal } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import {
  SlidingGlassNav,
  type SlidingNavItem,
} from '../ui/SlidingGlassNav';

interface MobileBottomNavProps {
  isSearchOpen: boolean;
  isDrawerOpen: boolean;
}

/**
 * 5-Destination Click + Slide Liquid Glass Mobile Navigation Bar
 * Approved destinations: Home, Discover, Spaces, Library, More.
 * Sized cleanly for 375px+ Android displays (~68px x 52px per target) with safe-area padding.
 */
export function MobileBottomNav({
  isSearchOpen,
  isDrawerOpen,
}: MobileBottomNavProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const overlayActive = isSearchOpen || isDrawerOpen;

  const isHome = pathname === '/';
  const isDiscover = pathname.startsWith('/discover');
  const isSpaces = pathname.startsWith('/spaces');
  const isLibrary = pathname.startsWith('/library');
  const isMore =
    pathname === '/more' ||
    pathname.startsWith('/settings') ||
    pathname === '/help' ||
    pathname === '/feedback' ||
    pathname === '/whats-new' ||
    pathname === '/about' ||
    pathname.startsWith('/legal/');

  const items: SlidingNavItem[] = [
    {
      id: 'home',
      label: 'Home',
      icon: Home,
      active: isHome && !overlayActive,
      onSelect: () => navigate('/'),
    },
    {
      id: 'discover',
      label: 'Discover',
      icon: Compass,
      active: isDiscover && !overlayActive,
      onSelect: () => navigate('/discover'),
    },
    {
      id: 'spaces',
      label: 'Spaces',
      icon: LayoutGrid,
      active: isSpaces && !overlayActive,
      onSelect: () => navigate('/spaces'),
    },
    {
      id: 'library',
      label: 'Library',
      icon: Bookmark,
      active: isLibrary && !overlayActive,
      onSelect: () => navigate('/library'),
    },
    {
      id: 'more',
      label: 'More',
      icon: MoreHorizontal,
      active: (isMore || isDrawerOpen) && !isSearchOpen,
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
