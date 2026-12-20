import type { DockScrollMode } from '../../hooks/useAdaptiveDockScroll';
import type { CoreSpaceId } from '../../types/content';
import { LIBRARY_STORAGE_KEY } from './libraryStorage';

export const SETTINGS_STORAGE_KEY = 'uvora_settings_v1';
export const THEME_LEGACY_KEY = 'uvora_theme_v1';
export const RECENT_SEARCHES_KEY = 'uvora_recent_searches_v1';
export const SETTINGS_SCHEMA_VERSION = 1;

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

const KNOWN_UVORA_KEYS: Array<{ key: string; label: string }> = [
  { key: SETTINGS_STORAGE_KEY, label: 'Preferences & Accessibility' },
  { key: THEME_LEGACY_KEY, label: 'Theme preference' },
  { key: LIBRARY_STORAGE_KEY, label: 'Library (Bookmarks, Files, Collections, History)' },
  { key: 'uvora_notes_v1', label: 'Quick Notes & Scratchpad' },
  { key: 'uvora_focus_v1', label: 'Focus Timer & Task Board' },
  { key: 'uvora_flashcards_v1', label: 'Education Study Flashcards' },
  { key: 'uvora_studio_prefs_v1', label: 'File Studio Pins & Recent Tools' },
  { key: 'uvora_reading_list_v1', label: 'Knowledge Reading List' },
  { key: 'uvora_discover_shortlist_v1', label: 'Discover Product Shortlist' },
  { key: 'uvora_howto_progress_v1', label: 'How-To Checklist Progress' },
  { key: RECENT_SEARCHES_KEY, label: 'Recent search queries' },
];

export function measureUvoraStorage(
  storage: Pick<Storage, 'getItem'> | null =
    typeof window !== 'undefined' ? window.localStorage : null
): UvoraStorageReport {
  if (!storage) {
    return { available: false, totalBytes: 0, items: [] };
  }

  try {
    const items: StorageKeyMeasurement[] = KNOWN_UVORA_KEYS.map(({ key, label }) => {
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

/**
 * Removes ONLY UVORA's own prefixed keys (`uvora_*`). Never clears unrelated site storage.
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
