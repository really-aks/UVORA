import { FileToolPageFrame } from '../../components/files/shared/FileToolPageFrame';
import { FileInspectorHashView } from '../../features/files/FileInspectorHashView';
import { getFileProductCapability } from '../../lib/files/core';

export default function FileInspectorHashPage() {
  const capability = getFileProductCapability('file-inspector-hash');

  return (
    <FileToolPageFrame capability={capability}>
      <FileInspectorHashView />
    </FileToolPageFrame>
  );
}
