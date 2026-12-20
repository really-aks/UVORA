import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { copyTextSafely } from '../../lib/clipboard';

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  size?: 'xs' | 'sm';
  className?: string;
}

/**
 * Reusable morphing Copy -> Check button with accessible status announcement.
 */
export function CopyButton({
  text,
  label = 'Copy',
  copiedLabel = 'Copied',
  size = 'xs',
  className = '',
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    const result = await copyTextSafely(text);
    if (result.ok) setCopied(true);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? copiedLabel : label}
      className={`inline-flex items-center gap-1.5 rounded-[8px] border font-medium transition-all active:scale-[0.97] cursor-pointer whitespace-nowrap ${
        size === 'sm' ? 'h-9 px-3 text-xs' : 'h-7 px-2.5 text-[11px]'
      } ${
        copied
          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
          : 'border-[#0F172A]/12 dark:border-white/12 bg-white dark:bg-[#0E131D] text-[#334155] dark:text-[#CBD5E1] hover:border-[#0F172A]/28 dark:hover:border-white/25 hover:text-[#0F172A] dark:hover:text-white'
      } ${className}`}
    >
      {copied ? (
        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      )}
      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </button>
  );
}
