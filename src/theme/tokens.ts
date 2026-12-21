/**
 * UVORA — Editorial & Precision Workspace Token Registry
 * Single source of truth for archival light / carbon-slate dark palettes,
 * division accents, typography, and motion tokens.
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
    name: 'Navigation Glass',
    blur: '16px · sat 140%',
    usage: 'Sticky desktop header and contextual navigation menus',
    darkOpacity: '84% carbon slate',
    lightOpacity: '86% warm alabaster',
  },
  {
    id: 'frosted',
    name: 'Surface Plane',
    blur: '0px · matte',
    usage: 'Editorial reading surfaces, directories, and tool panels',
    darkOpacity: '100% slate paper',
    lightOpacity: '100% pure paper',
  },
  {
    id: 'tinted',
    name: 'Division Tint',
    blur: '0px · subtle',
    usage: 'Active state indicators and division-keyed highlights',
    darkOpacity: '14% division chroma',
    lightOpacity: '10% division chroma',
  },
  {
    id: 'deep',
    name: 'Overlay Sheet',
    blur: '20px · sat 145%',
    usage: 'Command search modal and floating mobile dock',
    darkOpacity: '90% obsidian glass',
    lightOpacity: '92% porcelain glass',
  },
  {
    id: 'ambient',
    name: 'Recessed Well',
    blur: '0px · inset',
    usage: 'Code blocks, dropzones, and secondary toolbar strips',
    darkOpacity: '100% recessed carbon',
    lightOpacity: '100% soft parchment',
  },
];

export const DIVISION_ACCENTS = {
  home: { light: '#4F46E5', dark: '#A5B4FC', label: 'Ecosystem' },
  studio: { light: '#0F766E', dark: '#2DD4BF', label: 'File Studio' },
  discover: { light: '#B45309', dark: '#F59E0B', label: 'Discover' },
  howto: { light: '#15803D', dark: '#4ADE80', label: 'How-To' },
  tech: { light: '#B91C1C', dark: '#F87171', label: 'Tech' },
  explainers: { light: '#3730A3', dark: '#A5B4FC', label: 'Explainers' },
} as const;

export const uvoraTokens = {
  brand: {
    name: 'UVORA',
    pronunciation: 'Yoo-VOR-ah',
    tagline: 'One place. Endless possibilities.',
    milestone: 'V1.0 · Phase 2 Ecosystem Redesign',
  },
  aurora: {
    violet: '#4F46E5',
    orchid: '#6D28D9',
    indigo: '#3730A3',
    electricBlue: '#1D4ED8',
    cyan: '#0F766E',
    ice: '#2DD4BF',
  },
  themes: {
    dark: {
      label: 'Carbon Slate',
      canvas: '#0B0D12',
      canvasAlt: '#10131B',
      surfaceSolid: '#121620',
      surfaceSubtle: '#0E1119',
      ink: '#F2F4F7',
      inkSecondary: '#C8D0DC',
      inkMuted: '#8D97A7',
      accent: '#A5B4FC',
    },
    light: {
      label: 'Archival Paper',
      canvas: '#F7F6F2',
      canvasAlt: '#F0EFE9',
      surfaceSolid: '#FFFFFF',
      surfaceSubtle: '#F1EFEA',
      ink: '#141821',
      inkSecondary: '#343B49',
      inkMuted: '#5C6474',
      accent: '#0F766E',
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
    control: '8px',
    card: '12px',
    dock: '9999px',
    sheet: '20px',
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
