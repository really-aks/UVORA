import { ArrowRight, Info, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { UvoraEmblem } from '../components/ui/UvoraBrand';
import {
  ACTIVE_FILE_STUDIO_PRODUCTS,
  FILE_STUDIO_CATEGORIES,
} from '../lib/files/core';

export default function AboutPage() {
  return (
    <div className="w-full max-w-3xl space-y-6">
      <SurfaceCard variant="solid" className="p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-3">
          <UvoraEmblem size={40} />
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2563EB] dark:text-cyan-300">
              <Info className="w-3.5 h-3.5" aria-hidden="true" />
              <span>About</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
              UVORA
            </h1>
          </div>
        </div>

        <p className="text-base font-medium text-[#0A1124] dark:text-white">
          One place. Endless possibilities.
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          UVORA (pronounced <em>Yoo-VOR-ah</em>) is a calm, browser-local workspace built to handle
          everyday digital tasks without accounts, tracking, or unnecessary uploads.
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          For V1, UVORA launches deliberately with a single active studio —{' '}
          <strong className="text-[#0A1124] dark:text-white">File &amp; Document Studio</strong> ({ACTIVE_FILE_STUDIO_PRODUCTS.length} verified browser-local tools across {FILE_STUDIO_CATEGORIES.length} categories) — paired with an independent Knowledge &amp; Discovery ecosystem: Discover (verified product directory), How-To (original tutorials), Tech (curated briefings), and Explainers (evergreen reference guides).
        </p>
      </SurfaceCard>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <SurfaceCard variant="solid" className="p-5 space-y-2">
          <Layers className="w-5 h-5 text-[#2563EB] dark:text-cyan-300" aria-hidden="true" />
          <h2 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
            Focused Scope
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Every tool listed in the directory genuinely works today. No placeholder buttons, no
            sample demos pretending to be results, and no inflated claims.
          </p>
        </SurfaceCard>

        <SurfaceCard variant="solid" className="p-5 space-y-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
          <h2 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
            Browser-Local First
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Files are inspected, edited, converted, and packaged directly inside your browser
            memory. Original files on your device are never overwritten.
          </p>
        </SurfaceCard>

        <SurfaceCard variant="solid" className="p-5 space-y-2">
          <Sparkles className="w-5 h-5 text-violet-600 dark:text-violet-300" aria-hidden="true" />
          <h2 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
            Accessible Craft
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Designed to remain calm and readable across mobile phones, tablets, and desktops with
            full keyboard support, light and dark themes, and generous touch targets.
          </p>
        </SurfaceCard>
      </div>

      <SurfaceCard variant="solid" className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
            Ready to open a file?
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Explore all {ACTIVE_FILE_STUDIO_PRODUCTS.length} verified tools across{' '}
            {FILE_STUDIO_CATEGORIES.length} categories.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
          <Link
            to="/files"
            className="inline-flex items-center gap-1 text-[#1D4ED8] dark:text-cyan-300 hover:underline"
          >
            <span>Open File Studio</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          <Link to="/editorial-policy" className="text-slate-600 dark:text-slate-300 hover:underline">
            Editorial Policy
          </Link>
          <Link to="/copyright" className="text-slate-600 dark:text-slate-300 hover:underline">
            Copyright
          </Link>
          <Link to="/privacy" className="text-slate-600 dark:text-slate-300 hover:underline">
            Privacy Policy
          </Link>
          <Link to="/terms" className="text-slate-600 dark:text-slate-300 hover:underline">
            Terms of Use
          </Link>
        </div>
      </SurfaceCard>
    </div>
  );
}
