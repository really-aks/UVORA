/**
 * Standardized processing task lifecycle, real step progress, AbortSignal cancellation,
 * deterministic cleanup, and typed error taxonomy for UVORA File & Document Studio.
 * Strictly zero fake progress timers — progress percentages are derived solely from real work.
 */

export type TaskPhase =
  | 'idle'
  | 'validating'
  | 'running'
  | 'succeeded'
  | 'cancelled'
  | 'failed';

export interface TaskProgress {
  /** Real completed work units (e.g., pages processed, archive entries inflated) */
  completed: number;
  /** Real total work units (0 when work is atomic/indeterminate) */
  total: number;
  /** 0–100 derived strictly from completed/total, or null when indeterminate */
  percent: number | null;
  /** Honest human-readable description of the active step */
  stageLabel: string;
}

export type FileErrorCode =
  | 'EMPTY_FILE'
  | 'UNSUPPORTED_FORMAT'
  | 'FORMAT_MISMATCH'
  | 'BLOCKED_EXECUTABLE_SIGNATURE'
  | 'SIZE_EXCEEDED'
  | 'BATCH_LIMIT_EXCEEDED'
  | 'ENCRYPTED_FILE'
  | 'CORRUPT_INPUT'
  | 'ZIP_BOMB_GUARD'
  | 'ZIP_SLIP_BLOCKED'
  | 'MEMORY_LIMIT'
  | 'FONT_ENCODING_ERROR'
  | 'CANCELLED'
  | 'STORAGE_QUOTA'
  | 'UNKNOWN_ERROR';

export interface StructuredFileError {
  code: FileErrorCode;
  title: string;
  detail: string;
  recoveryHint: string;
}

export interface FileTaskSnapshot<TResult = unknown> {
  phase: TaskPhase;
  progress: TaskProgress | null;
  result: TResult | null;
  error: StructuredFileError | null;
  startedAt: number | null;
  finishedAt: number | null;
}

/**
 * Custom Error subclass carrying a StructuredFileError so async engines can throw
 * rich typed failures cleanly across async/await boundaries.
 */
export class UvoraFileError extends Error {
  public readonly structured: StructuredFileError;

  constructor(structured: StructuredFileError) {
    super(structured.detail);
    this.name = 'UvoraFileError';
    this.structured = structured;
  }
}

const DEFAULT_ERROR_META: Record<
  FileErrorCode,
  { title: string; recoveryHint: string }
> = {
  EMPTY_FILE: {
    title: 'File is empty',
    recoveryHint: 'Choose a file that contains valid content (larger than 0 bytes).',
  },
  UNSUPPORTED_FORMAT: {
    title: 'Unsupported file format',
    recoveryHint: 'Select one of the supported formats listed for this tool.',
  },
  FORMAT_MISMATCH: {
    title: 'File contents do not match its extension',
    recoveryHint: 'Verify the file origin or open it in File Type & Checksum Inspector to check its real format.',
  },
  BLOCKED_EXECUTABLE_SIGNATURE: {
    title: 'Executable file blocked for safety',
    recoveryHint: 'Document tools never accept or execute program binaries. Use the File Checksum Inspector if you only want to verify its hash.',
  },
  SIZE_EXCEEDED: {
    title: 'File exceeds local browser limit',
    recoveryHint: 'Use a smaller file or split it first so your browser does not run out of memory.',
  },
  BATCH_LIMIT_EXCEEDED: {
    title: 'Batch size or file count limit exceeded',
    recoveryHint: 'Process fewer files at once to stay within safe local browser memory.',
  },
  ENCRYPTED_FILE: {
    title: 'File is password-protected',
    recoveryHint: 'Unlock the file with its owner password first, or open it in the PDF Viewer if you only need to read it.',
  },
  CORRUPT_INPUT: {
    title: 'Could not read file structure',
    recoveryHint: 'The file may be damaged or incomplete. Try re-downloading the source file and opening it again.',
  },
  ZIP_BOMB_GUARD: {
    title: 'Archive blocked by safety size limit',
    recoveryHint: 'This archive expands beyond the safe browser memory ceiling and cannot be extracted here.',
  },
  ZIP_SLIP_BLOCKED: {
    title: 'Unsafe archive path blocked',
    recoveryHint: 'One or more archive entries contain unsafe relative paths (such as "../") and were blocked from extraction.',
  },
  MEMORY_LIMIT: {
    title: 'Browser memory limit reached',
    recoveryHint: 'Close other files, reduce page range or export scale, and retry.',
  },
  FONT_ENCODING_ERROR: {
    title: 'Unsupported text character in PDF font',
    recoveryHint: 'Remove unsupported special glyphs or wait for the Unicode font pack to load before exporting.',
  },
  CANCELLED: {
    title: 'Operation cancelled',
    recoveryHint: 'Your previous files remain untouched. Adjust settings and run again whenever ready.',
  },
  STORAGE_QUOTA: {
    title: 'Local browser storage is full',
    recoveryHint: 'Free space in Library or Settings → Privacy & Storage, or download your file directly instead.',
  },
  UNKNOWN_ERROR: {
    title: 'Unexpected processing error',
    recoveryHint: 'Try again with a clean copy of the file or refresh the studio.',
  },
};

export function createStructuredFileError(
  code: FileErrorCode,
  detail: string,
  overrides?: { title?: string; recoveryHint?: string }
): StructuredFileError {
  const defaults = DEFAULT_ERROR_META[code];
  return {
    code,
    title: overrides?.title ?? defaults.title,
    detail,
    recoveryHint: overrides?.recoveryHint ?? defaults.recoveryHint,
  };
}

export function createTaskProgress(
  completed: number,
  total: number,
  stageLabel: string
): TaskProgress {
  const safeTotal = Number.isFinite(total) && total > 0 ? Math.floor(total) : 0;
  const safeCompleted =
    Number.isFinite(completed) && completed >= 0
      ? safeTotal > 0
        ? Math.min(safeTotal, Math.floor(completed))
        : Math.floor(completed)
      : 0;
  const percent =
    safeTotal > 0 ? Math.round((safeCompleted / safeTotal) * 100) : null;

  return {
    completed: safeCompleted,
    total: safeTotal,
    percent,
    stageLabel,
  };
}

export function createInitialTaskSnapshot<TResult = unknown>(): FileTaskSnapshot<TResult> {
  return {
    phase: 'idle',
    progress: null,
    result: null,
    error: null,
    startedAt: null,
    finishedAt: null,
  };
}

/**
 * Throws a typed CANCELLED UvoraFileError whenever the signal is aborted.
 */
export function throwIfAborted(signal?: AbortSignal, stageLabel?: string): void {
  if (signal?.aborted) {
    throw new UvoraFileError(
      createStructuredFileError(
        'CANCELLED',
        stageLabel ? `Cancelled during: ${stageLabel}` : 'The operation was cancelled by the user.'
      )
    );
  }
}

/**
 * Yields control back to the browser event loop between heavy loop iterations
 * so mobile scrolling, progress updates, and Cancel clicks remain responsive.
 */
export function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

/**
 * Maps any thrown Error/DOMException/unknown into a consistent StructuredFileError.
 */
export function normalizeUnknownFileError(err: unknown): StructuredFileError {
  if (err instanceof UvoraFileError) {
    return err.structured;
  }

  if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') {
    return createStructuredFileError('CANCELLED', 'The operation was cancelled.');
  }

  const rawMsg =
    err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  const lower = rawMsg.toLowerCase();

  if (
    lower.includes('encrypted') ||
    lower.includes('password') ||
    lower.includes('passwordexception')
  ) {
    return createStructuredFileError(
      'ENCRYPTED_FILE',
      rawMsg || 'This file is encrypted or requires a password.'
    );
  }

  if (lower.includes('quota') || lower.includes('storage')) {
    return createStructuredFileError(
      'STORAGE_QUOTA',
      rawMsg || 'Browser storage quota exceeded.'
    );
  }

  if (lower.includes('memory') || lower.includes('allocation') || lower.includes('out of memory')) {
    return createStructuredFileError(
      'MEMORY_LIMIT',
      rawMsg || 'The browser ran out of memory while processing this file.'
    );
  }

  if (lower.includes('winansi') || lower.includes('cannot encode')) {
    return createStructuredFileError(
      'FONT_ENCODING_ERROR',
      rawMsg || 'One or more characters could not be encoded in the current PDF font.'
    );
  }

  if (
    lower.includes('invalid pdf') ||
    lower.includes('corrupt') ||
    lower.includes('bad archive') ||
    lower.includes('end of central directory') ||
    lower.includes('unexpected end')
  ) {
    return createStructuredFileError(
      'CORRUPT_INPUT',
      rawMsg || 'The file appears corrupted or incomplete.'
    );
  }

  return createStructuredFileError(
    'UNKNOWN_ERROR',
    rawMsg || 'An unexpected error occurred while processing the file.'
  );
}

export interface ManagedTaskContext {
  signal: AbortSignal;
  reportProgress: (completed: number, total: number, stageLabel: string) => void;
  setValidating: (stageLabel?: string) => void;
  registerCleanup: (fn: () => void | Promise<void>) => void;
}

export interface ManagedTaskRunOptions<TResult> {
  initialStageLabel?: string;
  initialPhase?: 'validating' | 'running';
  externalSignal?: AbortSignal;
  onSnapshot?: (snapshot: FileTaskSnapshot<TResult>) => void;
}

export interface ManagedTaskHandle<TResult> {
  promise: Promise<FileTaskSnapshot<TResult>>;
  cancel: () => void;
  controller: AbortController;
}

/**
 * Executes an async file operation with managed phase transitions, real progress reporting,
 * AbortController cancellation, and deterministic `finally` cleanup execution.
 */
export function runManagedFileTask<TResult>(
  executor: (ctx: ManagedTaskContext) => Promise<TResult>,
  options: ManagedTaskRunOptions<TResult> = {}
): ManagedTaskHandle<TResult> {
  const controller = new AbortController();
  const cleanups: Array<() => void | Promise<void>> = [];

  const handleExternalAbort = () => {
    controller.abort();
  };
  if (options.externalSignal) {
    if (options.externalSignal.aborted) {
      controller.abort();
    } else {
      options.externalSignal.addEventListener('abort', handleExternalAbort, { once: true });
    }
  }

  const startedAt = Date.now();
  let current: FileTaskSnapshot<TResult> = {
    phase: options.initialPhase ?? 'running',
    progress: createTaskProgress(0, 0, options.initialStageLabel ?? 'Preparing…'),
    result: null,
    error: null,
    startedAt,
    finishedAt: null,
  };

  const emit = (next: FileTaskSnapshot<TResult>) => {
    current = next;
    options.onSnapshot?.(next);
  };

  emit(current);

  const ctx: ManagedTaskContext = {
    signal: controller.signal,
    setValidating: (stageLabel = 'Validating file…') => {
      if (controller.signal.aborted) return;
      emit({
        ...current,
        phase: 'validating',
        progress: createTaskProgress(0, 0, stageLabel),
      });
    },
    reportProgress: (completed, total, stageLabel) => {
      if (controller.signal.aborted) return;
      emit({
        ...current,
        phase: 'running',
        progress: createTaskProgress(completed, total, stageLabel),
      });
    },
    registerCleanup: (fn) => {
      cleanups.push(fn);
    },
  };

  const runCleanups = async () => {
    // Run registered cleanups in reverse registration order (LIFO)
    for (let i = cleanups.length - 1; i >= 0; i -= 1) {
      try {
        await cleanups[i]();
      } catch {
        // Cleanup errors must never mask primary task outcome
      }
    }
    if (options.externalSignal) {
      options.externalSignal.removeEventListener('abort', handleExternalAbort);
    }
  };

  const promise = (async (): Promise<FileTaskSnapshot<TResult>> => {
    try {
      throwIfAborted(controller.signal);
      const result = await executor(ctx);
      if (controller.signal.aborted) {
        const cancelledErr = createStructuredFileError(
          'CANCELLED',
          'The operation was cancelled before completion.'
        );
        const finalSnap: FileTaskSnapshot<TResult> = {
          phase: 'cancelled',
          progress: current.progress,
          result: null,
          error: cancelledErr,
          startedAt,
          finishedAt: Date.now(),
        };
        await runCleanups();
        emit(finalSnap);
        return finalSnap;
      }

      await runCleanups();
      const total = current.progress?.total ?? 1;
      const finalSnap: FileTaskSnapshot<TResult> = {
        phase: 'succeeded',
        progress: createTaskProgress(total, total, 'Completed'),
        result,
        error: null,
        startedAt,
        finishedAt: Date.now(),
      };
      emit(finalSnap);
      return finalSnap;
    } catch (err) {
      await runCleanups();
      const normalized = controller.signal.aborted
        ? createStructuredFileError('CANCELLED', 'The operation was cancelled by the user.')
        : normalizeUnknownFileError(err);

      const finalSnap: FileTaskSnapshot<TResult> = {
        phase: normalized.code === 'CANCELLED' ? 'cancelled' : 'failed',
        progress: current.progress,
        result: null,
        error: normalized,
        startedAt,
        finishedAt: Date.now(),
      };
      emit(finalSnap);
      return finalSnap;
    }
  })();

  return {
    promise,
    controller,
    cancel: () => {
      controller.abort();
    },
  };
}
