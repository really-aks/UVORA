import { useEffect, useMemo, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import {
  ExportActionBar,
  FileDropzoneIntake,
  FileErrorAlert,
} from '../../components/files/shared';
import {
  type StructuredFileError,
  createStructuredFileError,
  exportTextFile,
  formatFileBytes,
  getFileProductCapability,
  ingestBrowserFiles,
} from '../../lib/files/core';
import { sanitizeUntrustedSvg } from '../../lib/files/engines/htmlSanitizer';
import {
  detectAnimatedGifBytes,
  formatAspectRatio,
  loadImageElementFromBlob,
  probeImageHasTransparency,
} from '../../lib/files/engines/imageFileEngine';

interface InspectedImage {
  fileName: string;
  sizeBytes: number;
  declaredMime: string;
  detectedFormat: string;
  detectedMime: string;
  extensionMismatch: boolean;
  mismatchExplanation: string | null;
  width: number;
  height: number;
  aspectRatio: string;
  megapixels: number;
  hasTransparency: boolean;
  isAnimatedGif: boolean;
  isSvg: boolean;
  svgSanitizationNote: string | null;
}

export function ImageInspectorView() {
  const capability = useMemo(() => getFileProductCapability('file-image-inspector'), []);
  const policy = useMemo(() => capability.buildIntakePolicy(), [capability]);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [info, setInfo] = useState<InspectedImage | null>(null);
  const [reportFormat, setReportFormat] = useState<'txt' | 'json'>('txt');
  const [error, setError] = useState<StructuredFileError | null>(null);
  const activeUrlRef = useRef<string | null>(null);

  const revokePreview = () => {
    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current);
      activeUrlRef.current = null;
    }
    setPreviewUrl(null);
  };

  useEffect(() => () => revokePreview(), []);

  const handleFilesSelected = async (files: File[]) => {
    setError(null);
    revokePreview();
    setInfo(null);

    const batch = await ingestBrowserFiles(files, policy);
    if (batch.rejected.length > 0) {
      setError(batch.rejected[0].error);
      return;
    }

    const record = batch.accepted[0];
    if (!record) return;

    const isSvg =
      record.inspection.detectedFormat === 'svg' ||
      record.originalName.toLowerCase().endsWith('.svg');

    try {
      let renderBlob: Blob = record.file;
      let svgSanitizationNote: string | null = null;
      let isAnimatedGif = false;

      if (isSvg) {
        const rawSvg = await record.file.text();
        const sanitized = sanitizeUntrustedSvg(rawSvg);
        renderBlob = new Blob([sanitized.safeHtml], { type: 'image/svg+xml' });
        if (
          sanitized.removedElements > 0 ||
          sanitized.removedAttributes > 0 ||
          sanitized.blockedExternalUrls > 0
        ) {
          svgSanitizationNote = `Removed ${sanitized.removedElements} unsafe element(s), ${sanitized.removedAttributes} attribute(s), and ${sanitized.blockedExternalUrls} external URL(s) before preview.`;
        } else {
          svgSanitizationNote = 'SVG sanitized and displayed inside an isolated image frame.';
        }
      } else if (record.inspection.detectedFormat === 'gif') {
        const bytes = new Uint8Array(await record.file.arrayBuffer());
        isAnimatedGif = detectAnimatedGifBytes(bytes);
      }

      const { img, revoke } = await loadImageElementFromBlob(renderBlob);
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      const hasTransparency = isSvg ? true : probeImageHasTransparency(img);
      revoke();

      const objUrl = URL.createObjectURL(renderBlob);
      activeUrlRef.current = objUrl;
      setPreviewUrl(objUrl);

      setInfo({
        fileName: record.originalName,
        sizeBytes: record.sizeBytes,
        declaredMime: record.declaredMime || 'Unreported',
        detectedFormat: record.inspection.detectedLabel,
        detectedMime: record.inspection.detectedMime,
        extensionMismatch: record.inspection.extensionMismatch,
        mismatchExplanation: record.inspection.mismatchExplanation ?? null,
        width,
        height,
        aspectRatio: formatAspectRatio(width, height),
        megapixels: Number(((width * height) / 1_000_000).toFixed(2)),
        hasTransparency,
        isAnimatedGif,
        isSvg,
        svgSanitizationNote,
      });
    } catch (err) {
      setError(
        createStructuredFileError(
          'CORRUPT_INPUT',
          err instanceof Error ? err.message : 'Unable to decode this image safely.'
        )
      );
    }
  };

  const reportContent = useMemo(() => {
    if (!info) return '';
    if (reportFormat === 'json') {
      return JSON.stringify(
        {
          tool: 'UVORA Image Viewer & Inspector',
          ...info,
          sizeFormatted: formatFileBytes(info.sizeBytes),
        },
        null,
        2
      );
    }
    return [
      'UVORA Image Inspection Report',
      '-----------------------------',
      `File: ${info.fileName}`,
      `File size: ${formatFileBytes(info.sizeBytes)} (${info.sizeBytes.toLocaleString()} bytes)`,
      `Dimensions: ${info.width} × ${info.height} px`,
      `Aspect ratio: ${info.aspectRatio}`,
      `Megapixels: ${info.megapixels} MP`,
      `Detected format: ${info.detectedFormat} (${info.detectedMime})`,
      `Declared MIME: ${info.declaredMime}`,
      `Transparency detected: ${info.hasTransparency ? 'Yes' : 'No (opaque)'}`,
      `Animated GIF: ${info.isAnimatedGif ? 'Yes (multiple frames detected)' : 'No'}`,
      info.extensionMismatch && info.mismatchExplanation
        ? `Mismatch notice: ${info.mismatchExplanation}`
        : 'Extension matches magic-byte header: Yes',
    ].join('\n');
  }, [info, reportFormat]);

  const handleClear = () => {
    revokePreview();
    setInfo(null);
    setError(null);
  };

  return (
    <div className="space-y-5">
      <FileDropzoneIntake
        policy={policy}
        compact={info !== null}
        title="Open an image to preview and inspect metadata"
        description="Inspects real magic-byte format, dimensions, aspect ratio, megapixels, transparency, and animated GIF status. SVGs are strictly sanitized."
        acceptedFormatsLabel="PNG, JPG, WebP, GIF, BMP, SVG"
        buttonLabel="Choose image"
        onFilesSelected={handleFilesSelected}
      />

      <FileErrorAlert error={error} onDismiss={() => setError(null)} />

      {info && previewUrl && (
        <>
          <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-[#081022] dark:text-slate-100 truncate">
                {info.fileName}
              </p>
              <Button variant="ghost" size="sm" onClick={handleClear}>
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                Clear
              </Button>
            </div>

            <div className="flex items-center justify-center rounded-[14px] border border-slate-200 dark:border-slate-800 bg-[repeating-conic-gradient(#cbd5e1_0%_25%,#f8fafc_0%_50%)] dark:bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] bg-[length:20px_20px] p-4 min-h-[220px] max-h-[460px] overflow-hidden">
              <img
                src={previewUrl}
                alt={`Preview of ${info.fileName}`}
                className="max-h-[420px] max-w-full object-contain rounded"
              />
            </div>

            {info.svgSanitizationNote && (
              <p className="text-xs text-slate-600 dark:text-slate-300">{info.svgSanitizationNote}</p>
            )}

            {info.extensionMismatch && info.mismatchExplanation && (
              <div className="rounded-[12px] border border-amber-400/50 bg-amber-50/90 dark:bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100">
                {info.mismatchExplanation}
              </div>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
              {[
                { label: 'Dimensions', value: `${info.width} × ${info.height} px` },
                { label: 'Aspect Ratio', value: info.aspectRatio },
                { label: 'Megapixels', value: `${info.megapixels} MP` },
                { label: 'File Size', value: formatFileBytes(info.sizeBytes) },
                { label: 'Detected Type', value: `${info.detectedFormat}` },
                { label: 'Detected MIME', value: info.detectedMime },
                { label: 'Declared MIME', value: info.declaredMime },
                { label: 'Transparency', value: info.hasTransparency ? 'Present (alpha channel)' : 'Opaque' },
                { label: 'Animation', value: info.isAnimatedGif ? 'Animated GIF detected' : 'Static image' },
              ].map((row) => (
                <div
                  key={row.label}
                  className="rounded-[12px] border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/45 px-3.5 py-2.5"
                >
                  <dt className="text-[11px] uppercase tracking-wide text-slate-600 dark:text-slate-400">
                    {row.label}
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs sm:text-sm text-[#081022] dark:text-slate-100 break-words">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="flex items-center gap-2" role="group" aria-label="Report format">
              <Button
                variant={reportFormat === 'txt' ? 'tinted' : 'ghost'}
                size="sm"
                onClick={() => setReportFormat('txt')}
                aria-pressed={reportFormat === 'txt'}
              >
                TXT report
              </Button>
              <Button
                variant={reportFormat === 'json' ? 'tinted' : 'ghost'}
                size="sm"
                onClick={() => setReportFormat('json')}
                aria-pressed={reportFormat === 'json'}
              >
                JSON report
              </Button>
            </div>
          </SurfaceCard>

          <ExportActionBar
            fileName={`${info.fileName.replace(/\.[^.]+$/, '') || 'image'}-report.${reportFormat}`}
            outputBytes={new TextEncoder().encode(reportContent).byteLength}
            sourceBytes={info.sizeBytes}
            primaryLabel={`Download .${reportFormat} report`}
            onExport={(name) =>
              exportTextFile(
                reportContent,
                name,
                reportFormat === 'json'
                  ? 'application/json;charset=utf-8'
                  : 'text/plain;charset=utf-8',
                { sourceBytes: info.sizeBytes }
              )
            }
            onCopy={async () => {
              try {
                await navigator.clipboard.writeText(reportContent);
                return true;
              } catch {
                return false;
              }
            }}
          />
        </>
      )}
    </div>
  );
}
