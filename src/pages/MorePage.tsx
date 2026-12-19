import {
  BookOpen,
  ChevronRight,
  Compass,
  Copyright,
  FileText,
  FolderOpen,
  GraduationCap,
  HelpCircle,
  Info,
  Mail,
  Monitor,
  Moon,
  Newspaper,
  Scale,
  Search,
  Settings,
  Shield,
  Sun,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router';
import { useSettings } from '../app/providers/SettingsContext';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import type { ThemePreference } from '../lib/storage/settingsStorage';

const MORE_GROUPS = [
  {
    title: 'Knowledge & Discovery',
    items: [
      {
        label: 'Discover Directory',
        description: '30 verified third-party software & open-source tools across 10 categories',
        to: '/discover',
        icon: Compass,
      },
      {
        label: 'How-To Guides',
        description: 'Original step-by-step walkthroughs linked to local File Studio tools',
        to: '/how-to',
        icon: BookOpen,
      },
      {
        label: 'UVORA Tech',
        description: 'Curated, source-linked briefings on software, standards, and privacy',
        to: '/tech',
        icon: Newspaper,
      },
      {
        label: 'Explainers & Research',
        description: 'Evergreen essays with glossaries on browser privacy, AI, and formats',
        to: '/explainers',
        icon: GraduationCap,
      },
    ],
  },
  {
    title: 'File & Document Studio',
    items: [
      {
        label: 'Open File Studio',
        description: 'Browser-local workspace for documents, PDFs, tables, images, and ZIPs',
        to: '/files',
        icon: FolderOpen,
      },
      {
        label: 'All 17 File Studio Tools',
        description: 'Search the complete active tool directory by name or extension',
        to: '/files/tools',
        icon: Wrench,
      },
      {
        label: 'Unified Search',
        description: 'Search across File Studio, Discover, How-To, Tech, and Explainers',
        to: '/search',
        icon: Search,
      },
    ],
  },
  {
    title: 'Support & Preferences',
    items: [
      {
        label: 'Help Centre & FAQs',
        description: 'Supported formats, size limits, shortcuts, and troubleshooting',
        to: '/help',
        icon: HelpCircle,
      },
      {
        label: 'Contact & Feedback Builder',
        description: 'Prepare a local support, correction, or takedown message draft',
        to: '/contact',
        icon: Mail,
      },
      {
        label: 'Settings',
        description: 'Theme, accessibility, layout density, and local browser storage',
        to: '/settings',
        icon: Settings,
      },
    ],
  },
  {
    title: 'About & Policies',
    items: [
      {
        label: 'About UVORA',
        description: 'Purpose, V1 scope, and local-first architecture',
        to: '/about',
        icon: Info,
      },
      {
        label: 'Editorial Policy & Corrections',
        description: 'Source verification standards, transparency, and corrections log',
        to: '/editorial-policy',
        icon: Scale,
      },
      {
        label: 'Copyright & Attribution',
        description: 'Original content, factual naming, Section 52 context, and takedowns',
        to: '/copyright',
        icon: Copyright,
      },
      {
        label: 'Privacy Policy',
        description: 'Browser-local processing and exact localStorage keys',
        to: '/privacy',
        icon: Shield,
      },
      {
        label: 'Terms of Use',
        description: 'Draft usage guidelines for client-side tools and editorial content',
        to: '/terms',
        icon: FileText,
      },
    ],
  },
] as const;

const THEME_OPTIONS: Array<{
  id: ThemePreference;
  label: string;
  icon: typeof Sun;
}> = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

export default function MorePage() {
  const { settings, updateSetting } = useSettings();

  return (
    <div className="w-full max-w-2xl space-y-6 pb-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
          More
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Browse every destination across UVORA, adjust appearance, or review editorial and privacy policies.
        </p>
      </div>

      <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
              Appearance
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Saved locally in this browser.
            </p>
          </div>
          <Link
            to="/settings"
            className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline shrink-0"
          >
            All settings
          </Link>
        </div>

        <div
          role="radiogroup"
          aria-label="Theme appearance"
          className="grid grid-cols-3 gap-2"
        >
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = settings.themePreference === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => updateSetting('themePreference', opt.id)}
                className={`min-h-[44px] px-3 rounded-xl inline-flex items-center justify-center gap-2 text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                  active
                    ? 'bg-[#2563EB] text-white shadow-sm'
                    : 'surface-subtle text-slate-700 dark:text-slate-200 hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </SurfaceCard>

      {MORE_GROUPS.map((group) => (
        <section key={group.title} aria-label={group.title} className="space-y-2">
          <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {group.title}
          </h2>

          <SurfaceCard
            variant="solid"
            className="divide-y divide-slate-900/8 dark:divide-white/8 overflow-hidden"
          >
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group min-h-[60px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6]"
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
