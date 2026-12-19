import { Link } from 'react-router';

/**
 * Quiet minimal V1 footer linking core policy, editorial, and support pages.
 */
export function Footer() {
  const linkClass =
    'min-h-[44px] inline-flex items-center px-2.5 rounded-lg hover:text-[#0A1124] dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]';

  return (
    <footer className="relative z-10 mt-10 pt-2 pb-4 lg:pb-8 px-4 sm:px-6 print:hidden">
      <div className="max-w-[1140px] mx-auto pt-4 border-t border-slate-900/8 dark:border-white/8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Link
          to="/"
          className="min-h-[44px] inline-flex items-center px-1 font-display font-semibold text-slate-700 dark:text-slate-300 hover:text-[#2563EB] dark:hover:text-cyan-300 transition-colors focus-visible:outline-none focus-visible:underline"
        >
          UVORA · One identity. Multiple visual worlds.
        </Link>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5"
        >
          <Link to="/about" className={linkClass}>
            About
          </Link>
          <Link to="/editorial-policy" className={linkClass}>
            Editorial Policy
          </Link>
          <Link to="/copyright" className={linkClass}>
            Copyright
          </Link>
          <Link to="/help" className={linkClass}>
            Help
          </Link>
          <Link to="/contact" className={linkClass}>
            Contact
          </Link>
          <Link to="/privacy" className={linkClass}>
            Privacy
          </Link>
          <Link to="/terms" className={linkClass}>
            Terms
          </Link>
          <span className="px-2">© {new Date().getFullYear()} UVORA</span>
        </nav>
      </div>
    </footer>
  );
}
