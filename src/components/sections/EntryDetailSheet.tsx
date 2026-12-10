import { ArrowUpRight, Check, Copy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getSectionById } from '../../data/platformData';
import type { PlatformEntry, SectionId } from '../../types/platform';
import { Button } from '../ui/Button';
import { GlassModal } from '../ui/GlassModal';
import { SECTION_VISUALS } from '../ui/UvoraBrand';

interface EntryDetailSheetProps {
  entry: PlatformEntry | null;
  onClose: () => void;
  onNavigateSection: (sectionId: SectionId) => void;
}

export function EntryDetailSheet({
  entry,
  onClose,
  onNavigateSection,
}: EntryDetailSheetProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [entry?.id]);

  const section = entry ? getSectionById(entry.sectionId) : null;
  const visual = entry ? SECTION_VISUALS[entry.sectionId] : null;
  const SectionIcon = visual?.icon;
  const isPlanned = entry?.availability === 'Planned Blueprint';

  const handleCopyTemplate = async () => {
    if (!entry?.copyableTemplate) return;
    try {
      await navigator.clipboard.writeText(entry.copyableTemplate);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <GlassModal
      isOpen={Boolean(entry)}
      onClose={onClose}
      ariaLabelledBy="entry-detail-title"
      placement="drawer"
      maxWidthClass="sm:max-w-xl"
    >
      {entry && section && visual && SectionIcon && (
        <>
          {/* Spatial Reader Header */}
          <div className="px-5 sm:px-7 py-4 border-b border-slate-900/10 dark:border-white/10 flex items-start justify-between gap-4 shrink-0">
            <div className="flex items-start gap-3 min-w-0">
              <span
                className={`w-10 h-10 rounded-[13px] border flex items-center justify-center shrink-0 mt-0.5 ${visual.iconBg}`}
              >
                <SectionIcon className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 flex-wrap">
                  <span className={`font-semibold ${visual.accentText}`}>
                    {section.title}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{entry.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{entry.readingTime}</span>
                </div>
                <h2
                  id="entry-detail-title"
                  className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#081022] dark:text-white leading-tight text-balance"
                >
                  {entry.title}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close detail view"
              className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-900/6 dark:hover:bg-white/10 hover:text-[#081022] dark:hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Scrollable Reader Body */}
          <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-6 space-y-6">
            {/* Honest Availability Note */}
            <div className="rounded-[16px] glass-ambient px-4 py-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              <span className="font-semibold text-[#081022] dark:text-white">
                {entry.availability}
              </span>
              <span
                className="mx-1.5 text-slate-400 dark:text-slate-500"
                aria-hidden="true"
              >
                ·
              </span>
              <span>
                {isPlanned
                  ? 'This entry documents a planned feature specification for an upcoming milestone rather than an unfinished interactive stub.'
                  : `${entry.updatedLabel}. Ready to read and reference in this foundation.`}
              </span>
            </div>

            <p className="text-base text-slate-800 dark:text-slate-100 leading-relaxed font-medium">
              {entry.summary}
            </p>

            <div className="space-y-4 text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed">
              {entry.body.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {/* Key Takeaways */}
            <div className="pt-4 border-t border-slate-900/10 dark:border-white/10">
              <h3 className="font-display text-sm font-semibold text-[#081022] dark:text-white mb-3">
                Key Points
              </h3>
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
            </div>

            {/* Copyable Resource Template */}
            {entry.copyableTemplate && (
              <div className="pt-4 border-t border-slate-900/10 dark:border-white/10">
                <div className="flex items-center justify-between gap-3 mb-2.5">
                  <h3 className="font-display text-sm font-semibold text-[#081022] dark:text-white">
                    Ready-to-Copy Reference
                  </h3>
                  <Button
                    variant="tinted"
                    size="sm"
                    onClick={handleCopyTemplate}
                  >
                    {copied ? (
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
                <pre className="p-4 rounded-[16px] glass-ambient font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed overflow-x-auto">
                  {entry.copyableTemplate}
                </pre>
              </div>
            )}
          </div>

          {/* Sticky Bottom Actions */}
          <div className="px-5 sm:px-7 py-4 border-t border-slate-900/10 dark:border-white/10 bg-slate-100/60 dark:bg-slate-950/60 flex items-center justify-between gap-3 pb-safe shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onNavigateSection(entry.sectionId);
                onClose();
              }}
            >
              <span>Open {section.title}</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Button>

            <Button variant="primary" size="sm" onClick={onClose}>
              Done
            </Button>
          </div>
        </>
      )}
    </GlassModal>
  );
}
