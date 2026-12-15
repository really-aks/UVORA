import { motion, useReducedMotion } from 'motion/react';
import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Footer } from '../../components/layout/Footer';
import { MobileBottomNav } from '../../components/layout/MobileBottomNav';
import { DesktopSidebar } from '../../components/navigation/DesktopSidebar';
import { TopContextBar } from '../../components/navigation/TopContextBar';
import { AuroraBackground } from '../../components/ui/AuroraBackground';
import { useDocumentMetadata } from '../../hooks/useDocumentMetadata';
import { useAppUI } from '../providers/AppUIContext';
import { ErrorBoundary } from './ErrorBoundary';

/**
 * UVORA Application Shell
 * - Desktop (>= 1024px): Persistent adaptive frosted sidebar + contextual breadcrumb top bar.
 * - Mobile (< 1024px): Clean contextual top bar + 5-destination Adaptive Liquid Glass Dock.
 * - Zero slide-out drawer overlays or hidden edge swipe traps.
 */
export function AppShell() {
  useDocumentMetadata();
  const { pathname } = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const {
    theme,
    toggleTheme,
    selectTheme,
    openSearch,
  } = useAppUI();

  // Scroll to top cleanly on route navigation, respecting reduced motion
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : ('instant' as ScrollBehavior) });
  }, [pathname]);

  return (
    <div className="relative min-h-screen flex overflow-x-clip text-[#0A1124] dark:text-[#F8FAFC]">
      <AuroraBackground />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#2563EB] focus:text-white focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>

      {/* Desktop Adaptive Sidebar */}
      <DesktopSidebar
        theme={theme}
        onToggleTheme={toggleTheme}
        onSelectTheme={selectTheme}
        onOpenSearch={() => openSearch()}
      />

      {/* Main Content Column — includes responsive safe-area clearance above mobile bottom dock */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col min-h-screen pb-mobile-nav-safe">
        <TopContextBar
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenSearch={() => openSearch()}
        />

        <main
          id="main-content"
          className="flex-1 w-full max-w-[1140px] mx-auto px-4 sm:px-6 pt-3.5 md:pt-6"
        >
          <ErrorBoundary resetKey={pathname} variant="route">
            <motion.div
              key={pathname}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              <Outlet />
            </motion.div>
          </ErrorBoundary>
        </main>

        <Footer />
      </div>

      {/* 5-Destination Adaptive Liquid Glass Mobile Dock */}
      <MobileBottomNav />
    </div>
  );
}
