import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Link2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { usePageContextualAction } from '../../app/providers/ContextualActionContext';
import { Button } from '../../components/ui/Button';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import { SECTION_VISUALS } from '../../components/ui/UvoraBrand';
import {
  getEntryBySpaceAndSlug,
  getEntryPath,
  getRelatedEntries,
  getSectionById,
  getSpacePath,
  isValidSpaceId,
} from '../../data/platformData';
import NotFoundPage from '../NotFoundPage';

export default function EntryDetailPage() {
  const { spaceId, slug } = useParams<{ spaceId: string; slug: string }>();
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const entry =
    isValidSpaceId(spaceId) && slug
      ? getEntryBySpaceAndSlug(spaceId, slug)
      : undefined;

  useEffect(() => {
    setCopiedTemplate(false);
    setCopiedLink(false);
  }, [entry?.id]);

  const isValidEntry = Boolean(entry && isValidSpaceId(spaceId) && entry.spaceId === spaceId);

  const handleCopyShareLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  }, []);

  usePageContextualAction(
    isValidEntry
      ? {
          id: copiedLink ? 'entry-link-copied' : 'entry-copy-link',
          icon: copiedLink ? Check : Link2,
          label: copiedLink ? 'Entry link copied' : 'Copy link to this entry',
          onAction: () => {
            void handleCopyShareLink();
          },
          isActive: copiedLink,
          tone: copiedLink ? 'success' : 'default',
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

  const handleCopyTemplate = async () => {
    if (!entry.copyableTemplate) return;
    try {
      await navigator.clipboard.writeText(entry.copyableTemplate);
      setCopiedTemplate(true);
      window.setTimeout(() => setCopiedTemplate(false), 2000);
    } catch {
      setCopiedTemplate(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Top Action Strip (Phase 5 Library SaveButton mounts beside Copy Link using entry.id) */}
      <div className="flex items-center justify-between gap-2.5 flex-wrap">
        <Link
          to={getSpacePath(entry.spaceId)}
          className="min-h-[44px] sm:min-h-[38px] px-3.5 rounded-full glass-frosted glass-interactive inline-flex items-center gap-2 text-xs font-semibold text-[#0A1124] dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to {section.title}</span>
        </Link>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            className="rounded-full"
            onClick={handleCopyShareLink}
          >
            {copiedLink ? (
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

      {/* Main Editorial Matte Reading Layout */}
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
                  ? 'This entry documents a planned feature specification scheduled for Phase 6 rather than an unfinished interactive stub.'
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
                  <Button
                    variant="tinted"
                    size="sm"
                    className="rounded-full"
                    onClick={handleCopyTemplate}
                  >
                    {copiedTemplate ? (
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

                <pre className="p-4 rounded-[16px] surface-subtle font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed overflow-x-auto">
                  {entry.copyableTemplate}
                </pre>
              </section>
            )}
          </SurfaceCard>
        </article>

        {/* Contextual Side Rail (Metadata & Related Content) */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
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
              {entry.tags.length > 0 && (
                <div className="pt-2 border-t border-slate-900/8 dark:border-white/8">
                  <dt className="text-slate-500 dark:text-slate-400 mb-1.5">Tags</dt>
                  <dd className="flex flex-wrap gap-1.5">
                    {entry.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md surface-subtle font-mono text-[11px] text-slate-600 dark:text-slate-300"
                      >
                        #{tag}
                      </span>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          </SurfaceCard>

          {related.length > 0 && (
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
          )}
        </aside>
      </div>
    </div>
  );
}
