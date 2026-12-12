import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  type UvoraSettings,
  createDefaultSettings,
  loadSettingsFromStorage,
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

    saveSettingsToStorage(settings);
  }, [settings, resolvedTheme]);

  const updateSetting = useCallback(
    <K extends keyof UvoraSettings>(key: K, value: UvoraSettings[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const toggleThemeQuick = useCallback(() => {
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
    setSettings((prev) => ({ ...prev, themePreference: mode }));
  }, []);

  const resetSettings = useCallback(() => {
    const defaults = createDefaultSettings();
    setSettings(defaults);
    saveSettingsToStorage(defaults);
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
    }),
    [settings, resolvedTheme, updateSetting, toggleThemeQuick, selectThemeQuick, resetSettings]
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
