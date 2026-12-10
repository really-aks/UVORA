import { Link } from 'react-router';

/**
 * Quiet minimal app footer — clears the floating mobile bottom bar via AppShell's
 * `.pb-mobile-nav-safe` container and keeps every link comfortable to tap (>= 44px).
 */
export function Footer() {
  return (
    <footer className="relative z-10 mt-10 pt-2 pb-4 lg:pb-8 px-4 sm:px-6">
      <div className="max-w-[1140px] mx-auto pt-4 border-t border-slate-900/8 dark:border-white/8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Link
          to="/"
          className="min-h-[44px] inline-flex items-center px-1 font-display font-semibold text-slate-700 dark:text-slate-300 hover:text-[#2563EB] dark:hover:text-cyan-300 transition-colors focus-visible:outline-none focus-visible:underline"
        >
          UVORA · One place. Endless possibilities.
        </Link>

        <div className="flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5">
          <Link
            to="/about"
            className="min-h-[44px] inline-flex items-center px-2.5 rounded-lg hover:text-[#0A1124] dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            About
          </Link>
          <Link
            to="/legal/privacy"
            className="min-h-[44px] inline-flex items-center px-2.5 rounded-lg hover:text-[#0A1124] dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            Privacy
          </Link>
          <Link
            to="/legal/terms"
            className="min-h-[44px] inline-flex items-center px-2.5 rounded-lg hover:text-[#0A1124] dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            Terms
          </Link>
          <span className="px-2">© {new Date().getFullYear()} UVORA</span>
        </div>
      </div>
    </footer>
  );
}
