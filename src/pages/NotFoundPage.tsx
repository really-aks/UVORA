import { Home, LayoutGrid, Search } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useAppUI } from '../app/providers/AppUIContext';
import { EmptyIllustration } from '../components/graphics/UvoraGraphics';
import { Button } from '../components/ui/Button';

export default function NotFoundPage() {
  const { pathname } = useLocation();
  const { openSearch } = useAppUI();

  return (
    <div className="w-full max-w-xl mx-auto py-12 sm:py-20 uv-enter">
      <div className="surface-flat rounded-[18px] p-8 sm:p-10 text-center space-y-5">
        <div className="mx-auto w-16 h-16 text-[#6D28D9] dark:text-[#A78BFA]">
          <EmptyIllustration variant="missing" className="w-16 h-16 mx-auto" />
        </div>

        <div className="space-y-2">
          <p className="uv-spec-label text-[#6D28D9] dark:text-[#A78BFA]">
            404 · Route Not Found
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0B1120] dark:text-[#F4F6FA]">
            We couldn’t find that page
          </h1>
          <p className="text-sm text-[#4B5565] dark:text-[#98A3B5] leading-relaxed max-w-md mx-auto">
            The address{' '}
            <code className="font-mono text-xs px-1.5 py-0.5 rounded-[6px] surface-inset text-[#0B1120] dark:text-[#F4F6FA] break-all">
              {pathname}
            </code>{' '}
            does not match an active UVORA page. Try searching the catalog or returning home.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <Link
            to="/"
            className="min-h-[42px] px-5 rounded-[10px] bg-[#0B1120] dark:bg-[#F4F6FA] text-white dark:text-[#06080D] text-sm font-semibold inline-flex items-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Go Home</span>
          </Link>

          <Link
            to="/files"
            className="min-h-[42px] px-5 rounded-[10px] surface-flat text-sm font-medium text-[#0B1120] dark:text-[#F4F6FA] inline-flex items-center gap-2 hover:border-[#0F172A]/25 dark:hover:border-white/25 transition-colors whitespace-nowrap shrink-0"
          >
            <LayoutGrid className="w-4 h-4" aria-hidden="true" />
            <span>File Studio</span>
          </Link>

          <Button variant="ghost" onClick={() => openSearch('')}>
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>Search</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
