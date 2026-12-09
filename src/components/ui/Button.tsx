import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'tinted' | 'ghost';
type ButtonSize = 'md' | 'sm';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'aurora-cta text-white border border-white/20',
  secondary:
    'glass-frosted glass-interactive text-[#091020] dark:text-slate-100',
  tinted:
    'glass-tinted glass-interactive text-[#1D4ED8] dark:text-cyan-200',
  ghost:
    'bg-transparent text-slate-700 dark:text-slate-300 border border-transparent hover:bg-slate-900/6 dark:hover:bg-white/8 hover:text-[#091020] dark:hover:text-white active:scale-[0.98]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'min-h-[44px] px-5 py-2.5 text-sm font-medium rounded-[14px]',
  sm: 'min-h-[44px] sm:min-h-[38px] px-4 py-2 text-xs font-medium rounded-[12px]',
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
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-[background,border-color,color,transform,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EEF3FB] dark:focus-visible:ring-offset-[#050814] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
