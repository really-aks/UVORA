import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  Code2,
  Copy,
  Download,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  NotebookPen,
  QrCode,
  ShieldCheck,
  Sparkles,
  Type,
  Wrench,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useLibrary } from '../../app/providers/LibraryContext';
import {
  CURATED_COLLECTIONS,
  PLATFORM_SECTIONS,
  getEntriesBySection,
  getEntryById,
  getEntryPath,
  getSectionById,
} from '../../data/platformData';
import { isRegisteredWorkingTool } from '../../features/tools/toolRegistry';
import { copyTextSafely } from '../../lib/clipboard';
import {
  buildExportFilename,
  formatFileBytes,
  triggerTextDownload,
} from '../../lib/files/downloadHelper';
import type { ThemeMode } from '../../theme/tokens';
import type { ContentEntry, PlatformEntry, RouteView, SectionId } from '../../types/platform';
import { GlassCard } from '../ui/GlassCard';
import { SurfaceCard } from '../ui/SurfaceCard';
import { SECTION_VISUALS } from '../ui/UvoraBrand';

interface HomeViewProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSelectTheme: (mode: ThemeMode) => void;
  onNavigate: (view: RouteView) => void;
  onOpenSearch: (initialQuery?: string) => void;
  onSelectEntry: (entry: PlatformEntry) => void;
}

const SECTION_UNIT_LABEL: Record<SectionId, string> = {
  tools: 'tools',
  education: 'lessons',
  technology: 'explainers',
  explore: 'playbooks',
  answers: 'answers',
  resources: 'templates',
};

const QUICK_LAUNCH_TOOLS = [
  {
    id: 'quick-pdf',
    title: 'PDF Studio',
    detail: 'View pages, reorder, rotate, annotate & merge',
    to: '/spaces/tools/universal-file-workspace?mode=pdf',
    icon: FileText,
    tint: 'bg-rose-500/10 text-rose-600 dark:text-rose-300 border-rose-500/20',
  },
  {
    id: 'quick-image',
    title: 'Image Studio',
    detail: 'Resize, crop, rotate & convert PNG/JPG/WebP',
    to: '/spaces/tools/universal-file-workspace?mode=image',
    icon: ImageIcon,
    tint: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/20',
  },
  {
    id: 'quick-text',
    title: 'Text Formatter',
    detail: '12 case modes, clean copy & safe undo',
    to: '/spaces/tools/clean-text-case-formatter',
    icon: Type,
    tint: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20',
  },
  {
    id: 'quick-json',
    title: 'JSON Tools',
    detail: 'Validate, JSONPath, TypeScript & CSV',
    to: '/spaces/tools/structured-data-json-formatter',
    icon: Code2,
    tint: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20',
  },
  {
    id: 'quick-qr',
    title: 'QR Studio',
    detail: 'URL, Wi-Fi, vCard & crisp PNG/SVG export',
    to: '/spaces/tools/qr-code-studio',
    icon: QrCode,
    tint: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20',
  },
  {
    id: 'quick-notes',
    title: 'Scratchpad',
    detail: 'Local Markdown notes, tags & .md export',
    to: '/spaces/tools/quick-notes-scratchpad',
    icon: NotebookPen,
    tint: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  },
] as const;

export function HomeView({
  onNavigate,
  onSelectEntry,
}: HomeViewProps) {
  const { history, savedIds, recentFiles } = useLibrary();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const workingTools = useMemo(
    () => getEntriesBySection('tools').filter((entry) => isRegisteredWorkingTool(entry.id)),
    []
  );

  const recentEntries = useMemo(() => {
    return history
      .slice(0, 3)
      .map((rec) => getEntryById(rec.entryId))
      .filter((entry): entry is ContentEntry => Boolean(entry));
  }, [history]);

  const recentWorkspaceFiles = useMemo(() => recentFiles.slice(0, 3), [recentFiles]);

  const copyableKits = useMemo(
    () =>
      getEntriesBySection('resources')
        .filter((entry) => Boolean(entry.copyableTemplate))
        .slice(0, 4),
    []
  );

  const handleQuickCopy = async (entry: PlatformEntry) => {
    if (!entry.copyableTemplate) return;
    const res = await copyTextSafely(entry.copyableTemplate);
    if (res.ok) {
      setCopiedId(entry.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === entry.id ? null : prev));
      }, 1800);
    } else {
      onSelectEntry(entry);
    }
  };

  return (
    <div className="w-full space-y-7 sm:space-y-8">
      {/* 1. Compact Workspace Header — Immediate Utility Without Promotional Bloat */}
      <section aria-label="UVORA Workspace Header">
        <SurfaceCard
          variant="solid"
          className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.08em]">
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Local-Only Workspace</span>
              </span>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {workingTools.length} Tools · 6 Spaces
                {savedIds.length > 0 ? ` · ${savedIds.length} Saved` : ''}
              </span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0A1124] dark:text-white leading-tight">
              One place. Endless possibilities.
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Edit PDFs, images, spreadsheets, and text directly in your browser—no uploads, no account required.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/spaces/tools/universal-file-workspace"
              className="min-h-[42px] px-4 rounded-xl aurora-cta text-xs font-semibold text-white inline-flex items-center gap-2 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              <FolderOpen className="w-4 h-4" aria-hidden="true" />
              <span>File Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            <Link
              to="/spaces/tools"
              className="min-h-[42px] px-3.5 rounded-xl surface-subtle surface-interactive text-xs font-semibold text-[#0A1124] dark:text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              <Wrench className="w-3.5 h-3.5 uv-accent-text" aria-hidden="true" />
              <span>All {workingTools.length} Tools</span>
            </Link>
          </div>
        </SurfaceCard>
      </section>

      {/* 2. Immediate Quick-Launch Utility Grid (First-Screen Primary Entry) */}
      <section aria-labelledby="home-quick-launch-heading">
        <div className="flex items-baseline justify-between gap-3 mb-3 px-0.5">
          <div>
            <h2
              id="home-quick-launch-heading"
              className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0A1124] dark:text-white"
            >
              Quick Launch
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Jump straight into a working tool—everything runs on your device.
            </p>
          </div>
          <Link
            to="/spaces/tools"
            className="text-xs font-semibold uv-accent-text hover:underline underline-offset-4 shrink-0"
          >
            Browse all
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
          {QUICK_LAUNCH_TOOLS.map((item) => {
            const Icon = item.icon;
            return (
              <SurfaceCard
                key={item.id}
                variant="solid"
                interactive
                className="p-0 overflow-hidden"
              >
                <Link
                  to={item.to}
                  className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3.5 p-3.5 sm:p-4 h-full group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] rounded-[22px]"
                >
                  <span
                    className={`w-10 h-10 rounded-[13px] border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${item.tint}`}
                  >
                    <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-sm font-bold text-[#0A1124] dark:text-white group-hover:text-[var(--uvora-accent)] transition-colors truncate">
                      {item.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 line-clamp-2 sm:truncate mt-0.5 leading-snug">
                      {item.detail}
                    </p>
                  </div>
                  <ArrowRight
                    className="hidden sm:block w-4 h-4 text-slate-400 group-hover:text-[var(--uvora-accent)] group-hover:translate-x-0.5 transition-all shrink-0"
                    aria-hidden="true"
                  />
                </Link>
              </SurfaceCard>
            );
          })}
        </div>
      </section>

      {/* 3. Recent Files & Continue Working */}
      <section aria-labelledby="home-continue-heading" className="space-y-3">
        <div className="flex items-baseline justify-between gap-3 px-0.5">
          <h2
            id="home-continue-heading"
            className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0A1124] dark:text-white"
          >
            Recent Files &amp; Activity
          </h2>
          <Link
            to="/library"
            className="text-xs font-semibold uv-accent-text hover:underline underline-offset-4"
          >
            Open Library
          </Link>
        </div>

        {recentEntries.length === 0 && recentWorkspaceFiles.length === 0 ? (
          <SurfaceCard
            variant="subtle"
            className="px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <Clock
                className="w-4 h-4 uv-accent-text shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                No recent files or history yet. Open a PDF, image, tool, or guide and it will appear here locally.
              </p>
            </div>
            <Link
              to="/spaces/tools/universal-file-workspace?mode=pdf"
              className="self-start sm:self-auto min-h-[36px] inline-flex items-center gap-1.5 text-xs font-semibold uv-accent-text whitespace-nowrap hover:underline shrink-0"
            >
              <span>Open PDF Studio</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </SurfaceCard>
        ) : (
          <div className="space-y-3">
            {recentWorkspaceFiles.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {recentWorkspaceFiles.map((file) => {
                  const targetUrl =
                    file.storageMode === 'saved-snapshot'
                      ? `/spaces/tools/universal-file-workspace?snapshot=${encodeURIComponent(file.id)}`
                      : '/spaces/tools/universal-file-workspace';
                  return (
                    <SurfaceCard
                      key={file.id}
                      variant="solid"
                      interactive
                      className="p-0 overflow-hidden"
                    >
                      <Link
                        to={targetUrl}
                        className="flex items-center justify-between gap-3 p-3.5 sm:p-4 h-full group rounded-[22px]"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wider uv-accent-text">
                            {file.extension || 'FILE'} ·{' '}
                            {file.storageMode === 'saved-snapshot' ? 'Saved Snapshot' : 'Recent File'}
                          </p>
                          <h3 className="font-display text-sm font-bold text-[#0A1124] dark:text-white truncate">
                            {file.fileName}
                          </h3>
                          <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {formatFileBytes(file.sizeBytes)}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                      </Link>
                    </SurfaceCard>
                  );
                })}
              </div>
            )}

            {recentEntries.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {recentEntries.map((entry) => {
                  const space = getSectionById(entry.spaceId);
                  const visual = SECTION_VISUALS[entry.spaceId];
                  return (
                    <SurfaceCard
                      key={entry.id}
                      variant="solid"
                      interactive
                      className="p-0 overflow-hidden"
                    >
                      <Link
                        to={getEntryPath(entry)}
                        className="flex items-center justify-between gap-3 p-3.5 sm:p-4 h-full group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] rounded-[22px]"
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            <span className={`font-semibold ${visual.accentText}`}>
                              {space.title}
                            </span>
                            <span className="mx-1.5" aria-hidden="true">
                              ·
                            </span>
                            <span>{entry.category}</span>
                          </p>
                          <h3 className="font-display text-sm font-bold text-[#0A1124] dark:text-white line-clamp-2 transition-colors">
                            {entry.title}
                          </h3>
                        </div>
                        <ArrowRight
                          className="w-4 h-4 text-slate-400 shrink-0 transition-colors"
                          aria-hidden="true"
                        />
                      </Link>
                    </SurfaceCard>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 4. Six Spaces Directory */}
      <section aria-labelledby="home-pillars-heading">
        <div className="flex items-baseline justify-between gap-3 mb-3 px-0.5">
          <h2
            id="home-pillars-heading"
            className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0A1124] dark:text-white"
          >
            Six Dedicated Spaces
          </h2>
          <Link
            to="/spaces"
            className="text-xs font-semibold uv-accent-text hover:underline underline-offset-4"
          >
            Open Directory
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
          {PLATFORM_SECTIONS.map((section) => {
            const visual = SECTION_VISUALS[section.id];
            const Icon = visual.icon;
            const count = getEntriesBySection(section.id).length;

            return (
              <GlassCard
                key={section.id}
                material="frosted"
                accentEdge={visual.edge}
                ambientGlow={visual.orbGlow}
                interactive
                className="rounded-[22px] group"
              >
                <button
                  type="button"
                  onClick={() => onNavigate(section.id)}
                  className="w-full min-h-[124px] sm:min-h-[136px] p-4 text-left flex flex-col justify-between gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] rounded-[22px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-9 h-9 rounded-[12px] border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${visual.iconBg}`}
                    >
                      <Icon className="w-[17px] h-[17px]" aria-hidden="true" />
                    </span>
                    <ArrowUpRight
                      className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                      aria-hidden="true"
                    />
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#0A1124] dark:text-white leading-tight">
                        {section.title}
                      </h3>
                      <span className="font-mono text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {count} {SECTION_UNIT_LABEL[section.id]}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {section.tagline}
                    </p>
                  </div>
                </button>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* 5. Curated Workflows */}
      <section aria-labelledby="home-workflows-heading">
        <div className="flex items-baseline justify-between gap-3 mb-3 px-0.5">
          <h2
            id="home-workflows-heading"
            className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0A1124] dark:text-white"
          >
            Curated Workflows
          </h2>
          <Link
            to="/discover"
            className="text-xs font-semibold uv-accent-text hover:underline underline-offset-4"
          >
            Explore Discover
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {CURATED_COLLECTIONS.slice(0, 2).map((col) => {
            const entries = col.entryIds
              .map((id) => getEntryById(id))
              .filter((e): e is ContentEntry => Boolean(e));
            return (
              <SurfaceCard key={col.id} variant="solid" className="p-4 sm:p-5 space-y-3">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider uv-accent-text">
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    <span>{col.eyebrow}</span>
                  </p>
                  <h3 className="mt-1 font-display text-base font-bold text-[#0A1124] dark:text-white">
                    {col.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {col.description}
                  </p>
                </div>
                <div className="divide-y divide-slate-900/8 dark:divide-white/8 border-t border-slate-900/8 dark:border-white/8">
                  {entries.slice(0, 3).map((entry) => (
                    <Link
                      key={entry.id}
                      to={getEntryPath(entry)}
                      className="min-h-[42px] py-2 flex items-center justify-between gap-2 text-xs font-medium text-[#0A1124] dark:text-slate-100 hover:text-[var(--uvora-accent)] transition-colors"
                    >
                      <span className="truncate">{entry.title}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      </section>

      {/* 6. Ready-to-Use Templates & Checklists */}
      <section aria-labelledby="home-kits-heading">
        <div className="flex items-baseline justify-between gap-3 mb-3 px-0.5">
          <h2
            id="home-kits-heading"
            className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0A1124] dark:text-white"
          >
            Ready-to-Use Templates
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('resources')}
            className="min-h-[36px] sm:min-h-[32px] px-1 text-xs font-semibold uv-accent-text hover:underline underline-offset-4 cursor-pointer"
          >
            All Templates
          </button>
        </div>

        <div className="space-y-2.5">
          {copyableKits.map((entry) => {
            const isCopied = copiedId === entry.id;
            return (
              <GlassCard
                key={entry.id}
                material="frosted"
                className="rounded-[20px] px-4 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onSelectEntry(entry)}
                  className="min-w-0 flex-1 text-left py-0.5 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-lg"
                >
                  <div className="text-sm font-semibold text-[#0A1124] dark:text-white group-hover:text-[var(--uvora-accent)] truncate transition-colors">
                    {entry.title}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5">
                    {entry.category} · {entry.readingTime}
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (!entry.copyableTemplate) return;
                      triggerTextDownload(
                        entry.copyableTemplate,
                        buildExportFilename(`${entry.slug}.md`, '', 'md'),
                        'text/markdown;charset=utf-8'
                      );
                    }}
                    aria-label={`Download ${entry.title} as Markdown`}
                    className="min-h-[38px] sm:min-h-[36px] px-3 rounded-full surface-subtle surface-interactive text-xs font-semibold text-[#0A1124] dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>.md</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickCopy(entry)}
                    aria-label={`Copy ${entry.title}`}
                    className="min-h-[38px] sm:min-h-[36px] px-3.5 rounded-full glass-tinted text-xs font-semibold text-[#1D4ED8] dark:text-cyan-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-[0.97] transition-transform"
                  >
                    {isCopied ? (
                      <>
                        <Check
                          className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                          aria-hidden="true"
                        />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </GlassCard>
            );
          })}
        </div>
      </section>
    </div>
  );
}
