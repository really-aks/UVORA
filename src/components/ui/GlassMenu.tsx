import { ChevronRight } from 'lucide-react';

export interface GlassMenuItem {
  id: string;
  label: string;
  index?: string;
  description?: string;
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
      className={`space-y-1 ${className}`}
    >
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="menuitem"
          onClick={item.onSelect}
          aria-current={item.active ? 'page' : undefined}
          className={`w-full min-h-[58px] px-3.5 py-3 flex items-center justify-between gap-3 text-left rounded-[16px] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
            item.active
              ? 'glass-tinted text-[#1D4ED8] dark:text-cyan-200'
              : 'text-[#091020] dark:text-slate-100 hover:bg-slate-900/5 dark:hover:bg-white/6 border border-transparent'
          }`}
        >
          <div className="min-w-0 pr-2">
            <div className="text-sm font-semibold truncate">
              {item.index && (
                <span className="font-mono text-xs text-slate-500 dark:text-cyan-300/75 mr-2 tabular-nums">
                  {item.index}
                </span>
              )}
              {item.label}
            </div>
            {item.description && (
              <div className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1 mt-0.5">
                {item.description}
              </div>
            )}
          </div>
          <ChevronRight
            className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0"
            aria-hidden="true"
          />
        </button>
      ))}
    </div>
  );
}
