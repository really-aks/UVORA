import { FileToolPageFrame } from '../../components/files/shared/FileToolPageFrame';
import { PdfMarkupView } from '../../features/files/PdfMarkupView';
import { getFileProductCapability } from '../../lib/files/core';
import { LOCAL_NOTO_SANS_LICENSE_URL } from '../../lib/files/engines/pdfUnicodeFont';

export default function PdfMarkupPage() {
  const capability = getFileProductCapability('file-pdf-markup');

  return (
    <FileToolPageFrame capability={capability}>
      <div className="space-y-5">
        <PdfMarkupView />
        <p className="border-t uv-hairline pt-4 text-xs text-[#46536B] dark:text-[#94A3B8] leading-relaxed">
          Visual overlays (rectangles and ink strokes) do not redact underlying PDF text streams,
          and image stamps are not cryptographic PKI signatures. Unicode text embedding uses local
          unmodified Noto Sans Regular (
          <a
            href={LOCAL_NOTO_SANS_LICENSE_URL}
            target="_blank"
            rel="noreferrer"
            className="underline text-[#0F766E] dark:text-[#5EEAD4]"
          >
            SIL Open Font License 1.1
          </a>
          ).
        </p>
      </div>
    </FileToolPageFrame>
  );
}
