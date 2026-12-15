import { useId, useState } from 'react';
import { Archive, Check, Copy, Download, Info } from 'lucide-react';
import { Button } from '../../ui/Button';
import { SurfaceCard } from '../../ui/SurfaceCard';
import {
  computeExportSummary,
  sanitizeDownloadFilename,
} from '../../../lib/files/core';

export interface ExportActionBarProps {
  fileName: string;
  onFileNameChange?: (nextFileName: string) => void;
  outputBytes: number;
  sourceBytes?: number | null;
  lossyNotice?: string | null;
  primaryLabel?: string;
  isZipExport?: boolean;
  disabled?: boolean;
  busy?: boolean;
  onExport: (sanitizedFileName: string) => void;
  onCopy?: () => Promise<boolean> | boolean | void;
  copyLabel?: string;
  className?: string;
}

/**
 * Standardized export action bar for File & Document Studio.
 * Shows live before -> after size comparison, editable sanitized filename,
 * optional lossy-conversion honesty notice, and >=44px Download / Copy controls.
 */
export function ExportActionBar({
  fileName,
  onFileNameChange,
  outputBytes,
  sourceBytes = null,
  lossyNotice = null,
  primaryLabel,
  isZipExport = false,
  disabled = false,
  busy = false,
  onExport,
  onCopy,
  copyLabel = 'Copy',
  className = '',
}: ExportActionBarProps) {
  const inputId = useId();
  const [copied, setCopied] = useState(false);

  const sanitizedPreview = sanitizeDownloadFilename(fileName);
  const summary = computeExportSummary({
    fileName: sanitizedPreview,
    outputBytes,
    sourceBytes,
    lossyNotice,
  });

  const resolvedPrimaryLabel =
    primaryLabel ?? (isZipExport ? 'Download ZIP' : 'Download file');

  const handleBlur = () => {
    if (onFileNameChange && sanitizedPreview !== fileName) {
      onFileNameChange(sanitizedPreview);
    }
  };

  const handleExportClick = () => {
    if (disabled || busy) return;
    if (onFileNameChange && sanitizedPreview !== fileName) {
      onFileNameChange(sanitizedPreview);
    }
    onExport(sanitizedPreview);
  };

  const handleCopyClick = async () => {
    if (!onCopy || disabled || busy) return;
    const result = await onCopy();
    if (result !== false) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <SurfaceCard variant="solid" className={`p-4 space-y-3 ${className}`}>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div className="flex-1 min-w-0 space-y-1.5">
          <label
            htmlFor={inputId}
            className="block text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            Export filename
          </label>
          {onFileNameChange ? (
            <input
              id={inputId}
              type="text"
              value={fileName}
              onChange={(e) => onFileNameChange(e.target.value)}
              onBlur={handleBlur}
              disabled={disabled || busy}
              spellCheck={false}
              className="w-full min-h-[44px] rounded-[12px] border border-slate-300/85 dark:border-slate-700/85 bg-white/80 dark:bg-slate-900/70 px-3 py-2 text-sm text-[#081022] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            />
          ) : (
            <p
              id={inputId}
              className="min-h-[44px] flex items-center rounded-[12px] border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40 px-3 text-sm font-mono text-[#081022] dark:text-slate-100 truncate"
            >
              {sanitizedPreview}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onCopy && (
            <Button
              variant="secondary"
              size="md"
              disabled={disabled || busy}
              onClick={handleCopyClick}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  {copyLabel}
                </>
              )}
            </Button>
          )}

          <Button
            variant="primary"
            size="md"
            disabled={disabled || busy}
            onClick={handleExportClick}
          >
            {isZipExport ? (
              <Archive className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Download className="w-4 h-4" aria-hidden="true" />
            )}
            {busy ? 'Preparing export…' : resolvedPrimaryLabel}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-200/75 dark:border-slate-800/75 pt-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            <span className="font-medium text-slate-700 dark:text-slate-200">
              Output size:
            </span>{' '}
            <span className="font-mono">{summary.outputSizeFormatted}</span>
          </span>
          {summary.sourceSizeFormatted !== null && (
            <span>
              <span className="font-medium text-slate-700 dark:text-slate-200">
                Source:
              </span>{' '}
              <span className="font-mono">{summary.sourceSizeFormatted}</span>
              {summary.signedDeltaLabel && (
                <span className="ml-1.5 font-mono text-slate-700 dark:text-slate-200">
                  ({summary.signedDeltaLabel})
                </span>
              )}
            </span>
          )}
        </div>

        <span className="text-[11px] opacity-80">
          Original source file is never overwritten
        </span>
      </div>

      {summary.lossyNotice && (
        <div className="flex items-start gap-2 rounded-[12px] border border-amber-400/40 bg-amber-50/80 dark:bg-amber-950/35 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
          <Info className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <p className="leading-relaxed">{summary.lossyNotice}</p>
        </div>
      )}
    </SurfaceCard>
  );
}
