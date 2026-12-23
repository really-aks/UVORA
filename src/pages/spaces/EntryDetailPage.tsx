import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Download,
  FolderPlus,
  LayoutGrid,
  Link2,
  Maximize2,
  Minimize2,
  ShieldCheck,
} from 'lucide-react';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { usePageContextualAction } from '../../app/providers/ContextualActionContext';
import { useLibrary } from '../../app/providers/LibraryContext';
import { Button } from '../../components/ui/Button';
import { LoadingState } from '../../components/ui/StateDisplay';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import { SECTION_VISUALS } from '../../components/ui/UvoraBrand';
import {
  getEntriesBySection,
  getEntryBySpaceAndSlug,
  getEntryPath,
  getRelatedEntries,
  getSectionById,
  getSpacePath,
  isValidSpaceId,
} from '../../data/platformData';
import { getToolCatalogMeta } from '../../features/tools/toolCatalogMeta';
import { getRegisteredTool } from '../../features/tools/toolRegistry';
import { buildShareUrl, copyTextSafely } from '../../lib/clipboard';
import { buildExportFilename, triggerTextDownload } from '../../lib/files/downloadHelper';
import NotFoundPage from '../NotFoundPage';

export default function EntryDetailPage() {
  const { spaceId, slug } = useParams<{ spaceId: string; slug: string }>();
  const {
    isSaved,
    toggleSaved,
    collections,
    addToCollection,
    removeFromCollection,
    createCollection,
    recordEntryView,
    isLessonCompleted,
    toggleLessonCompleted,
  } = useLibrary();

  const [copiedTemplate, setCopiedTemplate] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [copiedLink, setCopiedLink] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [showCollectionsPicker, setShowCollectionsPicker] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [focusCanvas, setFocusCanvas] = useState(false);

  const entry =
    isValidSpaceId(spaceId) && slug
      ? getEntryBySpaceAndSlug(spaceId, slug)
      : undefined;

  const isValidEntry = Boolean(entry && isValidSpaceId(spaceId) && entry.spaceId === spaceId);
  const entryId = entry?.id ?? '';
  const saved = entryId ? isSaved(entryId) : false;
  const lessonCompleted = entryId ? isLessonCompleted(entryId) : false;

  const allToolEntries = useMemo(() => getEntriesBySection('tools'), []);

  useEffect(() => {
    setCopiedTemplate('idle');
    setCopiedLink('idle');
    setShowCollectionsPicker(false);
    setNewCollectionName('');
  }, [entryId]);

  // Record meaningful entry view in local reading history
  useEffect(() => {
    if (isValidEntry && entryId) {
      recordEntryView(entryId);
    }
  }, [isValidEntry, entryId, recordEntryView]);

  const handleToggleSave = useCallback(() => {
    if (!entryId) return;
    toggleSaved(entryId);
  }, [entryId, toggleSaved]);

  const handleCopyShareLink = useCallback(async () => {
    const shareUrl = buildShareUrl();
    const res = await copyTextSafely(shareUrl);
    if (res.ok) {
      setCopiedLink('copied');
      window.setTimeout(() => setCopiedLink('idle'), 2000);
    } else {
      setCopiedLink('failed');
    }
  }, []);

  // Compressed dock contextual action: live Bookmark toggle synced with Library
  usePageContextualAction(
    isValidEntry
      ? {
          id: saved ? 'entry-saved' : 'entry-save',
          icon: saved ? BookmarkCheck : Bookmark,
          label: saved ? 'Remove from Library' : 'Save to Library',
          onAction: handleToggleSave,
          isActive: saved,
          ariaPressed: saved,
          tone: saved ? 'accent' : 'default',
        }
      : null
  );

  if (!entry || !isValidSpaceId(spaceId) || entry.spaceId !== spaceId) {
    return <NotFoundPage />;
  }

  const section = getSectionById(entry.spaceId);
  const visual = SECTION_VISUALS[entry.spaceId];
  const SectionIcon = visual.icon;
  const related = getRelatedEntries(entry, 3);
  const isPlanned = entry.availabilityStatus === 'planned';
  const registeredTool =
    entry.contentType === 'tool' ? getRegisteredTool(entry.id) : undefined;
  const LiveToolComponent = registeredTool?.component;
  const toolMeta = LiveToolComponent ? getToolCatalogMeta(entry.id) : null;
  const ToolIcon = toolMeta?.icon ?? SectionIcon;

  // For tool pages, show sibling tools in the same category first, then adjacent popular tools
  const switcherTools = LiveToolComponent
    ? (() => {
        const sameCategory = allToolEntries.filter((t) => t.category === entry.category);
        if (sameCategory.length >= 4) return sameCategory;
        const extras = allToolEntries
          .filter((t) => t.category !== entry.category)
          .slice(0, Math.max(0, 5 - sameCategory.length));
        return [...sameCategory, ...extras];
      })()
    : [];

  const handleCopyTemplate = async () => {
    if (!entry.copyableTemplate) return;
    const res = await copyTextSafely(entry.copyableTemplate);
    if (res.ok) {
      setCopiedTemplate('copied');
      window.setTimeout(() => setCopiedTemplate('idle'), 2000);
    } else {
      setCopiedTemplate('failed');
    }
  };

  const handleQuickCreateCollection = () => {
    const trimmed = newCollectionName.trim();
    if (!trimmed) return;
    const created = createCollection(trimmed);
    if (created) {
      addToCollection(created.id, entry.id);
      setNewCollectionName('');
    }
  };

  const entryDetailsCard = (
    <SurfaceCard variant="solid" className="p-5 space-y-3">
      <h2 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
        Entry Details
      </h2>
      <dl className="space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-slate-500 dark:text-slate-400">Space</dt>
          <dd className="font-semibold text-[#0A1124] dark:text-white">
            {section.title}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-slate-500 dark:text-slate-400">Category</dt>
          <dd className="font-medium text-slate-700 dark:text-slate-200">
            {entry.category}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-slate-500 dark:text-slate-400">Status</dt>
          <dd className="font-medium text-slate-700 dark:text-slate-200">
            {entry.updatedLabel}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-slate-500 dark:text-slate-400">Library</dt>
          <dd className="font-medium text-slate-700 dark:text-slate-200">
            {saved ? 'Saved locally' : 'Not saved'}
          </dd>
        </div>
        {entry.tags.length > 0 && (
          <div className="pt-2 border-t border-slate-900/8 dark:border-white/8">
            <dt className="text-slate-500 dark:text-slate-400 mb-1.5">Tags</dt>
            <dd className="flex flex-wrap gap-1.5">
              {entry.tags.map((tag) => (
                <Link
                  key={tag}
                  to={`/search?q=${encodeURIComponent(tag)}`}
                  className="px-2 py-0.5 rounded-md surface-subtle hover:text-[#2563EB] dark:hover:text-cyan-300 font-mono text-[11px] text-slate-600 dark:text-slate-300 transition-colors"
                >
                  #{tag}
                </Link>
              ))}
            </dd>
          </div>
        )}
      </dl>
    </SurfaceCard>
  );

  const relatedCard =
    related.length > 0 ? (
      <SurfaceCard variant="solid" className="p-5 space-y-3">
        <h2 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
          Related in UVORA
        </h2>
        <div className="space-y-2">
          {related.map((item) => {
            const relSpace = getSectionById(item.spaceId);
            return (
              <Link
                key={item.id}
                to={getEntryPath(item)}
                className="block p-3 rounded-[14px] surface-subtle surface-interactive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0A1124] dark:text-white line-clamp-2">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {relSpace.title} · {item.category}
                    </p>
                  </div>
                  <ArrowRight
                    className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </SurfaceCard>
    ) : null;

  return (
    <div className="w-full space-y-5">
      {/* Top Action Strip: Back + Focus Canvas (for tools) + Bookmark + Collections + Copy Link */}
      <div className="flex items-center justify-between gap-2.5 flex-wrap">
        <Link
          to={getSpacePath(entry.spaceId)}
          className="min-h-[44px] sm:min-h-[38px] px-3.5 rounded-full glass-frosted glass-interactive inline-flex items-center gap-2 text-xs font-semibold text-[#0A1124] dark:text-slate-100 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to {section.title}</span>
        </Link>

        <div className="flex items-center gap-2 flex-wrap">
          {LiveToolComponent && (
            <Button
              variant={focusCanvas ? 'tinted' : 'secondary'}
              size="sm"
              className="rounded-full"
              aria-pressed={focusCanvas}
              onClick={() => setFocusCanvas((prev) => !prev)}
            >
              {focusCanvas ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Show Guide</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Focus Canvas</span>
                </>
              )}
            </Button>
          )}

          <Button
            variant={saved ? 'tinted' : 'secondary'}
            size="sm"
            className="rounded-full"
            aria-pressed={saved}
            onClick={handleToggleSave}
          >
            {saved ? (
              <>
                <BookmarkCheck className="w-3.5 h-3.5 text-[#2563EB] dark:text-cyan-300" aria-hidden="true" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save</span>
              </>
            )}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            className="rounded-full"
            aria-expanded={showCollectionsPicker}
            onClick={() => setShowCollectionsPicker((prev) => !prev)}
          >
            <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Collections</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            className="rounded-full"
            onClick={handleCopyShareLink}
          >
            {copiedLink === 'copied' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Link Copied</span>
              </>
            ) : (
              <>
                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Link</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Quick Tool Switcher Strip (Tool Studio Pages Only) */}
      {LiveToolComponent && !focusCanvas && switcherTools.length > 0 && (
        <nav
          aria-label="Quick tool switcher"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          {switcherTools.map((toolItem) => {
            const active = toolItem.id === entry.id;
            const itemMeta = getToolCatalogMeta(toolItem.id);
            const ItemIcon = itemMeta.icon;
            return (
              <Link
                key={toolItem.id}
                to={getEntryPath(toolItem)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                  active
                    ? 'uv-accent-bg'
                    : 'surface-subtle text-slate-700 dark:text-slate-200 hover:text-[#0A1124] dark:hover:text-white'
                }`}
              >
                <ItemIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{toolItem.title}</span>
              </Link>
            );
          })}
          <Link
            to="/files/tools"
            className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 text-slate-600 dark:text-slate-300 hover:text-[var(--uvora-accent)] transition-colors"
          >
            <LayoutGrid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>All {allToolEntries.length} Tools</span>
          </Link>
        </nav>
      )}

      {/* Manual Share URL fallback if clipboard is blocked */}
      {copiedLink === 'failed' && (
        <div
          role="status"
          className="rounded-[16px] surface-subtle px-4 py-3 text-xs text-slate-700 dark:text-slate-200 flex flex-col sm:flex-row sm:items-center gap-2"
        >
          <span className="font-semibold shrink-0">Clipboard blocked — copy manually:</span>
          <input
            type="text"
            readOnly
            value={buildShareUrl()}
            onFocus={(e) => e.currentTarget.select()}
            aria-label="Share URL"
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0A1020] font-mono text-base sm:text-xs border border-slate-900/12 dark:border-white/12"
          />
        </div>
      )}

      {/* Inline Add-to-Collection Drawer */}
      {showCollectionsPicker && (
        <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
              Add to Local Collections
            </h2>
            <Link
              to="/library"
              className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 hover:underline"
            >
              Open Library
            </Link>
          </div>

          {collections.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {collections.map((col) => {
                const included = col.entryIds.includes(entry.id);
                return (
                  <button
                    key={col.id}
                    type="button"
                    aria-pressed={included}
                    onClick={() =>
                      included
                        ? removeFromCollection(col.id, entry.id)
                        : addToCollection(col.id, entry.id)
                    }
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      included
                        ? 'bg-[#2563EB] text-white'
                        : 'surface-subtle text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {included && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{col.name}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No collections yet. Create one below to organize this entry locally.
            </p>
          )}

          <div className="flex items-center gap-2 pt-1">
            <label htmlFor="uvora-quick-col-name" className="sr-only">
              New collection name
            </label>
            <input
              id="uvora-quick-col-name"
              type="text"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleQuickCreateCollection();
              }}
              placeholder="New collection name…"
              className="flex-1 min-h-[40px] px-3 rounded-xl surface-subtle border border-slate-900/12 dark:border-white/12 text-base sm:text-sm text-[#0A1124] dark:text-white"
            />
            <Button
              variant="primary"
              size="sm"
              onClick={handleQuickCreateCollection}
              disabled={!newCollectionName.trim()}
            >
              Create & Add
            </Button>
          </div>
        </SurfaceCard>
      )}

      {/* PRO STUDIO STAGE LAYOUT FOR INTERACTIVE TOOLS (Full 12-Column Canvas) */}
      {LiveToolComponent ? (
        <div className="space-y-6">
          <SurfaceCard
            variant="solid"
            accentEdge={visual.edge}
            className="p-4 sm:p-6 lg:p-7 space-y-5"
          >
            {/* Compact Studio Header */}
            <header className="pb-4 border-b border-slate-900/8 dark:border-white/10">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex items-start gap-3.5 min-w-0">
                  <span
                    className={`w-11 h-11 rounded-[14px] border inline-flex items-center justify-center shrink-0 mt-0.5 ${
                      toolMeta?.iconBg ?? visual.iconBg
                    }`}
                  >
                    <ToolIcon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap text-xs text-slate-600 dark:text-slate-400">
                      <Link
                        to={getSpacePath(entry.spaceId)}
                        className={`font-semibold hover:underline ${visual.accentText}`}
                      >
                        {section.title}
                      </Link>
                      <span aria-hidden="true">·</span>
                      <span>{entry.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Runs locally</span>
                      </span>
                    </div>
                    <h1 className="mt-1 font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0A1124] dark:text-white leading-tight break-words [overflow-wrap:anywhere]">
                      {entry.title}
                    </h1>
                    {!focusCanvas && (
                      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-[76ch]">
                        {entry.summary}
                      </p>
                    )}
                    {toolMeta && !focusCanvas && (
                      <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                        {toolMeta.capabilities.join(' · ')}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </header>

            {/* Full-Width Interactive Tool Stage */}
            <section aria-label={`${entry.title} workspace`} className="w-full">
              <Suspense
                fallback={<LoadingState count={2} compact label={`Loading ${entry.title}…`} />}
              >
                <LiveToolComponent />
              </Suspense>
            </section>
          </SurfaceCard>

          {/* Balanced Below-the-Fold Reference Deck (Hidden in Focus Canvas) */}
          {!focusCanvas && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <SurfaceCard variant="solid" className="lg:col-span-7 p-5 sm:p-6 space-y-5">
                <div className="space-y-3 text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed max-w-[68ch]">
                  <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
                    About This Tool
                  </h2>
                  {entry.body.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>

                <section className="pt-4 border-t border-slate-900/8 dark:border-white/10">
                  <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white mb-3">
                    Key Capabilities
                  </h2>
                  <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {entry.keyPoints.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span
                          className={`font-mono text-xs mt-0.5 tabular-nums shrink-0 ${visual.accentText}`}
                          aria-hidden="true"
                        >
                          0{idx + 1}.
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </SurfaceCard>

              <aside className="lg:col-span-5 space-y-4">
                {entryDetailsCard}
                {relatedCard}
              </aside>
            </div>
          )}
        </div>
      ) : (
        /* STANDARD EDITORIAL READING LAYOUT FOR NON-TOOL ENTRIES */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <article className="lg:col-span-8">
            <SurfaceCard
              variant="solid"
              accentEdge={visual.edge}
              className="p-5 sm:p-8 space-y-6"
            >
              {/* Header */}
              <header className="pb-5 border-b border-slate-900/8 dark:border-white/10">
                <div className="flex items-center gap-2.5 flex-wrap text-xs text-slate-600 dark:text-slate-400">
                  <span
                    className={`w-8 h-8 rounded-[10px] border inline-flex items-center justify-center shrink-0 ${visual.iconBg}`}
                  >
                    <SectionIcon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <Link
                    to={getSpacePath(entry.spaceId)}
                    className={`font-semibold hover:underline ${visual.accentText}`}
                  >
                    {section.title}
                  </Link>
                  <span aria-hidden="true">·</span>
                  <span>{entry.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{entry.readingTime}</span>
                </div>

                <h1 className="mt-3 font-display text-[1.375rem] sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white leading-[1.2] text-balance break-words [overflow-wrap:anywhere]">
                  {entry.title}
                </h1>

                <p className="mt-2.5 text-[15px] sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed max-w-[66ch]">
                  {entry.summary}
                </p>

                {/* Lesson completion toggle for Education entries */}
                {entry.contentType === 'lesson' && (
                  <div className="mt-4">
                    <button
                      type="button"
                      aria-pressed={lessonCompleted}
                      onClick={() => toggleLessonCompleted(entry.id)}
                      className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                        lessonCompleted
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25'
                          : 'surface-subtle surface-interactive text-[#0A1124] dark:text-slate-100'
                      }`}
                    >
                      {lessonCompleted ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          <span>Completed (saved locally)</span>
                        </>
                      ) : (
                        <>
                          <Circle className="w-4 h-4" aria-hidden="true" />
                          <span>Mark lesson as completed</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </header>

              {/* Honest Availability Notice */}
              <div className="rounded-[16px] surface-subtle px-4 py-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                <span className="font-semibold text-[#0A1124] dark:text-white">
                  {entry.availability}
                </span>
                <span className="mx-1.5 text-slate-400 dark:text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span>
                  {isPlanned
                    ? 'This entry documents a planned feature specification rather than an unfinished stub.'
                    : `${entry.updatedLabel}. Ready to read and reference in UVORA.`}
                </span>
              </div>

              {/* Direct Answer Callout for Answers entries */}
              {entry.contentType === 'answer' && (
                <div className="rounded-[18px] p-4 sm:p-5 border border-purple-500/20 dark:border-purple-400/25 bg-purple-500/[0.06] dark:bg-purple-500/[0.1] space-y-1.5">
                  <p className="text-xs font-semibold text-purple-700 dark:text-purple-300">
                    Direct Answer
                  </p>
                  <p className="text-sm sm:text-[15px] text-[#0A1124] dark:text-slate-100 leading-relaxed">
                    {entry.directAnswer}
                  </p>
                </div>
              )}

              {/* Main Readable Body */}
              <div className="space-y-4 text-[15px] sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed max-w-[68ch]">
                {entry.body.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              {/* Key Takeaways */}
              <section className="pt-5 border-t border-slate-900/8 dark:border-white/10">
                <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white mb-3">
                  Key Points
                </h2>
                <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {entry.keyPoints.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span
                        className={`font-mono text-xs mt-0.5 tabular-nums shrink-0 ${visual.accentText}`}
                        aria-hidden="true"
                      >
                        0{idx + 1}.
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Copyable Resource Template */}
              {entry.copyableTemplate && (
                <section className="pt-5 border-t border-slate-900/8 dark:border-white/10">
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-base font-bold text-[#0A1124] dark:text-white">
                        Ready-to-Copy Reference
                      </h2>
                      {entry.contentType === 'resource' && entry.usageInstructions && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                          {entry.usageInstructions}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        className="rounded-full"
                        onClick={() => {
                          if (!entry.copyableTemplate) return;
                          triggerTextDownload(
                            entry.copyableTemplate,
                            buildExportFilename(`${entry.slug}.md`, '', 'md'),
                            'text/markdown;charset=utf-8'
                          );
                        }}
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Download .md</span>
                      </Button>
                      <Button
                        variant="tinted"
                        size="sm"
                        className="rounded-full"
                        onClick={handleCopyTemplate}
                      >
                        {copiedTemplate === 'copied' ? (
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
                            <span>Copy Text</span>
                          </>
                        )}
                      </Button>
                    </div>
                  </div>

                  {copiedTemplate === 'failed' && (
                    <p role="alert" className="mb-2 text-xs text-amber-700 dark:text-amber-300">
                      Clipboard blocked by browser — select the reference block below to copy manually.
                    </p>
                  )}

                  <pre className="p-4 rounded-[16px] surface-subtle font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed overflow-x-auto">
                    {entry.copyableTemplate}
                  </pre>
                </section>
              )}
            </SurfaceCard>
          </article>

          {/* Contextual Side Rail (Metadata & Related Content) */}
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
            {entryDetailsCard}
            {relatedCard}
          </aside>
        </div>
      )}
    </div>
  );
}
