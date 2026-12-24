import { Link } from 'react-router';
import { ACTIVE_FILE_STUDIO_PRODUCTS } from '../../lib/files/core';
import { UvoraEmblem } from '../ui/UvoraBrand';

/**
 * Editorial Multi-Column Footer
 * Clear site topology across File Studio, Knowledge publications, and Standards/Support.
 * Dynamically reflects tool counts and respects mobile bottom-dock safe area insets.
 */
export function Footer() {
  const linkClass =
    'py-1 text-sm text-[#4C5565] dark:text-[#98A2B3] hover:text-[#141821] dark:hover:text-[#F2F4F7] transition-colors focus-visible:outline-none focus-visible:underline underline-offset-4';

  const headingClass =
    'font-display text-[13px] font-semibold tracking-[-0.01em] text-[#141821] dark:text-[#F2F4F7]';

  return (
    <footer className="relative z-10 mt-24 border-t border-[#141821]/[0.12] dark:border-white/[0.1] bg-[#F1EFEA] dark:bg-[#090B0F] print:hidden">
      <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 pt-14 pb-[calc(9.25rem+env(safe-area-inset-bottom,0px))] lg:pb-12 space-y-12">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-8 md:gap-10">
          {/* Brand summary */}
          <div className="col-span-2 md:col-span-4 space-y-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--uvora-accent-ring)] rounded-md"
            >
              <UvoraEmblem size={24} />
              <span className="font-display text-[17px] font-bold tracking-[-0.025em] text-[#141821] dark:text-[#F2F4F7]">
                UVORA
              </span>
            </Link>
            <p className="font-serif italic text-[17px] text-[#2D3442] dark:text-[#CFD6E2] leading-snug">
              One place. Endless possibilities.
            </p>
            <p className="text-sm text-[#4C5565] dark:text-[#98A2B3] leading-relaxed max-w-xs">
              Browser-local File &amp; Document Studio paired with an independent directory, practical guides, and source-linked technology publishing.
            </p>
            <p className="font-mono text-[11px] text-[#0F766E] dark:text-[#2DD4BF] tabular-nums pt-0.5">
              Files processed locally · 0 file bytes uploaded
            </p>
          </div>

          {/* Studio */}
          <div className="col-span-1 md:col-span-2 space-y-3">
            <h2 className={headingClass}>File Studio</h2>
            <nav aria-label="Studio links" className="flex flex-col items-start gap-0.5">
              <Link to="/files" className={linkClass}>
                Open Studio
              </Link>
              <Link to="/files/tools" className={linkClass}>
                All {ACTIVE_FILE_STUDIO_PRODUCTS.length} tools
              </Link>
              <Link to="/spaces/tools/pdf-viewer" className={linkClass}>
                PDF Viewer
              </Link>
              <Link to="/spaces/tools/csv-tsv-viewer" className={linkClass}>
                CSV &amp; TSV
              </Link>
              <Link to="/spaces/tools/zip-archive-studio" className={linkClass}>
                ZIP Studio
              </Link>
              <Link to="/spaces/tools/file-inspector-hash" className={linkClass}>
                Inspector &amp; Hash
              </Link>
            </nav>
          </div>

          {/* Knowledge */}
          <div className="col-span-1 md:col-span-3 space-y-3">
            <h2 className={headingClass}>Ecosystem</h2>
            <nav aria-label="Knowledge links" className="flex flex-col items-start gap-0.5">
              <Link to="/discover" className={linkClass}>
                Discover Directory
              </Link>
              <Link to="/how-to" className={linkClass}>
                How-To Guides
              </Link>
              <Link to="/tech" className={linkClass}>
                UVORA Tech
              </Link>
              <Link to="/explainers" className={linkClass}>
                Explainers &amp; Research
              </Link>
              <Link to="/library" className={linkClass}>
                Saved Library
              </Link>
              <Link to="/search" className={linkClass}>
                Unified Search
              </Link>
            </nav>
          </div>

          {/* Standards & Support */}
          <div className="col-span-2 md:col-span-3 space-y-3">
            <h2 className={headingClass}>Standards &amp; Support</h2>
            <nav aria-label="Support and policy links" className="flex flex-col items-start gap-0.5">
              <Link to="/about" className={linkClass}>
                About UVORA
              </Link>
              <Link to="/help" className={linkClass}>
                Help Centre
              </Link>
              <Link to="/contact" className={linkClass}>
                Contact Us
              </Link>
              <Link to="/feedback" className={linkClass}>
                Feedback &amp; Bugs
              </Link>
              <Link to="/editorial-policy" className={linkClass}>
                Editorial Policy
              </Link>
              <Link to="/copyright" className={linkClass}>
                Copyright &amp; Attribution
              </Link>
            </nav>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="pt-6 border-t border-[#141821]/[0.1] dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#586071] dark:text-[#8D97A7]">
          <p>© {new Date().getFullYear()} UVORA. Files processed locally inside your browser.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link to="/privacy" className="hover:text-[#141821] dark:hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-[#141821] dark:hover:text-white transition-colors">
              Terms of Use
            </Link>
            <Link to="/editorial-policy#corrections" className="hover:text-[#141821] dark:hover:text-white transition-colors">
              Corrections Log
            </Link>
            <a
              href="/third-party-notices.txt"
              className="hover:text-[#141821] dark:hover:text-white transition-colors"
            >
              Third-Party Notices
            </a>
            <Link to="/settings" className="hover:text-[#141821] dark:hover:text-white transition-colors">
              Settings
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
