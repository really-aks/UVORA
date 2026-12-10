import { MessageSquarePlus } from 'lucide-react';
import { RoutePlaceholder } from '../components/layout/RoutePlaceholder';

export default function FeedbackPage() {
  return (
    <RoutePlaceholder
      icon={MessageSquarePlus}
      eyebrow="Support"
      title="Feedback & Report a Problem"
      description="This page will provide a structured form for suggestions and issue reports without collecting unnecessary personal data."
      plannedPhase="Phase 5"
      primaryLink={{ label: 'Back to More', to: '/more' }}
    />
  );
}
