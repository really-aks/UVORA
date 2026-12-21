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
import { PWAInstallButton } from '../components/ui/PWAInstallButton';
import { DISCOVER_CATEGORIES, DISCOVER_TOOLS } from '../data/knowledge';
import { ACTIVE_FILE_STUDIO_PRODUCTS } from '../lib/files/core';
import type { ThemePreference } from '../lib/storage/settingsStorage';

const MORE_GROUPS = [
  {
    title: 'Knowledge & Discovery',
    items: [
      {
        label: 'Discover Directory',
        description: `${DISCOVER_TOOLS.length} verified software & open-source tools across ${DISCOVER_CATEGORIES.length} categories`,
        to: '/discover',
        icon: Compass,
        accent: 'text-[#B45309] dark:text-[#F59E0B]',
      },
      {
        label: 'How-To Guides',
        description: 'Original step-by-step walkthroughs linked to local File Studio tools',
        to: '/how-to',
        icon: BookOpen,
        accent: 'text-[#15803D] dark:text-[#4ADE80]',
      },
      {
        label: 'UVORA Tech',
        description: 'Curated, source-linked briefings on software, standards, and privacy',
        to: '/tech',
        icon: Newspaper,
        accent: 'text-[#B91C1C] dark:text-[#F87171]',
      },
      {
        label: 'Explainers & Research',
        description: 'Evergreen essays with glossaries on browser privacy, AI, and formats',
        to: '/explainers',
        icon: GraduationCap,
        accent: 'text-[#3730A3] dark:text-[#A5B4FC]',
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
        accent: 'text-[#0F766E] dark:text-[#2DD4BF]',
      },
      {
        label: `All ${ACTIVE_FILE_STUDIO_PRODUCTS.length} File Studio Tools`,
        description: 'Search the complete active tool directory by name or extension',
        to: '/files/tools',
        icon: Wrench,
        accent: 'text-[#0F766E] dark:text-[#2DD4BF]',
      },
      {
        label: 'Unified Search',
        description: 'Search across File Studio, Discover, How-To, Tech, and Explainers',
        to: '/search',
        icon: Search,
        accent: 'text-[#3730A3] dark:text-[#A5B4FC]',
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
        accent: 'text-[#4C5565] dark:text-[#CBD5E1]',
      },
      {
        label: 'Contact & Feedback Builder',
        description: 'Prepare a local support, correction, or takedown message draft',
        to: '/contact',
        icon: Mail,
        accent: 'text-[#4C5565] dark:text-[#CBD5E1]',
      },
      {
        label: 'Settings',
        description: 'Theme, accessibility, layout density, and local browser storage',
        to: '/settings',
        icon: Settings,
        accent: 'text-[#4C5565] dark:text-[#CBD5E1]',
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
        accent: 'text-[#4C5565] dark:text-[#CBD5E1]',
      },
      {
        label: 'Editorial Policy & Corrections',
        description: 'Source verification standards, transparency, and corrections log',
        to: '/editorial-policy',
        icon: Scale,
        accent: 'text-[#4C5565] dark:text-[#CBD5E1]',
      },
      {
        label: 'Copyright & Attribution',
        description: 'Original content, factual naming, Section 52 context, and takedowns',
        to: '/copyright',
        icon: Copyright,
        accent: 'text-[#4C5565] dark:text-[#CBD5E1]',
      },
      {
        label: 'Privacy Policy',
        description: 'Browser-local processing and exact localStorage keys',
        to: '/privacy',
        icon: Shield,
        accent: 'text-[#4C5565] dark:text-[#CBD5E1]',
      },
      {
        label: 'Terms of Use',
        description: 'Draft usage guidelines for client-side tools and editorial content',
        to: '/terms',
        icon: FileText,
        accent: 'text-[#4C5565] dark:text-[#CBD5E1]',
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
    <div className="w-full max-w-4xl space-y-10 pb-14">
      <header className="pt-2 pb-8 border-b border-[#141821]/[0.12] dark:border-white/[0.11] space-y-2.5">
        <p className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
          Platform directory
        </p>
        <h1 className="font-display text-[clamp(2rem,4vw,3rem)] font-bold tracking-[-0.032em] text-[#141821] dark:text-[#F2F4F7] leading-[1.06]">
          More
        </h1>
        <p className="text-[15px] text-[#4C5565] dark:text-[#9AA5B6] max-w-xl">
          Browse every destination across UVORA, adjust appearance, or review editorial and privacy policies.
        </p>
      </header>

      <section className="pb-8 border-b border-[#141821]/[0.12] dark:border-white/[0.11] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-[#141821] dark:text-[#F2F4F7]">
              Appearance
            </h2>
            <p className="text-xs text-[#586071] dark:text-[#8D97A7]">
              Saved locally in this browser.
            </p>
          </div>
          <Link
            to="/settings"
            className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline underline-offset-4 shrink-0"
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
                className={`min-h-[42px] px-3 rounded-[8px] inline-flex items-center justify-center gap-2 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] dark:focus-visible:ring-[#2DD4BF] ${
                  active
                    ? 'bg-[#141821] dark:bg-[#F2F4F7] text-white dark:text-[#0B0D12]'
                    : 'bg-white dark:bg-[#121620] border border-[#141821]/14 dark:border-white/14 text-[#3F4756] dark:text-[#CFD6E2] hover:border-[#141821]/30 dark:hover:border-white/30'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div className="pt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#141821] dark:text-[#F2F4F7]">
              Install UVORA as an app
            </p>
            <p className="text-[11px] text-[#586071] dark:text-[#8D97A7]">
              Offline-ready shell with standalone window framing.
            </p>
          </div>
          <PWAInstallButton compact />
        </div>
      </section>

      {MORE_GROUPS.map((group) => (
        <section key={group.title} aria-label={group.title} className="space-y-3">
          <h2 className="font-display text-sm font-semibold text-[#141821] dark:text-[#F2F4F7]">
            {group.title}
          </h2>

          <div className="divide-y divide-[#141821]/[0.1] dark:divide-white/[0.1] border-t border-b border-[#141821]/[0.1] dark:border-white/[0.1]">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group min-h-[60px] py-3.5 px-2 -mx-2 flex items-center justify-between gap-3 hover:bg-[#141821]/[0.025] dark:hover:bg-white/[0.025] rounded-[8px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <Icon className={`w-4.5 h-4.5 shrink-0 ${item.accent}`} aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#141821] dark:text-[#F2F4F7] truncate">
                        {item.label}
                      </div>
                      <div className="text-xs text-[#4C5565] dark:text-[#9AA5B6] line-clamp-1 mt-0.5">
                        {item.description}
                      </div>
                    </div>
                  </div>
                  <ChevronRight
                    className="w-4 h-4 text-[#586071] shrink-0 group-hover:translate-x-0.5 group-hover:text-[#141821] dark:group-hover:text-white transition-all"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
