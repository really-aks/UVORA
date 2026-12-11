import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Footer } from '../../components/layout/Footer';
import { MobileBottomNav } from '../../components/layout/MobileBottomNav';
import { SlideGlassDrawer } from '../../components/layout/SlideGlassDrawer';
import { DesktopSidebar } from '../../components/navigation/DesktopSidebar';
import { TopContextBar } from '../../components/navigation/TopContextBar';
import { AuroraBackground } from '../../components/ui/AuroraBackground';
import { useDocumentMetadata } from '../../hooks/useDocumentMetadata';
import { useAppUI } from '../providers/AppUIContext';

/**
 * Reusable Phase 2 Application Shell
 * - Desktop (>= 1024px): Persistent adaptive frosted sidebar + contextual breadcrumb top bar.
 * - Mobile (< 1024px): Compact top bar + 5-destination Click + Slide bottom nav + left-edge slide drawer.
 * - Preserves Aurora backdrop, skip-to-content accessibility, and scroll-to-top on route change.
 */
export function AppShell() {
  useDocumentMetadata();
  const { pathname } = useLocation();
  const {
    theme,
    toggleTheme,
    selectTheme,
    openSearch,
    isDrawerOpen,
    setDrawerOpen,
  } = useAppUI();

  const edgeTouchStartX = useRef<number | null>(null);

  // Scroll to top cleanly on route navigation, respecting reduced motion
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'instant' as ScrollBehavior });
  }, [pathname]);

  return (
    <div className="relative min-h-screen flex text-[#0A1124] dark:text-[#F8FAFC]">
      <AuroraBackground />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#2563EB] focus:text-white focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>

      {/* Invisible Left-Edge Swipe Handle to Slide Open the Glass Drawer on Mobile */}
      <div
        aria-hidden="true"
        onTouchStart={(event) => {
          edgeTouchStartX.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchMove={(event) => {
          if (edgeTouchStartX.current === null || isDrawerOpen) return;
          const currentX = event.touches[0]?.clientX ?? 0;
          if (currentX - edgeTouchStartX.current > 36) {
            edgeTouchStartX.current = null;
            setDrawerOpen(true);
          }
        }}
        onTouchEnd={() => {
          edgeTouchStartX.current = null;
        }}
        className="fixed left-0 top-16 bottom-[calc(6.25rem+env(safe-area-inset-bottom,0px))] md:bottom-[calc(6.75rem+env(safe-area-inset-bottom,0px))] w-4 z-30 lg:hidden"
      />

      {/* Desktop Adaptive Sidebar */}
      <DesktopSidebar
        theme={theme}
        onToggleTheme={toggleTheme}
        onSelectTheme={selectTheme}
        onOpenSearch={() => openSearch('')}
      />

      {/* Main Content Column — includes responsive safe-area clearance above mobile bottom dock */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col min-h-screen pb-mobile-nav-safe">
        <TopContextBar
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenSearch={() => openSearch('')}
          isDrawerOpen={isDrawerOpen}
          onOpenDrawer={() => setDrawerOpen(true)}
        />

        <main
          id="main-content"
          className="flex-1 w-full max-w-[1140px] mx-auto px-4 sm:px-6 pt-4 md:pt-6"
        >
          <Outlet />
        </main>

        <Footer />
      </div>

      {/* 5-Destination Click + Slide Mobile Navigation */}
      <MobileBottomNav />

      {/* Slide-In Liquid Glass Navigation Drawer */}
      <SlideGlassDrawer
        isOpen={isDrawerOpen}
        theme={theme}
        onClose={() => setDrawerOpen(false)}
        onOpenSearch={() => openSearch('')}
        onToggleTheme={toggleTheme}
        onSelectTheme={selectTheme}
      />
    </div>
  );
}
