import { Menu, Search, X, ChevronRight } from 'lucide-react';
import { useEffect } from 'react';
import { PLATFORM_SECTIONS } from '../../data/platformData';
import type { RouteView, SectionId } from '../../types/platform';

interface TopBarProps {
  activeView: RouteView;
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

export function TopBar({
  activeView,
  onNavigate,
  onOpenSearch,
  isDrawerOpen,
  onToggleDrawer,
}: TopBarProps) {
  const desktopNavItems = DESKTOP_NAV_IDS.map(
    (id) => PLATFORM_SECTIONS.find((section) => section.id === id)!
  );

  useEffect(() => {
    if (!isDrawerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onToggleDrawer(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawerOpen, onToggleDrawer]);

  const handleNavClick = (view: RouteView) => {
    onNavigate(view);
    onToggleDrawer(false);
  };

  return (
    <>
      {/* Desktop: sticky 3-zone header. Mobile: static compact header so only the 56px bottom nav is fixed (stays well under 15% sticky cap). */}
      <header className="relative md:sticky md:top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <a
            href="#/"
            onClick={(event) => {
              event.preventDefault();
              handleNavClick('home');
            }}
            className="font-display text-xl font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-md px-1 -ml-1"
          >
            UVORA
          </a>

          {/* Zone 2: 5 concise single-line text links (desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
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
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded ${
                    isActive
                      ? 'text-[#0F172A] font-semibold after:absolute after:left-0 after:right-0 after:-bottom-[19px] after:h-[2px] after:bg-[#1D4ED8]'
                      : 'hover:text-[#0F172A] hover:underline underline-offset-4 decoration-slate-300'
                  }`}
                >
                  {section.title}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action (Desktop Search / Mobile Menu trigger) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="hidden md:inline-flex items-center gap-2.5 min-h-[40px] px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Search</span>
              <kbd className="font-mono text-[11px] text-blue-100/90 pl-1 border-l border-blue-400/40">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => onToggleDrawer(true)}
              aria-label="Open platform menu"
              aria-expanded={isDrawerOpen}
              className="md:hidden min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#0F172A] hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer / Bottom Sheet */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex flex-col justify-end bg-slate-950/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="UVORA Sections Menu"
          onClick={() => onToggleDrawer(false)}
        >
          <div
            className="bg-white rounded-t-3xl border-t border-slate-200 max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Drag handle affordance */}
            <div className="pt-3 pb-1 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-slate-300" aria-hidden="true" />
            </div>

            <div className="px-5 py-3 flex items-center justify-between border-b border-slate-100">
              <div>
                <p className="font-display text-lg font-bold text-[#0F172A]">
                  UVORA Sections
                </p>
                <p className="text-xs text-slate-500">
                  One place. Endless possibilities.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleDrawer(false)}
                aria-label="Close menu"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="overflow-y-auto px-4 py-3 divide-y divide-slate-100">
              <button
                type="button"
                onClick={() => handleNavClick('home')}
                className={`w-full min-h-[56px] px-3 py-3 flex items-center justify-between text-left rounded-xl transition-colors ${
                  activeView === 'home'
                    ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'text-[#0F172A] hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className="text-sm font-semibold">Home</div>
                  <div className="text-xs text-slate-500">Platform overview and search</div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              </button>

              {PLATFORM_SECTIONS.map((section) => {
                const isActive = activeView === section.id;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => handleNavClick(section.id)}
                    className={`w-full min-h-[60px] px-3 py-3 flex items-center justify-between text-left rounded-xl transition-colors ${
                      isActive
                        ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'text-[#0F172A] hover:bg-slate-50'
                    }`}
                  >
                    <div className="pr-3">
                      <div className="text-sm font-semibold">
                        <span className="font-mono text-xs text-slate-400 mr-2 tabular-nums">
                          {section.index}
                        </span>
                        {section.title}
                      </div>
                      <div className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                        {section.tagline}
                      </div>
                    </div>
                    <ChevronRight
                      className="w-4 h-4 text-slate-400 shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 pb-safe">
              <button
                type="button"
                onClick={() => {
                  onToggleDrawer(false);
                  onOpenSearch();
                }}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#1D4ED8] text-white text-sm font-medium flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>Search All of UVORA</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
