import {
  Bookmark,
  ChevronDown,
  Compass,
  Home,
  LayoutGrid,
  MoreHorizontal,
  Search,
  Settings,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import {
  getActivePrimaryNav,
  getActiveSpaceId,
  isSidebarMoreActive,
  isSidebarSettingsActive,
  normalizePathname,
} from '../../app/routing/navState';
import {
  PLATFORM_SECTIONS,
  getEntriesBySection,
  getSpacePath,
} from '../../data/platformData';
import type { ThemeMode } from '../../theme/tokens';
import { ThemeToggle } from '../ui/ThemeToggle';
import { SECTION_VISUALS, UvoraEmblem } from '../ui/UvoraBrand';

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
  const [spacesExpanded, setSpacesExpanded] = useState(true);

  const normalized = normalizePathname(pathname);
  const activePrimary = getActivePrimaryNav(normalized);
  const activeSpaceId = getActiveSpaceId(normalized);

  const isHome = activePrimary === 'home';
  const isDiscover = activePrimary === 'discover';
  const isSpacesRoot = normalized === '/spaces';
  const isInSpaces = activePrimary === 'spaces';
  const isLibrary = activePrimary === 'library';
  const isSettings = isSidebarSettingsActive(normalized);
  const isMore = isSidebarMoreActive(normalized);

  const navLinkClass = (active: boolean) =>
    `min-h-[42px] px-3 rounded-[14px] flex items-center justify-between gap-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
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
                One place. Endless possibilities.
              </span>
            </div>
          </Link>

          {/* Global Search Trigger */}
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

        {/* Scrollable Primary Navigation */}
        <nav
          aria-label="Main destinations"
          className="flex-1 overflow-y-auto no-scrollbar px-2.5 py-3 space-y-1"
        >
          <Link
            to="/"
            aria-current={isHome ? 'page' : undefined}
            className={navLinkClass(isHome)}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Home</span>
            </span>
          </Link>

          <Link
            to="/discover"
            aria-current={isDiscover ? 'page' : undefined}
            className={navLinkClass(isDiscover)}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Discover</span>
            </span>
          </Link>

          {/* Spaces Group with Expandable Sub-tree */}
          <div className="pt-0.5">
            <div className="flex items-center gap-1">
              <Link
                to="/spaces"
                aria-current={isSpacesRoot ? 'page' : undefined}
                className={`flex-1 ${navLinkClass(isSpacesRoot || (isInSpaces && !spacesExpanded))}`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <LayoutGrid className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Spaces</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setSpacesExpanded((prev) => !prev)}
                aria-label={spacesExpanded ? 'Collapse Spaces list' : 'Expand Spaces list'}
                aria-expanded={spacesExpanded}
                className="min-h-[38px] min-w-[34px] rounded-[11px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/6 hover:text-[#0A1124] dark:hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
              >
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    spacesExpanded ? 'rotate-0' : '-rotate-90'
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>

            {spacesExpanded && (
              <div className="mt-1 ml-3 pl-2.5 border-l border-slate-900/10 dark:border-white/10 space-y-0.5">
                {PLATFORM_SECTIONS.map((section) => {
                  const visual = SECTION_VISUALS[section.id];
                  const Icon = visual.icon;
                  const path = getSpacePath(section.id);
                  const active = activeSpaceId === section.id;
                  const count = getEntriesBySection(section.id).length;

                  return (
                    <Link
                      key={section.id}
                      to={path}
                      aria-current={active ? 'page' : undefined}
                      className={`min-h-[36px] px-2.5 rounded-[11px] flex items-center justify-between gap-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                        active
                          ? 'bg-slate-900/7 dark:bg-white/10 text-[#0A1124] dark:text-white font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/6 hover:text-[#0A1124] dark:hover:text-slate-100 font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            active ? visual.accentText : 'text-slate-500 dark:text-slate-400'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{section.title}</span>
                      </span>
                      <span className="font-mono text-[10.5px] text-slate-400 dark:text-slate-500 tabular-nums">
                        {count}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <Link
            to="/library"
            aria-current={isLibrary ? 'page' : undefined}
            className={navLinkClass(isLibrary)}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Bookmark className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Library</span>
            </span>
          </Link>
        </nav>

        {/* Pinned Utility Footer */}
        <div className="p-2.5 border-t border-slate-900/8 dark:border-white/10 space-y-1">
          <Link
            to="/settings"
            aria-current={isSettings ? 'page' : undefined}
            className={navLinkClass(isSettings)}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Settings</span>
            </span>
          </Link>

          <Link
            to="/more"
            aria-current={isMore ? 'page' : undefined}
            className={navLinkClass(isMore)}
          >
            <span className="flex items-center gap-2.5 truncate">
              <MoreHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>More</span>
            </span>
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
