import { HelpCircle } from 'lucide-react';
import { RoutePlaceholder } from '../components/layout/RoutePlaceholder';

export default function HelpPage() {
  return (
    <RoutePlaceholder
      icon={HelpCircle}
      eyebrow="Support"
      title="Help Centre & FAQs"
      description="The Help Centre will provide searchable FAQs, keyboard shortcut guides, and navigation help. In the meantime, verified platform documentation is available in the Answers Space."
      plannedPhase="Phase 5"
      primaryLink={{ label: 'Open Answers Space', to: '/spaces/answers' }}
    />
  );
}
