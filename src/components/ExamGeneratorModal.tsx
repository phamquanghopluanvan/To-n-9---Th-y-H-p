import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { TOAN_9_CHAPTERS } from '../data/toan9Curriculum';
import { useQuestionBank } from '../services/questionBankStore';
import { ExamConfig, StudentInfo } from '../types/math';
import { formatOnlineExamError, saveExamTemplateToCloud } from '../services/onlineExamService';
import { useAuth } from '../contexts/AuthContext';
import { SYSTEM_BRAND_NAME } from '../utils/branding';
import { formatChapterDisplayTitle, formatLessonDisplayTitle } from '../utils/lessonFormat';
import { ExamMatrixBuilderPanel } from './ExamMatrixBuilderPanel';
import { DraftStatusBar } from './DraftStatusBar';
import { useDraftGuard } from '../contexts/DraftGuardContext';
import {
  ChapterExamSubDraftData,
  DRAFT_STORAGE_KEYS,
  ExamDraftStorageData,
  readDraftFromStorage,
  removeDraftFromStorage,
  writeDraftToStorage,
} from '../utils/draftStorage';
import {
  Sparkles,
  Shuffle,
  ShieldAlert,
  Clock,
  Layers,
  PlayCircle,
  BookOpen,
  Minus,
  Plus,
  Zap,
  CheckCircle2,
  Printer,
  FileDown,
  FileText,
  Loader2,
  Radio,
  BookmarkPlus,
  Check,
  FileSpreadsheet,
  Grid2x2,
} from 'lucide-react';

interface ExamGeneratorModalProps {
  studentInfo: StudentInfo;
  onStartExam: (config: ExamConfig) => void;
  onOpenStudentModal: () => void;
  onCreateOnlineRoom?: (config: ExamConfig) => void;
  mode?: 'student' | 'teacher';
}

type PresetType = 'standard_45' | 'quick_15' | 'lesson_review' | 'end_term_90' | 'custom';

export const ExamGeneratorModal: React.FC<ExamGeneratorModalProps> = ({
  studentInfo,
  onStartExam,
  onOpenStudentModal,
  onCreateOnlineRoom,
  mode = 'teacher',
}) => {
  const { allQuestions, customQuestions } = useQuestionBank();
  const { getActiveBranding } = useAuth();
  const { setEditorDirty, clearEditorDirty } = useDraftGuard();
  const activeBranding = getActiveBranding(studentInfo.className);

  // Dynamic random exam code generator (e.g. 101, 102, 201, 305...)
  const generateRandomCode = () => {
    const prefixes = [1, 2, 3, 4];
    const p = prefixes[Math.floor(Math.random() * prefixes.length)];
    const num = Math.floor(1 + Math.random() * 24).toString().padStart(2, '0');
    return `${p}${num}`;
  };

  const [initialExamDraft] = useState<ExamDraftStorageData | null>(() =>
    mode === 'teacher'
      ? readDraftFromStorage<ExamDraftStorageData>(DRAFT_STORAGE_KEYS.EXAM)
      : null
  );
  const initialChapter = initialExamDraft?.chapterBuilder;

  const [builderMode, setBuilderMode] = useState<'bo_gd' | 'an_giang' | 'chapter'>(() =>
    mode === 'teacher' ? initialExamDraft?.builderMode ?? 'bo_gd' : 'chapter'
  );
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [templateSavedMsg, setTemplateSavedMsg] = useState<string | null>(null);
  const [selectedChapter, setSelectedChapter] = useState(
    () => initialChapter?.selectedChapter ?? 'all'
  );
  const [selectedLesson, setSelectedLesson] = useState(
    () => initialChapter?.selectedLesson ?? 'all'
  );
  const [activePreset, setActivePreset] = useState<PresetType>(
    () => initialChapter?.activePreset ?? 'standard_45'
  );
  const [quickDuration, setQuickDuration] = useState<number>(
    () => initialChapter?.quickDuration ?? 15
  );
  const [examTitle, setExamTitle] = useState(
    () => initialChapter?.examTitle ?? 'Đề kiểm tra đánh giá năng lực môn Toán 9'
  );
  const [examCode, setExamCode] = useState(
    () => initialChapter?.examCode ?? generateRandomCode()
  );

  // Questions configuration
  const [mcqCount, setMcqCount] = useState(() => initialChapter?.mcqCount ?? 8);
  const [mcqPoints, setMcqPoints] = useState(() => initialChapter?.mcqPoints ?? 0.25);

  const [tfCount, setTfCount] = useState(() => initialChapter?.tfCount ?? 4);
  const [tfPoints, setTfPoints] = useState(() => initialChapter?.tfPoints ?? 1.0);

  const [shortCount, setShortCount] = useState(() => initialChapter?.shortCount ?? 4);
  const [shortPoints, setShortPoints] = useState(() => initialChapter?.shortPoints ?? 0.5);

  const [essayCount, setEssayCount] = useState(() => initialChapter?.essayCount ?? 1);
  const [essayPoints, setEssayPoints] = useState(() => initialChapter?.essayPoints ?? 2.0);

  const [durationMinutes, setDurationMinutes] = useState(
    () => initialChapter?.durationMinutes ?? 45
  );
  const [maxViolations, setMaxViolations] = useState(
    () => initialChapter?.maxViolations ?? 3
  );
  const [shuffleQuestions, setShuffleQuestions] = useState(
    () => initialChapter?.shuffleQuestions ?? true
  );
  const [shuffleOptions, setShuffleOptions] = useState(
    () => initialChapter?.shuffleOptions ?? true
  );
  const [exportingMode, setExportingMode] = useState<
    'none' | 'pdf_paper' | 'pdf_with_key' | 'word_paper' | 'word_with_key'
  >('none');
  const [exportError, setExportError] = useState<string | null>(null);

  // Draft auto-save status & guard state (Teacher mode only)
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(
    () => initialExamDraft?.savedAt ?? null
  );
  const [isDirty, setIsDirty] = useState<boolean>(
    () => mode === 'teacher' && Boolean(initialExamDraft?.isDirty)
  );
  const [officialNotice, setOfficialNotice] = useState<string | null>(null);
  const [matrixResetSignal, setMatrixResetSignal] = useState(0);

  const chapterDraftPayload = useMemo<ChapterExamSubDraftData>(
    () => ({
      selectedChapter,
      selectedLesson,
      activePreset,
      quickDuration,
      examTitle,
      examCode,
      mcqCount,
      mcqPoints,
      tfCount,
      tfPoints,
      shortCount,
      shortPoints,
      essayCount,
      essayPoints,
      durationMinutes,
      maxViolations,
      shuffleQuestions,
      shuffleOptions,
    }),
    [
      selectedChapter,
      selectedLesson,
      activePreset,
      quickDuration,
      examTitle,
      examCode,
      mcqCount,
      mcqPoints,
      tfCount,
      tfPoints,
      shortCount,
      shortPoints,
      essayCount,
      essayPoints,
      durationMinutes,
      maxViolations,
      shuffleQuestions,
      shuffleOptions,
    ]
  );

  const serializedChapterDraft = useMemo(
    () => JSON.stringify(chapterDraftPayload),
    [chapterDraftPayload]
  );
  const prevSerializedChapterRef = useRef<string>(serializedChapterDraft);
  const suppressNextChapterSaveRef = useRef(false);
  const pendingChapterSaveRef = useRef<{
    payload: ChapterExamSubDraftData;
    savedAt: number;
  } | null>(null);

  useEffect(() => {
    if (mode !== 'teacher') return;
    setEditorDirty('exam', isDirty);
  }, [mode, isDirty, setEditorDirty]);

  useEffect(() => {
    return () => {
      if (mode === 'teacher') {
        clearEditorDirty('exam');
      }
    };
  }, [mode, clearEditorDirty]);

  // Auto-save Chapter builder changes into draft_exam_data
  useEffect(() => {
    if (mode !== 'teacher' || builderMode !== 'chapter') {
      prevSerializedChapterRef.current = serializedChapterDraft;
      return;
    }
    if (suppressNextChapterSaveRef.current) {
      suppressNextChapterSaveRef.current = false;
      prevSerializedChapterRef.current = serializedChapterDraft;
      return;
    }
    if (serializedChapterDraft === prevSerializedChapterRef.current) return;
    prevSerializedChapterRef.current = serializedChapterDraft;

    const now = Date.now();
    const snapshot = chapterDraftPayload;
    pendingChapterSaveRef.current = { payload: snapshot, savedAt: now };

    setOfficialNotice(null);
    setIsDirty(true);
    setLastSavedAt(now);

    const persistChapterDraft = () => {
      const existing =
        readDraftFromStorage<ExamDraftStorageData>(DRAFT_STORAGE_KEYS.EXAM) || {};
      writeDraftToStorage<ExamDraftStorageData>(DRAFT_STORAGE_KEYS.EXAM, {
        ...existing,
        builderMode: 'chapter',
        chapterBuilder: snapshot,
        savedAt: now,
        isDirty: true,
      });
    };

    const timer = window.setTimeout(() => {
      persistChapterDraft();
      pendingChapterSaveRef.current = null;
    }, 150);

    return () => {
      window.clearTimeout(timer);
      if (pendingChapterSaveRef.current) {
        const pending = pendingChapterSaveRef.current;
        const existing =
          readDraftFromStorage<ExamDraftStorageData>(DRAFT_STORAGE_KEYS.EXAM) || {};
        writeDraftToStorage<ExamDraftStorageData>(DRAFT_STORAGE_KEYS.EXAM, {
          ...existing,
          builderMode: 'chapter',
          chapterBuilder: pending.payload,
          savedAt: pending.savedAt,
          isDirty: true,
        });
        pendingChapterSaveRef.current = null;
      }
    };
  }, [mode, builderMode, serializedChapterDraft, chapterDraftPayload]);

  const handleSelectBuilderMode = (nextMode: 'bo_gd' | 'an_giang' | 'chapter') => {
    setBuilderMode(nextMode);
    if (mode === 'teacher') {
      const existing = readDraftFromStorage<ExamDraftStorageData>(DRAFT_STORAGE_KEYS.EXAM);
      if (existing) {
        writeDraftToStorage<ExamDraftStorageData>(DRAFT_STORAGE_KEYS.EXAM, {
          ...existing,
          builderMode: nextMode,
        });
      }
    }
  };

  const clearExamDraftState = useCallback(
    (notice?: string) => {
      pendingChapterSaveRef.current = null;
      removeDraftFromStorage(DRAFT_STORAGE_KEYS.EXAM);
      setIsDirty(false);
      setLastSavedAt(null);
      clearEditorDirty('exam');
      if (notice) {
        setOfficialNotice(notice);
      }
    },
    [clearEditorDirty]
  );

  const handleMatrixDraftSaved = useCallback((timestamp: number) => {
    setOfficialNotice(null);
    setLastSavedAt(timestamp);
    setIsDirty(true);
  }, []);

  const handleMatrixDraftCleared = useCallback(
    (notice?: string) => {
      clearExamDraftState(notice);
    },
    [clearExamDraftState]
  );

  const handleResetExamDraft = () => {
    pendingChapterSaveRef.current = null;
    suppressNextChapterSaveRef.current = true;
    removeDraftFromStorage(DRAFT_STORAGE_KEYS.EXAM);
    setSelectedChapter('all');
    setSelectedLesson('all');
    setActivePreset('standard_45');
    setQuickDuration(15);
    setExamTitle('Đề kiểm tra đánh giá năng lực môn Toán 9');
    setExamCode(generateRandomCode());
    setMcqCount(8);
    setMcqPoints(0.25);
    setTfCount(4);
    setTfPoints(1.0);
    setShortCount(4);
    setShortPoints(0.5);
    setEssayCount(1);
    setEssayPoints(2.0);
    setDurationMinutes(45);
    setMaxViolations(3);
    setShuffleQuestions(true);
    setShuffleOptions(true);
    setTemplateSavedMsg(null);
    setExportError(null);
    setOfficialNotice(null);
    setIsDirty(false);
    setLastSavedAt(null);
    clearEditorDirty('exam');
    setMatrixResetSignal((prev) => prev + 1);
  };

  const handleFinalizeExamOfficial = () => {
    clearExamDraftState('Đã lưu cấu hình đề kiểm tra chính thức và xóa bản nháp.');
  };

  const currentChapterObj = useMemo(
    () => TOAN_9_CHAPTERS.find((c) => c.id === selectedChapter),
    [selectedChapter]
  );

  const currentLessonObj = useMemo(() => {
    if (selectedLesson === 'all') return undefined;
    for (const chap of TOAN_9_CHAPTERS) {
      const found = chap.lessons.find((l) => l.id === selectedLesson);
      if (found) return found;
    }
    return undefined;
  }, [selectedLesson]);

  // Count available questions for the selected chapter/lesson
  const poolStats = useMemo(() => {
    if (selectedChapter === 'giua-hk1') {
      const reviewPool = allQuestions.filter((q) => q.examType === 'giua-hk1');
      return { total: reviewPool.length, exactLessonCount: reviewPool.length };
    }
    if (selectedChapter === 'cuoi-hk1') {
      const reviewPool = allQuestions.filter((q) => q.examType === 'cuoi-hk1');
      return { total: reviewPool.length, exactLessonCount: reviewPool.length };
    }
    if (selectedChapter === 'giua-hk2') {
      const reviewPool = allQuestions.filter((q) => q.examType === 'giua-hk2');
      return { total: reviewPool.length, exactLessonCount: reviewPool.length };
    }
    if (selectedChapter === 'cuoi-hk2') {
      const reviewPool = allQuestions.filter((q) => q.examType === 'cuoi-hk2');
      return { total: reviewPool.length, exactLessonCount: reviewPool.length };
    }
    if (selectedChapter === 'all' && selectedLesson === 'all') {
      return { total: allQuestions.length, exactLessonCount: allQuestions.length };
    }
    const chapQuestions =
      selectedChapter === 'all'
        ? allQuestions
        : allQuestions.filter((q) => q.chapterId === selectedChapter);
    if (selectedLesson === 'all') {
      return { total: chapQuestions.length, exactLessonCount: chapQuestions.length };
    }
    const exactLesson = chapQuestions.filter((q) => q.lessonId === selectedLesson);
    return { total: chapQuestions.length, exactLessonCount: exactLesson.length };
  }, [allQuestions, selectedChapter, selectedLesson]);

  // Calculate live total points
  const totalScore = (
    mcqCount * mcqPoints +
    tfCount * tfPoints +
    shortCount * shortPoints +
    essayCount * essayPoints
  ).toFixed(2);

  const handleChangeChapter = (chapterId: string) => {
    setSelectedChapter(chapterId);
    setSelectedLesson('all');
    if (chapterId === 'giua-hk1') {
      setExamTitle('Đề thi mẫu Ôn tập Giữa Học kì I môn Toán 9');
      return;
    }
    if (chapterId === 'cuoi-hk1') {
      setExamTitle('Đề thi mẫu Ôn tập Cuối Học kì I môn Toán 9');
      return;
    }
    if (chapterId === 'giua-hk2') {
      setExamTitle('Đề thi mẫu Ôn tập Giữa Học kì II môn Toán 9');
      return;
    }
    if (chapterId === 'cuoi-hk2') {
      setExamTitle('Đề thi mẫu Ôn tập Cuối Học kì II môn Toán 9');
      return;
    }
    if (chapterId !== 'all') {
      const chap = TOAN_9_CHAPTERS.find((c) => c.id === chapterId);
      if (chap && activePreset === 'lesson_review') {
        setExamTitle(`Kiểm tra ôn tập Chương ${chap.number}: ${chap.title}`);
      }
    }
  };

  const handleChangeLesson = (lessonId: string) => {
    setSelectedLesson(lessonId);
    if (lessonId === 'all') {
      if (currentChapterObj && activePreset === 'lesson_review') {
        setExamTitle(`Kiểm tra ôn tập ${formatChapterDisplayTitle(currentChapterObj)}`);
      }
      return;
    }

    // Automatically sync selectedChapter if user picks a lesson directly
    const parentChapter = TOAN_9_CHAPTERS.find((c) =>
      c.lessons.some((l) => l.id === lessonId)
    );
    const lesson = parentChapter?.lessons.find((l) => l.id === lessonId);
    if (parentChapter && parentChapter.id !== selectedChapter) {
      setSelectedChapter(parentChapter.id);
    }
    if (lesson) {
      setExamTitle(`Kiểm tra ôn tập ${formatLessonDisplayTitle(lesson)}`);
    }
  };

  // Adjust quick-test duration cleanly (5 to 60 minutes)
  const adjustQuickDuration = (newMinutes: number) => {
    const clamped = Math.max(5, Math.min(60, newMinutes));
    setQuickDuration(clamped);
    setActivePreset('quick_15');
    setDurationMinutes(clamped);
    setExamTitle(`Kiểm tra nhanh ${clamped} phút (Trắc nghiệm & Trả lời ngắn)`);
    setMcqCount(6);
    setMcqPoints(0.5);
    setTfCount(2);
    setTfPoints(2.0);
    setShortCount(2);
    setShortPoints(1.5);
    setEssayCount(0);
    setEssayPoints(0);
  };

  // Adjust general exam duration (1 to 180 minutes)
  const updateDurationMinutes = (val: number) => {
    const clamped = Math.max(1, Math.min(180, val));
    setDurationMinutes(clamped);
    if (activePreset === 'quick_15') {
      setQuickDuration(Math.min(60, Math.max(5, clamped)));
      setExamTitle(`Kiểm tra nhanh ${clamped} phút (Trắc nghiệm & Trả lời ngắn)`);
    }
  };

  const buildCurrentConfig = (): ExamConfig => ({
    title: examTitle.trim() || 'Bài kiểm tra Toán 9',
    chapterFilter: selectedChapter,
    lessonFilter: selectedLesson,
    lessonTitle: currentLessonObj
      ? formatLessonDisplayTitle(currentLessonObj)
      : undefined,
    mcqCount,
    mcqPoints,
    tfCount,
    tfPoints,
    shortCount,
    shortPoints,
    essayCount,
    essayPoints,
    durationMinutes,
    examCode: examCode.trim() || '101',
    maxViolations,
    shuffleQuestions,
    shuffleOptions,
    teacherBranding: activeBranding,
  });

  const handleStart = () => {
    if (!studentInfo.fullName || !studentInfo.className) {
      onOpenStudentModal();
      return;
    }
    onStartExam(buildCurrentConfig());
  };

  const handleExportExam = async (format: 'pdf' | 'word', includeAnswerKey: boolean) => {
    if (exportingMode !== 'none') return;
    const totalQ = mcqCount + tfCount + shortCount + essayCount;
    if (totalQ <= 0) {
      setExportError('Vui lòng chọn ít nhất 1 câu hỏi trước khi xuất file đề thi.');
      return;
    }
    setExportError(null);
    const mode =
      format === 'pdf'
        ? includeAnswerKey
          ? 'pdf_with_key'
          : 'pdf_paper'
        : includeAnswerKey
        ? 'word_with_key'
        : 'word_paper';
    setExportingMode(mode);
    try {
      const cfg = buildCurrentConfig();
      if (format === 'pdf') {
        await (await import('../services/pdfExportService')).exportExamPaperToPdf(cfg, { includeAnswerKey });
      } else {
        await (await import('../services/wordExportService')).exportExamPaperToWord(cfg, { includeAnswerKey });
      }
    } catch (err) {
      console.error(`Export exam ${format} failed:`, err);
      setExportError(
        format === 'pdf'
          ? 'Không thể xuất file đề PDF lúc này. Vui lòng thử lại.'
          : 'Không thể xuất file đề Word lúc này. Vui lòng thử lại.'
      );
    } finally {
      setExportingMode('none');
    }
  };

  // Quick Preset Handlers
  const applyPreset = (type: Exclude<PresetType, 'custom'>) => {
    setActivePreset(type);

    if (type === 'standard_45') {
      setExamTitle('Đề kiểm tra định kì 45 phút - Chuẩn Bộ GD&ĐT');
      setMcqCount(8);
      setMcqPoints(0.25);
      setTfCount(4);
      setTfPoints(1.0);
      setShortCount(4);
      setShortPoints(0.5);
      setEssayCount(1);
      setEssayPoints(2.0);
      setDurationMinutes(45);
    } else if (type === 'quick_15') {
      setExamTitle(`Kiểm tra nhanh ${quickDuration} phút (Trắc nghiệm & Trả lời ngắn)`);
      setMcqCount(6);
      setMcqPoints(0.5);
      setTfCount(2);
      setTfPoints(2.0);
      setShortCount(2);
      setShortPoints(1.5);
      setEssayCount(0);
      setEssayPoints(0);
      setDurationMinutes(quickDuration);
    } else if (type === 'lesson_review') {
      // Default to Chương IV - Bài 7 if currently set to "all", so teacher immediately sees lesson mode
      let targetLesson = currentLessonObj;
      if (selectedChapter === 'all' && selectedLesson === 'all') {
        const chap4 = TOAN_9_CHAPTERS.find((c) => c.id === 'chuong-4') || TOAN_9_CHAPTERS[0];
        const firstLesson = chap4.lessons[0];
        setSelectedChapter(chap4.id);
        setSelectedLesson(firstLesson.id);
        targetLesson = firstLesson;
      } else if (selectedLesson === 'all' && currentChapterObj && currentChapterObj.lessons.length > 0) {
        const firstLesson = currentChapterObj.lessons[0];
        setSelectedLesson(firstLesson.id);
        targetLesson = firstLesson;
      }
      setExamTitle(
        targetLesson
          ? `Kiểm tra ôn tập ${formatLessonDisplayTitle(targetLesson)}`
          : 'Kiểm tra ôn tập theo từng bài học'
      );
      setMcqCount(6);
      setMcqPoints(0.5);
      setTfCount(2);
      setTfPoints(1.5);
      setShortCount(2);
      setShortPoints(1.0);
      setEssayCount(1);
      setEssayPoints(2.0);
      setDurationMinutes(20);
    } else if (type === 'end_term_90') {
      setExamTitle('Đề thi khảo sát chất lượng Học kỳ Toán 9 (90 phút)');
      setMcqCount(12);
      setMcqPoints(0.25);
      setTfCount(4);
      setTfPoints(1.0);
      setShortCount(6);
      setShortPoints(0.35);
      setEssayCount(2);
      setEssayPoints(1.5);
      setDurationMinutes(90);
    }
  };

  return (
    <div
      className={`${
        mode === 'teacher' && builderMode !== 'chapter' ? 'max-w-6xl' : 'max-w-4xl'
      } mx-auto space-y-6`}
    >
      {/* Header */}
      <div className="bg-linear-to-r from-blue-800 via-indigo-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="max-w-2xl relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Chuẩn Bộ GD&amp;ĐT • Sở GD&amp;ĐT An Giang • Rút Đề Theo Bài</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Tùy Biến Đề Thi &amp; Kiểm Tra Đánh Giá Năng Lực
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-2 leading-relaxed">
            Thiết kế đề kiểm tra theo Ma trận &amp; Bản đặc tả chuẩn Bộ GD&amp;ĐT, mẫu 3 mức độ Sở GD&amp;ĐT An Giang
            hoặc rút đề nhanh theo từng bài học, hỗ trợ bù câu thiếu bằng AI và xuất trọn bộ Word/PDF.
          </p>
          <div className="mt-3 text-[11px] font-semibold text-blue-200">
            {activeBranding.isPersonalized
              ? `Đơn vị / Giáo viên biên soạn: ${activeBranding.displayName}${activeBranding.schoolName ? ` — ${activeBranding.schoolName}` : ''}`
              : `Nguồn đề chuẩn: ${SYSTEM_BRAND_NAME}`}
          </div>
        </div>
      </div>

      {/* Auto-save Draft Status Bar (Teacher mode only) */}
      {mode === 'teacher' && (
        <DraftStatusBar
          lastSavedAt={lastSavedAt}
          isDirty={isDirty}
          onResetDraft={handleResetExamDraft}
          onFinalizeOfficial={handleFinalizeExamOfficial}
          officialNotice={officialNotice}
        />
      )}

      {/* Mode Switcher (Teacher Workspace: 3 balanced horizontal cards) */}
      {mode === 'teacher' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-stretch">
          <button
            type="button"
            onClick={() => handleSelectBuilderMode('bo_gd')}
            className={`h-full flex flex-col justify-between p-4 sm:p-5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
              builderMode === 'bo_gd'
                ? 'border-blue-600 bg-blue-50/70 ring-3 ring-blue-500/15 shadow-sm'
                : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/80'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    builderMode === 'bo_gd'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Grid2x2 className="w-4.5 h-4.5" />
                </div>
                {builderMode === 'bo_gd' ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 shrink-0">
                    <CheckCircle2 className="w-4 h-4 text-blue-600" />
                    <span>Đang chọn</span>
                  </span>
                ) : (
                  <span className="w-4 h-4 rounded-full border-2 border-slate-300 shrink-0" />
                )}
              </div>
              <h2
                className={`mt-3 text-sm font-extrabold tracking-tight ${
                  builderMode === 'bo_gd' ? 'text-blue-950' : 'text-slate-900'
                }`}
              >
                Chuẩn Bộ GD &amp; ĐT
              </h2>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Khung 4 mức độ (NB · TH · VD · VDC) • Thang điểm 10
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectBuilderMode('an_giang')}
            className={`h-full flex flex-col justify-between p-4 sm:p-5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
              builderMode === 'an_giang'
                ? 'border-blue-600 bg-blue-50/70 ring-3 ring-blue-500/15 shadow-sm'
                : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/80'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    builderMode === 'an_giang'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <FileSpreadsheet className="w-4.5 h-4.5" />
                </div>
                {builderMode === 'an_giang' ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 shrink-0">
                    <CheckCircle2 className="w-4 h-4 text-blue-600" />
                    <span>Đang chọn</span>
                  </span>
                ) : (
                  <span className="w-4 h-4 rounded-full border-2 border-slate-300 shrink-0" />
                )}
              </div>
              <h2
                className={`mt-3 text-sm font-extrabold tracking-tight ${
                  builderMode === 'an_giang' ? 'text-blue-950' : 'text-slate-900'
                }`}
              >
                Sở GD &amp; ĐT An Giang
              </h2>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Khung 3 mức độ (Biết 40% · Hiểu 30% · VD 30%)
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectBuilderMode('chapter')}
            className={`h-full flex flex-col justify-between p-4 sm:p-5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
              builderMode === 'chapter'
                ? 'border-blue-600 bg-blue-50/70 ring-3 ring-blue-500/15 shadow-sm'
                : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/80'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    builderMode === 'chapter'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <BookOpen className="w-4.5 h-4.5" />
                </div>
                {builderMode === 'chapter' ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 shrink-0">
                    <CheckCircle2 className="w-4 h-4 text-blue-600" />
                    <span>Đang chọn</span>
                  </span>
                ) : (
                  <span className="w-4 h-4 rounded-full border-2 border-slate-300 shrink-0" />
                )}
              </div>
              <h2
                className={`mt-3 text-sm font-extrabold tracking-tight ${
                  builderMode === 'chapter' ? 'text-blue-950' : 'text-slate-900'
                }`}
              >
                Theo Chương / Bài học
              </h2>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Rút đề tự do theo từng bài học &amp; chuyên đề
              </p>
            </div>
          </button>
        </div>
      )}

      {/* Main Configuration Card */}
      {mode === 'teacher' && builderMode !== 'chapter' ? (
        <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-xs">
          <ExamMatrixBuilderPanel
            studentInfo={studentInfo}
            onStartExam={onStartExam}
            onOpenStudentModal={onOpenStudentModal}
            onCreateOnlineRoom={onCreateOnlineRoom}
            mode={mode}
            matrixStandard={builderMode}
            resetSignal={matrixResetSignal}
            onDraftSaved={handleMatrixDraftSaved}
            onDraftCleared={handleMatrixDraftCleared}
          />
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-7">
        {/* Presets */}
        <div className="space-y-3">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            Chọn mẫu đề kiểm tra nhanh theo cấu trúc Bộ GD&amp;ĐT
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Preset 1: Kiểm tra theo bài */}
            <button
              type="button"
              onClick={() => applyPreset('lesson_review')}
              className={`p-3.5 rounded-2xl border text-left transition cursor-pointer group ${
                activePreset === 'lesson_review'
                  ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-200'
                  : 'bg-slate-50 border-slate-200 hover:bg-emerald-50/50 hover:border-emerald-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Kiểm Tra Theo Bài</span>
                </span>
                {activePreset === 'lesson_review' && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                )}
              </div>
              <div className="text-[11px] text-slate-600 mt-1">
                Ôn tập sâu từng bài học (20 phút • 10.0đ)
              </div>
            </button>

            {/* Preset 2: Kiểm tra nhanh (15 phút - tùy chỉnh thời gian) */}
            <button
              type="button"
              onClick={() => applyPreset('quick_15')}
              className={`p-3.5 rounded-2xl border text-left transition cursor-pointer group ${
                activePreset === 'quick_15'
                  ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-200'
                  : 'bg-slate-50 border-slate-200 hover:bg-amber-50/50 hover:border-amber-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Kiểm Tra Nhanh ({quickDuration}p)</span>
                </span>
                {activePreset === 'quick_15' && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                )}
              </div>
              <div className="text-[11px] text-slate-600 mt-1">
                6 MCQ + 2 Đ/S + 2 TLN • Tăng/giảm giờ
              </div>
            </button>

            {/* Preset 3: Chuẩn Định Kì (45 phút) */}
            <button
              type="button"
              onClick={() => applyPreset('standard_45')}
              className={`p-3.5 rounded-2xl border text-left transition cursor-pointer group ${
                activePreset === 'standard_45'
                  ? 'bg-blue-50 border-blue-400 ring-2 ring-blue-200'
                  : 'bg-slate-50 border-slate-200 hover:bg-blue-50/50 hover:border-blue-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-blue-900">
                  Chuẩn Định Kì (45p)
                </span>
                {activePreset === 'standard_45' && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                )}
              </div>
              <div className="text-[11px] text-slate-600 mt-1">
                8 MCQ + 4 Đ/S + 4 TLN + 1 TL (10.0đ)
              </div>
            </button>

            {/* Preset 4: Khảo Sát Học Kỳ (90 phút) */}
            <button
              type="button"
              onClick={() => applyPreset('end_term_90')}
              className={`p-3.5 rounded-2xl border text-left transition cursor-pointer group ${
                activePreset === 'end_term_90'
                  ? 'bg-indigo-50 border-indigo-400 ring-2 ring-indigo-200'
                  : 'bg-slate-50 border-slate-200 hover:bg-indigo-50/50 hover:border-indigo-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-indigo-900">
                  Khảo Sát Học Kỳ (90p)
                </span>
                {activePreset === 'end_term_90' && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                )}
              </div>
              <div className="text-[11px] text-slate-600 mt-1">
                Toàn diện 4 phần nâng cao
              </div>
            </button>
          </div>

          {/* Dedicated Quick-Test Time Adjustment Bar when "Kiểm Tra Nhanh" is active */}
          {activePreset === 'quick_15' && (
            <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-300/80 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <span>Tùy chỉnh thời gian Kiểm tra nhanh (Dành cho Giáo viên)</span>
                </div>
                <p className="text-[11px] text-amber-900/80">
                  Tăng hoặc giảm linh hoạt thời lượng bài kiểm tra nhanh từ 5 đến 60 phút.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center bg-white rounded-xl border border-amber-300 p-1 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => adjustQuickDuration(quickDuration - 5)}
                    disabled={quickDuration <= 5}
                    className="px-2 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100 rounded-lg disabled:opacity-40 cursor-pointer"
                    title="Giảm 5 phút"
                  >
                    -5p
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustQuickDuration(quickDuration - 1)}
                    disabled={quickDuration <= 5}
                    className="p-1 text-amber-900 hover:bg-amber-100 rounded-lg disabled:opacity-40 cursor-pointer"
                    title="Giảm 1 phút"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 text-xs font-black text-amber-950 min-w-[68px] text-center">
                    {quickDuration} phút
                  </span>
                  <button
                    type="button"
                    onClick={() => adjustQuickDuration(quickDuration + 1)}
                    disabled={quickDuration >= 60}
                    className="p-1 text-amber-900 hover:bg-amber-100 rounded-lg disabled:opacity-40 cursor-pointer"
                    title="Tăng 1 phút"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustQuickDuration(quickDuration + 5)}
                    disabled={quickDuration >= 60}
                    className="px-2 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100 rounded-lg disabled:opacity-40 cursor-pointer"
                    title="Tăng 5 phút"
                  >
                    +5p
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  {[10, 15, 20, 25, 30].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => adjustQuickDuration(m)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                        quickDuration === m
                          ? 'bg-amber-600 text-white shadow-2xs'
                          : 'bg-white text-amber-900 border border-amber-200 hover:bg-amber-100'
                      }`}
                    >
                      {m}p
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Section 1: General Info — Chapter, Specific Lesson & Exam Code */}
        <div className="space-y-4 pt-4 border-t border-slate-100">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Chapter Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Phạm vi bài thi / Chương học
              </label>
              <select
                value={selectedChapter}
                onChange={(e) => handleChangeChapter(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white"
              >
                <option value="all">Toàn bộ chương trình Toán 9 (Tổng hợp)</option>
                <option value="giua-hk1">
                  Đề thi mẫu Ôn tập Giữa Học kì I ({allQuestions.filter((q) => q.examType === 'giua-hk1').length} câu)
                </option>
                <option value="cuoi-hk1">
                  Đề thi mẫu Ôn tập Cuối Học kì I ({allQuestions.filter((q) => q.examType === 'cuoi-hk1').length} câu)
                </option>
                <option value="giua-hk2">
                  Đề thi mẫu Ôn tập Giữa Học kì II ({allQuestions.filter((q) => q.examType === 'giua-hk2').length} câu)
                </option>
                <option value="cuoi-hk2">
                  Đề thi mẫu Ôn tập Cuối Học kì II ({allQuestions.filter((q) => q.examType === 'cuoi-hk2').length} câu)
                </option>
                {TOAN_9_CHAPTERS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.term === 'chuyende'
                      ? `${c.title} (${c.termLabel})`
                      : `Chương ${c.number}: ${c.title} (${c.termLabel})`}
                  </option>
                ))}
              </select>
            </div>

            {/* Lesson Selector (Ôn tập từng bài) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                <span>Chọn bài học cụ thể (Ôn tập từng bài)</span>
                {selectedLesson !== 'all' && (
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md normal-case">
                    Đang lọc theo bài
                  </span>
                )}
              </label>
              <select
                value={selectedLesson}
                onChange={(e) => handleChangeLesson(e.target.value)}
                className={`w-full px-3.5 py-2.5 text-xs font-medium rounded-xl focus:ring-2 focus:ring-blue-500 border ${
                  selectedLesson !== 'all'
                    ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950 font-semibold'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <option value="all">
                  {selectedChapter === 'all'
                    ? '-- Tất cả các bài (hoặc chọn nhanh 1 bài bên dưới) --'
                    : `Tất cả các bài trong ${
                        currentChapterObj?.term === 'chuyende'
                          ? currentChapterObj.title
                          : `Chương ${currentChapterObj?.number}`
                      }`}
                </option>
                {selectedChapter !== 'all' && currentChapterObj
                  ? currentChapterObj.lessons.map((lesson) => {
                      const count = allQuestions.filter(
                        (q) => q.chapterId === currentChapterObj.id && q.lessonId === lesson.id
                      ).length;
                      return (
                        <option key={lesson.id} value={lesson.id}>
                          {formatLessonDisplayTitle(lesson)}
                          {count > 0 ? ` (${count} câu chuyên biệt)` : ''}
                        </option>
                      );
                    })
                  : TOAN_9_CHAPTERS.map((chap) => (
                      <optgroup
                        key={chap.id}
                        label={formatChapterDisplayTitle(chap)}
                      >
                        {chap.lessons.map((lesson) => {
                          const count = allQuestions.filter(
                            (q) => q.chapterId === chap.id && q.lessonId === lesson.id
                          ).length;
                          return (
                            <option key={lesson.id} value={lesson.id}>
                              {formatLessonDisplayTitle(lesson)}
                              {count > 0 ? ` (${count} câu)` : ''}
                            </option>
                          );
                        })}
                      </optgroup>
                    ))}
              </select>
            </div>
          </div>

          {/* Availability Notice + Exam Title & Code */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Tiêu đề bài kiểm tra
              </label>
              <input
                type="text"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="Nhập tên bài kiểm tra..."
                className="w-full px-3.5 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Mã đề thi ngẫu nhiên
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={examCode}
                  onChange={(e) => setExamCode(e.target.value)}
                  maxLength={4}
                  className="w-full px-3.5 py-2.5 text-xs font-bold font-mono tracking-wider bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-blue-700"
                />
                <button
                  type="button"
                  onClick={() => setExamCode(generateRandomCode())}
                  className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl flex items-center gap-1.5 shrink-0 transition cursor-pointer"
                  title="Tạo mã đề ngẫu nhiên mới"
                >
                  <Shuffle className="w-3.5 h-3.5 text-blue-600" />
                  <span>Đổi mã</span>
                </button>
              </div>
            </div>
          </div>

          {selectedLesson !== 'all' && currentLessonObj && (
            <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-[11px] text-emerald-900 flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">
                Đang tạo đề ôn tập cho{' '}
                <strong>
                  Bài {currentLessonObj.number}: {currentLessonObj.title}
                </strong>
                .{' '}
                {poolStats.exactLessonCount > 0 ? (
                  <>
                    Có <strong>{poolStats.exactLessonCount} câu hỏi chuyên biệt</strong> cho bài này
                    (tự động ưu tiên chọn trước, bổ sung thêm từ cùng chương nếu cấu hình yêu cầu nhiều hơn).
                  </>
                ) : (
                  <>
                    Hệ thống sẽ rút câu hỏi trọng tâm thuộc{' '}
                    <strong>Chương {currentChapterObj?.number}</strong> để học sinh ôn tập bài này.
                  </>
                )}
              </span>
            </div>
          )}
        </div>

        {/* Section 2: Question Types & Points Matrix */}
        <div className="space-y-4 pt-4 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>Cấu hình số lượng câu hỏi &amp; Điểm số từng phần</span>
              <span className="text-[11px] font-medium normal-case text-slate-500 tabular-nums">
                ({poolStats.total} câu khả dụng{customQuestions.length > 0 ? `, gồm ${customQuestions.length} câu GV đã nạp` : ''})
              </span>
            </div>
            <div className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-extrabold">
              Tổng điểm dự kiến: {totalScore} đ
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Part I: MCQ */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  Phần I: Trắc nghiệm 4 lựa chọn
                </span>
                <span className="text-[11px] font-bold text-blue-600">
                  {(mcqCount * mcqPoints).toFixed(2)}đ
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">Số lượng câu</label>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    value={mcqCount}
                    onChange={(e) => setMcqCount(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">Điểm / câu</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={mcqPoints}
                    onChange={(e) => setMcqPoints(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Part II: True / False */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  Phần II: Đúng / Sai (4 ý a-b-c-d)
                </span>
                <span className="text-[11px] font-bold text-blue-600">
                  {(tfCount * tfPoints).toFixed(2)}đ
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">Số lượng câu</label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={tfCount}
                    onChange={(e) => setTfCount(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">Điểm / câu</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={tfPoints}
                    onChange={(e) => setTfPoints(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Part III: Short Answer */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  Phần III: Trả lời ngắn / Điền số
                </span>
                <span className="text-[11px] font-bold text-blue-600">
                  {(shortCount * shortPoints).toFixed(2)}đ
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">Số lượng câu</label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={shortCount}
                    onChange={(e) => setShortCount(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">Điểm / câu</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={shortPoints}
                    onChange={(e) => setShortPoints(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Part IV: Essay */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  Phần IV: Tự luận có barem
                </span>
                <span className="text-[11px] font-bold text-blue-600">
                  {(essayCount * essayPoints).toFixed(2)}đ
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">Số lượng câu</label>
                  <input
                    type="number"
                    min="0"
                    max="4"
                    value={essayCount}
                    onChange={(e) => setEssayCount(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">Điểm / câu</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={essayPoints}
                    onChange={(e) => setEssayPoints(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Anti-Cheat & Time Settings */}
        <div className="p-5 rounded-2xl bg-rose-50/60 border border-rose-200/80 space-y-4">
          <div className="flex items-center gap-2 text-rose-900 font-bold text-xs uppercase tracking-wide">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <span>Cơ Chế Giám Sát Chống Gian Lận &amp; Thời Gian Làm Bài</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Thời gian làm bài (Phút)
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateDurationMinutes(durationMinutes - 5)}
                  disabled={durationMinutes <= 5}
                  className="px-2 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg font-bold text-slate-700 disabled:opacity-40 cursor-pointer shrink-0"
                  title="Giảm 5 phút"
                >
                  -5
                </button>
                <div className="relative flex-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min="1"
                    max="180"
                    value={durationMinutes}
                    onChange={(e) =>
                      updateDurationMinutes(parseInt(e.target.value, 10) || 15)
                    }
                    className="w-full pl-8 pr-2 py-1.5 bg-white border border-slate-200 rounded-lg font-bold text-slate-800 text-center"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => updateDurationMinutes(durationMinutes + 5)}
                  disabled={durationMinutes >= 180}
                  className="px-2 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg font-bold text-slate-700 disabled:opacity-40 cursor-pointer shrink-0"
                  title="Tăng 5 phút"
                >
                  +5
                </button>
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                Tùy chỉnh tự do từ 1 đến 180 phút
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Số lần chuyển tab tối đa
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={maxViolations}
                onChange={(e) => setMaxViolations(Math.max(1, parseInt(e.target.value) || 3))}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-bold text-rose-600"
              />
              <span className="text-[10px] text-slate-500 block mt-0.5">
                Vượt quá sẽ tự động nộp &amp; khóa bài
              </span>
            </div>

            <div className="flex flex-col justify-center space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                />
                <span className="text-[11px] font-medium text-slate-700">
                  Xáo trộn thứ tự câu theo mã đề
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shuffleOptions}
                  onChange={(e) => setShuffleOptions(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                />
                <span className="text-[11px] font-medium text-slate-700">
                  Xáo trộn các phương án A, B, C, D
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Section 4: Printable PDF & Editable Word Export (Teacher Workspace only) */}
        {mode === 'teacher' && (
          <div className="p-5 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 space-y-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-indigo-950 font-bold text-xs uppercase tracking-wide">
                <Printer className="w-4 h-4 text-indigo-600" />
                <span>Xuất Đề Thi Ra PDF &amp; Word (.docx) — In Phát Lớp &amp; Tiện Chỉnh Sửa</span>
              </div>
              <p className="text-[11px] text-indigo-900/80 leading-relaxed">
                Xuất đề chuẩn khổ A4 theo đúng mã đề <strong>{examCode}</strong>, có sẵn khung ghi Họ tên – Lớp – SBD. Bản <strong>PDF</strong> dùng để in ngay sắc nét; bản <strong>Word (.docx)</strong> hỗ trợ công thức Toán chỉnh sửa trực tiếp trong Microsoft Word (phông Times New Roman 13pt).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => handleExportExam('pdf', false)}
                disabled={exportingMode !== 'none'}
                className="px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {exportingMode === 'pdf_paper' ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <FileDown className="w-4 h-4 shrink-0" />
                )}
                <span>{exportingMode === 'pdf_paper' ? 'Đang xuất...' : 'Xuất đề PDF'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleExportExam('pdf', true)}
                disabled={exportingMode !== 'none'}
                className="px-3.5 py-2.5 bg-white hover:bg-indigo-100 disabled:opacity-60 text-indigo-800 border border-indigo-300 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {exportingMode === 'pdf_with_key' ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Printer className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {exportingMode === 'pdf_with_key' ? 'Đang xuất...' : 'Đề + Đáp án (PDF)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleExportExam('word', false)}
                disabled={exportingMode !== 'none'}
                className="px-3.5 py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {exportingMode === 'word_paper' ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <FileText className="w-4 h-4 shrink-0" />
                )}
                <span>{exportingMode === 'word_paper' ? 'Đang xuất...' : 'Xuất đề Word (.docx)'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleExportExam('word', true)}
                disabled={exportingMode !== 'none'}
                className="px-3.5 py-2.5 bg-white hover:bg-sky-100 disabled:opacity-60 text-sky-800 border border-sky-300 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {exportingMode === 'word_with_key' ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <FileText className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {exportingMode === 'word_with_key' ? 'Đang xuất...' : 'Đề + Đáp án (Word)'}
                </span>
              </button>
            </div>

            {exportError && (
              <div className="text-xs text-rose-600 font-semibold">{exportError}</div>
            )}

            {/* Save Template & Create Online Exam Room */}
            <div className="pt-3 border-t border-indigo-200/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <button
                type="button"
                disabled={isSavingTemplate}
                onClick={async () => {
                  const totalQ = mcqCount + tfCount + shortCount + essayCount;
                  if (totalQ <= 0) {
                    setExportError('Vui lòng chọn ít nhất 1 câu hỏi trước khi lưu đề.');
                    return;
                  }
                  setExportError(null);
                  setIsSavingTemplate(true);
                  try {
                    await saveExamTemplateToCloud(buildCurrentConfig());
                    clearExamDraftState('Đã lưu đề vào Kho đề Online và xóa bản nháp.');
                    setTemplateSavedMsg('Đã lưu đề vào Kho đề Online của bạn!');
                    setTimeout(() => setTemplateSavedMsg(null), 3000);
                  } catch (err) {
                    setExportError(
                      formatOnlineExamError(err, 'Không thể lưu đề lúc này. Vui lòng thử lại.')
                    );
                  } finally {
                    setIsSavingTemplate(false);
                  }
                }}
                className="px-4 py-2.5 bg-white hover:bg-indigo-100 text-indigo-800 border border-indigo-300 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isSavingTemplate ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : templateSavedMsg ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <BookmarkPlus className="w-4 h-4" />
                )}
                <span>{templateSavedMsg || 'Lưu đề để mở phòng thi sau'}</span>
              </button>

              {onCreateOnlineRoom && (
                <button
                  type="button"
                  onClick={() => {
                    const cfg = buildCurrentConfig();
                    clearExamDraftState();
                    onCreateOnlineRoom(cfg);
                  }}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Radio className="w-4 h-4" />
                  <span>Tổ chức phòng thi Online từ đề này</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Start Button & Notice */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-500">
            {studentInfo.fullName ? (
              <span>
                Thí sinh: <strong className="text-slate-800">{studentInfo.fullName}</strong> • Lớp{' '}
                <strong className="text-slate-800">{studentInfo.className}</strong>
              </span>
            ) : (
              <span className="text-rose-600 font-semibold">
                Cần nhập họ tên &amp; lớp trước khi vào thi trực tuyến
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleStart}
            className="w-full sm:w-auto px-8 py-3.5 bg-linear-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white font-bold text-sm rounded-2xl shadow-lg hover:shadow-xl active:scale-98 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <PlayCircle className="w-5 h-5" />
            <span>BẮT ĐẦU VÀO PHÒNG THI</span>
          </button>
        </div>
        </div>
      )}
    </div>
  );
};
