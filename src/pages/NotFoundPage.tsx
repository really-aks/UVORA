import { Compass, Home, LayoutGrid, Search } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useAppUI } from '../app/providers/AppUIContext';
import { Button } from '../components/ui/Button';
import { SurfaceCard } from '../components/ui/SurfaceCard';

export default function NotFoundPage() {
  const { pathname } = useLocation();
  const { openSearch } = useAppUI();

  return (
    <div className="w-full max-w-xl mx-auto py-8 sm:py-14">
      <SurfaceCard
        variant="solid"
        accentEdge="aurora"
        className="p-6 sm:p-9 text-center"
      >
        <div className="mx-auto w-12 h-12 rounded-[16px] surface-subtle flex items-center justify-center text-[#2563EB] dark:text-cyan-300 mb-4">
          <Compass className="w-5 h-5" aria-hidden="true" />
        </div>

        <p className="font-mono text-xs font-semibold text-[#2563EB] dark:text-cyan-300">
          404 · Route Not Found
        </p>
        <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#0A1124] dark:text-white">
          We couldn’t find that page
        </h1>
        <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          The address{' '}
          <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-900/6 dark:bg-white/10 text-[#0A1124] dark:text-slate-100 break-all">
            {pathname}
          </code>{' '}
          does not match an active UVORA page. Try searching the catalog or returning
          to Home.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            to="/"
            className="min-h-[44px] px-5 rounded-full aurora-cta text-white text-sm font-medium inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Go Home</span>
          </Link>

          <Link
            to="/spaces"
            className="min-h-[44px] px-5 rounded-full glass-frosted glass-interactive text-sm font-medium text-[#0A1124] dark:text-slate-100 inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <LayoutGrid className="w-4 h-4" aria-hidden="true" />
            <span>Browse Spaces</span>
          </Link>

          <Button
            variant="ghost"
            className="rounded-full"
            onClick={() => openSearch('')}
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>Search</span>
          </Button>
        </div>
      </SurfaceCard>
    </div>
  );
}
