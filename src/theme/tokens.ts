/**
 * UVORA Design Token Registry
 * Mirrors the CSS custom properties in src/index.css so components,
 * documentation views, and future modules share one source of truth.
 */

export const uvoraTokens = {
  brand: {
    name: 'UVORA',
    tagline: 'One place. Endless possibilities.',
    milestone: 'Foundation Milestone 1',
  },
  colors: {
    canvas: '#F8FAFC',
    surface: '#FFFFFF',
    subtle: '#F1F5F9',
    border: '#E2E8F0',
    borderStrong: '#CBD5E1',
    ink: '#0F172A',
    inkSecondary: '#475569',
    inkMuted: '#64748B',
    accent: '#1D4ED8',
    accentHover: '#1E40AF',
    accentSoft: '#EFF6FF',
    ready: '#047857',
    error: '#DC2626',
  },
  typography: {
    display: 'Bricolage Grotesque',
    body: 'Plus Jakarta Sans',
    mono: 'JetBrains Mono',
  },
  spacing: {
    containerMax: '1200px',
    touchTargetMin: '44px',
    sectionGapMobile: '48px',
    sectionGapDesktop: '88px',
  },
  radii: {
    control: '12px',
    card: '16px',
    sheet: '24px',
  },
  motion: {
    fastMs: 150,
    standardMs: 200,
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
  },
} as const;

export type UvoraTokens = typeof uvoraTokens;
