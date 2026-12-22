import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  SETTINGS_STORAGE_KEY,
  THEME_LEGACY_KEY,
  type UvoraSettings,
  createDefaultSettings,
  hasPersistedSettings,
  loadSettingsFromStorage,
  removeUvoraStorageKey,
  saveSettingsToStorage,
} from '../../lib/storage/settingsStorage';
import type { ThemeMode } from '../../theme/tokens';

export interface SettingsContextValue {
  settings: UvoraSettings;
  resolvedTheme: ThemeMode;
  isDark: boolean;
  updateSetting: <K extends keyof UvoraSettings>(key: K, value: UvoraSettings[K]) => void;
  toggleThemeQuick: () => void;
  selectThemeQuick: (mode: ThemeMode) => void;
  resetSettings: () => void;
  clearSettingsWithoutPersist: () => void;
  clearThemeKeyWithoutPersist: () => void;
  reloadSettingsFromStorage: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

function getSystemDarkPreference(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<UvoraSettings>(() => loadSettingsFromStorage());
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    getSystemDarkPreference()
  );
  // Prevent mount/clear/system-theme effects from recreating uvora_settings_v1 / uvora_theme_v1
  // until the user explicitly modifies a preference.
  const persistSuppressedRef = useRef<boolean>(!hasPersistedSettings());

  // Sync live with OS theme changes when themePreference === 'system'
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => setSystemPrefersDark(mq.matches);
    handleChange();
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const resolvedTheme: ThemeMode =
    settings.themePreference === 'system'
      ? systemPrefersDark
        ? 'dark'
        : 'light'
      : settings.themePreference;

  // Apply all real runtime DOM attributes (matched to CSS hooks in src/index.css)
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;

    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute(
        'content',
        resolvedTheme === 'dark' ? '#060811' : '#F1F5FB'
      );
    }

    if (settings.accent === 'aurora-blue') {
      delete root.dataset.accent;
    } else {
      root.dataset.accent = settings.accent;
    }

    if (settings.density === 'compact') {
      root.dataset.density = 'compact';
    } else {
      delete root.dataset.density;
    }

    if (settings.textScale === 100) {
      delete root.dataset.textScale;
    } else {
      root.dataset.textScale = String(settings.textScale);
    }

    if (settings.reducedGlass) {
      root.dataset.glass = 'reduced';
    } else {
      delete root.dataset.glass;
    }

    if (settings.highContrast) {
      root.dataset.contrast = 'high';
    } else {
      delete root.dataset.contrast;
    }

    if (settings.enhancedFocus) {
      root.dataset.focus = 'enhanced';
    } else {
      delete root.dataset.focus;
    }

    if (settings.reducedMotion === 'reduce') {
      root.dataset.motion = 'reduce';
    } else {
      delete root.dataset.motion;
    }

    if (!persistSuppressedRef.current) {
      saveSettingsToStorage(settings);
    }
  }, [settings, resolvedTheme]);

  const updateSetting = useCallback(
    <K extends keyof UvoraSettings>(key: K, value: UvoraSettings[K]) => {
      persistSuppressedRef.current = false;
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const toggleThemeQuick = useCallback(() => {
    persistSuppressedRef.current = false;
    setSettings((prev) => {
      const currentResolved =
        prev.themePreference === 'system'
          ? systemPrefersDark
            ? 'dark'
            : 'light'
          : prev.themePreference;
      return {
        ...prev,
        themePreference: currentResolved === 'dark' ? 'light' : 'dark',
      };
    });
  }, [systemPrefersDark]);

  const selectThemeQuick = useCallback((mode: ThemeMode) => {
    persistSuppressedRef.current = false;
    setSettings((prev) => ({ ...prev, themePreference: mode }));
  }, []);

  const resetSettings = useCallback(() => {
    persistSuppressedRef.current = false;
    const defaults = createDefaultSettings();
    setSettings(defaults);
    saveSettingsToStorage(defaults);
  }, []);

  const clearSettingsWithoutPersist = useCallback(() => {
    persistSuppressedRef.current = true;
    removeUvoraStorageKey(SETTINGS_STORAGE_KEY);
    removeUvoraStorageKey(THEME_LEGACY_KEY);
    setSettings(createDefaultSettings());
  }, []);

  const clearThemeKeyWithoutPersist = useCallback(() => {
    removeUvoraStorageKey(THEME_LEGACY_KEY);
    let hasMainSettings = false;
    try {
      hasMainSettings =
        typeof window !== 'undefined' &&
        window.localStorage.getItem(SETTINGS_STORAGE_KEY) !== null;
    } catch {
      hasMainSettings = false;
    }
    if (!hasMainSettings) {
      persistSuppressedRef.current = true;
      setSettings((prev) => ({ ...prev, themePreference: 'dark' }));
    }
  }, []);

  const reloadSettingsFromStorage = useCallback(() => {
    persistSuppressedRef.current = !hasPersistedSettings();
    setSettings(loadSettingsFromStorage());
  }, []);

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      resolvedTheme,
      isDark: resolvedTheme === 'dark',
      updateSetting,
      toggleThemeQuick,
      selectThemeQuick,
      resetSettings,
      clearSettingsWithoutPersist,
      clearThemeKeyWithoutPersist,
      reloadSettingsFromStorage,
    }),
    [
      settings,
      resolvedTheme,
      updateSetting,
      toggleThemeQuick,
      selectThemeQuick,
      resetSettings,
      clearSettingsWithoutPersist,
      clearThemeKeyWithoutPersist,
      reloadSettingsFromStorage,
    ]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used within SettingsProvider');
  }
  return ctx;
}
