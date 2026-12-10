import { FileText } from 'lucide-react';
import { RoutePlaceholder } from '../components/layout/RoutePlaceholder';

export default function TermsPage() {
  return (
    <RoutePlaceholder
      icon={FileText}
      eyebrow="Legal"
      title="Terms of Use"
      description="Complete terms of use, attribution notes, and external-link guidelines will be published here as part of the Phase 5 platform information suite."
      plannedPhase="Phase 5"
      primaryLink={{ label: 'Back to More', to: '/more' }}
    />
  );
}
