import { ChevronRight, type LucideIcon } from 'lucide-react';

export interface GlassMenuItem {
  id: string;
  label: string;
  index?: string;
  description?: string;
  count?: number;
  icon?: LucideIcon;
  iconBg?: string;
  active?: boolean;
  onSelect: () => void;
}

interface GlassMenuProps {
  items: GlassMenuItem[];
  ariaLabel?: string;
  className?: string;
}

export function GlassMenu({
  items,
  ariaLabel = 'Navigation menu',
  className = '',
}: GlassMenuProps) {
  return (
    <div
      role="menu"
      aria-label={ariaLabel}
      className={`space-y-1.5 ${className}`}
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            onClick={item.onSelect}
            aria-current={item.active ? 'page' : undefined}
            className={`w-full min-h-[56px] px-3 py-2.5 flex items-center justify-between gap-2.5 text-left rounded-[18px] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
              item.active
                ? 'glass-tinted text-[#081022] dark:text-white'
                : 'text-[#081022] dark:text-slate-100 hover:bg-slate-900/5 dark:hover:bg-white/6 border border-transparent'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0 flex-1">
              {Icon && (
                <span
                  className={`w-9 h-9 rounded-[12px] border flex items-center justify-center shrink-0 mt-0.5 ${
                    item.iconBg ??
                    'bg-blue-500/12 dark:bg-white/10 text-blue-700 dark:text-cyan-300 border-blue-500/20 dark:border-white/15'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold flex items-center gap-1.5 leading-snug">
                  {item.index && (
                    <span className="font-mono text-[11px] text-slate-500 dark:text-cyan-300/80 tabular-nums shrink-0">
                      {item.index}
                    </span>
                  )}
                  <span className="truncate">{item.label}</span>
                </div>
                {item.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-snug line-clamp-2 mt-0.5">
                    {item.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 pl-1">
              {typeof item.count === 'number' && (
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {item.count}
                </span>
              )}
              <ChevronRight
                className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0"
                aria-hidden="true"
              />
            </div>
          </button>
        );
      })}
    </div>
  );
}
