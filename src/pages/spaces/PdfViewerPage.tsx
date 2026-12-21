import { FileToolPageFrame } from '../../components/files/shared/FileToolPageFrame';
import { PdfReaderView } from '../../features/files/PdfReaderView';
import { getFileProductCapability } from '../../lib/files/core';

export default function PdfViewerPage() {
  const capability = getFileProductCapability('file-pdf-viewer');

  return (
    <FileToolPageFrame capability={capability}>
      <PdfReaderView />
    </FileToolPageFrame>
  );
}
