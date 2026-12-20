import {
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
  useId,
  useRef,
  useState,
} from 'react';
import { FileUp, ShieldCheck, Sparkles } from 'lucide-react';
import { Button } from '../../ui/Button';
import { SurfaceCard } from '../../ui/SurfaceCard';
import {
  type FileIntakePolicy,
  formatFileBytes,
} from '../../../lib/files/core';

export interface FileDropzoneIntakeProps {
  policy: FileIntakePolicy;
  title?: string;
  description?: string;
  acceptedFormatsLabel?: string;
  buttonLabel?: string;
  sampleLabel?: string;
  disabled?: boolean;
  compact?: boolean;
  onFilesSelected: (files: File[]) => void;
  onLoadSample?: () => void;
  className?: string;
}

/**
 * Shared accessible file intake dropzone for File & Document Studio.
 * Uses a flicker-free drag depth counter, keyboard Enter/Space activation,
 * >=44px touch targets, and honest browser-local privacy + size ceiling disclosure.
 */
export function FileDropzoneIntake({
  policy,
  title,
  description,
  acceptedFormatsLabel,
  buttonLabel,
  sampleLabel = 'Load sample file',
  disabled = false,
  compact = false,
  onFilesSelected,
  onLoadSample,
  className = '',
}: FileDropzoneIntakeProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const [isDragActive, setIsDragActive] = useState(false);
  const hintId = useId();

  const multiple = policy.maxFiles > 1;
  const resolvedTitle =
    title ?? (multiple ? 'Drop files here or browse' : 'Drop a file here or browse');
  const resolvedButtonLabel =
    buttonLabel ?? (multiple ? 'Choose files' : 'Choose file');
  const resolvedFormats =
    acceptedFormatsLabel ??
    (policy.allowUnknownBinary
      ? 'Any file type (inspected safely without execution)'
      : policy.allowedFormats.map((f) => f.toUpperCase()).join(', '));

  const openFilePicker = () => {
    if (disabled) return;
    inputRef.current?.click();
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files ? Array.from(event.target.files) : [];
    // Clear input so re-selecting the same filename triggers onChange again
    event.target.value = '';
    if (selected.length > 0 && !disabled) {
      onFilesSelected(selected);
    }
  };

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
    dragDepthRef.current += 1;
    setIsDragActive(true);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!disabled && event.dataTransfer) {
      event.dataTransfer.dropEffect = 'copy';
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragActive(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragActive(false);
    if (disabled) return;

    const dropped = event.dataTransfer?.files
      ? Array.from(event.dataTransfer.files)
      : [];
    if (dropped.length > 0) {
      onFilesSelected(dropped);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openFilePicker();
    }
  };

  return (
    <SurfaceCard
      variant="solid"
      accentEdge={isDragActive ? 'aurora' : 'none'}
      className={`transition-[border-color,box-shadow,background-color] duration-150 ${className}`}
    >
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        aria-describedby={hintId}
        onClick={openFilePicker}
        onKeyDown={handleKeyDown}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center text-center border-[1.5px] border-dashed rounded-[16px] m-1 transition-[border-color,background-color,box-shadow,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#5EEAD4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EFF4FC] dark:focus-visible:ring-offset-[#05070C] ${
          compact ? 'px-4 py-6 gap-3' : 'px-5 py-10 sm:px-8 sm:py-14 gap-4'
        } ${
          disabled
            ? 'opacity-60 cursor-not-allowed border-[#0B1120]/15 dark:border-white/15'
            : isDragActive
              ? 'cursor-copy border-[#0F766E] dark:border-[#5EEAD4] bg-[#0F766E]/[0.08] dark:bg-[#2DD4BF]/[0.1] shadow-[inset_0_0_40px_rgba(45,212,191,0.12)]'
              : 'cursor-pointer border-[#0B1120]/18 dark:border-white/16 hover:border-[#0F766E]/65 dark:hover:border-[#5EEAD4]/60 bg-white/35 dark:bg-[#090D16]/45 hover:bg-white/50 dark:hover:bg-[#0D1322]/60'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={policy.acceptAttribute}
          multiple={multiple}
          disabled={disabled}
          onChange={handleInputChange}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
        />

        <div
          aria-hidden="true"
          className={`flex items-center justify-center rounded-[14px] border transition-all duration-200 ${
            compact ? 'w-11 h-11' : 'w-14 h-14'
          } ${
            isDragActive
              ? 'scale-105 bg-[#0F766E]/15 dark:bg-[#2DD4BF]/18 border-[#0F766E]/45 dark:border-[#5EEAD4]/50 text-[#0F766E] dark:text-[#5EEAD4] shadow-[0_0_24px_rgba(45,212,191,0.28)]'
              : 'bg-white/75 dark:bg-white/[0.06] border-[#0B1120]/10 dark:border-white/14 text-[#0F766E] dark:text-[#5EEAD4] shadow-[0_8px_24px_-8px_rgba(45,212,191,0.22)]'
          }`}
        >
          <FileUp className={compact ? 'w-5 h-5' : 'w-6 h-6'} />
        </div>

        <div className="space-y-1.5 max-w-lg">
          <p className="text-base sm:text-lg font-semibold text-[#081022] dark:text-slate-50">
            {isDragActive ? 'Release to inspect locally' : resolvedTitle}
          </p>
          {description && (
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {description}
            </p>
          )}
        </div>

        <div
          className="flex flex-wrap items-center justify-center gap-2.5 pt-1"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            variant="primary"
            size="md"
            disabled={disabled}
            onClick={openFilePicker}
          >
            <FileUp className="w-4 h-4" aria-hidden="true" />
            {resolvedButtonLabel}
          </Button>

          {onLoadSample && (
            <Button
              variant="secondary"
              size="md"
              disabled={disabled}
              onClick={onLoadSample}
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              {sampleLabel}
            </Button>
          )}
        </div>

        <div
          id={hintId}
          className="pt-2 space-y-1 text-xs text-slate-600 dark:text-slate-400 max-w-xl"
        >
          <p>
            <span className="font-medium text-slate-700 dark:text-slate-200">
              Accepted:
            </span>{' '}
            {resolvedFormats}
            {' · '}
            <span className="font-medium text-slate-700 dark:text-slate-200">
              Limit:
            </span>{' '}
            up to {formatFileBytes(policy.maxSingleFileBytes)} per file
            {multiple
              ? ` (${policy.maxFiles} files / ${formatFileBytes(policy.maxTotalBatchBytes)} total)`
              : ''}
          </p>
          <p className="inline-flex items-center justify-center gap-1.5 text-[#0F766E] dark:text-[#2DD4BF]">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              Processed locally in your browser. Files never leave your device.
            </span>
          </p>
        </div>
      </div>
    </SurfaceCard>
  );
}
