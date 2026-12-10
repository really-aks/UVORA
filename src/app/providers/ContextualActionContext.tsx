import type { LucideIcon } from 'lucide-react';
import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocation } from 'react-router';
import { normalizePathname } from '../routing/navState';

export type ContextualActionTone = 'default' | 'accent' | 'success';

export interface DockContextualAction {
  /** Stable identifier for keys and diagnostics */
  id: string;
  /** Lucide icon component rendered by the navigation surface */
  icon: LucideIcon;
  /** Accessible button label required for screen readers */
  label: string;
  /** Real executable handler for the current route */
  onAction: () => void;
  /** Explicit visibility toggle; when false the action is omitted */
  visible?: boolean;
  /** Optional disabled state */
  disabled?: boolean;
  /** Optional active/toggled visual indicator (e.g., copied/saved) */
  isActive?: boolean;
  /** Optional emphasis styling */
  tone?: ContextualActionTone;
  /** Optional ARIA pressed state for toggle controls */
  ariaPressed?: boolean;
}

export interface ContextualActionRecord {
  ownerPath: string;
  token: symbol;
  action: DockContextualAction;
}

interface ContextualActionContextValue {
  activeAction: DockContextualAction | null;
  registerAction: (record: ContextualActionRecord) => void;
  unregisterAction: (token: symbol) => void;
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Pure helper: constructs a normalized route-owned contextual action record.
 */
export function createActionRecord(
  pathname: string,
  token: symbol,
  action: DockContextualAction
): ContextualActionRecord {
  return {
    ownerPath: normalizePathname(pathname),
    token,
    action,
  };
}

/**
 * Pure helper: registers or updates the active contextual action record.
 */
export function registerActionRecord(
  _current: ContextualActionRecord | null,
  next: ContextualActionRecord
): ContextualActionRecord {
  return next;
}

/**
 * Pure helper: token-guarded cleanup so a delayed unmount from a previous route
 * can never clear a newly mounted route's contextual action.
 */
export function unregisterActionRecord(
  current: ContextualActionRecord | null,
  token: symbol
): ContextualActionRecord | null {
  if (!current) return null;
  return current.token === token ? null : current;
}

/**
 * Pure helper: synchronous route-mismatch guard.
 * Returns `null` immediately whenever `currentPathname` differs from `record.ownerPath`
 * or when `record.action.visible === false`, preventing stale actions from leaking
 * across route transitions or lazy `<Suspense>` boundaries.
 */
export function resolveContextualAction(
  record: ContextualActionRecord | null,
  currentPathname: string
): DockContextualAction | null {
  if (!record) return null;
  if (record.ownerPath !== normalizePathname(currentPathname)) {
    return null;
  }
  if (record.action.visible === false) {
    return null;
  }
  return record.action;
}

const ContextualActionContext =
  createContext<ContextualActionContextValue | null>(null);

interface ContextualActionProviderProps {
  children: ReactNode;
}

export function ContextualActionProvider({
  children,
}: ContextualActionProviderProps) {
  const { pathname } = useLocation();
  const normalizedPath = normalizePathname(pathname);
  const [record, setRecord] = useState<ContextualActionRecord | null>(null);

  const registerAction = useCallback((next: ContextualActionRecord) => {
    setRecord((prev) => registerActionRecord(prev, next));
  }, []);

  const unregisterAction = useCallback((token: symbol) => {
    setRecord((prev) => unregisterActionRecord(prev, token));
  }, []);

  // Reclaim stale record references after route transitions that register no new action.
  // Render-time gating via `resolveContextualAction` already ensures zero stale frames.
  useEffect(() => {
    setRecord((prev) => {
      if (!prev) return null;
      return prev.ownerPath === normalizedPath ? prev : null;
    });
  }, [normalizedPath]);

  const activeAction = useMemo(
    () => resolveContextualAction(record, normalizedPath),
    [record, normalizedPath]
  );

  const contextValue = useMemo<ContextualActionContextValue>(
    () => ({
      activeAction,
      registerAction,
      unregisterAction,
    }),
    [activeAction, registerAction, unregisterAction]
  );

  return (
    <ContextualActionContext.Provider value={contextValue}>
      {children}
    </ContextualActionContext.Provider>
  );
}

/**
 * Reads the currently active, route-verified contextual action (or `null` when none applies).
 */
export function useContextualAction(): DockContextualAction | null {
  const ctx = useContext(ContextualActionContext);
  if (!ctx) {
    throw new Error(
      'useContextualAction must be used within ContextualActionProvider'
    );
  }
  return ctx.activeAction;
}

/**
 * Declarative hook for pages to register a genuine, route-scoped contextual action.
 * Uses primitive value dependencies + ref-backed handler indirection so inline object
 * literals never cause redundant state updates or render loops, and cleans up via a
 * unique Symbol token on unmount.
 */
export function usePageContextualAction(
  action: DockContextualAction | null
): void {
  const ctx = useContext(ContextualActionContext);
  if (!ctx) {
    throw new Error(
      'usePageContextualAction must be used within ContextualActionProvider'
    );
  }

  const { pathname } = useLocation();
  const { registerAction, unregisterAction } = ctx;
  const tokenRef = useRef<symbol | null>(null);
  if (tokenRef.current === null) {
    tokenRef.current = Symbol('uvora-contextual-action');
  }

  const latestHandlerRef = useRef<(() => void) | undefined>(action?.onAction);
  latestHandlerRef.current = action?.onAction;

  const stableOnAction = useCallback(() => {
    latestHandlerRef.current?.();
  }, []);

  const hasAction = action !== null;
  const id = action?.id;
  const icon = action?.icon;
  const label = action?.label;
  const visible = action?.visible;
  const disabled = action?.disabled;
  const isActive = action?.isActive;
  const tone = action?.tone;
  const ariaPressed = action?.ariaPressed;

  useIsomorphicLayoutEffect(() => {
    const token = tokenRef.current;
    if (!token) return;

    if (!hasAction || !id || !icon || !label || visible === false) {
      unregisterAction(token);
      return;
    }

    registerAction(
      createActionRecord(pathname, token, {
        id,
        icon,
        label,
        onAction: stableOnAction,
        visible,
        disabled,
        isActive,
        tone,
        ariaPressed,
      })
    );
  }, [
    pathname,
    hasAction,
    id,
    icon,
    label,
    visible,
    disabled,
    isActive,
    tone,
    ariaPressed,
    stableOnAction,
    registerAction,
    unregisterAction,
  ]);

  useIsomorphicLayoutEffect(() => {
    const token = tokenRef.current;
    return () => {
      if (token) {
        unregisterAction(token);
      }
    };
  }, [unregisterAction]);
}
