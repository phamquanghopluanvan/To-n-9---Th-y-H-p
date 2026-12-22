import { preferDistinct42 } from '../data/questionsBank';
import React, { useState, useMemo, useRef, useCallback } from 'react';
import { useQuestionBank } from '../services/questionBankStore';
import { TOAN_9_CHAPTERS } from '../data/toan9Curriculum';
import {
  formatChapterDisplayTitle,
  formatLessonDisplayTitle,
  formatLessonShortTitle,
} from '../utils/lessonFormat';
import { Question, Difficulty } from '../types/math';
import { MathView } from './MathView';
import { QuestionImagesBlock } from './QuestionImagesBlock';
import { MathDiagram, DiagramType, inferQuestionDiagramType } from './MathDiagram';
import { CurriculumTreeSidebar } from './CurriculumTreeSidebar';
import { useAuth } from '../contexts/AuthContext';
import {
  Sparkles,
  CheckCircle,
  XCircle,
  Flame,
  HelpCircle,
  RefreshCw,
  Award,
  BookOpen,
  Compass,
  FolderTree,
  ChevronRight,
  RotateCcw,
  Shuffle,
  Trophy,
  CheckSquare,
  Square,
  Layers,
  BookMarked,
} from 'lucide-react';

interface PracticeViewProps {
  initialChapterId?: string;
  studentClass?: string;
  practiceIdentity?: string;
  onGoToExamGenerator: () => void;
  onOpenHandbook?: (chapterId?: string) => void;
}

type PracticeMode = 'exam_set' | 'all_bank';
type ScopeMode = 'chapter' | 'lesson';

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;
const TF_LABELS = ['a', 'b', 'c', 'd'] as const;

// Fisher-Yates shuffle
function shuffleList<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Shuffle ensuring a visibly different order whenever possible
function shuffleDistinctOrder<T>(items: T[], getKey: (item: T) => string, prevOrder?: string[]): T[] {
  if (items.length <= 1) return [...items];
  const reference = prevOrder && prevOrder.length === items.length ? prevOrder : items.map(getKey);
  let candidate = shuffleList(items);
  for (let attempt = 0; attempt < 5; attempt++) {
    const same = candidate.every((item, idx) => getKey(item) === reference[idx]);
    if (!same) break;
    candidate = shuffleList(items);
  }
  return candidate;
}

// Pick `count` items prioritizing questions NOT seen in the previous attempt
function pickFreshQuestions(pool: Question[], count: number, prevIds: Set<string>): Question[] {
  if (pool.length <= count) {
    return shuffleList(pool);
  }
  const unseen = shuffleList(pool.filter((q) => !prevIds.has(q.id)));
  const seen = shuffleList(pool.filter((q) => prevIds.has(q.id)));
  return preferDistinct42([...unseen, ...seen], count);
}

// Strip leading "A. ", "B. ", etc. and permute MCQ options & True/False statements
function permuteQuestionChoices(q: Question): Question {
  if (q.type === 'mcq' && q.options && q.options.length > 1) {
    const entries = q.options.map((raw, idx) => ({
      body: raw.replace(/^[A-D]\.\s*/i, '').trim(),
      isCorrect: idx === q.correctOptionIndex,
      origIdx: idx,
    }));

    const shuffledEntries = shuffleDistinctOrder(entries, (e) => String(e.origIdx));
    const newOptions = shuffledEntries.map(
      (entry, idx) => `${OPTION_LABELS[idx] || String.fromCharCode(65 + idx)}. ${entry.body}`
    );
    const newCorrectIndex = shuffledEntries.findIndex((entry) => entry.isCorrect);

    return {
      ...q,
      options: newOptions,
      correctOptionIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
    };
  }

  if (q.type === 'true_false' && q.tfStatements && q.tfStatements.length > 1) {
    const shuffledStatements = shuffleDistinctOrder(q.tfStatements, (s) => s.id);
    return {
      ...q,
      tfStatements: shuffledStatements,
    };
  }

  return q;
}

// Normalize student short-answer text for forgiving numeric comparison (e.g. "1,5" === "1.5")
function isShortAnswerCorrect(studentInput: string, expectedKey?: string): boolean {
  const s = studentInput.trim().replace(/\s+/g, '').replace(/,/g, '.').toLowerCase();
  const k = (expectedKey || '').trim().replace(/\s+/g, '').replace(/,/g, '.').toLowerCase();
  if (!s || !k) return false;
  if (s === k) return true;
  const sNum = Number(s);
  const kNum = Number(k);
  if (!Number.isNaN(sNum) && !Number.isNaN(kNum)) {
    return Math.abs(sNum - kNum) < 1e-6;
  }
  return false;
}

// MoET 2025 partial scoring ratio for 4-statement True/False questions
function getTrueFalseScore(correctCount: number, maxPoints: number): number {
  const ratio =
    correctCount >= 4
      ? 1.0
      : correctCount === 3
        ? 0.5
        : correctCount === 2
          ? 0.25
          : correctCount === 1
            ? 0.1
            : 0;
  return Math.round(ratio * maxPoints * 100) / 100;
}

function generateExamCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function formatPoints(val: number): string {
  return Number(val.toFixed(2)).toString();
}

type PracticeDraft = {
  selectedChapterId: string; selectedLessonId?: string; scopeMode: ScopeMode;
  practiceMode: PracticeMode; selectedType: string; selectedDifficulty: string;
  onlyRealLife: boolean; examCode: string; attemptNumber: number; sessionQuestions: Question[];
  mcqAnswers: Record<string, number>; tfAnswers: Record<string, Record<string, boolean>>;
  shortAnswers: Record<string, string>; submittedShort: Record<string, boolean>;
  essayCheckedSteps: Record<string, Record<number, boolean>>;
  revealedSolutions: Record<string, boolean>; revealedDiagrams: Record<string, boolean>;
  streak: number;
};

function readPractice(key: string): PracticeDraft | undefined {
  try {
    const d: PracticeDraft = JSON.parse(sessionStorage.getItem(key) || 'null');
    const chapter = TOAN_9_CHAPTERS.find(c => c.id === d?.selectedChapterId);
    if (!d || !chapter || !Array.isArray(d.sessionQuestions) || !d.sessionQuestions.length ||
        !['chapter', 'lesson'].includes(d.scopeMode) ||
        !['exam_set', 'all_bank'].includes(d.practiceMode) ||
        !/^\d{4}$/.test(d.examCode) || !Number.isInteger(d.attemptNumber) ||
        !Number.isInteger(d.streak) ||
        ![d.mcqAnswers,d.tfAnswers,d.shortAnswers,d.submittedShort,d.essayCheckedSteps,
          d.revealedSolutions,d.revealedDiagrams].every(v => v && typeof v === 'object' && !Array.isArray(v)) ||
        !d.sessionQuestions.every(q => q && q.chapterId === chapter.id && typeof q.prompt === 'string'
          && typeof q.id === 'string' && ['mcq','true_false','short_answer','essay'].includes(q.type))) return;
    return d;
  } catch { return; }
}

export const PracticeView: React.FC<PracticeViewProps> = (props) => {
  const { user, loading } = useAuth();
  if (loading) return <p>Đang tải bài tự luyện…</p>;
  const storageKey = 'toan9.practice.v1:' + JSON.stringify([user?.uid, props.practiceIdentity]);
  return <PracticeSession key={storageKey} {...props} storageKey={storageKey} />;
};

const PracticeSession: React.FC<PracticeViewProps & {storageKey: string}> = ({
  storageKey,
  initialChapterId,
  studentClass,
  onGoToExamGenerator,
  onOpenHandbook,
}) => {
  const { allQuestions } = useQuestionBank();
  const { getActiveBranding } = useAuth();
  const activeBranding = getActiveBranding(studentClass);
  const [draft] = useState(() => readPractice(storageKey));
  const [saveError, setSaveError] = useState(false);
  const start = TOAN_9_CHAPTERS.find(c => c.id === (draft?.selectedChapterId ?? initialChapterId))
    ?? TOAN_9_CHAPTERS[0];
  const [selectedChapterId, setSelectedChapterId] = useState(start.id);
  const [selectedLessonId, setSelectedLessonId] = useState<string | undefined>(
    draft?.selectedLessonId ?? start.lessons[0]?.id);
  const [scopeMode, setScopeMode] = useState<ScopeMode>(draft?.scopeMode ?? 'chapter');
  const [practiceMode, setPracticeMode] = useState<PracticeMode>(draft?.practiceMode ?? 'exam_set');
  const [selectedType, setSelectedType] = useState<string>(draft?.selectedType ?? 'all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>(draft?.selectedDifficulty ?? 'all');
  const [onlyRealLife, setOnlyRealLife] = useState<boolean>(draft?.onlyRealLife ?? false);

  // Sidebar mobile drawer state
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isCollapsedDesktop, setIsCollapsedDesktop] = useState(false);

  // Active generated practice session (changes & permutes on every retry)
  const [examCode, setExamCode] = useState<string>(() => draft?.examCode ?? generateExamCode());
  const [attemptNumber, setAttemptNumber] = useState<number>(draft?.attemptNumber ?? 1);
  const [sessionQuestions, setSessionQuestions] = useState<Question[]>(draft?.sessionQuestions ?? []);
  const prevQuestionIdsRef = useRef<Set<string>>(new Set(draft?.sessionQuestions.map(q => q.id)));
  const prevQuestionOrderRef = useRef<string[]>(draft?.sessionQuestions.map(q => q.id) ?? []);

  // Student answers state for practice mode
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>(draft?.mcqAnswers ?? {});
  const [tfAnswers, setTfAnswers] = useState<Record<string, Record<string, boolean>>>(draft?.tfAnswers ?? {});
  const [shortAnswers, setShortAnswers] = useState<Record<string, string>>(draft?.shortAnswers ?? {});
  const [submittedShort, setSubmittedShort] = useState<Record<string, boolean>>(draft?.submittedShort ?? {});
  const [essayCheckedSteps, setEssayCheckedSteps] = useState<Record<string, Record<number, boolean>>>(draft?.essayCheckedSteps ?? {});
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>(draft?.revealedSolutions ?? {});
  const [revealedDiagrams, setRevealedDiagrams] = useState<Record<string, boolean>>(draft?.revealedDiagrams ?? {});

  // Stats
  const [streak, setStreak] = useState(draft?.streak ?? 0);

  const hasAnswers = [mcqAnswers, tfAnswers, shortAnswers, essayCheckedSteps]
    .some(answers => Object.keys(answers).length > 0);
  const mayReplace = () => !hasAnswers ||
    window.confirm('Đổi đề sẽ xóa các câu trả lời hiện tại. Bạn có muốn tiếp tục?');

  // Active chapter & lesson objects
  const currentChapter = useMemo(() => {
    return (
      TOAN_9_CHAPTERS.find((c) => c.id === selectedChapterId) ||
      TOAN_9_CHAPTERS[0]
    );
  }, [selectedChapterId]);

  const currentLesson = useMemo(() => {
    if (!selectedLessonId) return undefined;
    return currentChapter.lessons.find((l) => l.id === selectedLessonId);
  }, [currentChapter, selectedLessonId]);

  // Check whether the current chapter has lesson-tagged questions
  const hasLessonTaggedQuestions = useMemo(() => {
    if (!selectedLessonId) return false;
    return allQuestions.some(
      (q) => q.chapterId === selectedChapterId && q.lessonId === selectedLessonId
    );
  }, [allQuestions, selectedChapterId, selectedLessonId]);

  // Matching pool of questions before sampling/permutation
  const matchingPool = useMemo(() => {
    return allQuestions.filter((q) => {
      const matchChapter =
        selectedChapterId === 'all' || q.chapterId === selectedChapterId;
      const matchLesson =
        scopeMode === 'chapter' ||
        !selectedLessonId ||
        !hasLessonTaggedQuestions ||
        q.lessonId === selectedLessonId;
      const matchType = selectedType === 'all' || q.type === selectedType;
      const matchDiff =
        selectedDifficulty === 'all' || q.difficulty === selectedDifficulty;
      const matchRealLife = !onlyRealLife || Boolean(q.isRealLife);
      return matchChapter && matchLesson && matchType && matchDiff && matchRealLife;
    });
  }, [
    allQuestions,
    selectedChapterId,
    selectedLessonId,
    scopeMode,
    hasLessonTaggedQuestions,
    selectedType,
    selectedDifficulty,
    onlyRealLife,
  ]);

  // Build a fresh practice set with question selection, question permutation, and option permutation
  const buildPracticeSet = useCallback(
    (pool: Question[], mode: PracticeMode, typeFilter: string) => {
      const prevIds = prevQuestionIdsRef.current;
      const prevOrder = prevQuestionOrderRef.current;

      let chosen: Question[] = [];

      if (mode === 'exam_set' && pool.length > 0) {
        if (typeFilter === 'all') {
          const mcqs = pool.filter((q) => q.type === 'mcq');
          const tfs = pool.filter((q) => q.type === 'true_false');
          const shorts = pool.filter((q) => q.type === 'short_answer');
          const essays = pool.filter((q) => q.type === 'essay');

          // Balanced 10-point structure when pool is rich (e.g. Chương IV):
          // 8 MCQ (2.0đ) + 2 TF (2.0đ) + 4 Short (2.0đ) + 2 Essay (4.0đ) = 10.00 điểm
          const isRichPool =
            mcqs.length >= 8 && tfs.length >= 2 && shorts.length >= 4 && essays.length >= 2;

          if (isRichPool) {
            chosen = [
              ...pickFreshQuestions(mcqs, 8, prevIds),
              ...pickFreshQuestions(tfs, 2, prevIds),
              ...pickFreshQuestions(shorts, 4, prevIds),
              ...pickFreshQuestions(essays, 2, prevIds),
            ];
          } else {
            chosen = pickFreshQuestions(pool, Math.min(pool.length, 16), prevIds);
          }
        } else {
          const cap =
            typeFilter === 'mcq'
              ? 12
              : typeFilter === 'true_false'
                ? 4
                : typeFilter === 'short_answer'
                  ? 6
                  : 3;
          chosen = pickFreshQuestions(pool, Math.min(pool.length, cap), prevIds);
        }
      } else {
        chosen = [...pool];
      }

      // Permute question order so it differs from the previous attempt
      const shuffledQuestions = shuffleDistinctOrder(chosen, (q) => q.id, prevOrder);

      // Permute options (A/B/C/D) and True/False statements inside every question
      const permuted = shuffledQuestions.map(permuteQuestionChoices);

      prevQuestionIdsRef.current = new Set(permuted.map((q) => q.id));
      prevQuestionOrderRef.current = permuted.map((q) => q.id);

      setSessionQuestions(permuted);
      setExamCode(generateExamCode());
    },
    []
  );

  // Clear student answer states
  const clearAnswers = useCallback(() => {
    setMcqAnswers({});
    setTfAnswers({});
    setShortAnswers({});
    setSubmittedShort({});
    setEssayCheckedSteps({});
    setRevealedSolutions({});
    setRevealedDiagrams({});
    setStreak(0);
  }, []);

  // A refreshed bank must not reshuffle an active attempt. Only a filter change
  // or a first non-empty pool starts a set. Skip saving the transitional render.
  const filter = JSON.stringify([selectedChapterId, selectedLessonId, scopeMode,
    practiceMode, selectedType, selectedDifficulty, onlyRealLife]);
  const activeFilter = useRef(filter);
  const initialized = useRef(Boolean(draft));
  React.useLayoutEffect(() => {
    if (activeFilter.current !== filter || (!sessionQuestions.length && matchingPool.length)) {
      activeFilter.current = filter;
      initialized.current = true;
      clearAnswers();
      setAttemptNumber(1);
      prevQuestionIdsRef.current = new Set();
      prevQuestionOrderRef.current = [];
      buildPracticeSet(matchingPool, practiceMode, selectedType);
      return;
    }
    if (!initialized.current && !sessionQuestions.length) return;
    const snapshot: PracticeDraft = {
      selectedChapterId, selectedLessonId, scopeMode, practiceMode, selectedType,
      selectedDifficulty, onlyRealLife, examCode, attemptNumber, sessionQuestions,
      mcqAnswers, tfAnswers, shortAnswers, submittedShort, essayCheckedSteps,
      revealedSolutions, revealedDiagrams, streak,
    };
    try {
      if (sessionQuestions.length) sessionStorage.setItem(storageKey, JSON.stringify(snapshot));
      else sessionStorage.removeItem(storageKey);
      setSaveError(false);
    } catch {
      try { sessionStorage.removeItem(storageKey); } catch { /* Storage disabled */ }
      setSaveError(true);
    }
  }, [storageKey, filter, matchingPool, buildPracticeSet, clearAnswers,
    selectedChapterId, selectedLessonId, scopeMode, practiceMode, selectedType,
    selectedDifficulty, onlyRealLife, examCode, attemptNumber, sessionQuestions,
    mcqAnswers, tfAnswers, shortAnswers, submittedShort, essayCheckedSteps,
    revealedSolutions, revealedDiagrams, streak]);

  const handleRetryNewTest = () => {
    if (!matchingPool.length || !mayReplace()) return;
    clearAnswers();
    setAttemptNumber((n) => n + 1);
    buildPracticeSet(matchingPool, practiceMode, selectedType);
    window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  const handleSelectLesson = (chapterId: string, lessonId: string) => {
    if (!mayReplace()) return;
    setSelectedChapterId(chapterId);
    setSelectedLessonId(lessonId);
    const hasForLesson = allQuestions.some(
      (q) => q.chapterId === chapterId && q.lessonId === lessonId
    );
    setScopeMode(hasForLesson ? 'lesson' : 'chapter');
    window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  const handleSelectChapter = (chapterId: string) => {
    if (!mayReplace()) return;
    setSelectedChapterId(chapterId);
    setScopeMode('chapter');
    const chap = TOAN_9_CHAPTERS.find((c) => c.id === chapterId);
    if (chap && chap.lessons.length > 0) {
      setSelectedLessonId(chap.lessons[0].id);
    }
  };

  const handleSelectMCQ = (qId: string, optIndex: number, correctIndex?: number) => {
    if (mcqAnswers[qId] !== undefined) return;
    setMcqAnswers((prev) => ({ ...prev, [qId]: optIndex }));

    if (optIndex === correctIndex) {
      setStreak((s) => s + 1);
    } else {
      setStreak(0);
    }
  };

  const handleSelectTF = (q: Question, statementId: string, val: boolean) => {
    // Lock each statement once selected so scoring is fair
    if (tfAnswers[q.id]?.[statementId] !== undefined) return;

    setTfAnswers((prev) => ({
      ...prev,
      [q.id]: {
        ...(prev[q.id] || {}),
        [statementId]: val,
      },
    }));

    const stmt = q.tfStatements?.find((s) => s.id === statementId);
    if (stmt) {
      if (val === stmt.isCorrect) {
        setStreak((s) => s + 1);
      } else {
        setStreak(0);
      }
    }
  };

  const handleCheckShortAnswer = (q: Question) => {
    if (submittedShort[q.id]) return;
    setSubmittedShort((prev) => ({ ...prev, [q.id]: true }));
    const studentAns = shortAnswers[q.id] || '';
    if (isShortAnswerCorrect(studentAns, q.shortAnswerKey)) {
      setStreak((s) => s + 1);
    } else {
      setStreak(0);
    }
  };

  const toggleEssayStep = (qId: string, stepIdx: number) => {
    setEssayCheckedSteps((prev) => ({
      ...prev,
      [qId]: {
        ...(prev[qId] || {}),
        [stepIdx]: !prev[qId]?.[stepIdx],
      },
    }));
  };

  const toggleSolution = (qId: string) => {
    setRevealedSolutions((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  const toggleDiagram = (qId: string) => {
    setRevealedDiagrams((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  // Compute live score breakdown for every question and total score
  const scoreSummary = useMemo(() => {
    let earnedTotal = 0;
    let maxTotal = 0;
    let answeredCount = 0;

    let mcqEarned = 0;
    let mcqMax = 0;
    let mcqCorrect = 0;
    let mcqTotal = 0;

    let tfEarned = 0;
    let tfMax = 0;
    let tfTotal = 0;

    let shortEarned = 0;
    let shortMax = 0;
    let shortCorrect = 0;
    let shortTotal = 0;

    let essayEarned = 0;
    let essayMax = 0;
    let essayTotal = 0;

    const perQuestion: Record<
      string,
      { earned: number; max: number; answered: boolean; correctSubCount?: number; totalSubCount?: number }
    > = {};

    sessionQuestions.forEach((q) => {
      const qMax = q.defaultPoints;
      maxTotal += qMax;

      if (q.type === 'mcq') {
        mcqMax += qMax;
        mcqTotal++;
        const selected = mcqAnswers[q.id];
        const answered = selected !== undefined;
        const isCorrect = answered && selected === q.correctOptionIndex;
        const earned = isCorrect ? qMax : 0;
        if (answered) answeredCount++;
        if (isCorrect) mcqCorrect++;
        mcqEarned += earned;
        earnedTotal += earned;
        perQuestion[q.id] = { earned, max: qMax, answered };
      } else if (q.type === 'true_false' && q.tfStatements) {
        tfMax += qMax;
        tfTotal++;
        const selections = tfAnswers[q.id] || {};
        const answeredSubs = Object.keys(selections).length;
        const answered = answeredSubs > 0;
        let correctSubs = 0;
        q.tfStatements.forEach((stmt) => {
          if (selections[stmt.id] === stmt.isCorrect) correctSubs++;
        });
        const earned = answered ? getTrueFalseScore(correctSubs, qMax) : 0;
        if (answeredSubs === q.tfStatements.length) answeredCount++;
        tfEarned += earned;
        earnedTotal += earned;
        perQuestion[q.id] = {
          earned,
          max: qMax,
          answered,
          correctSubCount: correctSubs,
          totalSubCount: q.tfStatements.length,
        };
      } else if (q.type === 'short_answer') {
        shortMax += qMax;
        shortTotal++;
        const answered = Boolean(submittedShort[q.id]);
        const isCorrect = answered && isShortAnswerCorrect(shortAnswers[q.id] || '', q.shortAnswerKey);
        const earned = isCorrect ? qMax : 0;
        if (answered) answeredCount++;
        if (isCorrect) shortCorrect++;
        shortEarned += earned;
        earnedTotal += earned;
        perQuestion[q.id] = { earned, max: qMax, answered };
      } else if (q.type === 'essay') {
        essayMax += qMax;
        essayTotal++;
        const checkedMap = essayCheckedSteps[q.id] || {};
        let earned = 0;
        let checkedCount = 0;
        if (q.essayRubric) {
          q.essayRubric.forEach((r, idx) => {
            if (checkedMap[idx]) {
              earned += r.points;
              checkedCount++;
            }
          });
        }
        earned = Math.min(qMax, Math.round(earned * 100) / 100);
        const answered = checkedCount > 0;
        if (answered) answeredCount++;
        essayEarned += earned;
        earnedTotal += earned;
        perQuestion[q.id] = { earned, max: qMax, answered };
      }
    });

    earnedTotal = Math.round(earnedTotal * 100) / 100;
    maxTotal = Math.round(maxTotal * 100) / 100;
    const scale10 = maxTotal > 0 ? Math.round((earnedTotal / maxTotal) * 1000) / 100 : 0;

    let rank = 'Chưa có điểm';
    if (answeredCount > 0) {
      if (scale10 >= 9) rank = 'Xuất sắc';
      else if (scale10 >= 8) rank = 'Giỏi';
      else if (scale10 >= 6.5) rank = 'Khá';
      else if (scale10 >= 5) rank = 'Trung bình';
      else rank = 'Cần cố gắng thêm';
    }

    return {
      earnedTotal,
      maxTotal,
      scale10,
      rank,
      answeredCount,
      totalCount: sessionQuestions.length,
      mcqEarned: Math.round(mcqEarned * 100) / 100,
      mcqMax: Math.round(mcqMax * 100) / 100,
      mcqCorrect,
      mcqTotal,
      tfEarned: Math.round(tfEarned * 100) / 100,
      tfMax: Math.round(tfMax * 100) / 100,
      tfTotal,
      shortEarned: Math.round(shortEarned * 100) / 100,
      shortMax: Math.round(shortMax * 100) / 100,
      shortCorrect,
      shortTotal,
      essayEarned: Math.round(essayEarned * 100) / 100,
      essayMax: Math.round(essayMax * 100) / 100,
      essayTotal,
      perQuestion,
    };
  }, [sessionQuestions, mcqAnswers, tfAnswers, shortAnswers, submittedShort, essayCheckedSteps]);

  const difficultyMeta: Record<Difficulty, { label: string; color: string }> = {
    NB: { label: 'Nhận biết', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
    TH: { label: 'Thông hiểu', color: 'bg-blue-100 text-blue-800 border-blue-200' },
    VD: { label: 'Vận dụng', color: 'bg-amber-100 text-amber-800 border-amber-200' },
    VDC: { label: 'Vận dụng cao', color: 'bg-rose-100 text-rose-800 border-rose-200' },
  };

  const getDiagramTypeForChapter = (chapterId: string): DiagramType | null => {
    if (chapterId === 'chuong-2') return 'number_line';
    if (chapterId === 'chuong-4') return 'triangle_trig';
    if (chapterId === 'chuong-5' || chapterId === 'chuong-9') return 'circle_plane';
    if (chapterId === 'chuong-6') return 'parabola';
    if (chapterId === 'chuong-8') return 'tree_diagram';
    if (chapterId === 'hoat-dong-thuc-hanh') return 'tower_height';
    return null;
  };

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      {/* Header Banner */}
      <div className="bg-linear-to-r from-indigo-700 via-blue-700 to-cyan-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Tự Luyện Thông Minh • Tự Động Đổi Đề & Hoán Vị Đáp Án</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Luyện Tập Tự Động Theo Từng Chương & Bài Học
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-2 leading-relaxed">
            Chấm điểm trực tiếp từng câu theo thang điểm chuẩn Bộ GD&amp;ĐT 2025. Mỗi lần bấm{' '}
            <strong className="text-amber-300">Làm lại &amp; Đổi đề mới</strong>, hệ thống tự động
            rút bộ câu hỏi mới, trộn thứ tự câu hỏi và hoán vị toàn bộ phương án đáp án.
          </p>
        </div>

        {/* Live Score, Streak & Exam Generator Action */}
        <div className="flex flex-wrap items-center gap-3 shrink-0 w-full lg:w-auto">
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 text-white">
            <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
            <div>
              <div className="text-[10px] text-blue-100 uppercase font-bold">Điểm đạt được</div>
              <div className="text-base font-black text-white leading-tight">
                {formatPoints(scoreSummary.earnedTotal)} / {formatPoints(scoreSummary.maxTotal)} đ
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-white">
            <Flame className="w-5 h-5 text-amber-400 animate-pulse shrink-0" />
            <div>
              <div className="text-[10px] text-blue-200 uppercase font-bold">Chuỗi đúng</div>
              <div className="text-base font-black text-amber-300 leading-tight">
                {streak} câu
              </div>
            </div>
          </div>

          {onOpenHandbook && (
            <button
              type="button"
              onClick={() => onOpenHandbook(selectedChapterId)}
              className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white border border-white/30 font-bold text-xs shadow-lg transition cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <BookMarked className="w-4 h-4 shrink-0" />
              <span>Tra cứu công thức</span>
            </button>
          )}

          <button
            onClick={onGoToExamGenerator}
            className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-bold text-xs shadow-lg transition cursor-pointer flex items-center justify-center gap-2"
          >
            <Award className="w-4 h-4" />
            <span>Thi Thử Phòng Thi</span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer Trigger Bar */}
      <div className="lg:hidden flex items-center justify-between p-3.5 bg-white rounded-2xl border border-slate-200 shadow-xs">
        <button
          onClick={() => setIsMobileDrawerOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition"
        >
          <FolderTree className="w-4 h-4" />
          <span>Mở Cây Mục Lục</span>
        </button>

        <div className="text-right min-w-0 pl-2">
          <span className="text-[10px] uppercase font-bold text-slate-400 block truncate">
            Đang luyện:
          </span>
          <span className="text-xs font-extrabold text-blue-900 block truncate max-w-[180px]">
            {scopeMode === 'lesson' && currentLesson
              ? formatLessonDisplayTitle(currentLesson)
              : formatChapterDisplayTitle(currentChapter)}
          </span>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="flex items-start gap-6">
        {/* Left Tree Sidebar */}
        <CurriculumTreeSidebar
          selectedChapterId={selectedChapterId}
          selectedLessonId={selectedLessonId}
          onSelectLesson={handleSelectLesson}
          onSelectChapter={handleSelectChapter}
          isOpenMobile={isMobileDrawerOpen}
          onCloseMobile={() => setIsMobileDrawerOpen(false)}
          isCollapsedDesktop={isCollapsedDesktop}
          onToggleCollapseDesktop={() => setIsCollapsedDesktop((prev) => !prev)}
          mode="practice"
        />

        {/* Right Practice Column */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Breadcrumb, Exam Code, Mode & Filter Controls Card */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
            {saveError && <p role="alert">Không lưu được bài. Hãy giữ màn hình này mở cho đến khi làm xong.</p>}
            {initialChapterId && initialChapterId !== 'all' && selectedChapterId !== initialChapterId &&
              TOAN_9_CHAPTERS.some(c => c.id === initialChapterId) &&
              <button className="text-blue-700 underline" onClick={() => handleSelectChapter(initialChapterId)}>
                Chuyển sang chương đã chọn từ bài học
              </button>}
            {/* Top Row: Breadcrumb + Exam Code + Retry Button */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 text-xs">
              <div className="flex flex-wrap items-center gap-1.5 font-medium text-slate-500">
                <span className="text-slate-400">Tự luyện</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                <span className="text-blue-900 font-bold">
                  {formatChapterDisplayTitle(currentChapter)}
                </span>
                {scopeMode === 'lesson' && currentLesson && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                    <span className="text-blue-700 font-extrabold bg-blue-50 px-2 py-0.5 rounded-md">
                      {formatLessonDisplayTitle(currentLesson)}
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 font-bold text-[11px]">
                  <Shuffle className="w-3 h-3" />
                  <span>
                    Mã đề #{examCode} • Lần {attemptNumber}
                  </span>
                </span>

                <button
                  onClick={handleRetryNewTest}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] shadow-xs transition cursor-pointer active:scale-95"
                  title="Tạo bộ đề mới, trộn thứ tự câu hỏi và hoán vị đáp án"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Làm lại &amp; Đổi đề mới</span>
                </button>
              </div>
            </div>

            {/* Live Score Progress Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-400">Tổng điểm hiện tại</div>
                <div className="text-sm sm:text-base font-black text-blue-900">
                  {formatPoints(scoreSummary.earnedTotal)}
                  <span className="text-xs font-semibold text-slate-500">
                    {' '}/ {formatPoints(scoreSummary.maxTotal)} điểm
                  </span>
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-400">Quy đổi thang 10</div>
                <div className="text-sm sm:text-base font-black text-emerald-700">
                  {formatPoints(scoreSummary.scale10)} / 10
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-400">Tiến độ đề</div>
                <div className="text-sm sm:text-base font-extrabold text-slate-800">
                  {scoreSummary.answeredCount} / {scoreSummary.totalCount} câu
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-400">Kho câu hỏi lọc</div>
                <div className="text-sm sm:text-base font-extrabold text-indigo-700">
                  {matchingPool.length} câu sẵn có
                </div>
              </div>
            </div>

            {/* Scope & Mode Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-400 text-[11px] font-bold flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5" />
                  Chế độ đề:
                </span>
                <button
                  onClick={() => { if (practiceMode !== 'exam_set' && mayReplace()) setPracticeMode('exam_set'); }}
                  className={`px-3 py-1.5 rounded-xl font-semibold transition cursor-pointer ${
                    practiceMode === 'exam_set'
                      ? 'bg-indigo-600 text-white font-bold shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Đề tự luyện (tự đổi đề)
                </button>
                <button
                  onClick={() => { if (practiceMode !== 'all_bank' && mayReplace()) setPracticeMode('all_bank'); }}
                  className={`px-3 py-1.5 rounded-xl font-semibold transition cursor-pointer ${
                    practiceMode === 'all_bank'
                      ? 'bg-indigo-600 text-white font-bold shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Toàn bộ ngân hàng ({matchingPool.length} câu)
                </button>
              </div>

              {hasLessonTaggedQuestions && currentLesson && (
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-400 text-[11px] font-bold">Phạm vi:</span>
                  <button
                    onClick={() => { if (scopeMode !== 'chapter' && mayReplace()) setScopeMode('chapter'); }}
                    className={`px-2.5 py-1.5 rounded-xl font-semibold transition cursor-pointer ${
                      scopeMode === 'chapter'
                        ? 'bg-blue-600 text-white font-bold'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Cả {currentChapter.term === 'chuyende' ? 'mục thực hành' : `chương ${currentChapter.number}`}
                  </button>
                  <button
                    onClick={() => { if (scopeMode !== 'lesson' && mayReplace()) setScopeMode('lesson'); }}
                    className={`px-2.5 py-1.5 rounded-xl font-semibold transition cursor-pointer ${
                      scopeMode === 'lesson'
                        ? 'bg-blue-600 text-white font-bold'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Chỉ {formatLessonShortTitle(currentLesson)}
                  </button>
                </div>
              )}
            </div>

            {/* Filter Rows: Question Type & Difficulty */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
              {/* Question Type Filter */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 text-xs font-semibold">
                <span className="text-slate-400 text-[11px] font-bold mr-1 shrink-0">Dạng câu:</span>
                {[
                  { id: 'all', label: 'Tất cả' },
                  { id: 'mcq', label: 'Trắc nghiệm' },
                  { id: 'true_false', label: 'Đúng / Sai' },
                  { id: 'short_answer', label: 'Trả lời ngắn' },
                  { id: 'essay', label: 'Tự luận' },
                ].map((type) => (
                  <button
                    key={type.id}
                    onClick={() => { if (selectedType !== type.id && mayReplace()) setSelectedType(type.id); }}
                    className={`px-3 py-1.5 rounded-xl whitespace-nowrap transition cursor-pointer ${
                      selectedType === type.id
                        ? 'bg-blue-600 text-white font-bold shadow-2xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {type.label}
                  </button>
                ))}
              </div>

              {/* Difficulty Filter */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 text-xs font-semibold">
                <span className="text-slate-400 text-[11px] font-bold mr-1 shrink-0">Mức độ:</span>
                {[
                  { id: 'all', label: 'Tất cả' },
                  { id: 'NB', label: 'Nhận biết' },
                  { id: 'TH', label: 'Thông hiểu' },
                  { id: 'VD', label: 'Vận dụng' },
                  { id: 'VDC', label: 'VDC' },
                ].map((diff) => (
                  <button
                    key={diff.id}
                    onClick={() => { if (selectedDifficulty !== diff.id && mayReplace()) setSelectedDifficulty(diff.id); }}
                    className={`px-2.5 py-1.5 rounded-xl whitespace-nowrap transition cursor-pointer ${
                      selectedDifficulty === diff.id
                        ? 'bg-blue-600 text-white font-bold shadow-2xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {diff.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => { if (mayReplace()) setOnlyRealLife(prev => !prev); }}
                  className={`px-2.5 py-1.5 rounded-xl whitespace-nowrap transition cursor-pointer border ${
                    onlyRealLife
                      ? 'bg-emerald-600 text-white border-emerald-600 font-bold shadow-2xs'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  Ứng dụng thực tế 🌍
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Math Diagram for Chapter if relevant */}
          {getDiagramTypeForChapter(selectedChapterId) && (
            <div className="bg-white rounded-3xl p-5 border border-indigo-200 shadow-xs space-y-3 bg-linear-to-b from-indigo-50/30 to-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs font-bold text-indigo-950 uppercase tracking-wide">
                    Mô hình trực quan hỗ trợ bài học: {currentChapter.title}
                  </span>
                </div>
                <button
                  onClick={() => toggleDiagram(`chap-${selectedChapterId}`)}
                  className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                >
                  {revealedDiagrams[`chap-${selectedChapterId}`] ? 'Thu gọn' : 'Mở xem'}
                </button>
              </div>

              {revealedDiagrams[`chap-${selectedChapterId}`] && (
                <div className="pt-2 animate-in fade-in duration-200">
                  <MathDiagram
                    type={getDiagramTypeForChapter(selectedChapterId)!}
                    title={`Mô hình trực quan: ${currentChapter.title}`}
                  />
                </div>
              )}
            </div>
          )}

          {/* Questions Stream */}
          <div className="space-y-5">
            {sessionQuestions.map((q, qIndex) => {
              const diffMeta = difficultyMeta[q.difficulty];
              const isSolOpen = revealedSolutions[q.id];
              const qScore = scoreSummary.perQuestion[q.id] || {
                earned: 0,
                max: q.defaultPoints,
                answered: false,
              };

              const scoreBadgeClass = !qScore.answered
                ? 'bg-slate-100 text-slate-600 border-slate-200'
                : qScore.earned >= qScore.max
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : qScore.earned > 0
                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                    : 'bg-rose-100 text-rose-800 border-rose-300';

              return (
                <div
                  key={`${examCode}-${q.id}`}
                  className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-xs space-y-4 hover:border-slate-300 transition overflow-hidden"
                >
                  {/* Header of Question Card */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-blue-900 bg-blue-50 border border-blue-200/80 px-2.5 py-1 rounded-xl">
                        Câu {qIndex + 1}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {q.chapterTitle || currentChapter.title}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {q.isRealLife && (
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md border bg-emerald-50 text-emerald-800 border-emerald-200">
                          Ứng dụng thực tế 🌍
                        </span>
                      )}
                      <span
                        className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-md border ${scoreBadgeClass}`}
                      >
                        {qScore.answered
                          ? `Đạt: ${formatPoints(qScore.earned)} / ${formatPoints(qScore.max)} điểm`
                          : `Tối đa: ${formatPoints(qScore.max)} điểm`}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${diffMeta.color}`}
                      >
                        {diffMeta.label}
                      </span>
                      <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                        {q.type === 'mcq' && 'Trắc nghiệm 4 lựa chọn'}
                        {q.type === 'true_false' && 'Đúng / Sai (4 ý)'}
                        {q.type === 'short_answer' && 'Trả lời ngắn'}
                        {q.type === 'essay' && 'Tự luận'}
                      </span>
                    </div>
                  </div>

                  {/* Question Prompt */}
                  <div className="text-xs sm:text-sm text-slate-800 font-medium leading-relaxed overflow-x-auto whitespace-pre-line">
                    <MathView text={q.prompt} images={q.images} />
                    <QuestionImagesBlock question={q} compact className="mt-2" />
                  </div>

                  {/* DẠNG 1: TRẮC NGHIỆM 4 LỰA CHỌN (MCQ) */}
                  {q.type === 'mcq' && q.options && (
                    <div className="space-y-3 pt-1">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = mcqAnswers[q.id] === optIdx;
                          const isAnswered = mcqAnswers[q.id] !== undefined;
                          const isCorrectOpt = q.correctOptionIndex === optIdx;

                          let style = 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-800';
                          if (isAnswered) {
                            if (isCorrectOpt) {
                              style = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold';
                            } else if (isSelected) {
                              style = 'bg-rose-50 border-rose-500 text-rose-950 font-medium';
                            } else {
                              style = 'opacity-60 bg-slate-50 border-slate-200';
                            }
                          }

                          return (
                            <button
                              key={optIdx}
                              disabled={isAnswered}
                              onClick={() =>
                                handleSelectMCQ(q.id, optIdx, q.correctOptionIndex)
                              }
                              className={`p-3 rounded-2xl border text-left text-xs transition flex items-center justify-between gap-2 cursor-pointer ${style}`}
                            >
                              <div className="min-w-0 overflow-x-auto">
                                <MathView text={opt} images={q.images} />
                              </div>
                              {isAnswered && (
                                <div className="shrink-0">
                                  {isCorrectOpt ? (
                                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                                  ) : isSelected ? (
                                    <XCircle className="w-4 h-4 text-rose-600" />
                                  ) : null}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {mcqAnswers[q.id] !== undefined && (
                        <div
                          className={`p-3 rounded-2xl text-xs font-semibold flex flex-wrap items-center justify-between gap-2 border ${
                            mcqAnswers[q.id] === q.correctOptionIndex
                              ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                              : 'bg-rose-50 text-rose-900 border-rose-300'
                          }`}
                        >
                          <span>
                            {mcqAnswers[q.id] === q.correctOptionIndex
                              ? `Chính xác! Đáp án đúng là phương án ${OPTION_LABELS[q.correctOptionIndex ?? 0]}.`
                              : `Chưa chính xác. Đáp án đúng là phương án ${OPTION_LABELS[q.correctOptionIndex ?? 0]}.`}
                          </span>
                          <span className="font-extrabold px-2.5 py-0.5 rounded-lg bg-white/80">
                            {mcqAnswers[q.id] === q.correctOptionIndex
                              ? `+${formatPoints(q.defaultPoints)} / ${formatPoints(q.defaultPoints)} điểm`
                              : `0 / ${formatPoints(q.defaultPoints)} điểm`}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* DẠNG 2: TRẮC NGHIỆM ĐÚNG / SAI (4 Ý a, b, c, d) */}
                  {q.type === 'true_false' && q.tfStatements && (
                    <div className="space-y-2.5 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-500 uppercase">
                          Chọn Đúng (Đ) hoặc Sai (S) cho từng mệnh đề (Thang 2025: 1 ý=0,1đ; 2 ý=0,25đ; 3 ý=0,5đ; 4 ý=1,0đ):
                        </span>
                      </div>
                      <div className="space-y-2">
                        {q.tfStatements.map((stmt, sIdx) => {
                          const currentVal = tfAnswers[q.id]?.[stmt.id];
                          const hasAnswered = currentVal !== undefined;
                          const isCorrect = currentVal === stmt.isCorrect;

                          return (
                            <div
                              key={stmt.id}
                              className={`p-3 rounded-2xl border transition space-y-2 ${
                                hasAnswered
                                  ? isCorrect
                                    ? 'bg-emerald-50/50 border-emerald-300'
                                    : 'bg-rose-50/50 border-rose-300'
                                  : 'bg-slate-50 border-slate-200'
                              }`}
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="text-xs text-slate-800 font-medium min-w-0 flex items-start gap-1.5">
                                  <span className="font-extrabold text-blue-800 shrink-0">
                                    {TF_LABELS[sIdx] || sIdx + 1})
                                  </span>
                                  <div className="min-w-0">
                                    <MathView text={stmt.statement} images={q.images} />
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    disabled={hasAnswered}
                                    onClick={() => handleSelectTF(q, stmt.id, true)}
                                    className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer disabled:cursor-default ${
                                      currentVal === true
                                        ? isCorrect
                                          ? 'bg-emerald-600 text-white shadow-2xs'
                                          : 'bg-rose-600 text-white shadow-2xs'
                                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                                    }`}
                                  >
                                    Đúng
                                  </button>
                                  <button
                                    disabled={hasAnswered}
                                    onClick={() => handleSelectTF(q, stmt.id, false)}
                                    className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer disabled:cursor-default ${
                                      currentVal === false
                                        ? isCorrect
                                          ? 'bg-emerald-600 text-white shadow-2xs'
                                          : 'bg-rose-600 text-white shadow-2xs'
                                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                                    }`}
                                  >
                                    Sai
                                  </button>
                                  {hasAnswered && (
                                    <span className="text-[11px] font-extrabold ml-1">
                                      {isCorrect ? (
                                        <span className="text-emerald-700">✓ Đúng</span>
                                      ) : (
                                        <span className="text-rose-700">
                                          ✗ Đáp án: {stmt.isCorrect ? 'Đúng' : 'Sai'}
                                        </span>
                                      )}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {hasAnswered && stmt.explanation && (
                                <div className="text-[11px] text-slate-600 pl-5 pt-1 border-t border-slate-200/60">
                                  <span className="font-bold text-slate-700">Giải thích: </span>
                                  <MathView text={stmt.explanation} images={q.images} />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {qScore.answered && (
                        <div
                          className={`p-3 rounded-2xl text-xs font-semibold flex flex-wrap items-center justify-between gap-2 border ${
                            qScore.earned >= qScore.max
                              ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                              : qScore.earned > 0
                                ? 'bg-amber-50 text-amber-900 border-amber-300'
                                : 'bg-rose-50 text-rose-900 border-rose-300'
                          }`}
                        >
                          <span>
                            Kết quả câu Đúng/Sai: Đúng {qScore.correctSubCount}/{qScore.totalSubCount} ý
                          </span>
                          <span className="font-extrabold px-2.5 py-0.5 rounded-lg bg-white/80">
                            Đạt +{formatPoints(qScore.earned)} / {formatPoints(qScore.max)} điểm
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* DẠNG 3: TRẢ LỜI NGẮN */}
                  {q.type === 'short_answer' && (
                    <div className="space-y-2.5 pt-1">
                      <div className="text-[11px] font-bold text-slate-500 uppercase">
                        Điền kết quả số hoặc phân số rút gọn:
                      </div>
                      <div className="flex items-center gap-2 max-w-sm">
                        <input
                          type="text"
                          value={shortAnswers[q.id] || ''}
                          disabled={submittedShort[q.id]}
                          onChange={(e) =>
                            setShortAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && shortAnswers[q.id]?.trim()) {
                              handleCheckShortAnswer(q);
                            }
                          }}
                          placeholder="Ví dụ: 12, -3, 5.5..."
                          className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                          disabled={submittedShort[q.id] || !shortAnswers[q.id]?.trim()}
                          onClick={() => handleCheckShortAnswer(q)}
                          className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 disabled:opacity-40 transition cursor-pointer shrink-0"
                        >
                          Kiểm tra
                        </button>
                      </div>

                      {submittedShort[q.id] && (
                        <div
                          className={`p-3 rounded-2xl text-xs font-semibold flex flex-wrap items-center justify-between gap-2 border ${
                            isShortAnswerCorrect(shortAnswers[q.id] || '', q.shortAnswerKey)
                              ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                              : 'bg-rose-50 text-rose-900 border-rose-300'
                          }`}
                        >
                          <span>
                            {isShortAnswerCorrect(shortAnswers[q.id] || '', q.shortAnswerKey)
                              ? `Chính xác! Đáp số đúng là ${q.shortAnswerKey}.`
                              : `Chưa chính xác. Đáp số đúng là: ${q.shortAnswerKey}.`}
                          </span>
                          <span className="font-extrabold px-2.5 py-0.5 rounded-lg bg-white/80">
                            {isShortAnswerCorrect(shortAnswers[q.id] || '', q.shortAnswerKey)
                              ? `+${formatPoints(q.defaultPoints)} / ${formatPoints(q.defaultPoints)} điểm`
                              : `0 / ${formatPoints(q.defaultPoints)} điểm`}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* DẠNG 4: TỰ LUẬN (ESSAY) */}
                  {q.type === 'essay' && (
                    <div className="space-y-2 pt-1">
                      <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 text-xs text-indigo-950 space-y-1">
                        <div className="font-bold flex items-center justify-between gap-2 text-indigo-900">
                          <span className="flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                            Hướng dẫn làm bài tự luận &amp; tự chấm điểm:
                          </span>
                          {qScore.answered && (
                            <span className="text-[11px] font-extrabold text-indigo-700 bg-white px-2 py-0.5 rounded-lg border border-indigo-200">
                              Tự chấm: {formatPoints(qScore.earned)} / {formatPoints(qScore.max)} điểm
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] leading-relaxed">
                          Trình bày lời giải ra giấy nháp, sau đó mở{' '}
                          <strong>&quot;Xem lời giải &amp; Barem điểm&quot;</strong> và đánh dấu các
                          bước làm đúng để hệ thống cộng điểm tự luận vào tổng điểm của bạn.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Explanation Toggle Bar */}
                  <div className="flex items-center justify-between pt-2">
                    <button
                      onClick={() => toggleSolution(q.id)}
                      className="text-xs font-bold text-blue-600 hover:text-blue-800 transition cursor-pointer flex items-center gap-1"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>
                        {isSolOpen
                          ? 'Ẩn lời giải chi tiết'
                          : q.type === 'essay'
                            ? 'Xem lời giải & Barem tự chấm điểm'
                            : 'Xem lời giải & giải thích chi tiết'}
                      </span>
                    </button>
                  </div>

                  {/* Detailed Explanation / Solution */}
                  {isSolOpen && (
                    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-800 space-y-2.5 animate-in fade-in duration-200 overflow-x-auto">
                      <div className="font-bold text-blue-900 flex items-center gap-1.5 pb-2 border-b border-slate-200">
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                        <span>
                          {activeBranding.isPersonalized
                            ? `Lời giải chi tiết & Phương pháp (${activeBranding.displayName}):`
                            : 'Lời giải chi tiết & Phương pháp:'}
                        </span>
                      </div>

                      {q.essaySolution && (
                        <div className="whitespace-pre-line leading-relaxed font-normal">
                          <MathView text={q.essaySolution} images={q.images} />
                        </div>
                      )}

                      {q.essayRubric && q.essayRubric.length > 0 && (
                        <div className="pt-2 border-t border-slate-200 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-700 text-xs">
                              Barem chấm điểm (Tích chọn các ý bạn đã làm đúng):
                            </span>
                            <span className="text-xs font-extrabold text-blue-800">
                              Đạt {formatPoints(qScore.earned)} / {formatPoints(qScore.max)} điểm
                            </span>
                          </div>
                          <div className="space-y-1.5">
                            {q.essayRubric.map((r, rIdx) => {
                              const isChecked = Boolean(essayCheckedSteps[q.id]?.[rIdx]);
                              return (
                                <button
                                  key={rIdx}
                                  type="button"
                                  onClick={() => toggleEssayStep(q.id, rIdx)}
                                  className={`w-full flex items-center justify-between gap-2 text-left text-[11px] p-2 rounded-xl border transition cursor-pointer ${
                                    isChecked
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  <span className="flex items-center gap-2 min-w-0">
                                    {isChecked ? (
                                      <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                                    ) : (
                                      <Square className="w-4 h-4 text-slate-400 shrink-0" />
                                    )}
                                    <span className="min-w-0">
                                      <MathView text={r.step} images={q.images} />
                                    </span>
                                  </span>
                                  <span className="font-bold text-blue-700 shrink-0">
                                    +{r.points} điểm
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="whitespace-pre-line leading-relaxed font-normal pt-1">
                        <MathView text={q.explanation} images={q.images} />
                      </div>

                      <div className="pt-2">
                        <MathDiagram
                          question={q}
                          title={`Hình minh họa cho Câu ${qIndex + 1}`}
                          interactive={false}
                          compact
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* End-of-Set Score Summary Card & Retry CTA */}
            {sessionQuestions.length > 0 && (
              <div className="bg-linear-to-br from-slate-900 via-blue-950 to-indigo-950 rounded-3xl p-6 sm:p-7 text-white shadow-xl space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      <Trophy className="w-3.5 h-3.5" />
                      <span>Tổng Kết Điểm Bài Tự Luyện • Mã đề #{examCode}</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black">
                      Tổng điểm: {formatPoints(scoreSummary.earnedTotal)} /{' '}
                      {formatPoints(scoreSummary.maxTotal)} điểm{' '}
                      <span className="text-sm font-bold text-blue-200">
                        (Quy đổi: {formatPoints(scoreSummary.scale10)}/10 • {scoreSummary.rank})
                      </span>
                    </h2>
                  </div>

                  <button
                    onClick={handleRetryNewTest}
                    className="px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-extrabold text-xs sm:text-sm shadow-lg transition cursor-pointer flex items-center justify-center gap-2 shrink-0 active:scale-95"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Làm lại &amp; Đổi đề mới</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  {scoreSummary.mcqTotal > 0 && (
                    <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                      <div className="text-[10px] uppercase font-bold text-blue-200">
                        Trắc nghiệm ({scoreSummary.mcqCorrect}/{scoreSummary.mcqTotal} câu)
                      </div>
                      <div className="text-base font-black text-white mt-0.5">
                        {formatPoints(scoreSummary.mcqEarned)} / {formatPoints(scoreSummary.mcqMax)} đ
                      </div>
                    </div>
                  )}
                  {scoreSummary.tfTotal > 0 && (
                    <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                      <div className="text-[10px] uppercase font-bold text-blue-200">
                        Đúng / Sai ({scoreSummary.tfTotal} câu)
                      </div>
                      <div className="text-base font-black text-white mt-0.5">
                        {formatPoints(scoreSummary.tfEarned)} / {formatPoints(scoreSummary.tfMax)} đ
                      </div>
                    </div>
                  )}
                  {scoreSummary.shortTotal > 0 && (
                    <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                      <div className="text-[10px] uppercase font-bold text-blue-200">
                        Trả lời ngắn ({scoreSummary.shortCorrect}/{scoreSummary.shortTotal} câu)
                      </div>
                      <div className="text-base font-black text-white mt-0.5">
                        {formatPoints(scoreSummary.shortEarned)} / {formatPoints(scoreSummary.shortMax)} đ
                      </div>
                    </div>
                  )}
                  {scoreSummary.essayTotal > 0 && (
                    <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                      <div className="text-[10px] uppercase font-bold text-blue-200">
                        Tự luận tự chấm ({scoreSummary.essayTotal} câu)
                      </div>
                      <div className="text-base font-black text-white mt-0.5">
                        {formatPoints(scoreSummary.essayEarned)} / {formatPoints(scoreSummary.essayMax)} đ
                      </div>
                    </div>
                  )}
                </div>

                <p className="text-[11px] text-blue-200/90 leading-relaxed">
                  Mỗi lần nhấn <strong>Làm lại &amp; Đổi đề mới</strong>, hệ thống tự động ưu tiên
                  rút các câu hỏi mới chưa xuất hiện ở lượt trước, xáo trộn lại thứ tự toàn bộ câu
                  hỏi và hoán vị các phương án đáp án A, B, C, D cùng các mệnh đề Đúng/Sai.
                </p>
              </div>
            )}

            {sessionQuestions.length === 0 && (
              <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-500 text-xs space-y-2">
                <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
                <p>Không tìm thấy câu hỏi tự luyện nào khớp với bộ lọc.</p>
                <button
                  onClick={() => {
                    setSelectedType('all');
                    setSelectedDifficulty('all');
                    setScopeMode('chapter');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition cursor-pointer"
                >
                  Xóa bộ lọc
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
