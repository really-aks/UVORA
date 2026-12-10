import { Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../../theme/tokens';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
  onSelect?: (mode: ThemeMode) => void;
  variant?: 'icon' | 'segmented';
  className?: string;
}

export function ThemeToggle({
  theme,
  onToggle,
  onSelect,
  variant = 'segmented',
  className = '',
}: ThemeToggleProps) {
  const isDark = theme === 'dark';

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={onToggle}
        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        className={`min-h-[44px] min-w-[44px] lg:min-h-[40px] lg:min-w-[40px] inline-flex items-center justify-center rounded-[13px] glass-frosted glass-interactive text-slate-700 dark:text-slate-100 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#ECF2FA] dark:focus-visible:ring-offset-[#03050D] ${className}`}
      >
        {isDark ? (
          <Sun className="w-4 h-4 text-cyan-300" aria-hidden="true" />
        ) : (
          <Moon className="w-4 h-4 text-violet-700" aria-hidden="true" />
        )}
      </button>
    );
  }

  const handleChoose = (mode: ThemeMode) => {
    if (onSelect) {
      onSelect(mode);
    } else if (mode !== theme) {
      onToggle();
    }
  };

  return (
    <div
      role="group"
      aria-label="Theme appearance"
      className={`inline-flex items-center p-1 rounded-[14px] glass-ambient ${className}`}
    >
      <button
        type="button"
        onClick={() => handleChoose('dark')}
        aria-pressed={isDark}
        className={`flex-1 min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-[10px] text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
          isDark
            ? 'glass-tinted text-white font-semibold'
            : 'text-slate-600 hover:text-slate-950 border border-transparent'
        }`}
      >
        <Moon className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Dark</span>
      </button>

      <button
        type="button"
        onClick={() => handleChoose('light')}
        aria-pressed={!isDark}
        className={`flex-1 min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-[10px] text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
          !isDark
            ? 'glass-tinted text-[#081022] font-semibold'
            : 'text-slate-400 hover:text-slate-100 border border-transparent'
        }`}
      >
        <Sun className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Light</span>
      </button>
    </div>
  );
}
