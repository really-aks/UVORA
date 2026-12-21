/**
 * Local visual PDF canvas renderer powered by `pdfjs-dist` (legacy build).
 * Lazily imported ONLY when a PDF file is active in the File Workspace so the main
 * application bundle stays small and fast on mobile connections.
 * Shares the exact same legacy runtime and local Vite-bundled worker as
 * `pdfDocumentEngine.ts` (zero duplicate PDF.js bundles, zero external CDN requests,
 * broad Android/Safari compatibility).
 */

export interface PdfVisualDocumentHandle {
  pageCount: number;
  renderPageToCanvas: (
    sourcePageIndex: number,
    canvas: HTMLCanvasElement,
    scale: number,
    extraRotation?: number
  ) => Promise<{ width: number; height: number }>;
  renderThumbnailDataUrl: (
    sourcePageIndex: number,
    maxWidth?: number,
    extraRotation?: number
  ) => Promise<string>;
  destroy: () => Promise<void>;
}

let workerConfigured = false;

export async function loadPdfVisualDocument(
  buffer: ArrayBuffer
): Promise<PdfVisualDocumentHandle> {
  const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');

  if (isBrowser && !workerConfigured) {
    const workerModule = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url');
    pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;
    workerConfigured = true;
  }

  // Always hand PDF.js an independent copy so the original ArrayBuffer stays untouched
  const dataCopy = new Uint8Array(buffer.slice(0));
  const loadingTask = pdfjs.getDocument({
    data: dataCopy,
    enableXfa: false,
  });
  const pdfDoc = await loadingTask.promise;

  // Track active render tasks per canvas so rapid zoom/page flips cancel cleanly
  const activeCanvasTasks = new WeakMap<
    HTMLCanvasElement,
    { cancel: () => void }
  >();

  return {
    pageCount: pdfDoc.numPages,

    async renderPageToCanvas(
      sourcePageIndex: number,
      canvas: HTMLCanvasElement,
      scale: number,
      extraRotation = 0
    ) {
      const prevTask = activeCanvasTasks.get(canvas);
      if (prevTask) {
        try {
          prevTask.cancel();
        } catch {
          // ignore cancellation race
        }
      }

      const page = await pdfDoc.getPage(sourcePageIndex + 1);
      const totalRotation = ((page.rotate + extraRotation) % 360 + 360) % 360;
      const viewport = page.getViewport({ scale, rotation: totalRotation });
      const dpr =
        typeof window !== 'undefined'
          ? Math.min(window.devicePixelRatio || 1, 2)
          : 1;

      canvas.width = Math.max(1, Math.floor(viewport.width * dpr));
      canvas.height = Math.max(1, Math.floor(viewport.height * dpr));
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return { width: viewport.width, height: viewport.height };
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, viewport.width, viewport.height);

      const renderTask = page.render({
        canvas,
        canvasContext: ctx,
        viewport,
      });
      activeCanvasTasks.set(canvas, renderTask);

      try {
        await renderTask.promise;
      } catch (err) {
        const name = err instanceof Error ? err.name : '';
        if (name !== 'RenderingCancelledException') {
          throw err;
        }
      } finally {
        if (activeCanvasTasks.get(canvas) === renderTask) {
          activeCanvasTasks.delete(canvas);
        }
      }

      return {
        width: Math.floor(viewport.width),
        height: Math.floor(viewport.height),
      };
    },

    async renderThumbnailDataUrl(
      sourcePageIndex: number,
      maxWidth = 156,
      extraRotation = 0
    ) {
      const page = await pdfDoc.getPage(sourcePageIndex + 1);
      const totalRotation = ((page.rotate + extraRotation) % 360 + 360) % 360;
      const baseViewport = page.getViewport({ scale: 1, rotation: totalRotation });
      const thumbScale = Math.max(0.15, Math.min(0.65, maxWidth / baseViewport.width));
      const viewport = page.getViewport({ scale: thumbScale, rotation: totalRotation });

      const offscreen = document.createElement('canvas');
      offscreen.width = Math.max(1, Math.floor(viewport.width));
      offscreen.height = Math.max(1, Math.floor(viewport.height));

      const ctx = offscreen.getContext('2d');
      if (!ctx) return '';

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, offscreen.width, offscreen.height);

      await page.render({
        canvas: offscreen,
        canvasContext: ctx,
        viewport,
      }).promise;

      const dataUrl = offscreen.toDataURL('image/png');
      // Release canvas backing store immediately
      offscreen.width = 0;
      offscreen.height = 0;
      return dataUrl;
    },

    async destroy() {
      try {
        await pdfDoc.cleanup();
        await loadingTask.destroy();
      } catch {
        // ignore if already destroyed
      }
    },
  };
}
