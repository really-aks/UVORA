import {
  ArrowRight,
  Bookmark,
  Compass,
  FileCode2,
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
    icon: FileCode2,
    title: 'Universal Local File Workspace',
    summary:
      'Upload, inspect, edit, and export separate copies of TXT, MD, JSON, code files, CSV/XLSX tables, raster images (resize, rotate, flip, crop, format/quality), sandboxed SVG previews, PDFs (split/extract ranges, rotate, merge, page numbers, watermark), and DOCX/PPTX/RTF text extracts—entirely in your browser.',
    to: '/spaces/tools/universal-file-workspace',
    linkLabel: 'Launch File Workspace',
  },
  {
    icon: Wrench,
    title: '15 Client-Side Browser Utilities & Daily Studios',
    summary:
      'Includes Quick Notes & Scratchpad, Focus Timer & Task Board, QR Code Studio (URL/Wi-Fi/vCard/Email with PNG & SVG export), Web Crypto Password & Passphrase Generator, Regex Tester & Pattern Lab, World Clock & Timestamp Studio, Universal File Workspace, Text & Case Formatter, Text Compare Diff, Unit Converter, JSON Inspector, Hash/UUID Toolkit, Color & WCAG Contrast, Calculators, and Safe Markdown Preview.',
    to: '/files/tools',
    linkLabel: 'Open Tool Directory',
  },
  {
    icon: Sparkles,
    title: 'Interactive Study Flashcards in Education',
    summary:
      'Practice active recall directly inside the Education Space with built-in decks, flip animations, mastery tracking, and custom user-created flashcards saved locally.',
    to: '/spaces/education',
    linkLabel: 'Open Education Space',
  },
  {
    icon: Compass,
    title: 'Adaptive Liquid Glass Navigation',
    summary:
      'Five balanced primary destinations in the expanded mobile dock with zero-jump continuous finger-tracking from anywhere on the dock, compressing on scroll into an active destination circle, a Universal Search pill, and route-safe contextual actions only when available.',
    to: '/settings/personalisation',
    linkLabel: 'Configure Dock Mode',
  },
  {
    icon: Bookmark,
    title: 'Personal Local Library & Workspace Files',
    summary:
      'Bookmark entries, organize custom collections, resume from automatic reading history, track completed Education lessons, and reopen locally saved text snapshots directly in Universal File Workspace.',
    to: '/library?tab=files',
    linkLabel: 'Open Library',
  },
  {
    icon: Settings,
    title: 'Searchable Settings & Portable JSON Workspace Backup',
    summary:
      'Find any control via live Settings Search, preview your active theme/accent/scale/glass profile in real time, and export or restore your entire local workspace (Preferences, Library, Notes, Focus Tasks, Flashcards) as a portable .json file.',
    to: '/settings/privacy',
    linkLabel: 'Open Privacy & Backup',
  },
  {
    icon: LayoutGrid,
    title: 'Six Domain-Tailored Spaces & Curated Discover',
    summary:
      'Rebuilt Tools, Education, Technology, Explore, Answers, and Resources Spaces—each with bespoke visuals, outcome-driven layouts, copyable and downloadable Markdown kits, and zero internal developer noise.',
    to: '/spaces',
    linkLabel: 'Explore Spaces',
  },
  {
    icon: Search,
    title: 'Unified Search Engine & Dedicated /search Route',
    summary:
      'One authoritative ranking engine powers both the Cmd/Ctrl+K Search Modal and the full /search page with Space, Entry Type, Category, and Status filters plus shareable URL query parameters.',
    to: '/search',
    linkLabel: 'Open Full Search',
  },
] as const;

export default function WhatsNewPage() {
  return (
    <div className="w-full max-w-3xl space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider uv-accent-text">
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
                <span className="w-10 h-10 rounded-[13px] surface-subtle flex items-center justify-center uv-accent-text shrink-0">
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
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold uv-accent-text hover:underline"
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
