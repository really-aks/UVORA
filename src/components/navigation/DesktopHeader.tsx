import { ArrowRight, ChevronDown, Search, Settings } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { normalizePathname } from '../../app/routing/navState';
import { DISCOVER_CATEGORIES, DISCOVER_COLLECTIONS } from '../../data/knowledge';
import { FILE_STUDIO_CATEGORIES, MULTI_FILE_WORKFLOWS } from '../../lib/files/core';
import type { ThemeMode } from '../../theme/tokens';
import { ThemeToggle } from '../ui/ThemeToggle';
import { UvoraEmblem } from '../ui/UvoraBrand';

interface DesktopHeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSearch: () => void;
}

type NavId = 'files' | 'discover' | 'how-to' | 'tech' | 'explainers';

interface NavEntry {
  id: NavId;
  label: string;
  to: string;
  accentBar: string;
  accentText: string;
  hasMenu?: boolean;
}

const PRIMARY_NAV: NavEntry[] = [
  {
    id: 'files',
    label: 'File Studio',
    to: '/files',
    accentBar: 'bg-[#0F766E] dark:bg-[#2DD4BF]',
    accentText: 'text-[#0F766E] dark:text-[#2DD4BF]',
    hasMenu: true,
  },
  {
    id: 'discover',
    label: 'Discover',
    to: '/discover',
    accentBar: 'bg-[#B45309] dark:bg-[#FBBF24]',
    accentText: 'text-[#B45309] dark:text-[#FBBF24]',
    hasMenu: true,
  },
  {
    id: 'how-to',
    label: 'How-To',
    to: '/how-to',
    accentBar: 'bg-[#15803D] dark:bg-[#4ADE80]',
    accentText: 'text-[#15803D] dark:text-[#4ADE80]',
  },
  {
    id: 'tech',
    label: 'Tech',
    to: '/tech',
    accentBar: 'bg-[#C23B2B] dark:bg-[#FB8072]',
    accentText: 'text-[#C23B2B] dark:text-[#FB8072]',
  },
  {
    id: 'explainers',
    label: 'Explainers',
    to: '/explainers',
    accentBar: 'bg-[#3730A3] dark:bg-[#A5B4FC]',
    accentText: 'text-[#3730A3] dark:text-[#A5B4FC]',
  },
];

function getActiveNavId(rawPath: string): NavId | null {
  const path = normalizePathname(rawPath);
  if (
    path === '/files' ||
    path === '/files/tools' ||
    path.startsWith('/spaces/tools/')
  ) {
    return 'files';
  }
  if (path === '/discover' || path.startsWith('/discover/')) return 'discover';
  if (path === '/how-to' || path.startsWith('/how-to/')) return 'how-to';
  if (path === '/tech' || path.startsWith('/tech/')) return 'tech';
  if (
    path === '/explainers' ||
    path.startsWith('/explainers/') ||
    path === '/explore'
  ) {
    return 'explainers';
  }
  return null;
}

/**
 * Full-Width Architectural Desktop Navigation Header (>= 1024px)
 * Strict 3-zone contract: [UVORA wordmark] — [5 single-line nav links] — [Search + Theme].
 * Includes lightweight keyboard- and touch-accessible mega menus for File Studio & Discover.
 */
export function DesktopHeader({
  theme,
  onToggleTheme,
  onOpenSearch,
}: DesktopHeaderProps) {
  const { pathname } = useLocation();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const activeId = getActiveNavId(pathname);
  const [openMenu, setOpenMenu] = useState<'files' | 'discover' | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setOpenMenu(null);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && openMenu) {
        setOpenMenu(null);
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      if (
        openMenu &&
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [openMenu]);

  const cancelClose = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleClose = () => {
    cancelClose();
    closeTimerRef.current = window.setTimeout(() => {
      setOpenMenu(null);
    }, 160);
  };

  return (
    <header
      ref={headerRef}
      onMouseLeave={scheduleClose}
      className="hidden lg:block sticky top-0 z-40 w-full pt-3 px-6 pointer-events-none"
    >
      <div className="pointer-events-auto relative w-full max-w-[1260px] mx-auto h-14 px-3 rounded-full glass-lit uv-specular-top flex items-center justify-between gap-4">
        {/* Zone 1: Brand wordmark only — single clean line */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 pl-1.5 pr-4 border-r border-[#0B1120]/10 dark:border-white/10 whitespace-nowrap shrink-0 rounded-l-full py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--uvora-accent-ring)]"
        >
          <UvoraEmblem size={24} />
          <span className="font-display text-[16px] font-bold tracking-[-0.02em] text-[#0B1120] dark:text-[#F6F8FC] whitespace-nowrap">
            UVORA
          </span>
        </Link>

        {/* Zone 2: 5 single-line primary links */}
        <nav
          data-no-ripple="true"
          aria-label="Primary navigation"
          className="flex items-center gap-0.5"
        >
          {PRIMARY_NAV.map((item) => {
            const isActive = activeId === item.id;
            const isExpanded = openMenu === item.id;
            return (
              <div
                key={item.id}
                className="relative flex items-center"
                onMouseEnter={() => {
                  cancelClose();
                  if (item.hasMenu) {
                    setOpenMenu(item.id as 'files' | 'discover');
                  } else {
                    setOpenMenu(null);
                  }
                }}
              >
                <Link
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-9 px-3.5 rounded-full inline-flex items-center gap-1 text-sm whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--uvora-accent-ring)] ${
                    isActive
                      ? `font-semibold ${item.accentText}`
                      : 'font-medium text-[#2E3748] dark:text-[#D1D8E6] hover:text-[#0F141E] dark:hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="uvora-desktop-nav-underline"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 32, mass: 0.72 }
                      }
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-full glass-crystal -z-10 overflow-hidden"
                    >
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-x-3 bottom-0 h-[2px] rounded-full ${item.accentBar}`}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-2 top-0 h-px bg-white/85 dark:bg-white/45"
                      />
                    </motion.span>
                  )}
                  <span className="relative z-10">{item.label}</span>
                  {item.hasMenu && (
                    <ChevronDown
                      className={`relative z-10 w-3.5 h-3.5 opacity-60 transition-transform duration-150 ${
                        isExpanded ? 'rotate-180 opacity-100' : ''
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </Link>
              </div>
            );
          })}
        </nav>

        {/* Zone 3: Utility cluster separated by hairline divider — Search + Theme + Settings */}
        <div className="flex items-center gap-1.5 pl-3 border-l border-[#0B1120]/10 dark:border-white/10 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Open universal search"
            className="h-9 px-3 rounded-full bg-white/50 dark:bg-white/[0.06] hover:bg-white/75 dark:hover:bg-white/[0.11] border border-[#0B1120]/10 dark:border-white/10 inline-flex items-center gap-2 text-xs font-medium text-[#2E3748] dark:text-[#E2E8F0] hover:text-[#0B1120] dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--uvora-accent-ring)]"
          >
            <Search className="w-3.5 h-3.5 opacity-80 shrink-0" aria-hidden="true" />
            <span>Search</span>
            <kbd className="uv-kbd">⌘K</kbd>
          </button>

          <ThemeToggle
            theme={theme}
            onToggle={onToggleTheme}
            variant="icon"
            className="!min-h-[36px] !min-w-[36px] !h-9 !w-9 rounded-full !bg-white/45 dark:!bg-white/[0.05] hover:!bg-white/75 dark:hover:!bg-white/[0.11] !border-[#0B1120]/10 dark:!border-white/10"
          />

          <Link
            to="/settings"
            aria-label="Settings"
            title="Settings"
            className={`h-9 w-9 rounded-full inline-flex items-center justify-center border transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--uvora-accent-ring)] ${
              normalizePathname(pathname).startsWith('/settings')
                ? 'bg-[var(--uvora-accent-soft)] border-[var(--uvora-accent)]/40 text-[var(--uvora-accent)]'
                : 'bg-white/45 dark:bg-white/[0.05] border-[#0B1120]/10 dark:border-white/10 text-[#2E3748] dark:text-[#CBD5E1] hover:bg-white/75 dark:hover:bg-white/[0.11] hover:text-[#0B1120] dark:hover:text-white'
            }`}
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Contextual Mega-Menu Panel */}
      {openMenu && (
        <div
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
          role="region"
          aria-label={
            openMenu === 'files'
              ? 'File Studio quick navigation'
              : 'Discover quick navigation'
          }
          className="pointer-events-auto uv-panel absolute left-6 right-6 top-[calc(100%+10px)] max-w-[1260px] mx-auto rounded-[24px] glass-menu uv-specular-top overflow-hidden"
        >
          <div className="w-full max-w-[1320px] mx-auto px-6 py-6">
            {openMenu === 'files' ? (
              <div className="grid grid-cols-12 gap-8">
                <div className="col-span-4 space-y-2 pr-6 border-r border-[#0F141E]/8 dark:border-[#F4F6F9]/8">
                  <p className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                    Browser-local workspace
                  </p>
                  <p className="font-display text-xl font-bold text-[#0F141E] dark:text-white leading-snug">
                    File &amp; Document Studio
                  </p>
                  <p className="text-xs text-[#5B6475] dark:text-[#8D97A8] leading-relaxed">
                    Open, inspect, convert, merge, and verify everyday files directly inside browser memory with zero remote uploads.
                  </p>
                  <div className="pt-2 flex items-center gap-4 text-xs font-semibold">
                    <Link
                      to="/files"
                      onClick={() => setOpenMenu(null)}
                      className="inline-flex items-center gap-1 text-[#0F766E] dark:text-[#2DD4BF] hover:underline underline-offset-4"
                    >
                      <span>Open Studio</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/files/tools"
                      onClick={() => setOpenMenu(null)}
                      className="text-[#394150] dark:text-[#CBD2DE] hover:underline underline-offset-4"
                    >
                      All 17 tools
                    </Link>
                  </div>
                </div>

                <div className="col-span-5 grid grid-cols-2 gap-x-6 gap-y-2">
                  {FILE_STUDIO_CATEGORIES.filter((c) => c.id !== 'sub-files-workflows').map(
                    (cat) => (
                      <Link
                        key={cat.id}
                        to={`/files/tools?category=${encodeURIComponent(cat.slug)}`}
                        onClick={() => setOpenMenu(null)}
                        className="group py-1.5 flex items-center justify-between text-sm text-[#394150] dark:text-[#CBD2DE] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors"
                      >
                        <span>{cat.shortLabel}</span>
                        <ArrowRight
                          className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all"
                          aria-hidden="true"
                        />
                      </Link>
                    )
                  )}
                </div>

                <div className="col-span-3 space-y-2 pl-6 border-l border-[#0F141E]/8 dark:border-[#F4F6F9]/8">
                  <p className="text-xs font-semibold text-[#5B6475] dark:text-[#8D97A8]">
                    Multi-file workflows
                  </p>
                  <div className="space-y-1.5">
                    {MULTI_FILE_WORKFLOWS.slice(0, 4).map((wf) => (
                      <Link
                        key={wf.id}
                        to={wf.to}
                        onClick={() => setOpenMenu(null)}
                        className="block text-xs font-medium text-[#0F141E] dark:text-[#F4F6F9] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors"
                      >
                        {wf.title}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-12 gap-8">
                <div className="col-span-4 space-y-2 pr-6 border-r border-[#0F141E]/8 dark:border-[#F4F6F9]/8">
                  <p className="text-xs font-semibold text-[#B45309] dark:text-[#FBBF24]">
                    Independent directory
                  </p>
                  <p className="font-display text-xl font-bold text-[#0F141E] dark:text-white leading-snug">
                    Discover Digital Products
                  </p>
                  <p className="text-xs text-[#5B6475] dark:text-[#8D97A8] leading-relaxed">
                    Verified real-world software, open-source utilities, and developer tools with honest limitations and direct official links.
                  </p>
                  <div className="pt-2">
                    <Link
                      to="/discover"
                      onClick={() => setOpenMenu(null)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] hover:underline underline-offset-4"
                    >
                      <span>Browse full directory</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                <div className="col-span-5 grid grid-cols-2 gap-x-6 gap-y-2">
                  {DISCOVER_CATEGORIES.slice(0, 8).map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/discover?category=${encodeURIComponent(cat.id)}`}
                      onClick={() => setOpenMenu(null)}
                      className="group py-1.5 flex items-center justify-between text-sm text-[#394150] dark:text-[#CBD2DE] hover:text-[#B45309] dark:hover:text-[#FBBF24] transition-colors"
                    >
                      <span>{cat.shortLabel}</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all"
                        aria-hidden="true"
                      />
                    </Link>
                  ))}
                </div>

                <div className="col-span-3 space-y-2 pl-6 border-l border-[#0F141E]/8 dark:border-[#F4F6F9]/8">
                  <p className="text-xs font-semibold text-[#5B6475] dark:text-[#8D97A8]">
                    Starter collections
                  </p>
                  <div className="space-y-1.5">
                    {DISCOVER_COLLECTIONS.slice(0, 4).map((col) => (
                      <Link
                        key={col.id}
                        to="/discover#discover-collections-heading"
                        onClick={() => setOpenMenu(null)}
                        className="block text-xs font-medium text-[#0F141E] dark:text-[#F4F6F9] hover:text-[#B45309] dark:hover:text-[#FBBF24] transition-colors"
                      >
                        {col.title}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
