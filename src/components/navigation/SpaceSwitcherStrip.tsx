import { Link, useLocation } from 'react-router';
import { getActiveSpaceId } from '../../app/routing/navState';
import { PLATFORM_SECTIONS, getSpacePath } from '../../data/platformData';
import { SECTION_VISUALS } from '../ui/UvoraBrand';

/**
 * Compact, route-derived Space Switcher Strip for direct Space-to-Space jumping
 * without any hidden drawer or overlay. Active state is strictly derived from
 * the React Router pathname.
 */
export function SpaceSwitcherStrip() {
  const { pathname } = useLocation();
  const activeSpaceId = getActiveSpaceId(pathname);

  return (
    <nav
      aria-label="Switch Space"
      className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 -mx-1 px-1"
    >
      {PLATFORM_SECTIONS.map((space) => {
        const visual = SECTION_VISUALS[space.id];
        const Icon = visual.icon;
        const isActive = activeSpaceId === space.id;

        return (
          <Link
            key={space.id}
            to={getSpacePath(space.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl inline-flex items-center gap-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
              isActive
                ? 'bg-[#2563EB] text-white shadow-sm'
                : 'surface-subtle text-slate-700 dark:text-slate-200 hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.11] active:scale-[0.98]'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{space.title}</span>
          </Link>
        );
      })}
    </nav>
  );
}
