import { Settings } from 'lucide-react';
import { RoutePlaceholder } from '../components/layout/RoutePlaceholder';

export default function SettingsPage() {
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
