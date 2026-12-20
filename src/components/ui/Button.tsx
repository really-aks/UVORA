import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'tinted' | 'ghost';
type ButtonSize = 'md' | 'sm';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'aurora-cta border border-white/25 font-semibold',
  secondary:
    'glass-crystal glass-pill-button text-[#0F141E] dark:text-[#F4F6F9] hover:border-white/95 dark:hover:border-white/35 active:scale-[0.975]',
  tinted:
    'glass-tinted text-[var(--uvora-accent)] hover:border-[var(--uvora-accent)]/55 active:scale-[0.975]',
  ghost:
    'bg-transparent text-[#2E3748] dark:text-[#D1D8E6] border border-transparent hover:bg-white/45 dark:hover:bg-white/10 hover:text-[#0F141E] dark:hover:text-white hover:backdrop-blur-md active:scale-[0.975]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'min-h-[42px] px-5 py-2 text-sm font-medium rounded-full',
  sm: 'min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-full',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-[background-color,border-color,color,transform,box-shadow] duration-150 ease-[cubic-bezier(0.22,1.25,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--uvora-accent-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EEF2F9] dark:focus-visible:ring-offset-[#060912] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
