import {
  ArrowLeft,
  ArrowRight,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Eraser,
  FileOutput,
  Highlighter,
  Layers,
  MousePointer2,
  Pencil,
  RotateCcw,
  RotateCw,
  Square,
  Trash2,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  buildExportFilename,
  formatFileBytes,
  triggerBlobDownload,
} from '../../lib/files/downloadHelper';
import type { PdfVisualDocumentHandle } from '../../lib/files/pdfCanvasRenderer';
import {
  type PdfAnnotationItem,
  type PdfInspectionSummary,
  type PdfPagePlanItem,
  type PdfQuarterTurn,
  buildTransformedPdf,
} from '../../lib/files/pdfEngine';
import { Button } from '../ui/Button';

export interface MergeablePdfOption {
  id: string;
  fileName: string;
  pageCount: number;
  rawBuffer: ArrayBuffer;
}

interface VisualPdfStudioProps {
  fileId: string;
  fileName: string;
  rawBuffer: ArrayBuffer;
  summary: PdfInspectionSummary;
  otherPdfs: MergeablePdfOption[];
  exportFilename: string;
  onExportFilenameChange: (val: string) => void;
  onStatus: (msg: string) => void;
  onError: (msg: string | null) => void;
}

type AnnotationTool = 'view' | 'highlight' | 'freehand' | 'rect' | 'text';

const ZOOM_LEVELS = [0.75, 1, 1.25, 1.5] as const;

const ANNOTATION_COLORS = [
  { id: 'yellow', hex: '#FACC15', label: 'Yellow' },
  { id: 'cyan', hex: '#06B6D4', label: 'Cyan' },
  { id: 'blue', hex: '#2563EB', label: 'Blue' },
  { id: 'rose', hex: '#E11D48', label: 'Rose' },
  { id: 'emerald', hex: '#10B981', label: 'Emerald' },
  { id: 'ink', hex: '#0F172A', label: 'Dark Ink' },
] as const;

const SIZE_PRESETS = [
  { id: 'sm', label: 'S', stroke: 2, font: 12 },
  { id: 'md', label: 'M', stroke: 3.5, font: 16 },
  { id: 'lg', label: 'L', stroke: 5.5, font: 22 },
] as const;

export function VisualPdfStudio({
  fileId,
  fileName,
  rawBuffer,
  summary,
  otherPdfs,
  exportFilename,
  onExportFilenameChange,
  onStatus,
  onError,
}: VisualPdfStudioProps) {
  const [pagePlan, setPagePlan] = useState<PdfPagePlanItem[]>(() =>
    Array.from({ length: summary.pageCount }, (_, idx) => ({
      id: `${fileId}-p-${idx}`,
      sourcePageIndex: idx,
      rotateDegrees: 0,
      deleted: false,
    }))
  );
  const [activePageId, setActivePageId] = useState<string>(
    `${fileId}-p-0`
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [zoomIdx, setZoomIdx] = useState<number>(1); // 100%
  const [isRenderingDoc, setIsRenderingDoc] = useState<boolean>(true);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [thumbnails, setThumbnails] = useState<Record<string, string>>({});
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  // Visual annotation state
  const [activeTool, setActiveTool] = useState<AnnotationTool>('view');
  const [annColor, setAnnColor] = useState<string>('#FACC15');
  const [sizeIdx, setSizeIdx] = useState<number>(1);
  const [annotationsByPage, setAnnotationsByPage] = useState<
    Record<string, PdfAnnotationItem[]>
  >({});
  const [draftAnn, setDraftAnn] = useState<PdfAnnotationItem | null>(null);
  const [pendingTextAnchor, setPendingTextAnchor] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [pendingTextValue, setPendingTextValue] = useState<string>('');

  // Export & advanced options
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [addPageNumbers, setAddPageNumbers] = useState<boolean>(false);
  const [watermarkText, setWatermarkText] = useState<string>('');
  const [mergeIds, setMergeIds] = useState<string[]>([]);
  const [manualRangeExpr, setManualRangeExpr] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const docHandleRef = useRef<PdfVisualDocumentHandle | null>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);

  // Reset state whenever the active PDF file changes
  useEffect(() => {
    const initialPlan: PdfPagePlanItem[] = Array.from(
      { length: summary.pageCount },
      (_, idx) => ({
        id: `${fileId}-p-${idx}`,
        sourcePageIndex: idx,
        rotateDegrees: 0,
        deleted: false,
      })
    );
    setPagePlan(initialPlan);
    setActivePageId(initialPlan[0]?.id ?? '');
    setSelectedIds([]);
    setAnnotationsByPage({});
    setDraftAnn(null);
    setPendingTextAnchor(null);
    setPendingTextValue('');
    setThumbnails({});
    setAddPageNumbers(false);
    setWatermarkText('');
    setMergeIds([]);
    setManualRangeExpr('');
    setRenderError(null);
  }, [fileId, summary.pageCount]);

  // Load PDF.js document handle and generate visual thumbnails
  useEffect(() => {
    let cancelled = false;
    setIsRenderingDoc(true);
    setRenderError(null);

    const load = async () => {
      try {
        const { loadPdfVisualDocument } = await import(
          '../../lib/files/pdfCanvasRenderer'
        );
        const handle = await loadPdfVisualDocument(rawBuffer);
        if (cancelled) {
          await handle.destroy();
          return;
        }
        docHandleRef.current = handle;
        setIsRenderingDoc(false);

        // Render thumbnails progressively (capped neatly to avoid blocking mobile UI)
        const maxThumbs = Math.min(handle.pageCount, 48);
        for (let i = 0; i < maxThumbs; i += 1) {
          if (cancelled) break;
          try {
            const url = await handle.renderThumbnailDataUrl(i, 152, 0);
            if (!cancelled && url) {
              setThumbnails((prev) => ({ ...prev, [String(i)]: url }));
            }
          } catch {
            // Skip single thumbnail failure without breaking viewer
          }
        }
      } catch (err) {
        if (!cancelled) {
          setIsRenderingDoc(false);
          setRenderError(
            err instanceof Error
              ? err.message
              : 'Could not render PDF pages in this browser.'
          );
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
      const existing = docHandleRef.current;
      docHandleRef.current = null;
      if (existing) {
        void existing.destroy();
      }
    };
  }, [fileId, rawBuffer]);

  const activePageIndexInPlan = useMemo(() => {
    const idx = pagePlan.findIndex((p) => p.id === activePageId);
    return idx >= 0 ? idx : 0;
  }, [pagePlan, activePageId]);

  const activePage = pagePlan[activePageIndexInPlan] ?? null;
  const zoomScale = ZOOM_LEVELS[zoomIdx] ?? 1;
  const currentSizePreset = SIZE_PRESETS[sizeIdx] ?? SIZE_PRESETS[1];

  // Render active page to main canvas whenever active page, rotation, or zoom changes
  useEffect(() => {
    const handle = docHandleRef.current;
    const canvas = mainCanvasRef.current;
    if (!handle || !canvas || !activePage || isRenderingDoc) return;

    let cancelled = false;
    const renderActive = async () => {
      try {
        const dims = await handle.renderPageToCanvas(
          activePage.sourcePageIndex,
          canvas,
          zoomScale,
          activePage.rotateDegrees
        );
        if (!cancelled) {
          setStageSize(dims);
        }
      } catch {
        // Handled cleanly if cancelled
      }
    };

    void renderActive();
    return () => {
      cancelled = true;
    };
  }, [activePage?.id, activePage?.sourcePageIndex, activePage?.rotateDegrees, zoomScale, isRenderingDoc]);

  const keptPages = useMemo(
    () => pagePlan.filter((p) => !p.deleted),
    [pagePlan]
  );

  const activePageAnnotations = useMemo(
    () => (activePage ? annotationsByPage[activePage.id] ?? [] : []),
    [annotationsByPage, activePage]
  );

  const totalAnnotationCount = useMemo(
    () =>
      Object.values(annotationsByPage).reduce((sum, list) => sum + list.length, 0),
    [annotationsByPage]
  );

  // Page manipulation helpers
  const rotatePage = useCallback((pageId: string, delta: 90 | 270) => {
    setPagePlan((prev) =>
      prev.map((item) =>
        item.id === pageId
          ? {
              ...item,
              rotateDegrees: (((item.rotateDegrees + delta) % 360) as PdfQuarterTurn),
            }
          : item
      )
    );
  }, []);

  const movePage = useCallback((pageId: string, direction: -1 | 1) => {
    setPagePlan((prev) => {
      const idx = prev.findIndex((p) => p.id === pageId);
      if (idx < 0) return prev;
      const target = idx + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  }, []);

  const toggleDeletePage = useCallback((pageId: string) => {
    setPagePlan((prev) =>
      prev.map((item) =>
        item.id === pageId ? { ...item, deleted: !item.deleted } : item
      )
    );
    setSelectedIds((prev) => prev.filter((id) => id !== pageId));
  }, []);

  const toggleSelectPage = useCallback((pageId: string) => {
    setSelectedIds((prev) =>
      prev.includes(pageId)
        ? prev.filter((id) => id !== pageId)
        : [...prev, pageId]
    );
  }, []);

  // Pointer helpers for interactive visual annotations
  const getNormalizedPoint = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = overlayRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    return { x, y };
  };

  const handleOverlayPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!activePage || activeTool === 'view') return;
    e.preventDefault();
    const pt = getNormalizedPoint(e);

    if (activeTool === 'text') {
      setPendingTextAnchor(pt);
      setPendingTextValue('');
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    dragOriginRef.current = pt;
    const id = `ann-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

    if (activeTool === 'highlight') {
      setDraftAnn({
        id,
        type: 'highlight',
        x: pt.x,
        y: pt.y,
        width: 0.001,
        height: 0.001,
        color: annColor,
      });
    } else if (activeTool === 'rect') {
      setDraftAnn({
        id,
        type: 'rect',
        x: pt.x,
        y: pt.y,
        width: 0.001,
        height: 0.001,
        color: annColor,
        strokeWidth: currentSizePreset.stroke,
      });
    } else if (activeTool === 'freehand') {
      setDraftAnn({
        id,
        type: 'freehand',
        points: [pt],
        color: annColor,
        strokeWidth: currentSizePreset.stroke,
      });
    }
  };

  const handleOverlayPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draftAnn || !dragOriginRef.current) return;
    e.preventDefault();
    const pt = getNormalizedPoint(e);
    const origin = dragOriginRef.current;

    if (draftAnn.type === 'highlight' || draftAnn.type === 'rect') {
      setDraftAnn({
        ...draftAnn,
        x: Math.min(origin.x, pt.x),
        y: Math.min(origin.y, pt.y),
        width: Math.abs(pt.x - origin.x),
        height: Math.abs(pt.y - origin.y),
      });
    } else if (draftAnn.type === 'freehand') {
      const last = draftAnn.points[draftAnn.points.length - 1];
      const dist = Math.hypot(pt.x - last.x, pt.y - last.y);
      if (dist > 0.003) {
        setDraftAnn({
          ...draftAnn,
          points: [...draftAnn.points, pt],
        });
      }
    }
  };

  const handleOverlayPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draftAnn || !activePage) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const isMeaningful =
      draftAnn.type === 'freehand'
        ? draftAnn.points.length >= 2
        : draftAnn.type === 'highlight' || draftAnn.type === 'rect'
          ? draftAnn.width > 0.01 || draftAnn.height > 0.01
          : false;

    if (isMeaningful) {
      setAnnotationsByPage((prev) => ({
        ...prev,
        [activePage.id]: [...(prev[activePage.id] ?? []), draftAnn],
      }));
    }

    setDraftAnn(null);
    dragOriginRef.current = null;
  };

  const commitTextNote = () => {
    if (!activePage || !pendingTextAnchor) return;
    const text = pendingTextValue.trim();
    if (!text) {
      setPendingTextAnchor(null);
      return;
    }
    const ann: PdfAnnotationItem = {
      id: `ann-txt-${Date.now().toString(36)}`,
      type: 'text',
      x: pendingTextAnchor.x,
      y: pendingTextAnchor.y,
      text,
      color: annColor === '#FACC15' ? '#0F172A' : annColor,
      fontSize: currentSizePreset.font,
    };
    setAnnotationsByPage((prev) => ({
      ...prev,
      [activePage.id]: [...(prev[activePage.id] ?? []), ann],
    }));
    setPendingTextAnchor(null);
    setPendingTextValue('');
  };

  const undoLastAnnotation = () => {
    if (!activePage) return;
    setAnnotationsByPage((prev) => {
      const list = prev[activePage.id] ?? [];
      if (list.length === 0) return prev;
      return {
        ...prev,
        [activePage.id]: list.slice(0, -1),
      };
    });
  };

  const clearPageAnnotations = () => {
    if (!activePage) return;
    setAnnotationsByPage((prev) => ({
      ...prev,
      [activePage.id]: [],
    }));
  };

  // Export handlers
  const runExport = async (mode: 'all' | 'selected') => {
    onError(null);
    setIsExporting(true);
    try {
      const mergeBuffers =
        mode === 'all'
          ? otherPdfs
              .filter((p) => mergeIds.includes(p.id))
              .map((p) => p.rawBuffer.slice(0))
          : [];

      let planToUse: PdfPagePlanItem[] | undefined =
        mode === 'selected'
          ? pagePlan.filter((p) => selectedIds.includes(p.id) && !p.deleted)
          : pagePlan;

      let rangeOverride: string | undefined;
      if (mode === 'all' && manualRangeExpr.trim()) {
        planToUse = undefined;
        rangeOverride = manualRangeExpr.trim();
      }

      if (planToUse && planToUse.filter((p) => !p.deleted).length === 0) {
        throw new Error(
          mode === 'selected'
            ? 'Select at least one page checkbox before extracting selected pages.'
            : 'All pages are currently deleted. Restore at least one page to export.'
        );
      }

      const { bytes, pageCount } = await buildTransformedPdf(rawBuffer.slice(0), {
        pagePlan: planToUse,
        pageRangeExpr: rangeOverride,
        annotationsByPageKey: annotationsByPage,
        addPageNumbers,
        watermarkText,
        extraMergeBuffers: mergeBuffers,
      });

      const outName =
        mode === 'selected'
          ? buildExportFilename(fileName, 'selected-pages', 'pdf')
          : exportFilename.trim().endsWith('.pdf')
            ? exportFilename.trim()
            : buildExportFilename(fileName, 'edited', 'pdf');

      const copyBuffer = new Uint8Array(bytes.byteLength);
      copyBuffer.set(bytes);
      const blob = new Blob([copyBuffer.buffer], { type: 'application/pdf' });
      triggerBlobDownload(blob, outName);

      onStatus(
        `Exported “${outName}” (${pageCount} ${pageCount === 1 ? 'page' : 'pages'} · ${formatFileBytes(blob.size)}). Original PDF left untouched.`
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'PDF export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  const renderedAnnotations = useMemo(
    () =>
      draftAnn ? [...activePageAnnotations, draftAnn] : activePageAnnotations,
    [activePageAnnotations, draftAnn]
  );

  return (
    <div className="space-y-4">
      {/* 1. Primary Viewer & Page Controls Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#090E1C] border border-slate-900/10 dark:border-white/10 p-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        {/* Page Navigation */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={activePageIndexInPlan <= 0}
            onClick={() => {
              const prev = pagePlan[activePageIndexInPlan - 1];
              if (prev) setActivePageId(prev.id);
            }}
            aria-label="Previous page"
            className="min-h-[36px] min-w-[36px] rounded-xl surface-subtle flex items-center justify-center disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <span className="px-2 font-mono font-semibold tabular-nums text-[#0A1124] dark:text-white">
            Page {activePageIndexInPlan + 1} / {pagePlan.length}
          </span>
          <button
            type="button"
            disabled={activePageIndexInPlan >= pagePlan.length - 1}
            onClick={() => {
              const next = pagePlan[activePageIndexInPlan + 1];
              if (next) setActivePageId(next.id);
            }}
            aria-label="Next page"
            className="min-h-[36px] min-w-[36px] rounded-xl surface-subtle flex items-center justify-center disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={zoomIdx <= 0}
            onClick={() => setZoomIdx((i) => Math.max(0, i - 1))}
            aria-label="Zoom out"
            className="min-h-[36px] min-w-[36px] rounded-xl surface-subtle flex items-center justify-center disabled:opacity-40 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <span className="min-w-[48px] text-center font-mono font-semibold tabular-nums">
            {Math.round(zoomScale * 100)}%
          </span>
          <button
            type="button"
            disabled={zoomIdx >= ZOOM_LEVELS.length - 1}
            onClick={() => setZoomIdx((i) => Math.min(ZOOM_LEVELS.length - 1, i + 1))}
            aria-label="Zoom in"
            className="min-h-[36px] min-w-[36px] rounded-xl surface-subtle flex items-center justify-center disabled:opacity-40 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Active Page Quick Actions */}
        {activePage && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => rotatePage(activePage.id, 270)}
              aria-label="Rotate active page counter-clockwise"
              className="min-h-[36px] px-2.5 rounded-xl surface-subtle inline-flex items-center gap-1 font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">-90°</span>
            </button>
            <button
              type="button"
              onClick={() => rotatePage(activePage.id, 90)}
              aria-label="Rotate active page clockwise"
              className="min-h-[36px] px-2.5 rounded-xl surface-subtle inline-flex items-center gap-1 font-semibold cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">+90°</span>
            </button>
            <button
              type="button"
              onClick={() => toggleDeletePage(activePage.id)}
              className={`min-h-[36px] px-2.5 rounded-xl border inline-flex items-center gap-1 font-semibold cursor-pointer ${
                activePage.deleted
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'surface-subtle text-slate-700 dark:text-slate-200 hover:text-red-600'
              }`}
            >
              {activePage.deleted ? (
                <>
                  <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Restore Page</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Delete Page</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* 2. Annotation Toolbar (Burns Directly Into Exported PDF) */}
      <div className="rounded-2xl bg-white dark:bg-[#090E1C] border border-slate-900/10 dark:border-white/10 p-3 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="PDF annotation tools">
            {(
              [
                { id: 'view', label: 'View', icon: MousePointer2 },
                { id: 'highlight', label: 'Highlight', icon: Highlighter },
                { id: 'freehand', label: 'Draw', icon: Pencil },
                { id: 'rect', label: 'Box', icon: Square },
                { id: 'text', label: 'Text Note', icon: Type },
              ] as const
            ).map((tool) => {
              const Icon = tool.icon;
              const isSelected = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => {
                    setActiveTool(tool.id);
                    setPendingTextAnchor(null);
                  }}
                  aria-pressed={isSelected}
                  className={`min-h-[36px] px-2.5 rounded-xl border inline-flex items-center gap-1.5 font-semibold cursor-pointer transition-colors ${
                    isSelected
                      ? 'uv-accent-bg border-transparent'
                      : 'surface-subtle text-[#0A1124] dark:text-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{tool.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={activePageAnnotations.length === 0}
              onClick={undoLastAnnotation}
              className="min-h-[34px] px-2.5 rounded-lg surface-subtle inline-flex items-center gap-1 font-semibold disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              disabled={activePageAnnotations.length === 0}
              onClick={clearPageAnnotations}
              className="min-h-[34px] px-2.5 rounded-lg surface-subtle inline-flex items-center gap-1 font-semibold disabled:opacity-40 cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear Page</span>
            </button>
          </div>
        </div>

        {activeTool !== 'view' && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-900/8 dark:border-white/8">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Color:
              </span>
              <div className="flex items-center gap-1.5">
                {ANNOTATION_COLORS.map((swatch) => (
                  <button
                    key={swatch.id}
                    type="button"
                    aria-label={`Select ${swatch.label} annotation color`}
                    aria-pressed={annColor === swatch.hex}
                    onClick={() => setAnnColor(swatch.hex)}
                    style={{ backgroundColor: swatch.hex }}
                    className={`w-6 h-6 rounded-full cursor-pointer border-2 transition-transform ${
                      annColor === swatch.hex
                        ? 'scale-110 border-[#0A1124] dark:border-white ring-2 ring-blue-500/40'
                        : 'border-white/80 dark:border-slate-800'
                    }`}
                  />
                ))}
              </div>
            </div>

            {activeTool !== 'highlight' && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Size:
                </span>
                {SIZE_PRESETS.map((preset, idx) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSizeIdx(idx)}
                    className={`min-h-[30px] min-w-[30px] rounded-lg border font-mono font-bold cursor-pointer ${
                      sizeIdx === idx
                        ? 'uv-accent-bg border-transparent'
                        : 'surface-subtle text-[#0A1124] dark:text-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {activeTool === 'text'
                ? 'Tap anywhere on the page below to place a text note.'
                : 'Drag directly on the page below to draw.'}
            </p>
          </div>
        )}

        {/* Inline Text Note Input when user taps page in Text Note mode */}
        {pendingTextAnchor && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-900/8 dark:border-white/8">
            <input
              type="text"
              autoFocus
              value={pendingTextValue}
              onChange={(e) => setPendingTextValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitTextNote();
                } else if (e.key === 'Escape') {
                  setPendingTextAnchor(null);
                }
              }}
              placeholder="Type note text to place on page…"
              aria-label="PDF text annotation"
              className="flex-1 min-w-[180px] min-h-[36px] px-3 rounded-xl surface-subtle text-xs text-[#0A1124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
            />
            <Button variant="primary" size="sm" onClick={commitTextNote}>
              Place Note
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPendingTextAnchor(null)}
            >
              Cancel
            </Button>
          </div>
        )}
      </div>

      {/* 3. Main Interactive Visual Page Canvas */}
      <div className="rounded-2xl bg-slate-900/[0.06] dark:bg-[#050811] border border-slate-900/10 dark:border-white/10 p-3 sm:p-4 overflow-auto max-h-[540px]">
        {isRenderingDoc ? (
          <div className="min-h-[260px] flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
            Rendering PDF pages locally…
          </div>
        ) : renderError ? (
          <div className="min-h-[180px] flex flex-col items-center justify-center gap-2 text-center p-4">
            <p className="text-xs font-semibold text-red-600 dark:text-red-400">
              Visual preview unavailable: {renderError}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
              Page count inspection ({summary.pageCount} pages) and PDF export controls below remain available.
            </p>
          </div>
        ) : (
          <div className="flex justify-center">
            <div
              className={`relative inline-block shadow-lg rounded-md overflow-hidden bg-white ${
                activePage?.deleted ? 'opacity-45 grayscale' : ''
              }`}
            >
              <canvas ref={mainCanvasRef} className="block max-w-none" />

              {/* Interactive SVG Annotation Layer */}
              <div
                ref={overlayRef}
                onPointerDown={handleOverlayPointerDown}
                onPointerMove={handleOverlayPointerMove}
                onPointerUp={handleOverlayPointerUp}
                onPointerCancel={handleOverlayPointerUp}
                style={{
                  width: stageSize.width > 0 ? `${stageSize.width}px` : '100%',
                  height: stageSize.height > 0 ? `${stageSize.height}px` : '100%',
                  touchAction: activeTool === 'view' ? 'auto' : 'none',
                }}
                className={`absolute inset-0 ${
                  activeTool === 'view'
                    ? 'cursor-default'
                    : activeTool === 'text'
                      ? 'cursor-text'
                      : 'cursor-crosshair'
                }`}
              >
                <svg
                  className="w-full h-full pointer-events-none"
                  viewBox="0 0 1000 1000"
                  preserveAspectRatio="none"
                >
                  {renderedAnnotations.map((ann) => {
                    if (ann.type === 'highlight') {
                      return (
                        <rect
                          key={ann.id}
                          x={ann.x * 1000}
                          y={ann.y * 1000}
                          width={ann.width * 1000}
                          height={ann.height * 1000}
                          fill={ann.color}
                          fillOpacity={0.34}
                        />
                      );
                    }
                    if (ann.type === 'rect') {
                      return (
                        <rect
                          key={ann.id}
                          x={ann.x * 1000}
                          y={ann.y * 1000}
                          width={ann.width * 1000}
                          height={ann.height * 1000}
                          fill="none"
                          stroke={ann.color}
                          strokeWidth={ann.strokeWidth * 1.4}
                          vectorEffect="non-scaling-stroke"
                        />
                      );
                    }
                    if (ann.type === 'freehand') {
                      const d = ann.points
                        .map(
                          (pt, idx) =>
                            `${idx === 0 ? 'M' : 'L'} ${(pt.x * 1000).toFixed(1)} ${(pt.y * 1000).toFixed(1)}`
                        )
                        .join(' ');
                      return (
                        <path
                          key={ann.id}
                          d={d}
                          fill="none"
                          stroke={ann.color}
                          strokeWidth={ann.strokeWidth}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          vectorEffect="non-scaling-stroke"
                        />
                      );
                    }
                    return null;
                  })}
                </svg>

                {/* Crisp HTML Text Annotations overlay (non-stretched) */}
                {renderedAnnotations
                  .filter((a): a is Extract<PdfAnnotationItem, { type: 'text' }> => a.type === 'text')
                  .map((ann) => (
                    <span
                      key={ann.id}
                      style={{
                        left: `${ann.x * 100}%`,
                        top: `${ann.y * 100}%`,
                        color: ann.color,
                        fontSize: `${Math.round(ann.fontSize * zoomScale)}px`,
                      }}
                      className="absolute pointer-events-none font-sans font-semibold leading-none whitespace-nowrap bg-white/75 px-1 py-0.5 rounded shadow-xs"
                    >
                      {ann.text}
                    </span>
                  ))}

                {/* Active Text Anchor Marker */}
                {pendingTextAnchor && (
                  <span
                    style={{
                      left: `${pendingTextAnchor.x * 100}%`,
                      top: `${pendingTextAnchor.y * 100}%`,
                    }}
                    className="absolute w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600 ring-4 ring-blue-500/30 pointer-events-none"
                  />
                )}
              </div>

              {activePage?.deleted && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="px-3 py-1.5 rounded-full bg-red-600 text-white text-xs font-bold shadow">
                    Marked for Removal
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 4. Visual Page Thumbnail Organizer (Reorder, Per-Page Rotate, Delete, Select) */}
      <div className="rounded-2xl bg-white dark:bg-[#090E1C] border border-slate-900/10 dark:border-white/10 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <p className="font-display font-bold text-[#0A1124] dark:text-white">
              Visual Page Organizer ({keptPages.length} of {pagePlan.length} kept)
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Tap a thumbnail to preview, check boxes to extract selected pages, or reorder &amp; rotate pages individually.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setSelectedIds(keptPages.map((p) => p.id))
              }
              className="min-h-[32px] px-2.5 rounded-lg surface-subtle font-semibold cursor-pointer"
            >
              Select All
            </button>
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="min-h-[32px] px-2.5 rounded-lg surface-subtle font-semibold cursor-pointer"
              >
                Clear ({selectedIds.length})
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
          {pagePlan.map((item, planIdx) => {
            const isActive = item.id === activePage?.id;
            const isChecked = selectedIds.includes(item.id);
            const thumbUrl = thumbnails[String(item.sourcePageIndex)];
            const annCount = (annotationsByPage[item.id] ?? []).length;

            return (
              <div
                key={item.id}
                className={`rounded-xl border p-2 flex flex-col gap-2 transition-colors ${
                  isActive
                    ? 'border-[#2563EB] dark:border-cyan-400 bg-blue-500/[0.06]'
                    : 'border-slate-900/10 dark:border-white/10 surface-subtle'
                } ${item.deleted ? 'opacity-55' : ''}`}
              >
                {/* Top Row: Selection Checkbox + Order Badge */}
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-mono font-bold text-[#0A1124] dark:text-white">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      disabled={item.deleted}
                      onChange={() => toggleSelectPage(item.id)}
                      aria-label={`Select page ${planIdx + 1}`}
                      className="w-3.5 h-3.5 rounded"
                    />
                    <span>#{planIdx + 1}</span>
                  </label>
                  <div className="flex items-center gap-1 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    {item.rotateDegrees !== 0 && <span>{item.rotateDegrees}°</span>}
                    {annCount > 0 && (
                      <span
                        title={`${annCount} visual annotations`}
                        className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300 font-bold"
                      >
                        {annCount}✎
                      </span>
                    )}
                  </div>
                </div>

                {/* Clickable Thumbnail Canvas Image */}
                <button
                  type="button"
                  onClick={() => setActivePageId(item.id)}
                  className="relative w-full aspect-[3/4] rounded-lg overflow-hidden bg-white border border-slate-900/10 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                >
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={`Page ${item.sourcePageIndex + 1} preview`}
                      style={{
                        transform: `rotate(${item.rotateDegrees}deg)`,
                      }}
                      className="max-w-full max-h-full object-contain transition-transform duration-200"
                    />
                  ) : (
                    <span className="font-mono text-[11px] text-slate-400">
                      P{item.sourcePageIndex + 1}
                    </span>
                  )}
                  {item.deleted && (
                    <span className="absolute inset-0 bg-red-950/35 flex items-center justify-center text-[10px] font-bold text-white uppercase tracking-wider">
                      Removed
                    </span>
                  )}
                </button>

                {/* Per-Page Reorder / Rotate / Delete Controls */}
                <div className="grid grid-cols-4 gap-1">
                  <button
                    type="button"
                    disabled={planIdx === 0}
                    onClick={() => movePage(item.id, -1)}
                    aria-label={`Move page ${planIdx + 1} earlier`}
                    className="min-h-[28px] rounded-md bg-white dark:bg-[#090E1C] border border-slate-900/10 dark:border-white/10 flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={planIdx === pagePlan.length - 1}
                    onClick={() => movePage(item.id, 1)}
                    aria-label={`Move page ${planIdx + 1} later`}
                    className="min-h-[28px] rounded-md bg-white dark:bg-[#090E1C] border border-slate-900/10 dark:border-white/10 flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => rotatePage(item.id, 90)}
                    aria-label={`Rotate page ${planIdx + 1} clockwise`}
                    className="min-h-[28px] rounded-md bg-white dark:bg-[#090E1C] border border-slate-900/10 dark:border-white/10 flex items-center justify-center cursor-pointer"
                  >
                    <RotateCw className="w-3 h-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleDeletePage(item.id)}
                    aria-label={
                      item.deleted
                        ? `Restore page ${planIdx + 1}`
                        : `Delete page ${planIdx + 1}`
                    }
                    className={`min-h-[28px] rounded-md border flex items-center justify-center cursor-pointer ${
                      item.deleted
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                        : 'bg-white dark:bg-[#090E1C] border-slate-900/10 dark:border-white/10 hover:text-red-600'
                    }`}
                  >
                    {item.deleted ? (
                      <Undo2 className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Export, Extract Selected & Optional Merge/Watermark Panel */}
      <div className="rounded-2xl bg-white dark:bg-[#090E1C] border border-slate-900/10 dark:border-white/10 p-4 space-y-3.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <p className="font-display text-sm font-bold text-[#0A1124] dark:text-white">
              Export New PDF Copy
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {keptPages.length} kept {keptPages.length === 1 ? 'page' : 'pages'}
              {totalAnnotationCount > 0
                ? ` · ${totalAnnotationCount} visual ${totalAnnotationCount === 1 ? 'annotation' : 'annotations'}`
                : ''}
              {mergeIds.length > 0 ? ` · +${mergeIds.length} merged PDF` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="min-h-[34px] px-3 rounded-xl surface-subtle inline-flex items-center gap-1.5 font-semibold cursor-pointer"
          >
            <span>Stamp, Watermark &amp; Merge</span>
            {showAdvanced ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {showAdvanced && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-slate-900/8 dark:border-white/8">
            <div className="space-y-2.5">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={addPageNumbers}
                  onChange={(e) => setAddPageNumbers(e.target.checked)}
                  className="w-4 h-4 rounded"
                />
                <span>Stamp bottom-center page numbers (1 / N)</span>
              </label>

              <div>
                <label htmlFor="uvora-pdf-wm" className="block font-semibold mb-1">
                  Optional Diagonal Watermark
                </label>
                <input
                  id="uvora-pdf-wm"
                  type="text"
                  value={watermarkText}
                  onChange={(e) => setWatermarkText(e.target.value)}
                  placeholder="e.g. DRAFT or REVIEW COPY"
                  className="w-full min-h-[38px] px-3 rounded-xl surface-subtle"
                />
              </div>

              <div>
                <label htmlFor="uvora-pdf-filename" className="block font-semibold mb-1">
                  Output Filename
                </label>
                <input
                  id="uvora-pdf-filename"
                  type="text"
                  value={exportFilename}
                  onChange={(e) => onExportFilenameChange(e.target.value)}
                  className="w-full min-h-[38px] px-3 rounded-xl surface-subtle font-mono"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <div>
                <label htmlFor="uvora-pdf-manual-range" className="block font-semibold mb-1">
                  Advanced Manual Page Range (Optional Override)
                </label>
                <input
                  id="uvora-pdf-manual-range"
                  type="text"
                  value={manualRangeExpr}
                  onChange={(e) => setManualRangeExpr(e.target.value)}
                  placeholder="Leave blank to use visual order above (e.g. 1-2, 3)"
                  className="w-full min-h-[38px] px-3 rounded-xl surface-subtle font-mono"
                />
              </div>

              {otherPdfs.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-semibold inline-flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Append Additional Open PDFs (Merge)</span>
                  </p>
                  <div className="space-y-1">
                    {otherPdfs.map((other) => {
                      const checked = mergeIds.includes(other.id);
                      return (
                        <label
                          key={other.id}
                          className="flex items-center gap-2 p-2 rounded-lg surface-subtle cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setMergeIds((prev) =>
                                checked
                                  ? prev.filter((id) => id !== other.id)
                                  : [...prev, other.id]
                              )
                            }
                            className="w-4 h-4 rounded"
                          />
                          <span className="truncate flex-1 font-medium">{other.fileName}</span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {other.pageCount}p
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <Button
            variant="primary"
            size="md"
            disabled={isExporting || keptPages.length === 0}
            onClick={() => void runExport('all')}
            className="min-h-[44px] flex-1 sm:flex-initial"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{isExporting ? 'Building PDF…' : 'Export Modified PDF'}</span>
          </Button>

          <Button
            variant="secondary"
            size="md"
            disabled={isExporting || selectedIds.length === 0}
            onClick={() => void runExport('selected')}
            className="min-h-[44px]"
          >
            {selectedIds.length > 0 ? (
              <CheckSquare className="w-4 h-4" aria-hidden="true" />
            ) : (
              <FileOutput className="w-4 h-4" aria-hidden="true" />
            )}
            <span>
              Extract Selected{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
            </span>
          </Button>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          Honest PDF capabilities: Visual page viewing, zoom, page thumbnails, reordering, per-page rotation, page deletion, extracting selected pages, merging PDFs, page numbering, watermarking, and visual annotations (highlight, draw, box, text notes) burned into your new PDF copy. Direct in-place reflow editing of existing embedded PDF text is intentionally not claimed.
        </p>
      </div>
    </div>
  );
}
