import { useEffect, useRef, useState } from 'react';
import { FileText } from 'lucide-react';
import {
  type PdfDocumentSession,
  createBoundedTaskQueue,
} from '../../../lib/files/engines/pdfDocumentEngine';

// Shared low-concurrency thumbnail queue (max 2 concurrent page renders across the page)
// so scrolling large PDFs never spikes mobile GPU/RAM.
const sharedThumbnailQueue = createBoundedTaskQueue(2);

export interface PdfPageThumbnailProps {
  session: PdfDocumentSession | null;
  sourcePageIndex: number;
  extraRotation?: number;
  maxWidth?: number;
  label: string;
  className?: string;
}

/**
 * Lazy, memory-bounded PDF page thumbnail using IntersectionObserver + bounded render queue.
 * Never eagerly renders offscreen pages; cancels pending work and drops data URLs on unmount.
 */
export function PdfPageThumbnail({
  session,
  sourcePageIndex,
  extraRotation = 0,
  maxWidth = 152,
  label,
  className = '',
}: PdfPageThumbnailProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsNearViewport(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: '220px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isNearViewport || !session || session.isDestroyed) {
      setDataUrl(null);
      return;
    }

    const controller = new AbortController();
    let active = true;
    setFailed(false);

    sharedThumbnailQueue
      .enqueue(async () => {
        if (!active || controller.signal.aborted || session.isDestroyed) return null;
        return session.renderThumbnailDataUrl(sourcePageIndex, {
          maxWidth,
          extraRotation,
          signal: controller.signal,
        });
      })
      .then((url) => {
        if (!active || controller.signal.aborted) return;
        if (url) {
          setDataUrl(url);
        } else {
          setFailed(true);
        }
      })
      .catch(() => {
        if (active && !controller.signal.aborted) {
          setFailed(true);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [isNearViewport, session, sourcePageIndex, extraRotation, maxWidth]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full aspect-[3/4] rounded-[10px] border border-slate-200/80 dark:border-slate-700/80 bg-slate-100/90 dark:bg-slate-900/70 overflow-hidden flex items-center justify-center ${className}`}
    >
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={label}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-contain bg-white"
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-1 text-slate-400 dark:text-slate-500 px-2 text-center">
          <FileText className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] font-mono tabular-nums">
            {failed ? 'Preview N/A' : `Page ${sourcePageIndex + 1}`}
          </span>
        </div>
      )}
    </div>
  );
}
