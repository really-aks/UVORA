import {
  ArrowRight,
  Bookmark,
  Check,
  Clock,
  FileCode2,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Pencil,
  Search,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { usePageContextualAction } from '../app/providers/ContextualActionContext';
import { useLibrary } from '../app/providers/LibraryContext';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/StateDisplay';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { SECTION_VISUALS } from '../components/ui/UvoraBrand';
import {
  PLATFORM_SECTIONS,
  getEntryById,
  getEntryPath,
  getSectionById,
} from '../data/platformData';
import { formatFileBytes } from '../lib/files/downloadHelper';
import { ACTIVE_FILE_STUDIO_PRODUCTS } from '../lib/files/core';
import {
  getDiscoverToolBySlug,
  getExplainerBySlug,
  getHowToGuideBySlug,
  getTechArticleBySlug,
} from '../data/knowledge';
import {
  type ReadingListItem,
  loadReadingList,
  subscribeReadingList,
  toggleReadingListItem,
} from '../lib/storage/readingListStorage';
import {
  type StudioPrefs,
  loadStudioPrefs,
  subscribeStudioPrefs,
} from '../lib/storage/studioPrefsStorage';
import { measureUvoraStorage } from '../lib/storage/settingsStorage';
import type { ContentEntry, CoreSpaceId } from '../types/platform';

type LibraryTab = 'saved' | 'files' | 'collections' | 'history' | 'tools' | 'resources';
type SavedSort = 'saved-order' | 'alpha' | 'space';

const VALID_TABS: readonly LibraryTab[] = [
  'saved',
  'files',
  'collections',
  'history',
  'tools',
  'resources',
];

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(timestamp).toLocaleDateString();
}

export default function LibraryPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    savedIds,
    collections,
    history,
    recentFiles,
    storageError,
    removeSaved,
    createCollection,
    renameCollection,
    deleteCollection,
    clearHistory,
    removeWorkspaceFile,
    clearWorkspaceFiles,
  } = useLibrary();

  const tabFromUrl = searchParams.get('tab') as LibraryTab | null;
  const initialTab: LibraryTab =
    tabFromUrl && VALID_TABS.includes(tabFromUrl) ? tabFromUrl : 'saved';

  const [activeTab, setActiveTab] = useState<LibraryTab>(initialTab);
  const [searchTerm, setSearchTerm] = useState('');
  const [fileSearchTerm, setFileSearchTerm] = useState('');
  const [spaceFilter, setSpaceFilter] = useState<'all' | CoreSpaceId>('all');
  const [sortBy, setSortBy] = useState<SavedSort>('saved-order');

  // New & inline-rename collection form state
  const [newColName, setNewColName] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [editingColId, setEditingColId] = useState<string | null>(null);
  const [editColName, setEditColName] = useState('');
  const [editColDesc, setEditColDesc] = useState('');
  const [confirmDeleteColId, setConfirmDeleteColId] = useState<string | null>(null);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [confirmClearFiles, setConfirmClearFiles] = useState(false);

  const [readingList, setReadingList] = useState<ReadingListItem[]>(() => loadReadingList());
  const [studioPrefs, setStudioPrefs] = useState<StudioPrefs>(() => loadStudioPrefs());
  const [discoverShortlistSlugs, setDiscoverShortlistSlugs] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem('uvora_discover_shortlist_v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string') : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const unsubReading = subscribeReadingList(setReadingList);
    const unsubStudio = subscribeStudioPrefs(setStudioPrefs);
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'uvora_discover_shortlist_v1' || e.key === null) {
        try {
          const raw = window.localStorage.getItem('uvora_discover_shortlist_v1');
          const parsed = raw ? JSON.parse(raw) : [];
          setDiscoverShortlistSlugs(
            Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string') : []
          );
        } catch {
          setDiscoverShortlistSlugs([]);
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      unsubReading();
      unsubStudio();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const pinnedStudioTools = useMemo(
    () =>
      studioPrefs.pinnedToolIds
        .map((id) => ACTIVE_FILE_STUDIO_PRODUCTS.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [studioPrefs.pinnedToolIds]
  );

  const shortlistTools = useMemo(
    () =>
      discoverShortlistSlugs
        .map((slug) => getDiscoverToolBySlug(slug))
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
    [discoverShortlistSlugs]
  );

  const resolvedReadingItems = useMemo(() => {
    return readingList
      .map((item) => {
        if (item.kind === 'how-to') {
          const g = getHowToGuideBySlug(item.slug);
          return g ? { ...item, title: g.title, to: `/how-to/${g.slug}`, label: 'How-To' } : null;
        }
        if (item.kind === 'tech') {
          const a = getTechArticleBySlug(item.slug);
          return a ? { ...item, title: a.headline, to: `/tech/${a.slug}`, label: 'Tech' } : null;
        }
        const e = getExplainerBySlug(item.slug);
        return e ? { ...item, title: e.title, to: `/explainers/${e.slug}`, label: 'Explainer' } : null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [readingList]);

  const storageSummary = useMemo(
    () => measureUvoraStorage(),
    [savedIds, collections, history, recentFiles, readingList, studioPrefs, discoverShortlistSlugs]
  );

  const newCollectionInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const param = searchParams.get('tab') as LibraryTab | null;
    if (param && VALID_TABS.includes(param) && param !== activeTab) {
      setActiveTab(param);
    }
  }, [searchParams, activeTab]);

  const handleSelectTab = useCallback(
    (tab: LibraryTab) => {
      setActiveTab(tab);
      const next = new URLSearchParams(searchParams);
      if (tab === 'saved') {
        next.delete('tab');
      } else {
        next.set('tab', tab);
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const jumpToCreateCollection = useCallback(() => {
    handleSelectTab('collections');
    window.requestAnimationFrame(() => {
      newCollectionInputRef.current?.focus();
    });
  }, [handleSelectTab]);

  usePageContextualAction({
    id: 'library-new-collection',
    icon: FolderPlus,
    label: 'Create a collection in Library',
    onAction: jumpToCreateCollection,
  });

  const savedEntries = useMemo<ContentEntry[]>(() => {
    return savedIds
      .map((id) => getEntryById(id))
      .filter((entry): entry is ContentEntry => Boolean(entry));
  }, [savedIds]);

  const savedTools = useMemo(
    () => savedEntries.filter((entry) => entry.spaceId === 'tools'),
    [savedEntries]
  );

  const savedResources = useMemo(
    () => savedEntries.filter((entry) => entry.spaceId === 'resources'),
    [savedEntries]
  );

  const filteredSaved = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const filtered = savedEntries.filter((entry) => {
      if (spaceFilter !== 'all' && entry.spaceId !== spaceFilter) return false;
      if (!q) return true;
      return `${entry.title} ${entry.summary} ${entry.category} ${entry.tags.join(' ')}`
        .toLowerCase()
        .includes(q);
    });

    if (sortBy === 'alpha') {
      return [...filtered].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === 'space') {
      return [...filtered].sort(
        (a, b) => a.spaceId.localeCompare(b.spaceId) || a.title.localeCompare(b.title)
      );
    }
    return filtered;
  }, [savedEntries, searchTerm, spaceFilter, sortBy]);

  const filteredFiles = useMemo(() => {
    const q = fileSearchTerm.trim().toLowerCase();
    if (!q) return recentFiles;
    return recentFiles.filter((file) =>
      `${file.fileName} ${file.extension} ${file.category} ${file.storageMode}`
        .toLowerCase()
        .includes(q)
    );
  }, [recentFiles, fileSearchTerm]);

  const savedSnapshotCount = useMemo(
    () => recentFiles.filter((file) => file.storageMode === 'saved-snapshot').length,
    [recentFiles]
  );

  const historyEntries = useMemo(() => {
    return history
      .map((record) => {
        const entry = getEntryById(record.entryId);
        return entry ? { record, entry } : null;
      })
      .filter((item): item is { record: (typeof history)[number]; entry: ContentEntry } =>
        Boolean(item)
      );
  }, [history]);

  const handleCreateCollection = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newColName.trim()) return;
    createCollection(newColName, newColDesc);
    setNewColName('');
    setNewColDesc('');
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
            Library
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Your saved entries, local workspace file snapshots, custom collections, and reading history on this device.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          <Link
            to="/spaces/tools/universal-file-workspace"
            className="text-xs font-semibold uv-accent-text hover:underline inline-flex items-center gap-1"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open File Studio</span>
          </Link>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
          <Link
            to="/settings/privacy"
            className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline"
          >
            Manage storage
          </Link>
        </div>
      </div>

      {/* Honest Local-Only Notice + Measured Storage Indicator */}
      <div className="rounded-[16px] surface-subtle px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        <div className="flex items-start gap-2.5">
          <HardDrive className="w-4 h-4 uv-accent-text shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <span className="font-semibold text-[#0A1124] dark:text-white">
              Stored locally in this browser.
            </span>{' '}
            Bookmarks, collections, reading history, and saved text file snapshots (up to 60 KB each) remain private on this device and never sync to external servers.
          </p>
        </div>
        {storageSummary.available && (
          <Link
            to="/settings/privacy"
            className="font-mono text-[11px] tabular-nums px-2.5 py-1 rounded-lg bg-white/80 dark:bg-[#090E1C] border border-slate-900/10 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-[#2563EB] shrink-0 self-start sm:self-center"
          >
            {formatFileBytes(storageSummary.totalBytes)} used
          </Link>
        )}
      </div>

      {storageError && (
        <p
          role="alert"
          className="rounded-[14px] p-3.5 border border-amber-500/30 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-200"
        >
          {storageError}
        </p>
      )}

      {/* Library Section Tabs */}
      <div
        role="tablist"
        aria-label="Library sections"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
      >
        {(
          [
            { id: 'saved', label: `Saved (${savedEntries.length})`, icon: Bookmark },
            { id: 'files', label: `Workspace Files (${recentFiles.length})`, icon: FileCode2 },
            { id: 'collections', label: `Collections (${collections.length})`, icon: FolderOpen },
            { id: 'history', label: `Recently Viewed (${historyEntries.length})`, icon: Clock },
            { id: 'tools', label: `Saved Tools (${savedTools.length})`, icon: Wrench },
            { id: 'resources', label: `Saved Resources (${savedResources.length})`, icon: Bookmark },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectTab(tab.id)}
              className={`min-h-[42px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                active
                  ? 'uv-accent-bg'
                  : 'surface-subtle text-slate-700 dark:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SAVED ITEMS */}
      {activeTab === 'saved' && (
        <section aria-label="Saved items" className="space-y-5">
          {(resolvedReadingItems.length > 0 || pinnedStudioTools.length > 0 || shortlistTools.length > 0) && (
            <div className="rounded-[16px] surface-flat p-4 sm:p-5 space-y-4">
              {resolvedReadingItems.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="uv-spec-label text-blue-600 dark:text-blue-300">
                      Reading List ({resolvedReadingItems.length})
                    </h2>
                  </div>
                  <div className="divide-y divide-[#0B1120]/8 dark:divide-white/8">
                    {resolvedReadingItems.map((item) => (
                      <div
                        key={`${item.kind}:${item.slug}`}
                        className="py-2 flex items-center justify-between gap-3 text-sm"
                      >
                        <Link
                          to={item.to}
                          className="min-w-0 flex-1 flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-300 transition-colors"
                        >
                          <span className="text-[10px] font-semibold uppercase tracking-[0.06em] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-300 shrink-0">
                            {item.label}
                          </span>
                          <span className="truncate font-medium text-[#0A1124] dark:text-white">
                            {item.title}
                          </span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleReadingListItem(item.kind, item.slug)}
                          aria-label={`Remove ${item.title} from reading list`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {pinnedStudioTools.length > 0 && (
                <div className={resolvedReadingItems.length > 0 ? 'pt-3 border-t border-[#0B1120]/8 dark:border-white/8 space-y-2' : 'space-y-2'}>
                  <h2 className="uv-spec-label text-amber-700 dark:text-amber-300">
                    Pinned File Studio Tools ({pinnedStudioTools.length})
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {pinnedStudioTools.map((tool) => (
                      <Link
                        key={tool.id}
                        to={tool.routePath}
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium bg-amber-500/10 border border-amber-500/25 text-[#0A1124] dark:text-white hover:border-amber-500/50 transition-colors"
                      >
                        <span>{tool.shortTitle}</span>
                        <ArrowRight className="w-3 h-3 opacity-70" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {shortlistTools.length > 0 && (
                <div className={resolvedReadingItems.length > 0 || pinnedStudioTools.length > 0 ? 'pt-3 border-t border-[#0B1120]/8 dark:border-white/8 space-y-2' : 'space-y-2'}>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="uv-spec-label text-[#B45309] dark:text-[#FBBF24]">
                      Discover Shortlist ({shortlistTools.length})
                    </h2>
                    <Link
                      to="/discover"
                      className="text-xs font-medium text-[#B45309] dark:text-[#FBBF24] hover:underline"
                    >
                      Open directory
                    </Link>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {shortlistTools.map((tool) => (
                      <Link
                        key={tool.slug}
                        to={`/discover/${tool.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium bg-white/55 dark:bg-white/[0.04] border border-[#0B1120]/10 dark:border-white/10 text-[#0A1124] dark:text-white hover:border-[#B45309]/45 dark:hover:border-[#FBBF24]/45 transition-colors"
                      >
                        <span>{tool.name}</span>
                        <ArrowRight className="w-3 h-3 opacity-70" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {savedEntries.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-6 relative">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search saved items…"
                  aria-label="Search saved items"
                  className="w-full min-h-[42px] pl-10 pr-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
                />
              </div>

              <div className="sm:col-span-3">
                <select
                  aria-label="Filter saved items by Space"
                  value={spaceFilter}
                  onChange={(e) => setSpaceFilter(e.target.value as 'all' | CoreSpaceId)}
                  className="w-full min-h-[42px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-xs font-medium text-[#0A1124] dark:text-white"
                >
                  <option value="all" className="bg-white dark:bg-[#0D1324]">All Spaces</option>
                  {PLATFORM_SECTIONS.map((s) => (
                    <option key={s.id} value={s.id} className="bg-white dark:bg-[#0D1324]">
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <select
                  aria-label="Sort saved items"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SavedSort)}
                  className="w-full min-h-[42px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-xs font-medium text-[#0A1124] dark:text-white"
                >
                  <option value="saved-order" className="bg-white dark:bg-[#0D1324]">Recently Saved</option>
                  <option value="alpha" className="bg-white dark:bg-[#0D1324]">Alphabetical (A–Z)</option>
                  <option value="space" className="bg-white dark:bg-[#0D1324]">Group by Space</option>
                </select>
              </div>
            </div>
          )}

          {savedEntries.length === 0 ? (
            <EmptyState
              title="No saved items yet"
              description="Open any tool, lesson, answer, or resource and tap Save to bookmark it here for instant return."
              actionLabel="Browse Discover"
              onAction={() => {
                navigate('/discover');
              }}
            />
          ) : filteredSaved.length === 0 ? (
            <EmptyState
              title="No matching saved items"
              description="Clear your search text or Space filter to see all saved bookmarks."
              actionLabel="Reset Filters"
              onAction={() => {
                setSearchTerm('');
                setSpaceFilter('all');
              }}
            />
          ) : (
            <div className="space-y-2.5">
              {filteredSaved.map((entry) => {
                const space = getSectionById(entry.spaceId);
                const visual = SECTION_VISUALS[entry.spaceId];
                return (
                  <SurfaceCard
                    key={entry.id}
                    variant="solid"
                    className="p-4 flex items-center justify-between gap-3"
                  >
                    <Link
                      to={getEntryPath(entry)}
                      className="min-w-0 flex-1 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-lg"
                    >
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <span className={`font-semibold ${visual.accentText}`}>{space.title}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{entry.category}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{entry.readingTime}</span>
                      </p>
                      <h2 className="mt-1 font-display text-base font-bold text-[#0A1124] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 transition-colors">
                        {entry.title}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-1">
                        {entry.summary}
                      </p>
                    </Link>

                    <button
                      type="button"
                      onClick={() => removeSaved(entry.id)}
                      aria-label={`Remove ${entry.title} from saved items`}
                      className="min-h-[44px] min-w-[44px] rounded-xl surface-subtle hover:text-red-600 dark:hover:text-red-400 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </SurfaceCard>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: WORKSPACE FILES */}
      {activeTab === 'files' && (
        <section aria-label="Workspace files" className="space-y-4">
          <SurfaceCard variant="solid" className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#0A1124] dark:text-white">
                Local File Workspace History &amp; Saved Text Snapshots
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {recentFiles.length === 0
                  ? 'Upload documents, PDFs, spreadsheets, images, or code in Universal File Workspace to inspect, edit, and save text snapshots here.'
                  : `${recentFiles.length} recent file ${recentFiles.length === 1 ? 'record' : 'records'} (${savedSnapshotCount} reopenable text ${savedSnapshotCount === 1 ? 'snapshot' : 'snapshots'}). Binary PDFs, Office files, and images remain in temporary RAM only.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/spaces/tools/universal-file-workspace')}
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open File Studio</span>
              </Button>
              {recentFiles.length > 0 &&
                (confirmClearFiles ? (
                  <>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        clearWorkspaceFiles();
                        setConfirmClearFiles(false);
                      }}
                    >
                      Confirm Clear
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmClearFiles(false)}
                    >
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmClearFiles(true)}
                  >
                    Clear All
                  </Button>
                ))}
            </div>
          </SurfaceCard>

          {recentFiles.length > 0 && (
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={fileSearchTerm}
                onChange={(e) => setFileSearchTerm(e.target.value)}
                placeholder="Filter workspace files by filename, format, or storage mode…"
                aria-label="Filter workspace files"
                className="w-full min-h-[42px] pl-10 pr-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              />
            </div>
          )}

          {recentFiles.length === 0 ? (
            <EmptyState
              title="No workspace files recorded yet"
              description="Open Universal File Workspace to inspect PDFs, spreadsheets, images, Office documents, or save editable text snapshots locally."
              actionLabel="Launch File Workspace"
              onAction={() => navigate('/spaces/tools/universal-file-workspace')}
            />
          ) : filteredFiles.length === 0 ? (
            <EmptyState
              title="No matching workspace files"
              description="Clear your filter text to view all recorded files and snapshots."
              actionLabel="Clear Filter"
              onAction={() => setFileSearchTerm('')}
            />
          ) : (
            <div className="space-y-2.5">
              {filteredFiles.map((file) => {
                const isSnapshot =
                  file.storageMode === 'saved-snapshot' && typeof file.snapshotText === 'string';
                const targetUrl = isSnapshot
                  ? `/spaces/tools/universal-file-workspace?snapshot=${encodeURIComponent(file.id)}`
                  : '/spaces/tools/universal-file-workspace';
                return (
                  <SurfaceCard
                    key={file.id}
                    variant="solid"
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md surface-subtle text-[#0A1124] dark:text-white">
                          {file.extension || 'FILE'}
                        </span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {formatFileBytes(file.sizeBytes)}
                        </span>
                        <span className="text-slate-400" aria-hidden="true">·</span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {formatRelativeTime(file.editedAt)}
                        </span>
                        <span className="text-slate-400" aria-hidden="true">·</span>
                        <span
                          className={
                            isSnapshot
                              ? 'font-semibold text-emerald-700 dark:text-emerald-300'
                              : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {isSnapshot ? 'Saved Snapshot (Reopenable)' : 'Session Metadata Only'}
                        </span>
                      </div>
                      <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white truncate">
                        {file.fileName}
                      </h2>
                      {file.snapshotText && (
                        <p className="text-xs font-mono text-slate-600 dark:text-slate-300 line-clamp-1">
                          {file.snapshotText.replace(/\s+/g, ' ').trim().slice(0, 140)}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        to={targetUrl}
                        className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                          isSnapshot
                            ? 'uv-accent-bg'
                            : 'surface-subtle text-slate-700 dark:text-slate-200 hover:text-[#0A1124] dark:hover:text-white'
                        }`}
                      >
                        <span>{isSnapshot ? 'Reopen Snapshot' : 'Open File Studio'}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeWorkspaceFile(file.id)}
                        aria-label={`Remove ${file.fileName} from Workspace Files`}
                        className="min-h-[40px] min-w-[40px] rounded-xl surface-subtle hover:text-red-600 dark:hover:text-red-400 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </SurfaceCard>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: COLLECTIONS */}
      {activeTab === 'collections' && (
        <section aria-label="Local collections" className="space-y-5">
          <SurfaceCard variant="solid" className="p-5">
            <form onSubmit={handleCreateCollection} className="space-y-3">
              <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
                Create a Collection
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-5">
                  <label htmlFor="uvora-new-col-name" className="sr-only">
                    Collection name
                  </label>
                  <input
                    ref={newCollectionInputRef}
                    id="uvora-new-col-name"
                    type="text"
                    required
                    maxLength={80}
                    value={newColName}
                    onChange={(e) => setNewColName(e.target.value)}
                    placeholder="Collection name (e.g. Daily Dev Kit)"
                    className="w-full min-h-[42px] px-3.5 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label htmlFor="uvora-new-col-desc" className="sr-only">
                    Optional description
                  </label>
                  <input
                    id="uvora-new-col-desc"
                    type="text"
                    maxLength={240}
                    value={newColDesc}
                    onChange={(e) => setNewColDesc(e.target.value)}
                    placeholder="Optional short description…"
                    className="w-full min-h-[42px] px-3.5 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    className="w-full min-h-[42px]"
                    disabled={!newColName.trim()}
                  >
                    Create
                  </Button>
                </div>
              </div>
            </form>
          </SurfaceCard>

          {collections.length === 0 ? (
            <EmptyState
              title="No collections created yet"
              description="Group tools, guides, and copyable templates into custom local lists for study sessions or project workflows."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {collections.map((col) => (
                <SurfaceCard key={col.id} variant="solid" className="p-5 flex flex-col justify-between gap-4">
                  {editingColId === col.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!editColName.trim()) return;
                        renameCollection(col.id, editColName, editColDesc);
                        setEditingColId(null);
                      }}
                      className="space-y-2.5"
                    >
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={editColName}
                        onChange={(e) => setEditColName(e.target.value)}
                        aria-label="Rename collection"
                        className="w-full min-h-[38px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-sm text-[#0A1124] dark:text-white"
                      />
                      <input
                        type="text"
                        maxLength={240}
                        value={editColDesc}
                        onChange={(e) => setEditColDesc(e.target.value)}
                        placeholder="Optional description…"
                        aria-label="Edit collection description"
                        className="w-full min-h-[36px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-xs text-[#0A1124] dark:text-white"
                      />
                      <div className="flex items-center gap-2">
                        <Button type="submit" variant="primary" size="sm">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Save</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingColId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/library/collections/${col.id}`}
                          className="font-display text-base font-bold text-[#0A1124] dark:text-white hover:text-[#2563EB] dark:hover:text-cyan-300 transition-colors"
                        >
                          {col.name}
                        </Link>
                        <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                          {col.entryIds.length} {col.entryIds.length === 1 ? 'item' : 'items'}
                        </span>
                      </div>
                      {col.description && (
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {col.description}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-900/8 dark:border-white/8 flex items-center justify-between gap-2">
                    <Link
                      to={`/library/collections/${col.id}`}
                      className="text-xs font-semibold uv-accent-text inline-flex items-center gap-1 hover:underline"
                    >
                      <span>Open Collection</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>

                    {confirmDeleteColId === col.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            deleteCollection(col.id);
                            setConfirmDeleteColId(null);
                          }}
                          className="min-h-[34px] px-2.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteColId(null)}
                          className="min-h-[34px] px-2 rounded-lg surface-subtle text-xs cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingColId(col.id);
                            setEditColName(col.name);
                            setEditColDesc(col.description);
                          }}
                          aria-label={`Rename ${col.name}`}
                          className="min-h-[34px] px-2 rounded-lg text-xs text-slate-500 hover:text-[#0A1124] dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" aria-hidden="true" />
                          <span>Rename</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteColId(col.id)}
                          className="min-h-[34px] px-2 rounded-lg text-xs text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </SurfaceCard>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: RECENTLY VIEWED / READING HISTORY */}
      {activeTab === 'history' && (
        <section aria-label="Recently viewed entries" className="space-y-4">
          {historyEntries.length > 0 && (
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Automatically records entries you open in UVORA (deduplicated locally).
              </p>
              {confirmClearHistory ? (
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      clearHistory();
                      setConfirmClearHistory(false);
                    }}
                  >
                    Confirm Clear History
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmClearHistory(false)}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmClearHistory(true)}
                >
                  Clear History
                </Button>
              )}
            </div>
          )}

          {historyEntries.length === 0 ? (
            <EmptyState
              title="No reading history yet"
              description="Entries and tools you open will appear here automatically so you can pick up right where you left off."
              actionLabel="Browse Discover"
              onAction={() => navigate('/discover')}
            />
          ) : (
            <div className="space-y-2.5">
              {historyEntries.map(({ record, entry }) => {
                const space = getSectionById(entry.spaceId);
                const visual = SECTION_VISUALS[entry.spaceId];
                return (
                  <SurfaceCard key={entry.id} variant="solid" interactive className="p-0 overflow-hidden">
                    <Link
                      to={getEntryPath(entry)}
                      className="p-4 flex items-center justify-between gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] rounded-[22px]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          <span className={`font-semibold ${visual.accentText}`}>{space.title}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>Viewed {formatRelativeTime(record.viewedAt)}</span>
                          {record.viewCount > 1 && (
                            <>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span className="tabular-nums">{record.viewCount} visits</span>
                            </>
                          )}
                        </p>
                        <h2 className="mt-1 font-display text-base font-bold text-[#0A1124] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 transition-colors">
                          {entry.title}
                        </h2>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 shrink-0 transition-colors" aria-hidden="true" />
                    </Link>
                  </SurfaceCard>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 5: SAVED TOOLS */}
      {activeTab === 'tools' && (
        <section aria-label="Saved tools" className="space-y-3">
          {savedTools.length === 0 ? (
            <EmptyState
              title="No saved tools yet"
              description="Bookmark your frequently used UVORA tools from File & Document Studio to keep them one tap away."
              actionLabel="Browse Studio Tools"
              onAction={() => navigate('/files/tools')}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {savedTools.map((tool) => (
                <SurfaceCard key={tool.id} variant="solid" interactive className="p-0 overflow-hidden">
                  <Link
                    to={getEntryPath(tool)}
                    className="p-4 flex items-center justify-between gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] rounded-[22px]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-500 dark:text-slate-400">{tool.category}</p>
                      <h2 className="mt-0.5 font-display text-base font-bold text-[#0A1124] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 transition-colors">
                        {tool.title}
                      </h2>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 shrink-0 transition-colors" aria-hidden="true" />
                  </Link>
                </SurfaceCard>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 6: SAVED RESOURCES */}
      {activeTab === 'resources' && (
        <section aria-label="Saved resources" className="space-y-3">
          {savedResources.length === 0 ? (
            <EmptyState
              title="No saved resources yet"
              description="Save checklists, workflow templates, or reference kits from Resources to access them quickly here."
              actionLabel="Open Resources Space"
              onAction={() => navigate('/spaces/resources')}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {savedResources.map((res) => (
                <SurfaceCard key={res.id} variant="solid" interactive className="p-0 overflow-hidden">
                  <Link
                    to={getEntryPath(res)}
                    className="p-4 flex items-center justify-between gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6] rounded-[22px]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-500 dark:text-slate-400">{res.category}</p>
                      <h2 className="mt-0.5 font-display text-base font-bold text-[#0A1124] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 transition-colors">
                        {res.title}
                      </h2>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#2563EB] dark:group-hover:text-cyan-300 shrink-0 transition-colors" aria-hidden="true" />
                  </Link>
                </SurfaceCard>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
