import React, { useState, useMemo, useEffect } from 'react';
import { TOAN_9_CHAPTERS } from '../data/toan9Curriculum';
import { Chapter, LessonTheory } from '../types/math';
import { formatLessonShortTitle } from '../utils/lessonFormat';
import { MathView } from './MathView';
import { MathDiagram } from './MathDiagram';
import { CurriculumTreeSidebar } from './CurriculumTreeSidebar';
import {
  TheoryCalloutCard,
  TheoryMethodChecklistCard,
  TheoryReferenceTableCard,
} from './TheoryStructuredBlocks';
import { useAuth } from '../contexts/AuthContext';
import {
  BookOpen,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Layers,
  FileCheck2,
  Lightbulb,
  AlertTriangle,
  Compass,
  FolderTree,
  CheckCircle2,
  Bot,
  ListChecks,
  Wand2,
  Loader2,
} from 'lucide-react';
import { SimilarExerciseBox } from './SimilarExerciseBox';
import {
  GeneratedSimilarExercise,
  SimilarLevelMode,
  generateSimilarTextbookExercise,
} from '../services/similarExerciseService';

interface SimilarCardState {
  isOpen: boolean;
  isLoading: boolean;
  error: string | null;
  levelMode: SimilarLevelMode;
  variants: GeneratedSimilarExercise[];
  isSolutionOpen: boolean;
  isHintOpen: boolean;
}

const DEFAULT_SIMILAR_CARD_STATE: SimilarCardState = {
  isOpen: false,
  isLoading: false,
  error: null,
  levelMode: 'same',
  variants: [],
  isSolutionOpen: false,
  isHintOpen: false,
};

interface TheoryViewProps {
  initialChapterId?: string;
  initialLessonSubTab?: 'theory' | 'types' | 'sgk';
  studentClass?: string;
  onGoToPractice: (chapterId: string) => void;
  onAskAi?: (prompt: string) => void;
}

export const TheoryView: React.FC<TheoryViewProps> = ({
  initialChapterId,
  initialLessonSubTab = 'theory',
  studentClass,
  onGoToPractice,
  onAskAi,
}) => {
  const { getActiveBranding } = useAuth();
  const activeBranding = getActiveBranding(studentClass);
  // Navigation State
  const [selectedChapterId, setSelectedChapterId] = useState<string>(() => {
    if (initialChapterId && TOAN_9_CHAPTERS.some((c) => c.id === initialChapterId)) {
      return initialChapterId;
    }
    return TOAN_9_CHAPTERS[0].id;
  });

  const [selectedLessonId, setSelectedLessonId] = useState<string>(() => {
    const startChap =
      TOAN_9_CHAPTERS.find((c) => c.id === initialChapterId) || TOAN_9_CHAPTERS[0];
    return startChap.lessons[0].id;
  });

  // Primary LMS Sub-Tabs inside the same lesson: Lý thuyết, Các dạng bài tập, Bài tập SGK
  const [lessonTab, setLessonTab] = useState<'theory' | 'types' | 'sgk'>(initialLessonSubTab);

  // Active exercise type filter inside "Các dạng bài tập"
  const [selectedTypeId, setSelectedTypeId] = useState<string>('all');

  // Secondary focus filter inside the Theory tab
  const [theoryFilter, setTheoryFilter] = useState<
    'all' | 'callouts' | 'formulas' | 'tables' | 'theory' | 'diagram' | 'tips'
  >('all');

  // Sync external navigation props (e.g., jumping from Overview chapter cards)
  useEffect(() => {
    if (initialChapterId && initialChapterId !== 'all') {
      const targetChap = TOAN_9_CHAPTERS.find((c) => c.id === initialChapterId);
      if (targetChap) {
        setSelectedChapterId(targetChap.id);
        setSelectedLessonId(targetChap.lessons[0].id);
      }
    }
  }, [initialChapterId]);

  useEffect(() => {
    setLessonTab(initialLessonSubTab);
  }, [initialLessonSubTab]);

  // Sidebar controls
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isCollapsedDesktop, setIsCollapsedDesktop] = useState(false);

  // Exercise expansion states
  const [expandedSolutions, setExpandedSolutions] = useState<Record<string, boolean>>({});
  const [expandedHints, setExpandedHints] = useState<Record<string, boolean>>({});
  const [expandedDiagrams, setExpandedDiagrams] = useState<Record<string, boolean>>({});
  const [similarStates, setSimilarStates] = useState<Record<string, SimilarCardState>>({});

  const toggleSolution = (key: string) => {
    setExpandedSolutions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleHint = (key: string) => {
    setExpandedHints((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleDiagram = (key: string) => {
    setExpandedDiagrams((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSetSimilarLevelMode = (key: string, mode: SimilarLevelMode) => {
    setSimilarStates((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || DEFAULT_SIMILAR_CARD_STATE),
        levelMode: mode,
      },
    }));
  };

  const handleGenerateSimilarExercise = async (
    key: string,
    payload: {
      exerciseNumber: string;
      question: string;
      difficulty: 'NB' | 'TH' | 'VD' | 'VDC';
    },
    options?: { forceNew?: boolean; overrideMode?: SimilarLevelMode }
  ) => {
    const existing = similarStates[key] || DEFAULT_SIMILAR_CARD_STATE;
    const forceNew = Boolean(options?.forceNew);
    const activeMode = options?.overrideMode || existing.levelMode;

    if (!forceNew && existing.variants.length > 0) {
      setSimilarStates((prev) => ({
        ...prev,
        [key]: {
          ...(prev[key] || DEFAULT_SIMILAR_CARD_STATE),
          isOpen: !existing.isOpen,
        },
      }));
      return;
    }

    if (existing.isLoading) return;

    const lessonLabel =
      typeof currentLesson.number === 'number'
        ? `Bài ${currentLesson.number}: ${currentLesson.title}`
        : currentLesson.title;

    setSimilarStates((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || DEFAULT_SIMILAR_CARD_STATE),
        isOpen: true,
        isLoading: true,
        error: null,
        levelMode: activeMode,
        isSolutionOpen: false,
        isHintOpen: false,
      },
    }));

    try {
      const generated = await generateSimilarTextbookExercise({
        exerciseNumber: payload.exerciseNumber,
        question: payload.question,
        lessonTitle: lessonLabel,
        chapterTitle: `Chương ${currentChapter.number}: ${currentChapter.title}`,
        difficulty: payload.difficulty,
        levelMode: activeMode,
        previousProblems: existing.variants.map((v) => v.problem),
      });

      setSimilarStates((prev) => {
        const latest = prev[key] || DEFAULT_SIMILAR_CARD_STATE;
        return {
          ...prev,
          [key]: {
            ...latest,
            isOpen: true,
            isLoading: false,
            error: null,
            levelMode: activeMode,
            variants: [...latest.variants, generated],
            isSolutionOpen: false,
            isHintOpen: false,
          },
        };
      });
    } catch (err) {
      setSimilarStates((prev) => ({
        ...prev,
        [key]: {
          ...(prev[key] || DEFAULT_SIMILAR_CARD_STATE),
          isOpen: true,
          isLoading: false,
          error:
            err instanceof Error
              ? err.message
              : 'Không thể tạo bài tập tương tự lúc này. Vui lòng thử lại.',
        },
      }));
    }
  };

  // Active chapter & lesson
  const currentChapter = useMemo(() => {
    return (
      TOAN_9_CHAPTERS.find((c) => c.id === selectedChapterId) || TOAN_9_CHAPTERS[0]
    );
  }, [selectedChapterId]);

  const currentLesson = useMemo(() => {
    return (
      currentChapter.lessons.find((l) => l.id === selectedLessonId) ||
      currentChapter.lessons[0] ||
      TOAN_9_CHAPTERS[0].lessons[0]
    );
  }, [currentChapter, selectedLessonId]);

  // Flattened list of all lessons for Previous / Next navigation
  const allFlattenedLessons = useMemo(() => {
    const list: Array<{ chapter: Chapter; lesson: LessonTheory }> = [];
    TOAN_9_CHAPTERS.forEach((c) => {
      c.lessons.forEach((l) => {
        list.push({ chapter: c, lesson: l });
      });
    });
    return list;
  }, []);

  const currentIndex = useMemo(() => {
    return allFlattenedLessons.findIndex(
      (item) =>
        item.chapter.id === currentChapter.id && item.lesson.id === currentLesson.id
    );
  }, [allFlattenedLessons, currentChapter.id, currentLesson.id]);

  const prevLesson = currentIndex > 0 ? allFlattenedLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex >= 0 && currentIndex < allFlattenedLessons.length - 1
      ? allFlattenedLessons[currentIndex + 1]
      : null;

  const hasExerciseTypes =
    Array.isArray(currentLesson.exerciseTypes) && currentLesson.exerciseTypes.length > 0;

  useEffect(() => {
    setSelectedTypeId('all');
    if (lessonTab === 'types' && !hasExerciseTypes) {
      setLessonTab('theory');
    }
  }, [currentLesson.id, hasExerciseTypes, lessonTab]);

  const handleSelectLesson = (chapterId: string, lessonId: string) => {
    setSelectedChapterId(chapterId);
    setSelectedLessonId(lessonId);
    setTheoryFilter('all');
    setSelectedTypeId('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAskExerciseAi = (exerciseNumber: string, questionText: string) => {
    if (!onAskAi) return;
    const lessonLabel =
      typeof currentLesson.number === 'number'
        ? `Bài ${currentLesson.number}: ${currentLesson.title}`
        : currentLesson.title;
    const prompt = `Hướng dẫn em cách giải chi tiết từng bước cho ${exerciseNumber} (${lessonLabel} - Chương ${currentChapter.number}):\n${questionText}`;
    onAskAi(prompt);
  };

  const difficultyMeta: Record<string, { label: string; textClass: string }> = {
    NB: { label: 'Nhận biết', textClass: 'text-emerald-700' },
    TH: { label: 'Thông hiểu', textClass: 'text-blue-700' },
    VD: { label: 'Vận dụng', textClass: 'text-amber-700' },
    VDC: { label: 'Vận dụng cao', textClass: 'text-rose-700' },
  };

  const romanMap: Record<number, string> = {
    1: 'I',
    2: 'II',
    3: 'III',
    4: 'IV',
    5: 'V',
    6: 'VI',
    7: 'VII',
    8: 'VIII',
    9: 'IX',
    10: 'X',
  };
  const romanChapterNum =
    typeof currentChapter.number === 'number' && romanMap[currentChapter.number]
      ? romanMap[currentChapter.number]
      : String(currentChapter.number);
  const chapterPrefix =
    currentChapter.term === 'chuyende'
      ? 'HOẠT ĐỘNG THỰC HÀNH'
      : `${currentChapter.term === 1 ? 'HỌC KÌ I' : 'HỌC KÌ II'} - Chương ${romanChapterNum}`;

  return (
    <div className="space-y-5 max-w-full">
      {/* Mobile Drawer Trigger Bar */}
      <div className="lg:hidden flex items-center justify-between p-3.5 bg-white rounded-2xl border border-slate-200 shadow-xs">
        <button
          type="button"
          onClick={() => setIsMobileDrawerOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition"
        >
          <FolderTree className="w-4 h-4 shrink-0" />
          <span>Mở Mục Lục Bài Học</span>
        </button>

        <div className="text-right min-w-0 pl-2">
          <span className="text-[10px] uppercase font-bold text-slate-400 block truncate">
            Đang học
          </span>
          <span className="text-xs font-extrabold text-slate-900 block truncate max-w-[180px]">
            {chapterPrefix} · {formatLessonShortTitle(currentLesson)}
          </span>
        </div>
      </div>

      {/* Main Two-Column LMS Lesson Workspace */}
      <div className="flex items-start gap-6">
        {/* Left Tree Navigation Sidebar */}
        <CurriculumTreeSidebar
          selectedChapterId={selectedChapterId}
          selectedLessonId={selectedLessonId}
          onSelectLesson={handleSelectLesson}
          onSelectChapter={(chapId) => {
            const chap = TOAN_9_CHAPTERS.find((c) => c.id === chapId);
            setSelectedChapterId(chapId);
            if (chap && chap.lessons[0]) {
              setSelectedLessonId(chap.lessons[0].id);
            }
          }}
          isOpenMobile={isMobileDrawerOpen}
          onCloseMobile={() => setIsMobileDrawerOpen(false)}
          isCollapsedDesktop={isCollapsedDesktop}
          onToggleCollapseDesktop={() => setIsCollapsedDesktop((prev) => !prev)}
          mode={lessonTab === 'sgk' ? 'textbook' : 'theory'}
        />

        {/* Right Active Lesson Content Hub */}
        <div className="flex-1 min-w-0 space-y-5">
          {/* Lesson Header & 2-Tab LMS Switcher */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
            {/* Clean Breadcrumb */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 font-medium">
              <span className="text-slate-400">Học tập</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <span className="text-blue-700 font-semibold">
                {chapterPrefix}: {currentChapter.title}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <span className="text-slate-900 font-bold">
                {typeof currentLesson.number === 'number'
                  ? `Bài ${currentLesson.number}`
                  : currentLesson.title}
              </span>
            </div>

            {/* Title, Summary & Quick Practice CTA */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight [text-wrap:balance]">
                  {typeof currentLesson.number === 'number'
                    ? `Bài ${currentLesson.number}: `
                    : ''}
                  {currentLesson.title}
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  <MathView text={currentLesson.summary} />
                </p>
              </div>

              <button
                type="button"
                onClick={() => onGoToPractice(currentChapter.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shadow-xs transition cursor-pointer shrink-0 whitespace-nowrap self-start"
                title="Luyện tập trắc nghiệm chấm điểm ngay cho chương này"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Luyện tập chương này</span>
              </button>
            </div>

            {/* Primary LMS Sub-Tabs inside the same Lesson */}
            <div className="flex items-center gap-5 sm:gap-6 overflow-x-auto border-t border-slate-100 pt-3 -mb-5 sm:-mb-6">
              <button
                type="button"
                onClick={() => setLessonTab('theory')}
                className={`relative pb-3.5 inline-flex items-center gap-2 text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  lessonTab === 'theory'
                    ? 'text-blue-700'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>Lý thuyết trọng tâm</span>
                {lessonTab === 'theory' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-blue-700" />
                )}
              </button>

              {hasExerciseTypes && (
                <button
                  type="button"
                  onClick={() => setLessonTab('types')}
                  className={`relative pb-3.5 inline-flex items-center gap-2 text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                    lessonTab === 'types'
                      ? 'text-blue-700'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <ListChecks className="w-4 h-4 shrink-0" />
                  <span>
                    Các dạng bài tập{' '}
                    <span className="tabular-nums text-slate-400 font-semibold">
                      ({currentLesson.exerciseTypes!.length})
                    </span>
                  </span>
                  {lessonTab === 'types' && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-blue-700" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => setLessonTab('sgk')}
                className={`relative pb-3.5 inline-flex items-center gap-2 text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  lessonTab === 'sgk'
                    ? 'text-blue-700'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <FileCheck2 className="w-4 h-4 shrink-0" />
                <span>
                  Bài tập SGK{' '}
                  <span className="tabular-nums text-slate-400 font-semibold">
                    ({currentLesson.sgkExercises.length})
                  </span>
                </span>
                {lessonTab === 'sgk' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-blue-700" />
                )}
              </button>
            </div>
          </div>

          {/* ================= SUB-TAB 1: LÝ THUYẾT TRỌNG TÂM ================= */}
          {lessonTab === 'theory' && (
            <div className="space-y-5">
              {/* Lightweight Section Focus Filter inside Theory */}
              <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-semibold">
                {[
                  { id: 'all' as const, label: 'Tất cả lý thuyết' },
                  ...(currentLesson.calloutBlocks && currentLesson.calloutBlocks.length > 0
                    ? [
                        {
                          id: 'callouts' as const,
                          label: `Định nghĩa & Định lí (${currentLesson.calloutBlocks.length})`,
                        },
                      ]
                    : []),
                  { id: 'formulas' as const, label: `Công thức (${currentLesson.keyFormulas.length})` },
                  ...((currentLesson.referenceTables && currentLesson.referenceTables.length > 0) ||
                  (currentLesson.methodChecklists && currentLesson.methodChecklists.length > 0)
                    ? [{ id: 'tables' as const, label: 'Bảng & Dạng nhanh' }]
                    : []),
                  { id: 'theory' as const, label: 'Kiến thức & Ví dụ' },
                  ...(currentLesson.diagramType
                    ? [{ id: 'diagram' as const, label: 'Hình vẽ trực quan' }]
                    : []),
                  { id: 'tips' as const, label: 'Mẹo & Casio' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTheoryFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition cursor-pointer ${
                      theoryFilter === tab.id
                        ? 'bg-slate-900 text-white font-bold'
                        : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* 0. CALLOUT NOTES (ĐỊNH NGHĨA, ĐỊNH LÍ, TÍNH CHẤT, CHÚ Ý, CASIO) */}
              {(theoryFilter === 'all' || theoryFilter === 'callouts') &&
                currentLesson.calloutBlocks &&
                currentLesson.calloutBlocks.filter((b) => b.variant !== 'casio').length > 0 && (
                  <div className="space-y-3.5">
                    {currentLesson.calloutBlocks
                      .filter((b) => b.variant !== 'casio')
                      .map((block, bIdx) => (
                        <TheoryCalloutCard key={`callout-${bIdx}`} block={block} />
                      ))}
                  </div>
                )}

              {/* CASIO FX-580VN X CALLOUTS (Visible in All or Tips/Casio tab) */}
              {(theoryFilter === 'all' || theoryFilter === 'tips' || theoryFilter === 'callouts') &&
                currentLesson.calloutBlocks &&
                currentLesson.calloutBlocks.filter((b) => b.variant === 'casio').length > 0 && (
                  <div className="space-y-3.5">
                    {currentLesson.calloutBlocks
                      .filter((b) => b.variant === 'casio')
                      .map((block, bIdx) => (
                        <TheoryCalloutCard key={`casio-${bIdx}`} block={block} />
                      ))}
                  </div>
                )}

              {/* 1. KEY FORMULAS SECTION */}
              {(theoryFilter === 'all' || theoryFilter === 'formulas') &&
                currentLesson.keyFormulas.length > 0 && (
                  <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-blue-700 shrink-0" />
                        <h2 className="text-sm font-extrabold text-slate-900">
                          Công thức then chốt &amp; Định lý cốt lõi
                        </h2>
                      </div>
                      <span className="text-xs font-medium text-slate-500 tabular-nums">
                        {currentLesson.keyFormulas.length} công thức
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {currentLesson.keyFormulas.map((kf, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2.5 hover:border-blue-300 hover:bg-white transition"
                        >
                          <div className="text-xs font-extrabold text-slate-900">
                            {idx + 1}. <MathView text={kf.name} />
                          </div>
                          <div className="py-2.5 px-3 bg-white rounded-lg border border-slate-200/90 overflow-x-auto text-center max-w-full font-medium">
                            <MathView math={kf.formula} block />
                          </div>
                          <div className="text-[11px] text-slate-600 leading-relaxed flex items-start gap-1.5">
                            <span className="text-blue-700 font-bold shrink-0">Chú ý:</span>
                            <div className="min-w-0">
                              <MathView text={kf.note} />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* 1B. SPECIAL REFERENCE TABLES & RAPID METHOD CHECKLISTS */}
              {(theoryFilter === 'all' || theoryFilter === 'tables') &&
                currentLesson.referenceTables &&
                currentLesson.referenceTables.length > 0 && (
                  <div className="space-y-4">
                    {currentLesson.referenceTables.map((table) => (
                      <TheoryReferenceTableCard key={table.id} table={table} />
                    ))}
                  </div>
                )}

              {(theoryFilter === 'all' || theoryFilter === 'tables') &&
                currentLesson.methodChecklists &&
                currentLesson.methodChecklists.length > 0 && (
                  <div className="space-y-4">
                    {currentLesson.methodChecklists.map((checklist, cIdx) => (
                      <TheoryMethodChecklistCard key={`chk-${cIdx}`} checklist={checklist} />
                    ))}
                  </div>
                )}

              {/* 2. INTERACTIVE VISUAL DIAGRAM */}
              {(theoryFilter === 'all' || theoryFilter === 'diagram') &&
                currentLesson.diagramType && (
                  <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
                    <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                      <Compass className="w-4 h-4 text-indigo-700 shrink-0" />
                      <div>
                        <h2 className="text-sm font-extrabold text-slate-900">
                          Mô hình hình học &amp; Đồ thị tương tác trực quan
                        </h2>
                        <p className="text-[11px] text-slate-500">
                          Trực quan hóa đồ thị và hình học giúp nắm nhanh bản chất bài toán
                        </p>
                      </div>
                    </div>

                    <MathDiagram
                      type={currentLesson.diagramType}
                      title={`Hình vẽ mô phỏng trực quan: ${formatLessonShortTitle(currentLesson)}`}
                    />
                  </div>
                )}

              {/* 3. THEORY SECTIONS & WORKED EXAMPLES */}
              {(theoryFilter === 'all' || theoryFilter === 'theory') && (
                <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-6">
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                    <BookOpen className="w-4 h-4 text-blue-700 shrink-0" />
                    <h2 className="text-sm font-extrabold text-slate-900">
                      Chi tiết nội dung kiến thức &amp; Ví dụ minh họa
                    </h2>
                  </div>

                  <div className="space-y-6 divide-y divide-slate-100">
                    {currentLesson.theorySections.map((sec, secIdx) => (
                      <div key={secIdx} className="space-y-3.5 pt-5 first:pt-0">
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-950 leading-snug">
                          {sec.title}
                        </h3>

                        <div className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                          <MathView text={sec.content} />
                        </div>

                        {sec.bulletPoints && sec.bulletPoints.length > 0 && (
                          <ul className="space-y-1.5 pl-5 list-disc text-xs sm:text-sm text-slate-700">
                            {sec.bulletPoints.map((bp, bIdx) => (
                              <li key={bIdx} className="leading-relaxed">
                                <MathView text={bp} />
                              </li>
                            ))}
                          </ul>
                        )}

                        {sec.sampleExample && (
                          <div className="mt-3 p-4 sm:p-5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs sm:text-sm space-y-2.5">
                            <div className="font-extrabold text-amber-950 text-xs uppercase tracking-wide">
                              Ví dụ minh họa có lời giải chi tiết
                            </div>
                            <div className="text-slate-900 font-medium leading-relaxed">
                              <MathView text={sec.sampleExample.problem} />
                            </div>
                            <div className="pt-2.5 border-t border-amber-200/80 text-slate-800 whitespace-pre-line leading-relaxed text-xs">
                              <span className="font-bold text-amber-950 block mb-1">
                                Lời giải từng bước:
                              </span>
                              <MathView text={sec.sampleExample.solution} />
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. PRO TIPS & COMMON MISTAKES */}
              {(theoryFilter === 'all' || theoryFilter === 'tips') &&
                ((currentLesson.proTips && currentLesson.proTips.length > 0) ||
                  (currentLesson.commonMistakes && currentLesson.commonMistakes.length > 0)) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {currentLesson.proTips && currentLesson.proTips.length > 0 && (
                      <div className="bg-white rounded-2xl p-5 border border-indigo-200/90 space-y-3">
                        <div className="flex items-center gap-2 pb-2 border-b border-indigo-100">
                          <Lightbulb className="w-4 h-4 text-indigo-700 shrink-0" />
                          <h3 className="text-xs sm:text-sm font-extrabold text-indigo-950">
                            Mẹo giải nhanh &amp; Phương pháp hay
                          </h3>
                        </div>
                        <ul className="space-y-2 pl-4 text-xs text-slate-700 list-disc">
                          {currentLesson.proTips.map((tip, idx) => (
                            <li key={idx} className="leading-relaxed">
                              <MathView text={tip} />
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {currentLesson.commonMistakes && currentLesson.commonMistakes.length > 0 && (
                      <div className="bg-white rounded-2xl p-5 border border-rose-200/90 space-y-3">
                        <div className="flex items-center gap-2 pb-2 border-b border-rose-100">
                          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                          <h3 className="text-xs sm:text-sm font-extrabold text-rose-950">
                            Sai lầm thường gặp cần tránh
                          </h3>
                        </div>
                        <ul className="space-y-2 pl-4 text-xs text-slate-700 list-disc">
                          {currentLesson.commonMistakes.map((mistake, idx) => (
                            <li key={idx} className="leading-relaxed">
                              <MathView text={mistake} />
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

              {/* Smooth CTA to switch to Các dạng bài tập / Bài tập SGK */}
              {(currentLesson.sgkExercises.length > 0 || hasExerciseTypes) && (
                <div className="bg-blue-50/70 border border-blue-200/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-extrabold text-slate-900">
                      {typeof currentLesson.number === 'number'
                        ? `Đã nắm vững lý thuyết Bài ${currentLesson.number}?`
                        : `Đã nắm vững nội dung ${currentLesson.title}?`}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {hasExerciseTypes
                        ? `Xem ${currentLesson.exerciseTypes!.length} dạng bài tập kèm phương pháp giải hoặc thực hành ngay ${currentLesson.sgkExercises.length} bài tập SGK.`
                        : `Chuyển sang tab Bài tập SGK để thực hành ngay ${currentLesson.sgkExercises.length} bài tập chuẩn có gợi ý, lời giải chi tiết và hỗ trợ từ Trợ lý AI.`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {hasExerciseTypes && (
                      <button
                        type="button"
                        onClick={() => {
                          setLessonTab('types');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-blue-800 border border-blue-200 text-xs font-bold transition cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <ListChecks className="w-4 h-4 shrink-0" />
                        <span>Các dạng bài tập ({currentLesson.exerciseTypes!.length})</span>
                      </button>
                    )}
                    {currentLesson.sgkExercises.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setLessonTab('sgk');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <FileCheck2 className="w-4 h-4 shrink-0" />
                        <span>Làm Bài tập SGK ({currentLesson.sgkExercises.length})</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= SUB-TAB 2: CÁC DẠNG BÀI TẬP & PHƯƠNG PHÁP GIẢI ================= */}
          {lessonTab === 'types' && hasExerciseTypes && (
            <div className="space-y-5">
              {/* Quick Dạng Filter Bar */}
              <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setSelectedTypeId('all')}
                  className={`px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition cursor-pointer ${
                    selectedTypeId === 'all'
                      ? 'bg-slate-900 text-white font-bold'
                      : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  Tất cả ({currentLesson.exerciseTypes!.length} dạng)
                </button>
                {currentLesson.exerciseTypes!.map((et, idx) => (
                  <button
                    key={et.id}
                    type="button"
                    onClick={() => setSelectedTypeId(et.id)}
                    className={`px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition cursor-pointer ${
                      selectedTypeId === et.id
                        ? 'bg-slate-900 text-white font-bold'
                        : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300'
                    }`}
                  >
                    Dạng {idx + 1}
                  </button>
                ))}
              </div>

              {/* Render Filtered Exercise Types */}
              <div className="space-y-5">
                {currentLesson.exerciseTypes!
                  .filter((et) => selectedTypeId === 'all' || et.id === selectedTypeId)
                  .map((et) => (
                    <div
                      key={et.id}
                      className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-5"
                    >
                      {/* Type Title */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-950">
                          <MathView text={et.title} />
                        </h2>
                        <span className="text-xs font-semibold text-slate-500 tabular-nums shrink-0">
                          {et.examples.length} ví dụ minh họa
                        </span>
                      </div>

                      {/* Phương pháp giải */}
                      <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200/70 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-blue-950">
                          <Lightbulb className="w-4 h-4 text-blue-700 shrink-0" />
                          <span>Phương pháp giải</span>
                        </div>
                        <ul className="space-y-1.5 pl-5 list-disc text-xs sm:text-sm text-slate-800">
                          {et.method.map((step, sIdx) => (
                            <li key={sIdx} className="leading-relaxed">
                              <MathView text={step} />
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Worked Examples */}
                      <div className="space-y-4">
                        {et.examples.map((ex, exIdx) => {
                          const exKey = `type-${et.id}-ex-${exIdx}`;
                          const isSolOpen = !!expandedSolutions[exKey];
                          const isDiagOpen = !!expandedDiagrams[exKey];

                          return (
                            <div
                              key={exKey}
                              className="p-4 sm:p-5 rounded-xl border border-slate-200 bg-slate-50/40 hover:bg-white transition space-y-3"
                            >
                              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                                <div className="flex items-center gap-2 text-xs">
                                  <span className="font-extrabold text-blue-800">{ex.title}</span>
                                  <span className="text-slate-300" aria-hidden="true">·</span>
                                  <span className="text-slate-500 font-medium truncate max-w-[260px] sm:max-w-md">
                                    <MathView text={et.title} />
                                  </span>
                                </div>

                                {onAskAi && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleAskExerciseAi(`${ex.title} (${et.title})`, ex.problem)
                                    }
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-blue-700 text-white text-[11px] font-bold transition cursor-pointer shrink-0 whitespace-nowrap"
                                  >
                                    <Bot className="w-3.5 h-3.5 shrink-0" />
                                    <span>Hỏi Trợ lý AI</span>
                                  </button>
                                )}
                              </div>

                              <div className="text-xs sm:text-sm text-slate-800 font-medium leading-relaxed whitespace-pre-line overflow-x-auto">
                                <MathView text={ex.problem} />
                              </div>

                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                {ex.diagramType && (
                                  <button
                                    type="button"
                                    onClick={() => toggleDiagram(exKey)}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                                      isDiagOpen
                                        ? 'bg-indigo-100 text-indigo-950 border border-indigo-300'
                                        : 'bg-white text-indigo-800 hover:bg-indigo-50 border border-slate-200'
                                    }`}
                                  >
                                    <Compass className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                    <span>{isDiagOpen ? 'Ẩn hình minh họa' : 'Xem hình minh họa'}</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => toggleSolution(exKey)}
                                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                                    isSolOpen
                                      ? 'bg-blue-700 text-white shadow-xs'
                                      : 'bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200/80'
                                  }`}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>{isSolOpen ? 'Thu gọn lời giải' : 'Xem lời giải chi tiết'}</span>
                                </button>
                              </div>

                              {isDiagOpen && ex.diagramType && (
                                <div className="pt-2">
                                  <MathDiagram
                                    type={ex.diagramType}
                                    title={`Hình vẽ minh họa: ${ex.title}`}
                                  />
                                </div>
                              )}

                              {isSolOpen && (
                                <div className="p-4 sm:p-5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm text-slate-800 space-y-2.5 overflow-x-auto">
                                  <div className="font-bold text-slate-900 flex items-center gap-1.5 pb-2 border-b border-slate-100">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                    <span>Lời giải chi tiết</span>
                                  </div>
                                  <div className="whitespace-pre-line leading-relaxed">
                                    <MathView text={ex.solution} />
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* ================= SUB-TAB 3: BÀI TẬP SGK ================= */}
          {lessonTab === 'sgk' && (
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Hệ thống Bài tập SGK · Bài {currentLesson.number}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Xem gợi ý phương pháp, lời giải chi tiết hoặc bấm &ldquo;Hỏi Trợ lý AI&rdquo; để được giải đáp trực tiếp ngay bên góc màn hình.
                  </p>
                </div>

                <span className="text-xs font-semibold text-slate-500 tabular-nums shrink-0">
                  {currentLesson.sgkExercises.length} bài tập
                </span>
              </div>

              {currentLesson.sgkExercises.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Bài học này chưa có bài tập SGK đính kèm. Bạn có thể chuyển sang phần Tự luyện để thực hành câu hỏi trắc nghiệm.
                </div>
              ) : (
                <div className="space-y-4">
                  {currentLesson.sgkExercises.map((ex, exIdx) => {
                    const exKey = `lesson-${currentLesson.id}-${ex.number}-${exIdx}`;
                    const isSolOpen = expandedSolutions[exKey];
                    const isHintOpen = expandedHints[exKey];
                    const isDiagOpen = expandedDiagrams[exKey];
                    const diffInfo = difficultyMeta[ex.difficulty] || difficultyMeta.TH;
                    const diagType = ex.diagramType || currentLesson.diagramType;
                    const simState = similarStates[exKey] || DEFAULT_SIMILAR_CARD_STATE;

                    return (
                      <div key={exKey} className="space-y-2.5">
                        <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/40 hover:bg-white hover:border-slate-300 transition space-y-3.5">
                          {/* Clean Exercise Metadata Line */}
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-extrabold text-blue-800">{ex.number}</span>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span className="font-medium text-slate-600">
                                Bài {currentLesson.number}
                              </span>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span className={`font-bold ${diffInfo.textClass}`}>
                                {diffInfo.label}
                              </span>
                            </div>

                            {onAskAi && (
                              <button
                                type="button"
                                onClick={() => handleAskExerciseAi(ex.number, ex.question)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-blue-700 text-white text-[11px] font-bold transition cursor-pointer shrink-0 whitespace-nowrap"
                                title="Mở Trợ lý AI ở góc dưới bên phải để hỏi bài này"
                              >
                                <Bot className="w-3.5 h-3.5 shrink-0" />
                                <span>Hỏi Trợ lý AI</span>
                              </button>
                            )}
                          </div>

                          {/* Problem Statement */}
                          <div className="text-xs sm:text-sm text-slate-800 font-medium leading-relaxed overflow-x-auto whitespace-pre-line">
                            <MathView text={ex.question} />
                          </div>

                          {/* Action Buttons: Hint, Diagram, Solution, Create Similar + Level Quick Select */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <div className="flex flex-wrap items-center gap-2">
                              {ex.hint && (
                                <button
                                  type="button"
                                  onClick={() => toggleHint(exKey)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                                    isHintOpen
                                      ? 'bg-amber-100 text-amber-950 border border-amber-300'
                                      : 'bg-white text-amber-800 hover:bg-amber-50 border border-slate-200'
                                  }`}
                                >
                                  <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                  <span>{isHintOpen ? 'Ẩn gợi ý' : 'Gợi ý phương pháp'}</span>
                                </button>
                              )}

                              {diagType && (
                                <button
                                  type="button"
                                  onClick={() => toggleDiagram(exKey)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                                    isDiagOpen
                                      ? 'bg-indigo-100 text-indigo-950 border border-indigo-300'
                                      : 'bg-white text-indigo-800 hover:bg-indigo-50 border border-slate-200'
                                  }`}
                                >
                                  <Compass className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                  <span>{isDiagOpen ? 'Ẩn hình minh họa' : 'Xem hình minh họa'}</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => toggleSolution(exKey)}
                                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                                  isSolOpen
                                    ? 'bg-blue-700 text-white shadow-xs'
                                    : 'bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200/80'
                                }`}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span>{isSolOpen ? 'Thu gọn lời giải' : 'Xem lời giải chi tiết'}</span>
                              </button>

                              {/* Create Similar Exercise Button + Quick Level Selector */}
                              <div className="inline-flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={simState.isLoading}
                                  onClick={() =>
                                    handleGenerateSimilarExercise(exKey, {
                                      exerciseNumber: ex.number,
                                      question: ex.question,
                                      difficulty: ex.difficulty,
                                    })
                                  }
                                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                                    simState.isOpen
                                      ? 'bg-indigo-700 text-white shadow-xs'
                                      : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100 border border-indigo-200/80'
                                  } disabled:opacity-70`}
                                >
                                  {simState.isLoading ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                                  ) : (
                                    <Wand2 className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                  <span>
                                    {simState.isLoading
                                      ? 'Đang tạo bài...'
                                      : simState.variants.length > 0 && simState.isOpen
                                        ? 'Thu gọn bài tương tự'
                                        : 'Tạo bài tương tự'}
                                  </span>
                                </button>

                                <div
                                  className="inline-flex items-center rounded-xl bg-white border border-slate-200 p-0.5 text-[11px] font-semibold"
                                  role="group"
                                  aria-label="Chọn nhanh mức độ bài tương tự"
                                >
                                  <button
                                    type="button"
                                    disabled={simState.isLoading}
                                    onClick={() => handleSetSimilarLevelMode(exKey, 'same')}
                                    className={`px-2 py-1 rounded-lg transition cursor-pointer ${
                                      simState.levelMode === 'same'
                                        ? 'bg-indigo-600 text-white font-bold'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                  >
                                    Cùng mức độ
                                  </button>
                                  <button
                                    type="button"
                                    disabled={simState.isLoading}
                                    onClick={() => handleSetSimilarLevelMode(exKey, 'harder')}
                                    className={`px-2 py-1 rounded-lg transition cursor-pointer ${
                                      simState.levelMode === 'harder'
                                        ? 'bg-amber-600 text-white font-bold'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                  >
                                    Nâng cao hơn
                                  </button>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => onGoToPractice(currentChapter.id)}
                              className="text-[11px] font-semibold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>Luyện thêm trắc nghiệm</span>
                            </button>
                          </div>

                          {/* Collapsible Diagram */}
                          {isDiagOpen && diagType && (
                            <div className="pt-2">
                              <MathDiagram
                                type={diagType}
                                exerciseNumber={ex.number}
                                questionText={ex.question}
                                title={`Hình vẽ minh họa: ${ex.number}`}
                              />
                            </div>
                          )}

                          {/* Collapsible Hint */}
                          {isHintOpen && ex.hint && (
                            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
                              <div className="font-bold flex items-center gap-1">
                                <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                                <span>Gợi ý hướng tư duy:</span>
                              </div>
                              <MathView text={ex.hint} />
                            </div>
                          )}

                          {/* Collapsible Solution */}
                          {isSolOpen && (
                            <div className="p-4 sm:p-5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm text-slate-800 space-y-3 overflow-x-auto">
                              <div className="font-bold text-slate-900 flex items-center gap-1.5 pb-2 border-b border-slate-100">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                <span>
                                  {activeBranding.isPersonalized
                                    ? `Lời giải chi tiết từng bước (${activeBranding.displayName}):`
                                    : 'Lời giải chi tiết từng bước:'}
                                </span>
                              </div>
                              {diagType && !isDiagOpen && (
                                <MathDiagram
                                  type={diagType}
                                  exerciseNumber={ex.number}
                                  questionText={ex.question}
                                  title={`Hình vẽ minh họa lời giải: ${ex.number}`}
                                  interactive={false}
                                  compact
                                />
                              )}
                              <div className="pt-1 whitespace-pre-line leading-relaxed">
                                <MathView text={ex.solution} />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Expandable AI Similar Exercise Panel right below the card */}
                        <SimilarExerciseBox
                          exerciseNumber={ex.number}
                          isOpen={simState.isOpen}
                          isLoading={simState.isLoading}
                          error={simState.error}
                          variants={simState.variants}
                          levelMode={simState.levelMode}
                          isSolutionOpen={simState.isSolutionOpen}
                          isHintOpen={simState.isHintOpen}
                          onChangeLevelMode={(mode) => handleSetSimilarLevelMode(exKey, mode)}
                          onToggleSolution={() =>
                            setSimilarStates((prev) => ({
                              ...prev,
                              [exKey]: {
                                ...(prev[exKey] || DEFAULT_SIMILAR_CARD_STATE),
                                isSolutionOpen: !(prev[exKey]?.isSolutionOpen),
                              },
                            }))
                          }
                          onToggleHint={() =>
                            setSimilarStates((prev) => ({
                              ...prev,
                              [exKey]: {
                                ...(prev[exKey] || DEFAULT_SIMILAR_CARD_STATE),
                                isHintOpen: !(prev[exKey]?.isHintOpen),
                              },
                            }))
                          }
                          onGenerateAnother={(overrideMode) =>
                            handleGenerateSimilarExercise(
                              exKey,
                              {
                                exerciseNumber: ex.number,
                                question: ex.question,
                                difficulty: ex.difficulty,
                              },
                              { forceNew: true, overrideMode }
                            )
                          }
                          onClose={() =>
                            setSimilarStates((prev) => ({
                              ...prev,
                              [exKey]: {
                                ...(prev[exKey] || DEFAULT_SIMILAR_CARD_STATE),
                                isOpen: false,
                              },
                            }))
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Bottom Next / Previous Lesson Navigation Bar */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center justify-between gap-4">
            {prevLesson ? (
              <button
                type="button"
                onClick={() => handleSelectLesson(prevLesson.chapter.id, prevLesson.lesson.id)}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 transition cursor-pointer text-left"
              >
                <ChevronLeft className="w-4 h-4 text-slate-500 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Bài trước
                  </span>
                  <span className="text-xs font-bold text-slate-900 truncate block max-w-[140px] sm:max-w-[220px]">
                    {typeof prevLesson.lesson.number === 'number'
                      ? `Bài ${prevLesson.lesson.number}: `
                      : ''}
                    {prevLesson.lesson.title}
                  </span>
                </div>
              </button>
            ) : (
              <div />
            )}

            {nextLesson ? (
              <button
                type="button"
                onClick={() => handleSelectLesson(nextLesson.chapter.id, nextLesson.lesson.id)}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white transition cursor-pointer text-right shadow-xs"
              >
                <div className="min-w-0">
                  <span className="text-[10px] uppercase font-bold text-blue-200 block">
                    Bài tiếp theo
                  </span>
                  <span className="text-xs font-bold text-white truncate block max-w-[140px] sm:max-w-[220px]">
                    {typeof nextLesson.lesson.number === 'number'
                      ? `Bài ${nextLesson.lesson.number}: `
                      : ''}
                    {nextLesson.lesson.title}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-white shrink-0" />
              </button>
            ) : (
              <div />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
