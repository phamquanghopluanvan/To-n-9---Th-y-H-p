import React from 'react';
import { Trash2 } from 'lucide-react';
import type { Question, QuestionImage } from '../types/math';

interface QuestionImagesBlockProps {
  question: Pick<
    Question,
    'prompt' | 'options' | 'tfStatements' | 'explanation' | 'essaySolution' | 'images'
  >;
  className?: string;
  compact?: boolean;
  editable?: boolean;
  onRemoveImage?: (imageId: string) => void;
}

export function getStandaloneQuestionImages(
  question: Pick<
    Question,
    'prompt' | 'options' | 'tfStatements' | 'explanation' | 'essaySolution' | 'images'
  >
): QuestionImage[] {
  const imgs = question.images;
  if (!imgs || imgs.length === 0) return [];

  const combinedText = [
    question.prompt || '',
    ...(question.options || []),
    ...(question.tfStatements || []).map((s) => `${s.statement || ''} ${s.explanation || ''}`),
    question.explanation || '',
    question.essaySolution || '',
  ].join('\n');

  return imgs.filter((img) => !combinedText.includes(`[[IMG:${img.id}]]`));
}

export const QuestionImagesBlock: React.FC<QuestionImagesBlockProps> = ({
  question,
  className = '',
  compact = false,
  editable = false,
  onRemoveImage,
}) => {
  const imagesToShow = editable
    ? question.images || []
    : getStandaloneQuestionImages(question);

  if (imagesToShow.length === 0) return null;

  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      {imagesToShow.map((img, idx) => (
        <div
          key={img.id || idx}
          className="relative inline-flex flex-col items-center rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs max-w-full"
        >
          <img
            src={img.dataUrl}
            alt={img.alt || `Hình minh họa ${idx + 1}`}
            className={`${
              compact ? 'max-h-44' : 'max-h-72'
            } max-w-full w-auto h-auto rounded-lg object-contain`}
          />
          {editable && onRemoveImage && (
            <button
              type="button"
              onClick={() => onRemoveImage(img.id)}
              title="Xóa hình ảnh này"
              className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Xóa ảnh</span>
            </button>
          )}
        </div>
      ))}
    </div>
  );
};
