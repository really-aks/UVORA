import {
  ArrowRight,
  Bookmark,
  Compass,
  LayoutGrid,
  Search,
  Settings,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router';
import { SurfaceCard } from '../components/ui/SurfaceCard';

const IMPLEMENTED_CAPABILITIES = [
  {
    icon: Wrench,
    title: 'Seven Working Client-Side Browser Tools',
    summary:
      'Clean Text & Case Formatter, Precision Unit Converter (including SI/IEC storage and CSS units), JSON Inspector & Formatter, Base64/URL/HTML/UUID Toolkit, Color Converter & WCAG Contrast Checker, Percentage/Ratio/Date Calculator, and Safe Markdown Preview all run directly in your browser.',
    to: '/spaces/tools',
    linkLabel: 'Open Tools Space',
  },
  {
    icon: Compass,
    title: 'Adaptive Liquid Glass Navigation',
    summary:
      'Five balanced primary destinations in the expanded mobile dock with continuous drag-to-scrub, smoothly compressing on scroll into an active destination circle, a Universal Search pill, and route-safe contextual actions only when a page provides one.',
    to: '/settings',
    linkLabel: 'Configure Dock Mode',
  },
  {
    icon: Bookmark,
    title: 'Personal Local Library, Collections & Reading History',
    summary:
      'Bookmark any entry, organize items into custom collections with dedicated detail pages, resume from automatic reading history, and track completed lessons in Education—all stored privately in local browser storage.',
    to: '/library',
    linkLabel: 'Open Library',
  },
  {
    icon: Search,
    title: 'Unified Search Engine & Dedicated /search Route',
    summary:
      'One authoritative ranking engine powers both the Cmd/Ctrl+K Search Modal and the full /search page with Space, Type, Category, and Status filters plus shareable URL query parameters.',
    to: '/search',
    linkLabel: 'Open Full Search',
  },
  {
    icon: Settings,
    title: 'Real Runtime Settings & Storage Management',
    summary:
      'Live theme (Light, Dark, System), accent color, layout density, text scaling, reduced motion, reduced glass transparency, high contrast, enhanced focus rings, search defaults, and byte-level local storage inspection and clearing.',
    to: '/settings',
    linkLabel: 'Open Settings',
  },
  {
    icon: LayoutGrid,
    title: 'Six Domain-Tailored Spaces & Curated Discover',
    summary:
      'Each of UVORA’s six Spaces—Tools, Education, Technology, Explore, Answers, and Resources—now uses an experience designed for its specific content type, paired with curated collections and full catalog browsing in Discover.',
    to: '/discover',
    linkLabel: 'Explore Discover',
  },
] as const;

export default function WhatsNewPage() {
  return (
    <div className="w-full max-w-3xl space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB] dark:text-cyan-300">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Platform Capabilities</span>
        </div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
          What’s Built in UVORA V1.0
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          An honest overview of the working capabilities currently active in this UVORA build.
        </p>
      </div>

      <div className="space-y-3.5">
        {IMPLEMENTED_CAPABILITIES.map((item) => {
          const Icon = item.icon;
          return (
            <SurfaceCard key={item.title} variant="solid" className="p-5 sm:p-6">
              <div className="flex items-start gap-3.5">
                <span className="w-10 h-10 rounded-[13px] surface-subtle flex items-center justify-center text-[#2563EB] dark:text-cyan-300 shrink-0">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-base sm:text-lg font-bold text-[#0A1124] dark:text-white">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.summary}
                  </p>
                  <Link
                    to={item.to}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline"
                  >
                    <span>{item.linkLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </SurfaceCard>
          );
        })}
      </div>
    </div>
  );
}
