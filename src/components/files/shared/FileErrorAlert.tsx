import { AlertTriangle, RotateCcw, X } from 'lucide-react';
import { Button } from '../../ui/Button';
import type { StructuredFileError } from '../../../lib/files/core';

export interface FileErrorAlertProps {
  error: StructuredFileError | null;
  onRetry?: () => void;
  onDismiss?: () => void;
  retryLabel?: string;
  className?: string;
}

/**
 * Shared accessible alert displaying a `StructuredFileError` with human-readable title,
 * factual detail, actionable recovery hint, and optional Retry / Dismiss actions.
 */
export function FileErrorAlert({
  error,
  onRetry,
  onDismiss,
  retryLabel = 'Try again',
  className = '',
}: FileErrorAlertProps) {
  if (!error) return null;

  const isCancelled = error.code === 'CANCELLED';

  return (
    <div
      role="alert"
      aria-live={isCancelled ? 'polite' : 'assertive'}
      className={`rounded-[18px] border p-4 ${
        isCancelled
          ? 'border-amber-400/50 bg-amber-50/90 text-amber-950 dark:border-amber-400/35 dark:bg-amber-950/40 dark:text-amber-100'
          : 'border-rose-400/55 bg-rose-50/95 text-rose-950 dark:border-rose-400/40 dark:bg-rose-950/45 dark:text-rose-100'
      } ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className={`w-5 h-5 mt-0.5 shrink-0 ${
            isCancelled
              ? 'text-amber-600 dark:text-amber-300'
              : 'text-rose-600 dark:text-rose-300'
          }`}
          aria-hidden="true"
        />

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-sm font-semibold leading-snug">{error.title}</h3>
            <span className="text-[11px] font-mono uppercase tracking-wide opacity-70">
              {error.code}
            </span>
          </div>

          <p className="text-sm leading-relaxed opacity-90">{error.detail}</p>

          <p className="text-xs leading-relaxed opacity-80">
            <span className="font-semibold">Next step:</span> {error.recoveryHint}
          </p>

          {(onRetry || onDismiss) && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {onRetry && (
                <Button variant="secondary" size="sm" onClick={onRetry}>
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  {retryLabel}
                </Button>
              )}
              {onDismiss && (
                <Button variant="ghost" size="sm" onClick={onDismiss}>
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  Dismiss
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
