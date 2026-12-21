import { Home, LayoutGrid, Search } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useAppUI } from '../app/providers/AppUIContext';
import { EmptyIllustration } from '../components/graphics/UvoraGraphics';

export default function NotFoundPage() {
  const { pathname } = useLocation();
  const { openSearch } = useAppUI();

  return (
    <div className="w-full max-w-xl mx-auto py-16 sm:py-24 text-center space-y-6">
      <div className="mx-auto w-16 h-16 text-[#0F766E] dark:text-[#2DD4BF]">
        <EmptyIllustration variant="missing" className="w-16 h-16 mx-auto" />
      </div>

      <div className="space-y-2.5">
        <p className="font-mono text-xs text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
          404 · Route not found
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[#141821] dark:text-[#F2F4F7]">
          We couldn’t find that page
        </h1>
        <p className="text-sm text-[#4C5565] dark:text-[#9AA5B6] leading-relaxed max-w-md mx-auto">
          The address{' '}
          <code className="font-mono text-xs px-1.5 py-0.5 rounded-[5px] bg-[#141821]/[0.06] dark:bg-white/[0.08] text-[#141821] dark:text-[#F2F4F7] break-all">
            {pathname}
          </code>{' '}
          does not match an active UVORA page. Try searching the catalog or returning home.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          to="/"
          className="h-10 px-5 rounded-[8px] bg-[#141821] dark:bg-[#F2F4F7] text-white dark:text-[#0B0D12] text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <Home className="w-4 h-4" aria-hidden="true" />
          <span>Go home</span>
        </Link>

        <Link
          to="/files"
          className="h-10 px-5 rounded-[8px] border border-[#141821]/14 dark:border-white/14 bg-white dark:bg-[#121620] text-sm font-medium text-[#141821] dark:text-[#F2F4F7] inline-flex items-center gap-2 hover:border-[#0F766E] dark:hover:border-[#2DD4BF] transition-colors whitespace-nowrap shrink-0"
        >
          <LayoutGrid className="w-4 h-4" aria-hidden="true" />
          <span>File Studio</span>
        </Link>

        <button
          type="button"
          onClick={() => openSearch('')}
          className="h-10 px-4 rounded-[8px] text-sm font-medium text-[#4C5565] dark:text-[#CFD6E2] hover:text-[#141821] dark:hover:text-white inline-flex items-center gap-2 cursor-pointer"
        >
          <Search className="w-4 h-4" aria-hidden="true" />
          <span>Search</span>
        </button>
      </div>
    </div>
  );
}
