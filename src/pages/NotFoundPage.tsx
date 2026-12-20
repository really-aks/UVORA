import { Compass, Home, LayoutGrid, Search } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useAppUI } from '../app/providers/AppUIContext';
import { Button } from '../components/ui/Button';

import { SpotlightCard } from '../components/ui/SpotlightCard';

export default function NotFoundPage() {
  const { pathname } = useLocation();
  const { openSearch } = useAppUI();

  return (
    <div className="w-full max-w-xl mx-auto py-10 sm:py-16 uv-enter">
      <SpotlightCard spotColor="rgba(167, 139, 250, 0.16)" className="p-7 sm:p-10 text-center">
        <div className="space-y-5">
          <div className="mx-auto w-12 h-12 rounded-[14px] border border-[#0B1120]/10 dark:border-white/12 bg-white/60 dark:bg-white/[0.06] flex items-center justify-center text-[#6D28D9] dark:text-[#A78BFA]">
            <Compass className="w-5 h-5" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <p className="uv-spec-label text-[#6D28D9] dark:text-[#A78BFA]">
              404 · Route Not Found
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0B1120] dark:text-white">
              We couldn’t find that page
            </h1>
            <p className="text-sm text-[#46536B] dark:text-[#94A3B8] leading-relaxed max-w-md mx-auto">
              The address{' '}
              <code className="font-mono text-xs px-1.5 py-0.5 rounded-[6px] bg-white/60 dark:bg-white/[0.06] border border-[#0B1120]/10 dark:border-white/12 text-[#0B1120] dark:text-white break-all">
                {pathname}
              </code>{' '}
              does not match an active UVORA page. Try searching the catalog or returning home.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <Link
              to="/"
              className="min-h-[42px] px-5 rounded-full bg-[#6D28D9] dark:bg-[#A78BFA] text-white dark:text-[#05070C] text-sm font-semibold inline-flex items-center gap-2 hover:opacity-92 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 shadow-sm"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>Go Home</span>
            </Link>

            <Link
              to="/files"
              className="min-h-[42px] px-5 rounded-full border border-[#0B1120]/14 dark:border-white/15 bg-white/40 dark:bg-white/[0.04] text-sm font-medium text-[#0B1120] dark:text-white inline-flex items-center gap-2 hover:border-[#0B1120]/30 dark:hover:border-white/30 transition-colors whitespace-nowrap shrink-0"
            >
              <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              <span>File Studio</span>
            </Link>

            <Button
              variant="ghost"
              onClick={() => openSearch('')}
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>Search</span>
            </Button>
          </div>
        </div>
      </SpotlightCard>
    </div>
  );
}
