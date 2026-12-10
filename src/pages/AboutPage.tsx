import { Info } from 'lucide-react';
import { RoutePlaceholder } from '../components/layout/RoutePlaceholder';

export default function AboutPage() {
  return (
    <RoutePlaceholder
      icon={Info}
      eyebrow="Platform"
      title="About UVORA"
      description="UVORA (Yoo-VOR-ah) — One place. Endless possibilities. A unified digital ecosystem uniting Tools, Education, Technology, Explore, Answers, and Resources."
      plannedPhase="Phase 5"
      primaryLink={{ label: 'Read Platform Map', to: '/spaces/explore/six-pillars-of-uvora-explained' }}
    />
  );
}
