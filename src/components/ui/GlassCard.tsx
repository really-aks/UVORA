import type { HTMLAttributes, ReactNode } from 'react';
import type { GlassMaterialTier } from '../../theme/tokens';

export type GlassAccentEdge = 'none' | 'aurora' | 'violet' | 'blue' | 'cyan';

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  material?: GlassMaterialTier;
  accentEdge?: GlassAccentEdge;
  sheen?: boolean;
  interactive?: boolean;
  ambientGlow?: string;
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
    'linear-gradient(90deg, transparent 4%, rgba(168, 85, 247, 0.72) 26%, rgba(59, 130, 246, 0.85) 54%, rgba(34, 211, 238, 0.75) 80%, transparent 96%)',
  violet:
    'linear-gradient(90deg, transparent 8%, rgba(168, 85, 247, 0.76) 46%, rgba(99, 102, 241, 0.42) 78%, transparent 94%)',
  blue:
    'linear-gradient(90deg, transparent 8%, rgba(59, 130, 246, 0.8) 46%, rgba(34, 211, 238, 0.48) 78%, transparent 94%)',
  cyan:
    'linear-gradient(90deg, transparent 8%, rgba(6, 182, 212, 0.8) 50%, rgba(59, 130, 246, 0.42) 80%, transparent 94%)',
};

export function GlassCard({
  material = 'frosted',
  accentEdge = 'none',
  sheen = false,
  interactive = false,
  ambientGlow,
  className = '',
  children,
  ...props
}: GlassCardProps) {
  return (
    <div
      className={`relative rounded-[24px] overflow-hidden ${MATERIAL_CLASS[material]} ${
        interactive ? 'glass-interactive' : ''
      } ${className}`}
      {...props}
    >
      {/* Optional soft internal chromatic light refraction (zero GPU blur cost) */}
      {ambientGlow && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-65 dark:opacity-100"
          style={{ backgroundImage: ambientGlow }}
        />
      )}

      {/* Optional diagonal specular sheen */}
      {sheen && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 glass-specular-sheen"
        />
      )}

      {/* Top bevel refracted light hairline */}
      {accentEdge !== 'none' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-85 dark:opacity-100"
          style={{ background: EDGE_GRADIENT[accentEdge] }}
        />
      )}

      {children}
    </div>
  );
}
