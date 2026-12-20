import { Link } from 'react-router';
import { UvoraEmblem } from '../ui/UvoraBrand';

/**
 * Architectural Multi-Column Footer
 * Clear site topology across File Studio, Knowledge publications, and Support/Policies.
 */
export function Footer() {
  const linkClass =
    'py-1 text-sm text-[#394150] dark:text-[#CBD2DE] hover:text-[#0F141E] dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:underline';

  return (
    <footer className="relative z-10 mt-24 border-t border-[#0B1120]/10 dark:border-white/10 bg-white/45 dark:bg-[#080B12]/75 backdrop-blur-2xl print:hidden">
      <div className="w-full max-w-[1320px] mx-auto px-4 sm:px-6 pt-14 pb-28 lg:pb-12 space-y-12">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-8 md:gap-10">
          {/* Brand summary */}
          <div className="col-span-2 md:col-span-4 space-y-3.5">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--uvora-accent-ring)] rounded-md"
            >
              <UvoraEmblem size={26} />
              <span className="font-display text-[17px] font-bold tracking-[-0.02em] text-[#0B1120] dark:text-[#F6F8FC]">
                UVORA
              </span>
            </Link>
            <p className="text-sm text-[#46536B] dark:text-[#94A3B8] leading-relaxed max-w-xs">
              Browser-local File &amp; Document Studio paired with an independent directory, practical guides, and source-linked technology publishing.
            </p>
            <p className="uv-spec-label text-[#525D70] dark:text-[#64748B] pt-1">
              Browser-local execution · Zero uploads
            </p>
          </div>

          {/* Studio */}
          <div className="col-span-1 md:col-span-2 space-y-2.5">
            <h2 className="text-xs font-semibold text-[#0F141E] dark:text-white">
              Studio
            </h2>
            <nav aria-label="Studio links" className="flex flex-col items-start gap-1">
              <Link to="/files" className={linkClass}>
                File Studio
              </Link>
              <Link to="/files/tools" className={linkClass}>
                All 17 tools
              </Link>
              <Link to="/spaces/tools/pdf-viewer" className={linkClass}>
                PDF Viewer
              </Link>
              <Link to="/spaces/tools/csv-tsv-viewer" className={linkClass}>
                CSV &amp; TSV
              </Link>
              <Link to="/spaces/tools/zip-archive-studio" className={linkClass}>
                ZIP Archives
              </Link>
            </nav>
          </div>

          {/* Knowledge */}
          <div className="col-span-1 md:col-span-3 space-y-2.5">
            <h2 className="text-xs font-semibold text-[#0F141E] dark:text-white">
              Knowledge
            </h2>
            <nav aria-label="Knowledge links" className="flex flex-col items-start gap-1">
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
              <Link to="/search" className={linkClass}>
                Unified Search
              </Link>
            </nav>
          </div>

          {/* Support & Policies */}
          <div className="col-span-2 md:col-span-3 space-y-2.5">
            <h2 className="text-xs font-semibold text-[#0F141E] dark:text-white">
              Standards &amp; Support
            </h2>
            <nav aria-label="Support and policy links" className="flex flex-col items-start gap-1">
              <Link to="/about" className={linkClass}>
                About UVORA
              </Link>
              <Link to="/help" className={linkClass}>
                Help Centre
              </Link>
              <Link to="/contact" className={linkClass}>
                Contact &amp; Feedback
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
        <div className="pt-6 border-t border-[#0F141E]/8 dark:border-[#F4F6F9]/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#5B6475] dark:text-[#8D97A8]">
          <p>© {new Date().getFullYear()} UVORA. Processed locally in your browser.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/privacy" className="hover:text-[#0F141E] dark:hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-[#0F141E] dark:hover:text-white transition-colors">
              Terms of Use
            </Link>
            <Link to="/corrections" className="hover:text-[#0F141E] dark:hover:text-white transition-colors">
              Corrections Log
            </Link>
            <Link to="/settings" className="hover:text-[#0F141E] dark:hover:text-white transition-colors">
              Settings
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
