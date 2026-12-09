import { Compass, Home, LayoutGrid, Search } from 'lucide-react';
import { motion } from 'motion/react';
import type { RouteView } from '../../types/platform';

interface MobileBottomNavProps {
  activeView: RouteView;
  isSearchOpen: boolean;
  isDrawerOpen: boolean;
  onNavigate: (view: RouteView) => void;
  onOpenSearch: () => void;
  onOpenSectionsDrawer: () => void;
}

const DOCK_SPRING = { type: 'spring', stiffness: 440, damping: 34 } as const;

export function MobileBottomNav({
  activeView,
  isSearchOpen,
  isDrawerOpen,
  onNavigate,
  onOpenSearch,
  onOpenSectionsDrawer,
}: MobileBottomNavProps) {
  const isSectionView = activeView !== 'home' && activeView !== 'explore';

  const items = [
    {
      id: 'home',
      label: 'Home',
      icon: Home,
      active: activeView === 'home' && !isSearchOpen && !isDrawerOpen,
      onClick: () => onNavigate('home'),
    },
    {
      id: 'explore',
      label: 'Explore',
      icon: Compass,
      active: activeView === 'explore' && !isSearchOpen && !isDrawerOpen,
      onClick: () => onNavigate('explore'),
    },
    {
      id: 'search',
      label: 'Search',
      icon: Search,
      active: isSearchOpen,
      onClick: onOpenSearch,
    },
    {
      id: 'sections',
      label: 'Sections',
      icon: LayoutGrid,
      active: isDrawerOpen || isSectionView,
      onClick: onOpenSectionsDrawer,
    },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-3 left-3 right-3 z-40 pb-safe pointer-events-none"
    >
      <div className="pointer-events-auto relative h-[60px] px-1.5 rounded-[22px] glass-deep grid grid-cols-4 items-center overflow-hidden">
        {/* Specular top rim light */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-80"
          style={{
            background:
              'linear-gradient(90deg, transparent 8%, rgba(139, 92, 246, 0.55) 32%, rgba(59, 130, 246, 0.65) 54%, rgba(34, 211, 238, 0.55) 78%, transparent 92%)',
          }}
        />

        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-current={item.active && (item.id === 'home' || item.id === 'explore') ? 'page' : undefined}
              className={`relative min-h-[48px] mx-0.5 rounded-[16px] flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                item.active
                  ? 'text-[#1D4ED8] dark:text-cyan-200 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 font-medium'
              }`}
            >
              {item.active && (
                <motion.span
                  layoutId="mobile-dock-active"
                  transition={DOCK_SPRING}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-[16px] glass-tinted -z-10"
                />
              )}
              <Icon className="w-[19px] h-[19px]" aria-hidden="true" />
              <span className="text-[11px] leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
