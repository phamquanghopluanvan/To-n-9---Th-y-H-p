import React, { useState } from 'react';
import { Check, CheckCircle2, RotateCcw } from 'lucide-react';
import { formatDraftSavedTime } from '../utils/draftStorage';
import { useDraftGuard } from '../contexts/DraftGuardContext';

interface DraftStatusBarProps {
  lastSavedAt: number | null;
  isDirty: boolean;
  onResetDraft: () => void;
  onFinalizeOfficial?: () => void;
  finalizeLabel?: string;
  officialNotice?: string | null;
  compact?: boolean;
}

export const DraftStatusBar: React.FC<DraftStatusBarProps> = ({
  lastSavedAt,
  isDirty,
  onResetDraft,
  onFinalizeOfficial,
  finalizeLabel = 'Lưu chính thức',
  officialNotice,
  compact = false,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const { skipNavConfirm, setSkipNavConfirm } = useDraftGuard();
  const formattedTime = formatDraftSavedTime(lastSavedAt);

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border ${
        compact ? 'px-3 py-2' : 'px-4 py-2.5'
      } ${
        isDirty || formattedTime
          ? 'bg-emerald-50/70 border-emerald-200'
          : 'bg-slate-50 border-slate-200'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2.5 text-xs">
        {officialNotice ? (
          <span className="inline-flex items-center gap-1.5 font-bold text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{officialNotice}</span>
          </span>
        ) : formattedTime ? (
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-900 tabular-nums">
            <span aria-hidden="true">🟢</span>
            <span>Đã tự động lưu nháp lúc {formattedTime}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-500">
            <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" aria-hidden="true" />
            <span>Tự động lưu nháp đang sẵn sàng</span>
          </span>
        )}

        <label
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white/80 border border-slate-200/90 text-[11px] font-medium text-slate-600 hover:border-slate-300 cursor-pointer select-none transition"
          title="Đánh dấu để không hiện hộp thoại hỏi xác nhận mỗi khi chuyển sang tab/công cụ khác"
        >
          <input
            type="checkbox"
            checked={skipNavConfirm}
            onChange={(e) => setSkipNavConfirm(e.target.checked)}
            className="w-3.5 h-3.5 rounded border-slate-300 text-blue-700 focus:ring-blue-500 cursor-pointer"
          />
          <span>Không hỏi lại khi chuyển trang</span>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {onFinalizeOfficial && (isDirty || formattedTime) && !confirmReset && (
          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              onFinalizeOfficial();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-2xs transition cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{finalizeLabel}</span>
          </button>
        )}

        {(isDirty || formattedTime) &&
          (confirmReset ? (
            <div className="inline-flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-rose-700">Làm lại từ đầu?</span>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetDraft();
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
              >
                Xác nhận xóa
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 text-[11px] font-semibold cursor-pointer"
              >
                Hủy
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-bold transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Xóa nháp &amp; Làm lại từ đầu</span>
            </button>
          ))}
      </div>
    </div>
  );
};
