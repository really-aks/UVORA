import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Footer } from '../../components/layout/Footer';
import { MobileBottomNav } from '../../components/layout/MobileBottomNav';
import { DesktopHeader } from '../../components/navigation/DesktopHeader';
import { TopContextBar } from '../../components/navigation/TopContextBar';
import { AuroraBackground } from '../../components/ui/AuroraBackground';
import { BackToTopPill } from '../../components/ui/BackToTopPill';
import { KeyboardShortcutsModal } from '../../components/ui/KeyboardShortcutsModal';
import { OfflineIndicator } from '../../components/ui/OfflineIndicator';
import { useDocumentMetadata } from '../../hooks/useDocumentMetadata';
import { useAppUI } from '../providers/AppUIContext';
import { getNavExiting, subscribeNavExiting } from '../routing/smoothNavSignal';
import { ErrorBoundary } from './ErrorBoundary';

/**
 * UVORA Fluid Digital Architecture Application Shell
 * - Desktop (>= 1024px): Full-width 3-zone sticky architectural top header with contextual dropdowns.
 * - Mobile (< 1024px): Lean sticky mobile header + Apple-style floating Liquid Glass bottom dock.
 * - Content container stretches cleanly to 1320px so workspaces & magazines breathe on desktop.
 */
export function AppShell() {
  useDocumentMetadata();
  const { pathname, hash } = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const { theme, toggleTheme, openSearch } = useAppUI();
  const [isPageExiting, setIsPageExiting] = useState(getNavExiting);

  useEffect(() => {
    return subscribeNavExiting(setIsPageExiting);
  }, []);

  useEffect(() => {
    if (hash) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? 'auto' : ('instant' as ScrollBehavior),
    });
  }, [pathname, hash]);

  return (
    <div className="relative min-h-screen flex flex-col overflow-x-clip text-[#0F141E] dark:text-[#F4F6F9]">
      <AuroraBackground />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-[8px] focus:bg-[#6D28D9] focus:text-white focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>

      {/* Desktop Top Header (>= 1024px) */}
      <DesktopHeader
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenSearch={() => openSearch()}
      />

      {/* Mobile Header (< 1024px) */}
      <TopContextBar
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenSearch={() => openSearch()}
      />

      {/* Main Content Area */}
      <main
        id="main-content"
        tabIndex={-1}
        className="relative z-10 flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 pt-6 md:pt-10 pb-mobile-nav-safe focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F766E]/45 dark:focus-visible:ring-[#2DD4BF]/45"
      >
        <ErrorBoundary resetKey={pathname} variant="route">
          <motion.div
            key={pathname}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.99 }}
            animate={
              isPageExiting && !prefersReducedMotion
                ? { opacity: 0.36, y: -8, scale: 0.99 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            transition={{
              duration: prefersReducedMotion ? 0 : isPageExiting ? 0.19 : 0.44,
              ease: isPageExiting ? [0.4, 0, 1, 1] : [0.22, 1, 0.36, 1],
            }}
          >
            <Outlet />
          </motion.div>
        </ErrorBoundary>
      </main>

      <Footer />

      {/* Mobile 5-Destination Floating Bottom Dock */}
      <MobileBottomNav />

      {/* Quiet Global Utilities */}
      <OfflineIndicator />
      <BackToTopPill />
      <KeyboardShortcutsModal />
    </div>
  );
}
