import { MotionConfig } from 'motion/react';
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { UniversalSearchModal } from '../../components/search/UniversalSearchModal';
import { getEntryPath, getSpacePath } from '../../data/platformData';
import type { ContentEntry, CoreSpaceId } from '../../types/platform';
import { AppUIContext, type AppUIContextValue } from './AppUIContext';
import { ContextualActionProvider } from './ContextualActionContext';
import { LibraryProvider } from './LibraryContext';
import { SettingsProvider, useSettings } from './SettingsContext';

interface AppProvidersProps {
  children: ReactNode;
}

function InnerAppProviders({ children }: AppProvidersProps) {
  const navigate = useNavigate();
  const { settings, resolvedTheme, isDark, toggleThemeQuick, selectThemeQuick } = useSettings();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchSeedQuery, setSearchSeedQuery] = useState('');
  const [searchSeedScope, setSearchSeedScope] = useState<'all' | CoreSpaceId>('all');
  const [isDrawerOpen, setDrawerOpen] = useState(false);

  const openSearch = useCallback(
    (initialQuery = '', initialScope?: 'all' | CoreSpaceId) => {
      setDrawerOpen(false);
      setSearchSeedQuery(initialQuery);
      setSearchSeedScope(initialScope ?? settings.defaultSearchScope);
      setIsSearchOpen(true);
    },
    [settings.defaultSearchScope]
  );

  const closeSearch = useCallback(() => {
    setIsSearchOpen(false);
    setSearchSeedQuery('');
    setSearchSeedScope(settings.defaultSearchScope);
  }, [settings.defaultSearchScope]);

  // Global keyboard shortcut: Cmd/Ctrl + K toggles Universal Search from any route
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setDrawerOpen(false);
        setSearchSeedScope(settings.defaultSearchScope);
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [settings.defaultSearchScope]);

  const handleSelectSection = useCallback(
    (sectionId: CoreSpaceId) => {
      navigate(getSpacePath(sectionId));
    },
    [navigate]
  );

  const handleSelectEntry = useCallback(
    (entry: ContentEntry) => {
      navigate(getEntryPath(entry));
    },
    [navigate]
  );

  const handleOpenFullSearch = useCallback(
    (query: string, scope: 'all' | CoreSpaceId) => {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (scope !== 'all') params.set('space', scope);
      const suffix = params.toString();
      navigate(suffix ? `/search?${suffix}` : '/search');
    },
    [navigate]
  );

  const contextValue = useMemo<AppUIContextValue>(
    () => ({
      theme: resolvedTheme,
      isDark,
      toggleTheme: toggleThemeQuick,
      selectTheme: selectThemeQuick,
      isSearchOpen,
      openSearch,
      closeSearch,
      isDrawerOpen,
      setDrawerOpen,
    }),
    [
      resolvedTheme,
      isDark,
      toggleThemeQuick,
      selectThemeQuick,
      isSearchOpen,
      openSearch,
      closeSearch,
      isDrawerOpen,
    ]
  );

  return (
    <MotionConfig reducedMotion={settings.reducedMotion === 'reduce' ? 'always' : 'user'}>
      <AppUIContext.Provider value={contextValue}>
        <ContextualActionProvider>
          {children}

          <UniversalSearchModal
            isOpen={isSearchOpen}
            initialQuery={searchSeedQuery}
            initialScope={searchSeedScope}
            saveHistory={settings.saveSearchHistory}
            onClose={closeSearch}
            onSelectSection={handleSelectSection}
            onSelectEntry={handleSelectEntry}
            onOpenFullSearch={handleOpenFullSearch}
          />
        </ContextualActionProvider>
      </AppUIContext.Provider>
    </MotionConfig>
  );
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <SettingsProvider>
      <LibraryProvider>
        <InnerAppProviders>{children}</InnerAppProviders>
      </LibraryProvider>
    </SettingsProvider>
  );
}
