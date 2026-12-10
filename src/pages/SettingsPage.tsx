import { HelpCircle, Settings } from 'lucide-react';
import { useNavigate } from 'react-router';
import { usePageContextualAction } from '../app/providers/ContextualActionContext';
import { RoutePlaceholder } from '../components/layout/RoutePlaceholder';

export default function SettingsPage() {
  const navigate = useNavigate();

  usePageContextualAction({
    id: 'settings-help-centre',
    icon: HelpCircle,
    label: 'Open Help Centre',
    onAction: () => navigate('/help'),
  });

  return (
    <RoutePlaceholder
      icon={Settings}
      eyebrow="Settings"
      title="Preferences & Controls"
      description="Settings will provide real runtime controls for Appearance (Dark, Light, System, Reduced Blur, Density), Personalisation, Accessibility, Privacy & Local Data export, and Search preferences. Theme switching is available immediately in the sidebar, drawer, and top bar."
      plannedPhase="Phase 5"
      primaryLink={{ label: 'Back to More', to: '/more' }}
    />
  );
}
