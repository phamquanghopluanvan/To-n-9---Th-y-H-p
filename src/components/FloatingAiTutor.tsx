import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { ExternalAiPrompt } from './AiTutorView';
const AiTutorView = React.lazy(()=>import('./AiTutorView').then(m=>({default:m.AiTutorView})).catch(()=>({default:()=> <p role="alert" className="p-4">Chưa tải được trợ lý. Kiểm tra kết nối và tải lại trang sau khi lưu công việc.</p>})));
import { Bot, X, Maximize2, Minimize2, RotateCcw, Sparkles } from 'lucide-react';

interface FloatingAiTutorProps {
  externalPrompt?: ExternalAiPrompt | null;
  onConsumeExternalPrompt?: () => void;
}

type ResizeDirection = 'left' | 'top' | 'top-left';

interface WindowSize {
  width: number;
  height: number;
}

const STORAGE_KEY = 'toan9_floating_ai_window_size_v1';
const DEFAULT_SIZE: WindowSize = { width: 480, height: 640 };
const EXPANDED_SIZE: WindowSize = { width: 740, height: 760 };
const MIN_WIDTH = 360;
const MIN_HEIGHT = 440;
const VIEWPORT_MARGIN = 24;

function clampSize(size: WindowSize, vw: number, vh: number): WindowSize {
  const maxW = Math.max(MIN_WIDTH, vw - VIEWPORT_MARGIN);
  const maxH = Math.max(MIN_HEIGHT, vh - VIEWPORT_MARGIN);
  return {
    width: Math.round(Math.min(maxW, Math.max(MIN_WIDTH, size.width))),
    height: Math.round(Math.min(maxH, Math.max(MIN_HEIGHT, size.height))),
  };
}

function loadSavedSize(): WindowSize {
  if (typeof window === 'undefined') return DEFAULT_SIZE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed?.width === 'number' && typeof parsed?.height === 'number') {
        return clampSize(
          { width: parsed.width, height: parsed.height },
          window.innerWidth,
          window.innerHeight
        );
      }
    }
  } catch {
    // ignore storage errors
  }
  return clampSize(DEFAULT_SIZE, window.innerWidth, window.innerHeight);
}

export const FloatingAiTutor: React.FC<FloatingAiTutorProps> = ({
  externalPrompt,
  onConsumeExternalPrompt,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [hasMountedOnce, setHasMountedOnce] = useState(false);
  const [size, setSize] = useState<WindowSize>(loadSavedSize);
  const [isResizing, setIsResizing] = useState(false);
  const [activeEdge, setActiveEdge] = useState<ResizeDirection | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  const dragRef = useRef<{
    direction: ResizeDirection;
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
  } | null>(null);
  const latestSizeRef = useRef<WindowSize>(size);
  latestSizeRef.current = size;

  const openWindow = useCallback(() => {
    setHasMountedOnce(true);
    setIsOpen(true);
  }, []);

  // Auto-open floating chat window whenever student clicks "Hỏi AI" from an exercise
  useEffect(() => {
    if (externalPrompt && externalPrompt.text.trim()) {
      openWindow();
    }
  }, [externalPrompt, openWindow]);

  // Track viewport size changes & keep window within bounds
  useEffect(() => {
    const handleViewportResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setIsMobileViewport(vw < 640);
      setSize((prev) => clampSize(prev, vw, vh));
    };
    window.addEventListener('resize', handleViewportResize);
    return () => window.removeEventListener('resize', handleViewportResize);
  }, []);

  // Pointer-based drag resizing
  const handleResizeStart = (direction: ResizeDirection) => (e: React.PointerEvent) => {
    if (isMobileViewport) return;
    e.preventDefault();
    e.stopPropagation();

    dragRef.current = {
      direction,
      startX: e.clientX,
      startY: e.clientY,
      startWidth: latestSizeRef.current.width,
      startHeight: latestSizeRef.current.height,
    };
    setIsResizing(true);
    setActiveEdge(direction);

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;

      const deltaX = drag.startX - moveEvent.clientX;
      const deltaY = drag.startY - moveEvent.clientY;

      let nextWidth = drag.startWidth;
      let nextHeight = drag.startHeight;

      if (drag.direction === 'left' || drag.direction === 'top-left') {
        nextWidth = drag.startWidth + deltaX;
      }
      if (drag.direction === 'top' || drag.direction === 'top-left') {
        nextHeight = drag.startHeight + deltaY;
      }

      const clamped = clampSize(
        { width: nextWidth, height: nextHeight },
        window.innerWidth,
        window.innerHeight
      );
      setSize(clamped);
    };

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      dragRef.current = null;
      setIsResizing(false);
      setActiveEdge(null);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(latestSizeRef.current));
      } catch {
        // ignore storage errors
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
  };

  const isExpanded = size.width >= 620 || size.height >= 710;
  const isDefaultSize =
    Math.abs(size.width - DEFAULT_SIZE.width) <= 8 &&
    Math.abs(size.height - DEFAULT_SIZE.height) <= 8;

  const applySizePreset = (target: WindowSize) => {
    const clamped = clampSize(target, window.innerWidth, window.innerHeight);
    setSize(clamped);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clamped));
    } catch {
      // ignore
    }
  };

  const handleToggleExpand = () => {
    if (isExpanded) {
      applySizePreset(DEFAULT_SIZE);
    } else {
      applySizePreset(EXPANDED_SIZE);
    }
  };

  const handleResetSize = () => {
    applySizePreset(DEFAULT_SIZE);
  };

  return (
    <>
      {/* Resizable Floating Chat Window (kept mounted after first open to preserve conversation & unsent drafts) */}
      {hasMountedOnce && (
        <div
          className={`fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-50 flex-col bg-white rounded-2xl border shadow-2xl overflow-hidden ${
            isOpen ? 'flex' : 'hidden'
          } ${
            isResizing
              ? 'border-blue-500 ring-2 ring-blue-500/20 select-none transition-none'
              : 'border-slate-200/95 transition-[width,height,box-shadow] duration-200 ease-out'
          }`}
          style={
            isMobileViewport
              ? {
                  width: 'calc(100vw - 1.5rem)',
                  height: 'calc(100vh - 3rem)',
                }
              : {
                  width: `${size.width}px`,
                  height: `${size.height}px`,
                }
          }
          role="dialog"
          aria-label="Cửa sổ Trợ lý AI Toán 9"
        >
          {/* Desktop Interactive Resize Handles (Top-Left Corner, Left Edge, Top Edge) */}
          {!isMobileViewport && (
            <>
              {/* Top-left corner handle */}
              <div
                onPointerDown={handleResizeStart('top-left')}
                onDoubleClick={handleToggleExpand}
                className="absolute top-0 left-0 w-5 h-5 z-30 cursor-nwse-resize group"
                title="Kéo để thay đổi chiều rộng và chiều cao cửa sổ (nhấn đúp để mở rộng)"
                aria-label="Thay đổi kích thước cửa sổ chat"
              >
                <svg
                  viewBox="0 0 16 16"
                  className={`w-3.5 h-3.5 m-1 transition-colors ${
                    activeEdge === 'top-left'
                      ? 'text-blue-400'
                      : 'text-slate-500 group-hover:text-blue-300'
                  }`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                >
                  <path d="M2.5 9.5 L9.5 2.5" />
                  <path d="M2.5 5.5 L5.5 2.5" />
                </svg>
              </div>

              {/* Left edge resize bar */}
              <div
                onPointerDown={handleResizeStart('left')}
                className="absolute top-5 bottom-3 left-0 w-2 z-20 cursor-ew-resize group flex items-center justify-start"
                title="Kéo cạnh trái để thay đổi chiều rộng"
              >
                <span
                  className={`w-0.5 h-12 rounded-full transition-colors ${
                    activeEdge === 'left'
                      ? 'bg-blue-500'
                      : 'bg-transparent group-hover:bg-blue-400/70'
                  }`}
                />
              </div>

              {/* Top edge resize bar */}
              <div
                onPointerDown={handleResizeStart('top')}
                className="absolute top-0 left-5 right-5 h-2 z-20 cursor-ns-resize group flex items-start justify-center"
                title="Kéo cạnh trên để thay đổi chiều cao"
              >
                <span
                  className={`h-0.5 w-12 rounded-full transition-colors ${
                    activeEdge === 'top'
                      ? 'bg-blue-500'
                      : 'bg-transparent group-hover:bg-blue-400/70'
                  }`}
                />
              </div>
            </>
          )}

          {/* Live Dimension HUD (visible only while actively dragging to resize) */}
          {isResizing && !isMobileViewport && (
            <div className="pointer-events-none absolute top-14 left-3 z-30 px-2.5 py-1 rounded-lg bg-slate-900/90 text-white font-mono text-[11px] tabular-nums shadow-md">
              {size.width} × {size.height} px
            </div>
          )}

          {/* Window Title Bar */}
          <div
            onDoubleClick={!isMobileViewport ? handleToggleExpand : undefined}
            className="pl-5 pr-3.5 py-3 bg-slate-950 text-white flex items-center justify-between gap-3 shrink-0 select-none"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <div className="text-[13px] font-bold tracking-tight truncate">
                  Trợ lý AI Toán 9
                </div>
                <div className="text-[11px] text-slate-400 truncate flex items-center gap-1.5">
                  <span>Giải từng bước</span>
                  <span aria-hidden="true">·</span>
                  <span>LaTeX chuẩn</span>
                  {!isMobileViewport && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Kéo cạnh để đổi cỡ</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {!isMobileViewport && !isDefaultSize && (
                <button
                  type="button"
                  onClick={handleResetSize}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
                  title="Đặt lại kích thước mặc định (480 × 640)"
                  aria-label="Đặt lại kích thước mặc định"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}

              {!isMobileViewport && (
                <button
                  type="button"
                  onClick={handleToggleExpand}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
                  title={isExpanded ? 'Thu về kích thước chuẩn' : 'Mở rộng cửa sổ chat'}
                  aria-label={isExpanded ? 'Thu về kích thước chuẩn' : 'Mở rộng cửa sổ chat'}
                >
                  {isExpanded ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
                title="Thu gọn Trợ lý AI"
                aria-label="Thu gọn Trợ lý AI"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Embedded Resizable Chat Workspace */}
          <div className="flex-1 min-h-0 overflow-hidden bg-slate-50">
            <React.Suspense fallback={<p role="status" className="p-4">Đang mở trợ lý…</p>}>
            <AiTutorView
              isFloating
              externalPrompt={externalPrompt}
              onConsumeExternalPrompt={onConsumeExternalPrompt}
            />
            </React.Suspense>
          </div>
        </div>
      )}

      {/* Bottom-Right Floating Launcher Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={openWindow}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 pl-3.5 pr-4 py-3 rounded-2xl bg-slate-950 hover:bg-blue-700 text-white shadow-xl border border-slate-800/80 transition-colors duration-150 cursor-pointer group"
          title="Mở cửa sổ Trợ lý AI giải đáp bài tập Toán 9"
        >
          <span className="w-8 h-8 rounded-xl bg-blue-600 group-hover:bg-white/20 flex items-center justify-center shrink-0 transition-colors">
            <Sparkles className="w-4 h-4 text-white" />
          </span>
          <span className="text-left leading-tight">
            <span className="block text-xs font-bold whitespace-nowrap">Trợ lý AI</span>
            <span className="hidden sm:block text-[11px] text-slate-300 group-hover:text-blue-100 whitespace-nowrap">
              Hỏi bài trực tiếp
            </span>
          </span>
        </button>
      )}
    </>
  );
};
