import React, { useState, useMemo } from 'react';
import { TOAN_9_CHAPTERS } from '../data/toan9Curriculum';
import { Chapter, LessonTheory, Difficulty } from '../types/math';
import { formatChapterDisplayTitle, formatLessonDisplayTitle } from '../utils/lessonFormat';
import { MathView } from './MathView';
import { MathDiagram, DiagramType } from './MathDiagram';
import { CurriculumTreeSidebar } from './CurriculumTreeSidebar';
import { useAuth } from '../contexts/AuthContext';
import { StorageService } from '../services/storageService';
import {
  FileCheck2,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  Search,
  Filter,
  Sparkles,
  Compass,
  FolderTree,
  ChevronRight,
  Layers,
  BookOpen,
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

interface TextbookViewProps {
  initialChapterId?: string;
  studentClass?: string;
  onGoToPractice: (chapterId: string) => void;
}

export const TextbookView: React.FC<TextbookViewProps> = ({
  initialChapterId,
  studentClass,
  onGoToPractice,
}) => {
  const { getActiveBranding } = useAuth();
  const activeBranding = getActiveBranding(studentClass ?? StorageService.getStudentInfo().className);
  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    initialChapterId && initialChapterId !== 'all' ? initialChapterId : TOAN_9_CHAPTERS[0].id
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string | undefined>(
    TOAN_9_CHAPTERS[0].lessons[0].id
  );
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Sidebar mobile drawer state
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isCollapsedDesktop, setIsCollapsedDesktop] = useState(false);

  // Exercise expansion states
  const [expandedSolutions, setExpandedSolutions] = useState<Record<string, boolean>>({});
  const [expandedHints, setExpandedHints] = useState<Record<string, boolean>>({});
  const [expandedDiagrams, setExpandedDiagrams] = useState<Record<string, boolean>>({});
  const [similarStates, setSimilarStates] = useState<Record<string, SimilarCardState>>({});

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

  // Collect exercises according to tree selection
  const exercisesList = useMemo(() => {
    const list: Array<{
      chapterId: string;
      chapterNumber: number | string;
      chapterTitle: string;
      lessonId: string;
      lessonNumber: number | string;
      lessonTitle: string;
      diagramType?: DiagramType;
      number: string;
      question: string;
      hint?: string;
      solution: string;
      difficulty: Difficulty;
    }> = [];

    TOAN_9_CHAPTERS.forEach((chap) => {
      // If a specific chapter is selected, filter
      if (selectedChapterId !== 'all' && chap.id !== selectedChapterId) {
        return;
      }

      chap.lessons.forEach((les) => {
        // If a specific lesson is selected, filter
        if (selectedLessonId && les.id !== selectedLessonId) {
          return;
        }

        les.sgkExercises.forEach((ex) => {
          list.push({
            chapterId: chap.id,
            chapterNumber: chap.number,
            chapterTitle: chap.title,
            lessonId: les.id,
            lessonNumber: les.number,
            lessonTitle: les.title,
            diagramType: ex.diagramType || les.diagramType,
            number: ex.number,
            question: ex.question,
            hint: ex.hint,
            solution: ex.solution,
            difficulty: ex.difficulty,
          });
        });
      });
    });

    return list;
  }, [selectedChapterId, selectedLessonId]);

  // Apply search query and difficulty filter
  const filteredExercises = useMemo(() => {
    return exercisesList.filter((item) => {
      const matchDiff =
        selectedDifficulty === 'all' || item.difficulty === selectedDifficulty;

      const q = searchQuery.toLowerCase().trim();
      if (!q) return matchDiff;

      const matchText =
        item.number.toLowerCase().includes(q) ||
        item.question.toLowerCase().includes(q) ||
        item.solution.toLowerCase().includes(q) ||
        item.lessonTitle.toLowerCase().includes(q);

      return matchDiff && matchText;
    });
  }, [exercisesList, selectedDifficulty, searchQuery]);

  const handleSelectLesson = (chapterId: string, lessonId: string) => {
    setSelectedChapterId(chapterId);
    setSelectedLessonId(lessonId);
    window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  const handleSelectChapter = (chapterId: string) => {
    setSelectedChapterId(chapterId);
    // When a chapter is clicked, select its first lesson
    const chap = TOAN_9_CHAPTERS.find((c) => c.id === chapterId);
    if (chap && chap.lessons.length > 0) {
      setSelectedLessonId(chap.lessons[0].id);
    }
  };

  const handleViewAllInChapter = () => {
    setSelectedLessonId(undefined);
  };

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
      lessonTitle: string;
      chapterTitle: string;
      difficulty: Difficulty;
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
        lessonTitle: payload.lessonTitle,
        chapterTitle: payload.chapterTitle,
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

  const difficultyLabels: Record<string, { label: string; color: string }> = {
    NB: { label: 'Nhận biết', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
    TH: { label: 'Thông hiểu', color: 'bg-blue-100 text-blue-800 border-blue-200' },
    VD: { label: 'Vận dụng', color: 'bg-amber-100 text-amber-800 border-amber-200' },
    VDC: { label: 'Vận dụng cao', color: 'bg-rose-100 text-rose-800 border-rose-200' },
  };

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      {/* Hero Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 mb-2">
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Toán 9 • Kho Lời Giải SGK &amp; SBT Chi Tiết</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Hệ Thống Bài Tập Sách Giáo Khoa Theo Cây Mục Lục
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
            Học sinh có thể chọn từng Chương hoặc từng Bài học cụ thể tại menu cây thư mục bên trái.
            Tất cả các bài tập quan trọng đều được biên soạn lời giải chuẩn mực từng bước, đi kèm
            gợi ý phương pháp tư duy và hình vẽ trực quan tương tác.
          </p>
        </div>
      </div>

      {/* Mobile Drawer Trigger Bar */}
      <div className="lg:hidden flex items-center justify-between p-3.5 bg-white rounded-2xl border border-slate-200 shadow-xs">
        <button
          onClick={() => setIsMobileDrawerOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition"
        >
          <FolderTree className="w-4 h-4" />
          <span>Mở Cây Mục Lục (Chương & Bài)</span>
        </button>

        <div className="text-right min-w-0 pl-2">
          <span className="text-[10px] uppercase font-bold text-slate-400 block truncate">
            Đang lọc:
          </span>
          <span className="text-xs font-extrabold text-blue-900 block truncate max-w-[180px]">
            {currentLesson
              ? formatLessonDisplayTitle(currentLesson)
              : currentChapter.term === 'chuyende'
                ? currentChapter.title
                : `Toàn bộ Chương ${currentChapter.number}`}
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
          mode="textbook"
        />

        {/* Right Exercises Column */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Active Navigation & Filters Bar */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
            {/* Breadcrumb */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 text-xs">
              <div className="flex flex-wrap items-center gap-1.5 font-medium text-slate-500">
                <span className="text-slate-400">Toán 9</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                <span className="text-blue-900 font-bold">
                  {formatChapterDisplayTitle(currentChapter)}
                </span>
                {currentLesson && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
                    <span className="text-blue-700 font-extrabold bg-blue-50 px-2 py-0.5 rounded-md">
                      {formatLessonDisplayTitle(currentLesson)}
                    </span>
                  </>
                )}
              </div>

              {/* View all in chapter option */}
              {selectedLessonId && (
                <button
                  onClick={handleViewAllInChapter}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition cursor-pointer"
                >
                  Xem toàn bộ bài tập{' '}
                  {currentChapter.term === 'chuyende'
                    ? currentChapter.title
                    : `Chương ${currentChapter.number}`}{' '}
                  →
                </button>
              )}
            </div>

            {/* Controls: Search & Difficulty Filter */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-3">
              {/* Difficulty filter buttons */}
              <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 text-xs font-semibold">
                <span className="text-slate-400 text-[11px] font-bold mr-1 shrink-0 flex items-center gap-1">
                  <Filter className="w-3.5 h-3.5" />
                  Mức độ:
                </span>
                {[
                  { id: 'all', label: 'Tất cả' },
                  { id: 'NB', label: 'Nhận biết' },
                  { id: 'TH', label: 'Thông hiểu' },
                  { id: 'VD', label: 'Vận dụng' },
                  { id: 'VDC', label: 'VDC' },
                ].map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setSelectedDifficulty(d.id)}
                    className={`px-3 py-1.5 rounded-xl transition cursor-pointer whitespace-nowrap ${
                      selectedDifficulty === d.id
                        ? 'bg-blue-600 text-white font-bold shadow-2xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              {/* Search box */}
              <div className="relative w-full md:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm số bài (Bài 1.1, 3.5...)"
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Exercise Items List */}
          <div className="space-y-4">
            {filteredExercises.map((ex, idx) => {
              const key = `${ex.chapterId}-${ex.lessonId}-${ex.number}-${idx}`;
              const isSolOpen = expandedSolutions[key];
              const isHintOpen = expandedHints[key];
              const isDiagOpen = expandedDiagrams[key];
              const diffMeta = difficultyLabels[ex.difficulty] || difficultyLabels.TH;
              const simState = similarStates[key] || DEFAULT_SIMILAR_CARD_STATE;
              const lessonLabel =
                typeof ex.lessonNumber === 'number'
                  ? `Bài ${ex.lessonNumber}: ${ex.lessonTitle}`
                  : ex.lessonTitle;

              return (
                <div key={key} className="space-y-2.5">
                  <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs hover:border-slate-300 transition space-y-4 overflow-hidden">
                    {/* Header of Exercise */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-extrabold text-xs sm:text-sm text-blue-900 bg-blue-50 border border-blue-200/80 px-2.5 py-1 rounded-xl shrink-0">
                          {ex.number}
                        </span>
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-slate-800 block truncate">
                            {lessonLabel}
                          </span>
                          <span className="text-[10px] text-slate-400 font-semibold block truncate">
                            {ex.chapterNumber === 'TH'
                              ? ex.chapterTitle
                              : `Chương ${ex.chapterNumber}: ${ex.chapterTitle}`}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-md border shrink-0 ${diffMeta.color}`}
                      >
                        {diffMeta.label}
                      </span>
                    </div>

                    {/* Problem Question Statement */}
                    <div className="text-xs sm:text-sm text-slate-800 leading-relaxed font-medium whitespace-pre-line max-w-full overflow-x-auto">
                      <MathView text={ex.question} />
                    </div>

                    {/* Actions: Hint, Diagram, Solution, Similar Exercise & Practice link */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {ex.hint && (
                          <button
                            onClick={() => toggleHint(key)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                              isHintOpen
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200/60'
                            }`}
                          >
                            <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                            <span>{isHintOpen ? 'Ẩn gợi ý' : 'Gợi ý phương pháp'}</span>
                          </button>
                        )}

                        {ex.diagramType && (
                          <button
                            onClick={() => toggleDiagram(key)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                              isDiagOpen
                                ? 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                                : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/60'
                            }`}
                          >
                            <Compass className="w-3.5 h-3.5 text-indigo-600" />
                            <span>{isDiagOpen ? 'Ẩn hình minh họa' : 'Xem hình minh họa'}</span>
                          </button>
                        )}

                        <button
                          onClick={() => toggleSolution(key)}
                          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                            isSolOpen
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200/60'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isSolOpen ? 'Thu gọn lời giải' : 'Xem lời giải chi tiết'}</span>
                        </button>

                        <div className="inline-flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={simState.isLoading}
                            onClick={() =>
                              handleGenerateSimilarExercise(key, {
                                exerciseNumber: ex.number,
                                question: ex.question,
                                lessonTitle: lessonLabel,
                                chapterTitle: `Chương ${ex.chapterNumber}: ${ex.chapterTitle}`,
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
                              onClick={() => handleSetSimilarLevelMode(key, 'same')}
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
                              onClick={() => handleSetSimilarLevelMode(key, 'harder')}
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
                        onClick={() => onGoToPractice(ex.chapterId)}
                        className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-blue-600 transition cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3 text-blue-500" />
                        <span>Luyện tập thêm câu tương tự</span>
                      </button>
                    </div>

                    {/* Collapsible Diagram Component */}
                    {isDiagOpen && ex.diagramType && (
                      <div className="pt-2 animate-in fade-in duration-200">
                        <MathDiagram
                          type={ex.diagramType}
                          exerciseNumber={ex.number}
                          questionText={ex.question}
                          title={`Hình vẽ minh họa cho ${ex.number}`}
                        />
                      </div>
                    )}

                    {/* Collapsible Hint */}
                    {isHintOpen && ex.hint && (
                      <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200/90 text-xs text-amber-900 animate-in fade-in duration-200 space-y-1">
                        <div className="font-bold flex items-center gap-1">
                          <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                          <span>Gợi ý hướng tư duy:</span>
                        </div>
                        <MathView text={ex.hint} />
                      </div>
                    )}

                    {/* Collapsible Detailed Solution */}
                    {isSolOpen && (
                      <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-800 space-y-3 animate-in fade-in duration-200 overflow-x-auto">
                        <div className="font-bold text-blue-900 flex items-center gap-1.5 pb-2 border-b border-slate-200">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>
                            {activeBranding.isPersonalized
                              ? `Lời giải chi tiết từng bước (${activeBranding.displayName}):`
                              : 'Lời giải chi tiết từng bước:'}
                          </span>
                        </div>
                        {ex.diagramType && !isDiagOpen && (
                          <MathDiagram
                            type={ex.diagramType}
                            exerciseNumber={ex.number}
                            questionText={ex.question}
                            title={`Hình vẽ minh họa lời giải ${ex.number}`}
                            interactive={false}
                            compact
                          />
                        )}
                        <div className="pt-1 whitespace-pre-line leading-relaxed font-normal">
                          <MathView text={ex.solution} />
                        </div>
                      </div>
                    )}
                  </div>

                  <SimilarExerciseBox
                    exerciseNumber={ex.number}
                    isOpen={simState.isOpen}
                    isLoading={simState.isLoading}
                    error={simState.error}
                    variants={simState.variants}
                    levelMode={simState.levelMode}
                    isSolutionOpen={simState.isSolutionOpen}
                    isHintOpen={simState.isHintOpen}
                    onChangeLevelMode={(mode) => handleSetSimilarLevelMode(key, mode)}
                    onToggleSolution={() =>
                      setSimilarStates((prev) => ({
                        ...prev,
                        [key]: {
                          ...(prev[key] || DEFAULT_SIMILAR_CARD_STATE),
                          isSolutionOpen: !(prev[key]?.isSolutionOpen),
                        },
                      }))
                    }
                    onToggleHint={() =>
                      setSimilarStates((prev) => ({
                        ...prev,
                        [key]: {
                          ...(prev[key] || DEFAULT_SIMILAR_CARD_STATE),
                          isHintOpen: !(prev[key]?.isHintOpen),
                        },
                      }))
                    }
                    onGenerateAnother={(overrideMode) =>
                      handleGenerateSimilarExercise(
                        key,
                        {
                          exerciseNumber: ex.number,
                          question: ex.question,
                          lessonTitle: lessonLabel,
                          chapterTitle:
                            ex.chapterNumber === 'TH'
                              ? ex.chapterTitle
                              : `Chương ${ex.chapterNumber}: ${ex.chapterTitle}`,
                          difficulty: ex.difficulty,
                        },
                        { forceNew: true, overrideMode }
                      )
                    }
                    onClose={() =>
                      setSimilarStates((prev) => ({
                        ...prev,
                        [key]: {
                          ...(prev[key] || DEFAULT_SIMILAR_CARD_STATE),
                          isOpen: false,
                        },
                      }))
                    }
                  />
                </div>
              );
            })}

            {filteredExercises.length === 0 && (
              <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-500 text-xs space-y-2">
                <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
                <p>Không tìm thấy bài tập nào khớp với tiêu chí tìm kiếm.</p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedDifficulty('all');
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
