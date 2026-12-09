/**
 * UVORA 5-Tier Aurora Liquid Glass Design Token Registry
 * Single source of truth for Dark (Midnight Aurora) and Light (Daylight Crystal) themes.
 */

export type ThemeMode = 'dark' | 'light';

export type GlassMaterialTier =
  | 'crystal'
  | 'frosted'
  | 'tinted'
  | 'deep'
  | 'ambient';

export interface GlassMaterialSpec {
  id: GlassMaterialTier;
  name: string;
  blur: string;
  usage: string;
  darkOpacity: string;
  lightOpacity: string;
}

export const GLASS_MATERIALS: GlassMaterialSpec[] = [
  {
    id: 'crystal',
    name: 'Crystal Glass',
    blur: '16px · sat 160%',
    usage: 'Hero search dock & marquee showcases',
    darkOpacity: '72–76% navy-cyan',
    lightOpacity: '80–92% luminous white',
  },
  {
    id: 'frosted',
    name: 'Frosted Glass',
    blur: '11px · sat 135%',
    usage: 'Six pillar cards, desktop dock & entry panels',
    darkOpacity: '56–62% deep satin',
    lightOpacity: '68–80% frosted alabaster',
  },
  {
    id: 'tinted',
    name: 'Tinted Glass',
    blur: '10px · sat 150%',
    usage: 'Active indicators, contextual tracks & controls',
    darkOpacity: '22–24% aurora chroma',
    lightOpacity: '82–88% ice-violet tint',
  },
  {
    id: 'deep',
    name: 'Deep Glass',
    blur: '22px · sat 145%',
    usage: 'Universal search, modals, drawers & mobile dock',
    darkOpacity: '90% obsidian sheet',
    lightOpacity: '92% optical sheet',
  },
  {
    id: 'ambient',
    name: 'Ambient Glass',
    blur: '0px · pure veil',
    usage: 'Background architectural layers & framing veils',
    darkOpacity: '4.5–24% subtle veil',
    lightOpacity: '34–48% soft mist',
  },
];

export const uvoraTokens = {
  brand: {
    name: 'UVORA',
    tagline: 'One place. Endless possibilities.',
    milestone: 'V1.0 · Aurora Liquid Glass',
  },
  aurora: {
    violet: '#8B5CF6',
    indigo: '#4F46E5',
    electricBlue: '#2563EB',
    cyan: '#06B6D4',
    ice: '#38BDF8',
  },
  themes: {
    dark: {
      label: 'Midnight Aurora',
      canvas: '#050814',
      canvasAlt: '#080E20',
      ink: '#F8FAFC',
      inkSecondary: '#CBD5E1',
      inkMuted: '#94A3B8',
      accent: '#38BDF8',
    },
    light: {
      label: 'Daylight Crystal',
      canvas: '#EEF3FB',
      canvasAlt: '#F7F9FE',
      ink: '#091020',
      inkSecondary: '#2E3B52',
      inkMuted: '#52627D',
      accent: '#2563EB',
    },
  },
  typography: {
    display: 'Bricolage Grotesque',
    body: 'Plus Jakarta Sans',
    mono: 'JetBrains Mono',
  },
  spacing: {
    containerMax: '1200px',
    touchTargetMin: '44px',
  },
  radii: {
    control: '14px',
    card: '22px',
    dock: '24px',
    sheet: '28px',
  },
} as const;

export type UvoraTokens = typeof uvoraTokens;
