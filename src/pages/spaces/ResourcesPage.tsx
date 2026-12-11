import { ArrowRight, Bookmark, BookmarkCheck, Check, Copy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useLibrary } from '../../app/providers/LibraryContext';
import { SpaceSwitcherStrip } from '../../components/navigation/SpaceSwitcherStrip';
import { Button } from '../../components/ui/Button';
import { GlassCard } from '../../components/ui/GlassCard';
import { EmptyState } from '../../components/ui/StateDisplay';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import { SECTION_VISUALS } from '../../components/ui/UvoraBrand';
import { getEntriesBySection, getEntryPath, getSectionById } from '../../data/platformData';
import { copyTextSafely } from '../../lib/clipboard';

export default function ResourcesPage() {
  const section = getSectionById('resources');
  const visual = SECTION_VISUALS.resources;
  const SectionIcon = visual.icon;
  const resources = useMemo(() => getEntriesBySection('resources'), []);
  const { isSaved, toggleSaved } = useLibrary();

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [failedCopyId, setFailedCopyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return resources;
    return resources.filter((r) => r.category === selectedCategory);
  }, [resources, selectedCategory]);

  const handleCopy = async (id: string, template?: string) => {
    if (!template) return;
    const res = await copyTextSafely(template);
    if (res.ok) {
      setFailedCopyId(null);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } else {
      setFailedCopyId(id);
    }
  };

  return (
    <div className="w-full space-y-5">
      <SpaceSwitcherStrip />

      <GlassCard
        material="crystal"
        accentEdge={visual.edge}
        ambientGlow={visual.orbGlow}
        className="rounded-[28px] p-5 sm:p-7"
      >
        <div className="flex items-center gap-3">
          <span className={`w-11 h-11 rounded-[15px] border flex items-center justify-center shrink-0 ${visual.iconBg}`}>
            <SectionIcon className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Practical Reference Kits · {resources.length} copyable templates
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0A1124] dark:text-white">
              {section.title}
            </h1>
          </div>
        </div>
        <p className="mt-3 text-sm sm:text-[15px] text-slate-700 dark:text-slate-200 leading-relaxed max-w-2xl">
          Real checklists, token sheets, and project briefs ready to copy directly to your clipboard (plain text templates — no broken external download links).
        </p>
      </GlassCard>

      {/* Format Filter */}
      <div role="tablist" aria-label="Filter resources by category" className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {section.categories.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={selectedCategory === cat}
            onClick={() => setSelectedCategory(cat)}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#2563EB] text-white'
                : 'surface-subtle text-slate-700 dark:text-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No resources in this category"
          description="Select All to browse all copyable UVORA checklists and templates."
          actionLabel="Show All"
          onAction={() => setSelectedCategory('All')}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((res) => {
            const saved = isSaved(res.id);
            const format = res.contentType === 'resource' ? res.format : res.category;
            return (
              <SurfaceCard key={res.id} variant="solid" accentEdge={visual.edge} className="p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <span className={`font-semibold ${visual.accentText}`}>{format}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>Plain text</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{res.readingTime}</span>
                    </p>
                    <Link
                      to={getEntryPath(res)}
                      className="mt-1 block font-display text-lg sm:text-xl font-bold text-[#0A1124] dark:text-white hover:text-[#2563EB] dark:hover:text-cyan-300 transition-colors"
                    >
                      {res.title}
                    </Link>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {res.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    aria-label={saved ? `Remove ${res.title} from Library` : `Save ${res.title} to Library`}
                    aria-pressed={saved}
                    onClick={() => toggleSaved(res.id)}
                    className="min-h-[40px] min-w-[40px] rounded-xl surface-subtle flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
                  >
                    {saved ? (
                      <BookmarkCheck className="w-4 h-4 text-[#2563EB] dark:text-cyan-300" aria-hidden="true" />
                    ) : (
                      <Bookmark className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {res.copyableTemplate && (
                  <pre className="p-3.5 rounded-[14px] surface-subtle font-mono text-xs text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed max-h-[180px] overflow-y-auto">
                    {res.copyableTemplate}
                  </pre>
                )}

                {failedCopyId === res.id && (
                  <p role="alert" className="text-xs text-amber-700 dark:text-amber-300">
                    Clipboard blocked — select the template text above to copy manually.
                  </p>
                )}

                <div className="pt-2 border-t border-slate-900/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                  {res.copyableTemplate ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleCopy(res.id, res.copyableTemplate)}
                    >
                      {copiedId === res.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copied to Clipboard</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy Template Text</span>
                        </>
                      )}
                    </Button>
                  ) : (
                    <span />
                  )}

                  <Link
                    to={getEntryPath(res)}
                    className="text-xs font-semibold text-[#2563EB] dark:text-cyan-300 inline-flex items-center gap-1 hover:underline"
                  >
                    <span>Usage Details</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
