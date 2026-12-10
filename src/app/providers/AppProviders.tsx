import { MotionConfig } from 'motion/react';
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { UniversalSearchModal } from '../../components/search/UniversalSearchModal';
import { getEntryPath, getSpacePath } from '../../data/platformData';
import { useTheme } from '../../hooks/useTheme';
import type { ContentEntry, CoreSpaceId } from '../../types/platform';
import { AppUIContext, type AppUIContextValue } from './AppUIContext';
import { ContextualActionProvider } from './ContextualActionContext';

interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  const navigate = useNavigate();
  const { theme, isDark, toggleTheme, selectTheme } = useTheme();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchSeedQuery, setSearchSeedQuery] = useState('');
  const [searchSeedScope, setSearchSeedScope] = useState<'all' | CoreSpaceId>('all');
  const [isDrawerOpen, setDrawerOpen] = useState(false);

  const openSearch = useCallback(
    (initialQuery = '', initialScope: 'all' | CoreSpaceId = 'all') => {
      setDrawerOpen(false);
      setSearchSeedQuery(initialQuery);
      setSearchSeedScope(initialScope);
      setIsSearchOpen(true);
    },
    []
  );

  const closeSearch = useCallback(() => {
    setIsSearchOpen(false);
    setSearchSeedQuery('');
    setSearchSeedScope('all');
  }, []);

  // Global keyboard shortcut: Cmd/Ctrl + K toggles Universal Search from any route
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setDrawerOpen(false);
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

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

  const contextValue = useMemo<AppUIContextValue>(
    () => ({
      theme,
      isDark,
      toggleTheme,
      selectTheme,
      isSearchOpen,
      openSearch,
      closeSearch,
      isDrawerOpen,
      setDrawerOpen,
    }),
    [
      theme,
      isDark,
      toggleTheme,
      selectTheme,
      isSearchOpen,
      openSearch,
      closeSearch,
      isDrawerOpen,
    ]
  );

  return (
    <MotionConfig reducedMotion="user">
      <AppUIContext.Provider value={contextValue}>
        <ContextualActionProvider>
          {children}

          <UniversalSearchModal
            isOpen={isSearchOpen}
            initialQuery={searchSeedQuery}
            initialScope={searchSeedScope}
            onClose={closeSearch}
            onSelectSection={handleSelectSection}
            onSelectEntry={handleSelectEntry}
          />
        </ContextualActionProvider>
      </AppUIContext.Provider>
    </MotionConfig>
  );
}
