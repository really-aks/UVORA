/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MotionConfig } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import { PageShell } from './components/layout/PageShell';
import { UniversalSearchModal } from './components/search/UniversalSearchModal';
import { EntryDetailSheet } from './components/sections/EntryDetailSheet';
import { HomeView } from './components/sections/HomeView';
import { SectionView } from './components/sections/SectionView';
import { useNavigation } from './hooks/useNavigation';
import { useTheme } from './hooks/useTheme';
import type { PlatformEntry, RouteView, SectionId } from './types/platform';

export default function App() {
  const { activeView, navigateTo } = useNavigation();
  const { theme, toggleTheme, selectTheme } = useTheme();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchSeedQuery, setSearchSeedQuery] = useState('');
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<PlatformEntry | null>(null);

  const openSearch = useCallback((initialQuery = '') => {
    setIsMobileDrawerOpen(false);
    setSearchSeedQuery(initialQuery);
    setIsSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setIsSearchOpen(false);
    setSearchSeedQuery('');
  }, []);

  const handleNavigate = useCallback(
    (view: RouteView) => {
      setIsMobileDrawerOpen(false);
      setIsSearchOpen(false);
      navigateTo(view);
    },
    [navigateTo]
  );

  const handleSelectSection = useCallback(
    (sectionId: SectionId) => {
      handleNavigate(sectionId);
    },
    [handleNavigate]
  );

  // Global keyboard shortcut: Cmd/Ctrl + K opens Universal Search
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <PageShell
        activeView={activeView}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSelectTheme={selectTheme}
        isSearchOpen={isSearchOpen}
        isDrawerOpen={isMobileDrawerOpen}
        onNavigate={handleNavigate}
        onOpenSearch={() => openSearch('')}
        onToggleDrawer={setIsMobileDrawerOpen}
      >
        {activeView === 'home' ? (
          <HomeView
            theme={theme}
            onToggleTheme={toggleTheme}
            onSelectTheme={selectTheme}
            onNavigate={handleNavigate}
            onOpenSearch={openSearch}
            onSelectEntry={setSelectedEntry}
          />
        ) : (
          <SectionView
            sectionId={activeView}
            onNavigate={handleNavigate}
            onSelectEntry={setSelectedEntry}
          />
        )}
      </PageShell>

      <UniversalSearchModal
        isOpen={isSearchOpen}
        initialQuery={searchSeedQuery}
        onClose={closeSearch}
        onSelectSection={handleSelectSection}
        onSelectEntry={setSelectedEntry}
      />

      <EntryDetailSheet
        entry={selectedEntry}
        onClose={() => setSelectedEntry(null)}
        onNavigateSection={handleSelectSection}
      />
    </MotionConfig>
  );
}
