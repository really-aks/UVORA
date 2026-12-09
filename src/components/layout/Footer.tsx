import { Search } from 'lucide-react';
import { PLATFORM_SECTIONS } from '../../data/platformData';
import type { ThemeMode } from '../../theme/tokens';
import type { RouteView } from '../../types/platform';
import { Button } from '../ui/Button';
import { GlassCard } from '../ui/GlassCard';
import { ThemeToggle } from '../ui/ThemeToggle';

interface FooterProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSelectTheme: (mode: ThemeMode) => void;
  onNavigate: (view: RouteView) => void;
  onOpenSearch: () => void;
}

export function Footer({
  theme,
  onToggleTheme,
  onSelectTheme,
  onNavigate,
  onOpenSearch,
}: FooterProps) {
  return (
    <footer className="relative z-10 mt-16 sm:mt-24 px-4 sm:px-6 lg:px-8 pb-24 md:pb-10">
      <div className="max-w-[1200px] mx-auto">
        <GlassCard
          material="ambient"
          accentEdge="aurora"
          className="rounded-[26px] px-6 sm:px-9 py-10 sm:py-12"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-9 border-b border-slate-900/10 dark:border-white/10">
            <div className="md:col-span-5">
              <a
                href="#/"
                onClick={(event) => {
                  event.preventDefault();
                  onNavigate('home');
                }}
                className="font-display text-2xl font-bold tracking-tight text-[#091020] dark:text-white inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded"
              >
                UVORA
              </a>
              <p className="mt-2 text-base font-medium text-slate-800 dark:text-slate-100">
                One place. Endless possibilities.
              </p>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-sm">
                A modular, mobile-first digital ecosystem uniting everyday tools,
                structured education, technology guides, curated discovery, direct
                answers, and reusable resources.
              </p>
            </div>

            <div className="md:col-span-4">
              <h2 className="text-sm font-semibold text-[#091020] dark:text-white mb-4">
                Platform Sections
              </h2>
              <ul className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                {PLATFORM_SECTIONS.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#/${section.id}`}
                      onClick={(event) => {
                        event.preventDefault();
                        onNavigate(section.id);
                      }}
                      className="inline-flex items-center min-h-[40px] hover:text-[#091020] dark:hover:text-cyan-300 hover:underline underline-offset-4 transition-colors"
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-3 space-y-5">
              <div>
                <h2 className="text-sm font-semibold text-[#091020] dark:text-white mb-3">
                  Quick Access
                </h2>
                <Button variant="secondary" size="sm" onClick={onOpenSearch}>
                  <Search
                    className="w-4 h-4 text-blue-600 dark:text-cyan-300"
                    aria-hidden="true"
                  />
                  <span>Open Universal Search</span>
                </Button>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                  Theme Appearance
                </p>
                <ThemeToggle
                  theme={theme}
                  onToggle={onToggleTheme}
                  onSelect={onSelectTheme}
                  variant="segmented"
                />
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
            <p>© {new Date().getFullYear()} UVORA. All rights reserved.</p>
            <p className="flex items-center gap-2 flex-wrap">
              <span>Aurora Liquid Glass System</span>
              <span aria-hidden="true">·</span>
              <span>Client-side architecture</span>
              <span aria-hidden="true">·</span>
              <span>Mobile-first responsive design</span>
            </p>
          </div>
        </GlassCard>
      </div>
    </footer>
  );
}
