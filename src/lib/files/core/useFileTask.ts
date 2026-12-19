import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type FileTaskSnapshot,
  type ManagedTaskContext,
  type ManagedTaskHandle,
  createInitialTaskSnapshot,
  runManagedFileTask,
} from './taskLifecycle';

export interface UseFileTaskReturn<TResult> {
  snapshot: FileTaskSnapshot<TResult>;
  isBusy: boolean;
  run: (
    executor: (ctx: ManagedTaskContext) => Promise<TResult>,
    initialStageLabel?: string
  ) => Promise<FileTaskSnapshot<TResult>>;
  cancel: () => void;
  reset: () => void;
}

/**
 * Reusable React hook binding `runManagedFileTask` to component lifecycle.
 * Automatically cancels any in-flight task on unmount or when a new task starts.
 */
export function useFileTask<TResult = unknown>(): UseFileTaskReturn<TResult> {
  const [snapshot, setSnapshot] = useState<FileTaskSnapshot<TResult>>(() =>
    createInitialTaskSnapshot<TResult>()
  );
  const activeHandleRef = useRef<ManagedTaskHandle<TResult> | null>(null);
  const runIdRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      runIdRef.current += 1;
      activeHandleRef.current?.cancel();
      activeHandleRef.current = null;
    };
  }, []);

  const cancel = useCallback(() => {
    activeHandleRef.current?.cancel();
  }, []);

  const reset = useCallback(() => {
    runIdRef.current += 1;
    const previousHandle = activeHandleRef.current;
    activeHandleRef.current = null;
    previousHandle?.cancel();
    if (mountedRef.current) {
      setSnapshot(createInitialTaskSnapshot<TResult>());
    }
  }, []);

  const run = useCallback(
    (
      executor: (ctx: ManagedTaskContext) => Promise<TResult>,
      initialStageLabel = 'Processing…'
    ) => {
      const runId = ++runIdRef.current;
      const previousHandle = activeHandleRef.current;
      activeHandleRef.current = null;
      previousHandle?.cancel();

      const handle = runManagedFileTask<TResult>(executor, {
        initialStageLabel,
        onSnapshot: (next) => {
          if (mountedRef.current && runIdRef.current === runId) {
            setSnapshot(next);
          }
        },
      });
      if (mountedRef.current && runIdRef.current === runId) {
        activeHandleRef.current = handle;
      }
      return handle.promise;
    },
    []
  );

  const isBusy = snapshot.phase === 'validating' || snapshot.phase === 'running';

  return useMemo(
    () => ({ snapshot, isBusy, run, cancel, reset }),
    [snapshot, isBusy, run, cancel, reset]
  );
}
