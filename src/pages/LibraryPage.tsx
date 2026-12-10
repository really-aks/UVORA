import { Bookmark } from 'lucide-react';
import { RoutePlaceholder } from '../components/layout/RoutePlaceholder';

export default function LibraryPage() {
  return (
    <RoutePlaceholder
      icon={Bookmark}
      eyebrow="Library"
      title="Your Local Library"
      description="Library will let you save useful entries, organize custom collections, revisit reading history, and access bookmarked tools and resources privately on your device without requiring an account."
      plannedPhase="Phase 5"
      primaryLink={{ label: 'Browse Resources & Kits', to: '/spaces/resources' }}
    />
  );
}
