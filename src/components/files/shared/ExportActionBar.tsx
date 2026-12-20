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
    <SurfaceCard variant="solid" lit className={`p-4 sm:p-5 space-y-3.5 ${className}`}>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div className="flex-1 min-w-0 space-y-1.5">
          <label
            htmlFor={inputId}
            className="block uv-spec-label text-[#525D70] dark:text-[#94A3B8]"
          >
            Export &amp; download filename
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
              className="w-full min-h-[42px] rounded-[8px] border border-[#0F141E]/16 dark:border-[#F4F6F9]/16 bg-[#F6F7F9] dark:bg-[#090B10] px-3 py-2 text-sm text-[#0F141E] dark:text-[#F4F6F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF]"
            />
          ) : (
            <p
              id={inputId}
              className="min-h-[42px] flex items-center rounded-[8px] border border-[#0F141E]/12 dark:border-[#F4F6F9]/12 bg-[#EFF1F5] dark:bg-[#161B25] px-3 text-sm font-mono text-[#0F141E] dark:text-[#F4F6F9] truncate"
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
                  <Check className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" aria-hidden="true" />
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
            className="!bg-[#0F766E] hover:!bg-[#115E59] dark:!bg-[#2DD4BF] dark:hover:!bg-[#5EEAD4] !text-white dark:!text-[#090B10]"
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

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B6475] dark:text-[#8D97A8] border-t border-[#0F141E]/8 dark:border-[#F4F6F9]/8 pt-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            <span className="font-medium text-[#0F141E] dark:text-[#F4F6F9]">
              Output size:
            </span>{' '}
            <span className="font-mono tabular-nums">{summary.outputSizeFormatted}</span>
          </span>
          {summary.sourceSizeFormatted !== null && (
            <span>
              <span className="font-medium text-[#0F141E] dark:text-[#F4F6F9]">
                Source:
              </span>{' '}
              <span className="font-mono tabular-nums">{summary.sourceSizeFormatted}</span>
              {summary.signedDeltaLabel && (
                <span className="ml-1.5 font-mono tabular-nums text-[#0F141E] dark:text-[#F4F6F9]">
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
