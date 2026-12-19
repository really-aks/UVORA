import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { AlertTriangle, Archive, CheckCircle2, Lock, Trash2, Unlock } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import {
  ExportActionBar,
  FileDropzoneIntake,
  FileErrorAlert,
  TaskProgressBanner,
} from '../../components/files/shared';
import {
  type StructuredFileError,
  createStructuredFileError,
  detectDeviceProfileTier,
  exportMultiFileZip,
  exportSingleBlob,
  formatFileBytes,
  getFileProductCapability,
  ingestBrowserFiles,
  throwIfAborted,
  useFileTask,
} from '../../lib/files/core';
import {
  type ImageOutputFormat,
  DEFAULT_IMAGE_MAX_EDGE_DESKTOP,
  DEFAULT_IMAGE_MAX_EDGE_MOBILE,
  detectAnimatedGifBytes,
  getExtensionForImageMime,
  loadImageElementFromBlob,
  probeImageHasTransparency,
  renderTransformedImageBlob,
  validateImageTransformSpec,
} from '../../lib/files/engines/imageFileEngine';

type ToolMode = 'single' | 'batch';

interface LoadedImageItem {
  id: string;
  name: string;
  file: Blob;
  sizeBytes: number;
  width: number;
  height: number;
  hasTransparency: boolean;
  isAnimatedGif: boolean;
}

interface BatchConvertedResult {
  name: string;
  blob: Blob;
  sourceBytes: number;
}

export function ImageConverterView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode: ToolMode = searchParams.get('mode') === 'batch' ? 'batch' : 'single';
  const [mode, setMode] = useState<ToolMode>(initialMode);

  const capability = useMemo(() => getFileProductCapability('file-image-converter'), []);
  const deviceTier = useMemo(() => detectDeviceProfileTier(), []);
  const maxEdgePx =
    deviceTier === 'mobile' ? DEFAULT_IMAGE_MAX_EDGE_MOBILE : DEFAULT_IMAGE_MAX_EDGE_DESKTOP;
  const policy = useMemo(() => {
    const base = capability.buildIntakePolicy();
    return mode === 'single' ? { ...base, maxFiles: 1 } : base;
  }, [capability, mode]);

  const task = useFileTask<BatchConvertedResult[]>();

  const [items, setItems] = useState<LoadedImageItem[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const [outputFormat, setOutputFormat] = useState<ImageOutputFormat>('image/webp');
  const [quality, setQuality] = useState(0.85);
  const [jpegBg, setJpegBg] = useState('#FFFFFF');

  const [resizeMode, setResizeMode] = useState<'pixels' | 'percent'>('pixels');
  const [targetWidth, setTargetWidth] = useState(0);
  const [targetHeight, setTargetHeight] = useState(0);
  const [scalePercent, setScalePercent] = useState(100);
  const [lockAspect, setLockAspect] = useState(true);

  const [cropEnabled, setCropEnabled] = useState(false);
  const [cropX, setCropX] = useState(0);
  const [cropY, setCropY] = useState(0);
  const [cropW, setCropW] = useState(0);
  const [cropH, setCropH] = useState(0);

  const [singleResult, setSingleResult] = useState<{ blob: Blob; fileName: string } | null>(null);
  const [batchResults, setBatchResults] = useState<BatchConvertedResult[]>([]);
  const [error, setError] = useState<StructuredFileError | null>(null);

  useEffect(() => {
    const urlMode = searchParams.get('mode') === 'batch' ? 'batch' : 'single';
    setMode(urlMode);
  }, [searchParams]);

  const revokePreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl(null);
  };

  useEffect(() => () => revokePreview(), []);

  const primary = items[0] ?? null;

  const switchMode = (next: ToolMode) => {
    setMode(next);
    setSearchParams(next === 'batch' ? { mode: 'batch' } : {}, { replace: true });
    setItems([]);
    revokePreview();
    setSingleResult(null);
    setBatchResults([]);
    setError(null);
  };

  const resetGeometryForImage = (w: number, h: number) => {
    setTargetWidth(w);
    setTargetHeight(h);
    setScalePercent(100);
    setCropEnabled(false);
    setCropX(0);
    setCropY(0);
    setCropW(w);
    setCropH(h);
  };

  const handleFilesSelected = async (files: File[]) => {
    setError(null);
    setSingleResult(null);
    setBatchResults([]);

    const batch = await ingestBrowserFiles(files, policy);
    if (batch.rejected.length > 0 && batch.accepted.length === 0) {
      setError(batch.rejected[0].error);
      return;
    }

    const loaded: LoadedImageItem[] = [];
    for (let i = 0; i < batch.accepted.length; i += 1) {
      const rec = batch.accepted[i];
      try {
        let isAnimatedGif = false;
        if (rec.inspection.detectedFormat === 'gif') {
          isAnimatedGif = detectAnimatedGifBytes(new Uint8Array(await rec.file.arrayBuffer()));
        }
        const { img, revoke } = await loadImageElementFromBlob(rec.file);
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const hasTransparency = probeImageHasTransparency(img);
        revoke();
        loaded.push({
          id: rec.id,
          name: rec.originalName,
          file: rec.file,
          sizeBytes: rec.sizeBytes,
          width: w,
          height: h,
          hasTransparency,
          isAnimatedGif,
        });
      } catch {
        setError(
          createStructuredFileError('CORRUPT_INPUT', `Could not decode "${rec.originalName}".`)
        );
      }
    }

    if (loaded.length === 0) return;
    setItems(loaded);

    revokePreview();
    const first = loaded[0];
    const objUrl = URL.createObjectURL(first.file);
    previewUrlRef.current = objUrl;
    setPreviewUrl(objUrl);
    resetGeometryForImage(first.width, first.height);
  };

  const handleWidthChange = (val: number) => {
    const safe = Math.max(1, Math.round(val || 1));
    setTargetWidth(safe);
    if (lockAspect && primary) {
      const baseW = cropEnabled && cropW > 0 ? cropW : primary.width;
      const baseH = cropEnabled && cropH > 0 ? cropH : primary.height;
      setTargetHeight(Math.max(1, Math.round((safe * baseH) / baseW)));
    }
  };

  const handleHeightChange = (val: number) => {
    const safe = Math.max(1, Math.round(val || 1));
    setTargetHeight(safe);
    if (lockAspect && primary) {
      const baseW = cropEnabled && cropW > 0 ? cropW : primary.width;
      const baseH = cropEnabled && cropH > 0 ? cropH : primary.height;
      setTargetWidth(Math.max(1, Math.round((safe * baseW) / baseH)));
    }
  };

  const handlePercentChange = (pct: number) => {
    const safe = Math.max(1, Math.min(400, Math.round(pct || 100)));
    setScalePercent(safe);
    if (primary) {
      const baseW = cropEnabled && cropW > 0 ? cropW : primary.width;
      const baseH = cropEnabled && cropH > 0 ? cropH : primary.height;
      setTargetWidth(Math.max(1, Math.round((baseW * safe) / 100)));
      setTargetHeight(Math.max(1, Math.round((baseH * safe) / 100)));
    }
  };

  const handleConvertSingle = async () => {
    if (!primary) return;
    setError(null);
    const sx = cropEnabled ? Math.max(0, Math.round(cropX)) : 0;
    const sy = cropEnabled ? Math.max(0, Math.round(cropY)) : 0;
    const sw = cropEnabled ? Math.max(1, Math.round(cropW)) : primary.width;
    const sh = cropEnabled ? Math.max(1, Math.round(cropH)) : primary.height;
    const outW = resizeMode === 'percent' ? Math.max(1, Math.round((sw * scalePercent) / 100)) : targetWidth;
    const outH = resizeMode === 'percent' ? Math.max(1, Math.round((sh * scalePercent) / 100)) : targetHeight;

    const spec = {
      sourceWidth: primary.width,
      sourceHeight: primary.height,
      cropX: sx,
      cropY: sy,
      cropWidth: sw,
      cropHeight: sh,
      targetWidth: outW,
      targetHeight: outH,
      outputFormat,
      quality,
      jpegBackgroundHex: jpegBg,
      maxEdgePx,
    };

    const validation = validateImageTransformSpec(spec);
    if (!validation.ok) {
      setError(createStructuredFileError('UNKNOWN_ERROR', validation.error));
      return;
    }

    try {
      const rendered = await renderTransformedImageBlob(primary.file, spec);
      const ext = getExtensionForImageMime(outputFormat);
      const base = primary.name.replace(/\.[^.]+$/, '') || 'image';
      setSingleResult({ blob: rendered.blob, fileName: `${base}.${ext}` });
    } catch (err) {
      setError(
        createStructuredFileError(
          'UNKNOWN_ERROR',
          err instanceof Error ? err.message : 'Image conversion failed.'
        )
      );
    }
  };

  const handleConvertBatch = async () => {
    if (items.length === 0) return;
    setError(null);
    setBatchResults([]);
    const ext = getExtensionForImageMime(outputFormat);

    const outcome = await task.run(async (ctx) => {
      const converted: BatchConvertedResult[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        throwIfAborted(ctx.signal, `Converting ${item.name}`);
        ctx.reportProgress(i, items.length, `Converting ${i + 1} of ${items.length}: ${item.name}`);
        const scale = resizeMode === 'percent' ? scalePercent / 100 : 1;
        const outW = Math.max(1, Math.round(item.width * scale));
        const outH = Math.max(1, Math.round(item.height * scale));
        const rendered = await renderTransformedImageBlob(item.file, {
          sourceWidth: item.width,
          sourceHeight: item.height,
          cropX: 0,
          cropY: 0,
          cropWidth: item.width,
          cropHeight: item.height,
          targetWidth: outW,
          targetHeight: outH,
          outputFormat,
          quality,
          jpegBackgroundHex: jpegBg,
          maxEdgePx,
        });
        const base = item.name.replace(/\.[^.]+$/, '') || `image-${i + 1}`;
        converted.push({
          name: `${base}.${ext}`,
          blob: rendered.blob,
          sourceBytes: item.sizeBytes,
        });
        ctx.reportProgress(i + 1, items.length, `Converted ${i + 1} of ${items.length}`);
      }
      return converted;
    });

    if (outcome.phase === 'succeeded' && outcome.result) {
      setBatchResults(outcome.result);
    } else if (outcome.error && outcome.error.code !== 'CANCELLED') {
      setError(outcome.error);
    }
  };

  const handleDownloadBatchZip = async () => {
    if (batchResults.length === 0) return;
    await exportMultiFileZip(
      batchResults.map((r) => ({ name: r.name, data: r.blob })),
      'uvora-converted-images.zip',
      {
        sourceBytes: batchResults.reduce((acc, r) => acc + r.sourceBytes, 0),
      }
    );
  };

  const handleClear = () => {
    task.cancel();
    setItems([]);
    revokePreview();
    setSingleResult(null);
    setBatchResults([]);
    setError(null);
  };

  const anyAnimated = items.some((i) => i.isAnimatedGif);
  const anyTransparentToJpeg =
    outputFormat === 'image/jpeg' && items.some((i) => i.hasTransparency);

  const cropPreviewStyle = useMemo(() => {
    if (!primary || !cropEnabled) return null;
    const leftPct = Math.max(0, Math.min(100, (cropX / primary.width) * 100));
    const topPct = Math.max(0, Math.min(100, (cropY / primary.height) * 100));
    const widthPct = Math.max(0, Math.min(100 - leftPct, (cropW / primary.width) * 100));
    const heightPct = Math.max(0, Math.min(100 - topPct, (cropH / primary.height) * 100));
    return {
      left: `${leftPct}%`,
      top: `${topPct}%`,
      width: `${widthPct}%`,
      height: `${heightPct}%`,
    };
  }, [primary, cropEnabled, cropX, cropY, cropW, cropH]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Image conversion mode">
        <Button
          variant={mode === 'single' ? 'tinted' : 'ghost'}
          size="sm"
          onClick={() => switchMode('single')}
          aria-pressed={mode === 'single'}
        >
          Single image (convert, resize & crop)
        </Button>
        <Button
          variant={mode === 'batch' ? 'tinted' : 'ghost'}
          size="sm"
          onClick={() => switchMode('batch')}
          aria-pressed={mode === 'batch'}
        >
          Batch convert (up to 25 images)
        </Button>
      </div>

      <FileDropzoneIntake
        policy={policy}
        compact={items.length > 0}
        title={
          mode === 'batch'
            ? 'Drop up to 25 images to convert locally'
            : 'Open an image to convert, resize, or crop'
        }
        description={`Supports PNG, JPEG, WebP, GIF, and BMP inputs. Output caps: ${maxEdgePx.toLocaleString()} px max edge (${deviceTier}).`}
        acceptedFormatsLabel="PNG, JPG, WebP, GIF, BMP"
        buttonLabel={mode === 'batch' ? 'Choose images' : 'Choose image'}
        onFilesSelected={handleFilesSelected}
      />

      <TaskProgressBanner
        phase={task.snapshot.phase}
        progress={task.snapshot.progress}
        onCancel={task.cancel}
      />

      <FileErrorAlert error={error} onDismiss={() => setError(null)} />

      {items.length > 0 && (
        <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#081022] dark:text-slate-100 truncate">
                {mode === 'single' && primary
                  ? `${primary.name} (${primary.width} × ${primary.height} px)`
                  : `${items.length} image(s) queued`}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Source total: {formatFileBytes(items.reduce((s, i) => s + i.sizeBytes, 0))}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={handleClear}>
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Clear
            </Button>
          </div>

          {anyAnimated && (
            <div className="flex items-start gap-2 rounded-[12px] border border-amber-400/50 bg-amber-50/90 dark:bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-100">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <p>
                Animated GIF detected. Static image export saves the first frame only — animation
                frames are not preserved.
              </p>
            </div>
          )}

          {mode === 'single' && primary && previewUrl && (
            <div className="flex justify-center rounded-[14px] border border-slate-200 dark:border-slate-800 bg-[repeating-conic-gradient(#cbd5e1_0%_25%,#f8fafc_0%_50%)] dark:bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] bg-[length:20px_20px] p-4">
              <div className="relative inline-block max-w-full">
                <img
                  src={previewUrl}
                  alt={`Preview of ${primary.name}`}
                  className="max-h-[340px] max-w-full block rounded"
                />
                {cropPreviewStyle && (
                  <div
                    aria-hidden="true"
                    className="absolute border-2 border-[#3B82F6] bg-blue-500/15 pointer-events-none"
                    style={cropPreviewStyle}
                  />
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                Output Format
              </p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Output image format">
                {(
                  [
                    { mime: 'image/png', label: 'PNG' },
                    { mime: 'image/jpeg', label: 'JPEG' },
                    { mime: 'image/webp', label: 'WebP' },
                  ] as const
                ).map((opt) => (
                  <Button
                    key={opt.mime}
                    variant={outputFormat === opt.mime ? 'tinted' : 'secondary'}
                    size="sm"
                    onClick={() => setOutputFormat(opt.mime)}
                    aria-pressed={outputFormat === opt.mime}
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>

              {outputFormat !== 'image/png' && (
                <div className="space-y-1">
                  <label htmlFor="img-quality" className="text-xs text-slate-700 dark:text-slate-300">
                    Quality: <span className="font-mono font-semibold">{Math.round(quality * 100)}%</span>
                  </label>
                  <input
                    id="img-quality"
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full accent-[#2563EB]"
                  />
                </div>
              )}

              {anyTransparentToJpeg && (
                <div className="space-y-1.5 rounded-[12px] border border-amber-400/45 bg-amber-50/85 dark:bg-amber-950/35 p-3">
                  <p className="text-xs text-amber-950 dark:text-amber-100">
                    JPEG does not support transparency. Choose a background fill color:
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="JPEG background fill color"
                      value={jpegBg}
                      onChange={(e) => setJpegBg(e.target.value)}
                      className="h-9 w-12 rounded cursor-pointer border border-slate-300"
                    />
                    <span className="text-xs font-mono text-amber-950 dark:text-amber-100">
                      {jpegBg.toUpperCase()}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                Resize
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {mode === 'single' && (
                  <Button
                    variant={resizeMode === 'pixels' ? 'tinted' : 'ghost'}
                    size="sm"
                    onClick={() => setResizeMode('pixels')}
                  >
                    Pixels
                  </Button>
                )}
                <Button
                  variant={resizeMode === 'percent' ? 'tinted' : 'ghost'}
                  size="sm"
                  onClick={() => setResizeMode('percent')}
                >
                  Percent (%)
                </Button>
              </div>

              {resizeMode === 'percent' ? (
                <div className="space-y-1">
                  <label htmlFor="img-scale-pct" className="text-xs text-slate-700 dark:text-slate-300">
                    Scale percentage ({scalePercent}%)
                  </label>
                  <input
                    id="img-scale-pct"
                    type="number"
                    min={1}
                    max={400}
                    value={scalePercent}
                    onChange={(e) => handlePercentChange(Number(e.target.value))}
                    className="w-36 min-h-[44px] rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white/85 dark:bg-slate-900/75 px-3 text-sm font-mono"
                  />
                </div>
              ) : (
                <div className="flex flex-wrap items-end gap-3">
                  <div className="space-y-1">
                    <label htmlFor="img-w" className="block text-xs text-slate-700 dark:text-slate-300">
                      Width (px)
                    </label>
                    <input
                      id="img-w"
                      type="number"
                      min={1}
                      max={maxEdgePx}
                      value={targetWidth}
                      onChange={(e) => handleWidthChange(Number(e.target.value))}
                      className="w-28 min-h-[44px] rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white/85 dark:bg-slate-900/75 px-3 text-sm font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="img-h" className="block text-xs text-slate-700 dark:text-slate-300">
                      Height (px)
                    </label>
                    <input
                      id="img-h"
                      type="number"
                      min={1}
                      max={maxEdgePx}
                      value={targetHeight}
                      onChange={(e) => handleHeightChange(Number(e.target.value))}
                      className="w-28 min-h-[44px] rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white/85 dark:bg-slate-900/75 px-3 text-sm font-mono"
                    />
                  </div>
                  <Button
                    variant={lockAspect ? 'tinted' : 'secondary'}
                    size="sm"
                    onClick={() => setLockAspect((v) => !v)}
                    aria-pressed={lockAspect}
                  >
                    {lockAspect ? (
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {lockAspect ? 'Locked ratio' : 'Unlocked'}
                  </Button>
                </div>
              )}
            </div>
          </div>

          {mode === 'single' && primary && (
            <div className="space-y-3 border-t border-slate-200/75 dark:border-slate-800/75 pt-4">
              <label className="inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cropEnabled}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setCropEnabled(checked);
                    if (checked) {
                      setCropX(0);
                      setCropY(0);
                      setCropW(primary.width);
                      setCropH(primary.height);
                    }
                  }}
                  className="h-4 w-4 rounded accent-[#2563EB]"
                />
                Crop image before resizing
              </label>

              {cropEnabled && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { id: 'cx', label: 'X offset', val: cropX, set: setCropX, max: primary.width - 1 },
                    { id: 'cy', label: 'Y offset', val: cropY, set: setCropY, max: primary.height - 1 },
                    { id: 'cw', label: 'Crop width', val: cropW, set: setCropW, max: primary.width },
                    { id: 'ch', label: 'Crop height', val: cropH, set: setCropH, max: primary.height },
                  ].map((f) => (
                    <div key={f.id} className="space-y-1">
                      <label htmlFor={f.id} className="block text-xs text-slate-700 dark:text-slate-300">
                        {f.label}
                      </label>
                      <input
                        id={f.id}
                        type="number"
                        min={f.id.startsWith('c') && (f.id === 'cw' || f.id === 'ch') ? 1 : 0}
                        max={f.max}
                        value={f.val}
                        onChange={(e) => f.set(Number(e.target.value))}
                        className="w-full min-h-[44px] rounded-[12px] border border-slate-300 dark:border-slate-700 bg-white/85 dark:bg-slate-900/75 px-3 text-sm font-mono"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="pt-1">
            {mode === 'single' ? (
              <Button variant="primary" size="md" onClick={handleConvertSingle}>
                Convert image
              </Button>
            ) : (
              <Button
                variant="primary"
                size="md"
                disabled={task.isBusy}
                onClick={handleConvertBatch}
              >
                Convert {items.length} {items.length === 1 ? 'image' : 'images'}
              </Button>
            )}
          </div>
        </SurfaceCard>
      )}

      {mode === 'single' && singleResult && primary && (
        <ExportActionBar
          fileName={singleResult.fileName}
          outputBytes={singleResult.blob.size}
          sourceBytes={primary.sizeBytes}
          primaryLabel={`Download ${getExtensionForImageMime(outputFormat).toUpperCase()}`}
          lossyNotice={
            outputFormat === 'image/png'
              ? null
              : `Exported with ${Math.round(quality * 100)}% lossy compression.`
          }
          onExport={(name) =>
            exportSingleBlob(singleResult.blob, name, { sourceBytes: primary.sizeBytes })
          }
        />
      )}

      {mode === 'batch' && batchResults.length > 0 && (
        <SurfaceCard variant="solid" className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              <span>Converted {batchResults.length} image(s)</span>
            </div>
            <Button variant="primary" size="md" onClick={handleDownloadBatchZip}>
              <Archive className="w-4 h-4" aria-hidden="true" />
              Download all as ZIP
            </Button>
          </div>
          <ul className="divide-y divide-slate-200/75 dark:divide-slate-800/75 text-sm">
            {batchResults.map((res, idx) => (
              <li
                key={`${res.name}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs sm:text-sm text-[#081022] dark:text-slate-100 truncate">
                    {res.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatFileBytes(res.sourceBytes)} → {formatFileBytes(res.blob.size)}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => exportSingleBlob(res.blob, res.name, { sourceBytes: res.sourceBytes })}
                >
                  Download
                </Button>
              </li>
            ))}
          </ul>
        </SurfaceCard>
      )}
    </div>
  );
}
