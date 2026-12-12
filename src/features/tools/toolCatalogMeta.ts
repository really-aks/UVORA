import {
  Binary,
  Braces,
  Calculator,
  FileText,
  FolderOpen,
  GitCompareArrows,
  Globe,
  KeyRound,
  Palette,
  QrCode,
  Regex,
  Ruler,
  StickyNote,
  Timer,
  Type,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

export interface ToolCatalogMeta {
  icon: LucideIcon;
  iconBg: string;
  capabilities: string[];
  actionLabel: string;
}

const DEFAULT_TOOL_META: ToolCatalogMeta = {
  icon: Wrench,
  iconBg:
    'bg-blue-500/10 text-blue-700 border-blue-500/20 dark:bg-blue-400/12 dark:text-blue-300 dark:border-blue-400/25',
  capabilities: ['Private local engine', 'Zero uploads', 'Instant export'],
  actionLabel: 'Launch Tool',
};

export const TOOL_CATALOG_META: Record<string, ToolCatalogMeta> = {
  'tool-file-workspace': {
    icon: FolderOpen,
    iconBg:
      'bg-cyan-500/12 text-cyan-700 border-cyan-500/25 dark:bg-cyan-400/14 dark:text-cyan-300 dark:border-cyan-400/25',
    capabilities: [
      'PDF merge, split & watermark',
      'CSV & XLSX table editor',
      'Image resize, crop & convert',
      'DOCX, PPTX & code inspect',
    ],
    actionLabel: 'Open File Studio',
  },
  'tool-json-inspector-spec': {
    icon: Braces,
    iconBg:
      'bg-indigo-500/10 text-indigo-700 border-indigo-500/20 dark:bg-indigo-400/14 dark:text-indigo-300 dark:border-indigo-400/25',
    capabilities: [
      'JSONPath query',
      'TypeScript & CSV convert',
      'Key sort & minify',
      'String escape / unescape',
    ],
    actionLabel: 'Open JSON Studio',
  },
  'tool-encoding-uuid': {
    icon: Binary,
    iconBg:
      'bg-indigo-500/10 text-indigo-700 border-indigo-500/20 dark:bg-indigo-400/14 dark:text-indigo-300 dark:border-indigo-400/25',
    capabilities: [
      'Base64 & Base64URL',
      'JWT payload inspector',
      'SHA-1/256/384/512 verify',
      'Hex, URL, HTML & UUID v4',
    ],
    actionLabel: 'Open Encoding Lab',
  },
  'tool-regex-tester': {
    icon: Regex,
    iconBg:
      'bg-indigo-500/10 text-indigo-700 border-indigo-500/20 dark:bg-indigo-400/14 dark:text-indigo-300 dark:border-indigo-400/25',
    capabilities: [
      'Live match highlights',
      'Plain-English explainer',
      'Capture groups & replace',
      'Token cheatsheet & presets',
    ],
    actionLabel: 'Open Regex Lab',
  },
  'tool-text-formatter-spec': {
    icon: Type,
    iconBg:
      'bg-amber-500/10 text-amber-700 border-amber-500/20 dark:bg-amber-400/14 dark:text-amber-300 dark:border-amber-400/25',
    capabilities: [
      '12 prose & dev cases',
      '100-step undo & snapshot',
      'Extract emails & URLs',
      'Strip HTML & line numbering',
    ],
    actionLabel: 'Open Text Studio',
  },
  'tool-text-diff': {
    icon: GitCompareArrows,
    iconBg:
      'bg-amber-500/10 text-amber-700 border-amber-500/20 dark:bg-amber-400/14 dark:text-amber-300 dark:border-amber-400/25',
    capabilities: [
      'Side-by-side & unified view',
      'Inline word highlights',
      'Similarity score',
      'Ignore case & whitespace',
    ],
    actionLabel: 'Open Diff Compare',
  },
  'tool-markdown-preview': {
    icon: FileText,
    iconBg:
      'bg-amber-500/10 text-amber-700 border-amber-500/20 dark:bg-amber-400/14 dark:text-amber-300 dark:border-amber-400/25',
    capabilities: [
      'GFM tables & checklists',
      'Live document outline',
      'Insert toolbar & plain text',
      'XSS-safe React AST',
    ],
    actionLabel: 'Open Markdown Studio',
  },
  'tool-color-contrast': {
    icon: Palette,
    iconBg:
      'bg-fuchsia-500/10 text-fuchsia-700 border-fuchsia-500/20 dark:bg-fuchsia-400/14 dark:text-fuchsia-300 dark:border-fuchsia-400/25',
    capabilities: [
      'HEX, RGB & HSL sync',
      'One-click Auto-Fix AA/AAA',
      '9-step tint & shade scale',
      'Harmonies & CSS vars',
    ],
    actionLabel: 'Open Color Studio',
  },
  'tool-unit-converter-spec': {
    icon: Ruler,
    iconBg:
      'bg-sky-500/10 text-sky-700 border-sky-500/20 dark:bg-sky-400/14 dark:text-sky-300 dark:border-sky-400/25',
    capabilities: [
      '10 unit categories',
      'Length, area, volume, speed',
      'SI/IEC data, energy & CSS',
      'Click-to-copy equivalents',
    ],
    actionLabel: 'Open Unit Converter',
  },
  'tool-math-date-calc': {
    icon: Calculator,
    iconBg:
      'bg-sky-500/10 text-sky-700 border-sky-500/20 dark:bg-sky-400/14 dark:text-sky-300 dark:border-sky-400/25',
    capabilities: [
      'Percentages, discount & tax',
      'Mean, median, mode & σ',
      'Aspect ratio presets',
      'Business days & date offset',
    ],
    actionLabel: 'Open Calculator Suite',
  },
  'tool-world-clock': {
    icon: Globe,
    iconBg:
      'bg-sky-500/10 text-sky-700 border-sky-500/20 dark:bg-sky-400/14 dark:text-sky-300 dark:border-sky-400/25',
    capabilities: [
      '10 DST-aware global hubs',
      'Best work-overlap finder',
      'Copyable meeting invites',
      'Unix epoch & relative time',
    ],
    actionLabel: 'Open World Clock',
  },
  'tool-quick-notes': {
    icon: StickyNote,
    iconBg:
      'bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:bg-emerald-400/14 dark:text-emerald-300 dark:border-emerald-400/25',
    capabilities: [
      'Multi-note tags & pinning',
      'GFM tables & checklists',
      'Duplicate & export all .md',
      'Auto-saved locally',
    ],
    actionLabel: 'Open Notes Studio',
  },
  'tool-focus-timer': {
    icon: Timer,
    iconBg:
      'bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:bg-emerald-400/14 dark:text-emerald-300 dark:border-emerald-400/25',
    capabilities: [
      'Pomodoro, Deep & Custom',
      'Auto-cycle focus & break',
      'Live browser tab countdown',
      'Persistent task queue',
    ],
    actionLabel: 'Open Focus Timer',
  },
  'tool-qr-studio': {
    icon: QrCode,
    iconBg:
      'bg-violet-500/10 text-violet-700 border-violet-500/20 dark:bg-violet-400/14 dark:text-violet-300 dark:border-violet-400/25',
    capabilities: [
      '8 formats incl. Wi-Fi & Event',
      'WCAG contrast scanner check',
      '256–1024px PNG & vector SVG',
      'Zero-tracking offline build',
    ],
    actionLabel: 'Open QR Studio',
  },
  'tool-password-generator': {
    icon: KeyRound,
    iconBg:
      'bg-violet-500/10 text-violet-700 border-violet-500/20 dark:bg-violet-400/14 dark:text-violet-300 dark:border-violet-400/25',
    capabilities: [
      'Web Crypto CSPRNG',
      'Passwords, passphrases & PINs',
      'Local strength & crack audit',
      'Batch copy & .txt export',
    ],
    actionLabel: 'Open Security Lab',
  },
};

export interface QuickLaunchShortcut {
  label: string;
  path: string;
  entryId: string;
}

export const HERO_QUICK_LAUNCH: QuickLaunchShortcut[] = [
  {
    label: 'JSON & TypeScript',
    path: '/spaces/tools/structured-data-json-formatter',
    entryId: 'tool-json-inspector-spec',
  },
  {
    label: 'Color & WCAG',
    path: '/spaces/tools/color-converter-wcag-contrast',
    entryId: 'tool-color-contrast',
  },
  {
    label: 'QR Studio',
    path: '/spaces/tools/qr-code-studio',
    entryId: 'tool-qr-studio',
  },
  {
    label: 'Diff Compare',
    path: '/spaces/tools/text-compare-diff-checker',
    entryId: 'tool-text-diff',
  },
  {
    label: 'World Clock',
    path: '/spaces/tools/world-clock-timestamp-studio',
    entryId: 'tool-world-clock',
  },
];

export function getToolCatalogMeta(entryId: string): ToolCatalogMeta {
  return TOOL_CATALOG_META[entryId] ?? DEFAULT_TOOL_META;
}
