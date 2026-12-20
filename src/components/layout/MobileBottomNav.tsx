import { BookOpen, Compass, FolderOpen, Home, Menu } from 'lucide-react';
import { useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useSettings } from '../../app/providers/SettingsContext';
import { normalizePathname } from '../../app/routing/navState';
import { AdaptiveGlassDock } from '../navigation/AdaptiveGlassDock';
import type { SlidingNavItem } from '../ui/SlidingGlassNav';

/**
 * 5-Tab V1 Mobile Navigation:
 * Home, Studio, Discover, How-To, More (hub reaching Tech, Explainers, Policies, Help, Settings).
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

  const items = useMemo<SlidingNavItem[]>(
    () => [
      {
        id: 'home',
        label: 'Home',
        icon: Home,
        active: isHome,
        onSelect: () => navigate('/'),
      },
      {
        id: 'studio',
        label: 'Studio',
        icon: FolderOpen,
        active: isStudio,
        onSelect: () => navigate('/files'),
      },
      {
        id: 'discover',
        label: 'Discover',
        icon: Compass,
        active: isDiscover,
        onSelect: () => navigate('/discover'),
      },
      {
        id: 'how-to',
        label: 'How-To',
        icon: BookOpen,
        active: isHowTo,
        onSelect: () => navigate('/how-to'),
      },
      {
        id: 'more',
        label: 'More',
        icon: Menu,
        active: isMore,
        onSelect: () => navigate('/more'),
      },
    ],
    [isHome, isStudio, isDiscover, isHowTo, isMore, navigate]
  );

  return (
    <AdaptiveGlassDock
      items={items}
      activeNav={
        isHome
          ? 'home'
          : isStudio
            ? 'spaces'
            : isDiscover
              ? 'discover'
              : isMore || isHowTo
                ? 'more'
                : null
      }
      activeSpaceId={isStudio ? 'tools' : null}
      mode={settings.dockMode}
    />
  );
}
