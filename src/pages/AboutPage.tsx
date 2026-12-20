import { ArrowRight, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { UvoraEmblem } from '../components/ui/UvoraBrand';
import {
  ACTIVE_FILE_STUDIO_PRODUCTS,
  FILE_STUDIO_CATEGORIES,
} from '../lib/files/core';

export default function AboutPage() {
  return (
    <div className="w-full max-w-4xl space-y-8 pb-14 uv-enter">
      <header className="rounded-[22px] glass-lit uv-specular-top p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3.5">
          <UvoraEmblem size={42} />
          <div>
            <p className="uv-spec-label text-[#6D28D9] dark:text-[#A78BFA]">
              About UVORA
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0B1120] dark:text-white leading-[1.06]">
              One place. Endless possibilities.
            </h1>
          </div>
        </div>

        <p className="text-base sm:text-lg text-[#334155] dark:text-[#CBD5E1] leading-relaxed max-w-2xl">
          UVORA (pronounced <em>Yoo-VOR-ah</em>) is a calm, browser-local platform built to handle
          everyday file workflows and independent software research without accounts, tracking, or
          unnecessary uploads.
        </p>

        <p className="text-sm sm:text-base text-[#46536B] dark:text-[#94A3B8] leading-relaxed max-w-2xl">
          For V1, UVORA launches deliberately with a single active studio —{' '}
          <strong className="font-semibold text-[#0B1120] dark:text-white">
            File &amp; Document Studio
          </strong>{' '}
          (<span className="tabular-nums">{ACTIVE_FILE_STUDIO_PRODUCTS.length}</span> verified
          browser-local tools across <span className="tabular-nums">{FILE_STUDIO_CATEGORIES.length}</span>{' '}
          categories) — paired with an independent Knowledge &amp; Discovery ecosystem: Discover
          (verified product directory), How-To (original tutorials), Tech (curated briefings), and
          Explainers (evergreen reference guides).
        </p>
      </header>

      <section aria-label="Core principles" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <SpotlightCard spotColor="rgba(167, 139, 250, 0.16)" className="p-6">
          <div className="space-y-2.5">
            <Layers className="w-5 h-5 text-[#6D28D9] dark:text-[#A78BFA]" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-[#0B1120] dark:text-white">
              Focused Scope
            </h2>
            <p className="text-sm text-[#46536B] dark:text-[#94A3B8] leading-relaxed">
              Every tool listed in the directory genuinely works today. No placeholder buttons, no
              sample demos pretending to be results, and no inflated claims.
            </p>
          </div>
        </SpotlightCard>

        <SpotlightCard spotColor="rgba(45, 212, 191, 0.16)" className="p-6">
          <div className="space-y-2.5">
            <ShieldCheck className="w-5 h-5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-[#0B1120] dark:text-white">
              Browser-Local First
            </h2>
            <p className="text-sm text-[#46536B] dark:text-[#94A3B8] leading-relaxed">
              Files are inspected, edited, converted, and packaged directly inside your browser
              memory. Original files on your device are never overwritten.
            </p>
          </div>
        </SpotlightCard>

        <SpotlightCard spotColor="rgba(165, 180, 252, 0.16)" className="p-6">
          <div className="space-y-2.5">
            <Sparkles className="w-5 h-5 text-[#3730A3] dark:text-[#A5B4FC]" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-[#0B1120] dark:text-white">
              Accessible Craft
            </h2>
            <p className="text-sm text-[#46536B] dark:text-[#94A3B8] leading-relaxed">
              Designed to remain calm and readable across mobile phones, tablets, and desktops with
              full keyboard support, light and dark themes, and generous touch targets.
            </p>
          </div>
        </SpotlightCard>
      </section>

      <section className="rounded-[20px] glass-lit uv-specular-top p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-[#0B1120] dark:text-white">
            Ready to open a file?
          </h2>
          <p className="text-sm text-[#46536B] dark:text-[#94A3B8]">
            Explore all <span className="tabular-nums">{ACTIVE_FILE_STUDIO_PRODUCTS.length}</span>{' '}
            verified tools across <span className="tabular-nums">{FILE_STUDIO_CATEGORIES.length}</span>{' '}
            categories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-sm font-medium">
          <Link
            to="/files"
            className="min-h-[42px] px-5 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] text-white dark:text-[#05070C] font-semibold inline-flex items-center gap-1.5 hover:opacity-92 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 shadow-sm"
          >
            <span>Open File Studio</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <nav
        aria-label="Standards and policies"
        className="border-t border-slate-200 dark:border-white/10 pt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-400"
      >
        <Link to="/editorial-policy" className="hover:text-[#0F141E] dark:hover:text-[#F4F6F9] hover:underline underline-offset-4">
          Editorial Policy
        </Link>
        <Link to="/copyright" className="hover:text-[#0F141E] dark:hover:text-[#F4F6F9] hover:underline underline-offset-4">
          Copyright &amp; Attribution
        </Link>
        <Link to="/privacy" className="hover:text-[#0F141E] dark:hover:text-[#F4F6F9] hover:underline underline-offset-4">
          Privacy Policy
        </Link>
        <Link to="/terms" className="hover:text-[#0F141E] dark:hover:text-[#F4F6F9] hover:underline underline-offset-4">
          Terms of Use
        </Link>
      </nav>
    </div>
  );
}
