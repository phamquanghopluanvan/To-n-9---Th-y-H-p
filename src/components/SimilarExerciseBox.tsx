import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronUp,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { MathView } from './MathView';
import {
  GeneratedSimilarExercise,
  SimilarLevelMode,
} from '../services/similarExerciseService';

interface SimilarExerciseBoxProps {
  exerciseNumber: string;
  isOpen: boolean;
  isLoading: boolean;
  error?: string | null;
  variants: GeneratedSimilarExercise[];
  levelMode: SimilarLevelMode;
  isSolutionOpen: boolean;
  isHintOpen: boolean;
  onChangeLevelMode: (mode: SimilarLevelMode) => void;
  onToggleSolution: () => void;
  onToggleHint: () => void;
  onGenerateAnother: (overrideMode?: SimilarLevelMode) => void;
  onClose: () => void;
}

const MATH_NEWLINE_TOKEN = '__MATH_BLOCK_NL__';

function splitMathAwareBlocks(raw: string): string[] {
  if (!raw) return [];
  const normalized = raw.replace(/\r\n/g, '\n').trim();

  // Protect multiline display math blocks ($$...$$ and \[...\]) before splitting paragraphs
  const protectedDisplayMath = normalized.replace(
    /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\])/g,
    (match) => match.replace(/\n/g, MATH_NEWLINE_TOKEN)
  );

  // Also ensure plain-text inline sub-items break cleanly onto new lines
  const mathSegmentRegex = /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\$[^\$\n\r]+?\$|\\\([\s\S]*?\\\))/g;
  const pieces: Array<{ isMath: boolean; text: string }> = [];
  let lastIdx = 0;
  let m: RegExpExecArray | null;
  while ((m = mathSegmentRegex.exec(protectedDisplayMath)) !== null) {
    if (m.index > lastIdx) {
      pieces.push({ isMath: false, text: protectedDisplayMath.slice(lastIdx, m.index) });
    }
    pieces.push({ isMath: true, text: m[0] });
    lastIdx = mathSegmentRegex.lastIndex;
  }
  if (lastIdx < protectedDisplayMath.length) {
    pieces.push({ isMath: false, text: protectedDisplayMath.slice(lastIdx) });
  }

  const normalizedLines = pieces
    .map((p, idx) => {
      if (p.isMath) return p.text;
      let t = p.text;
      if (idx > 0 && pieces[idx - 1].isMath) {
        t = t.replace(/^\s+([a-d]\)\s)/i, '\n$1');
        t = t.replace(/^\s+(Bước\s+\d+[:.]|Vậy[\s,:]|Kết luận[:\s])/i, '\n$1');
      }
      return t
        .replace(/([:.?!;])\s+([a-d]\)\s)/gi, '$1\n$2')
        .replace(/([.?!])\s+(Bước\s+\d+[:.])/gi, '$1\n$2')
        .replace(/([.?!])\s+(Vậy\b|Kết luận[:\s])/gi, '$1\n$2');
    })
    .join('');

  return normalizedLines
    .split('\n')
    .map((line) => line.replace(new RegExp(MATH_NEWLINE_TOKEN, 'g'), '\n').trim())
    .filter((line) => line.length > 0);
}

export const SimilarExerciseBox: React.FC<SimilarExerciseBoxProps> = ({
  exerciseNumber,
  isOpen,
  isLoading,
  error,
  variants,
  levelMode,
  isSolutionOpen,
  isHintOpen,
  onChangeLevelMode,
  onToggleSolution,
  onToggleHint,
  onGenerateAnother,
  onClose,
}) => {
  if (!isOpen) return null;

  const current = variants[variants.length - 1];

  return (
    <div className="rounded-2xl border border-indigo-200 bg-gradient-to-b from-indigo-50/70 to-white p-4 sm:p-5 space-y-3.5 shadow-2xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-indigo-100">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-900">
            <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>Bài tập tương tự {exerciseNumber}</span>
          </span>
          {variants.length > 0 && (
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 border border-indigo-200">
              Mẫu #{variants.length} · {current.difficultyLabel}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Level Switcher inside expanded panel */}
          <div
            className="inline-flex items-center rounded-xl bg-white border border-indigo-200 p-0.5 text-[11px] font-bold"
            role="group"
            aria-label="Chọn mức độ bài tương tự"
          >
            <button
              type="button"
              disabled={isLoading}
              onClick={() => onChangeLevelMode('same')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                levelMode === 'same'
                  ? 'bg-indigo-700 text-white'
                  : 'text-slate-600 hover:text-indigo-800'
              }`}
            >
              Cùng mức độ
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => onChangeLevelMode('harder')}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                levelMode === 'harder'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-600 hover:text-amber-700'
              }`}
            >
              Nâng cao hơn
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
            title="Thu gọn khung bài tương tự"
          >
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Thu gọn</span>
          </button>
        </div>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="py-5 px-3 flex items-center justify-center gap-2.5 text-xs font-semibold text-indigo-800 bg-white/80 rounded-xl border border-indigo-100">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600 shrink-0" />
          <span>
            Gemini AI đang tạo bài tập tương tự (
            {levelMode === 'harder' ? 'Nâng cao hơn' : 'Cùng mức độ'}) chuẩn KaTeX...
          </span>
        </div>
      )}

      {/* Error state */}
      {!isLoading && error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => onGenerateAnother()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      {/* Generated Exercise Content */}
      {!isLoading && !error && current && (
        <div className="space-y-3.5">
          <div className="p-3.5 sm:p-4 rounded-xl bg-white border border-indigo-100 text-xs sm:text-sm text-slate-900 font-medium space-y-2 overflow-x-auto">
            {splitMathAwareBlocks(current.problem).map((block, idx) => (
              <div key={idx} className="leading-relaxed whitespace-pre-line">
                <MathView text={block} />
              </div>
            ))}
          </div>

          {/* 2 Primary Buttons + Optional Hint */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleSolution}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                isSolutionOpen
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{isSolutionOpen ? 'Thu gọn lời giải' : 'Xem lời giải chi tiết'}</span>
            </button>

            <button
              type="button"
              onClick={() => onGenerateAnother()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              <span>Tạo bài tương tự khác</span>
            </button>

            {current.hint && (
              <button
                type="button"
                onClick={onToggleHint}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  isHintOpen
                    ? 'bg-amber-100 text-amber-950 border border-amber-300'
                    : 'bg-white text-amber-800 hover:bg-amber-50 border border-slate-200'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>{isHintOpen ? 'Ẩn gợi ý' : 'Gợi ý'}</span>
              </button>
            )}
          </div>

          {/* Optional Hint */}
          {isHintOpen && current.hint && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1.5">
              <div className="font-bold flex items-center gap-1">
                <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                <span>Gợi ý hướng giải:</span>
              </div>
              <div className="space-y-1.5">
                {splitMathAwareBlocks(current.hint).map((block, idx) => (
                  <div key={idx} className="leading-relaxed whitespace-pre-line">
                    <MathView text={block} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Hidden-by-default Detailed Solution */}
          {isSolutionOpen && (
            <div className="p-4 sm:p-5 rounded-xl bg-white border border-emerald-200 text-xs sm:text-sm text-slate-800 space-y-2.5 overflow-x-auto">
              <div className="font-bold text-emerald-900 flex items-center gap-1.5 pb-2 border-b border-emerald-100">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Lời giải chi tiết (Bài tập tương tự):</span>
              </div>
              <div className="space-y-2">
                {splitMathAwareBlocks(current.solution).map((block, idx) => (
                  <div key={idx} className="leading-relaxed whitespace-pre-line">
                    <MathView text={block} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
