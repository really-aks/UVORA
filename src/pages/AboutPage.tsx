import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { UvoraEmblem } from '../components/ui/UvoraBrand';
import {
  ACTIVE_FILE_STUDIO_PRODUCTS,
  FILE_STUDIO_CATEGORIES,
} from '../lib/files/core';

export default function AboutPage() {
  const principles = [
    {
      index: '01',
      title: 'Focused scope',
      body: 'Every tool listed in the directory genuinely works today. No placeholder buttons, no sample demos pretending to be results, and no inflated claims.',
    },
    {
      index: '02',
      title: 'Browser-local first',
      body: 'Files are inspected, edited, converted, and packaged directly inside your browser memory. Original files on your device are never overwritten.',
    },
    {
      index: '03',
      title: 'Accessible craft',
      body: 'Designed to remain calm and readable across mobile phones, tablets, and desktops with full keyboard support, light and dark themes, and generous touch targets.',
    },
  ];

  return (
    <div className="w-full max-w-4xl space-y-12 pb-14">
      <header className="pt-2 pb-10 border-b border-[#141821]/[0.12] dark:border-white/[0.11] space-y-6">
        <div className="flex items-center gap-3.5">
          <UvoraEmblem size={36} />
          <div>
            <p className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
              About UVORA
            </p>
            <h1 className="font-serif text-[clamp(2rem,4vw,3.1rem)] font-medium tracking-[-0.025em] text-[#141821] dark:text-[#F2F4F7] leading-[1.06]">
              One place. Endless possibilities.
            </h1>
          </div>
        </div>

        <p className="font-serif text-xl sm:text-[1.4rem] text-[#2D3442] dark:text-[#CFD6E2] leading-[1.5] max-w-[58ch]">
          UVORA (pronounced <em>Yoo-VOR-ah</em>) is a calm, browser-local platform built to handle everyday file workflows and independent software research without accounts, tracking, or unnecessary uploads.
        </p>

        <p className="text-[15.5px] text-[#4C5565] dark:text-[#9AA5B6] leading-[1.7] max-w-[64ch]">
          For V1, UVORA launches deliberately with a single active studio —{' '}
          <strong className="font-semibold text-[#141821] dark:text-[#F2F4F7]">
            File &amp; Document Studio
          </strong>{' '}
          (<span className="tabular-nums">{ACTIVE_FILE_STUDIO_PRODUCTS.length}</span> verified browser-local tools across{' '}
          <span className="tabular-nums">{FILE_STUDIO_CATEGORIES.length}</span> categories) — paired with an independent Knowledge &amp; Discovery ecosystem: Discover (verified product directory), How-To (original tutorials), Tech (curated briefings), and Explainers (evergreen reference monographs).
        </p>
      </header>

      <section aria-label="Core principles" className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {principles.map((item) => (
          <div key={item.index} className="space-y-2.5 pt-4 border-t border-[#141821]/[0.14] dark:border-white/[0.14]">
            <p className="font-mono text-xs text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
              {item.index}
            </p>
            <h2 className="font-display text-lg font-bold text-[#141821] dark:text-[#F2F4F7]">
              {item.title}
            </h2>
            <p className="text-sm text-[#4C5565] dark:text-[#9AA5B6] leading-relaxed">
              {item.body}
            </p>
          </div>
        ))}
      </section>

      <section className="pt-8 pb-8 border-t border-b border-[#141821]/[0.12] dark:border-white/[0.11] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold text-[#141821] dark:text-[#F2F4F7]">
            Ready to open a file?
          </h2>
          <p className="text-sm text-[#4C5565] dark:text-[#9AA5B6]">
            Explore all <span className="tabular-nums">{ACTIVE_FILE_STUDIO_PRODUCTS.length}</span> verified tools across{' '}
            <span className="tabular-nums">{FILE_STUDIO_CATEGORIES.length}</span> categories.
          </p>
        </div>

        <Link
          to="/files"
          className="h-11 px-5 rounded-[8px] bg-[#0F766E] dark:bg-[#2DD4BF] text-white dark:text-[#042F2E] text-sm font-semibold inline-flex items-center gap-2 hover:opacity-92 transition-opacity whitespace-nowrap shrink-0"
        >
          <span>Open File Studio</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </section>

      <nav
        aria-label="Standards and policies"
        className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#586071] dark:text-[#939CAD]"
      >
        <Link to="/editorial-policy" className="hover:text-[#141821] dark:hover:text-[#F2F4F7] hover:underline underline-offset-4">
          Editorial Policy
        </Link>
        <Link to="/copyright" className="hover:text-[#141821] dark:hover:text-[#F2F4F7] hover:underline underline-offset-4">
          Copyright &amp; Attribution
        </Link>
        <Link to="/privacy" className="hover:text-[#141821] dark:hover:text-[#F2F4F7] hover:underline underline-offset-4">
          Privacy Policy
        </Link>
        <Link to="/terms" className="hover:text-[#141821] dark:hover:text-[#F2F4F7] hover:underline underline-offset-4">
          Terms of Use
        </Link>
      </nav>
    </div>
  );
}
