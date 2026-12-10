import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { SectionView } from '../../components/sections/SectionView';
import { getEntryPath, getSpacePath } from '../../data/platformData';
import type { ContentEntry, CoreSpaceId, RouteView } from '../../types/platform';

interface SpaceSectionBridgeProps {
  spaceId: CoreSpaceId;
}

/**
 * Phase 2 bridge connecting each dedicated Space page file to the preserved
 * working SectionView until Phase 4 introduces domain-specific Space layouts.
 */
export function SpaceSectionBridge({ spaceId }: SpaceSectionBridgeProps) {
  const navigate = useNavigate();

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
    <SectionView
      sectionId={spaceId}
      onNavigate={handleNavigate}
      onSelectEntry={handleSelectEntry}
    />
  );
}
