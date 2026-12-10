import type { HTMLAttributes, ReactNode } from 'react';
import type { GlassAccentEdge } from './GlassCard';

export type SurfaceVariant = 'solid' | 'subtle';

interface SurfaceCardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: SurfaceVariant;
  accentEdge?: GlassAccentEdge;
  interactive?: boolean;
  children: ReactNode;
}

const VARIANT_CLASS: Record<SurfaceVariant, string> = {
  solid: 'surface-solid',
  subtle: 'surface-subtle',
};

const EDGE_GRADIENT: Record<Exclude<GlassAccentEdge, 'none'>, string> = {
  aurora:
    'linear-gradient(90deg, transparent 4%, rgba(168, 85, 247, 0.7) 26%, rgba(59, 130, 246, 0.82) 54%, rgba(34, 211, 238, 0.72) 80%, transparent 96%)',
  violet:
    'linear-gradient(90deg, transparent 8%, rgba(168, 85, 247, 0.72) 46%, rgba(99, 102, 241, 0.4) 78%, transparent 94%)',
  blue:
    'linear-gradient(90deg, transparent 8%, rgba(59, 130, 246, 0.76) 46%, rgba(34, 211, 238, 0.44) 78%, transparent 94%)',
  cyan:
    'linear-gradient(90deg, transparent 8%, rgba(6, 182, 212, 0.76) 50%, rgba(59, 130, 246, 0.4) 80%, transparent 94%)',
};

/**
 * High-legibility matte/solid editorial surface (0px backdrop blur).
 * Designed for long-form reading, dense content lists, detail views, and
 * future Settings & Tool workspaces while remaining cohesive with Aurora Glass.
 */
export function SurfaceCard({
  variant = 'solid',
  accentEdge = 'none',
  interactive = false,
  className = '',
  children,
  ...props
}: SurfaceCardProps) {
  return (
    <div
      className={`relative rounded-[22px] overflow-hidden ${VARIANT_CLASS[variant]} ${
        interactive ? 'surface-interactive' : ''
      } ${className}`}
      {...props}
    >
      {accentEdge !== 'none' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-80 dark:opacity-95"
          style={{ background: EDGE_GRADIENT[accentEdge] }}
        />
      )}
      {children}
    </div>
  );
}
