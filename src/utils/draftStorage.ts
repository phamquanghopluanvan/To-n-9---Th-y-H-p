import type {
  ExamMatrixDossier,
  ExamMatrixPresetId,
  ExamMatrixRow,
  MatrixLevelMode,
  MatrixTfCountMode,
  Question,
  QuestionType,
} from '../types/math';
import type { MatrixPoolItem } from '../services/examMatrixService';

export const DRAFT_STORAGE_KEYS = {
  OUTLINE: 'draft_outline_data',
  EXAM: 'draft_exam_data',
  MIXER: 'draft_mixer_data',
  QUESTION_BANK: 'draft_question_bank_data',
  EXERCISE: 'draft_exercise_data',
} as const;

export interface MatrixSubDraftData {
  presetId: ExamMatrixPresetId;
  presetRevision?: number;
  levelMode: MatrixLevelMode;
  tfCountMode?: MatrixTfCountMode;
  headerAgencyLine: string;
  schoolYear: string;
  matrixNotes?: string[];
  rows: ExamMatrixRow[];
  pointsPerType: Record<QuestionType, number>;
  examTitle: string;
  examCode: string;
  durationMinutes: number;
  maxViolations: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  extraPool: MatrixPoolItem[];
  aiGeneratedBatch: Question[];
  dossier: ExamMatrixDossier | null;
  previewTab: 'matrix' | 'paper' | 'spec' | 'answer';
}

export interface ChapterExamSubDraftData {
  selectedChapter: string;
  selectedLesson: string;
  activePreset: 'standard_45' | 'quick_15' | 'lesson_review' | 'end_term_90' | 'custom';
  quickDuration: number;
  examTitle: string;
  examCode: string;
  mcqCount: number;
  mcqPoints: number;
  tfCount: number;
  tfPoints: number;
  shortCount: number;
  shortPoints: number;
  essayCount: number;
  essayPoints: number;
  durationMinutes: number;
  maxViolations: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
}

export interface ExamDraftStorageData {
  builderMode?: 'bo_gd' | 'an_giang' | 'chapter';
  chapterBuilder?: ChapterExamSubDraftData;
  matrixByStandard?: {
    bo_gd?: MatrixSubDraftData;
    an_giang?: MatrixSubDraftData;
  };
  savedAt?: number;
  isDirty?: boolean;
}

export function readDraftFromStorage<T>(key: string): T | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch (err) {
    console.warn(`Cannot read draft key "${key}":`, err);
    return null;
  }
}

export function writeDraftToStorage<T>(key: string, payload: T): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(key, JSON.stringify(payload));
    return true;
  } catch (err) {
    console.warn(`Cannot write draft key "${key}":`, err);
    return false;
  }
}

export function removeDraftFromStorage(key: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(key);
  } catch (err) {
    console.warn(`Cannot remove draft key "${key}":`, err);
  }
}

export function formatDraftSavedTime(timestamp: number | null | undefined): string {
  if (!timestamp || !Number.isFinite(timestamp)) return '';
  try {
    return new Date(timestamp).toLocaleTimeString('vi-VN', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}
