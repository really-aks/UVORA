import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  Code2,
  Copy,
  Download,
  FileDiff,
  FolderOpen,
  Globe,
  KeyRound,
  NotebookPen,
  QrCode,
  Regex,
  Search,
  ShieldCheck,
  Sparkles,
  Timer,
  Wrench,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useLibrary } from '../../app/providers/LibraryContext';
import {
  CURATED_COLLECTIONS,
  HERO_MEDIA,
  PLATFORM_SECTIONS,
  STUDIO_MEDIA,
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
import { SafeImage } from '../ui/SafeImage';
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
  resources: 'kits',
};

const QUICK_OUTCOMES = [
  {
    id: 'outcome-files',
    title: 'Edit or convert a file',
    detail: 'PDF, CSV, XLSX, DOCX, images & code',
    to: '/spaces/tools/universal-file-workspace',
    icon: FolderOpen,
  },
  {
    id: 'outcome-notes',
    title: 'Quick Notes & Scratchpad',
    detail: 'Pin, tag, Markdown preview & .md export',
    to: '/spaces/tools/quick-notes-scratchpad',
    icon: NotebookPen,
  },
  {
    id: 'outcome-focus',
    title: 'Focus Timer & Task Board',
    detail: 'Pomodoro timer, gentle chime & daily tasks',
    to: '/spaces/tools/focus-timer-task-board',
    icon: Timer,
  },
  {
    id: 'outcome-qr',
    title: 'QR Code Studio',
    detail: 'URL, Wi-Fi, vCard & Email PNG/SVG export',
    to: '/spaces/tools/qr-code-studio',
    icon: QrCode,
  },
  {
    id: 'outcome-passwords',
    title: 'Passwords & Passphrases',
    detail: 'Web Crypto generator with live entropy bits',
    to: '/spaces/tools/password-passphrase-generator',
    icon: KeyRound,
  },
  {
    id: 'outcome-regex',
    title: 'Regex Tester & Lab',
    detail: 'Live highlights, capture groups & replace',
    to: '/spaces/tools/regex-tester-pattern-lab',
    icon: Regex,
  },
  {
    id: 'outcome-clock',
    title: 'World Clock & Timestamps',
    detail: '10 global cities, overlap slider & Unix epoch',
    to: '/spaces/tools/world-clock-timestamp-studio',
    icon: Globe,
  },
  {
    id: 'outcome-diff',
    title: 'Compare two drafts',
    detail: 'Line-by-line LCS diff & unified export',
    to: '/spaces/tools/text-compare-diff-checker',
    icon: FileDiff,
  },
  {
    id: 'outcome-json',
    title: 'Validate & format JSON',
    detail: 'RFC 8259 check, pretty print & minify',
    to: '/spaces/tools/structured-data-json-formatter',
    icon: Code2,
  },
] as const;

export function HomeView({
  onNavigate,
  onOpenSearch,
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
      getEntriesBySection('resources').filter((entry) => Boolean(entry.copyableTemplate)),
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
    <div className="w-full space-y-8 sm:space-y-9">
      {/* 1. Midnight Aurora Studio Hero + Universal Task Command Bar */}
      <section aria-label="UVORA Workspace Overview" className="space-y-3">
        <GlassCard
          material="ambient"
          accentEdge="aurora"
          className="rounded-[26px] p-1.5"
        >
          <div className="relative min-h-[196px] sm:min-h-[224px] w-full rounded-[20px] overflow-hidden bg-[#070B16]">
            <SafeImage
              src={HERO_MEDIA.src}
              alt={HERO_MEDIA.alt}
              fallbackTitle="UVORA"
              containerClassName="absolute inset-0 w-full h-full"
              className="w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050711]/95 via-[#050711]/70 to-[#050711]/25"
            />
            <div className="relative z-10 p-5 sm:p-7 pt-10 sm:pt-14 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
              <div className="max-w-xl">
                <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-cyan-300">
                  UVORA · {workingTools.length} Local Browser Tools · 6 Spaces
                  {savedIds.length > 0 ? ` · ${savedIds.length} Saved` : ''}
                </p>
                <h1 className="mt-1.5 font-display text-2xl sm:text-[2.1rem] font-bold tracking-tight text-white leading-[1.08] text-balance">
                  One place. Endless possibilities.
                </h1>
                <p className="mt-2 text-xs sm:text-sm text-slate-200/95 leading-relaxed max-w-lg">
                  Edit files locally, take notes, run focus sessions, generate QR codes and secure passwords, test regex, drill flashcards, and export portable backups in one calm browser workspace.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  to="/spaces/tools/universal-file-workspace"
                  className="min-h-[44px] px-4.5 rounded-full aurora-cta text-xs font-semibold text-white inline-flex items-center gap-2 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  <FolderOpen className="w-4 h-4" aria-hidden="true" />
                  <span>Open File Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to="/spaces/tools"
                  className="min-h-[44px] px-4 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 backdrop-blur-md text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>All {workingTools.length} Tools</span>
                </Link>
              </div>
            </div>
          </div>
        </GlassCard>

        <button
          type="button"
          onClick={() => onOpenSearch()}
          className="w-full min-h-[52px] px-4 sm:px-5 rounded-full glass-crystal glass-interactive flex items-center justify-between gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
        >
          <span className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300 truncate">
            <Search
              className="w-4 h-4 uv-accent-text shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">
              Jump to any tool, file studio, lesson, answer, or template…
            </span>
          </span>
          <kbd className="hidden sm:inline font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
            ⌘K
          </kbd>
        </button>
      </section>

      {/* 2. Outcome-Led Quick Task Launcher */}
      <section aria-labelledby="home-outcomes-heading">
        <div className="flex items-baseline justify-between gap-3 mb-3 px-0.5">
          <div>
            <h2
              id="home-outcomes-heading"
              className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0A1124] dark:text-white"
            >
              Start a Task
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Every action runs privately in your browser with zero uploads.
            </p>
          </div>
          <Link
            to="/spaces/tools"
            className="text-xs font-semibold uv-accent-text hover:underline underline-offset-4 shrink-0"
          >
            All tools
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {QUICK_OUTCOMES.map((item) => {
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
                  className="flex items-center gap-3.5 p-4 h-full group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] rounded-[22px]"
                >
                  <span className="w-10 h-10 rounded-[13px] uv-accent-soft flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                    <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-sm font-bold text-[#0A1124] dark:text-white group-hover:text-[var(--uvora-accent)] transition-colors truncate">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5">
                      {item.detail}
                    </p>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-slate-400 group-hover:text-[var(--uvora-accent)] group-hover:translate-x-0.5 transition-all shrink-0"
                    aria-hidden="true"
                  />
                </Link>
              </SurfaceCard>
            );
          })}
        </div>
      </section>

      {/* 3. Continue Working (Real Local Entries + Recent Workspace Files) */}
      <section aria-labelledby="home-continue-heading" className="space-y-3">
        <div className="flex items-baseline justify-between gap-3 px-0.5">
          <h2
            id="home-continue-heading"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0A1124] dark:text-white"
          >
            Continue Working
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
            className="px-4 py-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <Clock
                className="w-4 h-4 uv-accent-text shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                No recent activity on this device yet. Tools, guides, and files you open will appear here automatically.
              </p>
            </div>
            <Link
              to="/spaces/tools/universal-file-workspace"
              className="self-start sm:self-auto min-h-[36px] inline-flex items-center gap-1 text-xs font-semibold uv-accent-text whitespace-nowrap hover:underline shrink-0"
            >
              <span>Try File Workspace</span>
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
                        className="flex items-center justify-between gap-3 p-4 h-full group rounded-[22px]"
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
                        className="flex items-center justify-between gap-3 p-4 h-full group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] rounded-[22px]"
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

      {/* 4. Universal File Workspace Spotlight */}
      <section aria-labelledby="home-file-studio-heading">
        <GlassCard material="frosted" accentEdge="aurora" className="rounded-[26px] overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-5 relative min-h-[180px] bg-[#070B16]">
              <SafeImage
                src={STUDIO_MEDIA.fileStudio}
                alt={STUDIO_MEDIA.fileStudioAlt}
                fallbackTitle="File Workspace"
                subtleDarkScrim
                containerClassName="absolute inset-0 w-full h-full"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Zero-Upload File Studio</span>
                </p>
                <h2
                  id="home-file-studio-heading"
                  className="font-display text-xl font-bold text-[#0A1124] dark:text-white leading-tight"
                >
                  Inspect, edit, and export everyday files locally
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Split, rotate, watermark, or merge PDFs; edit CSV and XLSX tables cell-by-cell; resize or convert PNG/JPG/WEBP images; and extract clean drafts from DOCX, PPTX, and RTF files—without ever uploading a single byte.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-900/8 dark:border-white/10">
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  PDF · CSV · XLSX · DOCX · PPTX · PNG · WEBP · JSON · MD
                </span>
                <Link
                  to="/spaces/tools/universal-file-workspace"
                  className="min-h-[40px] px-4 rounded-xl uv-accent-bg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>Launch File Studio</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </GlassCard>
      </section>

      {/* 5. Six Spaces Directory */}
      <section aria-labelledby="home-pillars-heading">
        <div className="flex items-baseline justify-between gap-3 mb-3 px-0.5">
          <h2
            id="home-pillars-heading"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0A1124] dark:text-white"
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

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-3.5">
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
                  className="w-full min-h-[132px] sm:min-h-[144px] p-4 sm:p-5 text-left flex flex-col justify-between gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] rounded-[22px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-10 h-10 rounded-[13px] border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${visual.iconBg}`}
                    >
                      <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                    </span>
                    <ArrowUpRight
                      className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                      aria-hidden="true"
                    />
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-base sm:text-lg font-bold text-[#0A1124] dark:text-white leading-tight">
                        {section.title}
                      </h3>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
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

      {/* 6. Curated Outcome Workflows */}
      <section aria-labelledby="home-workflows-heading">
        <div className="flex items-baseline justify-between gap-3 mb-3 px-0.5">
          <h2
            id="home-workflows-heading"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0A1124] dark:text-white"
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
              <SurfaceCard key={col.id} variant="solid" className="p-5 space-y-3">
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

      {/* 7. Quick Copy & Download Kits Strip */}
      <section aria-labelledby="home-kits-heading">
        <div className="flex items-baseline justify-between gap-3 mb-3 px-0.5">
          <h2
            id="home-kits-heading"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0A1124] dark:text-white"
          >
            Ready-to-Use Templates &amp; Checklists
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('resources')}
            className="min-h-[40px] sm:min-h-[32px] px-1 text-xs font-semibold uv-accent-text hover:underline underline-offset-4 cursor-pointer"
          >
            Resources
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
                    className="min-h-[40px] sm:min-h-[36px] px-3 rounded-full surface-subtle surface-interactive text-xs font-semibold text-[#0A1124] dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>.md</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickCopy(entry)}
                    aria-label={`Copy ${entry.title}`}
                    className="min-h-[40px] sm:min-h-[36px] px-3.5 rounded-full glass-tinted text-xs font-semibold text-[#1D4ED8] dark:text-cyan-200 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer active:scale-[0.97] transition-transform"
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
