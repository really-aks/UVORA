import { FileToolPageFrame } from '../../components/files/shared/FileToolPageFrame';
import { PdfOrganizerView } from '../../features/files/PdfOrganizerView';
import { getFileProductCapability } from '../../lib/files/core';

export default function PdfOrganizerPage() {
  const capability = getFileProductCapability('file-pdf-organizer');

  return (
    <FileToolPageFrame capability={capability}>
      <PdfOrganizerView />
    </FileToolPageFrame>
  );
}
