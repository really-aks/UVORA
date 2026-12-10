import { Link } from 'react-router';

/**
 * Quiet minimal app footer — keeps UVORA calm, uncluttered, and clear of the mobile dock.
 */
export function Footer() {
  return (
    <footer className="relative z-10 mt-10 pb-24 lg:pb-8 px-4 sm:px-6">
      <div className="max-w-[1140px] mx-auto pt-4 border-t border-slate-900/8 dark:border-white/8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Link
          to="/"
          className="font-display font-semibold text-slate-700 dark:text-slate-300 hover:text-[#2563EB] dark:hover:text-cyan-300 transition-colors focus-visible:outline-none focus-visible:underline"
        >
          UVORA · One place. Endless possibilities.
        </Link>
        <div className="flex items-center gap-4">
          <Link
            to="/about"
            className="hover:text-[#0A1124] dark:hover:text-white transition-colors"
          >
            About
          </Link>
          <Link
            to="/legal/privacy"
            className="hover:text-[#0A1124] dark:hover:text-white transition-colors"
          >
            Privacy
          </Link>
          <Link
            to="/legal/terms"
            className="hover:text-[#0A1124] dark:hover:text-white transition-colors"
          >
            Terms
          </Link>
          <span>© {new Date().getFullYear()} UVORA</span>
        </div>
      </div>
    </footer>
  );
}
