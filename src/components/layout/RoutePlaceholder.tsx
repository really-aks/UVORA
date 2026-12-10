import { ArrowRight, type LucideIcon, Search } from 'lucide-react';
import { Link } from 'react-router';
import { useAppUI } from '../../app/providers/AppUIContext';
import { Button } from '../ui/Button';
import { SurfaceCard } from '../ui/SurfaceCard';

interface RoutePlaceholderProps {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
  plannedPhase: string;
  primaryLink?: { label: string; to: string };
}

/**
 * Honest Phase 2 architectural placeholder used for routes scheduled in
 * Phases 3–5. Contains zero fake widgets, fake toggles, or fabricated data.
 */
export function RoutePlaceholder({
  icon: Icon,
  eyebrow,
  title,
  description,
  plannedPhase,
  primaryLink = { label: 'Browse Spaces', to: '/spaces' },
}: RoutePlaceholderProps) {
  const { openSearch } = useAppUI();

  return (
    <div className="w-full max-w-2xl space-y-5">
      <SurfaceCard variant="solid" accentEdge="aurora" className="p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-4">
          <span className="w-11 h-11 rounded-[15px] border border-blue-500/20 dark:border-cyan-400/25 bg-blue-500/10 dark:bg-cyan-400/12 flex items-center justify-center text-[#2563EB] dark:text-cyan-300 shrink-0">
            <Icon className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300">
              {eyebrow} · {plannedPhase}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white leading-tight">
              {title}
            </h1>
          </div>
        </div>

        <p className="text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed">
          {description}
        </p>

        <div className="mt-5 p-4 rounded-[16px] surface-subtle text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          This route is wired into UVORA’s clean URL architecture and lazy-loaded
          bundle. Its full interactive experience is scheduled for{' '}
          <span className="font-semibold text-[#0A1124] dark:text-slate-200">
            {plannedPhase}
          </span>
          .
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <Link
            to={primaryLink.to}
            className="min-h-[44px] px-5 rounded-full aurora-cta text-white text-sm font-medium inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <span>{primaryLink.label}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>

          <Button
            variant="secondary"
            className="rounded-full"
            onClick={() => openSearch('')}
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>Search UVORA</span>
          </Button>
        </div>
      </SurfaceCard>
    </div>
  );
}
