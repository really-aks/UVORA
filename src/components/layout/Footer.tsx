import { Link } from 'react-router';
import { UvoraEmblem } from '../ui/UvoraBrand';

/**
 * Architectural Multi-Column Footer
 * Clear site topology across File Studio, Knowledge publications, and Support/Policies.
 */
export function Footer() {
  const linkClass =
    'py-1 text-sm text-[#4B5565] dark:text-[#98A3B5] hover:text-[#0B1120] dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:underline underline-offset-4';

  return (
    <footer className="relative z-10 mt-24 border-t border-[#0F172A]/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#080B11] print:hidden">
      <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 pt-14 pb-28 lg:pb-12 space-y-12">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-8 md:gap-10">
          {/* Brand summary */}
          <div className="col-span-2 md:col-span-4 space-y-3.5">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--uvora-accent-ring)] rounded-md"
            >
              <UvoraEmblem size={24} />
              <span className="font-display text-[17px] font-bold tracking-[-0.025em] text-[#0B1120] dark:text-[#F4F6FA]">
                UVORA
              </span>
            </Link>
            <p className="text-sm text-[#4B5565] dark:text-[#98A3B5] leading-relaxed max-w-xs">
              Browser-local File &amp; Document Studio paired with an independent directory, practical guides, and source-linked technology publishing.
            </p>
            <p className="uv-spec-label text-[#0F766E] dark:text-[#5EEAD4] pt-1">
              Browser-local RAM · 0 bytes uploaded
            </p>
          </div>

          {/* Studio */}
          <div className="col-span-1 md:col-span-2 space-y-2.5">
            <h2 className="uv-spec-label text-[#0B1120] dark:text-[#F4F6FA]">
              Studio
            </h2>
            <nav aria-label="Studio links" className="flex flex-col items-start gap-0.5">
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
                ZIP Studio
              </Link>
              <Link to="/spaces/tools/file-inspector-hash" className={linkClass}>
                Inspector &amp; Hash
              </Link>
            </nav>
          </div>

          {/* Knowledge */}
          <div className="col-span-1 md:col-span-3 space-y-2.5">
            <h2 className="uv-spec-label text-[#0B1120] dark:text-[#F4F6FA]">
              Knowledge
            </h2>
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

          {/* Support & Policies */}
          <div className="col-span-2 md:col-span-3 space-y-2.5">
            <h2 className="uv-spec-label text-[#0B1120] dark:text-[#F4F6FA]">
              Standards &amp; Support
            </h2>
            <nav aria-label="Support and policy links" className="flex flex-col items-start gap-0.5">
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
        <div className="pt-6 border-t border-[#0F172A]/[0.08] dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#5B6577] dark:text-[#8E9AAF]">
          <p>© {new Date().getFullYear()} UVORA. Processed locally inside your browser.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/privacy" className="hover:text-[#0B1120] dark:hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-[#0B1120] dark:hover:text-white transition-colors">
              Terms of Use
            </Link>
            <Link to="/corrections" className="hover:text-[#0B1120] dark:hover:text-white transition-colors">
              Corrections Log
            </Link>
            <Link to="/settings" className="hover:text-[#0B1120] dark:hover:text-white transition-colors">
              Settings
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
