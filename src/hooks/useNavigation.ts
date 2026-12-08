import { useCallback, useEffect, useState } from 'react';
import type { RouteView, SectionId } from '../types/platform';

const VALID_SECTIONS: ReadonlySet<string> = new Set<SectionId>([
  'tools',
  'education',
  'technology',
  'explore',
  'answers',
  'resources',
]);

function parseHashToRoute(): RouteView {
  if (typeof window === 'undefined') return 'home';
  const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (VALID_SECTIONS.has(raw)) {
    return raw as SectionId;
  }
  return 'home';
}

export function useNavigation() {
  const [activeView, setActiveView] = useState<RouteView>(() => parseHashToRoute());

  useEffect(() => {
    const handleHashChange = () => {
      setActiveView(parseHashToRoute());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTo = useCallback((view: RouteView) => {
    setActiveView(view);
    const targetHash = view === 'home' ? '#/' : `#/${view}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return {
    activeView,
    navigateTo,
  };
}
