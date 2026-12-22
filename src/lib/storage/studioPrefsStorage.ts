export interface RecentStudioTool {
  id: string;
  visitedAt: number;
}

export interface StudioPrefs {
  pinnedToolIds: string[];
  recentTools: RecentStudioTool[];
}

export const STUDIO_PREFS_STORAGE_KEY = 'uvora_studio_prefs_v1';
const MAX_RECENT_TOOLS = 4;
const STUDIO_PREFS_EVENT = 'uvora:studio-prefs-change';

const DEFAULT_PREFS: StudioPrefs = {
  pinnedToolIds: [],
  recentTools: [],
};

function sanitizePrefs(raw: unknown): StudioPrefs {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PREFS };
  const record = raw as Record<string, unknown>;

  const pinnedToolIds = Array.isArray(record.pinnedToolIds)
    ? Array.from(
        new Set(
          record.pinnedToolIds.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        )
      )
    : [];

  const recentTools: RecentStudioTool[] = [];
  if (Array.isArray(record.recentTools)) {
    const seen = new Set<string>();
    for (const entry of record.recentTools) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      if (typeof e.id !== 'string' || !e.id.trim() || seen.has(e.id)) continue;
      const visitedAt = typeof e.visitedAt === 'number' && Number.isFinite(e.visitedAt) ? e.visitedAt : Date.now();
      seen.add(e.id);
      recentTools.push({ id: e.id, visitedAt });
      if (recentTools.length >= MAX_RECENT_TOOLS) break;
    }
  }

  return { pinnedToolIds, recentTools };
}

export function loadStudioPrefs(): StudioPrefs {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFS };
  try {
    const raw = window.localStorage.getItem(STUDIO_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    return sanitizePrefs(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function saveStudioPrefs(next: StudioPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STUDIO_PREFS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(STUDIO_PREFS_EVENT, { detail: next }));
  } catch {
    // Ignore storage quota or private-mode errors safely.
  }
}

export function togglePinnedStudioTool(toolId: string): StudioPrefs {
  const current = loadStudioPrefs();
  const exists = current.pinnedToolIds.includes(toolId);
  const pinnedToolIds = exists
    ? current.pinnedToolIds.filter((id) => id !== toolId)
    : [toolId, ...current.pinnedToolIds];
  const next: StudioPrefs = { ...current, pinnedToolIds };
  saveStudioPrefs(next);
  return next;
}

export function recordRecentStudioTool(toolId: string): StudioPrefs {
  if (!toolId.trim()) return loadStudioPrefs();
  const current = loadStudioPrefs();
  const filtered = current.recentTools.filter((item) => item.id !== toolId);
  const next: StudioPrefs = {
    ...current,
    recentTools: [{ id: toolId, visitedAt: Date.now() }, ...filtered].slice(0, MAX_RECENT_TOOLS),
  };
  saveStudioPrefs(next);
  return next;
}

export function clearStudioPrefs(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STUDIO_PREFS_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(STUDIO_PREFS_EVENT, { detail: { ...DEFAULT_PREFS } }));
  } catch {
    // Ignore storage errors safely.
  }
}

export function notifyStudioPrefsUpdated(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(STUDIO_PREFS_EVENT, { detail: loadStudioPrefs() }));
}

export function subscribeStudioPrefs(callback: (prefs: StudioPrefs) => void): () => void {
  if (typeof window === 'undefined') return () => undefined;

  const onCustom = (event: Event) => {
    const detail = (event as CustomEvent<StudioPrefs>).detail;
    callback(detail ? sanitizePrefs(detail) : loadStudioPrefs());
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key === STUDIO_PREFS_STORAGE_KEY || event.key === null) {
      callback(loadStudioPrefs());
    }
  };

  window.addEventListener(STUDIO_PREFS_EVENT, onCustom);
  window.addEventListener('storage', onStorage);

  return () => {
    window.removeEventListener(STUDIO_PREFS_EVENT, onCustom);
    window.removeEventListener('storage', onStorage);
  };
}
