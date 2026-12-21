import { FileToolPageFrame } from '../../components/files/shared/FileToolPageFrame';
import { PdfConvertView } from '../../features/files/PdfConvertView';
import { getFileProductCapability } from '../../lib/files/core';
import { LOCAL_NOTO_SANS_LICENSE_URL } from '../../lib/files/engines/pdfUnicodeFont';

export default function PdfConvertPage() {
  const capability = getFileProductCapability('file-pdf-convert');

  return (
    <FileToolPageFrame capability={capability}>
      <div className="space-y-5">
        <PdfConvertView />
        <p className="border-t uv-hairline pt-4 text-xs text-[#46536B] dark:text-[#94A3B8] leading-relaxed">
          PDF-to-image exports enforce device-tier page ceilings (mobile: 20 pages at 2x / 40 at
          1x; desktop: 60 at 2x / 120 at 1x) and 4096×4096 px canvas caps. Text/Markdown-to-PDF
          embeds local unmodified Noto Sans Regular (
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
