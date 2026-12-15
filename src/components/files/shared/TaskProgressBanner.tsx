import { Loader2, X } from 'lucide-react';
import { Button } from '../../ui/Button';
import { SurfaceCard } from '../../ui/SurfaceCard';
import type { TaskPhase, TaskProgress } from '../../../lib/files/core';

export interface TaskProgressBannerProps {
  phase: TaskPhase;
  progress: TaskProgress | null;
  onCancel?: () => void;
  cancelLabel?: string;
  className?: string;
}

/**
 * Shared accessible progress banner for browser-local file operations.
 * Displays real percentage progress strictly from `completed / total`, or an honest
 * indeterminate state when `percent === null` (zero fake timers).
 */
export function TaskProgressBanner({
  phase,
  progress,
  onCancel,
  cancelLabel = 'Cancel',
  className = '',
}: TaskProgressBannerProps) {
  if (phase !== 'validating' && phase !== 'running') {
    return null;
  }

  const stageLabel =
    progress?.stageLabel ??
    (phase === 'validating' ? 'Validating file…' : 'Processing…');
  const isDeterminate = progress !== null && progress.percent !== null;
  const percent = isDeterminate ? Math.max(0, Math.min(100, progress.percent!)) : null;

  return (
    <SurfaceCard
      variant="subtle"
      accentEdge="blue"
      role="status"
      aria-live="polite"
      className={`p-4 ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <Loader2
            className="w-5 h-5 mt-0.5 shrink-0 animate-spin text-[#1D4ED8] dark:text-cyan-300"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-sm font-medium text-[#081022] dark:text-slate-100 truncate">
                {stageLabel}
              </p>
              <span className="text-xs font-mono text-slate-600 dark:text-slate-300 shrink-0">
                {isDeterminate && progress
                  ? `${percent}% (${progress.completed}/${progress.total})`
                  : 'Working…'}
              </span>
            </div>

            <div
              role="progressbar"
              aria-label={stageLabel}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent ?? undefined}
              aria-valuetext={
                isDeterminate && progress
                  ? `${percent}% complete, ${progress.completed} of ${progress.total}`
                  : stageLabel
              }
              className="h-2 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10"
            >
              {isDeterminate ? (
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#06B6D4] transition-[width] duration-150"
                  style={{ width: `${percent}%` }}
                />
              ) : (
                <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#06B6D4] animate-pulse" />
              )}
            </div>
          </div>
        </div>

        {onCancel && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onCancel}
            aria-label={`${cancelLabel} current file operation`}
            className="self-end sm:self-center"
          >
            <X className="w-4 h-4" aria-hidden="true" />
            {cancelLabel}
          </Button>
        )}
      </div>
    </SurfaceCard>
  );
}
