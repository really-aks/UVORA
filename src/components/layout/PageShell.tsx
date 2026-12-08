import type { ReactNode } from 'react';
import type { RouteView } from '../../types/platform';
import { Footer } from './Footer';
import { MobileBottomNav } from './MobileBottomNav';
import { TopBar } from './TopBar';

interface PageShellProps {
  activeView: RouteView;
  isSearchOpen: boolean;
  isDrawerOpen: boolean;
  onNavigate: (view: RouteView) => void;
  onOpenSearch: () => void;
  onToggleDrawer: (open: boolean) => void;
  children: ReactNode;
}

export function PageShell({
  activeView,
  isSearchOpen,
  isDrawerOpen,
  onNavigate,
  onOpenSearch,
  onToggleDrawer,
  children,
}: PageShellProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#1D4ED8] focus:text-white focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>

      <TopBar
        activeView={activeView}
        onNavigate={onNavigate}
        onOpenSearch={onOpenSearch}
        isDrawerOpen={isDrawerOpen}
        onToggleDrawer={onToggleDrawer}
      />

      <main id="main-content" className="flex-1 w-full">
        {children}
      </main>

      <Footer onNavigate={onNavigate} onOpenSearch={onOpenSearch} />

      <MobileBottomNav
        activeView={activeView}
        isSearchOpen={isSearchOpen}
        isDrawerOpen={isDrawerOpen}
        onNavigate={onNavigate}
        onOpenSearch={onOpenSearch}
        onOpenSectionsDrawer={() => onToggleDrawer(true)}
      />
    </div>
  );
}
