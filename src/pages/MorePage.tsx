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
        accent: 'text-[#B45309] dark:text-[#FBBF24]',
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
        accent: 'text-[#C23B2B] dark:text-[#FB8072]',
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
        label: 'All 17 File Studio Tools',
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
        accent: 'text-[#6D28D9] dark:text-[#A78BFA]',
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
        accent: 'text-slate-600 dark:text-slate-300',
      },
      {
        label: 'Contact & Feedback Builder',
        description: 'Prepare a local support, correction, or takedown message draft',
        to: '/contact',
        icon: Mail,
        accent: 'text-slate-600 dark:text-slate-300',
      },
      {
        label: 'Settings',
        description: 'Theme, accessibility, layout density, and local browser storage',
        to: '/settings',
        icon: Settings,
        accent: 'text-slate-600 dark:text-slate-300',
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
        accent: 'text-slate-600 dark:text-slate-300',
      },
      {
        label: 'Editorial Policy & Corrections',
        description: 'Source verification standards, transparency, and corrections log',
        to: '/editorial-policy',
        icon: Scale,
        accent: 'text-slate-600 dark:text-slate-300',
      },
      {
        label: 'Copyright & Attribution',
        description: 'Original content, factual naming, Section 52 context, and takedowns',
        to: '/copyright',
        icon: Copyright,
        accent: 'text-slate-600 dark:text-slate-300',
      },
      {
        label: 'Privacy Policy',
        description: 'Browser-local processing and exact localStorage keys',
        to: '/privacy',
        icon: Shield,
        accent: 'text-slate-600 dark:text-slate-300',
      },
      {
        label: 'Terms of Use',
        description: 'Draft usage guidelines for client-side tools and editorial content',
        to: '/terms',
        icon: FileText,
        accent: 'text-slate-600 dark:text-slate-300',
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
    <div className="w-full max-w-4xl space-y-7 pb-12 uv-enter">
      <header className="rounded-[18px] surface-flat p-5 sm:p-8 space-y-2">
        <p className="uv-spec-label text-[#6D28D9] dark:text-[#A78BFA]">
          Platform Directory
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0B1120] dark:text-[#F4F6FA] leading-[1.06]">
          More
        </h1>
        <p className="text-sm text-[#4B5565] dark:text-[#98A3B5] max-w-xl">
          Browse every destination across UVORA, adjust appearance, or review editorial and privacy policies.
        </p>
      </header>

      <section className="rounded-[16px] surface-flat p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-[#0B1120] dark:text-white">
              Appearance
            </h2>
            <p className="text-xs text-[#525D70] dark:text-[#94A3B8]">
              Saved locally in this browser.
            </p>
          </div>
          <Link
            to="/settings"
            className="text-xs font-semibold text-[#6D28D9] dark:text-[#A78BFA] hover:underline underline-offset-4 shrink-0"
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
                className={`min-h-[42px] px-3 rounded-full inline-flex items-center justify-center gap-2 text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D28D9] ${
                  active
                    ? 'bg-[#6D28D9] dark:bg-[#A78BFA] text-white dark:text-[#05070C] shadow-sm'
                    : 'bg-white/50 dark:bg-white/[0.04] border border-[#0B1120]/10 dark:border-white/10 text-[#334155] dark:text-[#CBD5E1] hover:border-[#0B1120]/25 dark:hover:border-white/25'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
        <div className="pt-3 border-t border-[#0B1120]/8 dark:border-white/8 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#0B1120] dark:text-white">
              Install UVORA as an app
            </p>
            <p className="text-[11px] text-[#525D70] dark:text-[#94A3B8]">
              Offline-ready shell with standalone window framing.
            </p>
          </div>
          <PWAInstallButton compact />
        </div>
      </section>

      {MORE_GROUPS.map((group) => (
        <section key={group.title} aria-label={group.title} className="space-y-2.5">
          <h2 className="px-1 uv-spec-label text-[#525D70] dark:text-[#94A3B8]">
            {group.title}
          </h2>

          <div className="rounded-[16px] surface-flat divide-y divide-[#0F172A]/[0.08] dark:divide-white/[0.08] overflow-hidden">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group min-h-[62px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#0B1120]/[0.03] dark:hover:bg-white/[0.035] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6D28D9]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-[11px] border border-[#0B1120]/10 dark:border-white/12 bg-white/60 dark:bg-white/[0.05] flex items-center justify-center shrink-0 transition-transform group-hover:scale-[1.04] ${item.accent}`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#0B1120] dark:text-white truncate">
                        {item.label}
                      </div>
                      <div className="text-xs text-[#46536B] dark:text-[#94A3B8] line-clamp-1 mt-0.5">
                        {item.description}
                      </div>
                    </div>
                  </div>
                  <ChevronRight
                    className="w-4 h-4 text-[#64748B] dark:text-[#64748B] shrink-0 group-hover:translate-x-0.5 group-hover:text-[#0B1120] dark:group-hover:text-white transition-all"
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
