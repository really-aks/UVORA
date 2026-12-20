/**
 * UVORA — Aurora Liquid Glass + Editorial Surface Token Registry
 * Single source of truth for Midnight Aurora (Dark), Daylight Crystal (Light),
 * matte reading surfaces, and future Settings token presets.
 */

export type ThemeMode = 'dark' | 'light';
export type ThemePreference = ThemeMode | 'system';

export type AccentPreset = 'aurora-blue' | 'violet' | 'cyan' | 'indigo';
export type InterfaceDensity = 'comfortable' | 'compact';
export type GlassSurfaceMode = 'standard' | 'reduced';
export type ContrastMode = 'normal' | 'high';
export type TextScaleOption = '100' | '112' | '125';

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
    blur: '18px · sat 175%',
    usage: 'Command search capsule & primary focal containers',
    darkOpacity: '54–58% refracted indigo',
    lightOpacity: '76–88% prism porcelain',
  },
  {
    id: 'frosted',
    name: 'Frosted Glass',
    blur: '12px · sat 145%',
    usage: 'Desktop sidebar, Space tiles & filter pill bars',
    darkOpacity: '48–52% smoked obsidian',
    lightOpacity: '64–76% satin alabaster',
  },
  {
    id: 'tinted',
    name: 'Tinted Glass',
    blur: '10px · sat 165%',
    usage: 'Active indicators, copy actions & selected nav highlights',
    darkOpacity: '24–28% aurora chroma',
    lightOpacity: '82–86% ice-violet tint',
  },
  {
    id: 'deep',
    name: 'Deep Glass',
    blur: '22px · sat 155%',
    usage: 'Spotlight search modals & floating mobile dock',
    darkOpacity: '82% optical obsidian',
    lightOpacity: '88% porcelain sheet',
  },
  {
    id: 'ambient',
    name: 'Ambient Glass',
    blur: '0px · pure veil',
    usage: 'Nested inner frames & copyable code blocks',
    darkOpacity: '4% zero-blur veil',
    lightOpacity: '52% translucent mist',
  },
];

export const uvoraTokens = {
  brand: {
    name: 'UVORA',
    pronunciation: 'Yoo-VOR-ah',
    tagline: 'One place. Endless possibilities.',
    milestone: 'V1.0 · Phase 1–2 Foundation & AppShell',
  },
  aurora: {
    violet: '#8B5CF6',
    orchid: '#A855F7',
    indigo: '#4F46E5',
    electricBlue: '#2563EB',
    cyan: '#06B6D4',
    ice: '#38BDF8',
  },
  themes: {
    dark: {
      label: 'Midnight Aurora',
      canvas: '#060811',
      canvasAlt: '#0B0F1C',
      surfaceSolid: '#0D1324',
      surfaceSubtle: '#11182D',
      ink: '#F8FAFC',
      inkSecondary: '#CBD5E1',
      inkMuted: '#94A3B8',
      accent: '#38BDF8',
    },
    light: {
      label: 'Daylight Crystal',
      canvas: '#F1F5FB',
      canvasAlt: '#F8FAFE',
      surfaceSolid: '#FFFFFF',
      surfaceSubtle: '#F7FAFE',
      ink: '#0A1124',
      inkSecondary: '#334155',
      inkMuted: '#5B6B84',
      accent: '#2563EB',
    },
  },
  typography: {
    display: 'Bricolage Grotesque',
    body: 'Plus Jakarta Sans',
    serif: 'Newsreader',
    mono: 'JetBrains Mono',
  },
  spacing: {
    sidebarWidth: '248px',
    workspaceMax: '1280px',
    touchTargetMin: '44px',
  },
  radii: {
    control: '10px',
    card: '16px',
    dock: '9999px',
    sheet: '24px',
  },
} as const;

export const MOTION_TOKENS = {
  easeOut: [0.22, 1, 0.36, 1] as [number, number, number, number],
  easeExit: [0.4, 0, 1, 1] as [number, number, number, number],
  springSnappy: { type: 'spring' as const, stiffness: 460, damping: 34, mass: 0.85 },
  springGentle: { type: 'spring' as const, stiffness: 320, damping: 30, mass: 0.9 },
  revealViewport: { once: true, amount: 0.14 as const },
} as const;

export type UvoraTokens = typeof uvoraTokens;
