import { ArrowUpRight, Check, Copy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getSectionById } from '../../data/platformData';
import type { PlatformEntry, SectionId } from '../../types/platform';
import { Button } from '../ui/Button';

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

  useEffect(() => {
    if (!entry) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [entry, onClose]);

  if (!entry) return null;

  const section = getSectionById(entry.sectionId);
  const isPlanned = entry.availability === 'Planned Blueprint';

  const handleCopyTemplate = async () => {
    if (!entry.copyableTemplate) return;
    try {
      await navigator.clipboard.writeText(entry.copyableTemplate);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-slate-950/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-none sm:border-l border-slate-200 max-h-[90vh] sm:max-h-screen flex flex-col overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="px-5 sm:px-7 py-4 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
              <span className="font-semibold text-[#1D4ED8]">{section.title}</span>
              <span aria-hidden="true">·</span>
              <span>{entry.category}</span>
              <span aria-hidden="true">·</span>
              <span>{entry.readingTime}</span>
            </div>
            <h2
              id="entry-detail-title"
              className="mt-1.5 font-display text-xl sm:text-2xl font-bold text-[#0F172A] leading-tight text-balance"
            >
              {entry.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail view"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-6 space-y-6">
          {/* Honest Availability Note */}
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs text-slate-700 leading-relaxed">
            <span className="font-semibold text-[#0F172A]">
              {entry.availability}
            </span>
            <span className="mx-1.5 text-slate-400" aria-hidden="true">
              ·
            </span>
            <span>
              {isPlanned
                ? 'This entry documents a planned feature specification for an upcoming milestone rather than an unfinished interactive stub.'
                : `${entry.updatedLabel}. Ready to read and reference in Milestone 1.`}
            </span>
          </div>

          <p className="text-base text-slate-700 leading-relaxed font-medium">
            {entry.summary}
          </p>

          <div className="space-y-4 text-[15px] text-slate-700 leading-relaxed">
            {entry.body.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>

          {/* Key Takeaways */}
          <div className="pt-4 border-t border-slate-200">
            <h3 className="font-display text-sm font-semibold text-[#0F172A] mb-3">
              Key Points
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
              {entry.keyPoints.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span
                    className="font-mono text-xs text-slate-400 mt-0.5 tabular-nums shrink-0"
                    aria-hidden="true"
                  >
                    0{idx + 1}.
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Copyable Resource Template (for Resources entries) */}
          {entry.copyableTemplate && (
            <div className="pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between gap-3 mb-2.5">
                <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                  Ready-to-Copy Reference
                </h3>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleCopyTemplate}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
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
              <pre className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 font-mono text-xs text-slate-800 whitespace-pre-wrap leading-relaxed overflow-x-auto">
                {entry.copyableTemplate}
              </pre>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 sm:px-7 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 pb-safe shrink-0">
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
      </div>
    </div>
  );
}
