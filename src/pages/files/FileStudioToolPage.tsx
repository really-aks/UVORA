import { type ReactNode, Suspense, lazy } from 'react';
import { ErrorBoundary } from '../../app/layouts/ErrorBoundary';
import { FileToolPageFrame } from '../../components/files/shared';
import {
  type FileStudioProductId,
  getFileProductCapability,
} from '../../lib/files/core';

const PlainTextEditorView = lazy(() =>
  import('../../features/files/PlainTextEditorView').then((m) => ({ default: m.PlainTextEditorView }))
);
const DocxReaderView = lazy(() =>
  import('../../features/files/DocxReaderView').then((m) => ({ default: m.DocxReaderView }))
);
const TextUtilitiesView = lazy(() =>
  import('../../features/files/TextUtilitiesView').then((m) => ({ default: m.TextUtilitiesView }))
);
const CsvTsvViewerView = lazy(() =>
  import('../../features/files/CsvTsvViewerView').then((m) => ({ default: m.CsvTsvViewerView }))
);
const SpreadsheetViewerView = lazy(() =>
  import('../../features/files/SpreadsheetViewerView').then((m) => ({ default: m.SpreadsheetViewerView }))
);
const ImageInspectorView = lazy(() =>
  import('../../features/files/ImageInspectorView').then((m) => ({ default: m.ImageInspectorView }))
);
const ImageConverterView = lazy(() =>
  import('../../features/files/ImageConverterView').then((m) => ({ default: m.ImageConverterView }))
);
const FileCompareView = lazy(() =>
  import('../../features/files/FileCompareView').then((m) => ({ default: m.FileCompareView }))
);
const JsonFileFormatterView = lazy(() =>
  import('../../features/files/JsonFileFormatterView').then((m) => ({ default: m.JsonFileFormatterView }))
);
const XmlFormatterView = lazy(() =>
  import('../../features/files/XmlFormatterView').then((m) => ({ default: m.XmlFormatterView }))
);
const Base64UtilityView = lazy(() =>
  import('../../features/files/Base64UtilityView').then((m) => ({ default: m.Base64UtilityView }))
);

function ToolLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-[240px] flex items-center justify-center text-sm text-slate-600 dark:text-slate-400"
    >
      Loading tool…
    </div>
  );
}

function renderToolView(productId: FileStudioProductId): ReactNode {
  switch (productId) {
    case 'file-text-viewer':
      return <PlainTextEditorView />;
    case 'file-doc-reader-convert':
      return <DocxReaderView />;
    case 'file-text-utilities':
      return <TextUtilitiesView />;
    case 'file-csv-tsv-viewer':
      return <CsvTsvViewerView />;
    case 'file-table-studio':
      return <SpreadsheetViewerView />;
    case 'file-image-inspector':
      return <ImageInspectorView />;
    case 'file-image-converter':
      return <ImageConverterView />;
    case 'file-text-compare':
      return <FileCompareView />;
    case 'file-json-formatter':
      return <JsonFileFormatterView />;
    case 'file-xml-formatter':
      return <XmlFormatterView />;
    case 'file-base64-utility':
      return <Base64UtilityView />;
    default:
      return null;
  }
}

export function FileStudioToolPage({ productId }: { productId: FileStudioProductId }) {
  const capability = getFileProductCapability(productId);
  return (
    <FileToolPageFrame capability={capability}>
      <ErrorBoundary resetKey={productId} variant="route">
        <Suspense fallback={<ToolLoadingFallback />}>{renderToolView(productId)}</Suspense>
      </ErrorBoundary>
    </FileToolPageFrame>
  );
}
