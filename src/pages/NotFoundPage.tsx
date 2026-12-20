import { Compass, Home, LayoutGrid, Search } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useAppUI } from '../app/providers/AppUIContext';
import { Button } from '../components/ui/Button';

export default function NotFoundPage() {
  const { pathname } = useLocation();
  const { openSearch } = useAppUI();

  return (
    <div className="w-full max-w-xl mx-auto py-10 sm:py-16 uv-enter">
      <div className="rounded-[10px] border border-slate-200 dark:border-white/10 border-t-2 border-t-[#6D28D9] dark:border-t-[#A78BFA] bg-white dark:bg-[#11151E] p-7 sm:p-10 text-center space-y-5">
        <div className="mx-auto w-12 h-12 rounded-[10px] border border-slate-200 dark:border-white/10 bg-[#F6F7F9] dark:bg-[#090B10] flex items-center justify-center text-[#6D28D9] dark:text-[#A78BFA]">
          <Compass className="w-5 h-5" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#6D28D9] dark:text-[#A78BFA]">
            404 · Route Not Found
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0F141E] dark:text-[#F4F6F9]">
            We couldn’t find that page
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-md mx-auto">
            The address{' '}
            <code className="font-mono text-xs px-1.5 py-0.5 rounded-[5px] bg-[#F6F7F9] dark:bg-[#090B10] border border-slate-200 dark:border-white/10 text-[#0F141E] dark:text-[#F4F6F9] break-all">
              {pathname}
            </code>{' '}
            does not match an active UVORA page. Try searching the catalog or returning home.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <Link
            to="/"
            className="min-h-[42px] px-4 rounded-[10px] bg-[#6D28D9] dark:bg-[#A78BFA] text-white dark:text-[#090B10] text-sm font-semibold inline-flex items-center gap-2 hover:opacity-92 transition-opacity whitespace-nowrap shrink-0"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Go Home</span>
          </Link>

          <Link
            to="/files"
            className="min-h-[42px] px-4 rounded-[10px] border border-slate-300 dark:border-white/15 text-sm font-medium text-[#0F141E] dark:text-[#F4F6F9] inline-flex items-center gap-2 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0"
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
    </div>
  );
}
