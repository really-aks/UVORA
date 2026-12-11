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
  'tool-text-formatter-spec': {
    entryId: 'tool-text-formatter-spec',
    slug: 'clean-text-case-formatter',
    shortActionLabel: 'Open Text Formatter',
    component: lazy(() => import('./TextFormatterTool')),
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
    shortActionLabel: 'Open Encoding & UUID Tool',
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
};

export function getRegisteredTool(entryId: string): RegisteredToolSpec | undefined {
  return TOOL_REGISTRY[entryId];
}

export function isRegisteredWorkingTool(entryId: string): boolean {
  return Boolean(TOOL_REGISTRY[entryId]);
}
