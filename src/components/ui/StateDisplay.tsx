import { AlertCircle, Inbox, RotateCcw } from 'lucide-react';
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
      <div
        className={
          compact
            ? 'space-y-3'
            : 'grid grid-cols-1 md:grid-cols-2 gap-4'
        }
      >
        {Array.from({ length: count }).map((_, index) => (
          <div
            key={index}
            className="rounded-[22px] glass-frosted p-5 animate-pulse"
          >
            <div className="flex items-center gap-2 mb-3.5">
              <div className="h-3 w-20 rounded-md bg-slate-300/80 dark:bg-white/15" />
              <div className="h-3 w-12 rounded-md bg-slate-200/80 dark:bg-white/8" />
            </div>
            <div className="h-5 w-3/4 rounded-md bg-slate-300/85 dark:bg-white/18 mb-2.5" />
            <div className="space-y-2">
              <div className="h-3.5 w-full rounded-md bg-slate-200/80 dark:bg-white/8" />
              <div className="h-3.5 w-4/5 rounded-md bg-slate-200/80 dark:bg-white/8" />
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
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div
      role="status"
      className="rounded-[24px] glass-frosted px-6 py-10 text-center flex flex-col items-center justify-center"
    >
      <div className="w-12 h-12 rounded-[16px] glass-tinted flex items-center justify-center mb-4 text-[#1D4ED8] dark:text-cyan-200">
        <Inbox className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="font-display text-lg font-semibold text-[#081022] dark:text-white mb-1.5">
        {title}
      </h3>
      <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md leading-relaxed mb-5">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button variant="tinted" size="sm" onClick={onAction}>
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
      className="rounded-[24px] border border-red-500/30 dark:border-red-400/30 bg-red-50/80 dark:bg-red-950/36 backdrop-blur-md px-6 py-10 text-center flex flex-col items-center justify-center"
    >
      <div className="w-12 h-12 rounded-[16px] border border-red-500/25 bg-red-100/90 dark:bg-red-500/18 flex items-center justify-center mb-4 text-red-700 dark:text-red-300">
        <AlertCircle className="w-5 h-5" aria-hidden="true" />
      </div>
      <p className="text-xs font-semibold text-red-700 dark:text-red-300 mb-1">
        Error · Action required
      </p>
      <h3 className="font-display text-lg font-semibold text-[#081022] dark:text-white mb-1.5">
        {title}
      </h3>
      <p className="text-sm text-slate-700 dark:text-slate-300 max-w-md leading-relaxed mb-5">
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
