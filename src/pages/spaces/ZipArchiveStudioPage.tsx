import { FileToolPageFrame } from '../../components/files/shared/FileToolPageFrame';
import { ZipArchiveStudioView } from '../../features/files/ZipArchiveStudioView';
import { getFileProductCapability } from '../../lib/files/core';

export default function ZipArchiveStudioPage() {
  const capability = getFileProductCapability('file-archive-inspector');

  return (
    <FileToolPageFrame capability={capability}>
      <ZipArchiveStudioView />
    </FileToolPageFrame>
  );
}
