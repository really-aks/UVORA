import { Menu, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { PLATFORM_SECTIONS } from '../../data/platformData';
import type { ThemeMode } from '../../theme/tokens';
import type { RouteView, SectionId } from '../../types/platform';
import { Button } from '../ui/Button';
import { GlassMenu, type GlassMenuItem } from '../ui/GlassMenu';
import { GlassModal } from '../ui/GlassModal';
import { ThemeToggle } from '../ui/ThemeToggle';

interface TopBarProps {
  activeView: RouteView;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSelectTheme: (mode: ThemeMode) => void;
  onNavigate: (view: RouteView) => void;
  onOpenSearch: () => void;
  isDrawerOpen: boolean;
  onToggleDrawer: (open: boolean) => void;
}

const DESKTOP_NAV_IDS: SectionId[] = [
  'tools',
  'education',
  'technology',
  'answers',
  'resources',
];

const NAV_SPRING = { type: 'spring', stiffness: 420, damping: 34 } as const;

export function TopBar({
  activeView,
  theme,
  onToggleTheme,
  onSelectTheme,
  onNavigate,
  onOpenSearch,
  isDrawerOpen,
  onToggleDrawer,
}: TopBarProps) {
  const desktopNavItems = DESKTOP_NAV_IDS.map(
    (id) => PLATFORM_SECTIONS.find((section) => section.id === id)!
  );

  const handleNavClick = (view: RouteView) => {
    onNavigate(view);
    onToggleDrawer(false);
  };

  const drawerMenuItems: GlassMenuItem[] = [
    {
      id: 'home',
      label: 'Home',
      description: 'Platform overview, six pillars, and universal search',
      active: activeView === 'home',
      onSelect: () => handleNavClick('home'),
    },
    ...PLATFORM_SECTIONS.map((section) => ({
      id: section.id,
      index: section.index,
      label: section.title,
      description: section.tagline,
      active: activeView === section.id,
      onSelect: () => handleNavClick(section.id),
    })),
  ];

  return (
    <>
      {/* Desktop: Floating Frosted Liquid Glass Dock. Mobile: Compact static top bar so only the floating bottom dock stays fixed. */}
      <header className="relative md:sticky md:top-3 z-30 px-4 sm:px-6 lg:px-8 pt-3 md:pt-0">
        <div className="relative max-w-[1160px] mx-auto h-14 md:h-[60px] px-4 md:px-5 rounded-[20px] glass-frosted flex items-center justify-between gap-6 lg:gap-8 overflow-hidden">
          {/* Delicate top specular edge refraction */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-75"
            style={{
              background:
                'linear-gradient(90deg, transparent 6%, rgba(139, 92, 246, 0.55) 30%, rgba(59, 130, 246, 0.65) 54%, rgba(34, 211, 238, 0.55) 78%, transparent 94%)',
            }}
          />

          {/* Zone 1: UVORA geometric prism emblem + wordmark */}
          <a
            href="#/"
            onClick={(event) => {
              event.preventDefault();
              handleNavClick('home');
            }}
            className="inline-flex items-center gap-2.5 font-display text-lg md:text-xl font-bold tracking-tight text-[#091020] dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-lg px-1.5 -ml-1.5"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <defs>
                <linearGradient id="uvoraMarkGrad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#8B5CF6" />
                  <stop offset="0.52" stopColor="#2563EB" />
                  <stop offset="1" stopColor="#06B6D4" />
                </linearGradient>
              </defs>
              <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#uvoraMarkGrad)" />
              <path
                d="M7.5 8.25V12.5C7.5 14.85 9.51 16.75 12 16.75C14.49 16.75 16.5 14.85 16.5 12.5V8.25"
                stroke="white"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
            </svg>
            <span>UVORA</span>
          </a>

          {/* Zone 2: 5 concise single-line links with Material 3 Tinted Glass active indicator */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            {desktopNavItems.map((section) => {
              const isActive = activeView === section.id;
              return (
                <a
                  key={section.id}
                  href={`#/${section.id}`}
                  onClick={(event) => {
                    event.preventDefault();
                    handleNavClick(section.id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative px-3.5 py-2 rounded-[12px] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                    isActive
                      ? 'text-[#091020] dark:text-white font-semibold'
                      : 'hover:text-[#091020] dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/6'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="desktop-nav-active"
                      transition={NAV_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[12px] glass-tinted -z-10"
                    />
                  )}
                  {section.title}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Compact Theme Toggle + Primary Search Action */}
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle
              theme={theme}
              onToggle={onToggleTheme}
              variant="icon"
            />

            <button
              type="button"
              onClick={onOpenSearch}
              className="hidden md:inline-flex items-center gap-2.5 min-h-[40px] px-4 py-2 text-xs font-medium text-white aurora-cta rounded-[12px] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EEF3FB] dark:focus-visible:ring-offset-[#050814]"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Search</span>
              <kbd className="font-mono text-[11px] text-white/85 pl-1.5 border-l border-white/25">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => onToggleDrawer(true)}
              aria-label="Open platform menu"
              aria-expanded={isDrawerOpen}
              className="md:hidden min-h-[44px] min-w-[44px] -mr-1.5 flex items-center justify-center rounded-[12px] text-[#091020] dark:text-slate-100 hover:bg-slate-900/6 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Deep Glass Navigation Sheet */}
      <GlassModal
        isOpen={isDrawerOpen}
        onClose={() => onToggleDrawer(false)}
        ariaLabel="UVORA Sections Menu"
        placement="bottom"
      >
        <div className="px-5 py-3.5 flex items-center justify-between border-b border-slate-900/10 dark:border-white/10">
          <div>
            <p className="font-display text-lg font-bold text-[#091020] dark:text-white">
              UVORA Sections
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              One place. Endless possibilities.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onToggleDrawer(false)}
            aria-label="Close menu"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-900/6 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto px-3.5 py-2.5">
          <GlassMenu items={drawerMenuItems} ariaLabel="UVORA sections" />
        </div>

        <div className="p-4 border-t border-slate-900/10 dark:border-white/10 bg-slate-100/50 dark:bg-slate-950/50 space-y-3 pb-safe">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Appearance
            </span>
            <ThemeToggle
              theme={theme}
              onToggle={onToggleTheme}
              onSelect={onSelectTheme}
              variant="segmented"
            />
          </div>

          <Button
            variant="primary"
            className="w-full min-h-[48px]"
            onClick={() => {
              onToggleDrawer(false);
              onOpenSearch();
            }}
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>Search All of UVORA</span>
          </Button>
        </div>
      </GlassModal>
    </>
  );
}
