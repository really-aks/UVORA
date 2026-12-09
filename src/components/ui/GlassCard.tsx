import type { HTMLAttributes, ReactNode } from 'react';
import type { GlassMaterialTier } from '../../theme/tokens';

export type GlassAccentEdge = 'none' | 'aurora' | 'violet' | 'blue' | 'cyan';

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  material?: GlassMaterialTier;
  accentEdge?: GlassAccentEdge;
  sheen?: boolean;
  interactive?: boolean;
  children: ReactNode;
}

const MATERIAL_CLASS: Record<GlassMaterialTier, string> = {
  crystal: 'glass-crystal',
  frosted: 'glass-frosted',
  tinted: 'glass-tinted',
  deep: 'glass-deep',
  ambient: 'glass-ambient',
};

const EDGE_GRADIENT: Record<Exclude<GlassAccentEdge, 'none'>, string> = {
  aurora:
    'linear-gradient(90deg, transparent 4%, rgba(139, 92, 246, 0.68) 28%, rgba(59, 130, 246, 0.78) 54%, rgba(34, 211, 238, 0.68) 78%, transparent 96%)',
  violet:
    'linear-gradient(90deg, transparent 8%, rgba(139, 92, 246, 0.72) 48%, rgba(59, 130, 246, 0.36) 78%, transparent 94%)',
  blue:
    'linear-gradient(90deg, transparent 8%, rgba(59, 130, 246, 0.74) 46%, rgba(34, 211, 238, 0.42) 78%, transparent 94%)',
  cyan:
    'linear-gradient(90deg, transparent 8%, rgba(6, 182, 212, 0.74) 50%, rgba(59, 130, 246, 0.38) 80%, transparent 94%)',
};

export function GlassCard({
  material = 'frosted',
  accentEdge = 'none',
  sheen = false,
  interactive = false,
  className = '',
  children,
  ...props
}: GlassCardProps) {
  return (
    <div
      className={`relative rounded-[22px] overflow-hidden ${MATERIAL_CLASS[material]} ${
        interactive ? 'glass-interactive' : ''
      } ${className}`}
      {...props}
    >
      {/* Optional subtle diagonal glass surface reflection */}
      {sheen && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 glass-specular-sheen"
        />
      )}

      {/* Optional top bevel refracted light hairline */}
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
