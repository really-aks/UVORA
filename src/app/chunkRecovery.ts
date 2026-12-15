/**
 * Guarded stale-chunk deployment recovery and safe runtime diagnostics for UVORA.
 *
 * When a new deployment replaces hashed JS/CSS chunks while a user still has an
 * older SPA HTML shell open, lazy route imports fail with chunk/preload errors.
 * This module provides:
 * 1. Accurate chunk-load error detection across Chromium, Safari, and Firefox.
 * 2. One-shot guarded reload protection via `sessionStorage` to prevent infinite
 *    reload loops if a network outage or persistent asset error occurs.
 * 3. `vite:preloadError` listener installation in `src/main.tsx`.
 * 4. Redacted, privacy-safe production error diagnostics (zero user file contents).
 */

export const CHUNK_RELOAD_STORAGE_KEY = 'uvora_chunk_reload_guard_v1';
export const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

export interface ChunkReloadStorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
}

export interface SafeErrorDiagnostics {
  code: 'UVORA-CHUNK-LOAD' | 'UVORA-RENDER-ERR';
  name: string;
  message: string;
  route: string;
  source: string;
  isChunkError: boolean;
  timestamp: string;
}

const CHUNK_ERROR_PATTERNS = [
  'failed to fetch dynamically imported module',
  'importing a module script failed',
  'error loading dynamically imported module',
  'unable to preload css',
  'loading chunk',
  'loading css chunk',
  'failed to load module script',
] as const;

function extractErrorNameAndMessage(error: unknown): {
  name: string;
  message: string;
} {
  if (error instanceof Error) {
    return {
      name: error.name || 'Error',
      message: error.message || '',
    };
  }
  if (typeof error === 'object' && error !== null) {
    const record = error as Record<string, unknown>;
    const name = typeof record.name === 'string' && record.name ? record.name : 'Error';
    const message =
      typeof record.message === 'string'
        ? record.message
        : typeof record.payload === 'object' &&
            record.payload !== null &&
            typeof (record.payload as Record<string, unknown>).message === 'string'
          ? String((record.payload as Record<string, unknown>).message)
          : '';
    return { name, message };
  }
  if (typeof error === 'string') {
    return { name: 'Error', message: error };
  }
  return { name: 'UnknownError', message: '' };
}

/**
 * Identifies dynamic import / Vite CSS preload failures across browsers.
 */
export function isChunkLoadError(error: unknown): boolean {
  const { name, message } = extractErrorNameAndMessage(error);
  if (name === 'ChunkLoadError') {
    return true;
  }
  const normalized = message.toLowerCase();
  if (!normalized) return false;
  return CHUNK_ERROR_PATTERNS.some((pattern) => normalized.includes(pattern));
}

function getDefaultSessionStorage(): ChunkReloadStorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    // Private browsing or blocked storage
  }
  return null;
}

interface StoredReloadRecord {
  path: string;
  ts: number;
}

function readReloadRecord(storage: ChunkReloadStorageLike | null): StoredReloadRecord | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(CHUNK_RELOAD_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredReloadRecord>;
    if (typeof parsed.path === 'string' && typeof parsed.ts === 'number') {
      return { path: parsed.path, ts: parsed.ts };
    }
  } catch {
    // Ignore malformed or inaccessible storage entries
  }
  return null;
}

/**
 * Returns true if an automatic stale-chunk reload is permitted for `pathname`
 * without risking an infinite reload loop.
 */
export function canAttemptChunkReload(
  pathname: string,
  storage: ChunkReloadStorageLike | null = getDefaultSessionStorage(),
  now = Date.now(),
  cooldownMs = CHUNK_RELOAD_COOLDOWN_MS
): boolean {
  const existing = readReloadRecord(storage);
  if (!existing) return true;
  if (existing.path === pathname && now - existing.ts < cooldownMs) {
    return false;
  }
  return true;
}

/**
 * Records a stale-chunk reload attempt in sessionStorage.
 */
export function recordChunkReloadAttempt(
  pathname: string,
  storage: ChunkReloadStorageLike | null = getDefaultSessionStorage(),
  now = Date.now()
): void {
  if (!storage) return;
  try {
    const payload: StoredReloadRecord = { path: pathname, ts: now };
    storage.setItem(CHUNK_RELOAD_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode exceptions
  }
}

/**
 * Attempts a guarded one-shot page reload to pick up fresh deployment assets.
 * Returns true when reload was triggered, or false when suppressed by the loop guard.
 */
export function attemptGuardedChunkReload(options?: {
  pathname?: string;
  storage?: ChunkReloadStorageLike | null;
  reload?: () => void;
  now?: number;
  cooldownMs?: number;
}): boolean {
  const pathname =
    options?.pathname ??
    (typeof window !== 'undefined' ? window.location.pathname : '/');
  const storage =
    options?.storage !== undefined ? options.storage : getDefaultSessionStorage();
  const now = options?.now ?? Date.now();
  const cooldownMs = options?.cooldownMs ?? CHUNK_RELOAD_COOLDOWN_MS;

  if (!canAttemptChunkReload(pathname, storage, now, cooldownMs)) {
    return false;
  }

  recordChunkReloadAttempt(pathname, storage, now);

  const reloadFn =
    options?.reload ??
    (() => {
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
    });
  reloadFn();
  return true;
}

/**
 * Strips potentially sensitive URIs/query strings and bounds message length
 * so production error logs stay informative without leaking private user data.
 */
export function sanitizeDiagnosticMessage(rawMessage: string, maxLength = 180): string {
  const cleaned = rawMessage
    .replace(/data:[^\s'")]+/gi, 'data:[redacted]')
    .replace(/blob:[^\s'")]+/gi, 'blob:[redacted]')
    .replace(/\?[^\s'")]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length <= maxLength) {
    return cleaned || 'Unexpected runtime failure';
  }
  return `${cleaned.slice(0, maxLength - 1)}…`;
}

/**
 * Builds a privacy-safe diagnostic summary for production runtime/chunk errors.
 */
export function formatSafeErrorDiagnostics(
  error: unknown,
  context?: {
    pathname?: string;
    source?: string;
    isChunkError?: boolean;
    now?: Date;
  }
): SafeErrorDiagnostics {
  const { name, message } = extractErrorNameAndMessage(error);
  const chunkError = context?.isChunkError ?? isChunkLoadError(error);
  const route =
    context?.pathname ??
    (typeof window !== 'undefined' ? window.location.pathname : '/');

  return {
    code: chunkError ? 'UVORA-CHUNK-LOAD' : 'UVORA-RENDER-ERR',
    name: name.slice(0, 64),
    message: sanitizeDiagnosticMessage(message),
    route: route.split('?')[0] || '/',
    source: context?.source ?? 'runtime',
    isChunkError: chunkError,
    timestamp: (context?.now ?? new Date()).toISOString(),
  };
}

/**
 * Installs a guarded `vite:preloadError` handler so stale hashed asset chunks
 * after a deployment trigger a single clean reload instead of bricking navigation.
 * Returns a cleanup function that removes the listener.
 */
export function installVitePreloadErrorRecovery(
  targetWindow: Window | undefined = typeof window !== 'undefined' ? window : undefined,
  options?: {
    storage?: ChunkReloadStorageLike | null;
    reload?: () => void;
    cooldownMs?: number;
  }
): () => void {
  if (!targetWindow || typeof targetWindow.addEventListener !== 'function') {
    return () => {};
  }

  const handler = (event: Event) => {
    const preloadEvent = event as Event & { payload?: unknown };
    const payload = preloadEvent.payload ?? event;
    const pathname = targetWindow.location?.pathname || '/';
    const diagnostics = formatSafeErrorDiagnostics(payload, {
      pathname,
      source: 'vite:preloadError',
      isChunkError: true,
    });

    console.error('[UVORA Preload]', diagnostics);

    const didReload = attemptGuardedChunkReload({
      pathname,
      ...(options?.storage !== undefined ? { storage: options.storage } : {}),
      reload: options?.reload ?? (() => targetWindow.location.reload()),
      cooldownMs: options?.cooldownMs,
    });

    if (didReload) {
      event.preventDefault();
    }
  };

  targetWindow.addEventListener('vite:preloadError', handler);
  return () => {
    targetWindow.removeEventListener('vite:preloadError', handler);
  };
}
