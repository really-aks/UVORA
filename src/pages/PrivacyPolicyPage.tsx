import { Shield } from 'lucide-react';
import { RoutePlaceholder } from '../components/layout/RoutePlaceholder';

export default function PrivacyPolicyPage() {
  return (
    <RoutePlaceholder
      icon={Shield}
      eyebrow="Legal"
      title="Privacy Policy"
      description="UVORA currently operates locally in your browser with no user accounts, no third-party analytics, and no remote tracking. Only your theme choice and recent search queries are stored in local browser storage."
      plannedPhase="Phase 5"
      primaryLink={{ label: 'Back to More', to: '/more' }}
    />
  );
}
