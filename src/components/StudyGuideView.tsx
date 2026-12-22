import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ClipboardList,
  Download,
  FileText,
  RefreshCw,
  BookOpen,
  Eye,
  EyeOff,
  Check,
  Printer,
  AlertCircle,
  Plus,
  Trash2,
  Globe,
} from 'lucide-react';
import { TOAN_9_CHAPTERS } from '../data/toan9Curriculum';
import { useQuestionBank } from '../services/questionBankStore';
import { useAuth } from '../contexts/AuthContext';
import { SYSTEM_BRAND_NAME } from '../utils/branding';
import { formatChapterDisplayTitle, formatLessonDisplayTitle } from '../utils/lessonFormat';
import {
  MixedExamRoomDraft,
  Question,
  StudyGuideDocumentData,
  StudyGuideSgkItem,
  StudyGuideTheoryItem,
} from '../types/math';
import { seededRandom, shuffleArray } from '../services/storageService';
import { exportStudyGuideToPdf } from '../services/pdfExportService';
import { exportStudyGuideToWord } from '../services/wordExportService';
import { MathView } from './MathView';
import { MathDiagram } from './MathDiagram';
import { StudyGuideAddQuestionModal } from './StudyGuideAddQuestionModal';
import { StudyGuideOnlineExamModal } from './StudyGuideOnlineExamModal';
import { DraftStatusBar } from './DraftStatusBar';
import { useDraftGuard } from '../contexts/DraftGuardContext';
import {
  DRAFT_STORAGE_KEYS,
  readDraftFromStorage,
  removeDraftFromStorage,
  writeDraftToStorage,
} from '../utils/draftStorage';

type StudyGuideScope =
  | 'lesson'
  | 'chapter'
  | 'midterm_1'
  | 'final_1'
  | 'midterm_2'
  | 'final_2'
  | 'full_year';

interface ScopeOption {
  id: StudyGuideScope;
  label: string;
  shortLabel: string;
  defaultTitle: string;
  chapterIds?: string[];
  defaults: {
    sgk: number;
    mcq: number;
    tf: number;
    short: number;
    essay: number;
  };
}

const SCOPE_OPTIONS: ScopeOption[] = [
  {
    id: 'lesson',
    label: 'Theo bài học',
    shortLabel: 'Theo bài',
    defaultTitle: 'ĐỀ CƯƠNG ÔN TẬP & BÀI TẬP VỀ NHÀ THEO BÀI',
    defaults: { sgk: 4, mcq: 4, tf: 1, short: 2, essay: 1 },
  },
  {
    id: 'chapter',
    label: 'Theo chương',
    shortLabel: 'Theo chương',
    defaultTitle: 'ĐỀ CƯƠNG ÔN TẬP CHƯƠNG – TOÁN 9',
    defaults: { sgk: 6, mcq: 8, tf: 2, short: 3, essay: 2 },
  },
  {
    id: 'midterm_1',
    label: 'Giữa học kì I',
    shortLabel: 'Giữa kì I',
    defaultTitle: 'ĐỀ CƯƠNG ÔN TẬP KIỂM TRA GIỮA HỌC KÌ I – TOÁN 9',
    chapterIds: ['chuong-1', 'chuong-2', 'chuong-3'],
    defaults: { sgk: 6, mcq: 10, tf: 2, short: 4, essay: 2 },
  },
  {
    id: 'final_1',
    label: 'Cuối học kì I',
    shortLabel: 'Cuối kì I',
    defaultTitle: 'ĐỀ CƯƠNG ÔN TẬP KIỂM TRA CUỐI HỌC KÌ I – TOÁN 9',
    chapterIds: ['chuong-1', 'chuong-2', 'chuong-3', 'chuong-4', 'chuong-5'],
    defaults: { sgk: 8, mcq: 12, tf: 4, short: 4, essay: 2 },
  },
  {
    id: 'midterm_2',
    label: 'Giữa học kì II',
    shortLabel: 'Giữa kì II',
    defaultTitle: 'ĐỀ CƯƠNG ÔN TẬP KIỂM TRA GIỮA HỌC KÌ II – TOÁN 9',
    chapterIds: ['chuong-6', 'chuong-7'],
    defaults: { sgk: 6, mcq: 10, tf: 2, short: 4, essay: 2 },
  },
  {
    id: 'final_2',
    label: 'Cuối học kì II',
    shortLabel: 'Cuối kì II',
    defaultTitle: 'ĐỀ CƯƠNG ÔN TẬP KIỂM TRA CUỐI HỌC KÌ II – TOÁN 9',
    chapterIds: ['chuong-6', 'chuong-7', 'chuong-8', 'chuong-9', 'chuong-10'],
    defaults: { sgk: 8, mcq: 12, tf: 4, short: 4, essay: 2 },
  },
  {
    id: 'full_year',
    label: 'Tổng ôn cả năm',
    shortLabel: 'Cả năm',
    defaultTitle: 'ĐỀ CƯƠNG TỔNG ÔN TẬP NĂM HỌC – TOÁN 9',
    chapterIds: [
      'chuong-1',
      'chuong-2',
      'chuong-3',
      'chuong-4',
      'chuong-5',
      'chuong-6',
      'chuong-7',
      'chuong-8',
      'chuong-9',
      'chuong-10',
    ],
    defaults: { sgk: 10, mcq: 16, tf: 4, short: 6, essay: 3 },
  },
];

function isBalancedTrueFalse(q: Question): boolean {
  if (q.type !== 'true_false' || !q.tfStatements || q.tfStatements.length < 4) return false;
  const trueCount = q.tfStatements.filter((s) => s.isCorrect).length;
  const falseCount = q.tfStatements.length - trueCount;
  if (q.tfStatements.length === 4) {
    return trueCount === 2 && falseCount === 2;
  }
  return trueCount >= 2 && falseCount >= 2;
}

function prepareBalancedTF(q: Question, rng: () => number): Question {
  if (q.type !== 'true_false' || !q.tfStatements || q.tfStatements.length <= 1) {
    return q;
  }
  let statements = [...q.tfStatements];
  if (statements.length > 4) {
    const trues = shuffleArray(
      statements.filter((s) => s.isCorrect),
      rng
    );
    const falses = shuffleArray(
      statements.filter((s) => !s.isCorrect),
      rng
    );
    if (trues.length >= 2 && falses.length >= 2) {
      statements = shuffleArray([...trues.slice(0, 2), ...falses.slice(0, 2)], rng);
    } else {
      statements = shuffleArray(statements, rng).slice(0, 4);
    }
  }
  return { ...q, tfStatements: statements };
}

interface OutlineDraftData {
  scope: StudyGuideScope;
  lessonChapterId: string;
  selectedLessonIds: string[];
  selectedChapterIds: string[];
  customTitle: string;
  schoolName: string;
  department: string;
  teacherName: string;
  address: string;
  hasManualHeaderEdit: boolean;
  assignmentNote: string;
  includeTheory: boolean;
  includeTheoryDiagrams: boolean;
  includeAnswers: boolean;
  sgkCount: number;
  mcqCount: number;
  tfCount: number;
  shortCount: number;
  essayCount: number;
  seedIndex: number;
  manualQuestions: Question[];
  savedAt: number;
  isDirty: boolean;
}

const DEFAULT_ASSIGNMENT_NOTE =
  'Học sinh chép đề hoặc in đề cương, trình bày lời giải chi tiết vào vở bài tập và nộp trước tiết ôn tập.';

interface StudyGuideViewProps {
  onPushToOnlineRoom?: (draft: MixedExamRoomDraft) => void;
}

export const StudyGuideView: React.FC<StudyGuideViewProps> = ({ onPushToOnlineRoom }) => {
  const { allQuestions } = useQuestionBank();
  const { getActiveBranding, myTeacherProfile } = useAuth();
  const { setEditorDirty, clearEditorDirty } = useDraftGuard();
  const activeBranding = getActiveBranding();

  const [initialDraft] = useState<OutlineDraftData | null>(() =>
    readDraftFromStorage<OutlineDraftData>(DRAFT_STORAGE_KEYS.OUTLINE)
  );

  const [scope, setScope] = useState<StudyGuideScope>(
    () => initialDraft?.scope ?? 'midterm_1'
  );

  // Lesson scope selectors
  const [lessonChapterId, setLessonChapterId] = useState<string>(
    () => initialDraft?.lessonChapterId ?? TOAN_9_CHAPTERS[0].id
  );
  const [selectedLessonIds, setSelectedLessonIds] = useState<string[]>(() =>
    initialDraft?.selectedLessonIds && initialDraft.selectedLessonIds.length > 0
      ? initialDraft.selectedLessonIds
      : TOAN_9_CHAPTERS[0].lessons.slice(0, 1).map((l) => l.id)
  );

  // Chapter scope selectors
  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>(() =>
    initialDraft?.selectedChapterIds && initialDraft.selectedChapterIds.length > 0
      ? initialDraft.selectedChapterIds
      : ['chuong-1']
  );

  // Metadata synced from logged-in teacher profile (editable locally without overwriting profile)
  const [customTitle, setCustomTitle] = useState<string>(() => initialDraft?.customTitle ?? '');
  const [schoolName, setSchoolName] = useState<string>(
    () => initialDraft?.schoolName ?? (activeBranding.schoolName || '')
  );
  const [department, setDepartment] = useState<string>(
    () => initialDraft?.department ?? (activeBranding.department || '')
  );
  const [teacherName, setTeacherName] = useState<string>(
    () =>
      initialDraft?.teacherName ??
      (activeBranding.isPersonalized ? activeBranding.displayName : SYSTEM_BRAND_NAME)
  );
  const [address, setAddress] = useState<string>(
    () => initialDraft?.address ?? (activeBranding.address || '')
  );
  const hasManualHeaderEditRef = useRef(Boolean(initialDraft?.hasManualHeaderEdit));

  const [assignmentNote, setAssignmentNote] = useState<string>(
    () => initialDraft?.assignmentNote ?? DEFAULT_ASSIGNMENT_NOTE
  );

  // Content toggles & counts
  const [includeTheory, setIncludeTheory] = useState<boolean>(
    () => initialDraft?.includeTheory ?? true
  );
  const [includeTheoryDiagrams, setIncludeTheoryDiagrams] = useState<boolean>(
    () => initialDraft?.includeTheoryDiagrams ?? true
  );
  const [includeAnswers, setIncludeAnswers] = useState<boolean>(
    () => initialDraft?.includeAnswers ?? false
  );
  const previewRef = useRef<HTMLDivElement>(null);
  const [sgkCount, setSgkCount] = useState<number>(() => initialDraft?.sgkCount ?? 6);
  const [mcqCount, setMcqCount] = useState<number>(() => initialDraft?.mcqCount ?? 10);
  const [tfCount, setTfCount] = useState<number>(() => initialDraft?.tfCount ?? 2);
  const [shortCount, setShortCount] = useState<number>(() => initialDraft?.shortCount ?? 4);
  const [essayCount, setEssayCount] = useState<number>(() => initialDraft?.essayCount ?? 2);

  // Random seed for shuffling selection
  const [seedIndex, setSeedIndex] = useState<number>(() => initialDraft?.seedIndex ?? 1);

  // Manually added / hand-picked questions included in the study guide
  const [manualQuestions, setManualQuestions] = useState<Question[]>(
    () => initialDraft?.manualQuestions ?? []
  );
  const [showAddQuestionModal, setShowAddQuestionModal] = useState<boolean>(false);
  const [showOnlineExamModal, setShowOnlineExamModal] = useState<boolean>(false);

  // Draft tracking states
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(
    () => initialDraft?.savedAt ?? null
  );
  const [isDirty, setIsDirty] = useState<boolean>(() => Boolean(initialDraft?.isDirty));
  const [officialNotice, setOfficialNotice] = useState<string | null>(null);
  const suppressNextAutoSaveRef = useRef(false);

  useEffect(() => {
    if (hasManualHeaderEditRef.current) return;
    const b = getActiveBranding();
    const nextSchool = b.schoolName || '';
    const nextDept = b.department || '';
    const nextTeacher = b.isPersonalized ? b.displayName : SYSTEM_BRAND_NAME;
    const nextAddr = b.address || '';
    if (
      nextSchool !== schoolName ||
      nextDept !== department ||
      nextTeacher !== teacherName ||
      nextAddr !== address
    ) {
      if (!isDirty) {
        suppressNextAutoSaveRef.current = true;
      }
      setSchoolName(nextSchool);
      setDepartment(nextDept);
      setTeacherName(nextTeacher);
      setAddress(nextAddr);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myTeacherProfile, getActiveBranding]);

  // Register dirty state with global DraftGuard
  useEffect(() => {
    setEditorDirty('outline', isDirty);
  }, [isDirty, setEditorDirty]);

  useEffect(() => {
    return () => {
      clearEditorDirty('outline');
    };
  }, [clearEditorDirty]);

  const draftPayloadCore = useMemo(
    () => ({
      scope,
      lessonChapterId,
      selectedLessonIds,
      selectedChapterIds,
      customTitle,
      schoolName,
      department,
      teacherName,
      address,
      hasManualHeaderEdit: hasManualHeaderEditRef.current,
      assignmentNote,
      includeTheory,
      includeTheoryDiagrams,
      includeAnswers,
      sgkCount,
      mcqCount,
      tfCount,
      shortCount,
      essayCount,
      seedIndex,
      manualQuestions,
    }),
    [
      scope,
      lessonChapterId,
      selectedLessonIds,
      selectedChapterIds,
      customTitle,
      schoolName,
      department,
      teacherName,
      address,
      assignmentNote,
      includeTheory,
      includeTheoryDiagrams,
      includeAnswers,
      sgkCount,
      mcqCount,
      tfCount,
      shortCount,
      essayCount,
      seedIndex,
      manualQuestions,
    ]
  );

  const serializedDraftCore = useMemo(() => JSON.stringify(draftPayloadCore), [draftPayloadCore]);
  const prevSerializedRef = useRef<string>(serializedDraftCore);
  const pendingDraftPayloadRef = useRef<OutlineDraftData | null>(null);

  useEffect(() => {
    if (suppressNextAutoSaveRef.current) {
      suppressNextAutoSaveRef.current = false;
      prevSerializedRef.current = serializedDraftCore;
      return;
    }
    if (serializedDraftCore === prevSerializedRef.current) return;
    prevSerializedRef.current = serializedDraftCore;

    const now = Date.now();
    const fullPayload: OutlineDraftData = {
      ...draftPayloadCore,
      savedAt: now,
      isDirty: true,
    };
    pendingDraftPayloadRef.current = fullPayload;
    setIsDirty(true);
    setOfficialNotice(null);

    const timer = window.setTimeout(() => {
      writeDraftToStorage(DRAFT_STORAGE_KEYS.OUTLINE, fullPayload);
      pendingDraftPayloadRef.current = null;
      setLastSavedAt(now);
    }, 150);

    return () => {
      window.clearTimeout(timer);
      if (pendingDraftPayloadRef.current) {
        writeDraftToStorage(DRAFT_STORAGE_KEYS.OUTLINE, pendingDraftPayloadRef.current);
        pendingDraftPayloadRef.current = null;
      }
    };
  }, [serializedDraftCore, draftPayloadCore]);

  const handleResetOutlineDraft = () => {
    const b = getActiveBranding();
    suppressNextAutoSaveRef.current = true;
    pendingDraftPayloadRef.current = null;
    hasManualHeaderEditRef.current = false;

    setScope('midterm_1');
    setLessonChapterId(TOAN_9_CHAPTERS[0].id);
    setSelectedLessonIds(TOAN_9_CHAPTERS[0].lessons.slice(0, 1).map((l) => l.id));
    setSelectedChapterIds(['chuong-1']);
    setCustomTitle('');
    setSchoolName(b.schoolName || '');
    setDepartment(b.department || '');
    setTeacherName(b.isPersonalized ? b.displayName : SYSTEM_BRAND_NAME);
    setAddress(b.address || '');
    setAssignmentNote(DEFAULT_ASSIGNMENT_NOTE);
    setIncludeTheory(true);
    setIncludeTheoryDiagrams(true);
    setIncludeAnswers(false);
    setSgkCount(6);
    setMcqCount(10);
    setTfCount(2);
    setShortCount(4);
    setEssayCount(2);
    setSeedIndex(1);
    setManualQuestions([]);

    removeDraftFromStorage(DRAFT_STORAGE_KEYS.OUTLINE);
    setIsDirty(false);
    setLastSavedAt(null);
    setOfficialNotice(null);
  };

  const handleFinalizeOutlineOfficial = () => {
    pendingDraftPayloadRef.current = null;
    removeDraftFromStorage(DRAFT_STORAGE_KEYS.OUTLINE);
    setIsDirty(false);
    setLastSavedAt(null);
    setOfficialNotice(
      'Đã lưu chính thức đề cương và xóa bản nháp tạm. Thầy/Cô có thể tải PDF/Word hoặc chuyển trang an toàn.'
    );
  };

  // Export states
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [isExportingWord, setIsExportingWord] = useState<boolean>(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const manualQuestionIdSet = useMemo(
    () => new Set(manualQuestions.map((q) => q.id)),
    [manualQuestions]
  );

  const handleAddManualQuestions = (added: Question[]) => {
    if (added.length === 0) return;
    setManualQuestions((prev) => {
      const existingIds = new Set(prev.map((q) => q.id));
      const uniqueAdded = added.filter((q) => !existingIds.has(q.id));
      return [...prev, ...uniqueAdded];
    });
  };

  const handleRemoveManualQuestion = (questionId: string) => {
    setManualQuestions((prev) => prev.filter((q) => q.id !== questionId));
  };

  const activeScopeMeta = useMemo(
    () => SCOPE_OPTIONS.find((s) => s.id === scope) || SCOPE_OPTIONS[0],
    [scope]
  );

  const handleScopeChange = (newScope: StudyGuideScope) => {
    setScope(newScope);
    setCustomTitle('');
    const meta = SCOPE_OPTIONS.find((s) => s.id === newScope);
    if (meta) {
      setSgkCount(meta.defaults.sgk);
      setMcqCount(meta.defaults.mcq);
      setTfCount(meta.defaults.tf);
      setShortCount(meta.defaults.short);
      setEssayCount(meta.defaults.essay);
    }
  };

  const handleLessonChapterChange = (newChapId: string) => {
    setLessonChapterId(newChapId);
    const chap = TOAN_9_CHAPTERS.find((c) => c.id === newChapId);
    if (chap && chap.lessons.length > 0) {
      setSelectedLessonIds([chap.lessons[0].id]);
    } else {
      setSelectedLessonIds([]);
    }
  };

  const toggleLesson = (lessonId: string) => {
    setSelectedLessonIds((prev) =>
      prev.includes(lessonId)
        ? prev.length > 1
          ? prev.filter((id) => id !== lessonId)
          : prev
        : [...prev, lessonId]
    );
  };

  const toggleChapter = (chapterId: string) => {
    setSelectedChapterIds((prev) =>
      prev.includes(chapterId)
        ? prev.length > 1
          ? prev.filter((id) => id !== chapterId)
          : prev
        : [...prev, chapterId]
    );
  };

  // Resolve selected chapters & lessons based on active scope
  const { activeChapters, activeLessonSet, scopeLabel, autoTitle } = useMemo(() => {
    if (scope === 'lesson') {
      const chap = TOAN_9_CHAPTERS.find((c) => c.id === lessonChapterId) || TOAN_9_CHAPTERS[0];
      const chosenLessons = chap.lessons.filter((l) => selectedLessonIds.includes(l.id));
      const effectiveLessons = chosenLessons.length > 0 ? chosenLessons : chap.lessons.slice(0, 1);
      const lessonSet = new Set(effectiveLessons.map((l) => l.id));
      const chapPrefix = chap.term === 'chuyende' ? chap.title : `Chương ${chap.number}`;
      const singleLesson = effectiveLessons[0];
      const label =
        effectiveLessons.length === 1
          ? `${chapPrefix} · ${formatLessonDisplayTitle(singleLesson)}`
          : `${formatChapterDisplayTitle(chap)} (${effectiveLessons.length} bài học)`;
      const title =
        effectiveLessons.length === 1
          ? `ĐỀ CƯƠNG ÔN TẬP ${formatLessonDisplayTitle(singleLesson).toUpperCase()}`
          : `ĐỀ CƯƠNG ÔN TẬP ${chapPrefix.toUpperCase()} (${effectiveLessons.length} BÀI) – TOÁN 9`;
      return {
        activeChapters: [chap],
        activeLessonSet: lessonSet,
        scopeLabel: label,
        autoTitle: title,
      };
    }

    if (scope === 'chapter') {
      const chaps = TOAN_9_CHAPTERS.filter((c) => selectedChapterIds.includes(c.id));
      const effectiveChaps = chaps.length > 0 ? chaps : [TOAN_9_CHAPTERS[0]];
      const lessonSet = new Set<string>();
      effectiveChaps.forEach((c) => c.lessons.forEach((l) => lessonSet.add(l.id)));
      const label =
        effectiveChaps.length === 1
          ? `Chương ${effectiveChaps[0].number}: ${effectiveChaps[0].title}`
          : effectiveChaps.map((c) => `Chương ${c.number}`).join(', ');
      const title =
        effectiveChaps.length === 1
          ? `ĐỀ CƯƠNG ÔN TẬP CHƯƠNG ${effectiveChaps[0].number}: ${effectiveChaps[0].title.toUpperCase()}`
          : `ĐỀ CƯƠNG ÔN TẬP ${effectiveChaps.length} CHƯƠNG – TOÁN 9`;
      return {
        activeChapters: effectiveChaps,
        activeLessonSet: lessonSet,
        scopeLabel: label,
        autoTitle: title,
      };
    }

    const ids = activeScopeMeta.chapterIds || [];
    const chaps = TOAN_9_CHAPTERS.filter((c) => ids.includes(c.id));
    const lessonSet = new Set<string>();
    chaps.forEach((c) => c.lessons.forEach((l) => lessonSet.add(l.id)));
    const label = `${activeScopeMeta.label} (${chaps.map((c) => `Ch.${c.number}`).join(', ')})`;
    return {
      activeChapters: chaps,
      activeLessonSet: lessonSet,
      scopeLabel: label,
      autoTitle: activeScopeMeta.defaultTitle,
    };
  }, [scope, lessonChapterId, selectedLessonIds, selectedChapterIds, activeScopeMeta]);

  // Compute available pools for counts display & guide generation
  const { studyGuideData, poolStats, reserveScopeQuestions } = useMemo(() => {
    const rng = seededRandom(`guide-${scope}-${Array.from(activeLessonSet).join(',')}-${seedIndex}`);

    const theoryItems: StudyGuideTheoryItem[] = [];
    const allSgkPool: StudyGuideSgkItem[] = [];

    activeChapters.forEach((chap) => {
      const chapLabel =
        chap.term === 'chuyende' ? chap.title : `Chương ${chap.number}: ${chap.title}`;
      const usedDiagramsInChapter = new Set<string>();
      chap.lessons.forEach((lesson) => {
        if (!activeLessonSet.has(lesson.id)) return;
        const isEndReview =
          lesson.id.startsWith('bai-cuoi-chuong') ||
          lesson.id.startsWith('luyen-tap-chung') ||
          lesson.id === 'on-tap-cuoi-nam' ||
          lesson.id === 'cd-on-tap';
        const lessonLabel = formatLessonDisplayTitle(lesson);

        // Pull concise structured theory takeaways (prefer theorySections bulletPoints, fallback to proTips)
        const sectionBullets = (lesson.theorySections || []).flatMap(
          (sec) => sec.bulletPoints || []
        );
        const keyPoints = (
          sectionBullets.length > 0 ? sectionBullets : lesson.proTips || []
        ).slice(0, 3);

        // Deduplicate repeated diagrams within the same chapter & skip redundant end-of-chapter diagrams
        let effectiveDiagram = lesson.diagramType;
        if (effectiveDiagram) {
          if (
            (isEndReview && scope !== 'lesson' && usedDiagramsInChapter.size > 0) ||
            usedDiagramsInChapter.has(effectiveDiagram)
          ) {
            effectiveDiagram = undefined;
          } else {
            usedDiagramsInChapter.add(effectiveDiagram);
          }
        }

        theoryItems.push({
          chapterTitle: chapLabel,
          lessonTitle: lessonLabel,
          summary: lesson.summary,
          keyFormulas: lesson.keyFormulas,
          keyPoints,
          diagramType: includeTheoryDiagrams ? effectiveDiagram : undefined,
        });
        lesson.sgkExercises.forEach((ex) => {
          allSgkPool.push({
            chapterTitle: chapLabel,
            lessonTitle: lessonLabel,
            number: ex.number,
            question: ex.question,
            solution: ex.solution,
            difficulty: ex.difficulty,
            diagramType: ex.diagramType,
          });
        });
      });
    });

    const activeChapterIdSet = new Set(activeChapters.map((c) => c.id));
    const chapterQuestions = allQuestions.filter(
      (q) => activeChapterIdSet.has(q.chapterId) && !manualQuestionIdSet.has(q.id)
    );
    const lessonQuestions =
      scope === 'lesson'
        ? chapterQuestions.filter((q) => q.lessonId && activeLessonSet.has(q.lessonId))
        : chapterQuestions;

    const pickQuestions = (type: Question['type'], count: number): Question[] => {
      if (count <= 0) return [];
      const orderPool = (items: Question[]) => {
        if (type !== 'true_false') return shuffleArray(items, rng);
        const balanced = shuffleArray(items.filter(isBalancedTrueFalse), rng);
        const others = shuffleArray(
          items.filter((q) => !isBalancedTrueFalse(q)),
          rng
        );
        return [...balanced, ...others];
      };

      const fromPrimary = orderPool(lessonQuestions.filter((q) => q.type === type));
      if (fromPrimary.length >= count) {
        return fromPrimary
          .slice(0, count)
          .map((q) => (type === 'true_false' ? prepareBalancedTF(q, rng) : q));
      }

      const used = new Set(fromPrimary.map((q) => q.id));
      const fromChapter = orderPool(
        chapterQuestions.filter((q) => q.type === type && !used.has(q.id))
      );
      const combined = [...fromPrimary, ...fromChapter];
      return combined
        .slice(0, count)
        .map((q) => (type === 'true_false' ? prepareBalancedTF(q, rng) : q));
    };

    const chosenSgk =
      sgkCount > 0 ? shuffleArray(allSgkPool, rng).slice(0, Math.min(sgkCount, allSgkPool.length)) : [];

    const mcqQuestions = [
      ...pickQuestions('mcq', mcqCount),
      ...manualQuestions.filter((q) => q.type === 'mcq'),
    ];
    const tfQuestions = [
      ...pickQuestions('true_false', tfCount),
      ...manualQuestions.filter((q) => q.type === 'true_false'),
    ];
    const shortQuestions = [
      ...pickQuestions('short_answer', shortCount),
      ...manualQuestions.filter((q) => q.type === 'short_answer'),
    ];
    const essayQuestions = [
      ...pickQuestions('essay', essayCount),
      ...manualQuestions.filter((q) => q.type === 'essay'),
    ];

    const data: StudyGuideDocumentData = {
      title: (customTitle || autoTitle).trim(),
      scopeLabel,
      schoolName: schoolName.trim(),
      department: department.trim(),
      teacherName: teacherName.trim() || SYSTEM_BRAND_NAME,
      address: address.trim(),
      assignmentNote: assignmentNote.trim(),
      includeTheory,
      includeAnswers,
      theoryItems,
      sgkExercises: chosenSgk,
      mcqQuestions,
      tfQuestions,
      shortQuestions,
      essayQuestions,
    };

    const stats = {
      sgkAvailable: allSgkPool.length,
      mcqAvailable: chapterQuestions.filter((q) => q.type === 'mcq').length,
      tfAvailable: chapterQuestions.filter((q) => q.type === 'true_false').length,
      shortAvailable: chapterQuestions.filter((q) => q.type === 'short_answer').length,
      essayAvailable: chapterQuestions.filter((q) => q.type === 'essay').length,
    };

    const usedInGuideIds = new Set<string>([
      ...mcqQuestions.map((q) => q.id),
      ...tfQuestions.map((q) => q.id),
      ...shortQuestions.map((q) => q.id),
      ...essayQuestions.map((q) => q.id),
    ]);
    const orderedReserveScope: Question[] = [];
    const seenReserve = new Set<string>();
    [...lessonQuestions, ...chapterQuestions].forEach((q) => {
      if (usedInGuideIds.has(q.id) || seenReserve.has(q.id)) return;
      seenReserve.add(q.id);
      orderedReserveScope.push(q);
    });

    return { studyGuideData: data, poolStats: stats, reserveScopeQuestions: orderedReserveScope };
  }, [
    allQuestions,
    manualQuestions,
    manualQuestionIdSet,
    scope,
    activeChapters,
    activeLessonSet,
    seedIndex,
    sgkCount,
    mcqCount,
    tfCount,
    shortCount,
    essayCount,
    customTitle,
    autoTitle,
    scopeLabel,
    schoolName,
    department,
    teacherName,
    address,
    assignmentNote,
    includeTheory,
    includeTheoryDiagrams,
    includeAnswers,
  ]);

  const guideInteractiveQuestions = useMemo(
    () => [
      ...studyGuideData.mcqQuestions,
      ...studyGuideData.tfQuestions,
      ...studyGuideData.shortQuestions,
      ...studyGuideData.essayQuestions,
    ],
    [
      studyGuideData.mcqQuestions,
      studyGuideData.tfQuestions,
      studyGuideData.shortQuestions,
      studyGuideData.essayQuestions,
    ]
  );

  const totalItemsCount =
    studyGuideData.sgkExercises.length + guideInteractiveQuestions.length;

  const [exportingKey, setExportingKey] = useState<string | null>(null);

  const handleExportPdf = async (withAnswersOverride?: boolean) => {
    const withAns = withAnswersOverride ?? includeAnswers;
    const key = withAns ? 'pdf-teacher' : 'pdf-student';
    setExportError(null);
    setIsExportingPdf(true);
    setExportingKey(key);
    try {
      // Capture crisp rendered SVG diagrams from Section A preview for PDF output
      const svgMap = new Map<number, string>();
      if (includeTheory && includeTheoryDiagrams && previewRef.current) {
        const nodes = previewRef.current.querySelectorAll<HTMLElement>('[data-theory-diagram-idx]');
        nodes.forEach((el) => {
          const idxAttr = el.getAttribute('data-theory-diagram-idx');
          const svgEl = el.querySelector('svg');
          if (idxAttr !== null && svgEl) {
            svgMap.set(Number(idxAttr), svgEl.outerHTML);
          }
        });
      }
      const enrichedTheoryItems = studyGuideData.theoryItems.map((item, idx) => ({
        ...item,
        diagramSvgHtml: svgMap.get(idx),
      }));
      await exportStudyGuideToPdf({
        ...studyGuideData,
        theoryItems: enrichedTheoryItems,
        includeAnswers: withAns,
      });
    } catch (err) {
      console.error('Export study guide PDF error:', err);
      setExportError('Không thể xuất file PDF đề cương. Vui lòng thử lại.');
    } finally {
      setIsExportingPdf(false);
      setExportingKey(null);
    }
  };

  const handleExportWord = async (withAnswersOverride?: boolean) => {
    const withAns = withAnswersOverride ?? includeAnswers;
    const key = withAns ? 'word-teacher' : 'word-student';
    setExportError(null);
    setIsExportingWord(true);
    setExportingKey(key);
    try {
      await exportStudyGuideToWord({ ...studyGuideData, includeAnswers: withAns });
    } catch (err) {
      console.error('Export study guide Word error:', err);
      setExportError('Không thể xuất file Word đề cương. Vui lòng thử lại.');
    } finally {
      setIsExportingWord(false);
      setExportingKey(null);
    }
  };

  const currentLessonChapter =
    TOAN_9_CHAPTERS.find((c) => c.id === lessonChapterId) || TOAN_9_CHAPTERS[0];

  return (
    <div className="pb-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 mb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 mb-1">
            Công cụ soạn giảng &amp; giao bài tập về nhà
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Tạo Đề Cương Ôn Tập Toán 9
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Tổng hợp nhanh kiến thức trọng tâm, bài tập SGK chọn lọc và câu hỏi luyện tập theo bài, theo chương, giữa kì hoặc cuối kì. Xuất trực tiếp ra bản PDF in ấn hoặc file Word (.docx) để chỉnh sửa.
          </p>
        </div>

        {/* Top Quick Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onPushToOnlineRoom && (
            <button
              type="button"
              onClick={() => setShowOnlineExamModal(true)}
              disabled={guideInteractiveQuestions.length === 0 && reserveScopeQuestions.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white text-xs font-bold shadow-xs transition cursor-pointer"
              title="Mở phòng thi / ôn tập online từ bộ câu hỏi của đề cương này"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Tổ chức phòng thi Online</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAddQuestionModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
            title="Nhập thủ công câu hỏi mới hoặc chọn thêm từ Ngân hàng đề"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm câu</span>
          </button>
          <button
            type="button"
            onClick={() => setSeedIndex((s) => s + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer"
            title="Chọn ngẫu nhiên một bộ bài tập khác trong cùng phạm vi"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Đổi bộ câu hỏi</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportPdf()}
            disabled={isExportingPdf || (totalItemsCount === 0 && !includeTheory)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
          >
            {isExportingPdf ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Printer className="w-3.5 h-3.5" />
            )}
            <span>{isExportingPdf ? 'Đang tạo PDF...' : 'Tải PDF'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportWord()}
            disabled={isExportingWord || (totalItemsCount === 0 && !includeTheory)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
          >
            {isExportingWord ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>{isExportingWord ? 'Đang tạo Word...' : 'Tải Word (.docx)'}</span>
          </button>
        </div>
      </div>

      {/* Auto-save Draft Status Bar */}
      <div className="mb-5">
        <DraftStatusBar
          lastSavedAt={lastSavedAt}
          isDirty={isDirty}
          onResetDraft={handleResetOutlineDraft}
          onFinalizeOfficial={handleFinalizeOutlineOfficial}
          finalizeLabel="Lưu chính thức"
          officialNotice={officialNotice}
        />
      </div>

      {exportError && (
        <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{exportError}</span>
        </div>
      )}

      {/* Scope Bar */}
      <div className="mb-6 bg-white rounded-2xl border border-slate-200 p-2 flex flex-wrap gap-1.5 shadow-xs">
        {SCOPE_OPTIONS.map((opt) => {
          const active = scope === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleScopeChange(opt.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT PANEL: Configuration */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          {/* 1. Scope Detail Selector (when lesson or chapter) */}
          {scope === 'lesson' && (
            <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Chọn chương &amp; bài học</h2>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedLessonIds(currentLessonChapter.lessons.map((l) => l.id))
                  }
                  className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                >
                  Chọn cả chương
                </button>
              </div>
              <select
                value={lessonChapterId}
                onChange={(e) => handleLessonChapterChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {TOAN_9_CHAPTERS.map((chap) => (
                  <option key={chap.id} value={chap.id}>
                    {chap.term === 'chuyende'
                      ? chap.title
                      : `Chương ${chap.number}: ${chap.title}`}
                  </option>
                ))}
              </select>

              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {currentLessonChapter.lessons.map((lesson) => {
                  const checked = selectedLessonIds.includes(lesson.id);
                  return (
                    <label
                      key={lesson.id}
                      className={`flex items-start gap-2.5 p-2 rounded-xl border text-xs cursor-pointer transition ${
                        checked
                          ? 'bg-blue-50/70 border-blue-200 text-slate-900'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleLesson(lesson.id)}
                        className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="leading-snug">
                        {typeof lesson.number === 'number' ? (
                          <>
                            <strong className="font-semibold">Bài {lesson.number}:</strong>{' '}
                            {lesson.title}
                          </>
                        ) : (
                          <strong className="font-semibold">{lesson.title}</strong>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          )}

          {scope === 'chapter' && (
            <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900">Chọn các chương ôn tập</h2>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedChapterIds(['chuong-1', 'chuong-2', 'chuong-3', 'chuong-4', 'chuong-5'])
                    }
                    className="font-medium text-blue-700 hover:underline cursor-pointer"
                  >
                    HK I
                  </button>
                  <span className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedChapterIds(['chuong-6', 'chuong-7', 'chuong-8', 'chuong-9', 'chuong-10'])
                    }
                    className="font-medium text-blue-700 hover:underline cursor-pointer"
                  >
                    HK II
                  </button>
                </div>
              </div>
              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {TOAN_9_CHAPTERS.map((chap) => {
                  const checked = selectedChapterIds.includes(chap.id);
                  return (
                    <label
                      key={chap.id}
                      className={`flex items-start gap-2.5 p-2 rounded-xl border text-xs cursor-pointer transition ${
                        checked
                          ? 'bg-blue-50/70 border-blue-200 text-slate-900'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleChapter(chap.id)}
                        className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="leading-snug">
                        {chap.term === 'chuyende' ? (
                          <strong className="font-semibold">{chap.title}</strong>
                        ) : (
                          <>
                            <strong className="font-semibold">Chương {chap.number}:</strong>{' '}
                            {chap.title}
                          </>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          )}

          {/* 2. Structure & Question Counts */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Cấu trúc nội dung đề cương</h2>

            <div className="rounded-xl bg-slate-50 border border-slate-200 divide-y divide-slate-200/80">
              <label className="flex items-center justify-between gap-3 p-2.5 cursor-pointer">
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    Tóm tắt lý thuyết &amp; Công thức
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {studyGuideData.theoryItems.length} bài học trong phạm vi
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={includeTheory}
                  onChange={(e) => setIncludeTheory(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
              </label>

              {includeTheory && (
                <label className="flex items-center justify-between gap-3 px-2.5 py-2 cursor-pointer">
                  <span className="text-[11px] font-medium text-slate-600">
                    Kèm hình vẽ minh họa lý thuyết
                  </span>
                  <input
                    type="checkbox"
                    checked={includeTheoryDiagrams}
                    onChange={(e) => setIncludeTheoryDiagrams(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </label>
              )}
            </div>

            <div className="space-y-2.5">
              {[
                {
                  label: 'Bài tập SGK chọn lọc',
                  value: sgkCount,
                  setValue: setSgkCount,
                  max: Math.min(20, poolStats.sgkAvailable),
                  avail: poolStats.sgkAvailable,
                },
                {
                  label: 'Trắc nghiệm 4 lựa chọn (MCQ)',
                  value: mcqCount,
                  setValue: setMcqCount,
                  max: Math.min(24, poolStats.mcqAvailable),
                  avail: poolStats.mcqAvailable,
                },
                {
                  label: 'Trắc nghiệm Đúng/Sai (2Đ-2S)',
                  value: tfCount,
                  setValue: setTfCount,
                  max: Math.min(8, poolStats.tfAvailable),
                  avail: poolStats.tfAvailable,
                },
                {
                  label: 'Câu hỏi trả lời ngắn',
                  value: shortCount,
                  setValue: setShortCount,
                  max: Math.min(10, poolStats.shortAvailable),
                  avail: poolStats.shortAvailable,
                },
                {
                  label: 'Bài tập tự luận',
                  value: essayCount,
                  setValue: setEssayCount,
                  max: Math.min(8, poolStats.essayAvailable),
                  avail: poolStats.essayAvailable,
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-medium text-slate-800">{row.label}</div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      Kho khả dụng: {row.avail} câu
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => row.setValue(Math.max(0, row.value - 1))}
                      className="w-7 h-7 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold cursor-pointer"
                    >
                      −
                    </button>
                    <span className="w-8 text-center font-bold text-slate-900 tabular-nums">
                      {Math.min(row.value, row.avail)}
                    </span>
                    <button
                      type="button"
                      onClick={() => row.setValue(Math.min(row.max, row.value + 1))}
                      className="w-7 h-7 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Manual / Custom Added Questions Control */}
            <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-800">
                  Câu hỏi bổ sung thủ công
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  {manualQuestions.length > 0
                    ? `Đã thêm ${manualQuestions.length} câu vào đề cương`
                    : 'Nhập mới hoặc chọn thêm từ kho đề'}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {manualQuestions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setManualQuestions([])}
                    className="px-2 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold transition cursor-pointer"
                    title="Xóa toàn bộ câu đã thêm thủ công"
                  >
                    Xóa hết
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowAddQuestionModal(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm câu</span>
                </button>
              </div>
            </div>

            {/* Answer key display toggle */}
            <div className="pt-3 border-t border-slate-200">
              <div className="text-xs font-semibold text-slate-700 mb-2">
                Phiên bản xem trước &amp; xuất file
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setIncludeAnswers(false)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    !includeAnswers
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Bản học sinh</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIncludeAnswers(true)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    includeAnswers
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Bản giáo viên</span>
                </button>
              </div>
            </div>
          </section>

          {/* 3. Document Header Info */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Thông tin tiêu đề đề cương</h2>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Tiêu đề đề cương
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder={autoTitle}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Đơn vị / Trường
                </label>
                <input
                  type="text"
                  value={schoolName}
                  placeholder="Ví dụ: Trường THCS & THPT..."
                  onChange={(e) => {
                    hasManualHeaderEditRef.current = true;
                    setSchoolName(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Tổ chuyên môn
                </label>
                <input
                  type="text"
                  value={department}
                  placeholder="Ví dụ: Tổ Toán - Tin"
                  onChange={(e) => {
                    hasManualHeaderEditRef.current = true;
                    setDepartment(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Giáo viên biên soạn
              </label>
              <input
                type="text"
                value={teacherName}
                placeholder="Nhập tên thầy/cô biên soạn..."
                onChange={(e) => {
                  hasManualHeaderEditRef.current = true;
                  setTeacherName(e.target.value);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Hướng dẫn / Ghi chú giao bài
              </label>
              <textarea
                rows={2}
                value={assignmentNote}
                onChange={(e) => setAssignmentNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </section>

          {/* 4. Dedicated Download Section (PDF & Editable Word with Native Math Equations) */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3.5">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Tải đề cương về máy</h2>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                Xuất file PDF in trực tiếp hoặc Word (.docx) giữ nguyên công thức Toán Equation chuẩn để giáo viên chỉnh sửa dễ dàng.
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Bản phát cho học sinh (không kèm đáp án)
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleExportPdf(false)}
                  disabled={exportingKey !== null || (totalItemsCount === 0 && !includeTheory)}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                >
                  {exportingKey === 'pdf-student' ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Printer className="w-3.5 h-3.5" />
                  )}
                  <span>PDF Học sinh</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportWord(false)}
                  disabled={exportingKey !== null || (totalItemsCount === 0 && !includeTheory)}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                >
                  {exportingKey === 'word-student' ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>Word Học sinh</span>
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-2.5 border-t border-slate-100">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Bản giáo viên (kèm đáp án &amp; lời giải)
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleExportPdf(true)}
                  disabled={exportingKey !== null || (totalItemsCount === 0 && !includeTheory)}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 disabled:opacity-50 text-blue-800 text-xs font-semibold transition cursor-pointer"
                >
                  {exportingKey === 'pdf-teacher' ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Printer className="w-3.5 h-3.5" />
                  )}
                  <span>PDF Đáp án</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportWord(true)}
                  disabled={exportingKey !== null || (totalItemsCount === 0 && !includeTheory)}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 text-emerald-800 text-xs font-semibold transition cursor-pointer"
                >
                  {exportingKey === 'word-teacher' ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>Word Đáp án</span>
                </button>
              </div>
            </div>

            {onPushToOnlineRoom && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
                  Ôn tập tương tác trực tuyến
                </div>
                <button
                  type="button"
                  onClick={() => setShowOnlineExamModal(true)}
                  disabled={guideInteractiveQuestions.length === 0 && reserveScopeQuestions.length === 0}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                >
                  <Globe className="w-4 h-4 shrink-0" />
                  <span>Tổ chức phòng thi online từ đề cương này</span>
                </button>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Tùy chọn số câu từng dạng cho học sinh làm thử. Các câu hỏi dư sẽ tự động xoay vòng đổi câu, đảo câu và đáp án giữa các mã đề.
                </p>
              </div>
            )}
          </section>
        </aside>

        {/* RIGHT PANEL: Live A4 Printable Worksheet Preview */}
        <section className="lg:col-span-8">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Preview Top Summary Bar */}
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <div className="flex items-center gap-2 font-semibold text-slate-800">
                <FileText className="w-4 h-4 text-blue-700" />
                <span>Xem trước Đề cương</span>
                <span className="text-slate-300">·</span>
                <span className="font-normal text-slate-600">
                  {includeAnswers ? 'Kèm đáp án & lời giải' : 'Bản giao học sinh'}
                </span>
              </div>
              <div className="tabular-nums text-slate-500">
                {includeTheory ? `${studyGuideData.theoryItems.length} bài lý thuyết · ` : ''}
                {studyGuideData.sgkExercises.length} SGK · {studyGuideData.mcqQuestions.length} MCQ ·{' '}
                {studyGuideData.tfQuestions.length} Đ/S · {studyGuideData.shortQuestions.length} TLN ·{' '}
                {studyGuideData.essayQuestions.length} Tự luận
              </div>
            </div>

            {/* A4 Sheet Content */}
            <div ref={previewRef} className="p-6 sm:p-8 space-y-8 text-slate-900">
              {/* Formal School Header */}
              <div className="border-b-2 border-slate-900 pb-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs">
                  <div>
                    <div className="font-bold uppercase tracking-wide text-slate-800">
                      {studyGuideData.schoolName || SYSTEM_BRAND_NAME}
                    </div>
                    <div className="text-slate-600 mt-0.5">
                      {[studyGuideData.department, studyGuideData.teacherName ? `GV: ${studyGuideData.teacherName}` : '']
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </div>
                  <div className="sm:text-right text-slate-600">
                    <div className="font-semibold text-slate-800">MÔN TOÁN LỚP 10</div>
                    <div>
                      {includeAnswers ? 'Bản giáo viên (có đáp án)' : 'Phiếu bài tập học sinh'}
                    </div>
                  </div>
                </div>

                <div className="text-center mt-5">
                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-950 uppercase tracking-tight">
                    {studyGuideData.title}
                  </h2>
                  <p className="text-xs sm:text-sm font-medium text-slate-600 mt-1">
                    Phạm vi: {studyGuideData.scopeLabel}
                  </p>
                </div>

                {!includeAnswers && (
                  <div className="mt-4 pt-3 border-t border-dashed border-slate-300 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                    <div>Họ và tên học sinh: ............................................................</div>
                    <div>Lớp: ...................... · Ngày nộp: ....../....../20......</div>
                  </div>
                )}

                {studyGuideData.assignmentNote && (
                  <p className="mt-3 text-xs text-slate-600 italic bg-slate-50 px-3.5 py-2 rounded-lg border border-slate-200">
                    Lưu ý: {studyGuideData.assignmentNote}
                  </p>
                )}
              </div>

              {/* SECTION A: Theory & Key Formulas */}
              {includeTheory && studyGuideData.theoryItems.length > 0 && (
                <div className="space-y-5">
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-blue-900 border-b-2 border-blue-200 pb-2 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span>A. Tóm tắt kiến thức &amp; Công thức trọng tâm</span>
                  </h3>

                  <div className="space-y-5">
                    {studyGuideData.theoryItems.map((item, idx) => (
                      <div
                        key={`${item.lessonTitle}-${idx}`}
                        className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-2xs"
                      >
                        {/* Lesson Header Strip */}
                        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-baseline justify-between gap-2">
                          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                            <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-blue-700 text-white text-[11px] font-bold shrink-0">
                              {idx + 1}
                            </span>
                            <span>{item.lessonTitle}</span>
                          </h4>
                          <span className="text-[11px] font-medium text-slate-500">
                            {item.chapterTitle}
                          </span>
                        </div>

                        <div className="p-4 space-y-3.5">
                          {/* Core Theory Summary */}
                          <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                            <MathView text={item.summary} />
                          </div>

                          {/* Structured Key Theory Bullet Points */}
                          {item.keyPoints && item.keyPoints.length > 0 && (
                            <div className="rounded-lg bg-blue-50/45 border border-blue-100 px-3.5 py-2.5 space-y-1.5">
                              <div className="text-[11px] font-bold uppercase tracking-wide text-blue-900">
                                Kiến thức cốt lõi cần nắm
                              </div>
                              <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4 leading-relaxed">
                                {item.keyPoints.map((kp, kpIdx) => (
                                  <li key={kpIdx}>
                                    <MathView text={kp} />
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Key Formulas Grid (wide formulas automatically span 2 columns) */}
                          {item.keyFormulas.length > 0 && (
                            <div className="space-y-2">
                              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                                Công thức trọng tâm
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {item.keyFormulas.map((f, fIdx) => {
                                  const isWide =
                                    f.formula.length > 52 ||
                                    f.formula.includes('\\begin{cases}') ||
                                    f.formula.includes('\\quad') ||
                                    item.keyFormulas.length === 1;
                                  return (
                                    <div
                                      key={fIdx}
                                      className={`p-3 rounded-lg bg-slate-50/70 border border-slate-200/90 space-y-2 ${
                                        isWide ? 'sm:col-span-2' : ''
                                      }`}
                                    >
                                        <div className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                                          <span className="text-blue-600">{fIdx + 1}.</span>
                                          <span>
                                            <MathView text={f.name} />
                                          </span>
                                        </div>
                                      <div className="py-2 px-3 rounded-md bg-white border border-slate-200/80 text-slate-900 overflow-x-auto text-center">
                                        <MathView math={f.formula} block />
                                      </div>
                                      {f.note && (
                                        <div className="text-xs text-slate-600 leading-relaxed flex items-start gap-1">
                                          <span className="font-semibold text-slate-700 shrink-0">
                                            Lưu ý:
                                          </span>
                                          <span className="min-w-0">
                                            <MathView text={f.note} />
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Visual Diagram for Key Geometric / Graphical Concepts */}
                          {item.diagramType && (
                            <div
                              data-theory-diagram-idx={idx}
                              className="pt-1 max-w-md mx-auto"
                            >
                              <MathDiagram
                                type={item.diagramType}
                                title={`Hình minh họa: ${item.lessonTitle}`}
                                compact
                                interactive={false}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SECTION B: Selected SGK Exercises */}
              {studyGuideData.sgkExercises.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-blue-900 border-b border-blue-200 pb-1.5 flex items-center gap-2">
                    <ClipboardList className="w-4 h-4" />
                    <span>B. Bài tập Sách giáo khoa chọn lọc</span>
                  </h3>

                  <div className="space-y-5">
                    {studyGuideData.sgkExercises.map((ex, idx) => (
                      <div
                        key={`${ex.number}-${idx}`}
                        className="pb-4 border-b border-slate-100 last:border-b-0 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-500">
                          <span className="font-bold text-slate-900 text-sm">
                            Bài {idx + 1} (SGK {ex.number})
                          </span>
                          <span>
                            {ex.lessonTitle} · Mức độ: {ex.difficulty}
                          </span>
                        </div>
                        <div className="text-sm text-slate-800 leading-relaxed">
                          <MathView text={ex.question} />
                        </div>
                        <MathDiagram
                          type={ex.diagramType}
                          exerciseNumber={ex.number}
                          questionText={ex.question}
                          compact
                          interactive={false}
                        />
                        {includeAnswers && (
                          <div className="mt-2 p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs sm:text-sm text-slate-800">
                            <div className="font-bold text-emerald-800 mb-1">
                              Hướng dẫn giải:
                            </div>
                            <MathView text={ex.solution} />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SECTION C: Practice Questions */}
              {(studyGuideData.mcqQuestions.length > 0 ||
                studyGuideData.tfQuestions.length > 0 ||
                studyGuideData.shortQuestions.length > 0 ||
                studyGuideData.essayQuestions.length > 0) && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200 pb-1.5">
                    <h3 className="text-sm font-extrabold uppercase tracking-wide text-blue-900">
                      C. Hệ thống bài tập ôn luyện tổng hợp
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowAddQuestionModal(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm câu</span>
                    </button>
                  </div>

                  {/* Part I: MCQ */}
                  {studyGuideData.mcqQuestions.length > 0 && (
                    <div className="space-y-4">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 uppercase">
                        Phần I. Câu trắc nghiệm nhiều phương án lựa chọn ({studyGuideData.mcqQuestions.length} câu)
                      </h4>
                      <div className="space-y-4">
                        {studyGuideData.mcqQuestions.map((q, idx) => {
                          const isManual = manualQuestionIdSet.has(q.id);
                          return (
                            <div
                              key={q.id}
                              className="pb-3.5 border-b border-slate-100 last:border-b-0 space-y-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="text-sm text-slate-900 leading-relaxed min-w-0 flex-1">
                                  <span className="font-bold mr-1.5">Câu {idx + 1}.</span>
                                  <MathView text={q.prompt} />
                                </div>
                                {isManual && (
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                                      Thủ công
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveManualQuestion(q.id)}
                                      className="p-1 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                                      title="Xóa câu này khỏi đề cương"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                              <MathDiagram question={q} compact interactive={false} />
                              {q.options && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-2 text-sm">
                                  {q.options.map((opt, oIdx) => {
                                    const letter = String.fromCharCode(65 + oIdx);
                                    const cleanedOpt = opt.replace(/^[A-D][.):]\s*/i, '').trim();
                                    const isRight = includeAnswers && q.correctOptionIndex === oIdx;
                                    return (
                                      <div
                                        key={oIdx}
                                        className={`flex items-baseline gap-1.5 px-2 py-1 rounded-lg ${
                                          isRight
                                            ? 'bg-emerald-50 text-emerald-900 font-semibold border border-emerald-200'
                                            : 'text-slate-700'
                                        }`}
                                      >
                                        <span className="font-bold shrink-0">{letter}.</span>
                                        <MathView text={cleanedOpt} />
                                        {isRight && <Check className="w-3.5 h-3.5 text-emerald-700 ml-auto shrink-0" />}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                              {includeAnswers && q.explanation && (
                                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-slate-800">
                                  <span className="font-bold text-emerald-800">
                                    Đáp án {String.fromCharCode(65 + (q.correctOptionIndex ?? 0))} · Giải thích:{' '}
                                  </span>
                                  <MathView text={q.explanation} />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Part II: True/False */}
                  {studyGuideData.tfQuestions.length > 0 && (
                    <div className="space-y-4">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 uppercase">
                        Phần II. Câu trắc nghiệm đúng sai ({studyGuideData.tfQuestions.length} câu)
                      </h4>
                      <div className="space-y-4">
                        {studyGuideData.tfQuestions.map((q, idx) => {
                          const isManual = manualQuestionIdSet.has(q.id);
                          return (
                            <div
                              key={q.id}
                              className="pb-3.5 border-b border-slate-100 last:border-b-0 space-y-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="text-sm text-slate-900 leading-relaxed min-w-0 flex-1">
                                  <span className="font-bold mr-1.5">Câu {idx + 1}.</span>
                                  <MathView text={q.prompt} />
                                </div>
                                {isManual && (
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                                      Thủ công
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveManualQuestion(q.id)}
                                      className="p-1 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                                      title="Xóa câu này khỏi đề cương"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                              <MathDiagram question={q} compact interactive={false} />
                              {q.tfStatements && (
                                <div className="space-y-1.5 pl-2 text-sm">
                                  {q.tfStatements.map((st, sIdx) => {
                                    const label = String.fromCharCode(97 + sIdx);
                                    return (
                                      <div
                                        key={st.id}
                                        className="flex items-start justify-between gap-3 py-1 border-b border-slate-100 last:border-b-0"
                                      >
                                        <div className="text-slate-800">
                                          <span className="font-bold mr-1.5">{label})</span>
                                          <MathView text={st.statement} />
                                        </div>
                                        {includeAnswers ? (
                                          <span
                                            className={`text-xs font-bold shrink-0 ${
                                              st.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                                            }`}
                                          >
                                            {st.isCorrect ? 'Đúng' : 'Sai'}
                                          </span>
                                        ) : (
                                          <span className="text-xs text-slate-400 shrink-0 whitespace-nowrap">
                                            [ Đ / S ]
                                          </span>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                              {includeAnswers && q.explanation && (
                                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-slate-800">
                                  <span className="font-bold text-emerald-800">Hướng dẫn: </span>
                                  <MathView text={q.explanation} />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Part III: Short Answer */}
                  {studyGuideData.shortQuestions.length > 0 && (
                    <div className="space-y-4">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 uppercase">
                        Phần III. Câu trắc nghiệm trả lời ngắn ({studyGuideData.shortQuestions.length} câu)
                      </h4>
                      <div className="space-y-4">
                        {studyGuideData.shortQuestions.map((q, idx) => {
                          const isManual = manualQuestionIdSet.has(q.id);
                          return (
                            <div
                              key={q.id}
                              className="pb-3.5 border-b border-slate-100 last:border-b-0 space-y-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="text-sm text-slate-900 leading-relaxed min-w-0 flex-1">
                                  <span className="font-bold mr-1.5">Câu {idx + 1}.</span>
                                  <MathView text={q.prompt} />
                                </div>
                                {isManual && (
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                                      Thủ công
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveManualQuestion(q.id)}
                                      className="p-1 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                                      title="Xóa câu này khỏi đề cương"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                              <MathDiagram question={q} compact interactive={false} />
                              {includeAnswers ? (
                                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-slate-800 space-y-1">
                                  <div className="font-bold text-emerald-800">
                                    Đáp số: <MathView text={q.shortAnswerKey || ''} />
                                  </div>
                                  {q.explanation && <MathView text={q.explanation} />}
                                </div>
                              ) : (
                                <div className="text-xs text-slate-500 pl-2">
                                  Trả lời: ....................................
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Part IV: Essay */}
                  {studyGuideData.essayQuestions.length > 0 && (
                    <div className="space-y-4">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 uppercase">
                        Phần IV. Tự luận ({studyGuideData.essayQuestions.length} câu)
                      </h4>
                      <div className="space-y-4">
                        {studyGuideData.essayQuestions.map((q, idx) => {
                          const isManual = manualQuestionIdSet.has(q.id);
                          return (
                            <div
                              key={q.id}
                              className="pb-3.5 border-b border-slate-100 last:border-b-0 space-y-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="text-sm text-slate-900 leading-relaxed min-w-0 flex-1">
                                  <span className="font-bold mr-1.5">Bài {idx + 1}.</span>
                                  <MathView text={q.prompt} />
                                </div>
                                {isManual && (
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                                      Thủ công
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveManualQuestion(q.id)}
                                      className="p-1 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                                      title="Xóa câu này khỏi đề cương"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                              <MathDiagram question={q} compact interactive={false} />
                              {includeAnswers && (
                                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs sm:text-sm text-slate-800">
                                  <div className="font-bold text-emerald-800 mb-1">Lời giải chi tiết:</div>
                                  <MathView text={q.essaySolution || q.explanation} />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {totalItemsCount === 0 && !includeTheory && (
                <div className="py-12 text-center text-sm text-slate-500">
                  Hãy bật phần tóm tắt lý thuyết hoặc chọn ít nhất 1 bài tập ở bảng cấu hình bên trái để xem trước đề cương.
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      <StudyGuideAddQuestionModal
        isOpen={showAddQuestionModal}
        onClose={() => setShowAddQuestionModal(false)}
        existingQuestions={guideInteractiveQuestions}
        defaultChapterTitle={scopeLabel}
        initialTab="manual"
        title="Thêm câu hỏi vào Đề cương chi tiết"
        subtitle="Nhập thủ công câu hỏi mới (hỗ trợ KaTeX) hoặc chọn thêm trực tiếp từ Ngân hàng đề."
        onAddQuestions={handleAddManualQuestions}
      />

      {onPushToOnlineRoom && (
        <StudyGuideOnlineExamModal
          isOpen={showOnlineExamModal}
          onClose={() => setShowOnlineExamModal(false)}
          studyGuideTitle={studyGuideData.title}
          scopeLabel={studyGuideData.scopeLabel}
          guideQuestions={guideInteractiveQuestions}
          reserveScopeQuestions={reserveScopeQuestions}
          onConfirmPush={(draft) => {
            setShowOnlineExamModal(false);
            onPushToOnlineRoom(draft);
          }}
        />
      )}
    </div>
  );
};
