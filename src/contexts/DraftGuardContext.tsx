import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AlertTriangle, ArrowRight, Save, X } from 'lucide-react';

export type DraftEditorId = 'outline' | 'exam' | 'mixer' | 'question_bank' | 'exercise';

const SKIP_NAV_CONFIRM_STORAGE_KEY = 'toan9_draft_guard_skip_confirm_v1';

function readInitialSkipNavConfirm(): boolean {
  try {
    return window.localStorage.getItem(SKIP_NAV_CONFIRM_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

interface DraftGuardContextValue {
  dirtyEditors: Record<string, boolean>;
  isAnyEditorDirty: boolean;
  skipNavConfirm: boolean;
  setSkipNavConfirm: (skip: boolean) => void;
  setEditorDirty: (editorId: DraftEditorId, dirty: boolean) => void;
  clearEditorDirty: (editorId: DraftEditorId) => void;
  guardNavigation: (action: () => void) => void;
}

const DraftGuardContext = createContext<DraftGuardContextValue | undefined>(undefined);

export const DraftGuardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dirtyEditors, setDirtyEditors] = useState<Record<string, boolean>>({});
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [skipNavConfirm, setSkipNavConfirmState] = useState<boolean>(readInitialSkipNavConfirm);
  const [dontAskAgainChecked, setDontAskAgainChecked] = useState<boolean>(false);
  const pendingActionRef = useRef<(() => void) | null>(null);

  const setSkipNavConfirm = useCallback((skip: boolean) => {
    setSkipNavConfirmState(skip);
    try {
      if (skip) {
        window.localStorage.setItem(SKIP_NAV_CONFIRM_STORAGE_KEY, 'true');
      } else {
        window.localStorage.removeItem(SKIP_NAV_CONFIRM_STORAGE_KEY);
      }
    } catch {
      // ignore storage failure
    }
  }, []);

  const setEditorDirty = useCallback((editorId: DraftEditorId, dirty: boolean) => {
    setDirtyEditors((prev) => {
      const current = Boolean(prev[editorId]);
      if (current === dirty) return prev;
      if (!dirty) {
        const next = { ...prev };
        delete next[editorId];
        return next;
      }
      return { ...prev, [editorId]: true };
    });
  }, []);

  const clearEditorDirty = useCallback((editorId: DraftEditorId) => {
    setDirtyEditors((prev) => {
      if (!prev[editorId]) return prev;
      const next = { ...prev };
      delete next[editorId];
      return next;
    });
  }, []);

  const isAnyEditorDirty = useMemo(
    () => Object.values(dirtyEditors).some(Boolean),
    [dirtyEditors]
  );

  // Prevent accidental browser tab close / F5 reload when an editor has unsaved draft changes
  useEffect(() => {
    if (!isAnyEditorDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isAnyEditorDirty]);

  // Close confirm dialog with Escape
  useEffect(() => {
    if (!isConfirmOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        pendingActionRef.current = null;
        setIsConfirmOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isConfirmOpen]);

  const guardNavigation = useCallback(
    (action: () => void) => {
      if (!isAnyEditorDirty || skipNavConfirm) {
        action();
        return;
      }
      setDontAskAgainChecked(false);
      pendingActionRef.current = action;
      setIsConfirmOpen(true);
    },
    [isAnyEditorDirty, skipNavConfirm]
  );

  const handleStay = () => {
    pendingActionRef.current = null;
    setIsConfirmOpen(false);
  };

  const handleConfirmSwitch = () => {
    if (dontAskAgainChecked) {
      setSkipNavConfirm(true);
    }
    const fn = pendingActionRef.current;
    pendingActionRef.current = null;
    setIsConfirmOpen(false);
    if (fn) {
      fn();
    }
  };

  return (
    <DraftGuardContext.Provider
      value={{
        dirtyEditors,
        isAnyEditorDirty,
        skipNavConfirm,
        setSkipNavConfirm,
        setEditorDirty,
        clearEditorDirty,
        guardNavigation,
      }}
    >
      {children}

      {isConfirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={handleStay}
        >
          <div
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="draft-guard-title"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="draft-guard-title" className="text-base font-extrabold text-slate-900">
                    Xác nhận chuyển trang
                  </h3>
                  <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1 mt-0.5">
                    <Save className="w-3 h-3" />
                    <span>Bản nháp đã được tự động lưu vào trình duyệt</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleStay}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded-2xl p-4">
              Bạn đang có nội dung chưa hoàn thành. Dữ liệu tạm thời sẽ được lưu lại, bạn có chắc chắn muốn chuyển trang?
            </p>

            <label className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-slate-700 cursor-pointer select-none hover:bg-amber-50 transition">
              <input
                type="checkbox"
                checked={dontAskAgainChecked}
                onChange={(e) => setDontAskAgainChecked(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-500 cursor-pointer shrink-0"
              />
              <span className="leading-snug">
                <span className="block font-bold text-slate-900">
                  Không hỏi lại mỗi khi chuyển trang
                </span>
                <span className="block text-[11px] text-slate-500 mt-0.5">
                  Dữ liệu vẫn tiếp tục tự động lưu nháp. Có thể bật lại cảnh báo bất cứ lúc nào trên thanh trạng thái nháp.
                </span>
              </span>
            </label>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleStay}
                className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                Ở lại tiếp tục soạn
              </button>
              <button
                type="button"
                onClick={handleConfirmSwitch}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shadow-xs transition cursor-pointer"
              >
                <span>Chuyển trang</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </DraftGuardContext.Provider>
  );
};

export function useDraftGuard(): DraftGuardContextValue {
  const ctx = useContext(DraftGuardContext);
  if (!ctx) {
    throw new Error('useDraftGuard must be used within a DraftGuardProvider');
  }
  return ctx;
}
