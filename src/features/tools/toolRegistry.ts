import { type ComponentType, type LazyExoticComponent, lazy } from 'react';

export interface RegisteredToolSpec {
  entryId: string;
  slug: string;
  shortActionLabel: string;
  component: LazyExoticComponent<ComponentType>;
}

/**
 * Typed, lazy-loaded registry mapping canonical Tool entry IDs to live
 * browser-side interactive components. Keeping these lazy ensures zero
 * tool UI code is bundled into the initial Home route chunk.
 */
export const TOOL_REGISTRY: Record<string, RegisteredToolSpec> = {
  'tool-file-workspace': {
    entryId: 'tool-file-workspace',
    slug: 'universal-file-workspace',
    shortActionLabel: 'Open File Workspace',
    component: lazy(() => import('./UniversalFileWorkspaceTool')),
  },
  'tool-text-formatter-spec': {
    entryId: 'tool-text-formatter-spec',
    slug: 'clean-text-case-formatter',
    shortActionLabel: 'Open Text Formatter',
    component: lazy(() => import('./TextFormatterTool')),
  },
  'tool-text-diff': {
    entryId: 'tool-text-diff',
    slug: 'text-compare-diff-checker',
    shortActionLabel: 'Open Draft Compare',
    component: lazy(() => import('./TextDiffTool')),
  },
  'tool-unit-converter-spec': {
    entryId: 'tool-unit-converter-spec',
    slug: 'everyday-unit-measurement-converter',
    shortActionLabel: 'Open Unit Converter',
    component: lazy(() => import('./UnitConverterTool')),
  },
  'tool-json-inspector-spec': {
    entryId: 'tool-json-inspector-spec',
    slug: 'structured-data-json-formatter',
    shortActionLabel: 'Open JSON Formatter',
    component: lazy(() => import('./JsonFormatterTool')),
  },
  'tool-encoding-uuid': {
    entryId: 'tool-encoding-uuid',
    slug: 'encoding-uuid-workbench',
    shortActionLabel: 'Open Encoding, Hash & UUID',
    component: lazy(() => import('./EncodingUuidTool')),
  },
  'tool-color-contrast': {
    entryId: 'tool-color-contrast',
    slug: 'color-converter-wcag-contrast',
    shortActionLabel: 'Open Color & Contrast Checker',
    component: lazy(() => import('./ColorContrastTool')),
  },
  'tool-math-date-calc': {
    entryId: 'tool-math-date-calc',
    slug: 'percentage-ratio-date-calculator',
    shortActionLabel: 'Open Calculators',
    component: lazy(() => import('./MathDateCalculatorTool')),
  },
  'tool-markdown-preview': {
    entryId: 'tool-markdown-preview',
    slug: 'safe-markdown-previewer',
    shortActionLabel: 'Open Markdown Previewer',
    component: lazy(() => import('./MarkdownPreviewTool')),
  },
  'tool-quick-notes': {
    entryId: 'tool-quick-notes',
    slug: 'quick-notes-scratchpad',
    shortActionLabel: 'Open Quick Notes',
    component: lazy(() => import('./QuickNotesTool')),
  },
  'tool-focus-timer': {
    entryId: 'tool-focus-timer',
    slug: 'focus-timer-task-board',
    shortActionLabel: 'Open Focus Timer',
    component: lazy(() => import('./FocusTimerTool')),
  },
  'tool-qr-studio': {
    entryId: 'tool-qr-studio',
    slug: 'qr-code-studio',
    shortActionLabel: 'Open QR Studio',
    component: lazy(() => import('./QrCodeStudioTool')),
  },
  'tool-password-generator': {
    entryId: 'tool-password-generator',
    slug: 'password-passphrase-generator',
    shortActionLabel: 'Open Password Generator',
    component: lazy(() => import('./PasswordGeneratorTool')),
  },
  'tool-regex-tester': {
    entryId: 'tool-regex-tester',
    slug: 'regex-tester-pattern-lab',
    shortActionLabel: 'Open Regex Lab',
    component: lazy(() => import('./RegexTesterTool')),
  },
  'tool-world-clock': {
    entryId: 'tool-world-clock',
    slug: 'world-clock-timestamp-studio',
    shortActionLabel: 'Open World Clock',
    component: lazy(() => import('./WorldClockTool')),
  },
};

export function getRegisteredTool(entryId: string): RegisteredToolSpec | undefined {
  return TOOL_REGISTRY[entryId];
}

export function isRegisteredWorkingTool(entryId: string): boolean {
  return Boolean(TOOL_REGISTRY[entryId]);
}
