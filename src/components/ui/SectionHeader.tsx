import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';

interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  accentClass?: string;
  actionLabel?: string;
  actionTo?: string;
  meta?: string;
  id?: string;
  serifTitle?: boolean;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  accentClass = 'text-[#0F766E] dark:text-[#2DD4BF]',
  actionLabel,
  actionTo,
  meta,
  id,
  serifTitle = false,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#141821]/[0.12] dark:border-white/[0.11]">
      <div className="space-y-1.5 max-w-2xl">
        {(eyebrow || meta) && (
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            {eyebrow && <span className={accentClass}>{eyebrow}</span>}
            {eyebrow && meta && (
              <span aria-hidden="true" className="text-[#5C6474]/50 dark:text-white/25">
                /
              </span>
            )}
            {meta && (
              <span className="font-mono text-[11px] text-[#5C6474] dark:text-[#8D97A7] tabular-nums">
                {meta}
              </span>
            )}
          </div>
        )}
        <h2
          id={id}
          className={`${
            serifTitle ? 'font-serif font-medium tracking-[-0.02em]' : 'font-display font-bold tracking-[-0.025em]'
          } text-2xl sm:text-[1.85rem] text-[#141821] dark:text-[#F2F4F7] leading-[1.12] text-balance`}
        >
          {title}
        </h2>
        {description && (
          <p className="text-sm sm:text-[15px] text-[#4C5565] dark:text-[#98A2B3] leading-relaxed max-w-[62ch]">
            {description}
          </p>
        )}
      </div>

      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className={`group inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap shrink-0 uv-hairline-link ${accentClass}`}
        >
          <span>{actionLabel}</span>
          <ArrowRight
            className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      )}
    </div>
  );
}

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  accentClass?: string;
  actions?: ReactNode;
  aside?: ReactNode;
  meta?: ReactNode;
  serifTitle?: boolean;
  doubleRule?: boolean;
}

/**
 * Editorial Masthead PageHeader — uses open typographic space and crisp hairline
 * rules instead of boxing every page title inside a bordered card.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  accentClass = 'text-[#0F766E] dark:text-[#2DD4BF]',
  actions,
  aside,
  meta,
  serifTitle = false,
  doubleRule = false,
}: PageHeaderProps) {
  return (
    <header
      className={`pt-2 pb-8 ${
        doubleRule
          ? 'border-t-2 border-b border-[#141821]/80 dark:border-white/75 pt-6'
          : 'border-b border-[#141821]/[0.12] dark:border-white/[0.11]'
      }`}
    >
      <div className={`grid grid-cols-1 ${aside ? 'lg:grid-cols-12 gap-8 items-end' : ''}`}>
        <div className={`${aside ? 'lg:col-span-8' : 'max-w-3xl'} space-y-3.5`}>
          <p className={`text-xs font-semibold tracking-[0.02em] ${accentClass}`}>{eyebrow}</p>
          <h1
            className={`${
              serifTitle
                ? 'font-serif font-medium tracking-[-0.022em]'
                : 'font-display font-bold tracking-[-0.032em]'
            } text-[clamp(2rem,4vw,3.1rem)] text-[#141821] dark:text-[#F2F4F7] leading-[1.06] text-balance`}
          >
            {title}
          </h1>
          <p className="text-[15.5px] sm:text-[16.5px] text-[#4C5565] dark:text-[#98A2B3] leading-[1.65] max-w-[62ch]">
            {description}
          </p>
          {meta && <div className="pt-1">{meta}</div>}
          {actions && <div className="pt-2 flex flex-wrap items-center gap-3">{actions}</div>}
        </div>
        {aside && <div className="lg:col-span-4">{aside}</div>}
      </div>
    </header>
  );
}
