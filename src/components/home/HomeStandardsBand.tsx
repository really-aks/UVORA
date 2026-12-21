import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { LocalArchitectureDiagram } from '../graphics/UvoraGraphics';
import { PWAInstallButton } from '../ui/PWAInstallButton';

/**
 * Honest Architecture & Editorial Standards Band
 * Zero fake guarantees, zero invented metrics — plain explanation of how UVORA works.
 */
export function HomeStandardsBand() {
  const principles = [
    {
      index: '01',
      title: 'Browser-local file processing',
      body: 'PDFs, spreadsheets, images, and ZIP archives are parsed and transformed inside your browser tab memory rather than uploaded to a UVORA server.',
    },
    {
      index: '02',
      title: 'Direct primary sources',
      body: 'Directory profiles link directly to official product pages, and technical briefings list the exact specifications, release notes, and documentation checked.',
    },
    {
      index: '03',
      title: 'Transparent limits',
      body: 'Every File Studio tool documents accepted formats and known browser constraints up front. Legal draft notices remain visible until operator review is complete.',
    },
  ];

  return (
    <section
      id="home-arch"
      aria-labelledby="home-arch-heading"
      className="pt-10 border-t border-[#141821]/[0.12] dark:border-white/[0.11] space-y-10"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-5 space-y-4">
          <p className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
            06 / Architecture &amp; standards
          </p>
          <h2
            id="home-arch-heading"
            className="font-display text-2xl sm:text-[2rem] font-bold tracking-[-0.025em] leading-[1.12] text-[#141821] dark:text-[#F2F4F7]"
          >
            Built to be inspected, not just trusted.
          </h2>
          <p className="text-sm sm:text-[15px] text-[#4C5565] dark:text-[#9AA5B6] leading-relaxed">
            No forced account walls, no sponsored directory placements, and no inflated counters. Everything runs transparently in your browser.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Link
              to="/editorial-policy"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E] dark:text-[#2DD4BF] uv-hairline-link"
            >
              <span>Editorial Policy</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/privacy"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#141821] dark:text-[#F2F4F7] uv-hairline-link"
            >
              <span>Privacy Policy</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <PWAInstallButton />
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-[12px] border border-[#141821]/10 dark:border-white/10 bg-white dark:bg-[#121620] p-4 sm:p-5 overflow-hidden">
            <LocalArchitectureDiagram />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {principles.map((item) => (
              <div key={item.index} className="space-y-1.5">
                <p className="font-mono text-[11px] text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                  {item.index}
                </p>
                <h3 className="font-display text-sm font-bold text-[#141821] dark:text-[#F2F4F7]">
                  {item.title}
                </h3>
                <p className="text-xs text-[#4C5565] dark:text-[#9AA5B6] leading-relaxed">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
