import { createContext, useContext } from 'react';
import type { ThemeMode } from '../../theme/tokens';
import type { CoreSpaceId } from '../../types/platform';

export interface AppUIContextValue {
  theme: ThemeMode;
  isDark: boolean;
  toggleTheme: () => void;
  selectTheme: (mode: ThemeMode) => void;
  isSearchOpen: boolean;
  openSearch: (initialQuery?: string, initialScope?: 'all' | CoreSpaceId) => void;
  closeSearch: () => void;
  isDrawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
}

export const AppUIContext = createContext<AppUIContextValue | null>(null);

export function useAppUI(): AppUIContextValue {
  const ctx = useContext(AppUIContext);
  if (!ctx) {
    throw new Error('useAppUI must be used within AppProviders');
  }
  return ctx;
}
