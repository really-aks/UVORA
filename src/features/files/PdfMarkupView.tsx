import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eraser,
  FileText,
  Highlighter,
  MousePointer2,
  PenTool,
  Pencil,
  SlidersHorizontal,
  Square,
  Stamp,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ExportActionBar,
  FileDropzoneIntake,
  FileErrorAlert,
  TaskProgressBanner,
} from '../../components/files/shared';
import { Button } from '../../components/ui/Button';
import { SurfaceCard } from '../../components/ui/SurfaceCard';
import {
  ObjectUrlRegistry,
  type StructuredFileError,
  buildExportFilename,
  createStructuredFileError,
  exportSingleBlob,
  formatFileBytes,
  getDeviceFileLimits,
  getFileProductCapability,
  normalizeUnknownFileError,
  useFileTask,
} from '../../lib/files/core';
import {
  type PdfDocumentSession,
  computePdfFitScale,
  loadPdfDocumentSession,
  normalizePdfRotation,
  validatePdfInputPreRead,
} from '../../lib/files/engines/pdfDocumentEngine';
import {
  type NormalizedPoint,
  type OverlayAnchorPosition,
  clamp01,
  simplifyNormalizedStroke,
} from '../../lib/files/engines/pdfGeometryEngine';
import {
  type PageNumberFormat,
  type PdfHeaderFooterConfig,
  type PdfMarkupAnnotation,
  type PdfMarkupExportResult,
  type PdfMarkupTool,
  type PdfPageNumberConfig,
  type PdfWatermarkConfig,
  clearAnnotationsOnPage,
  computeClampedTextPopoverPosition,
  computePreviewStrokeWidthPx,
  exportMarkedUpPdf,
  formatPageNumberLabel,
  getWatermarkPreviewCenters,
  undoLastAnnotationOnPage,
  validateSignatureImageBytes,
} from '../../lib/files/engines/pdfMarkupEngine';
import {
  LOCAL_NOTO_SANS_LICENSE_URL,
  validatePdfUnicodeText,
} from '../../lib/files/engines/pdfUnicodeFont';

const MARKUP_COLORS = [
  { id: 'yellow', hex: '#FACC15', label: 'Yellow' },
  { id: 'cyan', hex: '#06B6D4', label: 'Cyan' },
  { id: 'blue', hex: '#2563EB', label: 'Blue' },
  { id: 'rose', hex: '#E11D48', label: 'Rose' },
  { id: 'emerald', hex: '#10B981', label: 'Emerald' },
  { id: 'ink', hex: '#0F172A', label: 'Dark Ink' },
] as const;

const SIZE_PRESETS = [
  { id: 'sm', label: 'S', strokePt: 1.75, fontSizePt: 11 },
  { id: 'md', label: 'M', strokePt: 3, fontSizePt: 14 },
  { id: 'lg', label: 'L', strokePt: 5, fontSizePt: 19 },
] as const;

const ZOOM_LEVELS = [0.4, 0.5, 0.75, 1, 1.25, 1.5, 2] as const;

interface ActiveSignatureAsset {
  bytes: Uint8Array;
  format: 'png' | 'jpeg';
  previewUrl: string;
  aspectRatio: number;
  label: string;
}

interface LoadedMarkupPdf {
  fileName: string;
  bytes: Uint8Array;
  handle: PdfDocumentSession;
}

interface PendingTextAnchor {
  pageIndex: number;
  x: number;
  y: number;
  stageAnchorX: number;
  stageAnchorY: number;
  stageWidth: number;
  stageHeight: number;
}

let markupUid = 0;
function nextMarkupId(prefix: string): string {
  markupUid += 1;
  return `${prefix}-${Date.now()}-${markupUid}`;
}

export function PdfMarkupView() {
  const capability = useMemo(() => getFileProductCapability('file-pdf-markup'), []);
  const limits = useMemo(() => getDeviceFileLimits(), []);
  const intakePolicy = useMemo(() => capability.buildIntakePolicy(limits.tier), [capability, limits.tier]);

  const urlRegistryRef = useRef<ObjectUrlRegistry | null>(null);
  if (!urlRegistryRef.current) {
    urlRegistryRef.current = new ObjectUrlRegistry();
  }

  const [docState, setDocState] = useState<LoadedMarkupPdf | null>(null);
  const [loadError, setLoadError] = useState<StructuredFileError | null>(null);
  const [isLoadingDoc, setIsLoadingDoc] = useState(false);

  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [zoomMode, setZoomMode] = useState<'fit' | 'custom'>('fit');
  const [zoom, setZoom] = useState<number>(1);
  const [viewportResizeTick, setViewportResizeTick] = useState(0);
  const [renderedSize, setRenderedSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  const [activeTool, setActiveTool] = useState<PdfMarkupTool>('view');
  const [activeColor, setActiveColor] = useState<string>(MARKUP_COLORS[2].hex);
  const [sizePresetId, setSizePresetId] = useState<'sm' | 'md' | 'lg'>('md');
  const [annotations, setAnnotations] = useState<PdfMarkupAnnotation[]>([]);

  // Live drag drawing state
  const [draftRect, setDraftRect] = useState<{
    startX: number;
    startY: number;
    currX: number;
    currY: number;
  } | null>(null);
  const [draftStroke, setDraftStroke] = useState<NormalizedPoint[] | null>(null);
  const activePointerIdRef = useRef<number | null>(null);

  // Inline accessible text note popover (zero window.prompt)
  const [pendingTextAnchor, setPendingTextAnchor] = useState<PendingTextAnchor | null>(null);
  const [pendingTextValue, setPendingTextValue] = useState('');
  const [textGlyphWarning, setTextGlyphWarning] = useState<string | null>(null);

  // Visual Signature Stamp state (RAM-only, never persisted to localStorage)
  const [signatureDrawerOpen, setSignatureDrawerOpen] = useState(false);
  const [activeSignature, setActiveSignature] = useState<ActiveSignatureAsset | null>(null);
  const [signatureError, setSignatureError] = useState<string | null>(null);
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sigDrawingRef = useRef(false);
  const sigHasInkRef = useRef(false);
  const sigUploadRef = useRef<HTMLInputElement | null>(null);

  // Document-wide overlays & metadata drawer
  const [overlaysPanelOpen, setOverlaysPanelOpen] = useState(false);
  const [pageNumbers, setPageNumbers] = useState<PdfPageNumberConfig>({
    enabled: false,
    position: 'bottom-center',
    format: 'slash',
    startNumber: 1,
    fontSizePt: 10,
    colorHex: '#334155',
    opacity: 0.85,
  });
  const [watermark, setWatermark] = useState<PdfWatermarkConfig>({
    enabled: false,
    text: 'DRAFT',
    fontSizePt: 46,
    colorHex: '#475569',
    opacity: 0.2,
    angleDegrees: 35,
    layout: 'diagonal-center',
  });
  const [headerFooter, setHeaderFooter] = useState<PdfHeaderFooterConfig>({
    enabled: false,
    headerText: '',
    footerText: '',
    headerPosition: 'top-center',
    footerPosition: 'bottom-left',
    fontSizePt: 9,
    colorHex: '#475569',
    opacity: 0.85,
  });
  const [metaTitle, setMetaTitle] = useState('');
  const [metaAuthor, setMetaAuthor] = useState('');
  const [metaSubject, setMetaSubject] = useState('');
  const [metaKeywords, setMetaKeywords] = useState('');

  const [exportFilename, setExportFilename] = useState('document-marked.pdf');
  const exportTask = useFileTask<PdfMarkupExportResult>();

  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const textPopoverRef = useRef<HTMLDivElement | null>(null);
  const activePreset = useMemo(
    () => SIZE_PRESETS.find((p) => p.id === sizePresetId) ?? SIZE_PRESETS[1],
    [sizePresetId]
  );

  // Re-clamp & center open Text Note popover when it opens or viewport rotates/resizes
  useEffect(() => {
    if (!pendingTextAnchor) return;
    const scrollTimer = window.setTimeout(() => {
      textPopoverRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 40);
    const onResize = () => {
      const stageRect = stageWrapperRef.current?.getBoundingClientRect();
      if (!stageRect) return;
      setPendingTextAnchor((prev) =>
        prev
          ? {
              ...prev,
              stageWidth: stageRect.width,
              stageHeight: stageRect.height,
            }
          : null
      );
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.clearTimeout(scrollTimer);
      window.removeEventListener('resize', onResize);
    };
  }, [pendingTextAnchor !== null]);

  // Recompute Fit-to-Width zoom on resize or orientation change when in fit mode
  useEffect(() => {
    if (!docState || zoomMode !== 'fit') return;
    let rafId: number | null = null;
    const onResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        setViewportResizeTick((t) => t + 1);
      });
    };
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [docState, zoomMode]);

  // Reset in-flight draft shapes and pointer tracking if active tool or page switches
  useEffect(() => {
    activePointerIdRef.current = null;
    setDraftRect(null);
    setDraftStroke(null);
  }, [activeTool, currentPageIndex]);

  // Clean up PDF.js handle and managed blob URLs on unmount
  const docHandleRef = useRef<PdfDocumentSession | null>(null);
  useEffect(() => {
    docHandleRef.current = docState?.handle ?? null;
  }, [docState]);

  useEffect(() => {
    const registry = urlRegistryRef.current;
    return () => {
      if (docHandleRef.current) {
        void docHandleRef.current.destroy();
        docHandleRef.current = null;
      }
      registry?.revokeAll();
    };
  }, []);

  const resetDocumentSession = useCallback(async () => {
    exportTask.reset();
    if (docHandleRef.current) {
      await docHandleRef.current.destroy();
      docHandleRef.current = null;
    }
    setDocState(null);
    setAnnotations([]);
    setCurrentPageIndex(0);
    setPendingTextAnchor(null);
    setPendingTextValue('');
    setTextGlyphWarning(null);
    setDraftRect(null);
    setDraftStroke(null);
    setLoadError(null);
  }, [exportTask]);

  const openPdfBytes = useCallback(
    async (bytes: Uint8Array, fileName: string) => {
      setIsLoadingDoc(true);
      setLoadError(null);
      exportTask.reset();
      try {
        await validatePdfInputPreRead(bytes, fileName, limits);

        const handle = await loadPdfDocumentSession(bytes, {
          fileName,
          limits,
        });

        if (handle.metadata.isEncrypted) {
          await handle.destroy();
          throw createStructuredFileError(
            'ENCRYPTED_FILE',
            'Password-protected PDFs cannot be modified or annotated locally without first unlocking them.'
          );
        }

        if (docHandleRef.current) {
          await docHandleRef.current.destroy();
        }
        docHandleRef.current = handle;

        setDocState({ fileName, bytes, handle });
        setCurrentPageIndex(0);
        setZoomMode('fit');
        setZoom(1);
        setAnnotations([]);
        setActiveTool('view');
        setPendingTextAnchor(null);
        setExportFilename(buildExportFilename(fileName, 'marked', 'pdf'));
        setMetaTitle(handle.metadata.title ?? '');
        setMetaAuthor(handle.metadata.author ?? '');
        setMetaSubject(handle.metadata.subject ?? '');
        setMetaKeywords('');
      } catch (err) {
        setLoadError(normalizeUnknownFileError(err));
      } finally {
        setIsLoadingDoc(false);
      }
    },
    [exportTask, limits]
  );

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;
      try {
        const buf = await file.arrayBuffer();
        await openPdfBytes(new Uint8Array(buf), file.name);
      } catch (err) {
        setLoadError(normalizeUnknownFileError(err));
      }
    },
    [openPdfBytes]
  );

  // Render active PDF page to canvas (auto-fitting width on open/resize when in fit mode)
  useEffect(() => {
    if (!docState || !canvasRef.current) return;
    let cancelled = false;
    const controller = new AbortController();

    const render = async () => {
      try {
        let resolvedScale = zoom;
        if (zoomMode === 'fit') {
          const dims = await docState.handle.getPageDimensions(currentPageIndex);
          if (cancelled || controller.signal.aborted) return;
          const rot = normalizePdfRotation(dims.rotation);
          const swap = rot === 90 || rot === 270;
          const visualW = swap ? dims.heightPt : dims.widthPt;
          const visualH = swap ? dims.widthPt : dims.heightPt;
          const container = stageWrapperRef.current;
          const availW = container ? Math.max(160, container.clientWidth - 28) : 640;
          const availH =
            typeof window !== 'undefined' ? Math.max(320, window.innerHeight * 0.65) : 700;
          resolvedScale = computePdfFitScale(visualW, visualH, availW, availH, 'fit-width', 0.25, 1.5);
          if (Math.abs(resolvedScale - zoom) > 0.01) {
            setZoom(resolvedScale);
          }
        }

        const canvas = canvasRef.current;
        if (!canvas || cancelled || controller.signal.aborted) return;
        const res = await docState.handle.renderPageToCanvas(currentPageIndex, canvas, {
          scale: resolvedScale,
          extraRotation: 0,
          limits,
          signal: controller.signal,
        });
        if (!cancelled && res) {
          setRenderedSize({ width: res.cssWidth, height: res.cssHeight });
        }
      } catch {
        // Cancellation errors during fast page flips are expected
      }
    };

    void render();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [docState, currentPageIndex, zoom, zoomMode, limits, viewportResizeTick]);

  // Keyboard Undo (Ctrl/Cmd + Z) on active page
  const handleUndoPage = useCallback(() => {
    setAnnotations((prev) => undoLastAnnotationOnPage(prev, currentPageIndex));
  }, [currentPageIndex]);

  const handleClearPage = useCallback(() => {
    setAnnotations((prev) => clearAnnotationsOnPage(prev, currentPageIndex));
  }, [currentPageIndex]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!docState) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.shiftKey) {
        event.preventDefault();
        handleUndoPage();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [docState, handleUndoPage]);

  // Normalized coordinates helper relative to rendered PDF overlay box
  const getNormalizedPointer = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>): NormalizedPoint | null => {
      const el = overlayRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      return {
        x: clamp01((event.clientX - rect.left) / rect.width),
        y: clamp01((event.clientY - rect.top) / rect.height),
      };
    },
    []
  );

  const handleOverlayPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!docState || activeTool === 'view') return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;

    const pt = getNormalizedPointer(event);
    if (!pt) return;

    if (activeTool === 'text') {
      event.preventDefault();
      const stageRect = stageWrapperRef.current?.getBoundingClientRect();
      setPendingTextAnchor({
        pageIndex: currentPageIndex,
        x: pt.x,
        y: pt.y,
        stageAnchorX: stageRect ? event.clientX - stageRect.left : pt.x * renderedSize.width,
        stageAnchorY: stageRect ? event.clientY - stageRect.top : pt.y * renderedSize.height,
        stageWidth: stageRect?.width ?? renderedSize.width,
        stageHeight: stageRect?.height ?? renderedSize.height,
      });
      setPendingTextValue('');
      setTextGlyphWarning(null);
      return;
    }

    if (activeTool === 'signature') {
      event.preventDefault();
      if (!activeSignature) {
        setSignatureDrawerOpen(true);
        return;
      }
      const stampWidthNorm = 0.24;
      const pageAspect =
        renderedSize.height > 0 ? renderedSize.width / renderedSize.height : 0.72;
      const stampHeightNorm = Math.max(
        0.04,
        Math.min(0.32, (stampWidthNorm * pageAspect) / Math.max(0.4, activeSignature.aspectRatio))
      );
      const x = clamp01(Math.min(1 - stampWidthNorm, pt.x - stampWidthNorm / 2));
      const y = clamp01(Math.min(1 - stampHeightNorm, pt.y - stampHeightNorm / 2));

      setAnnotations((prev) => [
        ...prev,
        {
          id: nextMarkupId('sig'),
          kind: 'signature',
          pageIndex: currentPageIndex,
          rect: { x, y, width: stampWidthNorm, height: stampHeightNorm },
          imageBytes: activeSignature.bytes,
          imageFormat: activeSignature.format,
          label: activeSignature.label,
        },
      ]);
      return;
    }

    event.preventDefault();
    activePointerIdRef.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);

    if (activeTool === 'freehand') {
      setDraftStroke([pt]);
    } else if (activeTool === 'highlight' || activeTool === 'rect') {
      setDraftRect({ startX: pt.x, startY: pt.y, currX: pt.x, currY: pt.y });
    }
  };

  const handleOverlayPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== event.pointerId) return;
    const pt = getNormalizedPointer(event);
    if (!pt) return;

    if (activeTool === 'freehand') {
      setDraftStroke((prev) => {
        if (!prev || prev.length === 0) return [pt];
        const last = prev[prev.length - 1];
        const dx = pt.x - last.x;
        const dy = pt.y - last.y;
        // Minimum ~2px normalized delta threshold to prevent noisy point explosion
        if (dx * dx + dy * dy < 0.000008) return prev;
        return [...prev, pt];
      });
    } else if (activeTool === 'highlight' || activeTool === 'rect') {
      setDraftRect((prev) => (prev ? { ...prev, currX: pt.x, currY: pt.y } : null));
    }
  };

  const finalizeActiveDrawing = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== event.pointerId) return;
    activePointerIdRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // ignore if not captured
    }

    if (activeTool === 'freehand' && draftStroke && draftStroke.length >= 2) {
      const simplified = simplifyNormalizedStroke(draftStroke);
      if (simplified.length >= 2) {
        setAnnotations((prev) => [
          ...prev,
          {
            id: nextMarkupId('ink'),
            kind: 'freehand',
            pageIndex: currentPageIndex,
            points: simplified,
            colorHex: activeColor,
            strokeWidthPt: activePreset.strokePt,
            opacity: 0.95,
          },
        ]);
      }
      setDraftStroke(null);
      return;
    }

    if ((activeTool === 'highlight' || activeTool === 'rect') && draftRect) {
      const x = Math.min(draftRect.startX, draftRect.currX);
      const y = Math.min(draftRect.startY, draftRect.currY);
      const width = Math.abs(draftRect.currX - draftRect.startX);
      const height = Math.abs(draftRect.currY - draftRect.startY);

      if (width >= 0.01 && height >= 0.008) {
        if (activeTool === 'highlight') {
          setAnnotations((prev) => [
            ...prev,
            {
              id: nextMarkupId('hl'),
              kind: 'highlight',
              pageIndex: currentPageIndex,
              rect: { x, y, width, height },
              colorHex: activeColor,
              opacity: 0.34,
            },
          ]);
        } else {
          setAnnotations((prev) => [
            ...prev,
            {
              id: nextMarkupId('box'),
              kind: 'rect',
              pageIndex: currentPageIndex,
              rect: { x, y, width, height },
              colorHex: activeColor,
              strokeWidthPt: activePreset.strokePt,
              opacity: 0.95,
            },
          ]);
        }
      }
      setDraftRect(null);
    }
  };

  const handleCommitTextNote = async () => {
    if (!pendingTextAnchor) return;
    const trimmed = pendingTextValue.trim();
    if (!trimmed) {
      setPendingTextAnchor(null);
      return;
    }

    // Check Unicode glyph coverage upfront so the user sees an accurate message immediately
    try {
      const report = await validatePdfUnicodeText(trimmed);
      if (!report.supported) {
        const list = report.unsupportedGlyphs
          .slice(0, 6)
          .map((g) => `"${g.char}" (${g.codePointHex})`)
          .join(', ');
        setTextGlyphWarning(
          `Unsupported glyph(s) for local Noto Sans font: ${list}. Remove them before placing so nothing is silently altered.`
        );
        return;
      }
    } catch {
      // Allow placement; full validation will run again during export
    }

    setAnnotations((prev) => [
      ...prev,
      {
        id: nextMarkupId('txt'),
        kind: 'text',
        pageIndex: pendingTextAnchor.pageIndex,
        x: pendingTextAnchor.x,
        y: pendingTextAnchor.y,
        text: trimmed,
        colorHex: activeColor,
        fontSizePt: activePreset.fontSizePt,
      },
    ]);
    setPendingTextAnchor(null);
    setPendingTextValue('');
    setTextGlyphWarning(null);
  };

  // Visual Signature Pad handlers
  const handleSigPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    event.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    sigDrawingRef.current = true;
    sigHasInkRef.current = true;
    canvas.setPointerCapture(event.pointerId);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo((event.clientX - rect.left) * scaleX, (event.clientY - rect.top) * scaleY);
  };

  const handleSigPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!sigDrawingRef.current) return;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineTo((event.clientX - rect.left) * scaleX, (event.clientY - rect.top) * scaleY);
    ctx.stroke();
  };

  const handleSigPointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!sigDrawingRef.current) return;
    sigDrawingRef.current = false;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // ignore
    }
  };

  const handleClearSigPad = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    sigHasInkRef.current = false;
    setSignatureError(null);
  };

  const handleUseDrawnSignature = async () => {
    const canvas = sigCanvasRef.current;
    if (!canvas || !sigHasInkRef.current) {
      setSignatureError('Draw a visual signature mark on the pad first, or upload a PNG/JPG image.');
      return;
    }
    setSignatureError(null);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) {
      setSignatureError('Could not capture drawn signature PNG.');
      return;
    }
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const registry = urlRegistryRef.current!;
    if (activeSignature) {
      registry.revoke(activeSignature.previewUrl);
    }
    const previewUrl = registry.create(blob);
    setActiveSignature({
      bytes,
      format: 'png',
      previewUrl,
      aspectRatio: canvas.width / Math.max(1, canvas.height),
      label: 'drawn-visual-signature.png',
    });
    setActiveTool('signature');
    setSignatureDrawerOpen(false);
  };

  const handleUploadSignatureImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setSignatureError(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const fmt = validateSignatureImageBytes(bytes, file.name);
      const blob = new Blob([bytes], { type: fmt === 'png' ? 'image/png' : 'image/jpeg' });
      const registry = urlRegistryRef.current!;
      const previewUrl = registry.create(blob);

      // Measure natural aspect ratio cleanly
      const aspectRatio = await new Promise<number>((resolve) => {
        const img = new Image();
        img.onload = () => {
          resolve(img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 2.5);
        };
        img.onerror = () => resolve(2.5);
        img.src = previewUrl;
      });

      if (activeSignature) {
        registry.revoke(activeSignature.previewUrl);
      }
      setActiveSignature({
        bytes,
        format: fmt,
        previewUrl,
        aspectRatio,
        label: file.name,
      });
      setActiveTool('signature');
      setSignatureDrawerOpen(false);
    } catch (err) {
      setSignatureError(normalizeUnknownFileError(err).detail);
    }
  };

  const handleExportPdf = async (sanitizedName: string) => {
    if (!docState) return;
    const snapshot = await exportTask.run(
      async (ctx) => {
        const result = await exportMarkedUpPdf({
          sourceBytes: docState.bytes,
          sourceFileName: docState.fileName,
          outputFileName: sanitizedName,
          annotations,
          pageNumbers,
          watermark,
          headerFooter,
          metadata: {
            title: metaTitle,
            author: metaAuthor,
            subject: metaSubject,
            keywords: metaKeywords,
          },
          limits,
          signal: ctx.signal,
          onProgress: ctx.reportProgress,
        });
        return result;
      },
      'Preparing annotated PDF…'
    );

    if (snapshot.phase === 'succeeded' && snapshot.result) {
      exportSingleBlob(snapshot.result.blob, snapshot.result.summary.fileName, {
        sourceBytes: docState.bytes.byteLength,
        lossyNotice: snapshot.result.summary.lossyNotice,
      });
    }
  };

  const pageAnnotations = useMemo(
    () => annotations.filter((item) => item.pageIndex === currentPageIndex),
    [annotations, currentPageIndex]
  );

  const pageCount = docState?.handle.pageCount ?? 0;
  const pageNumberPreviewLabel = useMemo(() => {
    if (!pageNumbers.enabled || pageCount === 0) return null;
    const startNum = Math.max(0, Math.floor(pageNumbers.startNumber || 1));
    return formatPageNumberLabel(startNum + currentPageIndex, startNum + pageCount - 1, pageNumbers.format);
  }, [pageNumbers, currentPageIndex, pageCount]);

  const isDrawingMode = activeTool !== 'view';

  if (!docState) {
    return (
      <div className="space-y-4">
        <FileDropzoneIntake
          policy={intakePolicy}
          title="Drop a PDF to annotate, stamp, watermark, or add page numbers"
          description="100% browser-local RAM processing. Source PDFs are never uploaded or overwritten."
          acceptedFormatsLabel="Unencrypted PDF (.pdf)"
          disabled={isLoadingDoc}
          onFilesSelected={handleFilesSelected}
        />

        {loadError && (
          <FileErrorAlert
            error={loadError}
            onDismiss={() => setLoadError(null)}
          />
        )}

        <div className="rounded-[14px] border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5 text-xs text-slate-600 dark:text-slate-300 space-y-1">
          <p className="font-semibold text-slate-800 dark:text-slate-100">
            Local Unicode Font &amp; Honesty Notice
          </p>
          <p>
            Text notes, watermarks, headers/footers, and page numbers embed local{' '}
            <span className="font-medium">Noto Sans Regular</span> (
            <a
              href={LOCAL_NOTO_SANS_LICENSE_URL}
              target="_blank"
              rel="noreferrer"
              className="underline text-blue-600 dark:text-blue-400"
            >
              SIL OFL 1.1
            </a>
            ) with subsetting—supporting Latin, accented Latin/Latin-Extended (Ł, Café), Greek, Cyrillic, and currency symbols (₹, €, £, $). Unsupported scripts (CJK, Devanagari, Arabic, emoji) report an explicit error instead of silently removing text.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top File & Page Navigation Bar */}
      <SurfaceCard variant="subtle" className="p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#081022] dark:text-white truncate">
              {docState.fileName}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {pageCount} {pageCount === 1 ? 'page' : 'pages'} · {formatFileBytes(docState.bytes.byteLength)} ·{' '}
              {annotations.length} {annotations.length === 1 ? 'markup item' : 'markup items'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-[12px] border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 p-1">
            <button
              type="button"
              onClick={() => setCurrentPageIndex((p) => Math.max(0, p - 1))}
              disabled={currentPageIndex === 0}
              aria-label="Previous page"
              className="min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-[9px] inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
              Page {currentPageIndex + 1} / {pageCount}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPageIndex((p) => Math.min(pageCount - 1, p + 1))}
              disabled={currentPageIndex >= pageCount - 1}
              aria-label="Next page"
              className="min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-[9px] inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="inline-flex items-center gap-1 rounded-[12px] border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 p-1">
            <button
              type="button"
              onClick={() => {
                const lower = ZOOM_LEVELS.filter((z) => z < zoom - 0.02);
                const nextZoom = lower.length > 0 ? lower[lower.length - 1] : ZOOM_LEVELS[0];
                setZoomMode('custom');
                setZoom(nextZoom);
              }}
              disabled={zoom <= ZOOM_LEVELS[0]}
              aria-label="Zoom out"
              className="min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-[9px] inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="px-1.5 text-xs font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => {
                const higher = ZOOM_LEVELS.filter((z) => z > zoom + 0.02);
                const nextZoom = higher.length > 0 ? higher[0] : ZOOM_LEVELS[ZOOM_LEVELS.length - 1];
                setZoomMode('custom');
                setZoom(nextZoom);
              }}
              disabled={zoom >= ZOOM_LEVELS[ZOOM_LEVELS.length - 1]}
              aria-label="Zoom in"
              className="min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-[9px] inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-pressed={zoomMode === 'fit'}
              onClick={() => setZoomMode('fit')}
              className={`min-h-[44px] min-w-[44px] sm:min-h-[40px] px-2.5 rounded-[9px] text-xs font-semibold transition-colors ${
                zoomMode === 'fit'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Fit
            </button>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => void resetDocumentSession()}
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            Replace PDF
          </Button>
        </div>
      </SurfaceCard>

      {/* Markup Toolbar */}
      <SurfaceCard variant="solid" className="p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="PDF markup tools">
            {(
              [
                { id: 'view', label: 'View / Pan', icon: MousePointer2 },
                { id: 'highlight', label: 'Highlight', icon: Highlighter },
                { id: 'freehand', label: 'Draw', icon: Pencil },
                { id: 'rect', label: 'Box', icon: Square },
                { id: 'text', label: 'Text Note', icon: Type },
                { id: 'signature', label: 'Visual Signature', icon: PenTool },
              ] as const
            ).map((tool) => {
              const Icon = tool.icon;
              const selected = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setActiveTool(tool.id);
                    if (tool.id === 'signature' && !activeSignature) {
                      setSignatureDrawerOpen(true);
                    }
                  }}
                  className={`min-h-[44px] px-3 rounded-[12px] inline-flex items-center gap-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                    selected
                      ? 'bg-[#2563EB] text-white shadow-sm'
                      : 'border border-slate-200/90 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{tool.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSignatureDrawerOpen((v) => !v)}
              aria-expanded={signatureDrawerOpen}
              className="min-h-[44px] px-3 rounded-[12px] border border-slate-200/90 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
            >
              <Stamp className="w-4 h-4" aria-hidden="true" />
              <span>{activeSignature ? 'Edit Stamp' : 'Signature Pad'}</span>
            </button>

            <button
              type="button"
              onClick={() => setOverlaysPanelOpen((v) => !v)}
              aria-expanded={overlaysPanelOpen}
              className={`min-h-[44px] px-3 rounded-[12px] border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                overlaysPanelOpen || pageNumbers.enabled || watermark.enabled || headerFooter.enabled
                  ? 'border-blue-500/50 bg-blue-500/12 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200/90 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span>Watermark, Numbers &amp; Meta</span>
            </button>

            <button
              type="button"
              onClick={handleUndoPage}
              disabled={pageAnnotations.length === 0}
              aria-label="Undo last markup on this page"
              className="min-h-[44px] px-3 rounded-[12px] border border-slate-200/90 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 inline-flex items-center gap-1.5"
            >
              <Undo2 className="w-4 h-4" aria-hidden="true" />
              <span>Undo</span>
            </button>

            <button
              type="button"
              onClick={handleClearPage}
              disabled={pageAnnotations.length === 0}
              aria-label="Clear all markup on this page"
              className="min-h-[44px] px-3 rounded-[12px] border border-slate-200/90 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 inline-flex items-center gap-1.5"
            >
              <Eraser className="w-4 h-4" aria-hidden="true" />
              <span>Clear Page</span>
            </button>
          </div>
        </div>

        {/* Color Swatches & Size Presets */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/75 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Color:</span>
            {MARKUP_COLORS.map((swatch) => {
              const selected = activeColor === swatch.hex;
              return (
                <button
                  key={swatch.id}
                  type="button"
                  aria-label={`Select color ${swatch.label}`}
                  aria-pressed={selected}
                  onClick={() => setActiveColor(swatch.hex)}
                  className={`w-11 h-11 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                    selected ? 'ring-2 ring-offset-2 ring-[#2563EB] dark:ring-offset-slate-950 scale-105' : ''
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-full border border-black/20"
                    style={{ backgroundColor: swatch.hex }}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Size:</span>
            {SIZE_PRESETS.map((preset) => {
              const selected = sizePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSizePresetId(preset.id)}
                  className={`min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-[10px] text-xs font-bold transition-colors ${
                    selected
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mode Hint */}
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {activeTool === 'view' &&
            'View / Pan mode: swipe or scroll freely on mobile without accidentally drawing.'}
          {activeTool === 'highlight' &&
            'Highlight mode: drag across the page to place a translucent highlight bar.'}
          {activeTool === 'freehand' &&
            'Draw mode: drag with finger, stylus, or mouse to sketch ink strokes.'}
          {activeTool === 'rect' &&
            'Box mode: drag to draw a visual outline box (visual markup only — does not redact underlying PDF text).'}
          {activeTool === 'text' &&
            'Text Note mode: click or tap anywhere on the page to open an inline Unicode text note box.'}
          {activeTool === 'signature' &&
            (activeSignature
              ? `Visual Signature Stamp ready ("${activeSignature.label}"): click or tap on the page to place it.`
              : 'Create or upload a Visual Signature Stamp first using the Signature Pad below.')}
        </p>
      </SurfaceCard>

      {/* Visual Signature Stamp Pad Drawer */}
      {signatureDrawerOpen && (
        <SurfaceCard variant="solid" className="p-4 space-y-3 border border-blue-500/30">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#081022] dark:text-white">
                Visual Signature Stamp (Graphical image — not a cryptographic digital signature)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Draw a signature mark or upload a transparent PNG/JPG (≤ 2 MB). Kept in RAM only and never saved to browser storage.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSignatureDrawerOpen(false)}
              aria-label="Close signature pad"
              className="min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-[10px] inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-[12px] border border-amber-400/40 bg-amber-50/80 dark:bg-amber-950/35 px-3 py-2 flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              This embeds a visual graphic image onto the PDF page. It is <strong>not</strong> a PKI / X.509 cryptographic digital signature and does not verify signer identity or tamper-evidence.
            </span>
          </div>

          <div className="rounded-[12px] border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white overflow-hidden">
            <canvas
              ref={sigCanvasRef}
              width={560}
              height={180}
              onPointerDown={handleSigPointerDown}
              onPointerMove={handleSigPointerMove}
              onPointerUp={handleSigPointerUp}
              onPointerCancel={handleSigPointerUp}
              className="w-full h-[150px] touch-none cursor-crosshair block"
            />
          </div>

          {signatureError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{signatureError}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" size="sm" onClick={() => void handleUseDrawnSignature()}>
                Use Drawn Stamp
              </Button>
              <Button variant="secondary" size="sm" onClick={handleClearSigPad}>
                Clear Pad
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={sigUploadRef}
                type="file"
                accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                onChange={handleUploadSignatureImage}
                className="hidden"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => sigUploadRef.current?.click()}
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                Upload PNG/JPG Stamp
              </Button>
            </div>
          </div>
        </SurfaceCard>
      )}

      {/* Watermark, Page Numbers, Header/Footer & Clean Metadata Drawer */}
      {overlaysPanelOpen && (
        <SurfaceCard variant="solid" className="p-4 space-y-4 border border-cyan-500/25">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#081022] dark:text-white">
              Document Overlays &amp; Clean Metadata
            </h2>
            <button
              type="button"
              onClick={() => setOverlaysPanelOpen(false)}
              aria-label="Close overlays panel"
              className="min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] rounded-[10px] inline-flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Page Numbers */}
            <div className="rounded-[12px] border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-3">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-xs font-bold text-[#081022] dark:text-white">
                  Rotation-Safe Page Numbers
                </span>
                <input
                  type="checkbox"
                  checked={pageNumbers.enabled}
                  onChange={(e) =>
                    setPageNumbers((prev) => ({ ...prev, enabled: e.target.checked }))
                  }
                  className="w-5 h-5 accent-[#2563EB]"
                />
              </label>

              {pageNumbers.enabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <label className="space-y-1">
                    <span className="text-slate-600 dark:text-slate-400">Position</span>
                    <select
                      value={pageNumbers.position}
                      onChange={(e) =>
                        setPageNumbers((prev) => ({
                          ...prev,
                          position: e.target.value as OverlayAnchorPosition,
                        }))
                      }
                      className="w-full min-h-[40px] rounded-[10px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5"
                    >
                      <option value="bottom-center">Bottom Center</option>
                      <option value="bottom-right">Bottom Right</option>
                      <option value="bottom-left">Bottom Left</option>
                      <option value="top-right">Top Right</option>
                      <option value="top-center">Top Center</option>
                      <option value="top-left">Top Left</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-slate-600 dark:text-slate-400">Format</span>
                    <select
                      value={pageNumbers.format}
                      onChange={(e) =>
                        setPageNumbers((prev) => ({
                          ...prev,
                          format: e.target.value as PageNumberFormat,
                        }))
                      }
                      className="w-full min-h-[40px] rounded-[10px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5"
                    >
                      <option value="slash">1 / N</option>
                      <option value="page-only">Page 1</option>
                      <option value="page-of">Page 1 of N</option>
                      <option value="plain">1</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-slate-600 dark:text-slate-400">Start number</span>
                    <input
                      type="number"
                      min={0}
                      max={9999}
                      value={pageNumbers.startNumber}
                      onChange={(e) =>
                        setPageNumbers((prev) => ({
                          ...prev,
                          startNumber: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full min-h-[40px] rounded-[10px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-slate-600 dark:text-slate-400">Font size (pt)</span>
                    <input
                      type="number"
                      min={8}
                      max={24}
                      value={pageNumbers.fontSizePt}
                      onChange={(e) =>
                        setPageNumbers((prev) => ({
                          ...prev,
                          fontSizePt: Math.max(8, Math.min(24, Number(e.target.value) || 10)),
                        }))
                      }
                      className="w-full min-h-[40px] rounded-[10px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Watermark */}
            <div className="rounded-[12px] border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-3">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-xs font-bold text-[#081022] dark:text-white">
                  Unicode Text Watermark
                </span>
                <input
                  type="checkbox"
                  checked={watermark.enabled}
                  onChange={(e) =>
                    setWatermark((prev) => ({ ...prev, enabled: e.target.checked }))
                  }
                  className="w-5 h-5 accent-[#2563EB]"
                />
              </label>

              {watermark.enabled && (
                <div className="space-y-2.5 text-xs">
                  <label className="block space-y-1">
                    <span className="text-slate-600 dark:text-slate-400">Watermark text</span>
                    <input
                      type="text"
                      value={watermark.text}
                      onChange={(e) =>
                        setWatermark((prev) => ({ ...prev, text: e.target.value }))
                      }
                      placeholder="CONFIDENTIAL — 2026"
                      className="w-full min-h-[40px] rounded-[10px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5"
                    />
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="space-y-1">
                      <span className="text-slate-600 dark:text-slate-400">
                        Opacity ({Math.round(watermark.opacity * 100)}%)
                      </span>
                      <div className="min-h-[44px] flex items-center">
                        <input
                          type="range"
                          min={0.08}
                          max={0.65}
                          step={0.02}
                          value={watermark.opacity}
                          onChange={(e) =>
                            setWatermark((prev) => ({
                              ...prev,
                              opacity: Number(e.target.value),
                            }))
                          }
                          className="w-full h-8 cursor-pointer"
                        />
                      </div>
                    </label>

                    <label className="space-y-1">
                      <span className="text-slate-600 dark:text-slate-400">
                        Angle ({watermark.angleDegrees}°)
                      </span>
                      <div className="min-h-[44px] flex items-center">
                        <input
                          type="range"
                          min={-60}
                          max={60}
                          step={5}
                          value={watermark.angleDegrees}
                          onChange={(e) =>
                            setWatermark((prev) => ({
                              ...prev,
                              angleDegrees: Number(e.target.value),
                            }))
                          }
                          className="w-full h-8 cursor-pointer"
                        />
                      </div>
                    </label>

                    <label className="space-y-1">
                      <span className="text-slate-600 dark:text-slate-400">Layout</span>
                      <select
                        value={watermark.layout}
                        onChange={(e) =>
                          setWatermark((prev) => ({
                            ...prev,
                            layout: e.target.value as 'diagonal-center' | 'tiled-grid',
                          }))
                        }
                        className="w-full min-h-[44px] sm:min-h-[40px] rounded-[10px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5"
                      >
                        <option value="diagonal-center">Center</option>
                        <option value="tiled-grid">Tiled</option>
                      </select>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Header / Footer */}
            <div className="rounded-[12px] border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2.5 text-xs">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="font-bold text-[#081022] dark:text-white">
                  Header &amp; Footer Stamp
                </span>
                <input
                  type="checkbox"
                  checked={headerFooter.enabled}
                  onChange={(e) =>
                    setHeaderFooter((prev) => ({ ...prev, enabled: e.target.checked }))
                  }
                  className="w-5 h-5 accent-[#2563EB]"
                />
              </label>
              {headerFooter.enabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={headerFooter.headerText ?? ''}
                    onChange={(e) =>
                      setHeaderFooter((prev) => ({ ...prev, headerText: e.target.value }))
                    }
                    placeholder="Header text (optional)"
                    className="w-full min-h-[40px] rounded-[10px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5"
                  />
                  <input
                    type="text"
                    value={headerFooter.footerText ?? ''}
                    onChange={(e) =>
                      setHeaderFooter((prev) => ({ ...prev, footerText: e.target.value }))
                    }
                    placeholder="Footer text (optional)"
                    className="w-full min-h-[40px] rounded-[10px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5"
                  />
                </div>
              )}
            </div>

            {/* Clean Metadata */}
            <div className="rounded-[12px] border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2 text-xs">
              <p className="font-bold text-[#081022] dark:text-white">PDF Document Metadata</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="Title"
                  className="w-full min-h-[40px] rounded-[10px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5"
                />
                <input
                  type="text"
                  value={metaAuthor}
                  onChange={(e) => setMetaAuthor(e.target.value)}
                  placeholder="Author"
                  className="w-full min-h-[40px] rounded-[10px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5"
                />
                <input
                  type="text"
                  value={metaSubject}
                  onChange={(e) => setMetaSubject(e.target.value)}
                  placeholder="Subject"
                  className="w-full min-h-[40px] rounded-[10px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5"
                />
                <input
                  type="text"
                  value={metaKeywords}
                  onChange={(e) => setMetaKeywords(e.target.value)}
                  placeholder="Keywords (comma-separated)"
                  className="w-full min-h-[40px] rounded-[10px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5"
                />
              </div>
            </div>
          </div>
        </SurfaceCard>
      )}

      {/* Interactive PDF Canvas Stage */}
      <div
        ref={stageWrapperRef}
        className="relative rounded-[16px] border border-slate-200/90 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-950/70"
      >
        <div className="p-3 sm:p-5 overflow-x-auto">
          <div className="mx-auto flex justify-center min-w-fit">
            <div
              ref={overlayRef}
              onPointerDown={handleOverlayPointerDown}
              onPointerMove={handleOverlayPointerMove}
              onPointerUp={finalizeActiveDrawing}
              onPointerCancel={finalizeActiveDrawing}
              style={{
                touchAction: isDrawingMode ? 'none' : 'pan-x pan-y',
              }}
              className={`relative inline-block shadow-lg bg-white select-none ${
                activeTool === 'view'
                  ? 'cursor-grab'
                  : activeTool === 'text'
                    ? 'cursor-text'
                    : 'cursor-crosshair'
              }`}
            >
              <canvas ref={canvasRef} className="block" />

              {/* Live Overlay Preview (Watermark, Page Numbers, Header/Footer, Placed Annotations) */}
              {renderedSize.width > 0 && renderedSize.height > 0 && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                  {/* Watermark Preview (1:1 match with exported diagonal-center / 5-point tiled-grid) */}
                  {watermark.enabled && watermark.text.trim() && (
                    <div className="absolute inset-0">
                      {getWatermarkPreviewCenters(watermark.layout).map(([cu, cv], idx) => (
                        <span
                          key={`${watermark.layout}-${idx}`}
                          style={{
                            left: `${cu * 100}%`,
                            top: `${cv * 100}%`,
                            color: watermark.colorHex,
                            opacity: watermark.opacity,
                            fontSize: `${Math.max(12, watermark.fontSizePt * zoom)}px`,
                            transform: `translate(-50%, -50%) rotate(${-watermark.angleDegrees}deg)`,
                          }}
                          className="absolute font-semibold whitespace-nowrap"
                        >
                          {watermark.text.trim()}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* SVG Vector Annotations (Highlight, Box, Freehand, Live Drafts) */}
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full"
                  >
                    {pageAnnotations.map((item) => {
                      if (item.kind === 'highlight') {
                        return (
                          <rect
                            key={item.id}
                            x={item.rect.x * 100}
                            y={item.rect.y * 100}
                            width={item.rect.width * 100}
                            height={item.rect.height * 100}
                            fill={item.colorHex}
                            fillOpacity={item.opacity ?? 0.34}
                          />
                        );
                      }
                      if (item.kind === 'rect') {
                        return (
                          <rect
                            key={item.id}
                            x={item.rect.x * 100}
                            y={item.rect.y * 100}
                            width={item.rect.width * 100}
                            height={item.rect.height * 100}
                            fill="none"
                            stroke={item.colorHex}
                            strokeWidth={computePreviewStrokeWidthPx(item.strokeWidthPt, zoom)}
                            strokeOpacity={item.opacity ?? 0.95}
                            vectorEffect="non-scaling-stroke"
                          />
                        );
                      }
                      if (item.kind === 'freehand') {
                        const d = item.points
                          .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x * 100} ${pt.y * 100}`)
                          .join(' ');
                        return (
                          <path
                            key={item.id}
                            d={d}
                            fill="none"
                            stroke={item.colorHex}
                            strokeWidth={computePreviewStrokeWidthPx(item.strokeWidthPt, zoom)}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeOpacity={item.opacity ?? 0.95}
                            vectorEffect="non-scaling-stroke"
                          />
                        );
                      }
                      return null;
                    })}

                    {/* Active Drag Preview */}
                    {draftRect && (
                      <rect
                        x={Math.min(draftRect.startX, draftRect.currX) * 100}
                        y={Math.min(draftRect.startY, draftRect.currY) * 100}
                        width={Math.abs(draftRect.currX - draftRect.startX) * 100}
                        height={Math.abs(draftRect.currY - draftRect.startY) * 100}
                        fill={activeTool === 'highlight' ? activeColor : 'none'}
                        fillOpacity={activeTool === 'highlight' ? 0.34 : 0}
                        stroke={activeColor}
                        strokeWidth={
                          activeTool === 'highlight'
                            ? 1
                            : computePreviewStrokeWidthPx(activePreset.strokePt, zoom)
                        }
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                    {draftStroke && draftStroke.length >= 2 && (
                      <path
                        d={draftStroke
                          .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x * 100} ${pt.y * 100}`)
                          .join(' ')}
                        fill="none"
                        stroke={activeColor}
                        strokeWidth={computePreviewStrokeWidthPx(activePreset.strokePt, zoom)}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                  </svg>

                  {/* Placed Text Notes & Visual Signature Stamps */}
                  {pageAnnotations.map((item) => {
                    if (item.kind === 'text') {
                      return (
                        <div
                          key={item.id}
                          style={{
                            left: `${item.x * 100}%`,
                            top: `${item.y * 100}%`,
                            color: item.colorHex,
                            fontSize: `${Math.max(9, item.fontSizePt * zoom)}px`,
                            lineHeight: 1.32,
                          }}
                          className="absolute whitespace-pre-wrap max-w-[70%] font-sans"
                        >
                          {item.text}
                        </div>
                      );
                    }
                    if (item.kind === 'signature') {
                      // Find matching preview URL (or render neutral badge if replaced)
                      const matchedUrl =
                        activeSignature && activeSignature.bytes === item.imageBytes
                          ? activeSignature.previewUrl
                          : null;
                      return (
                        <div
                          key={item.id}
                          style={{
                            left: `${item.rect.x * 100}%`,
                            top: `${item.rect.y * 100}%`,
                            width: `${item.rect.width * 100}%`,
                            height: `${item.rect.height * 100}%`,
                          }}
                          className="absolute flex items-center justify-center border border-dashed border-blue-500/40"
                        >
                          {matchedUrl ? (
                            <img
                              src={matchedUrl}
                              alt="Visual signature stamp preview"
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="text-[10px] font-semibold text-blue-700 bg-blue-50/90 px-1.5 py-0.5 rounded">
                              Signature Stamp
                            </span>
                          )}
                        </div>
                      );
                    }
                    return null;
                  })}

                  {/* Active Text Note Anchor Indicator on Page */}
                  {pendingTextAnchor && pendingTextAnchor.pageIndex === currentPageIndex && (
                    <span
                      aria-hidden="true"
                      style={{
                        left: `${pendingTextAnchor.x * 100}%`,
                        top: `${pendingTextAnchor.y * 100}%`,
                      }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#2563EB] ring-4 ring-[#2563EB]/25"
                    />
                  )}

                  {/* Header / Footer Live Preview */}
                  {headerFooter.enabled && headerFooter.headerText?.trim() && (
                    <div
                      style={{
                        color: headerFooter.colorHex,
                        opacity: headerFooter.opacity,
                        fontSize: `${Math.max(8, headerFooter.fontSizePt * zoom)}px`,
                      }}
                      className="absolute top-3 inset-x-5 text-center truncate"
                    >
                      {headerFooter.headerText.trim()}
                    </div>
                  )}
                  {headerFooter.enabled && headerFooter.footerText?.trim() && (
                    <div
                      style={{
                        color: headerFooter.colorHex,
                        opacity: headerFooter.opacity,
                        fontSize: `${Math.max(8, headerFooter.fontSizePt * zoom)}px`,
                      }}
                      className="absolute bottom-3 left-5 truncate max-w-[60%]"
                    >
                      {headerFooter.footerText.trim()}
                    </div>
                  )}

                  {/* Page Number Live Preview */}
                  {pageNumberPreviewLabel && (
                    <div
                      style={{
                        color: pageNumbers.colorHex,
                        opacity: pageNumbers.opacity,
                        fontSize: `${Math.max(8, pageNumbers.fontSizePt * zoom)}px`,
                      }}
                      className={`absolute px-5 ${
                        pageNumbers.position.startsWith('top') ? 'top-3' : 'bottom-3'
                      } ${
                        pageNumbers.position.endsWith('left')
                          ? 'left-0'
                          : pageNumbers.position.endsWith('right')
                            ? 'right-0'
                            : 'inset-x-0 text-center'
                      }`}
                    >
                      {pageNumberPreviewLabel}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Inline Accessible Text Note Popover (Clamped strictly inside visible stage viewport) */}
        {pendingTextAnchor &&
          pendingTextAnchor.pageIndex === currentPageIndex &&
          (() => {
            const clamped = computeClampedTextPopoverPosition({
              anchorX: pendingTextAnchor.stageAnchorX,
              anchorY: pendingTextAnchor.stageAnchorY,
              containerWidth: pendingTextAnchor.stageWidth,
              containerHeight: pendingTextAnchor.stageHeight,
              desiredWidth: 260,
              estimatedHeight: 224,
              padding: 8,
            });
            return (
              <div
                ref={textPopoverRef}
                role="dialog"
                aria-label="Add Unicode text note"
                onPointerDown={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setPendingTextAnchor(null);
                    setPendingTextValue('');
                    setTextGlyphWarning(null);
                  }
                }}
                style={{
                  left: `${clamped.left}px`,
                  top: `${clamped.top}px`,
                  width: `${clamped.width}px`,
                  maxWidth: 'calc(100% - 16px)',
                }}
                className="absolute z-20 max-h-[calc(100%-16px)] overflow-y-auto rounded-[12px] border border-blue-500/40 bg-white dark:bg-slate-900 shadow-xl p-3 space-y-2"
              >
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Unicode Text Note
                  <textarea
                    rows={3}
                    autoFocus
                    value={pendingTextValue}
                    onChange={(e) => {
                      setPendingTextValue(e.target.value);
                      setTextGlyphWarning(null);
                    }}
                    placeholder="Type note (supports Café, ₹, €, Ł, Greek, Cyrillic)…"
                    className="mt-1 w-full rounded-[8px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2 text-xs text-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                  />
                </label>
                {textGlyphWarning && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400 leading-snug">
                    {textGlyphWarning}
                  </p>
                )}
                <div className="flex items-center justify-end gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setPendingTextAnchor(null);
                      setPendingTextValue('');
                      setTextGlyphWarning(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => void handleCommitTextNote()}
                  >
                    Place Note
                  </Button>
                </div>
              </div>
            );
          })()}
      </div>

      {/* Task Progress & Error Feedback */}
      <TaskProgressBanner
        phase={exportTask.snapshot.phase}
        progress={exportTask.snapshot.progress}
        onCancel={exportTask.cancel}
      />

      {exportTask.snapshot.error && (
        <FileErrorAlert
          error={exportTask.snapshot.error}
          onDismiss={exportTask.reset}
        />
      )}

      {/* Non-Destructive Export Bar */}
      <ExportActionBar
        fileName={exportFilename}
        onFileNameChange={setExportFilename}
        outputBytes={exportTask.snapshot.result?.bytes.byteLength ?? docState.bytes.byteLength}
        sourceBytes={docState.bytes.byteLength}
        primaryLabel="Export Annotated PDF"
        busy={exportTask.isBusy}
        lossyNotice="Exported annotations, stamps, watermarks, and page numbers are burned into page graphics on a separate PDF copy."
        onExport={(safeName) => void handleExportPdf(safeName)}
      />
    </div>
  );
}
