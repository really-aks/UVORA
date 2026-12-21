import { AlertCircle, RotateCcw } from 'lucide-react';
import { EmptyIllustration } from '../graphics/UvoraGraphics';
import { Button } from './Button';

interface LoadingStateProps {
  count?: number;
  label?: string;
  compact?: boolean;
}

export function LoadingState({
  count = 3,
  label = 'Loading content…',
  compact = false,
}: LoadingStateProps) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className="w-full">
      <span className="sr-only">{label}</span>
      <div className={compact ? 'space-y-3' : 'grid grid-cols-1 md:grid-cols-2 gap-4'}>
        {Array.from({ length: count }).map((_, index) => (
          <div key={index} className="rounded-[14px] surface-flat p-5 animate-pulse">
            <div className="flex items-center gap-2 mb-3.5">
              <div className="h-3 w-20 rounded bg-slate-200 dark:bg-white/10" />
              <div className="h-3 w-12 rounded bg-slate-100 dark:bg-white/[0.06]" />
            </div>
            <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-white/12 mb-2.5" />
            <div className="space-y-2">
              <div className="h-3.5 w-full rounded bg-slate-100 dark:bg-white/[0.06]" />
              <div className="h-3.5 w-4/5 rounded bg-slate-100 dark:bg-white/[0.06]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  variant?: 'search' | 'files' | 'bookmark' | 'missing';
  headingLevel?: 'h1' | 'h2' | 'h3';
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  variant = 'bookmark',
  headingLevel = 'h2',
}: EmptyStateProps) {
  const Heading = headingLevel;
  return (
    <div
      role="status"
      className="rounded-[16px] surface-flat px-6 py-12 text-center flex flex-col items-center justify-center"
    >
      <div className="mb-4 text-[#0F172A] dark:text-[#CBD5E1]">
        <EmptyIllustration variant={variant} className="w-16 h-16" />
      </div>
      <Heading className="font-display text-lg font-bold text-[#0B1120] dark:text-white mb-1.5">
        {title}
      </Heading>
      <p className="text-sm text-[#4B5565] dark:text-[#98A3B5] max-w-md leading-relaxed mb-5">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button variant="primary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'We could not load this view right now. Please try again to reload the section.',
  retryLabel = 'Try Again',
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="rounded-[16px] border border-rose-500/25 dark:border-rose-400/25 bg-rose-50/70 dark:bg-rose-950/20 px-6 py-10 text-center flex flex-col items-center justify-center"
    >
      <div className="w-11 h-11 rounded-[10px] border border-rose-500/25 bg-rose-100/80 dark:bg-rose-500/15 flex items-center justify-center mb-4 text-rose-700 dark:text-rose-300">
        <AlertCircle className="w-5 h-5" aria-hidden="true" />
      </div>
      <p className="uv-spec-label text-rose-700 dark:text-rose-300 mb-1">
        Action required
      </p>
      <h3 className="font-display text-lg font-bold text-[#0B1120] dark:text-white mb-1.5">
        {title}
      </h3>
      <p className="text-sm text-[#334155] dark:text-[#CBD5E1] max-w-md leading-relaxed mb-5">
        {description}
      </p>
      {onRetry && (
        <Button variant="primary" size="sm" onClick={onRetry}>
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{retryLabel}</span>
        </Button>
      )}
    </div>
  );
}

