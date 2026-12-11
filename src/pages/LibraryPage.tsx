import {
  ArrowRight,
  Bookmark,
  Clock,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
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
import type { ContentEntry, CoreSpaceId } from '../types/platform';

type LibraryTab = 'saved' | 'collections' | 'history' | 'tools' | 'resources';
type SavedSort = 'saved-order' | 'alpha' | 'space';

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(timestamp).toLocaleDateString();
}

export default function LibraryPage() {
  const navigate = useNavigate();
  const {
    savedIds,
    collections,
    history,
    storageError,
    removeSaved,
    createCollection,
    deleteCollection,
    clearHistory,
  } = useLibrary();

  const [activeTab, setActiveTab] = useState<LibraryTab>('saved');
  const [searchTerm, setSearchTerm] = useState('');
  const [spaceFilter, setSpaceFilter] = useState<'all' | CoreSpaceId>('all');
  const [sortBy, setSortBy] = useState<SavedSort>('saved-order');

  // New collection form state
  const [newColName, setNewColName] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [confirmDeleteColId, setConfirmDeleteColId] = useState<string | null>(null);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);

  const newCollectionInputRef = useRef<HTMLInputElement | null>(null);

  const jumpToCreateCollection = useCallback(() => {
    setActiveTab('collections');
    window.requestAnimationFrame(() => {
      newCollectionInputRef.current?.focus();
    });
  }, []);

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
            Your saved entries, custom collections, and reading history stored locally on this device.
          </p>
        </div>

        <Link
          to="/settings"
          className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline self-start sm:self-auto"
        >
          Manage local storage in Settings
        </Link>
      </div>

      {/* Honest Local-Only Notice */}
      <div className="rounded-[16px] surface-subtle px-4 py-3 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        <HardDrive className="w-4 h-4 text-[#2563EB] dark:text-cyan-300 shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <span className="font-semibold text-[#0A1124] dark:text-white">
            Stored locally in this browser.
          </span>{' '}
          Bookmarks, collections, and history stay private on your device and do not automatically synchronize across devices.
        </p>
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
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[42px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                active
                  ? 'bg-[#2563EB] text-white'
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
        <section aria-label="Saved items" className="space-y-4">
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

      {/* TAB 2: COLLECTIONS */}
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

                  <div className="pt-3 border-t border-slate-900/8 dark:border-white/8 flex items-center justify-between gap-2">
                    <Link
                      to={`/library/collections/${col.id}`}
                      className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 inline-flex items-center gap-1 hover:underline"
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
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteColId(col.id)}
                        className="min-h-[36px] px-2 rounded-lg text-xs text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </SurfaceCard>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: RECENTLY VIEWED / READING HISTORY */}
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

      {/* TAB 4: SAVED TOOLS */}
      {activeTab === 'tools' && (
        <section aria-label="Saved tools" className="space-y-3">
          {savedTools.length === 0 ? (
            <EmptyState
              title="No saved tools yet"
              description="Bookmark your frequently used UVORA utilities from the Tools Space to keep them one tap away."
              actionLabel="Open Tools Space"
              onAction={() => navigate('/spaces/tools')}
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

      {/* TAB 5: SAVED RESOURCES */}
      {activeTab === 'resources' && (
        <section aria-label="Saved resources" className="space-y-3">
          {savedResources.length === 0 ? (
            <EmptyState
              title="No saved resources yet"
              description="Save checklists, token specifications, or module templates from Resources to access them quickly here."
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
