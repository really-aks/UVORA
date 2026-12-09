import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';
import type { ThemeMode } from '../../theme/tokens';
import type { RouteView } from '../../types/platform';
import { AuroraBackground } from '../ui/AuroraBackground';
import { Footer } from './Footer';
import { MobileBottomNav } from './MobileBottomNav';
import { TopBar } from './TopBar';

interface PageShellProps {
  activeView: RouteView;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSelectTheme: (mode: ThemeMode) => void;
  isSearchOpen: boolean;
  isDrawerOpen: boolean;
  onNavigate: (view: RouteView) => void;
  onOpenSearch: () => void;
  onToggleDrawer: (open: boolean) => void;
  children: ReactNode;
}

const VIEW_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function PageShell({
  activeView,
  theme,
  onToggleTheme,
  onSelectTheme,
  isSearchOpen,
  isDrawerOpen,
  onNavigate,
  onOpenSearch,
  onToggleDrawer,
  children,
}: PageShellProps) {
  return (
    <div className="relative min-h-screen flex flex-col text-[#091020] dark:text-[#F8FAFC]">
      <AuroraBackground />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#2563EB] focus:text-white focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>

      <TopBar
        activeView={activeView}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onSelectTheme={onSelectTheme}
        onNavigate={onNavigate}
        onOpenSearch={onOpenSearch}
        isDrawerOpen={isDrawerOpen}
        onToggleDrawer={onToggleDrawer}
      />

      <main id="main-content" className="relative z-10 flex-1 w-full">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: VIEW_EASE }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer
        theme={theme}
        onToggleTheme={onToggleTheme}
        onSelectTheme={onSelectTheme}
        onNavigate={onNavigate}
        onOpenSearch={onOpenSearch}
      />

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
