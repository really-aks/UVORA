import {
  ChevronRight,
  FileText,
  HelpCircle,
  Info,
  MessageSquarePlus,
  Search,
  Settings,
  Shield,
  Sparkles,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { usePageContextualAction } from '../app/providers/ContextualActionContext';
import { SurfaceCard } from '../components/ui/SurfaceCard';

const MORE_GROUPS = [
  {
    title: 'Workspace',
    items: [
      {
        label: 'Settings',
        description: 'Theme, accent, accessibility, dock behavior, search defaults, and local storage',
        to: '/settings',
        icon: Settings,
      },
      {
        label: 'Full Search',
        description: 'Filter across all Spaces, categories, and types with shareable URLs',
        to: '/search',
        icon: Search,
      },
    ],
  },
  {
    title: 'Support & Updates',
    items: [
      {
        label: 'Help Centre & FAQs',
        description: 'Guidance, shortcuts, and answers about using UVORA',
        to: '/help',
        icon: HelpCircle,
      },
      {
        label: 'Feedback & Report a Problem',
        description: 'Share suggestions or report a broken link or layout issue',
        to: '/feedback',
        icon: MessageSquarePlus,
      },
      {
        label: "What's New",
        description: 'Release milestones and updates across UVORA',
        to: '/whats-new',
        icon: Sparkles,
      },
    ],
  },
  {
    title: 'Platform & Legal',
    items: [
      {
        label: 'About UVORA',
        description: 'Product vision, principles, and design architecture',
        to: '/about',
        icon: Info,
      },
      {
        label: 'Privacy Policy',
        description: 'How UVORA handles local browser storage without tracking',
        to: '/legal/privacy',
        icon: Shield,
      },
      {
        label: 'Terms of Use',
        description: 'Usage guidelines and external resource notices',
        to: '/legal/terms',
        icon: FileText,
      },
    ],
  },
] as const;

export default function MorePage() {
  const navigate = useNavigate();

  usePageContextualAction({
    id: 'more-help-centre',
    icon: HelpCircle,
    label: 'Open Help Centre',
    onAction: () => navigate('/help'),
  });

  return (
    <div className="w-full max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
          More
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Settings, support resources, release notes, and platform information.
        </p>
      </div>

      {MORE_GROUPS.map((group) => (
        <section key={group.title} aria-label={group.title} className="space-y-2">
          <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {group.title}
          </h2>

          <SurfaceCard variant="solid" className="divide-y divide-slate-900/8 dark:divide-white/8">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="min-h-[60px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-9 h-9 rounded-[12px] surface-subtle flex items-center justify-center text-[#2563EB] dark:text-cyan-300 shrink-0">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#0A1124] dark:text-white truncate">
                        {item.label}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1 mt-0.5">
                        {item.description}
                      </div>
                    </div>
                  </div>
                  <ChevronRight
                    className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </SurfaceCard>
        </section>
      ))}
    </div>
  );
}
