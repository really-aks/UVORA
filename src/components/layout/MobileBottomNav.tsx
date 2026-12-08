import { Compass, Home, LayoutGrid, Search } from 'lucide-react';
import type { RouteView } from '../../types/platform';

interface MobileBottomNavProps {
  activeView: RouteView;
  isSearchOpen: boolean;
  isDrawerOpen: boolean;
  onNavigate: (view: RouteView) => void;
  onOpenSearch: () => void;
  onOpenSectionsDrawer: () => void;
}

export function MobileBottomNav({
  activeView,
  isSearchOpen,
  isDrawerOpen,
  onNavigate,
  onOpenSearch,
  onOpenSectionsDrawer,
}: MobileBottomNavProps) {
  const isSectionView = activeView !== 'home' && activeView !== 'explore';

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
    >
      <div className="grid grid-cols-4 h-14 items-center">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-current={activeView === 'home' && !isSearchOpen && !isDrawerOpen ? 'page' : undefined}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8] ${
            activeView === 'home' && !isSearchOpen && !isDrawerOpen
              ? 'text-[#1D4ED8] font-semibold'
              : 'text-slate-600 font-medium'
          }`}
        >
          <Home className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] leading-none whitespace-nowrap">Home</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('explore')}
          aria-current={activeView === 'explore' && !isSearchOpen && !isDrawerOpen ? 'page' : undefined}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8] ${
            activeView === 'explore' && !isSearchOpen && !isDrawerOpen
              ? 'text-[#1D4ED8] font-semibold'
              : 'text-slate-600 font-medium'
          }`}
        >
          <Compass className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] leading-none whitespace-nowrap">Explore</span>
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          aria-expanded={isSearchOpen}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8] ${
            isSearchOpen ? 'text-[#1D4ED8] font-semibold' : 'text-slate-600 font-medium'
          }`}
        >
          <Search className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] leading-none whitespace-nowrap">Search</span>
        </button>

        <button
          type="button"
          onClick={onOpenSectionsDrawer}
          aria-expanded={isDrawerOpen}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8] ${
            isDrawerOpen || isSectionView
              ? 'text-[#1D4ED8] font-semibold'
              : 'text-slate-600 font-medium'
          }`}
        >
          <LayoutGrid className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] leading-none whitespace-nowrap">Sections</span>
        </button>
      </div>
    </nav>
  );
}
