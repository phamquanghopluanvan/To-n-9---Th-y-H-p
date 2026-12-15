import { Difficulty } from '../types/math';
import { normalizeClientAiErrorMessage } from '../utils/aiError';

export type SimilarLevelMode = 'same' | 'harder';

export interface GeneratedSimilarExercise {
  id: string;
  problem: string;
  hint?: string;
  solution: string;
  difficultyLabel: string;
  levelMode: SimilarLevelMode;
}

export interface RequestSimilarExerciseParams {
  exerciseNumber: string;
  question: string;
  lessonTitle: string;
  chapterTitle?: string;
  difficulty?: Difficulty;
  levelMode: SimilarLevelMode;
  previousProblems?: string[];
}

const BUSY_ERROR_MESSAGE =
  'Hệ thống AI đang bận, em vui lòng đợi vài giây rồi bấm Thử lại nhé!';

function normalizeFriendlyErrorMessage(rawError: unknown, status?: number): string {
  return normalizeClientAiErrorMessage(rawError, status, BUSY_ERROR_MESSAGE);
}

export async function generateSimilarTextbookExercise(
  params: RequestSimilarExerciseParams
): Promise<GeneratedSimilarExercise> {
  let response: Response;
  try {
    response = await fetch('/api/gemini/similar-exercise', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        exerciseNumber: params.exerciseNumber,
        question: params.question,
        lessonTitle: params.lessonTitle,
        chapterTitle: params.chapterTitle,
        difficulty: params.difficulty,
        levelMode: params.levelMode,
        previousProblems: params.previousProblems || [],
      }),
    });
  } catch {
    throw new Error(BUSY_ERROR_MESSAGE);
  }

  const data = (await response.json().catch(() => ({}))) as {
    problem?: string;
    hint?: string;
    solution?: string;
    difficultyLabel?: string;
    levelMode?: SimilarLevelMode;
    error?: string;
  };

  if (!response.ok) {
    throw new Error(normalizeFriendlyErrorMessage(data.error, response.status));
  }

  if (!data.problem || !data.solution) {
    throw new Error('Dữ liệu bài tập tương tự chưa đầy đủ. Em vui lòng bấm Thử lại nhé!');
  }

  return {
    id: `sim_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    problem: data.problem,
    hint: data.hint || undefined,
    solution: data.solution,
    difficultyLabel:
      data.difficultyLabel ||
      (params.levelMode === 'harder' ? 'Nâng cao hơn' : 'Tương đương'),
    levelMode: data.levelMode === 'harder' ? 'harder' : 'same',
  };
}
