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
            : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5'
        }
      >
        {Array.from({ length: count }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 animate-pulse"
          >
            <div className="flex items-center gap-2 mb-4">
              <div className="h-3 w-20 rounded bg-slate-200" />
              <div className="h-3 w-14 rounded bg-slate-100" />
            </div>
            <div className="h-5 w-3/4 rounded bg-slate-200 mb-3" />
            <div className="space-y-2">
              <div className="h-3.5 w-full rounded bg-slate-100" />
              <div className="h-3.5 w-5/6 rounded bg-slate-100" />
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
      className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center flex flex-col items-center justify-center"
    >
      <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center mb-4 text-slate-500">
        <Inbox className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="font-display text-lg font-semibold text-[#0F172A] mb-1.5">
        {title}
      </h3>
      <p className="text-sm text-slate-600 max-w-md leading-relaxed mb-6">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button variant="secondary" size="sm" onClick={onAction}>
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
      className="rounded-2xl border border-red-200 bg-red-50/40 px-6 py-10 text-center flex flex-col items-center justify-center"
    >
      <div className="w-11 h-11 rounded-xl bg-red-100/80 flex items-center justify-center mb-4 text-red-700">
        <AlertCircle className="w-5 h-5" aria-hidden="true" />
      </div>
      <p className="text-xs font-medium text-red-700 mb-1">
        Error · Action required
      </p>
      <h3 className="font-display text-lg font-semibold text-[#0F172A] mb-1.5">
        {title}
      </h3>
      <p className="text-sm text-slate-700 max-w-md leading-relaxed mb-6">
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
