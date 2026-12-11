import {
  Accessibility,
  Check,
  Database,
  HelpCircle,
  Palette,
  RotateCcw,
  Search,
  Sliders,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { usePageContextualAction } from '../app/providers/ContextualActionContext';
import { useLibrary } from '../app/providers/LibraryContext';
import { useSettings } from '../app/providers/SettingsContext';
import { Button } from '../components/ui/Button';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { SEARCH_SCOPES } from '../data/platformData';
import type { DockScrollMode } from '../hooks/useAdaptiveDockScroll';
import { clearStoredRecentSearches } from '../hooks/useUniversalSearch';
import {
  type AccentPreset,
  type InterfaceDensity,
  type ReducedMotionPreference,
  type TextScaleOption,
  type ThemePreference,
  clearAllUvoraStorage,
  measureUvoraStorage,
} from '../lib/storage/settingsStorage';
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

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(2)} KB`;
}

export default function SettingsPage() {
  const { category } = useParams<{ category?: string }>();
  const navigate = useNavigate();
  const { settings, resolvedTheme, updateSetting, resetSettings } = useSettings();
  const {
    clearHistory,
    clearSavedLibrary,
    resetLessonProgress,
    resetAllLibraryData,
  } = useLibrary();

  const initialSection: SettingsSectionId =
    SECTIONS.find((s) => s.id === category)?.id ?? 'appearance';
  const [activeSection, setActiveSection] = useState<SettingsSectionId>(initialSection);
  const [storageReport, setStorageReport] = useState(() => measureUvoraStorage());
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  useEffect(() => {
    const matched = SECTIONS.find((s) => s.id === category)?.id;
    if (matched) setActiveSection(matched);
  }, [category]);

  const refreshStorage = useCallback(() => {
    setStorageReport(measureUvoraStorage());
  }, []);

  useEffect(() => {
    refreshStorage();
  }, [settings, activeSection, refreshStorage]);

  usePageContextualAction({
    id: 'settings-help-centre',
    icon: HelpCircle,
    label: 'Open Help Centre',
    onAction: () => navigate('/help'),
  });

  const announce = (msg: string) => {
    setStatusMessage(msg);
    refreshStorage();
  };

  const handleClearSearchHistory = () => {
    clearStoredRecentSearches();
    announce('Cleared local recent search queries.');
  };

  const handleClearReadingHistory = () => {
    clearHistory();
    announce('Cleared local reading history.');
  };

  const handleClearLibrary = () => {
    clearSavedLibrary();
    announce('Cleared saved bookmarks and custom collections.');
  };

  const handleResetLessons = () => {
    resetLessonProgress();
    announce('Reset local Education lesson progress.');
  };

  const handleResetPreferences = () => {
    resetSettings();
    announce('Restored all preferences to defaults.');
  };

  const handleClearAllUvoraData = () => {
    clearAllUvoraStorage();
    resetAllLibraryData();
    resetSettings();
    clearStoredRecentSearches();
    setConfirmClearAll(false);
    announce('Cleared all UVORA local browser data (unrelated website data untouched).');
  };

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Every control below takes effect immediately and saves locally in this browser.
        </p>
      </div>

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

      {/* Category Switcher */}
      <div
        role="tablist"
        aria-label="Settings categories"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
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
              className={`min-h-[42px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                active
                  ? 'bg-[#2563EB] text-white'
                  : 'surface-subtle text-slate-700 dark:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{sec.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. APPEARANCE */}
      {activeSection === 'appearance' && (
        <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-6">
          <div className="space-y-2.5">
            <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
              Theme Mode
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Current active theme: <span className="font-semibold capitalize">{resolvedTheme}</span>.
              System follows your device appearance automatically.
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
                      ? 'bg-[#2563EB] text-white'
                      : 'surface-subtle text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-slate-900/8 dark:border-white/10 space-y-2.5">
            <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
              Accent Palette
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Adjusts UVORA’s CSS accent tokens while preserving AA contrast.
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'aurora-blue', label: 'Aurora Blue', swatch: '#2563EB' },
                  { id: 'violet', label: 'Nebula Violet', swatch: '#7C3AED' },
                  { id: 'cyan', label: 'Glacier Cyan', swatch: '#0891B2' },
                  { id: 'indigo', label: 'Deep Indigo', swatch: '#4F46E5' },
                ] as Array<{ id: AccentPreset; label: string; swatch: string }>
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={settings.accent === preset.id}
                  onClick={() => updateSetting('accent', preset.id)}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                    settings.accent === preset.id
                      ? 'border-2 border-[#2563EB] dark:border-cyan-300 surface-subtle text-[#0A1124] dark:text-white'
                      : 'surface-subtle text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: preset.swatch }}
                    aria-hidden="true"
                  />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-slate-900/8 dark:border-white/10 space-y-4">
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
                  High Contrast Borders & Surfaces
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Increases border contrast on cards, navigation bars, and controls.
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
        </SurfaceCard>
      )}

      {/* 2. PERSONALISATION */}
      {activeSection === 'personalisation' && (
        <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-6">
          <div className="space-y-2.5">
            <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
              Interface Density
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Adjusts vertical spacing rhythm across pages.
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
                      ? 'bg-[#2563EB] text-white'
                      : 'surface-subtle text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-slate-900/8 dark:border-white/10 space-y-2.5">
            <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
              Mobile Adaptive Dock Behavior
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Controls how the mobile bottom navigation dock responds while scrolling.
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
                      ? 'bg-[#2563EB] text-white'
                      : 'surface-subtle text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-slate-900/8 dark:border-white/10 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
            <p className="font-semibold text-[#0A1124] dark:text-white">
              Language & Notifications Notice
            </p>
            <p>
              UVORA V1.0 is currently available in English only. Push notifications and cloud account sync are intentionally omitted because UVORA runs locally without an external backend.
            </p>
          </div>
        </SurfaceCard>
      )}

      {/* 3. ACCESSIBILITY */}
      {activeSection === 'accessibility' && (
        <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-6">
          <div className="space-y-2.5">
            <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
              Text Scale
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Scales root rem typography across all UVORA pages and tools.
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
                      ? 'bg-[#2563EB] text-white'
                      : 'surface-subtle text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {scale}%
                </button>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-slate-900/8 dark:border-white/10 space-y-2.5">
            <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
              Motion Preference
            </h2>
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
                      ? 'bg-[#2563EB] text-white'
                      : 'surface-subtle text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-slate-900/8 dark:border-white/10">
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
          </div>
        </SurfaceCard>
      )}

      {/* 4. SEARCH PREFERENCES */}
      {activeSection === 'search' && (
        <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-6">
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

          <div className="pt-5 border-t border-slate-900/8 dark:border-white/10 space-y-2">
            <label
              htmlFor="uvora-default-search-scope"
              className="block text-sm font-semibold text-[#0A1124] dark:text-white"
            >
              Default Search Scope
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pre-selects a Space whenever you open Universal Search or visit /search without parameters.
            </p>
            <select
              id="uvora-default-search-scope"
              value={settings.defaultSearchScope}
              onChange={(e) =>
                updateSetting('defaultSearchScope', e.target.value as 'all' | CoreSpaceId)
              }
              className="w-full sm:w-64 min-h-[42px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
            >
              {SEARCH_SCOPES.map((s) => (
                <option key={s.id} value={s.id} className="bg-white dark:bg-[#0D1324]">
                  {s.label}
                </option>
              ))}
            </select>
          </div>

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
                UVORA stores preferences, Library bookmarks, collections, reading history, and optional search history exclusively inside your browser’s `localStorage`. No data is uploaded to any server or synced across devices.
              </p>
            </div>

            {storageReport.available ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-[#0A1124] dark:text-white px-1">
                  <span>Measured UVORA Local Storage</span>
                  <span className="font-mono tabular-nums">
                    {formatBytes(storageReport.totalBytes)}
                  </span>
                </div>
                <div className="divide-y divide-slate-900/8 dark:divide-white/8 rounded-[14px] surface-subtle px-3.5">
                  {storageReport.items.map((item) => (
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
                        </p>
                      </div>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                        {item.present ? formatBytes(item.bytes) : 'Empty'}
                      </span>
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
            <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
              Granular Data Controls
            </h2>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={handleClearSearchHistory}>
                Clear Search History
              </Button>
              <Button variant="secondary" size="sm" onClick={handleClearReadingHistory}>
                Clear Reading History
              </Button>
              <Button variant="secondary" size="sm" onClick={handleResetLessons}>
                Reset Lesson Progress
              </Button>
              <Button variant="secondary" size="sm" onClick={handleClearLibrary}>
                Clear Saved Library
              </Button>
              <Button variant="secondary" size="sm" onClick={handleResetPreferences}>
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Preferences</span>
              </Button>
            </div>

            <div className="pt-4 border-t border-slate-900/8 dark:border-white/10 space-y-2.5">
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Remove every `uvora_*` storage key from this browser without touching any unrelated site storage.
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
          </SurfaceCard>
        </div>
      )}
    </div>
  );
}
