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
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  accentClass = 'text-[#2563EB] dark:text-[#60A5FA]',
  actionLabel,
  actionTo,
  meta,
  id,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#0F172A]/[0.08] dark:border-white/[0.08]">
      <div className="space-y-1.5 max-w-2xl">
        {(eyebrow || meta) && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-[0.09em]">
            {eyebrow && <span className={`font-medium ${accentClass}`}>{eyebrow}</span>}
            {eyebrow && meta && <span className="text-[#64748B]/60">·</span>}
            {meta && <span className="text-[#5B6577] dark:text-[#8E9AAF] tabular-nums">{meta}</span>}
          </div>
        )}
        <h2
          id={id}
          className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-[-0.025em] text-[#0B1120] dark:text-[#F4F6FA] leading-[1.12] text-balance"
        >
          {title}
        </h2>
        {description && (
          <p className="text-sm sm:text-[15px] text-[#4B5565] dark:text-[#98A3B5] leading-relaxed max-w-[60ch]">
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
}

export function PageHeader({
  eyebrow,
  title,
  description,
  accentClass = 'text-[#2563EB] dark:text-[#60A5FA]',
  actions,
  aside,
  meta,
}: PageHeaderProps) {
  return (
    <header className="relative rounded-[18px] surface-flat overflow-hidden p-6 sm:p-8">
      <div className={`grid grid-cols-1 ${aside ? 'lg:grid-cols-12 gap-7 items-center' : ''}`}>
        <div className={`${aside ? 'lg:col-span-8' : 'max-w-3xl'} space-y-3.5`}>
          <p className={`uv-spec-label ${accentClass}`}>{eyebrow}</p>
          <h1 className="font-display text-[clamp(1.9rem,3.6vw,2.75rem)] font-bold tracking-[-0.032em] text-[#0B1120] dark:text-[#F4F6FA] leading-[1.05] text-balance">
            {title}
          </h1>
          <p className="text-[15px] text-[#4B5565] dark:text-[#9BA6B8] leading-[1.65] max-w-[62ch]">
            {description}
          </p>
          {meta && <div className="pt-1">{meta}</div>}
          {actions && <div className="pt-2 flex flex-wrap items-center gap-2.5">{actions}</div>}
        </div>
        {aside && <div className="lg:col-span-4">{aside}</div>}
      </div>
    </header>
  );
}
