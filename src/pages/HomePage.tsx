import { LayoutGrid } from 'lucide-react';
import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { useAppUI } from '../app/providers/AppUIContext';
import { usePageContextualAction } from '../app/providers/ContextualActionContext';
import { HomeView } from '../components/sections/HomeView';
import { getEntryPath, getSpacePath } from '../data/platformData';
import type { ContentEntry, RouteView } from '../types/platform';

export default function HomePage() {
  const navigate = useNavigate();
  const { theme, toggleTheme, selectTheme, openSearch, setDrawerOpen } = useAppUI();

  usePageContextualAction({
    id: 'home-spaces-quick-jump',
    icon: LayoutGrid,
    label: 'Open Spaces menu',
    onAction: () => setDrawerOpen(true),
  });

  const handleNavigate = useCallback(
    (view: RouteView) => {
      if (view === 'home') {
        navigate('/');
      } else {
        navigate(getSpacePath(view));
      }
    },
    [navigate]
  );

  const handleSelectEntry = useCallback(
    (entry: ContentEntry) => {
      navigate(getEntryPath(entry));
    },
    [navigate]
  );

  return (
    <HomeView
      theme={theme}
      onToggleTheme={toggleTheme}
      onSelectTheme={selectTheme}
      onNavigate={handleNavigate}
      onOpenSearch={openSearch}
      onSelectEntry={handleSelectEntry}
    />
  );
}
