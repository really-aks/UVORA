import {
  BookOpen,
  Compass,
  FolderOpen,
  GraduationCap,
  HelpCircle,
  Home,
  Info,
  Mail,
  Newspaper,
  Search,
  Settings,
} from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { normalizePathname } from '../../app/routing/navState';
import type { ThemeMode } from '../../theme/tokens';
import { ThemeToggle } from '../ui/ThemeToggle';
import { UvoraEmblem } from '../ui/UvoraBrand';

interface DesktopSidebarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSelectTheme: (mode: ThemeMode) => void;
  onOpenSearch: () => void;
}

export function DesktopSidebar({
  theme,
  onToggleTheme,
  onSelectTheme,
  onOpenSearch,
}: DesktopSidebarProps) {
  const { pathname } = useLocation();
  const normalized = normalizePathname(pathname);

  const isHome = normalized === '/';
  const isStudio =
    normalized === '/files' ||
    normalized === '/files/tools' ||
    normalized.startsWith('/spaces/tools/');
  const isDiscover =
    normalized === '/discover' || normalized.startsWith('/discover/');
  const isHowTo = normalized === '/how-to' || normalized.startsWith('/how-to/');
  const isTech = normalized === '/tech' || normalized.startsWith('/tech/');
  const isExplainers =
    normalized === '/explainers' ||
    normalized.startsWith('/explainers/') ||
    normalized === '/explore';

  const isHelp = normalized === '/help';
  const isAbout = normalized === '/about';
  const isContact = normalized === '/contact' || normalized === '/feedback';
  const isSettings = normalized === '/settings' || normalized.startsWith('/settings/');

  const navLinkClass = (active: boolean) =>
    `min-h-[42px] px-3 rounded-[14px] flex items-center gap-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
      active
        ? 'glass-tinted text-[#0A1124] dark:text-white font-semibold'
        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/6 hover:text-[#0A1124] dark:hover:text-white font-medium'
    }`;

  return (
    <aside
      aria-label="Primary sidebar navigation"
      className="hidden lg:flex flex-col w-[248px] shrink-0 sticky top-0 h-screen p-3.5 z-30"
    >
      <div className="flex-1 flex flex-col rounded-[26px] glass-frosted overflow-hidden">
        {/* Brand Header */}
        <div className="px-4 pt-4 pb-3 border-b border-slate-900/8 dark:border-white/10">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 rounded-xl py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <UvoraEmblem size={28} />
            <div className="min-w-0">
              <span className="font-display text-lg font-bold tracking-tight text-[#0A1124] dark:text-white block leading-none">
                UVORA
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                Knowledge & File Studio
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Open universal search"
            className="mt-3 w-full min-h-[42px] px-3 rounded-[14px] glass-ambient hover:bg-slate-900/5 dark:hover:bg-white/8 flex items-center justify-between gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <span className="flex items-center gap-2 truncate">
              <Search
                className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-300 shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">Search UVORA…</span>
            </span>
            <kbd className="font-mono text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* V1 Primary Destinations */}
        <nav
          aria-label="Main destinations"
          className="flex-1 overflow-y-auto no-scrollbar px-2.5 py-3 space-y-1"
        >
          <Link to="/" aria-current={isHome ? 'page' : undefined} className={navLinkClass(isHome)}>
            <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Home</span>
          </Link>

          <Link
            to="/files"
            aria-current={isStudio ? 'page' : undefined}
            className={navLinkClass(isStudio)}
          >
            <FolderOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>File Studio</span>
          </Link>

          <div className="pt-3 pb-1 px-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
              Knowledge
            </p>
          </div>

          <Link
            to="/discover"
            aria-current={isDiscover ? 'page' : undefined}
            className={navLinkClass(isDiscover)}
          >
            <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Discover</span>
          </Link>

          <Link
            to="/how-to"
            aria-current={isHowTo ? 'page' : undefined}
            className={navLinkClass(isHowTo)}
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>How-To</span>
          </Link>

          <Link
            to="/tech"
            aria-current={isTech ? 'page' : undefined}
            className={navLinkClass(isTech)}
          >
            <Newspaper className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Tech</span>
          </Link>

          <Link
            to="/explainers"
            aria-current={isExplainers ? 'page' : undefined}
            className={navLinkClass(isExplainers)}
          >
            <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Explainers</span>
          </Link>
        </nav>

        {/* Pinned Utility Footer */}
        <div className="p-2.5 border-t border-slate-900/8 dark:border-white/10 space-y-0.5">
          <Link
            to="/help"
            aria-current={isHelp ? 'page' : undefined}
            className={navLinkClass(isHelp)}
          >
            <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Help</span>
          </Link>

          <Link
            to="/about"
            aria-current={isAbout ? 'page' : undefined}
            className={navLinkClass(isAbout)}
          >
            <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>About</span>
          </Link>

          <Link
            to="/contact"
            aria-current={isContact ? 'page' : undefined}
            className={navLinkClass(isContact)}
          >
            <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Contact</span>
          </Link>

          <Link
            to="/settings"
            aria-current={isSettings ? 'page' : undefined}
            className={navLinkClass(isSettings)}
          >
            <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Settings</span>
          </Link>

          <div className="pt-2 px-0.5">
            <ThemeToggle
              theme={theme}
              onToggle={onToggleTheme}
              onSelect={onSelectTheme}
              variant="segmented"
              className="w-full"
            />
          </div>
        </div>
      </div>
    </aside>
  );
}
