import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Download, FileText, Loader2, ZoomIn, ZoomOut } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

interface PdfWebPreviewProps {
  title: string;
  pdfBlob?: Blob | null;
  pageImages?: string[] | null;
  isLoading?: boolean;
  loadingText?: string;
  errorText?: string | null;
  onDownloadPdf?: () => void;
  isDownloading?: boolean;
}

const ZOOM_STEPS = [0.75, 1, 1.25];

export const PdfWebPreview: React.FC<PdfWebPreviewProps> = ({
  title,
  pdfBlob,
  pageImages,
  isLoading = false,
  loadingText = 'Đang dựng bản xem trước PDF chuẩn A4...',
  errorText = null,
  onDownloadPdf,
  isDownloading = false,
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [renderedCanvases, setRenderedCanvases] = useState<string[]>([]);
  const [blobPageCount, setBlobPageCount] = useState<number>(0);
  const [isRenderingBlob, setIsRenderingBlob] = useState<boolean>(false);
  const [blobRenderError, setBlobRenderError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (pageImages && pageImages.length > 0) {
      setRenderedCanvases([]);
      setBlobPageCount(pageImages.length);
      setIsRenderingBlob(false);
      setBlobRenderError(null);
      return;
    }

    if (!pdfBlob) {
      setRenderedCanvases([]);
      setBlobPageCount(0);
      setIsRenderingBlob(false);
      setBlobRenderError(null);
      return;
    }

    let cancelled = false;
    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;

    const renderPdfBlob = async () => {
      setIsRenderingBlob(true);
      setBlobRenderError(null);
      setRenderedCanvases([]);
      try {
        const buffer = await pdfBlob.arrayBuffer();
        if (cancelled) return;

        loadingTask = pdfjsLib.getDocument({
          data: new Uint8Array(buffer),
          useSystemFonts: true,
        });
        const pdfDoc = await loadingTask.promise;
        if (cancelled) {
          await pdfDoc.cleanup();
          return;
        }

        const numPages = pdfDoc.numPages;
        setBlobPageCount(numPages);

        const nextPages: string[] = [];
        for (let pageNum = 1; pageNum <= numPages; pageNum += 1) {
          if (cancelled) break;
          const page = await pdfDoc.getPage(pageNum);
          const baseViewport = page.getViewport({ scale: 1 });
          const targetWidthPx = 794 * 2; // Crisp 2x A4 width
          const scale = Math.min(3, Math.max(1.5, targetWidthPx / baseViewport.width));
          const viewport = page.getViewport({ scale });

          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({
              canvas,
              canvasContext: ctx,
              viewport,
            }).promise;
            nextPages.push(canvas.toDataURL('image/png'));
          }
          page.cleanup();
        }

        await pdfDoc.cleanup();
        if (!cancelled) {
          setRenderedCanvases(nextPages);
        }
      } catch (err) {
        if (!cancelled) {
          setBlobRenderError(
            err instanceof Error
              ? err.message
              : 'Không thể giải mã tệp PDF để xem trực tiếp trên trình duyệt.'
          );
        }
      } finally {
        if (!cancelled) {
          setIsRenderingBlob(false);
        }
      }
    };

    void renderPdfBlob();

    return () => {
      cancelled = true;
      if (loadingTask) {
        void loadingTask.destroy();
      }
    };
  }, [pdfBlob, pageImages]);

  const pagesToShow =
    pageImages && pageImages.length > 0 ? pageImages : renderedCanvases;
  const totalPages = pagesToShow.length || blobPageCount;
  const effectiveLoading = isLoading || isRenderingBlob;
  const effectiveError = errorText || blobRenderError;

  const currentZoomIndex = ZOOM_STEPS.indexOf(zoom);
  const canZoomOut = currentZoomIndex > 0;
  const canZoomIn = currentZoomIndex >= 0 && currentZoomIndex < ZOOM_STEPS.length - 1;

  if (effectiveLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 py-16 px-4 text-center flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-rose-600" />
        <div className="text-xs font-bold text-slate-700">{loadingText}</div>
        <div className="text-[11px] text-slate-500">
          Vui lòng chờ trong giây lát để hiển thị đầy đủ từng trang A4...
        </div>
      </div>
    );
  }

  if (effectiveError) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50/70 py-10 px-4 text-center space-y-3">
        <div className="text-xs font-bold text-rose-800">{effectiveError}</div>
        {onDownloadPdf && (
          <button
            type="button"
            disabled={isDownloading}
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Tải file PDF về máy để xem</span>
          </button>
        )}
      </div>
    );
  }

  if (pagesToShow.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 py-12 px-4 text-center text-xs text-slate-500">
        Chưa có dữ liệu trang PDF để hiển thị.
      </div>
    );
  }

  const maxWidthPx = Math.round(760 * zoom);

  return (
    <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-200/75">
      {/* Compact PDF Reader Toolbar */}
      <div className="bg-slate-900 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-4 h-4 text-rose-400 shrink-0" />
          <span className="text-xs font-bold truncate max-w-[240px] sm:max-w-[360px]">
            {title}
          </span>
          <span className="px-2 py-0.5 rounded bg-white/15 text-[11px] font-bold tabular-nums shrink-0">
            {totalPages} trang A4
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center bg-white/10 rounded-lg p-0.5">
            <button
              type="button"
              disabled={!canZoomOut}
              onClick={() => canZoomOut && setZoom(ZOOM_STEPS[currentZoomIndex - 1])}
              title="Thu nhỏ"
              className="p-1.5 rounded hover:bg-white/15 disabled:opacity-40 transition cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[11px] font-bold tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              disabled={!canZoomIn}
              onClick={() => canZoomIn && setZoom(ZOOM_STEPS[currentZoomIndex + 1])}
              title="Phóng to"
              className="p-1.5 rounded hover:bg-white/15 disabled:opacity-40 transition cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {onDownloadPdf && (
            <button
              type="button"
              disabled={isDownloading}
              onClick={onDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-[11px] font-bold transition cursor-pointer"
            >
              {isDownloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>Tải PDF</span>
            </button>
          )}
        </div>
      </div>

      {/* Scrollable A4 Pages Viewport */}
      <div
        ref={containerRef}
        className="max-h-[820px] overflow-auto p-3 sm:p-5 space-y-4"
      >
        {pagesToShow.map((src, idx) => (
          <div
            key={idx}
            style={{ maxWidth: `${maxWidthPx}px` }}
            className="mx-auto bg-white shadow-md border border-slate-300/80 rounded-sm overflow-hidden"
          >
            <img
              src={src}
              alt={`${title} - Trang ${idx + 1}`}
              className="w-full h-auto block select-none"
            />
            <div className="bg-slate-50 border-t border-slate-200 px-3 py-1 text-right text-[10px] font-semibold text-slate-500">
              Trang {idx + 1} / {totalPages}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
