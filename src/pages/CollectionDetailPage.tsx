import { ArrowLeft, ArrowRight, Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useLibrary } from '../app/providers/LibraryContext';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/StateDisplay';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { SECTION_VISUALS } from '../components/ui/UvoraBrand';
import {
  PLATFORM_ENTRIES,
  getEntryById,
  getEntryPath,
  getSectionById,
} from '../data/platformData';
import type { ContentEntry } from '../types/platform';

export default function CollectionDetailPage() {
  const { collectionId } = useParams<{ collectionId: string }>();
  const navigate = useNavigate();
  const {
    getCollectionById,
    renameCollection,
    deleteCollection,
    addToCollection,
    removeFromCollection,
  } = useLibrary();

  const collection = collectionId ? getCollectionById(collectionId) : undefined;

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(collection?.name ?? '');
  const [editDesc, setEditDesc] = useState(collection?.description ?? '');
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const items = useMemo<ContentEntry[]>(() => {
    if (!collection) return [];
    return collection.entryIds
      .map((id) => getEntryById(id))
      .filter((entry): entry is ContentEntry => Boolean(entry));
  }, [collection]);

  const availableToAdd = useMemo(() => {
    if (!collection) return [];
    const existing = new Set(collection.entryIds);
    return PLATFORM_ENTRIES.filter((entry) => !existing.has(entry.id));
  }, [collection]);

  if (!collection) {
    return (
      <div className="space-y-4">
        <Link
          to="/library"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Library</span>
        </Link>
        <EmptyState
          headingLevel="h1"
          title="Collection not found"
          description="This local collection may have been deleted or created in a different browser."
          actionLabel="Return to Library"
          onAction={() => navigate('/library')}
        />
      </div>
    );
  }

  const handleSaveEdit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!editName.trim()) return;
    renameCollection(collection.id, editName, editDesc);
    setIsEditing(false);
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Link
          to="/library"
          className="min-h-[42px] px-3.5 rounded-full glass-frosted glass-interactive inline-flex items-center gap-2 text-xs font-semibold text-[#0A1124] dark:text-slate-100"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Library</span>
        </Link>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowAddPicker((prev) => !prev)}
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showAddPicker ? 'Done Adding' : 'Add Entries'}</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setEditName(collection.name);
              setEditDesc(collection.description);
              setIsEditing((prev) => !prev);
            }}
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Rename</span>
          </Button>
          {confirmDelete ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  deleteCollection(collection.id);
                  navigate('/library');
                }}
                className="min-h-[38px] px-3 rounded-xl bg-red-600 text-white text-xs font-semibold cursor-pointer"
              >
                Confirm Delete
              </button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                Cancel
              </Button>
            </div>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Delete</span>
            </Button>
          )}
        </div>
      </div>

      {/* Collection Header / Inline Rename Form */}
      <SurfaceCard variant="solid" className="p-5 sm:p-6 space-y-3">
        {isEditing ? (
          <form onSubmit={handleSaveEdit} className="space-y-3">
            <div>
              <label htmlFor="uvora-edit-col-name" className="block text-xs font-semibold mb-1">
                Collection Name
              </label>
              <input
                id="uvora-edit-col-name"
                type="text"
                required
                maxLength={80}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full min-h-[42px] px-3.5 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-base sm:text-sm text-[#0A1124] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="uvora-edit-col-desc" className="block text-xs font-semibold mb-1">
                Description
              </label>
              <input
                id="uvora-edit-col-desc"
                type="text"
                maxLength={240}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full min-h-[42px] px-3.5 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-base sm:text-sm text-[#0A1124] dark:text-white"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button type="submit" variant="primary" size="sm">
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save Changes</span>
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setIsEditing(false)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <div>
            <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              Local Collection · {items.length} {items.length === 1 ? 'item' : 'items'}
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
              {collection.name}
            </h1>
            {collection.description && (
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {collection.description}
              </p>
            )}
          </div>
        )}
      </SurfaceCard>

      {/* Add Entries Panel */}
      {showAddPicker && (
        <SurfaceCard variant="solid" className="p-5 space-y-3">
          <h2 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
            Add Entries to “{collection.name}”
          </h2>
          {availableToAdd.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All catalog entries are already inside this collection.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[300px] overflow-y-auto pr-1">
              {availableToAdd.map((entry) => {
                const space = getSectionById(entry.spaceId);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => addToCollection(collection.id, entry.id)}
                    className="min-h-[52px] p-3 rounded-xl surface-subtle surface-interactive text-left flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0A1124] dark:text-white truncate">
                        {entry.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {space.title} · {entry.category}
                      </p>
                    </div>
                    <Plus className="w-4 h-4 text-[#2563EB] dark:text-cyan-300 shrink-0" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}
        </SurfaceCard>
      )}

      {/* Collection Entries */}
      {items.length === 0 ? (
        <EmptyState
          title="This collection is empty"
          description="Use Add Entries above or open any entry in UVORA and choose Collections to add it here."
          actionLabel="Add Entries"
          onAction={() => setShowAddPicker(true)}
        />
      ) : (
        <div className="space-y-2.5">
          {items.map((entry) => {
            const space = getSectionById(entry.spaceId);
            const visual = SECTION_VISUALS[entry.spaceId];
            return (
              <SurfaceCard key={entry.id} variant="solid" className="p-4 flex items-center justify-between gap-3">
                <Link to={getEntryPath(entry)} className="min-w-0 flex-1 group">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <span className={`font-semibold ${visual.accentText}`}>{space.title}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{entry.category}</span>
                  </p>
                  <h2 className="mt-1 font-display text-base font-bold text-[#0A1124] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-cyan-300">
                    {entry.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-1">
                    {entry.summary}
                  </p>
                </Link>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    to={getEntryPath(entry)}
                    aria-label={`Open ${entry.title}`}
                    className="min-h-[40px] min-w-[40px] rounded-xl surface-subtle flex items-center justify-center text-slate-500 hover:text-[#2563EB] dark:hover:text-cyan-300"
                  >
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeFromCollection(collection.id, entry.id)}
                    aria-label={`Remove ${entry.title} from ${collection.name}`}
                    className="min-h-[40px] min-w-[40px] rounded-xl surface-subtle flex items-center justify-center text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
