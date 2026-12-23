import {
  Accessibility,
  Check,
  Database,
  Download,
  HelpCircle,
  Palette,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { type ChangeEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { usePageContextualAction } from '../app/providers/ContextualActionContext';
import { useLibrary } from '../app/providers/LibraryContext';
import { useSettings } from '../app/providers/SettingsContext';
import { Button } from '../components/ui/Button';
import { PWAInstallButton } from '../components/ui/PWAInstallButton';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { CHUNK_RELOAD_STORAGE_KEY } from '../app/chunkRecovery';
import { SEARCH_SCOPES } from '../data/platformData';
import type { DockScrollMode } from '../hooks/useAdaptiveDockScroll';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { clearStoredRecentSearches } from '../hooks/useUniversalSearch';
import { triggerTextDownload } from '../lib/files/downloadHelper';
import {
  clearReadingList,
  notifyReadingListUpdated,
  READING_LIST_STORAGE_KEY,
} from '../lib/storage/readingListStorage';
import {
  type AccentPreset,
  DISCOVER_SHORTLIST_STORAGE_KEY,
  HOWTO_PROGRESS_STORAGE_KEY,
  type InterfaceDensity,
  RECENT_SEARCHES_KEY,
  type ReducedMotionPreference,
  SETTINGS_STORAGE_KEY,
  THEME_LEGACY_KEY,
  type TextScaleOption,
  type ThemePreference,
  type UvoraCacheMeasurement,
  clearAllUvoraLocalData,
  clearDiscoverShortlist,
  clearHowToProgress,
  clearUvoraAppShellCaches,
  clearUvoraSessionStorage,
  createDefaultSettings,
  measureUvoraAppShellCaches,
  measureUvoraSessionStorage,
  measureUvoraStorage,
  notifyDiscoverShortlistUpdated,
  notifyHowToProgressUpdated,
  removeUvoraStorageKey,
} from '../lib/storage/settingsStorage';
import {
  clearStudioPrefs,
  notifyStudioPrefsUpdated,
  STUDIO_PREFS_STORAGE_KEY,
} from '../lib/storage/studioPrefsStorage';
import { LIBRARY_STORAGE_KEY } from '../lib/storage/libraryStorage';
import {
  applyUvoraBackupPayload,
  buildUvoraBackupJson,
  MAX_BACKUP_BYTES,
  parseUvoraBackupJson,
} from '../lib/storage/workspaceAppsStorage';
import type { CoreSpaceId } from '../types/content';

type SettingsSectionId =
  | 'appearance'
  | 'personalisation'
  | 'accessibility'
  | 'search'
  | 'privacy';

const SECTIONS: Array<{ id: SettingsSectionId; label: string; icon: typeof Palette }> = [
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'personalisation', label: 'Personalisation', icon: Sliders },
  { id: 'accessibility', label: 'Accessibility', icon: Accessibility },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'privacy', label: 'Privacy & Storage', icon: Database },
];

const ACCENT_PRESETS: Array<{ id: AccentPreset; label: string; swatch: string }> = [
  { id: 'aurora-blue', label: 'Aurora Blue', swatch: '#2563EB' },
  { id: 'violet', label: 'Nebula Violet', swatch: '#7C3AED' },
  { id: 'cyan', label: 'Glacier Cyan', swatch: '#0891B2' },
  { id: 'indigo', label: 'Deep Indigo', swatch: '#4F46E5' },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(2)} KB`;
}

interface SearchableSettingItem {
  id: string;
  sectionId: SettingsSectionId;
  sectionLabel: string;
  title: string;
  currentValue: string;
  keywords: string;
  render: () => ReactNode;
}

export default function SettingsPage() {
  const { category } = useParams<{ category?: string }>();
  const navigate = useNavigate();
  const {
    settings,
    resolvedTheme,
    updateSetting,
    resetSettings,
    clearSettingsWithoutPersist,
    clearThemeKeyWithoutPersist,
    reloadSettingsFromStorage,
  } = useSettings();
  const {
    recentFiles,
    clearHistory,
    clearSavedLibrary,
    clearWorkspaceFiles,
    resetLessonProgress,
    clearLibraryWithoutPersist,
    reloadLibraryFromStorage,
  } = useLibrary();

  const initialSection: SettingsSectionId =
    SECTIONS.find((s) => s.id === category)?.id ?? 'appearance';
  const [activeSection, setActiveSection] = useState<SettingsSectionId>(initialSection);
  const [settingsQuery, setSettingsQuery] = useState('');
  const [storageReport, setStorageReport] = useState(() => measureUvoraStorage());
  const [sessionStorageReport, setSessionStorageReport] = useState(() =>
    measureUvoraSessionStorage()
  );
  const [cacheReport, setCacheReport] = useState<UvoraCacheMeasurement>({
    supported: typeof window !== 'undefined' && typeof window.caches !== 'undefined',
    names: [],
    count: 0,
  });
  const [isClearingCache, setIsClearingCache] = useState(false);
  const [confirmClearCache, setConfirmClearCache] = useState(false);
  const [cacheStatusMessage, setCacheStatusMessage] = useState<string | null>(null);
  const [cacheStatusError, setCacheStatusError] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);
  const isOnline = useOnlineStatus();

  useEffect(() => {
    const matched = SECTIONS.find((s) => s.id === category)?.id;
    if (matched) setActiveSection(matched);
  }, [category]);

  const refreshStorage = useCallback(() => {
    setStorageReport(measureUvoraStorage());
    setSessionStorageReport(measureUvoraSessionStorage());
  }, []);

  const refreshCaches = useCallback(async () => {
    const measurement = await measureUvoraAppShellCaches();
    setCacheReport(measurement);
  }, []);

  useEffect(() => {
    refreshStorage();
  }, [settings, activeSection, recentFiles.length, refreshStorage]);

  useEffect(() => {
    if (activeSection === 'privacy') {
      void refreshCaches();
    }
  }, [activeSection, refreshCaches]);

  usePageContextualAction({
    id: 'settings-help-centre',
    icon: HelpCircle,
    label: 'Open Help Centre',
    onAction: () => navigate('/help'),
  });

  const announce = useCallback(
    (msg: string) => {
      setStatusMessage(msg);
      refreshStorage();
    },
    [refreshStorage]
  );

  const savedSnapshotsCount = useMemo(
    () => recentFiles.filter((file) => file.storageMode === 'saved-snapshot').length,
    [recentFiles]
  );

  const activeAccentMeta = useMemo(
    () => ACCENT_PRESETS.find((preset) => preset.id === settings.accent) ?? ACCENT_PRESETS[0],
    [settings.accent]
  );

  const handleResetSection = useCallback(
    (section: SettingsSectionId) => {
      const defaults = createDefaultSettings();
      if (section === 'appearance') {
        updateSetting('themePreference', defaults.themePreference);
        updateSetting('accent', defaults.accent);
        updateSetting('reducedGlass', defaults.reducedGlass);
        updateSetting('highContrast', defaults.highContrast);
        announce('Restored Appearance settings to defaults.');
      } else if (section === 'personalisation') {
        updateSetting('density', defaults.density);
        updateSetting('dockMode', defaults.dockMode);
        announce('Restored Personalisation settings to defaults.');
      } else if (section === 'accessibility') {
        updateSetting('textScale', defaults.textScale);
        updateSetting('reducedMotion', defaults.reducedMotion);
        updateSetting('enhancedFocus', defaults.enhancedFocus);
        announce('Restored Accessibility settings to defaults.');
      } else if (section === 'search') {
        updateSetting('saveSearchHistory', defaults.saveSearchHistory);
        updateSetting('defaultSearchScope', defaults.defaultSearchScope);
        announce('Restored Search preferences to defaults.');
      }
    },
    [updateSetting, announce]
  );

  const handleClearSearchHistory = useCallback(() => {
    clearStoredRecentSearches();
    announce('Cleared local recent search queries.');
  }, [announce]);

  const handleClearReadingHistory = useCallback(() => {
    clearHistory();
    announce('Cleared local reading history.');
  }, [clearHistory, announce]);

  const handleClearWorkspaceFiles = useCallback(() => {
    clearWorkspaceFiles();
    announce('Cleared local workspace file history and saved text snapshots.');
  }, [clearWorkspaceFiles, announce]);

  const handleClearLibrary = useCallback(() => {
    clearSavedLibrary();
    announce('Cleared saved bookmarks and custom collections.');
  }, [clearSavedLibrary, announce]);

  const handleResetLessons = useCallback(() => {
    resetLessonProgress();
    announce('Reset local Education lesson progress.');
  }, [resetLessonProgress, announce]);

  const handleClearSingleKey = useCallback(
    (key: string, label: string) => {
      try {
        if (key === SETTINGS_STORAGE_KEY) {
          clearSettingsWithoutPersist();
        } else if (key === THEME_LEGACY_KEY) {
          clearThemeKeyWithoutPersist();
        } else if (key === LIBRARY_STORAGE_KEY) {
          removeUvoraStorageKey(LIBRARY_STORAGE_KEY);
          clearLibraryWithoutPersist();
        } else if (key === STUDIO_PREFS_STORAGE_KEY) {
          clearStudioPrefs();
        } else if (key === READING_LIST_STORAGE_KEY) {
          clearReadingList();
        } else if (key === DISCOVER_SHORTLIST_STORAGE_KEY) {
          clearDiscoverShortlist();
        } else if (key === HOWTO_PROGRESS_STORAGE_KEY) {
          clearHowToProgress();
        } else if (key === RECENT_SEARCHES_KEY) {
          clearStoredRecentSearches();
        } else if (key === CHUNK_RELOAD_STORAGE_KEY) {
          const res = clearUvoraSessionStorage();
          if (!res.ok) {
            announce(res.error ?? `Could not clear ${label} in this browsing mode.`);
            return;
          }
        } else {
          const removed = removeUvoraStorageKey(key);
          if (!removed) {
            announce(`Could not clear ${label} in this browsing mode.`);
            return;
          }
        }
        announce(`Cleared ${label}.`);
      } catch {
        announce(`Could not clear ${label} in this browsing mode.`);
      }
    },
    [
      announce,
      clearSettingsWithoutPersist,
      clearThemeKeyWithoutPersist,
      clearLibraryWithoutPersist,
    ]
  );

  const handleResetPreferences = useCallback(() => {
    resetSettings();
    announce('Restored all preferences to defaults.');
  }, [resetSettings, announce]);

  const handleClearAllUvoraData = useCallback(() => {
    const result = clearAllUvoraLocalData();
    clearLibraryWithoutPersist();
    clearSettingsWithoutPersist();
    clearStudioPrefs();
    clearReadingList();
    clearDiscoverShortlist();
    clearHowToProgress();
    clearStoredRecentSearches();
    setConfirmClearAll(false);
    setBackupError(null);
    if (result.ok) {
      announce(
        'Cleared all UVORA localStorage and sessionStorage keys and reset in-memory views. Unrelated website data and the offline app-shell cache were left untouched.'
      );
    } else {
      announce(
        `Partially cleared UVORA local data (${result.errors.join(' ')}). Check browser privacy settings and try again.`
      );
    }
  }, [clearLibraryWithoutPersist, clearSettingsWithoutPersist, announce]);

  const handleClearAppShellCache = useCallback(async () => {
    setIsClearingCache(true);
    setCacheStatusMessage(null);
    setCacheStatusError(false);
    try {
      const result = await clearUvoraAppShellCaches();
      setConfirmClearCache(false);
      await refreshCaches();
      if (!result.supported) {
        setCacheStatusError(true);
        setCacheStatusMessage(
          result.error ?? 'Cache Storage is not supported in this browsing context.'
        );
      } else if (!result.ok) {
        setCacheStatusError(true);
        setCacheStatusMessage(
          result.error ?? 'Could not clear the UVORA app-shell cache in this browser.'
        );
      } else if (result.deletedCount === 0) {
        setCacheStatusMessage('No UVORA app-shell caches were present to delete.');
      } else {
        setCacheStatusMessage(
          `Deleted ${result.deletedCount} UVORA app-shell ${result.deletedCount === 1 ? 'cache' : 'caches'} (${result.deletedNames.join(', ')}). Offline access will be unavailable until you reload online. Unrelated caches were left untouched.`
        );
      }
    } finally {
      setIsClearingCache(false);
    }
  }, [refreshCaches]);

  const handleExportWorkspaceBackup = useCallback(() => {
    setBackupError(null);
    const json = buildUvoraBackupJson();
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerTextDownload(json, `uvora-workspace-backup-${dateStamp}.json`, 'application/json;charset=utf-8');
    announce('Exported portable UVORA workspace backup (.json) with your local data.');
  }, [announce]);

  const handleImportWorkspaceBackup = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;
      setBackupError(null);
      if (file.size > MAX_BACKUP_BYTES) {
        setBackupError('Backup file exceeds the 5 MB safety limit.');
        return;
      }
      try {
        const rawText = await file.text();
        const parsed = parseUvoraBackupJson(rawText);
        if (!parsed.ok) {
          setBackupError(parsed.error);
          return;
        }
        const applied = applyUvoraBackupPayload(parsed.payload);
        if (!applied.ok) {
          setBackupError(applied.error ?? 'Unable to restore backup into browser storage.');
          return;
        }
        const restoredSet = new Set<string>(applied.restoredKeyNames);
        if (restoredSet.has(SETTINGS_STORAGE_KEY)) {
          reloadSettingsFromStorage();
        }
        if (restoredSet.has(LIBRARY_STORAGE_KEY)) {
          reloadLibraryFromStorage();
        }
        if (restoredSet.has(STUDIO_PREFS_STORAGE_KEY)) {
          notifyStudioPrefsUpdated();
        }
        if (restoredSet.has(READING_LIST_STORAGE_KEY)) {
          notifyReadingListUpdated();
        }
        if (restoredSet.has(DISCOVER_SHORTLIST_STORAGE_KEY)) {
          notifyDiscoverShortlistUpdated();
        }
        if (restoredSet.has(HOWTO_PROGRESS_STORAGE_KEY)) {
          notifyHowToProgressUpdated();
        }
        refreshStorage();
        announce(
          `Restored ${applied.restoredKeys} workspace data ${applied.restoredKeys === 1 ? 'store' : 'stores'} from ${file.name} and applied changes live.`
        );
      } catch {
        setBackupError('Could not read the selected backup file.');
      }
    },
    [announce, refreshStorage, reloadLibraryFromStorage, reloadSettingsFromStorage]
  );

  const renderThemeControl = () => (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
          Theme Mode
        </h3>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 capitalize">
          Active: {resolvedTheme}
        </span>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Switch between Midnight Aurora, Daylight Crystal, or follow your operating system automatically.
      </p>
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'dark', label: 'Midnight Aurora (Dark)' },
            { id: 'light', label: 'Daylight Crystal (Light)' },
            { id: 'system', label: 'Follow System' },
          ] as Array<{ id: ThemePreference; label: string }>
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            aria-pressed={settings.themePreference === opt.id}
            onClick={() => updateSetting('themePreference', opt.id)}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              settings.themePreference === opt.id
                ? 'uv-accent-bg'
                : 'surface-subtle text-slate-700 dark:text-slate-200'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );

  const renderAccentControl = () => (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
          Accent Palette
        </h3>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
          {activeAccentMeta.label}
        </span>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Updates active controls, primary actions, and semantic accent tokens across UVORA while keeping AA readability.
      </p>
      <div className="flex flex-wrap gap-2">
        {ACCENT_PRESETS.map((preset) => {
          const selected = settings.accent === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={selected}
              onClick={() => updateSetting('accent', preset.id)}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                selected
                  ? 'uv-accent-bg'
                  : 'surface-subtle text-slate-700 dark:text-slate-200'
              }`}
            >
              <span
                className="w-3.5 h-3.5 rounded-full shrink-0 ring-1 ring-white/50"
                style={{ backgroundColor: preset.swatch }}
                aria-hidden="true"
              />
              <span>{preset.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderGlassAndContrastControl = () => (
    <div className="space-y-4">
      <label className="flex items-start justify-between gap-4 cursor-pointer">
        <div>
          <p className="text-sm font-semibold text-[#0A1124] dark:text-white">
            Reduced Glass Transparency
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Replaces translucent backdrop blur with solid high-legibility surfaces and lowers GPU load on older phones.
          </p>
        </div>
        <input
          type="checkbox"
          checked={settings.reducedGlass}
          onChange={(e) => updateSetting('reducedGlass', e.target.checked)}
          className="w-5 h-5 mt-0.5 rounded accent-[#2563EB] shrink-0"
        />
      </label>

      <label className="flex items-start justify-between gap-4 cursor-pointer">
        <div>
          <p className="text-sm font-semibold text-[#0A1124] dark:text-white">
            High Contrast Borders &amp; Surfaces
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Increases border contrast on cards, navigation docks, inputs, and interactive surfaces.
          </p>
        </div>
        <input
          type="checkbox"
          checked={settings.highContrast}
          onChange={(e) => updateSetting('highContrast', e.target.checked)}
          className="w-5 h-5 mt-0.5 rounded accent-[#2563EB] shrink-0"
        />
      </label>
    </div>
  );

  const renderDensityControl = () => (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
          Interface Density
        </h3>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 capitalize">
          {settings.density}
        </span>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Adjusts spacing rhythm and card compactness across workspace views.
      </p>
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'comfortable', label: 'Comfortable (Default)' },
            { id: 'compact', label: 'Compact' },
          ] as Array<{ id: InterfaceDensity; label: string }>
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            aria-pressed={settings.density === opt.id}
            onClick={() => updateSetting('density', opt.id)}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              settings.density === opt.id
                ? 'uv-accent-bg'
                : 'surface-subtle text-slate-700 dark:text-slate-200'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );

  const renderDockControl = () => (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
          Mobile Adaptive Dock Behavior
        </h3>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 capitalize">
          {settings.dockMode}
        </span>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Controls whether the mobile floating glass dock morphs on scroll, stays expanded with five tabs, or stays compact with the search pill.
      </p>
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'auto', label: 'Adaptive on Scroll (Default)' },
            { id: 'expanded', label: 'Always Expanded (5 Tabs)' },
            { id: 'compact', label: 'Always Compact (Search Pill)' },
          ] as Array<{ id: DockScrollMode; label: string }>
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            aria-pressed={settings.dockMode === opt.id}
            onClick={() => updateSetting('dockMode', opt.id)}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              settings.dockMode === opt.id
                ? 'uv-accent-bg'
                : 'surface-subtle text-slate-700 dark:text-slate-200'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );

  const renderTextScaleControl = () => (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
          Text Scale
        </h3>
        <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
          {settings.textScale}%
        </span>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Scales root rem typography across all UVORA pages, reading guides, and interactive tools.
      </p>
      <div className="flex flex-wrap gap-2">
        {([100, 112, 125] as TextScaleOption[]).map((scale) => (
          <button
            key={scale}
            type="button"
            aria-pressed={settings.textScale === scale}
            onClick={() => updateSetting('textScale', scale)}
            className={`min-h-[42px] px-4 py-2 rounded-xl font-mono text-xs font-semibold tabular-nums cursor-pointer ${
              settings.textScale === scale
                ? 'uv-accent-bg'
                : 'surface-subtle text-slate-700 dark:text-slate-200'
            }`}
          >
            {scale}%
          </button>
        ))}
      </div>
    </div>
  );

  const renderMotionControl = () => (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
          Motion Preference
        </h3>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
          {settings.reducedMotion === 'reduce' ? 'Always Reduced' : 'Follow OS'}
        </span>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Suppresses transitions and spring animations immediately across UVORA when set to Always Reduce Motion.
      </p>
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'system', label: 'Follow OS Reduced-Motion' },
            { id: 'reduce', label: 'Always Reduce Motion' },
          ] as Array<{ id: ReducedMotionPreference; label: string }>
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            aria-pressed={settings.reducedMotion === opt.id}
            onClick={() => updateSetting('reducedMotion', opt.id)}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              settings.reducedMotion === opt.id
                ? 'uv-accent-bg'
                : 'surface-subtle text-slate-700 dark:text-slate-200'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );

  const renderFocusRingControl = () => (
    <label className="flex items-start justify-between gap-4 cursor-pointer">
      <div>
        <p className="text-sm font-semibold text-[#0A1124] dark:text-white">
          Enhanced Keyboard Focus Rings
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Applies a high-visibility 3px accent outline around focused interactive elements.
        </p>
      </div>
      <input
        type="checkbox"
        checked={settings.enhancedFocus}
        onChange={(e) => updateSetting('enhancedFocus', e.target.checked)}
        className="w-5 h-5 mt-0.5 rounded accent-[#2563EB] shrink-0"
      />
    </label>
  );

  const renderSearchControls = () => (
    <div className="space-y-5">
      <label className="flex items-start justify-between gap-4 cursor-pointer">
        <div>
          <p className="text-sm font-semibold text-[#0A1124] dark:text-white">
            Save Recent Search Queries Locally
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            When turned off, new searches are never saved to browser localStorage.
          </p>
        </div>
        <input
          type="checkbox"
          checked={settings.saveSearchHistory}
          onChange={(e) => updateSetting('saveSearchHistory', e.target.checked)}
          className="w-5 h-5 mt-0.5 rounded accent-[#2563EB] shrink-0"
        />
      </label>

      <div className="pt-4 border-t border-slate-900/8 dark:border-white/10 space-y-2">
        <label
          htmlFor="uvora-default-search-scope"
          className="block text-sm font-semibold text-[#0A1124] dark:text-white"
        >
          Default Search Scope
        </label>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Pre-selects a Space whenever you open Universal Search or visit /search without query parameters.
        </p>
        <select
          id="uvora-default-search-scope"
          value={settings.defaultSearchScope}
          onChange={(e) =>
            updateSetting('defaultSearchScope', e.target.value as 'all' | CoreSpaceId)
          }
          className="w-full sm:w-64 min-h-[42px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-base sm:text-sm text-[#0A1124] dark:text-white"
        >
          {SEARCH_SCOPES.map((s) => (
            <option key={s.id} value={s.id} className="bg-white dark:bg-[#0D1324]">
              {s.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  const renderWorkspaceBackupControl = () => (
    <div className="space-y-3">
      <div>
        <h3 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
          Portable Workspace Backup &amp; Restore
        </h3>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Export your Preferences, Library bookmarks and collections, Quick Notes, Focus Tasks, Education Flashcards, File Studio pins and recent tools, Knowledge reading list, Discover shortlist, and How-To progress into one portable <code className="font-mono">.json</code> file—or restore a backup live without creating an account. Saved file snapshots, session guards, and recent search queries are excluded.
        </p>
      </div>
      <input
        ref={backupFileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleImportWorkspaceBackup}
        className="sr-only"
        aria-label="Import UVORA workspace backup JSON file"
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" size="sm" onClick={handleExportWorkspaceBackup}>
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Export Backup (.json)</span>
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => backupFileInputRef.current?.click()}
        >
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Restore from Backup</span>
        </Button>
      </div>
      {backupError && (
        <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
          {backupError}
        </p>
      )}
    </div>
  );

  const renderGranularClearControls = () => (
    <div className="space-y-3">
      <p className="text-xs text-slate-600 dark:text-slate-300">
        Clear specific local areas without wiping unrelated settings or bookmarks.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={handleClearSearchHistory}>
          Clear Search History
        </Button>
        <Button variant="secondary" size="sm" onClick={handleClearReadingHistory}>
          Clear Reading History
        </Button>
        <Button variant="secondary" size="sm" onClick={handleClearWorkspaceFiles}>
          Clear Workspace Files ({recentFiles.length})
        </Button>
        <Button variant="secondary" size="sm" onClick={handleResetLessons}>
          Reset Lesson Progress
        </Button>
        <Button variant="secondary" size="sm" onClick={handleClearLibrary}>
          Clear Saved Library
        </Button>
        <Button variant="secondary" size="sm" onClick={handleResetPreferences}>
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset All Preferences</span>
        </Button>
      </div>
    </div>
  );

  const searchableItems: SearchableSettingItem[] = [
    {
      id: 'theme-mode',
      sectionId: 'appearance',
      sectionLabel: 'Appearance',
      title: 'Theme Mode',
      currentValue: `${resolvedTheme} (${settings.themePreference})`,
      keywords: 'theme dark light system midnight aurora daylight crystal mode appearance',
      render: renderThemeControl,
    },
    {
      id: 'accent-palette',
      sectionId: 'appearance',
      sectionLabel: 'Appearance',
      title: 'Accent Palette',
      currentValue: activeAccentMeta.label,
      keywords: 'accent color blue violet cyan indigo palette highlight button appearance',
      render: renderAccentControl,
    },
    {
      id: 'glass-contrast',
      sectionId: 'appearance',
      sectionLabel: 'Appearance',
      title: 'Reduced Glass Transparency & High Contrast',
      currentValue: `${settings.reducedGlass ? 'Solid' : 'Glass'} · ${settings.highContrast ? 'High Contrast' : 'Standard'}`,
      keywords: 'glass blur transparency reduced solid gpu battery contrast borders high legibility',
      render: renderGlassAndContrastControl,
    },
    {
      id: 'density',
      sectionId: 'personalisation',
      sectionLabel: 'Personalisation',
      title: 'Interface Density',
      currentValue: settings.density,
      keywords: 'density compact comfortable spacing layout rhythm personalisation',
      render: renderDensityControl,
    },
    {
      id: 'dock-behavior',
      sectionId: 'personalisation',
      sectionLabel: 'Personalisation',
      title: 'Mobile Adaptive Dock Behavior',
      currentValue: settings.dockMode,
      keywords: 'dock mobile bottom navigation bar scroll adaptive compact expanded five tabs search pill',
      render: renderDockControl,
    },
    {
      id: 'text-scale',
      sectionId: 'accessibility',
      sectionLabel: 'Accessibility',
      title: 'Text Scale',
      currentValue: `${settings.textScale}%`,
      keywords: 'font size text scale zoom readable large typography 100 112 125 accessibility',
      render: renderTextScaleControl,
    },
    {
      id: 'motion-preference',
      sectionId: 'accessibility',
      sectionLabel: 'Accessibility',
      title: 'Motion Preference',
      currentValue: settings.reducedMotion === 'reduce' ? 'Always Reduced' : 'Follow OS',
      keywords: 'motion animation reduce spring transition accessibility vestibular',
      render: renderMotionControl,
    },
    {
      id: 'focus-rings',
      sectionId: 'accessibility',
      sectionLabel: 'Accessibility',
      title: 'Enhanced Keyboard Focus Rings',
      currentValue: settings.enhancedFocus ? 'Enabled' : 'Standard',
      keywords: 'keyboard focus ring outline tab accessibility navigation',
      render: renderFocusRingControl,
    },
    {
      id: 'search-preferences',
      sectionId: 'search',
      sectionLabel: 'Search',
      title: 'Search History & Default Scope',
      currentValue: `${settings.saveSearchHistory ? 'Saving history' : 'Private'} · ${settings.defaultSearchScope}`,
      keywords: 'search history recent queries scope filter default privacy',
      render: renderSearchControls,
    },
    {
      id: 'workspace-backup',
      sectionId: 'privacy',
      sectionLabel: 'Privacy & Storage',
      title: 'Portable Workspace Backup & Restore',
      currentValue: 'JSON Export / Import',
      keywords: 'backup export import restore transfer json portable notes focus flashcards library settings',
      render: renderWorkspaceBackupControl,
    },
    {
      id: 'storage-controls',
      sectionId: 'privacy',
      sectionLabel: 'Privacy & Storage',
      title: 'Clear Local Data & Workspace Files',
      currentValue: formatBytes(storageReport.totalBytes),
      keywords: 'storage localstorage clear reset delete files snapshots library privacy cache data',
      render: renderGranularClearControls,
    },
  ];

  const trimmedQuery = settingsQuery.trim().toLowerCase();
  const matchedSettings = trimmedQuery
    ? searchableItems.filter((item) =>
        `${item.title} ${item.sectionLabel} ${item.keywords} ${item.currentValue}`
          .toLowerCase()
          .includes(trimmedQuery)
      )
    : [];

  return (
    <div className="w-full space-y-6">
      {/* Header + Live Settings Search */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
            Settings
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Every preference applies immediately and persists locally in this browser.
          </p>
        </div>

        <div className="relative w-full lg:w-80">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={settingsQuery}
            onChange={(e) => setSettingsQuery(e.target.value)}
            placeholder="Find a setting (e.g. dock, motion, accent)…"
            aria-label="Search settings controls"
            className="w-full min-h-[44px] pl-10 pr-9 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-base sm:text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          />
          {settingsQuery && (
            <button
              type="button"
              onClick={() => setSettingsQuery('')}
              aria-label="Clear settings search"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Crown-Jewel Top-Lit Active Workspace Profile Card */}
      <SurfaceCard
        variant="solid"
        lit
        accentEdge="aurora"
        className="p-5 sm:p-6"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <span
              className="w-12 h-12 rounded-[16px] uv-accent-bg flex items-center justify-center shrink-0 shadow-[0_10px_28px_-8px_rgba(96,165,250,0.45)]"
              aria-hidden="true"
            >
              <Sparkles className="w-5 h-5" />
            </span>
            <div className="min-w-0 space-y-1">
              <p className="uv-spec-label text-[#525D70] dark:text-[#94A3B8]">
                Active Workspace Profile
              </p>
              <p className="font-display text-lg sm:text-xl font-bold text-[#0B1120] dark:text-white truncate">
                {resolvedTheme === 'dark' ? 'Midnight Aurora' : 'Daylight Crystal'} · {activeAccentMeta.label}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-mono text-[#46536B] dark:text-[#CBD5E1] shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/40"
                style={{ backgroundColor: activeAccentMeta.swatch }}
                aria-hidden="true"
              />
              <span>{settings.textScale}% scale</span>
            </span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <span>{settings.density === 'compact' ? 'Compact' : 'Comfortable'}</span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <span>{settings.reducedGlass ? 'Solid' : 'Liquid Glass'}</span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <span className="capitalize">Dock: {settings.dockMode}</span>
          </div>
        </div>
      </SurfaceCard>

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[14px] px-4 py-3 border border-emerald-500/25 bg-emerald-500/[0.08] flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* LIVE SEARCH RESULTS VIEW */}
      {trimmedQuery ? (
        <section aria-label="Matching settings" className="space-y-3.5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {matchedSettings.length}{' '}
              {matchedSettings.length === 1 ? 'control matches' : 'controls match'} “{settingsQuery}”
            </span>
            <button
              type="button"
              onClick={() => setSettingsQuery('')}
              className="font-semibold uv-accent-text hover:underline cursor-pointer"
            >
              Return to categories
            </button>
          </div>

          {matchedSettings.length === 0 ? (
            <SurfaceCard variant="solid" className="p-6 text-center space-y-2">
              <p className="text-sm font-semibold text-[#0A1124] dark:text-white">
                No settings matched “{settingsQuery}”
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Try searching for theme, accent, glass, contrast, density, dock, text scale, motion, focus, search, or storage.
              </p>
              <div className="pt-2">
                <Button variant="secondary" size="sm" onClick={() => setSettingsQuery('')}>
                  Clear Search
                </Button>
              </div>
            </SurfaceCard>
          ) : (
            matchedSettings.map((item) => (
              <SurfaceCard key={item.id} variant="solid" className="p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-900/8 dark:border-white/8">
                  <span className="text-[11px] font-semibold uppercase tracking-wider uv-accent-text">
                    {item.sectionLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection(item.sectionId);
                      setSettingsQuery('');
                    }}
                    className="text-xs text-slate-500 dark:text-slate-400 hover:underline cursor-pointer"
                  >
                    Open {item.sectionLabel} →
                  </button>
                </div>
                {item.render()}
              </SurfaceCard>
            ))
          )}
        </section>
      ) : (
        <>
          {/* Sticky Scrollable Pill Tab Switcher */}
          <div className="sticky top-[52px] lg:top-[60px] z-20 -mx-1 px-1 py-2">
            <div
              role="tablist"
              aria-label="Settings categories"
              className="isolate inline-flex max-w-full items-center gap-1 p-1 rounded-full bg-[#F6F7F9]/90 dark:bg-[#06080D]/90 backdrop-blur-xl border border-[#0F172A]/[0.09] dark:border-white/[0.09] shadow-sm overflow-x-auto no-scrollbar"
            >
              {SECTIONS.map((sec) => {
                const Icon = sec.icon;
                const active = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveSection(sec.id)}
                    className={`relative min-h-[38px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--uvora-accent-ring)] ${
                      active
                        ? 'text-white dark:text-[#05070C]'
                        : 'text-[#394150] dark:text-[#CBD5E1] hover:bg-white/50 dark:hover:bg-white/[0.06] hover:text-[#0B1120] dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="settings-tab-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full uv-accent-bg shadow-[0_6px_18px_-6px_rgba(37,99,235,0.45)] z-0"
                      />
                    )}
                    <Icon className="w-3.5 h-3.5 relative z-10" aria-hidden="true" />
                    <span className="relative z-10">{sec.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1. APPEARANCE */}
          {activeSection === 'appearance' && (
            <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-6">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-900/8 dark:border-white/10">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Appearance Controls
                </h2>
                <button
                  type="button"
                  onClick={() => handleResetSection('appearance')}
                  className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-[#0A1124] dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Reset section</span>
                </button>
              </div>

              {renderThemeControl()}

              <div className="pt-5 border-t border-slate-900/8 dark:border-white/10">
                {renderAccentControl()}
              </div>

              <div className="pt-5 border-t border-slate-900/8 dark:border-white/10">
                {renderGlassAndContrastControl()}
              </div>
            </SurfaceCard>
          )}

          {/* 2. PERSONALISATION */}
          {activeSection === 'personalisation' && (
            <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-6">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-900/8 dark:border-white/10">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Workspace Personalisation
                </h2>
                <button
                  type="button"
                  onClick={() => handleResetSection('personalisation')}
                  className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-[#0A1124] dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Reset section</span>
                </button>
              </div>

              {renderDensityControl()}

              <div className="pt-5 border-t border-slate-900/8 dark:border-white/10">
                {renderDockControl()}
              </div>

              <div className="pt-5 border-t border-slate-900/8 dark:border-white/10 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                <p className="font-semibold text-[#0A1124] dark:text-white">
                  Honest Scope Notice
                </p>
                <p>
                  UVORA V1.0 is currently English-only and intentionally runs locally in your browser without accounts, push notifications, or background cloud sync.
                </p>
              </div>
            </SurfaceCard>
          )}

          {/* 3. ACCESSIBILITY */}
          {activeSection === 'accessibility' && (
            <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-6">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-900/8 dark:border-white/10">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Accessibility &amp; Comfort
                </h2>
                <button
                  type="button"
                  onClick={() => handleResetSection('accessibility')}
                  className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-[#0A1124] dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Reset section</span>
                </button>
              </div>

              {renderTextScaleControl()}

              <div className="pt-5 border-t border-slate-900/8 dark:border-white/10">
                {renderMotionControl()}
              </div>

              <div className="pt-5 border-t border-slate-900/8 dark:border-white/10">
                {renderFocusRingControl()}
              </div>
            </SurfaceCard>
          )}

          {/* 4. SEARCH PREFERENCES */}
          {activeSection === 'search' && (
            <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-6">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-900/8 dark:border-white/10">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Search Preferences
                </h2>
                <button
                  type="button"
                  onClick={() => handleResetSection('search')}
                  className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-[#0A1124] dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Reset section</span>
                </button>
              </div>

              {renderSearchControls()}

              <div className="pt-5 border-t border-slate-900/8 dark:border-white/10">
                <Button variant="secondary" size="sm" onClick={handleClearSearchHistory}>
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear Recent Search History</span>
                </Button>
              </div>
            </SurfaceCard>
          )}

          {/* 5. PRIVACY & LOCAL STORAGE */}
          {activeSection === 'privacy' && (
            <div className="space-y-4">
              <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-4">
                <div>
                  <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
                    Local Browser Storage Summary
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    UVORA stores preferences, Library bookmarks, collections, reading history, Quick Notes, Focus Tasks, Education Flashcards, optional text file snapshots ({savedSnapshotsCount} saved / {recentFiles.length} recent), and optional search history exclusively inside your browser’s localStorage. Uploaded binary files (PDF, DOCX, XLSX, PPTX, images) are processed strictly in temporary browser RAM.
                  </p>
                </div>

                {storageReport.available ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#0A1124] dark:text-white px-1">
                      <span>Measured UVORA Local Storage</span>
                      <span className="font-mono tabular-nums">
                        {formatBytes(storageReport.totalBytes)}
                      </span>
                    </div>

                    {/* Proportional storage bar */}
                    {storageReport.totalBytes > 0 && (
                      <div
                        aria-hidden="true"
                        className="h-2 w-full rounded-full overflow-hidden flex bg-black/[0.06] dark:bg-white/[0.08]"
                      >
                        {storageReport.items
                          .filter((item) => item.bytes > 0)
                          .map((item, idx) => {
                            const pct = Math.max(
                              3,
                              Math.round((item.bytes / storageReport.totalBytes) * 100)
                            );
                            const palette = [
                              'bg-blue-500',
                              'bg-violet-500',
                              'bg-teal-500',
                              'bg-amber-500',
                              'bg-emerald-500',
                              'bg-rose-500',
                              'bg-indigo-500',
                            ];
                            return (
                              <span
                                key={item.key}
                                className={`h-full ${palette[idx % palette.length]}`}
                                style={{ width: `${pct}%` }}
                              />
                            );
                          })}
                      </div>
                    )}

                    <div className="divide-y divide-slate-900/8 dark:divide-white/8 rounded-[14px] surface-subtle px-3.5">
                      {storageReport.items.map((item) => {
                        const pct =
                          storageReport.totalBytes > 0 && item.bytes > 0
                            ? Math.round((item.bytes / storageReport.totalBytes) * 100)
                            : 0;
                        return (
                          <div
                            key={item.key}
                            className="py-2.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-[#0A1124] dark:text-white truncate">
                                {item.label}
                              </p>
                              <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                {item.key}
                                {pct > 0 ? ` · ${pct}%` : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                                {item.present ? formatBytes(item.bytes) : 'Empty'}
                              </span>
                              {item.present && (
                                <button
                                  type="button"
                                  onClick={() => handleClearSingleKey(item.key, item.label)}
                                  aria-label={`Clear ${item.label}`}
                                  className="px-2 py-0.5 rounded-full text-[10.5px] font-medium border border-slate-900/12 dark:border-white/14 text-slate-600 dark:text-slate-300 hover:border-red-500/45 hover:text-red-600 dark:hover:text-red-400 cursor-pointer transition-colors"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      {sessionStorageReport.available &&
                        sessionStorageReport.items.map((item) => (
                          <div
                            key={item.key}
                            className="py-2.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-[#0A1124] dark:text-white truncate">
                                {item.label}
                              </p>
                              <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                {item.key} · sessionStorage
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                                {item.present ? formatBytes(item.bytes) : 'Empty'}
                              </span>
                              {item.present && (
                                <button
                                  type="button"
                                  onClick={() => handleClearSingleKey(item.key, item.label)}
                                  aria-label={`Clear ${item.label}`}
                                  className="px-2 py-0.5 rounded-full text-[10.5px] font-medium border border-slate-900/12 dark:border-white/14 text-slate-600 dark:text-slate-300 hover:border-red-500/45 hover:text-red-600 dark:hover:text-red-400 cursor-pointer transition-colors"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-amber-700 dark:text-amber-300">
                    Browser localStorage could not be measured in this browsing mode.
                  </p>
                )}
              </SurfaceCard>

              <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-4">
                {renderWorkspaceBackupControl()}
              </SurfaceCard>

              <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
                  Granular Data Controls
                </h2>
                {renderGranularClearControls()}

                <div className="pt-4 border-t border-slate-900/8 dark:border-white/10 space-y-2.5">
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Remove all 11 UVORA <code className="font-mono">localStorage</code> keys and the{' '}
                    <code className="font-mono">{CHUNK_RELOAD_STORAGE_KEY}</code>{' '}
                    <code className="font-mono">sessionStorage</code> guard, and reset active in-memory views without touching unrelated website storage. The offline app-shell cache is managed separately below.
                  </p>
                  {confirmClearAll ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleClearAllUvoraData}
                        className="min-h-[40px] px-4 rounded-xl bg-red-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Yes, Clear All UVORA Local Data
                      </button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmClearAll(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmClearAll(true)}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-red-600 dark:text-red-400" aria-hidden="true" />
                      <span className="text-red-600 dark:text-red-400">Clear All Local UVORA Data</span>
                    </Button>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-900/8 dark:border-white/10 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
                      Offline App-Shell Cache
                    </h3>
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {!cacheReport.supported
                        ? 'Not supported'
                        : cacheReport.error
                          ? 'Unavailable'
                          : cacheReport.count === 0
                            ? '0 caches'
                            : `${cacheReport.count} ${cacheReport.count === 1 ? 'cache' : 'caches'}`}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Delete only UVORA&apos;s service worker app-shell caches (
                    <code className="font-mono">uvora-shell-*</code>). Unrelated caches on this origin are preserved, and your saved data is not removed. Clearing the app-shell cache disables offline access until you reload while online.
                  </p>
                  {cacheReport.error && (
                    <p role="alert" className="text-xs text-amber-700 dark:text-amber-300">
                      {cacheReport.error}
                    </p>
                  )}
                  {confirmClearCache ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isClearingCache}
                        onClick={() => void handleClearAppShellCache()}
                        className="min-h-[40px] px-4 rounded-xl bg-amber-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {isClearingCache ? 'Clearing…' : 'Yes, Clear App-Shell Cache'}
                      </button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isClearingCache}
                        onClick={() => setConfirmClearCache(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!cacheReport.supported || isClearingCache}
                      onClick={() => {
                        setCacheStatusMessage(null);
                        setConfirmClearCache(true);
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Clear App-Shell Cache</span>
                    </Button>
                  )}
                  {cacheStatusMessage && (
                    <p
                      role={cacheStatusError ? 'alert' : 'status'}
                      aria-live={cacheStatusError ? undefined : 'polite'}
                      className={`text-xs font-medium ${
                        cacheStatusError
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {cacheStatusMessage}
                    </p>
                  )}
                </div>
              </SurfaceCard>

              <SurfaceCard variant="solid" className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
                      Offline App &amp; Network Status
                    </h2>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold border ${
                        isOnline
                          ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                          : 'bg-amber-500/12 border-amber-500/30 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {isOnline ? 'Online' : 'Offline — local ready'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Install UVORA for standalone launch and cached offline access to the app shell and File Studio tools.
                  </p>
                </div>
                <PWAInstallButton compact />
              </SurfaceCard>

              <SurfaceCard variant="solid" className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
                    About UVORA V1.0 (Yoo-VOR-ah)
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    One place. Endless possibilities. Local-first File Studio, Discover directory, How-To guides, Tech briefings, Explainers, and private local Library storage.
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => navigate('/whats-new')}>
                  What’s Built
                </Button>
              </SurfaceCard>
            </div>
          )}
        </>
      )}
    </div>
  );
}
