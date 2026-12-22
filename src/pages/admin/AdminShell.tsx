import { Lock, LogOut, Moon, Sun } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAppUI } from '../../app/providers/AppUIContext';
import { useDocumentMetadata } from '../../hooks/useDocumentMetadata';

interface AdminShellProps {
  sectionLabel?: string;
  authenticated?: boolean;
  onLogout?: () => void;
  loggingOut?: boolean;
  children: ReactNode;
}

/**
 * Isolated shell for UVORA Admin V1 (/admin).
 * Intentionally omits public header, footer, bottom dock, search modal, and glass backgrounds
 * behind dense submission text. Applies noindex/nofollow metadata via useDocumentMetadata.
 */
export function AdminShell({
  sectionLabel = 'Private administration',
  authenticated = false,
  onLogout,
  loggingOut = false,
  children,
}: AdminShellProps) {
  useDocumentMetadata();
  const { theme, toggleTheme } = useAppUI();

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6F8] dark:bg-[#0B0F17] text-[#141821] dark:text-[#F1F5F9]">
      <a
        href="#admin-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-[8px] focus:bg-[#0F766E] focus:text-white focus:text-sm focus:font-medium"
      >
        Skip to admin content
      </a>

      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#101622]">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              aria-hidden="true"
              className="w-8 h-8 rounded-[8px] bg-[#0F766E] dark:bg-[#14B8A6]/20 text-white dark:text-[#2DD4BF] flex items-center justify-center shrink-0"
            >
              <Lock className="w-4 h-4" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="font-display text-sm font-bold tracking-[-0.02em] text-[#0F141E] dark:text-white truncate">
                UVORA Admin
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {sectionLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-[8px] border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] flex items-center justify-center text-slate-700 dark:text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF] cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            {authenticated && onLogout && (
              <button
                type="button"
                onClick={onLogout}
                disabled={loggingOut}
                className="min-h-[44px] sm:min-h-[36px] px-3 rounded-[8px] border border-slate-200 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{loggingOut ? 'Signing out…' : 'Sign out'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main
        id="admin-main-content"
        tabIndex={-1}
        className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 focus:outline-none"
      >
        {children}
      </main>
    </div>
  );
}
