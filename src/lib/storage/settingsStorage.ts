import { CHUNK_RELOAD_STORAGE_KEY } from '../../app/chunkRecovery';
import type { DockScrollMode } from '../../hooks/useAdaptiveDockScroll';
import type { CoreSpaceId } from '../../types/content';
import { LIBRARY_STORAGE_KEY } from './libraryStorage';

export const SETTINGS_STORAGE_KEY = 'uvora_settings_v1';
export const THEME_LEGACY_KEY = 'uvora_theme_v1';
export const RECENT_SEARCHES_KEY = 'uvora_recent_searches_v1';
export const DISCOVER_SHORTLIST_STORAGE_KEY = 'uvora_discover_shortlist_v1';
export const HOWTO_PROGRESS_STORAGE_KEY = 'uvora_howto_progress_v1';
export const SETTINGS_SCHEMA_VERSION = 1;
export const UVORA_SHELL_CACHE_PREFIX = 'uvora-shell-';

export type ThemePreference = 'dark' | 'light' | 'system';
export type AccentPreset = 'aurora-blue' | 'violet' | 'cyan' | 'indigo';
export type InterfaceDensity = 'comfortable' | 'compact';
export type TextScaleOption = 100 | 112 | 125;
export type ReducedMotionPreference = 'system' | 'reduce';

export interface UvoraSettings {
  version: number;
  themePreference: ThemePreference;
  accent: AccentPreset;
  density: InterfaceDensity;
  textScale: TextScaleOption;
  reducedGlass: boolean;
  highContrast: boolean;
  enhancedFocus: boolean;
  reducedMotion: ReducedMotionPreference;
  dockMode: DockScrollMode;
  saveSearchHistory: boolean;
  defaultSearchScope: 'all' | CoreSpaceId;
}

const VALID_THEMES = new Set<ThemePreference>(['dark', 'light', 'system']);
const VALID_ACCENTS = new Set<AccentPreset>(['aurora-blue', 'violet', 'cyan', 'indigo']);
const VALID_DENSITIES = new Set<InterfaceDensity>(['comfortable', 'compact']);
const VALID_TEXT_SCALES = new Set<TextScaleOption>([100, 112, 125]);
const VALID_MOTION = new Set<ReducedMotionPreference>(['system', 'reduce']);
const VALID_DOCK_MODES = new Set<DockScrollMode>(['auto', 'expanded', 'compact']);
const VALID_SCOPES = new Set<string>([
  'all',
  'tools',
  'education',
  'technology',
  'explore',
  'answers',
  'resources',
]);

export function createDefaultSettings(): UvoraSettings {
  return {
    version: SETTINGS_SCHEMA_VERSION,
    themePreference: 'dark',
    accent: 'aurora-blue',
    density: 'comfortable',
    textScale: 100,
    reducedGlass: false,
    highContrast: false,
    enhancedFocus: false,
    reducedMotion: 'system',
    dockMode: 'auto',
    saveSearchHistory: true,
    defaultSearchScope: 'all',
  };
}

export function validateSettings(raw: unknown, legacyTheme?: string | null): UvoraSettings {
  const defaults = createDefaultSettings();
  if (legacyTheme === 'light' || legacyTheme === 'dark') {
    defaults.themePreference = legacyTheme;
  }

  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const obj = raw as Record<string, unknown>;
  return {
    version: SETTINGS_SCHEMA_VERSION,
    themePreference: VALID_THEMES.has(obj.themePreference as ThemePreference)
      ? (obj.themePreference as ThemePreference)
      : defaults.themePreference,
    accent: VALID_ACCENTS.has(obj.accent as AccentPreset)
      ? (obj.accent as AccentPreset)
      : defaults.accent,
    density: VALID_DENSITIES.has(obj.density as InterfaceDensity)
      ? (obj.density as InterfaceDensity)
      : defaults.density,
    textScale: VALID_TEXT_SCALES.has(obj.textScale as TextScaleOption)
      ? (obj.textScale as TextScaleOption)
      : defaults.textScale,
    reducedGlass: typeof obj.reducedGlass === 'boolean' ? obj.reducedGlass : defaults.reducedGlass,
    highContrast: typeof obj.highContrast === 'boolean' ? obj.highContrast : defaults.highContrast,
    enhancedFocus:
      typeof obj.enhancedFocus === 'boolean' ? obj.enhancedFocus : defaults.enhancedFocus,
    reducedMotion: VALID_MOTION.has(obj.reducedMotion as ReducedMotionPreference)
      ? (obj.reducedMotion as ReducedMotionPreference)
      : defaults.reducedMotion,
    dockMode: VALID_DOCK_MODES.has(obj.dockMode as DockScrollMode)
      ? (obj.dockMode as DockScrollMode)
      : defaults.dockMode,
    saveSearchHistory:
      typeof obj.saveSearchHistory === 'boolean'
        ? obj.saveSearchHistory
        : defaults.saveSearchHistory,
    defaultSearchScope:
      typeof obj.defaultSearchScope === 'string' && VALID_SCOPES.has(obj.defaultSearchScope)
        ? (obj.defaultSearchScope as 'all' | CoreSpaceId)
        : defaults.defaultSearchScope,
  };
}

export function parseSettingsJson(rawJson: string | null, legacyTheme?: string | null): UvoraSettings {
  if (!rawJson) return validateSettings(null, legacyTheme);
  try {
    return validateSettings(JSON.parse(rawJson), legacyTheme);
  } catch {
    return validateSettings(null, legacyTheme);
  }
}

export function loadSettingsFromStorage(
  storage: Pick<Storage, 'getItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): UvoraSettings {
  if (!storage) return createDefaultSettings();
  try {
    const raw = storage.getItem(SETTINGS_STORAGE_KEY);
    const legacyTheme = storage.getItem(THEME_LEGACY_KEY);
    return parseSettingsJson(raw, legacyTheme);
  } catch {
    return createDefaultSettings();
  }
}

export function saveSettingsToStorage(
  settings: UvoraSettings,
  storage: Pick<Storage, 'setItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): { ok: boolean; error?: string } {
  if (!storage) return { ok: false, error: 'Local storage is unavailable.' };
  try {
    storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    if (settings.themePreference === 'dark' || settings.themePreference === 'light') {
      storage.setItem(THEME_LEGACY_KEY, settings.themePreference);
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Unable to persist settings to local storage.' };
  }
}

export function hasPersistedSettings(
  storage: Pick<Storage, 'getItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): boolean {
  if (!storage) return false;
  try {
    return (
      storage.getItem(SETTINGS_STORAGE_KEY) !== null ||
      storage.getItem(THEME_LEGACY_KEY) !== null
    );
  } catch {
    return false;
  }
}

export function removeUvoraStorageKey(
  key: string,
  storage: Pick<Storage, 'removeItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export interface StorageKeyMeasurement {
  key: string;
  label: string;
  bytes: number;
  present: boolean;
}

export interface UvoraStorageReport {
  available: boolean;
  totalBytes: number;
  items: StorageKeyMeasurement[];
}

export const KNOWN_UVORA_KEYS: Array<{ key: string; label: string }> = [
  { key: SETTINGS_STORAGE_KEY, label: 'Preferences & Accessibility' },
  { key: THEME_LEGACY_KEY, label: 'Theme preference' },
  { key: LIBRARY_STORAGE_KEY, label: 'Library (Bookmarks, Files, Collections, History)' },
  { key: 'uvora_notes_v1', label: 'Quick Notes & Scratchpad' },
  { key: 'uvora_focus_v1', label: 'Focus Timer & Task Board' },
  { key: 'uvora_flashcards_v1', label: 'Education Study Flashcards' },
  { key: 'uvora_studio_prefs_v1', label: 'File Studio Pins & Recent Tools' },
  { key: 'uvora_reading_list_v1', label: 'Knowledge Reading List' },
  { key: DISCOVER_SHORTLIST_STORAGE_KEY, label: 'Discover Product Shortlist' },
  { key: HOWTO_PROGRESS_STORAGE_KEY, label: 'How-To Checklist Progress' },
  { key: RECENT_SEARCHES_KEY, label: 'Recent search queries' },
];

export const KNOWN_UVORA_SESSION_KEYS: Array<{ key: string; label: string }> = [
  { key: CHUNK_RELOAD_STORAGE_KEY, label: 'Chunk-reload recovery guard (session)' },
];

function measureKnownKeys(
  keys: Array<{ key: string; label: string }>,
  storage: Pick<Storage, 'getItem'> | null
): UvoraStorageReport {
  if (!storage) {
    return { available: false, totalBytes: 0, items: [] };
  }

  try {
    const items: StorageKeyMeasurement[] = keys.map(({ key, label }) => {
      const value = storage.getItem(key);
      if (value === null) {
        return { key, label, bytes: 0, present: false };
      }
      const bytes =
        typeof TextEncoder !== 'undefined'
          ? new TextEncoder().encode(key + value).length
          : (key.length + value.length) * 2;
      return { key, label, bytes, present: true };
    });

    return {
      available: true,
      totalBytes: items.reduce((acc, item) => acc + item.bytes, 0),
      items,
    };
  } catch {
    return { available: false, totalBytes: 0, items: [] };
  }
}

export function measureUvoraStorage(
  storage: Pick<Storage, 'getItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): UvoraStorageReport {
  return measureKnownKeys(KNOWN_UVORA_KEYS, storage);
}

export function measureUvoraSessionStorage(
  storage: Pick<Storage, 'getItem'> | null =
    typeof window !== 'undefined' ? window.sessionStorage : null
): UvoraStorageReport {
  return measureKnownKeys(KNOWN_UVORA_SESSION_KEYS, storage);
}

/**
 * Removes ONLY UVORA's own prefixed localStorage keys (`uvora_*`). Never clears unrelated site storage.
 */
export function clearAllUvoraStorage(
  storage: Pick<Storage, 'removeItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): boolean {
  if (!storage) return false;
  try {
    for (const { key } of KNOWN_UVORA_KEYS) {
      storage.removeItem(key);
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Removes ONLY UVORA's own sessionStorage keys. Never clears unrelated site sessionStorage.
 */
export function clearUvoraSessionStorage(
  storage: Pick<Storage, 'removeItem'> | null =
    typeof window !== 'undefined' ? window.sessionStorage : null
): { ok: boolean; clearedKeys: string[]; error?: string } {
  if (!storage) {
    return { ok: false, clearedKeys: [], error: 'Session storage is unavailable.' };
  }
  const clearedKeys: string[] = [];
  try {
    for (const { key } of KNOWN_UVORA_SESSION_KEYS) {
      storage.removeItem(key);
      clearedKeys.push(key);
    }
    return { ok: true, clearedKeys };
  } catch {
    return {
      ok: false,
      clearedKeys,
      error: 'Unable to clear UVORA session storage in this browsing mode.',
    };
  }
}

export interface ClearAllUvoraDataResult {
  ok: boolean;
  localStorageCleared: boolean;
  sessionStorageCleared: boolean;
  clearedLocalKeys: string[];
  clearedSessionKeys: string[];
  errors: string[];
}

/**
 * Clears ONLY UVORA's known localStorage and sessionStorage keys.
 * Leaves unrelated site storage and Cache Storage untouched.
 */
export function clearAllUvoraLocalData(options?: {
  localStorage?: Pick<Storage, 'removeItem'> | null;
  sessionStorage?: Pick<Storage, 'removeItem'> | null;
}): ClearAllUvoraDataResult {
  const local =
    options && 'localStorage' in options
      ? options.localStorage ?? null
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;
  const session =
    options && 'sessionStorage' in options
      ? options.sessionStorage ?? null
      : typeof window !== 'undefined'
        ? window.sessionStorage
        : null;

  const clearedLocalKeys: string[] = [];
  const errors: string[] = [];
  let localStorageCleared = false;

  if (!local) {
    errors.push('Local storage is unavailable.');
  } else {
    try {
      for (const { key } of KNOWN_UVORA_KEYS) {
        local.removeItem(key);
        clearedLocalKeys.push(key);
      }
      localStorageCleared = true;
    } catch {
      errors.push('Unable to clear some UVORA localStorage keys.');
    }
  }

  const sessionRes = clearUvoraSessionStorage(session);
  if (!sessionRes.ok && sessionRes.error) {
    errors.push(sessionRes.error);
  }

  return {
    ok: localStorageCleared && sessionRes.ok,
    localStorageCleared,
    sessionStorageCleared: sessionRes.ok,
    clearedLocalKeys,
    clearedSessionKeys: sessionRes.clearedKeys,
    errors,
  };
}

export interface UvoraCacheMeasurement {
  supported: boolean;
  names: string[];
  count: number;
  error?: string;
}

export interface ClearUvoraCachesResult {
  ok: boolean;
  supported: boolean;
  deletedCount: number;
  deletedNames: string[];
  failedNames: string[];
  error?: string;
}

function getDefaultCacheStorage(): CacheStorage | null {
  if (typeof window === 'undefined' || typeof window.caches === 'undefined') {
    return null;
  }
  return window.caches;
}

/**
 * Measures ONLY UVORA app-shell caches (`uvora-shell-*`). Never inspects or deletes unrelated caches.
 */
export async function measureUvoraAppShellCaches(
  cacheStorage: Pick<CacheStorage, 'keys'> | null = getDefaultCacheStorage()
): Promise<UvoraCacheMeasurement> {
  if (!cacheStorage) {
    return {
      supported: false,
      names: [],
      count: 0,
      error: 'Cache Storage API is not supported in this browsing context.',
    };
  }
  try {
    const allNames = await cacheStorage.keys();
    const names = allNames.filter((name) => name.startsWith(UVORA_SHELL_CACHE_PREFIX));
    return { supported: true, names, count: names.length };
  } catch {
    return {
      supported: true,
      names: [],
      count: 0,
      error: 'Unable to inspect browser Cache Storage in this browsing context.',
    };
  }
}

/**
 * Deletes ONLY UVORA app-shell caches matching `uvora-shell-*`.
 * Unrelated origin caches are strictly preserved.
 */
export async function clearUvoraAppShellCaches(
  cacheStorage: Pick<CacheStorage, 'keys' | 'delete'> | null = getDefaultCacheStorage()
): Promise<ClearUvoraCachesResult> {
  if (!cacheStorage) {
    return {
      ok: false,
      supported: false,
      deletedCount: 0,
      deletedNames: [],
      failedNames: [],
      error: 'Cache Storage API is not supported in this browsing context.',
    };
  }
  try {
    const allNames = await cacheStorage.keys();
    const targets = allNames.filter((name) => name.startsWith(UVORA_SHELL_CACHE_PREFIX));
    const deletedNames: string[] = [];
    const failedNames: string[] = [];
    for (const name of targets) {
      try {
        const deleted = await cacheStorage.delete(name);
        if (deleted) {
          deletedNames.push(name);
        } else {
          failedNames.push(name);
        }
      } catch {
        failedNames.push(name);
      }
    }
    return {
      ok: failedNames.length === 0,
      supported: true,
      deletedCount: deletedNames.length,
      deletedNames,
      failedNames,
      ...(failedNames.length > 0
        ? { error: `Could not delete ${failedNames.length} app-shell cache(s).` }
        : {}),
    };
  } catch {
    return {
      ok: false,
      supported: true,
      deletedCount: 0,
      deletedNames: [],
      failedNames: [],
      error: 'Unable to clear browser Cache Storage in this browsing context.',
    };
  }
}

// ---------------------------------------------------------------------------
// In-memory subscriber helpers for same-tab state synchronization (IM-02)
// ---------------------------------------------------------------------------

type DiscoverShortlistListener = (slugs: string[]) => void;
const discoverShortlistListeners = new Set<DiscoverShortlistListener>();

function emitDiscoverShortlist(slugs: string[]): void {
  const snapshot = [...slugs];
  for (const listener of discoverShortlistListeners) {
    listener(snapshot);
  }
}

export function readDiscoverShortlist(
  storage: Pick<Storage, 'getItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): string[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(DISCOVER_SHORTLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export function writeDiscoverShortlist(
  slugs: string[],
  storage: Pick<Storage, 'setItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): boolean {
  const clean = Array.from(new Set(slugs.filter((s) => typeof s === 'string' && s.trim().length > 0)));
  let ok = false;
  if (storage) {
    try {
      storage.setItem(DISCOVER_SHORTLIST_STORAGE_KEY, JSON.stringify(clean));
      ok = true;
    } catch {
      ok = false;
    }
  }
  emitDiscoverShortlist(clean);
  return ok;
}

export function clearDiscoverShortlist(
  storage: Pick<Storage, 'removeItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): boolean {
  const ok = removeUvoraStorageKey(DISCOVER_SHORTLIST_STORAGE_KEY, storage);
  emitDiscoverShortlist([]);
  return ok;
}

export function notifyDiscoverShortlistUpdated(
  storage: Pick<Storage, 'getItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): void {
  emitDiscoverShortlist(readDiscoverShortlist(storage));
}

export function subscribeDiscoverShortlist(listener: DiscoverShortlistListener): () => void {
  discoverShortlistListeners.add(listener);
  return () => {
    discoverShortlistListeners.delete(listener);
  };
}

export type HowToProgressMap = Record<string, string[]>;
type HowToProgressListener = (progress: HowToProgressMap) => void;
const howToProgressListeners = new Set<HowToProgressListener>();

function emitHowToProgress(progress: HowToProgressMap): void {
  const snapshot: HowToProgressMap = {};
  for (const [k, v] of Object.entries(progress)) {
    snapshot[k] = [...v];
  }
  for (const listener of howToProgressListeners) {
    listener(snapshot);
  }
}

export function readHowToProgress(
  storage: Pick<Storage, 'getItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): HowToProgressMap {
  if (!storage) return {};
  try {
    const raw = storage.getItem(HOWTO_PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: HowToProgressMap = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (Array.isArray(value)) {
        out[key] = value.filter((item): item is string => typeof item === 'string');
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function writeHowToProgress(
  progress: HowToProgressMap,
  storage: Pick<Storage, 'setItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): boolean {
  let ok = false;
  if (storage) {
    try {
      storage.setItem(HOWTO_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
      ok = true;
    } catch {
      ok = false;
    }
  }
  emitHowToProgress(progress);
  return ok;
}

export function clearHowToProgress(
  storage: Pick<Storage, 'removeItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): boolean {
  const ok = removeUvoraStorageKey(HOWTO_PROGRESS_STORAGE_KEY, storage);
  emitHowToProgress({});
  return ok;
}

export function notifyHowToProgressUpdated(
  storage: Pick<Storage, 'getItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): void {
  emitHowToProgress(readHowToProgress(storage));
}

export function subscribeHowToProgress(listener: HowToProgressListener): () => void {
  howToProgressListeners.add(listener);
  return () => {
    howToProgressListeners.delete(listener);
  };
}

type RecentSearchesListener = (queries: string[]) => void;
const recentSearchesListeners = new Set<RecentSearchesListener>();

export function notifyRecentSearchesCleared(): void {
  for (const listener of recentSearchesListeners) {
    listener([]);
  }
}

export function subscribeRecentSearches(listener: RecentSearchesListener): () => void {
  recentSearchesListeners.add(listener);
  return () => {
    recentSearchesListeners.delete(listener);
  };
}
