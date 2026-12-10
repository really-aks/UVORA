import { Search } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { CSSProperties } from 'react';
import type { CoreSpaceId } from '../../types/platform';

export interface DockSearchPillProps {
  isSearchOpen: boolean;
  onOpenSearch: (initialQuery?: string, initialScope?: 'all' | CoreSpaceId) => void;
  gridStyle: CSSProperties;
}

const MORPH_SPRING = {
  type: 'spring',
  stiffness: 380,
  damping: 32,
  mass: 0.85,
} as const;

const REDUCED_TRANSITION = {
  duration: 0.08,
  ease: 'linear',
} as const;

/**
 * Compressed-State Universal Search Pill
 * Occupies the central flexible slot between the Active Destination Circle (left)
 * and the conditional Contextual Action Circle (right), smoothly widening across
 * `grid-column: 2 / -1` when no contextual action is registered.
 * Opens the existing UniversalSearchModal directly.
 */
export function DockSearchPill({
  isSearchOpen,
  onOpenSearch,
  gridStyle,
}: DockSearchPillProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const transition = prefersReducedMotion ? REDUCED_TRANSITION : MORPH_SPRING;

  return (
    <motion.div
      layout={prefersReducedMotion ? false : true}
      initial={
        prefersReducedMotion
          ? { opacity: 0 }
          : { opacity: 0, scaleX: 0.88, scaleY: 0.94 }
      }
      animate={{ opacity: 1, scaleX: 1, scaleY: 1 }}
      transition={transition}
      style={{ ...gridStyle, borderRadius: 9999 }}
      className="relative min-w-0 w-full h-[var(--dock-circle)] glass-dock-search overflow-hidden flex items-center"
    >
      {/* Subtle top specular refraction rim */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 top-0 h-px opacity-75"
        style={{
          background:
            'linear-gradient(90deg, transparent 8%, rgba(168, 85, 247, 0.52) 32%, rgba(59, 130, 246, 0.68) 54%, rgba(34, 211, 238, 0.52) 78%, transparent 92%)',
        }}
      />

      {/* Primary Universal Search Trigger */}
      <button
        type="button"
        onClick={() => onOpenSearch('', 'all')}
        aria-label="Open universal search"
        aria-haspopup="dialog"
        aria-expanded={isSearchOpen}
        className="relative z-10 flex-1 min-w-0 h-full px-3 min-[375px]:px-3.5 flex items-center gap-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] rounded-full"
      >
        <motion.span
          layout={prefersReducedMotion ? false : 'position'}
          transition={transition}
          className="shrink-0 flex items-center justify-center"
        >
          <Search
            className="w-4 h-4 text-[#2563EB] dark:text-[#38BDF8]"
            aria-hidden="true"
          />
        </motion.span>

        <motion.span
          layout={prefersReducedMotion ? false : 'position'}
          transition={transition}
          className="min-w-0 flex-1 truncate text-[13px] min-[375px]:text-[13.5px] font-medium text-slate-700 dark:text-slate-200"
        >
          Search UVORA…
        </motion.span>
      </button>
    </motion.div>
  );
}
