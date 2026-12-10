import { Compass } from 'lucide-react';
import { RoutePlaceholder } from '../components/layout/RoutePlaceholder';

export default function DiscoverPage() {
  return (
    <RoutePlaceholder
      icon={Compass}
      eyebrow="Discover"
      title="Cross-Ecosystem Discovery"
      description="Discover will bring together curated collections, editor picks, topic filters, and content-type browsing across all UVORA Spaces—distinct from the Explore Space's editorial pathways."
      plannedPhase="Phase 3"
      primaryLink={{ label: 'Explore Spaces Today', to: '/spaces' }}
    />
  );
}
