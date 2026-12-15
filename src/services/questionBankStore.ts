import { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { QUESTION_BANK } from '../data/questionsBank';
import { Difficulty, Question, QuestionType, TrueFalseStatement } from '../types/math';

interface QuestionBankSnapshot {
  customQuestions: Question[];
  allQuestions: Question[];
  isLoading: boolean;
  hasLoaded: boolean;
  error: string | null;
}

const VALID_TYPES: QuestionType[] = ['mcq', 'true_false', 'short_answer', 'essay'];
const VALID_DIFFICULTIES: Difficulty[] = ['NB', 'TH', 'VD', 'VDC'];

let customQuestionsState: Question[] = [];
let isLoadingState = false;
let hasLoadedState = false;
let errorState: string | null = null;
let inFlightLoad: Promise<Question[]> | null = null;

const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // ignore subscriber errors
    }
  });
}

function buildMergedBank(customs: Question[]): Question[] {
  if (customs.length === 0) return QUESTION_BANK;
  const seenIds = new Set<string>();
  const merged: Question[] = [];

  for (const q of customs) {
    if (!seenIds.has(q.id)) {
      seenIds.add(q.id);
      merged.push(q);
    }
  }
  for (const q of QUESTION_BANK) {
    if (!seenIds.has(q.id)) {
      seenIds.add(q.id);
      merged.push(q);
    }
  }
  return merged;
}

let cachedMerged: Question[] = QUESTION_BANK;

function updateStore(next: {
  customQuestions?: Question[];
  isLoading?: boolean;
  hasLoaded?: boolean;
  error?: string | null;
}) {
  if (next.customQuestions !== undefined) {
    customQuestionsState = next.customQuestions;
    cachedMerged = buildMergedBank(customQuestionsState);
  }
  if (next.isLoading !== undefined) isLoadingState = next.isLoading;
  if (next.hasLoaded !== undefined) hasLoadedState = next.hasLoaded;
  if (next.error !== undefined) errorState = next.error;
  notifyListeners();
}

export function getMergedQuestionBank(): Question[] {
  return cachedMerged;
}

export function getCustomQuestions(): Question[] {
  return customQuestionsState;
}

function sanitizeQuestionId(raw: string, fallbackIndex: number): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 96);
  if (cleaned && /^[a-zA-Z0-9_-]+$/.test(cleaned)) {
    return cleaned;
  }
  return `cq_${Date.now()}_${fallbackIndex}`;
}

function normalizeMcqOptions(options?: string[]): string[] {
  const labels = ['A', 'B', 'C', 'D'];
  const src = Array.isArray(options) ? options.slice(0, 4) : [];
  while (src.length < 4) {
    src.push('Phương án khác');
  }
  return src.map((raw, idx) => {
    const body = String(raw || '')
      .replace(/^[A-D]\.\s*/i, '')
      .trim()
      .slice(0, 800);
    return `${labels[idx]}. ${body || '...'}`;
  });
}

function normalizeTfStatements(stmts?: TrueFalseStatement[]): TrueFalseStatement[] {
  const src = Array.isArray(stmts) ? stmts.slice(0, 4) : [];
  return src.map((s, idx) => {
    const item: TrueFalseStatement = {
      id: sanitizeQuestionId(String(s?.id || `s${idx + 1}`), idx).slice(0, 24),
      statement: String(s?.statement || '').trim().slice(0, 1000) || `Mệnh đề ${idx + 1}`,
      isCorrect: Boolean(s?.isCorrect),
    };
    if (s?.explanation && String(s.explanation).trim()) {
      item.explanation = String(s.explanation).trim().slice(0, 800);
    }
    return item;
  });
}

function defaultPointsForType(type: QuestionType): number {
  switch (type) {
    case 'mcq':
      return 0.25;
    case 'true_false':
      return 1.0;
    case 'short_answer':
      return 0.5;
    case 'essay':
      return 2.0;
  }
}

function docDataToQuestion(docId: string, data: Record<string, unknown>): Question | null {
  const type = VALID_TYPES.includes(data.type as QuestionType)
    ? (data.type as QuestionType)
    : null;
  if (!type) return null;

  const difficulty = VALID_DIFFICULTIES.includes(data.difficulty as Difficulty)
    ? (data.difficulty as Difficulty)
    : 'TH';

  const prompt = typeof data.prompt === 'string' ? data.prompt.trim() : '';
  const chapterId = typeof data.chapterId === 'string' ? data.chapterId.trim() : '';
  if (!prompt || !chapterId) return null;

  const createdAtRaw = data.createdAt;
  let createdAtMs: number | undefined;
  if (createdAtRaw instanceof Timestamp) {
    createdAtMs = createdAtRaw.toMillis();
  } else if (
    createdAtRaw &&
    typeof createdAtRaw === 'object' &&
    'seconds' in createdAtRaw &&
    typeof (createdAtRaw as { seconds: unknown }).seconds === 'number'
  ) {
    createdAtMs = (createdAtRaw as { seconds: number }).seconds * 1000;
  }

  const question: Question = {
    id: typeof data.id === 'string' && data.id ? data.id : docId,
    ownerId:
      typeof data.ownerId === 'string' && data.ownerId.trim()
        ? data.ownerId.trim()
        : undefined,
    chapterId,
    lessonId:
      typeof data.lessonId === 'string' && data.lessonId.trim()
        ? data.lessonId.trim()
        : undefined,
    chapterTitle:
      typeof data.chapterTitle === 'string' && data.chapterTitle.trim()
        ? data.chapterTitle.trim()
        : undefined,
    type,
    difficulty,
    prompt,
    explanation: typeof data.explanation === 'string' ? data.explanation : '',
    defaultPoints:
      typeof data.defaultPoints === 'number' && !Number.isNaN(data.defaultPoints)
        ? data.defaultPoints
        : defaultPointsForType(type),
    sourceTitle:
      typeof data.sourceTitle === 'string' && data.sourceTitle.trim()
        ? data.sourceTitle.trim()
        : undefined,
    sourceUrl:
      typeof data.sourceUrl === 'string' && data.sourceUrl.trim()
        ? data.sourceUrl.trim()
        : undefined,
    isCustom: true,
    createdAtMs,
  };

  if (typeof data.illustration733 === 'string' && data.illustration733.startsWith('data:image/jpeg;base64,') && data.illustration733.length <= 120000) {
    question.images = [{id:'figure733',dataUrl:data.illustration733,alt:'Hình minh họa'}];
  }
  if (type === 'mcq') {
    question.options = normalizeMcqOptions(data.options as string[] | undefined);
    const idx = Number(data.correctOptionIndex);
    question.correctOptionIndex =
      Number.isInteger(idx) && idx >= 0 && idx <= 3 ? idx : 0;
  } else if (type === 'true_false') {
    question.tfStatements = normalizeTfStatements(
      data.tfStatements as TrueFalseStatement[] | undefined
    );
  } else if (type === 'short_answer') {
    question.shortAnswerKey =
      typeof data.shortAnswerKey === 'string' ? data.shortAnswerKey.trim() : '';
    if (typeof data.shortAnswerTolerance === 'number') {
      question.shortAnswerTolerance = data.shortAnswerTolerance;
    }
  } else if (type === 'essay') {
    question.essaySolution =
      typeof data.essaySolution === 'string' && data.essaySolution.trim()
        ? data.essaySolution.trim()
        : question.explanation;
  }

  return question;
}

/**
 * Loads all published teacher-imported questions from Firestore `/customQuestions`.
 * Safe for both authenticated teachers and anonymous students (public read of published questions).
 */
export async function loadCustomQuestionsFromFirestore(force = false): Promise<Question[]> {
  if (inFlightLoad && !force) return inFlightLoad;
  if (hasLoadedState && !force) return customQuestionsState;

  updateStore({ isLoading: true, error: null });

  const run = async (): Promise<Question[]> => {
    try {
      const q = query(
        collection(db, 'customQuestions'),
        where('status', '==', 'published'),
        limit(500)
      );
      const snap = await getDocs(q);
      const loaded: Question[] = [];

      snap.forEach((docSnap) => {
        const parsed = docDataToQuestion(
          docSnap.id,
          docSnap.data() as Record<string, unknown>
        );
        if (parsed) loaded.push(parsed);
      });

      // Sort newest first client-side (avoids requiring a composite Firestore index)
      loaded.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));

      updateStore({
        customQuestions: loaded,
        isLoading: false,
        hasLoaded: true,
        error: null,
      });
      return loaded;
    } catch (err) {
      console.error('Failed to load custom questions from Firestore:', err);
      updateStore({
        isLoading: false,
        hasLoaded: true,
        error: 'Không thể đồng bộ ngân hàng câu hỏi mở rộng từ đám mây lúc này.',
      });
      return customQuestionsState;
    } finally {
      inFlightLoad = null;
    }
  };

  inFlightLoad = run();
  return inFlightLoad;
}

/**
 * Persists a batch of teacher-reviewed questions into Firestore `/customQuestions/{questionId}`.
 * Strictly builds clean payloads matching `firestore.rules` (no `undefined` values, bounded sizes).
 */
export async function saveCustomQuestionsToFirestore(
  drafts: Question[],
  actor: { uid: string } | User | null,
  onSaved733?: (question: Question) => void
): Promise<{ savedCount: number; savedIds: string[] }> {
  if (!actor || !actor.uid) {
    throw new Error('Vui lòng đăng nhập tài khoản Giáo viên hoặc Quản trị viên trước khi lưu vào kho đề.');
  }

  const savedIds: string[] = [];
  const baseTs = Date.now();

  for (let i = 0; i < drafts.length; i++) {
    const q = drafts[i];
    const type: QuestionType = VALID_TYPES.includes(q.type) ? q.type : 'mcq';
    const difficulty: Difficulty = VALID_DIFFICULTIES.includes(q.difficulty)
      ? q.difficulty
      : 'TH';
    const docId = sanitizeQuestionId(`cq_${baseTs}_${i + 1}`, i + 1);
    const prompt = String(q.prompt || '').trim().slice(0, 5000);
    if (!prompt) continue;

    const chapterId = String(q.chapterId || 'chuong-1').trim().slice(0, 64);
    const explanation = String(q.explanation || q.essaySolution || 'Xem hướng dẫn giải chi tiết.')
      .trim()
      .slice(0, 8000);
    const rawPts = Number(q.defaultPoints);
    const defaultPoints =
      !Number.isNaN(rawPts) && rawPts >= 0 && rawPts <= 10
        ? Math.round(rawPts * 100) / 100
        : defaultPointsForType(type);

    const payload: Record<string, unknown> = {
      id: docId,
      ownerId: actor.uid,
      chapterId,
      type,
      difficulty,
      prompt,
      explanation,
      defaultPoints,
      status: 'published',
      createdAt: serverTimestamp(),
    };

    if (q.lessonId && q.lessonId.trim() && q.lessonId !== 'all') {
      payload.lessonId = q.lessonId.trim().slice(0, 64);
    }
    if (q.chapterTitle && q.chapterTitle.trim()) {
      payload.chapterTitle = q.chapterTitle.trim().slice(0, 160);
    }
    if (q.sourceTitle && q.sourceTitle.trim()) {
      payload.sourceTitle = q.sourceTitle.trim().slice(0, 240);
    }
    if (q.sourceUrl && q.sourceUrl.trim()) {
      payload.sourceUrl = q.sourceUrl.trim().slice(0, 600);
    }

    if (type === 'mcq') {
      payload.options = normalizeMcqOptions(q.options);
      const cIdx = Number(q.correctOptionIndex);
      payload.correctOptionIndex =
        Number.isInteger(cIdx) && cIdx >= 0 && cIdx <= 3 ? cIdx : 0;
    } else if (type === 'true_false') {
      payload.tfStatements = normalizeTfStatements(q.tfStatements);
    } else if (type === 'short_answer') {
      payload.shortAnswerKey = String(q.shortAnswerKey || '').trim().slice(0, 200);
      if (
        typeof q.shortAnswerTolerance === 'number' &&
        !Number.isNaN(q.shortAnswerTolerance) &&
        q.shortAnswerTolerance >= 0 &&
        q.shortAnswerTolerance <= 10
      ) {
        payload.shortAnswerTolerance = q.shortAnswerTolerance;
      }
    } else if (type === 'essay') {
      payload.essaySolution = String(q.essaySolution || explanation)
        .trim()
        .slice(0, 8000);
    }

    const image733 = q.images?.find(image=>image.id==='figure733');
    if(image733){
      if (!image733.dataUrl.startsWith('data:image/jpeg;base64,') || image733.dataUrl.length>120000)
        throw new Error('Ảnh minh họa không hợp lệ.');
      payload.illustration733=image733.dataUrl;
    }
    const docPath = `customQuestions/${docId}`;
    try {
      await setDoc(doc(db, 'customQuestions', docId), payload);
      savedIds.push(docId);
      onSaved733?.(q);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }

  await loadCustomQuestionsFromFirestore(true);
  return { savedCount: savedIds.length, savedIds };
}

/**
 * Deletes a single custom question from Firestore `/customQuestions/{questionId}`.
 */
export async function deleteCustomQuestionFromFirestore(questionId: string): Promise<void> {
  const safeId = questionId.trim();
  if (!safeId || !/^[a-zA-Z0-9_-]{1,128}$/.test(safeId)) {
    throw new Error('Mã câu hỏi không hợp lệ.');
  }
  const docPath = `customQuestions/${safeId}`;
  try {
    await deleteDoc(doc(db, 'customQuestions', safeId));
    const remaining = customQuestionsState.filter((q) => q.id !== safeId);
    updateStore({ customQuestions: remaining });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

/**
 * Reactive React hook returning the merged question bank (Firestore custom + built-in QUESTION_BANK).
 */
export function useQuestionBank(): QuestionBankSnapshot & {
  reload: () => Promise<Question[]>;
} {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const onChange = () => setTick((t) => t + 1);
    listeners.add(onChange);
    if (!hasLoadedState && !inFlightLoad) {
      loadCustomQuestionsFromFirestore().catch(() => {
        // handled inside loader
      });
    }
    return () => {
      listeners.delete(onChange);
    };
  }, []);

  // tick triggers re-render when store updates
  void tick;

  return {
    customQuestions: customQuestionsState,
    allQuestions: cachedMerged,
    isLoading: isLoadingState,
    hasLoaded: hasLoadedState,
    error: errorState,
    reload: () => loadCustomQuestionsFromFirestore(true),
  };
}
