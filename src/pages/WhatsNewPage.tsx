import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Compass,
  FileCode2,
  FolderOpen,
  Search,
  Settings,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import {
  ACTIVE_FILE_STUDIO_PRODUCTS,
  FILE_STUDIO_CATEGORIES,
} from '../lib/files/core';

const IMPLEMENTED_CAPABILITIES = [
  {
    icon: FileCode2,
    title: `${ACTIVE_FILE_STUDIO_PRODUCTS.length} Browser-Local File & Document Studio Tools`,
    summary:
      `Organized across ${FILE_STUDIO_CATEGORIES.length} categories: Text/Markdown/HTML Viewer & Editor, DOCX read-only Document Reader, Text Utilities, CSV/TSV Viewer & Editor, XLSX/ODS read-only Spreadsheet Viewer, PDF Viewer, PDF Organizer (merge, split, reorder), PDF Markup & Watermark, PDF Converter, Image Viewer & Inspector, Image Converter/Resize/Crop, ZIP Archive Inspector & Creator, File Inspector & Hash Calculator, Text & File Comparison, JSON Formatter & Validator, XML Formatter & Validator, and Base64 Text & File Utility.`,
    to: '/files/tools',
    linkLabel: 'Browse All Studio Tools',
  },
  {
    icon: FolderOpen,
    title: 'Multi-File Studio Workflows',
    summary:
      'Run browser-local multi-file tasks without uploading documents to a UVORA server: merge multiple PDFs, convert images to PDF, bundle files into a ZIP archive, inspect and hash batches, and batch-convert raster images.',
    to: '/files',
    linkLabel: 'Open File Studio',
  },
  {
    icon: Compass,
    title: 'Discover Directory',
    summary:
      'Source-linked software and open-source project directory with factual descriptions, honest limitations, official documentation links, and verification dates — no paid placements or fake ratings.',
    to: '/discover',
    linkLabel: 'Open Discover',
  },
  {
    icon: BookOpen,
    title: 'How-To Guides, UVORA Tech & Explainers',
    summary:
      'Practical tutorials, curated technology briefings separating confirmed facts from unknowns, and evergreen reference explainers grounded in primary documentation and specifications.',
    to: '/how-to',
    linkLabel: 'Read How-To Guides',
  },
  {
    icon: Bookmark,
    title: 'Personal Local Library',
    summary:
      'Bookmark directory entries and articles, organize custom collections, and revisit local reading history stored strictly in your browser.',
    to: '/library',
    linkLabel: 'Open Library',
  },
  {
    icon: Search,
    title: 'Unified Search Engine & /search Route',
    summary:
      'One ranking engine powers both the Cmd/Ctrl+K Search Modal and the dedicated /search route with type, category, and shareable query-parameter filters.',
    to: '/search',
    linkLabel: 'Open Search',
  },
  {
    icon: Settings,
    title: 'Privacy & Storage Controls',
    summary:
      'Inspect browser storage keys, adjust theme, reading, and accessibility preferences, and clear saved local data directly from Settings without creating an account.',
    to: '/settings',
    linkLabel: 'Open Settings',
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
          An honest overview of the active capabilities currently shipped in UVORA V1.0.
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
