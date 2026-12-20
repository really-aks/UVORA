import { Search } from 'lucide-react';
import type { CoreSpaceId } from '../../types/platform';

export interface DockSearchPillProps {
  isSearchOpen: boolean;
  isVisible: boolean;
  onOpenSearch: (initialQuery?: string, initialScope?: 'all' | CoreSpaceId) => void;
}

/**
 * Compressed-State Universal Search Pill Trigger
 * Rendered inside AdaptiveGlassDock's persistently-mounted frosted capsule so
 * backdrop-filter blur stays active continuously while gliding open and closed.
 * Keeps smooth press/slide animation focused specifically on Search.
 */
export function DockSearchPill({
  isSearchOpen,
  isVisible,
  onOpenSearch,
}: DockSearchPillProps) {
  return (
    <button
      type="button"
      tabIndex={isVisible ? undefined : -1}
      onClick={() => onOpenSearch('', 'all')}
      aria-label="Open universal search"
      aria-haspopup="dialog"
      aria-expanded={isSearchOpen}
      className={`w-full h-full px-3.5 flex items-center gap-2.5 text-left whitespace-nowrap cursor-pointer rounded-full active:scale-[0.97] dock-inner-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--uvora-accent-ring)] ${
        isVisible
          ? 'opacity-100 translate-x-0'
          : 'opacity-0 translate-x-3 pointer-events-none'
      }`}
    >
      <span className="shrink-0 flex items-center justify-center">
        <Search
          className="w-4 h-4 text-[#6D28D9] dark:text-[#A78BFA]"
          aria-hidden="true"
        />
      </span>

      <span className="min-w-0 flex-1 truncate text-[13px] min-[375px]:text-[13.5px] font-medium text-[#222C3F] dark:text-[#E2E8F0]">
        Search UVORA…
      </span>
    </button>
  );
}
