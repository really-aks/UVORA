import { Sparkles } from 'lucide-react';
import { RoutePlaceholder } from '../components/layout/RoutePlaceholder';

export default function WhatsNewPage() {
  return (
    <RoutePlaceholder
      icon={Sparkles}
      eyebrow="Updates"
      title="What's New in UVORA"
      description="Release notes and chronological platform updates will appear here as each UVORA milestone ships."
      plannedPhase="Phase 5"
      primaryLink={{ label: 'Return Home', to: '/' }}
    />
  );
}
