import React, { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Flag,
  Printer,
  Share2,
} from 'lucide-react';
import type { EditorialSource } from '../../types/knowledge';

/* -------------------------------------------------------------------------- */
/* Zero-pill inline metadata line                                             */
/* -------------------------------------------------------------------------- */

export const MetaLine: React.FC<{
  items: Array<string | null | undefined>;
  className?: string;
}> = ({ items, className = '' }) => {
  const clean = items.filter((item): item is string => Boolean(item && item.trim()));
  if (clean.length === 0) return null;
  return (
    <p
      className={`text-xs font-medium tracking-wide text-slate-600 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1 ${className}`}
    >
      {clean.map((item, idx) => (
        <React.Fragment key={`${item}-${idx}`}>
          {idx > 0 && (
            <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
              ·
            </span>
          )}
          <span>{item}</span>
        </React.Fragment>
      ))}
    </p>
  );
};

/* -------------------------------------------------------------------------- */
/* Back breadcrumb link                                                       */
/* -------------------------------------------------------------------------- */

export const SectionBackLink: React.FC<{
  to: string;
  label: string;
  className?: string;
}> = ({ to, label, className = '' }) => (
  <Link
    to={to}
    className={`inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors ${className}`}
  >
    <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
    <span>{label}</span>
  </Link>
);

/* -------------------------------------------------------------------------- */
/* Reading progress hairline (for long-form How-To / Tech / Explainers)       */
/* -------------------------------------------------------------------------- */

export const ReadingProgressBar: React.FC<{ barClassName?: string }> = ({
  barClassName = 'bg-[var(--uv-section-home)]',
}) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2px] z-50 bg-transparent pointer-events-none"
    >
      <div
        className={`h-full transition-[width] duration-75 ${barClassName}`}
        style={{ width: `${progress}%` }}
      />
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Share / Copy Link / Print utility bar                                      */
/* -------------------------------------------------------------------------- */

export const ShareCopyBar: React.FC<{
  title: string;
  showPrint?: boolean;
  reportPath?: string;
}> = ({ title, showPrint = false, reportPath }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const url = window.location.href;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        const input = document.createElement('textarea');
        input.value = url;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleShare = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url: window.location.href });
        return;
      } catch {
        // User cancelled or share failed; fall back silently to copy
      }
    }
    await handleCopy();
  };

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-400 print:hidden">
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 py-1 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
      >
        {copied ? (
          <Check className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" aria-hidden="true" />
        ) : (
          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
        )}
        <span>{copied ? 'Link copied' : 'Copy link'}</span>
      </button>

      {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 py-1 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Share</span>
        </button>
      )}

      {showPrint && (
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 py-1 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Print</span>
        </button>
      )}

      {reportPath && (
        <Link
          to={`/contact?from=${encodeURIComponent(reportPath)}`}
          className="inline-flex items-center gap-1.5 py-1 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <Flag className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Report outdated info</span>
        </Link>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Source provenance list (external primary & secondary docs)                 */
/* -------------------------------------------------------------------------- */

const SOURCE_TYPE_LABEL: Record<EditorialSource['sourceType'], string> = {
  'official-page': 'Official page',
  'official-pricing': 'Official pricing',
  documentation: 'Documentation',
  'release-note': 'Release note',
  standard: 'Standard',
  'primary-research': 'Primary research',
  policy: 'Policy',
};

export const SourceProvenanceList: React.FC<{
  sources: readonly EditorialSource[];
  heading?: string;
}> = ({ sources, heading = 'Sources & verification' }) => {
  if (!sources || sources.length === 0) return null;
  return (
    <section aria-label={heading} className="space-y-3">
      <h2 className="font-display text-sm font-semibold tracking-[-0.01em] text-[#141821] dark:text-[#F2F4F7]">
        {heading}
      </h2>
      <ul className="divide-y divide-[#141821]/10 dark:divide-white/10 border-t border-b border-[#141821]/10 dark:border-white/10">
        {sources.map((src) => (
          <li
            key={src.url}
            className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5"
          >
            <a
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#141821] dark:text-[#F2F4F7] hover:underline underline-offset-4"
            >
              <span>{src.label}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#5C6474]" aria-hidden="true" />
            </a>
            <span className="text-xs font-mono tabular-nums text-[#5C6474] dark:text-[#8D97A7] shrink-0">
              {SOURCE_TYPE_LABEL[src.sourceType]} · Checked {src.checkedAt}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* Simple horizontal hairline list of related internal links                  */
/* -------------------------------------------------------------------------- */

export const RelatedLinksBlock: React.FC<{
  heading: string;
  links: Array<{ title: string; meta?: string; to: string }>;
}> = ({ heading, links }) => {
  if (links.length === 0) return null;
  return (
    <section aria-label={heading} className="space-y-2.5">
      <h3 className="font-display text-sm font-semibold tracking-[-0.01em] text-[#141821] dark:text-[#F2F4F7]">
        {heading}
      </h3>
      <ul className="divide-y divide-[#141821]/10 dark:divide-white/10 border-t border-[#141821]/10 dark:border-white/10">
        {links.map((item) => (
          <li key={item.to}>
            <Link
              to={item.to}
              className="group py-3 flex items-start justify-between gap-3 hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.03] -mx-2 px-2 rounded-[8px] transition-colors"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-[#F4F6F9] group-hover:underline underline-offset-4 truncate">
                  {item.title}
                </p>
                {item.meta && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {item.meta}
                  </p>
                )}
              </div>
              <ArrowUpRight
                className="w-4 h-4 shrink-0 mt-0.5 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-colors"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};
