import type { HTMLAttributes, ReactNode } from 'react';
import type { GlassAccentEdge } from './GlassCard';

export type SurfaceVariant = 'solid' | 'subtle';

interface SurfaceCardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: SurfaceVariant;
  accentEdge?: GlassAccentEdge;
  interactive?: boolean;
  lit?: boolean;
  children: ReactNode;
}

const VARIANT_CLASS: Record<SurfaceVariant, string> = {
  solid: 'surface-solid',
  subtle: 'surface-subtle',
};

const EDGE_GRADIENT: Record<Exclude<GlassAccentEdge, 'none'>, string> = {
  aurora:
    'linear-gradient(90deg, transparent 4%, rgba(96, 165, 250, 0.78) 26%, rgba(167, 139, 250, 0.85) 54%, rgba(45, 212, 191, 0.72) 80%, transparent 96%)',
  violet:
    'linear-gradient(90deg, transparent 8%, rgba(168, 85, 247, 0.76) 46%, rgba(99, 102, 241, 0.42) 78%, transparent 94%)',
  blue:
    'linear-gradient(90deg, transparent 8%, rgba(59, 130, 246, 0.8) 46%, rgba(56, 189, 248, 0.48) 78%, transparent 94%)',
  cyan:
    'linear-gradient(90deg, transparent 8%, rgba(45, 212, 191, 0.8) 50%, rgba(56, 189, 248, 0.42) 80%, transparent 94%)',
};

/**
 * Apple Liquid Glass Surface Card
 * Translucent frosted panel with Fresnel specular rim, diagonal light sheen,
 * and optional refractive top accent edge. Falls back cleanly under `[data-glass="reduced"]`.
 */
export function SurfaceCard({
  variant = 'solid',
  accentEdge = 'none',
  interactive = false,
  lit = false,
  className = '',
  children,
  ...props
}: SurfaceCardProps) {
  return (
    <div
      className={`relative rounded-[20px] overflow-hidden ${
        lit ? 'glass-lit uv-specular-top' : VARIANT_CLASS[variant]
      } ${interactive ? 'surface-interactive' : ''} ${className}`}
      {...props}
    >
      {/* Subtle diagonal specular glass sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 glass-specular-sheen opacity-45 dark:opacity-65"
      />

      {/* Refractive top edge hairline */}
      {accentEdge !== 'none' ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] opacity-90"
          style={{ background: EDGE_GRADIENT[accentEdge] }}
        />
      ) : (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-0 h-px bg-white/80 dark:bg-white/20"
        />
      )}

      {children}
    </div>
  );
}
