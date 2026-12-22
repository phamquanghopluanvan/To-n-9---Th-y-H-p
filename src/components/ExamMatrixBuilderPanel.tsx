import React, { useEffect, useMemo, useRef, useState } from 'react';
import { TOAN_9_CHAPTERS } from '../data/toan9Curriculum';
import { formatLessonDisplayTitle } from '../utils/lessonFormat';
import {
  saveCustomQuestionsToFirestore,
  useQuestionBank,
} from '../services/questionBankStore';
import {
  buildAnGiangMatrixReportData,
  buildDefaultTopicInfo,
  buildManualExamDrawResult,
  buildMatrixExamConfig,
  computeMatrixSummary,
  createMatrixRow,
  drawQuestionsFromMatrix,
  evaluateMatrixAvailability,
  EXAM_MATRIX_PRESETS,
  getActiveDifficulties,
  getDifficultyMeta,
  MatrixPoolItem,
  normalizeRowsForLevelMode,
  PART_META,
  QUESTION_TYPES,
  requestAiMatrixShortageFill,
} from '../services/examMatrixService';
import {
  Difficulty,
  ExamConfig,
  ExamMatrixDossier,
  ExamMatrixPresetId,
  ExamMatrixRow,
  MatrixLevelMode,
  MatrixShortageItem,
  MatrixTfCountMode,
  Question,
  QuestionType,
  StudentInfo,
} from '../types/math';
import { formatOnlineExamError, saveExamTemplateToCloud } from '../services/onlineExamService';
import { useAuth } from '../contexts/AuthContext';
import { StudyGuideAddQuestionModal, Write733, check733 } from './StudyGuideAddQuestionModal';
import { MathView } from './MathView';
import {
  DRAFT_STORAGE_KEYS,
  ExamDraftStorageData,
  MatrixSubDraftData,
  readDraftFromStorage,
  writeDraftToStorage,
} from '../utils/draftStorage';
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  Database,
  Eye,
  EyeOff,
  FileDown,
  FileSpreadsheet,
  FileText,
  Grid2x2,
  Layers,
  Loader2,
  Minus,
  PenLine,
  PlayCircle,
  Plus,
  Printer,
  Radio,
  RefreshCw,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Trash2,
} from 'lucide-react';

interface ExamMatrixBuilderPanelProps {
  studentInfo: StudentInfo;
  onStartExam: (config: ExamConfig) => void;
  onOpenStudentModal: () => void;
  onCreateOnlineRoom?: (config: ExamConfig) => void;
  mode?: 'student' | 'teacher';
  matrixStandard?: 'bo_gd' | 'an_giang';
  resetSignal?: number;
  onDraftSaved?: (timestamp: number) => void;
  onDraftCleared?: (notice?: string) => void;
}

const generateRandomCode = () => {
  const prefixes = [1, 2, 3, 4];
  const p = prefixes[Math.floor(Math.random() * prefixes.length)];
  const num = Math.floor(1 + Math.random() * 24)
    .toString()
    .padStart(2, '0');
  return `${p}${num}`;
};

const formatPts = (val: number) => Number(val.toFixed(2)).toString();
const formatCommaPts = (val: number) => {
  if (!Number.isFinite(val)) return '0,0';
  const rounded = Number(val.toFixed(2));
  if (Number.isInteger(rounded)) return `${rounded},0`;
  return rounded.toString().replace('.', ',');
};
const formatPctCommaLocal = (val: number) => {
  if (!Number.isFinite(val)) return '0';
  const rounded = Number(val.toFixed(1));
  return Number.isInteger(rounded) ? String(rounded) : rounded.toString().replace('.', ',');
};

const CURRENT_AG_FINAL_REVISION = 2;

const isUsableStoredMatrixDraft = (
  sub: MatrixSubDraftData | null | undefined,
  standard: 'bo_gd' | 'an_giang'
): sub is MatrixSubDraftData => {
  if (!sub || !Array.isArray(sub.rows) || sub.rows.length === 0) return false;
  if (standard === 'an_giang' && sub.presetId !== 'custom') {
    if ((sub.presetRevision ?? 0) < CURRENT_AG_FINAL_REVISION) return false;
    if (sub.presetId === 'ag_final_1') {
      if (
        sub.tfCountMode !== 'statement' ||
        sub.rows.length !== 10 ||
        sub.rows[0]?.rowId !== 'ag_f1_u1' ||
        !sub.rows[0]?.topicGroupTitle
      ) {
        return false;
      }
    }
  }
  return true;
};

const isAnGiangGroupedEssay = (
  essayList: Question[],
  dossier: ExamMatrixDossier | null
): boolean => {
  if (!dossier || essayList.length !== 5) return false;
  if (dossier.tfCountMode !== 'statement' && !dossier.config.hasVariablePoints) return false;
  const p4 = essayList[3]?.defaultPoints;
  const p5 = essayList[4]?.defaultPoints;
  return (
    Math.abs((typeof p4 === 'number' ? p4 : 0) - 0.5) < 0.01 &&
    Math.abs((typeof p5 === 'number' ? p5 : 0) - 0.5) < 0.01
  );
};

export const ExamMatrixBuilderPanel: React.FC<ExamMatrixBuilderPanelProps> = ({
  studentInfo,
  onStartExam,
  onOpenStudentModal,
  onCreateOnlineRoom,
  mode = 'teacher',
  matrixStandard = 'bo_gd',
  resetSignal = 0,
  onDraftSaved,
  onDraftCleared,
}) => {
  const { allQuestions, reload } = useQuestionBank();
  const { user, getActiveBranding } = useAuth();
  const activeBranding = getActiveBranding(studentInfo.className);

  const defaultPreset =
    EXAM_MATRIX_PRESETS.find((p) =>
      matrixStandard === 'an_giang' ? p.id === 'ag_final_1' : p.id === 'midterm_1'
    ) || EXAM_MATRIX_PRESETS[0];

  const [initialSubDraft] = useState<MatrixSubDraftData | null>(() => {
    if (mode !== 'teacher') return null;
    const stored = readDraftFromStorage<ExamDraftStorageData>(DRAFT_STORAGE_KEYS.EXAM);
    const candidate = stored?.matrixByStandard?.[matrixStandard];
    return isUsableStoredMatrixDraft(candidate, matrixStandard) ? candidate : null;
  });

  const [presetId, setPresetId] = useState<ExamMatrixPresetId>(
    () => initialSubDraft?.presetId ?? defaultPreset.id
  );
  const [presetRevision, setPresetRevision] = useState<number>(
    () => initialSubDraft?.presetRevision ?? defaultPreset.presetRevision ?? 1
  );
  const [levelMode, setLevelMode] = useState<MatrixLevelMode>(
    () => initialSubDraft?.levelMode ?? defaultPreset.levelMode
  );
  const [tfCountMode, setTfCountMode] = useState<MatrixTfCountMode>(
    () => initialSubDraft?.tfCountMode ?? defaultPreset.tfCountMode ?? 'question'
  );
  const [matrixNotes, setMatrixNotes] = useState<string[]>(
    () => initialSubDraft?.matrixNotes ?? defaultPreset.matrixNotes ?? []
  );
  const [headerAgencyLine, setHeaderAgencyLine] = useState<string>(
    () => initialSubDraft?.headerAgencyLine ?? 'SỞ GIÁO DỤC VÀ ĐÀO TẠO AN GIANG'
  );
  const [schoolYear, setSchoolYear] = useState<string>(
    () => initialSubDraft?.schoolYear ?? '2026-2027'
  );
  const [rows, setRows] = useState<ExamMatrixRow[]>(
    () => initialSubDraft?.rows ?? defaultPreset.buildRows()
  );
  const [pointsPerType, setPointsPerType] = useState<Record<QuestionType, number>>(() =>
    initialSubDraft?.pointsPerType
      ? { ...initialSubDraft.pointsPerType }
      : { ...defaultPreset.pointsPerType }
  );
  const [examTitle, setExamTitle] = useState<string>(
    () => initialSubDraft?.examTitle ?? defaultPreset.examTitle
  );
  const [examCode, setExamCode] = useState<string>(
    () => initialSubDraft?.examCode ?? generateRandomCode()
  );
  const [durationMinutes, setDurationMinutes] = useState<number>(
    () => initialSubDraft?.durationMinutes ?? defaultPreset.durationMinutes
  );
  const [maxViolations, setMaxViolations] = useState<number>(
    () => initialSubDraft?.maxViolations ?? 3
  );
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(
    () => initialSubDraft?.shuffleQuestions ?? true
  );
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(
    () => initialSubDraft?.shuffleOptions ?? true
  );
  const [expandedSpecRowId, setExpandedSpecRowId] = useState<string | null>(null);

  // Extra pool populated by AI shortage filler or bank/study-guide manual picks
  const [extraPool, setExtraPool] = useState<MatrixPoolItem[]>(
    () => initialSubDraft?.extraPool ?? []
  );
  const [aiGeneratedBatch, setAiGeneratedBatch] = useState<Question[]>(
    () => initialSubDraft?.aiGeneratedBatch ?? []
  );
  const [isGeneratingAi, setIsGeneratingAi] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccessMsg, setAiSuccessMsg] = useState<string | null>(null);
  const [isSavingAiToBank, setIsSavingAiToBank] = useState<boolean>(false);
  const [savedAiNotice, setSavedAiNotice] = useState<string | null>(null);

  // Bank/Study Guide Picker & Manual Exam Composer state
  const [isPickerOpen, setIsPickerOpen] = useState<boolean>(false);
  const [pickerMode, setPickerMode] = useState<'manual' | 'shortage'>('manual');
  const [pickerTargetShortage, setPickerTargetShortage] = useState<MatrixShortageItem | null>(
    null
  );
  const [manualFilterType, setManualFilterType] = useState<'all' | QuestionType>('all');
  const [showManualAnswers, setShowManualAnswers] = useState<boolean>(true);
  const [isManualPreviewCollapsed, setIsManualPreviewCollapsed] = useState<boolean>(false);

  // Generated Dossier & Preview
  const [dossier, setDossier] = useState<ExamMatrixDossier | null>(
    () => initialSubDraft?.dossier ?? null
  );
  const [previewTab, setPreviewTab] = useState<'matrix' | 'paper' | 'spec' | 'answer'>(
    () => initialSubDraft?.previewTab ?? 'paper'
  );
  const [drawWarning, setDrawWarning] = useState<string | null>(null);

  // Export & Save Template states
  const [exportingMode, setExportingMode] = useState<
    | 'none'
    | 'dossier_word'
    | 'dossier_pdf'
    | 'paper_word'
    | 'paper_word_key'
    | 'paper_pdf'
    | 'paper_pdf_key'
  >('none');
  const [exportError, setExportError] = useState<string | null>(null);
  const [isSavingTemplate, setIsSavingTemplate] = useState<boolean>(false);
  const [templateSavedMsg, setTemplateSavedMsg] = useState<string | null>(null);

  const suppressNextAutoSaveRef = useRef(false);
  const prevMatrixStandardRef = useRef(matrixStandard);
  const prevResetSignalRef = useRef(resetSignal);
  const autoGeneratedKeyRef = useRef<string | null>(null);

  const activeDifficulties = useMemo(() => getActiveDifficulties(levelMode), [levelMode]);

  const summary = useMemo(
    () => computeMatrixSummary(rows, pointsPerType, levelMode, tfCountMode),
    [rows, pointsPerType, levelMode, tfCountMode]
  );

  const availability = useMemo(
    () => evaluateMatrixAvailability(rows, allQuestions, extraPool, levelMode, tfCountMode),
    [rows, allQuestions, extraPool, levelMode, tfCountMode]
  );

  const activePresetMeta = useMemo(
    () => EXAM_MATRIX_PRESETS.find((p) => p.id === presetId) || EXAM_MATRIX_PRESETS[0],
    [presetId]
  );

  const applyPresetValues = (found: (typeof EXAM_MATRIX_PRESETS)[number]) => {
    setPresetId(found.id);
    setPresetRevision(found.presetRevision ?? CURRENT_AG_FINAL_REVISION);
    setLevelMode(found.levelMode);
    setTfCountMode(found.tfCountMode ?? 'question');
    setMatrixNotes(found.matrixNotes ? [...found.matrixNotes] : []);
    if (found.isAnGiang) {
      setHeaderAgencyLine('SỞ GIÁO DỤC VÀ ĐÀO TẠO AN GIANG');
    }
    setRows(found.buildRows());
    setPointsPerType({ ...found.pointsPerType });
    setExamTitle(found.examTitle);
    setDurationMinutes(found.durationMinutes);
    setDossier(null);
    setDrawWarning(null);
    setAiError(null);
    setAiSuccessMsg(null);
    autoGeneratedKeyRef.current = null;
  };

  const handleSelectPreset = (id: ExamMatrixPresetId) => {
    const found = EXAM_MATRIX_PRESETS.find((p) => p.id === id);
    if (!found) return;
    applyPresetValues(found);
  };

  // Switch cleanly between Bộ GD & An Giang without clobbering valid saved sub-drafts
  useEffect(() => {
    if (prevMatrixStandardRef.current === matrixStandard) return;
    prevMatrixStandardRef.current = matrixStandard;
    suppressNextAutoSaveRef.current = true;
    autoGeneratedKeyRef.current = null;

    const rawStoredSub =
      mode === 'teacher'
        ? readDraftFromStorage<ExamDraftStorageData>(DRAFT_STORAGE_KEYS.EXAM)?.matrixByStandard?.[
            matrixStandard
          ]
        : null;
    const storedSub = isUsableStoredMatrixDraft(rawStoredSub, matrixStandard)
      ? rawStoredSub
      : null;

    if (storedSub) {
      setPresetId(storedSub.presetId);
      setPresetRevision(storedSub.presetRevision ?? CURRENT_AG_FINAL_REVISION);
      setLevelMode(storedSub.levelMode);
      setTfCountMode(storedSub.tfCountMode ?? 'question');
      setMatrixNotes(storedSub.matrixNotes ? [...storedSub.matrixNotes] : []);
      setHeaderAgencyLine(storedSub.headerAgencyLine);
      setSchoolYear(storedSub.schoolYear);
      setRows(storedSub.rows);
      setPointsPerType({ ...storedSub.pointsPerType });
      setExamTitle(storedSub.examTitle);
      setExamCode(storedSub.examCode);
      setDurationMinutes(storedSub.durationMinutes);
      setMaxViolations(storedSub.maxViolations);
      setShuffleQuestions(storedSub.shuffleQuestions);
      setShuffleOptions(storedSub.shuffleOptions);
      setExtraPool(storedSub.extraPool || []);
      setAiGeneratedBatch(storedSub.aiGeneratedBatch || []);
      setDossier(storedSub.dossier || null);
      setPreviewTab(storedSub.previewTab || 'paper');
      setDrawWarning(null);
      setAiError(null);
      setAiSuccessMsg(null);
      return;
    }

    const fallbackPreset =
      EXAM_MATRIX_PRESETS.find((p) =>
        matrixStandard === 'an_giang' ? p.id === 'ag_final_1' : p.id === 'midterm_1'
      ) || EXAM_MATRIX_PRESETS[0];
    applyPresetValues(fallbackPreset);
    setExtraPool([]);
    setAiGeneratedBatch([]);
    setMaxViolations(3);
    setShuffleQuestions(true);
    setShuffleOptions(true);
    setPreviewTab('paper');
  }, [matrixStandard, mode]);

  // Reset when parent triggers "Xóa nháp & Làm lại từ đầu"
  useEffect(() => {
    if (resetSignal === prevResetSignalRef.current) return;
    prevResetSignalRef.current = resetSignal;
    pendingMatrixSaveRef.current = null;
    suppressNextAutoSaveRef.current = true;
    autoGeneratedKeyRef.current = null;

    const freshPreset =
      EXAM_MATRIX_PRESETS.find((p) =>
        matrixStandard === 'an_giang' ? p.id === 'ag_final_1' : p.id === 'midterm_1'
      ) || EXAM_MATRIX_PRESETS[0];
    applyPresetValues(freshPreset);
    setExamCode(generateRandomCode());
    setSchoolYear('2026-2027');
    setMaxViolations(3);
    setShuffleQuestions(true);
    setShuffleOptions(true);
    setExtraPool([]);
    setAiGeneratedBatch([]);
    setSavedAiNotice(null);
    setPreviewTab('paper');
  }, [resetSignal, matrixStandard]);

  const matrixSubDraftPayload = useMemo<MatrixSubDraftData>(
    () => ({
      presetId,
      presetRevision,
      levelMode,
      tfCountMode,
      matrixNotes,
      headerAgencyLine,
      schoolYear,
      rows,
      pointsPerType,
      examTitle,
      examCode,
      durationMinutes,
      maxViolations,
      shuffleQuestions,
      shuffleOptions,
      extraPool,
      aiGeneratedBatch,
      dossier,
      previewTab,
    }),
    [
      presetId,
      presetRevision,
      levelMode,
      tfCountMode,
      matrixNotes,
      headerAgencyLine,
      schoolYear,
      rows,
      pointsPerType,
      examTitle,
      examCode,
      durationMinutes,
      maxViolations,
      shuffleQuestions,
      shuffleOptions,
      extraPool,
      aiGeneratedBatch,
      dossier,
      previewTab,
    ]
  );

  const serializedMatrixDraft = useMemo(
    () => JSON.stringify(matrixSubDraftPayload),
    [matrixSubDraftPayload]
  );
  const prevSerializedMatrixRef = useRef<string>(serializedMatrixDraft);
  const pendingMatrixSaveRef = useRef<{
    standard: 'bo_gd' | 'an_giang';
    payload: MatrixSubDraftData;
    savedAt: number;
  } | null>(null);

  useEffect(() => {
    if (mode !== 'teacher') return;
    if (suppressNextAutoSaveRef.current) {
      suppressNextAutoSaveRef.current = false;
      prevSerializedMatrixRef.current = serializedMatrixDraft;
      return;
    }
    if (serializedMatrixDraft === prevSerializedMatrixRef.current) return;
    prevSerializedMatrixRef.current = serializedMatrixDraft;

    const now = Date.now();
    const targetStandard = matrixStandard;
    const payloadSnapshot = matrixSubDraftPayload;
    pendingMatrixSaveRef.current = {
      standard: targetStandard,
      payload: payloadSnapshot,
      savedAt: now,
    };

    const persistNow = () => {
      const existing =
        readDraftFromStorage<ExamDraftStorageData>(DRAFT_STORAGE_KEYS.EXAM) || {};
      writeDraftToStorage<ExamDraftStorageData>(DRAFT_STORAGE_KEYS.EXAM, {
        ...existing,
        builderMode: targetStandard,
        matrixByStandard: {
          ...(existing.matrixByStandard || {}),
          [targetStandard]: payloadSnapshot,
        },
        savedAt: now,
        isDirty: true,
      });
    };

    onDraftSaved?.(now);
    const timer = window.setTimeout(() => {
      persistNow();
      pendingMatrixSaveRef.current = null;
    }, 150);

    return () => {
      window.clearTimeout(timer);
      if (pendingMatrixSaveRef.current) {
        const p = pendingMatrixSaveRef.current;
        const existing =
          readDraftFromStorage<ExamDraftStorageData>(DRAFT_STORAGE_KEYS.EXAM) || {};
        writeDraftToStorage<ExamDraftStorageData>(DRAFT_STORAGE_KEYS.EXAM, {
          ...existing,
          builderMode: p.standard,
          matrixByStandard: {
            ...(existing.matrixByStandard || {}),
            [p.standard]: p.payload,
          },
          savedAt: p.savedAt,
          isDirty: true,
        });
        pendingMatrixSaveRef.current = null;
      }
    };
  }, [serializedMatrixDraft, matrixSubDraftPayload, matrixStandard, mode, onDraftSaved]);

  const handleSwitchLevelMode = (nextMode: MatrixLevelMode) => {
    if (nextMode === levelMode) return;
    setLevelMode(nextMode);
    if (nextMode === '3_levels') {
      setRows((prev) => normalizeRowsForLevelMode(prev, '3_levels'));
    } else {
      setTfCountMode('question');
    }
    setDossier(null);
    setDrawWarning(null);
  };

  const handleUpdateCellCount = (
    rowId: string,
    diff: Difficulty,
    type: QuestionType,
    rawVal: string | number
  ) => {
    const parsed = typeof rawVal === 'number' ? rawVal : parseInt(rawVal, 10) || 0;
    const val = Math.max(0, Math.min(20, parsed));
    setRows((prev) =>
      prev.map((r) =>
        r.rowId !== rowId
          ? r
          : {
              ...r,
              levels: {
                ...r.levels,
                [diff]: {
                  ...r.levels[diff],
                  [type]: val,
                },
              },
            }
      )
    );
    setDossier(null);
    setDrawWarning(null);
  };

  const handleStepCellCount = (
    rowId: string,
    diff: Difficulty,
    type: QuestionType,
    delta: number
  ) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.rowId !== rowId) return r;
        const curr = r.levels[diff]?.[type] || 0;
        const next = Math.max(0, Math.min(20, curr + delta));
        return {
          ...r,
          levels: {
            ...r.levels,
            [diff]: {
              ...r.levels[diff],
              [type]: next,
            },
          },
        };
      })
    );
    setDossier(null);
    setDrawWarning(null);
  };

  const handleRowChapterChange = (rowId: string, newChapterId: string) => {
    const info = buildDefaultTopicInfo(newChapterId, 'all');
    setRows((prev) =>
      prev.map((r) =>
        r.rowId !== rowId
          ? r
          : {
              ...r,
              chapterId: newChapterId,
              lessonId: 'all',
              lessonIds: undefined,
              topicGroupId: undefined,
              topicGroupTitle: undefined,
              unitLabel: undefined,
              cellPoints: undefined,
              essayOrder: undefined,
              topicLabel: info.topicLabel,
              specObjective: info.specObjective,
            }
      )
    );
    setPresetId('custom');
    setDossier(null);
  };

  const handleRowLessonChange = (rowId: string, newLessonId: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.rowId !== rowId) return r;
        const info = buildDefaultTopicInfo(r.chapterId, newLessonId);
        return {
          ...r,
          lessonId: newLessonId,
          lessonIds: undefined,
          topicGroupId: undefined,
          topicGroupTitle: undefined,
          unitLabel: undefined,
          cellPoints: undefined,
          essayOrder: undefined,
          topicLabel: info.topicLabel,
          specObjective: info.specObjective,
        };
      })
    );
    setPresetId('custom');
    setDossier(null);
  };

  const handleRowObjectiveChange = (rowId: string, newObjective: string) => {
    setRows((prev) =>
      prev.map((r) => (r.rowId !== rowId ? r : { ...r, specObjective: newObjective }))
    );
    setDossier((prev) =>
      prev
        ? {
            ...prev,
            rows: prev.rows.map((r) =>
              r.rowId === rowId ? { ...r, specObjective: newObjective } : r
            ),
          }
        : null
    );
  };

  const handleAddRow = () => {
    const usedChapters = new Set(rows.map((r) => r.chapterId));
    const nextChap =
      TOAN_9_CHAPTERS.find((c) => !usedChapters.has(c.id)) || TOAN_9_CHAPTERS[0];
    setRows((prev) => [...prev, createMatrixRow(nextChap.id, 'all')]);
    setPresetId('custom');
    setDossier(null);
  };

  const handleRemoveRow = (rowId: string) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.rowId !== rowId));
    setDossier(null);
  };

  const handleFillShortagesWithAi = async (targetShortages?: MatrixShortageItem[]) => {
    const list = targetShortages && targetShortages.length > 0 ? targetShortages : availability.shortages;
    if (list.length === 0 || isGeneratingAi) return;
    setIsGeneratingAi(true);
    setAiError(null);
    setAiSuccessMsg(null);
    setSavedAiNotice(null);
    try {
      const { items } = await requestAiMatrixShortageFill(list);
      if (items.length === 0) {
        setAiError('AI chưa trả về câu hỏi phù hợp. Vui lòng thử lại.');
        return;
      }
      setExtraPool((prev) => [...prev, ...items]);
      setAiGeneratedBatch((prev) => [...prev, ...items.map((x) => x.question)]);
      setAiSuccessMsg(`Đã sinh thành công ${items.length} câu hỏi chuẩn KaTeX bù đúng các ô còn thiếu!`);
      setDrawWarning(null);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Hệ thống AI đang bận, vui lòng đợi vài giây rồi bấm Bù câu bằng AI lại nhé!'
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleSaveAiQuestionsToBank = async () => {
    if (aiGeneratedBatch.length === 0 || isSavingAiToBank) return;
    if (!user) {
      setAiError('Vui lòng đăng nhập tài khoản Giáo viên để lưu vào kho câu hỏi.');
      return;
    }
    setIsSavingAiToBank(true);
    setAiError(null);
    try {
      const { savedCount } = await saveCustomQuestionsToFirestore(aiGeneratedBatch, user);
      await reload();
      setSavedAiNotice(`Đã lưu ${savedCount} câu hỏi AI vào Kho Ngân hàng Firestore!`);
      setAiGeneratedBatch([]);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Không thể lưu vào kho câu hỏi lúc này. Vui lòng đăng nhập tài khoản Giáo viên.'
      );
    } finally {
      setIsSavingAiToBank(false);
    }
  };

  const handleOpenManualComposer = () => {
    setPickerMode('manual');
    setPickerTargetShortage(null);
    setIsPickerOpen(true);
  };

  const handleOpenPickerForShortage = (shortage?: MatrixShortageItem) => {
    setPickerMode('shortage');
    setPickerTargetShortage(shortage || availability.shortages[0] || null);
    setIsPickerOpen(true);
  };

  const handleAddFromPicker = (picked: Question[]) => {
    if (picked.length === 0) return;

    if (pickerMode === 'manual') {
      const existingIds = new Set(extraPool.map((item) => item.question.id));
      const newItems: MatrixPoolItem[] = [];
      picked.forEach((origQ) => {
        if (!existingIds.has(origQ.id)) {
          existingIds.add(origQ.id);
          newItems.push({ question: origQ });
        }
      });

      if (newItems.length === 0) {
        setAiSuccessMsg('Các câu hỏi được chọn đã có sẵn trong danh sách Sinh đề thủ công.');
        return;
      }

      const nextPool = [...extraPool, ...newItems];
      setExtraPool(nextPool);
      setIsManualPreviewCollapsed(false);
      setDrawWarning(null);
      setAiSuccessMsg(
        `Đã thêm ${newItems.length} câu hỏi vào danh sách Sinh đề thủ công (xem trước ngay bên dưới).`
      );
      if (dossier?.isManual) {
        setDossier(null);
      }
      return;
    }

    // Shortage fill mode: Clone & map picked questions cleanly into extraPool targeting open shortage slots
    const mappedItems: MatrixPoolItem[] = [];
    const remainingShortages = availability.shortages.map((s) => ({ ...s }));

    picked.forEach((origQ, idx) => {
      let target =
        pickerTargetShortage && pickerTargetShortage.missing > 0
          ? remainingShortages.find(
              (s) =>
                s.rowId === pickerTargetShortage.rowId &&
                s.difficulty === pickerTargetShortage.difficulty &&
                s.type === pickerTargetShortage.type &&
                s.missing > 0
            )
          : undefined;

      if (!target) {
        target = remainingShortages.find((s) => s.type === origQ.type && s.missing > 0);
      }
      if (!target) {
        target = remainingShortages.find((s) => s.missing > 0);
      }

      if (target) {
        target.missing -= 1;
        const cloned: Question = {
          ...origQ,
          id: `${origQ.id}_slot_${Date.now()}_${idx}`,
          chapterId: target.chapterId,
          lessonId: target.lessonId || origQ.lessonId,
          difficulty: target.difficulty,
          type: origQ.type === target.type ? origQ.type : origQ.type,
        };
        mappedItems.push({ question: cloned, assignedRowId: target.rowId });
      } else {
        mappedItems.push({ question: origQ });
      }
    });

    setExtraPool((prev) => [...prev, ...mappedItems]);
    setIsManualPreviewCollapsed(false);
    setAiSuccessMsg(`Đã nạp thêm ${mappedItems.length} câu hỏi từ Kho / Đề cương vào ma trận.`);
  };

  const handleRemoveExtraQuestion = (questionId: string) => {
    setExtraPool((prev) => prev.filter((item) => item.question.id !== questionId));
    setAiGeneratedBatch((prev) => prev.filter((q) => q.id !== questionId));
    if (dossier?.isManual) {
      setDossier(null);
    }
  };

  const handleChangeExtraDifficulty = (questionId: string, nextDiff: Difficulty) => {
    setExtraPool((prev) =>
      prev.map((item) =>
        item.question.id === questionId
          ? { ...item, question: { ...item.question, difficulty: nextDiff } }
          : item
      )
    );
    if (dossier?.isManual) {
      setDossier(null);
    }
  };

  const handleClearExtraPool = () => {
    setExtraPool([]);
    setAiGeneratedBatch([]);
    setAiSuccessMsg(null);
    setSavedAiNotice(null);
    if (dossier?.isManual) {
      setDossier(null);
    }
  };

  const handleGenerateManualExam = (overrideCode?: string) => {
    if (extraPool.length === 0) {
      setDrawWarning('Vui lòng thêm ít nhất 1 câu hỏi qua mục "Sinh đề thủ công" trước khi tạo đề.');
      return;
    }

    if(audit734(extraPool).some(a=>a.fatal)){setDrawWarning('Mở Biên tập đề để sửa câu thiếu dữ liệu hoặc trùng mã.');return;}
    const codeToUse = (overrideCode ?? examCode).trim() || '101';
    const manualResult = buildManualExamDrawResult({
      questions: extraPool.map((item) => item.question),
      examCode: codeToUse,
      shuffleQuestions,
      shuffleOptions,
      levelMode,
    });

    setDrawWarning(null);
    const isAnGiangDossier = matrixStandard === 'an_giang' || levelMode === '3_levels';
    const effectiveAgencyLine = isAnGiangDossier
      ? headerAgencyLine.trim() || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO AN GIANG'
      : undefined;

    const config = buildMatrixExamConfig({
      title: examTitle,
      examCode: codeToUse,
      durationMinutes,
      maxViolations,
      shuffleQuestions,
      shuffleOptions,
      pointsPerType,
      questions: manualResult.questions,
      presetLabel: 'Sinh đề thủ công',
      headerAgencyLine: effectiveAgencyLine,
      schoolYear: schoolYear.trim() || '2026-2027',
      isAnGiangFormat: isAnGiangDossier,
      teacherBranding: activeBranding,
    });

    setDossier({
      presetId: 'custom',
      presetLabel: 'Sinh đề thủ công',
      levelMode,
      headerAgencyLine: effectiveAgencyLine,
      schoolYear: schoolYear.trim() || '2026-2027',
      rows: manualResult.rows,
      pointsPerType: { ...pointsPerType },
      config,
      assignments: manualResult.assignments,
      isManual: true,
    });
    setExportError(null);
  };

  const handleGenerateMatrixExam = (overrideCode?: string) => {
    if (summary.totalQuestions <= 0) {
      setDrawWarning('Vui lòng nhập ít nhất 1 câu hỏi vào bảng ma trận.');
      return;
    }

    const codeToUse = (overrideCode ?? examCode).trim() || '101';
    const effectiveRows = normalizeRowsForLevelMode(rows, levelMode);
    const result = drawQuestionsFromMatrix({
      rows: effectiveRows,
      bank: allQuestions,
      extraItems: extraPool,
      examCode: codeToUse,
      shuffleQuestions,
      shuffleOptions,
      levelMode,
      tfCountMode,
      pointsPerType,
    });

    if (result.shortages.length > 0) {
      setDrawWarning(
        `Hiện vẫn còn thiếu ${availability.totalMissing} câu hỏi trong ngân hàng. Vui lòng bấm "Bù tất cả câu thiếu bằng AI" hoặc "Lấy thêm từ Ngân hàng / Đề cương" trước khi sinh đề chuẩn.`
      );
      return;
    }

    setDrawWarning(null);
    const isAnGiangDossier = matrixStandard === 'an_giang' || levelMode === '3_levels';
    const effectiveAgencyLine = isAnGiangDossier
      ? headerAgencyLine.trim() || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO AN GIANG'
      : undefined;
    const hasVariablePoints =
      tfCountMode === 'statement' ||
      effectiveRows.some((r) => Boolean(r.cellPoints || r.essayOrder !== undefined));

    const config = buildMatrixExamConfig({
      title: examTitle,
      examCode: codeToUse,
      durationMinutes,
      maxViolations,
      shuffleQuestions,
      shuffleOptions,
      pointsPerType,
      questions: result.questions,
      presetLabel: activePresetMeta.label,
      headerAgencyLine: effectiveAgencyLine,
      schoolYear: schoolYear.trim() || '2026-2027',
      isAnGiangFormat: isAnGiangDossier,
      hasVariablePoints,
      teacherBranding: activeBranding,
    });

    setDossier({
      presetId,
      presetLabel: activePresetMeta.label,
      levelMode,
      tfCountMode,
      matrixNotes: matrixNotes.length > 0 ? [...matrixNotes] : undefined,
      headerAgencyLine: effectiveAgencyLine,
      schoolYear: schoolYear.trim() || '2026-2027',
      rows: effectiveRows.map((r) => ({ ...r })),
      pointsPerType: { ...pointsPerType },
      config,
      assignments: result.assignments,
      isManual: false,
    });
    setExportError(null);
  };

  // Auto-generate initial exam paper once for An Giang presets when opening cleanly without a saved dossier
  useEffect(() => {
    const key = `${matrixStandard}:${presetId}`;
    if (matrixStandard !== 'an_giang') return;
    if (dossier || drawWarning || extraPool.length > 0) return;
    if (allQuestions.length === 0 || availability.totalMissing > 0) return;
    if (autoGeneratedKeyRef.current === key) return;
    autoGeneratedKeyRef.current = key;
    handleGenerateMatrixExam();
  });

  const handleExport = async (
    target:
      | 'dossier_word'
      | 'dossier_pdf'
      | 'paper_word'
      | 'paper_word_key'
      | 'paper_pdf'
      | 'paper_pdf_key'
  ) => {
    if (!dossier || exportingMode !== 'none') return;
    setExportError(null);
    setExportingMode(target);
    try {
      if (target === 'dossier_word') {
        await (await import('../services/wordExportService')).exportMatrixDossierToWord(dossier, { includeAnswerKey: true });
      } else if (target === 'dossier_pdf') {
        await (await import('../services/pdfExportService')).exportMatrixDossierToPdf(dossier, { includeAnswerKey: true });
      } else if (target === 'paper_word') {
        await (await import('../services/wordExportService')).exportExamPaperToWord(dossier.config, { includeAnswerKey: false });
      } else if (target === 'paper_word_key') {
        await (await import('../services/wordExportService')).exportExamPaperToWord(dossier.config, { includeAnswerKey: true });
      } else if (target === 'paper_pdf') {
        await (await import('../services/pdfExportService')).exportExamPaperToPdf(dossier.config, { includeAnswerKey: false });
      } else if (target === 'paper_pdf_key') {
        await (await import('../services/pdfExportService')).exportExamPaperToPdf(dossier.config, { includeAnswerKey: true });
      }
    } catch (err) {
      console.error('Matrix export failed:', err);
      setExportError('Không thể xuất file lúc này. Vui lòng thử lại.');
    } finally {
      setExportingMode('none');
    }
  };

  const handleStartPracticeWithMatrix = () => {
    if (!dossier) return;
    if (!studentInfo.fullName || !studentInfo.className) {
      onOpenStudentModal();
      return;
    }
    onStartExam(dossier.config);
  };

  const manualSummary = useMemo(() => {
    const counts: Record<QuestionType, number> = {
      mcq: 0,
      true_false: 0,
      short_answer: 0,
      essay: 0,
    };
    let totalPoints = 0;
    extraPool.forEach(({ question }) => {
      counts[question.type] = (counts[question.type] || 0) + 1;
      totalPoints += Number(pointsPerType[question.type]) || 0;
    });
    return {
      counts,
      totalCount: extraPool.length,
      totalPoints: Number(totalPoints.toFixed(2)),
    };
  }, [extraPool, pointsPerType]);

  const filteredExtraPool = useMemo(() => {
    if (manualFilterType === 'all') return extraPool;
    return extraPool.filter((item) => item.question.type === manualFilterType);
  }, [extraPool, manualFilterType]);

  const previewQuestionsByPart = useMemo(() => {
    if (!dossier) return null;
    const qs = dossier.config.customQuestions || [];
    return {
      mcq: qs.filter((q) => q.type === 'mcq'),
      true_false: qs.filter((q) => q.type === 'true_false'),
      short_answer: qs.filter((q) => q.type === 'short_answer'),
      essay: qs.filter((q) => q.type === 'essay'),
    };
  }, [dossier]);

  const previewPartTotals = useMemo(() => {
    if (!dossier || !previewQuestionsByPart) return null;
    const hasVar = Boolean(dossier.config.hasVariablePoints || dossier.tfCountMode === 'statement');
    const sumPart = (list: Question[], fallbackUnit: number) =>
      hasVar
        ? Number(list.reduce((s, q) => s + (typeof q.defaultPoints === 'number' ? q.defaultPoints : fallbackUnit), 0).toFixed(2))
        : Number((list.length * fallbackUnit).toFixed(2));
    return {
      mcq: sumPart(previewQuestionsByPart.mcq, dossier.pointsPerType.mcq),
      true_false: sumPart(previewQuestionsByPart.true_false, dossier.pointsPerType.true_false),
      short_answer: sumPart(previewQuestionsByPart.short_answer, dossier.pointsPerType.short_answer),
      essay: sumPart(previewQuestionsByPart.essay, dossier.pointsPerType.essay),
    };
  }, [dossier, previewQuestionsByPart]);

  const previewGroupedEssay4ab = useMemo(
    () => (previewQuestionsByPart ? isAnGiangGroupedEssay(previewQuestionsByPart.essay, dossier) : false),
    [previewQuestionsByPart, dossier]
  );

  const previewPaperCountLabel = useMemo(() => {
    if (!previewQuestionsByPart) return '0 câu';
    const mcqC = previewQuestionsByPart.mcq.length;
    const tfC = previewQuestionsByPart.true_false.length;
    const saC = previewQuestionsByPart.short_answer.length;
    const essayItems = previewQuestionsByPart.essay.length;
    const essayBai = previewGroupedEssay4ab ? 4 : essayItems;
    const totalCau = mcqC + tfC + saC + essayBai;
    const totalY = mcqC + tfC * 4 + saC + essayItems;
    if (totalY !== totalCau) {
      return `${totalCau} câu · ${totalY} ý`;
    }
    return `${totalCau} câu`;
  }, [previewQuestionsByPart, previewGroupedEssay4ab]);

  const previewAnGiangReport = useMemo(() => {
    if (!dossier || dossier.levelMode !== '3_levels') return null;
    return buildAnGiangMatrixReportData(
      dossier.rows,
      dossier.pointsPerType,
      dossier.assignments,
      dossier.tfCountMode || 'question'
    );
  }, [dossier]);

  return (
    <div className="space-y-6">
      {/* 1. Preset Matrix Templates */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <Grid2x2 className="w-4 h-4 text-blue-600" />
            <span>
              {matrixStandard === 'an_giang'
                ? '1. Chọn Mẫu Ma trận Sở GD & ĐT An Giang'
                : '1. Chọn Mẫu Ma trận chuẩn Bộ GD & ĐT'}
            </span>
          </div>
          <span className="text-[11px] font-medium text-slate-500 tabular-nums">
            Kho hiện có <strong className="text-slate-800">{allQuestions.length}</strong> câu hỏi
            {extraPool.length > 0 && ` (+${extraPool.length} câu bổ sung)`}
          </span>
        </div>

        {matrixStandard === 'an_giang' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {EXAM_MATRIX_PRESETS.filter((p) => p.isAnGiang).map((preset) => {
              const active = presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`p-3.5 rounded-2xl border-2 text-left transition cursor-pointer flex items-center justify-between gap-3 ${
                    active
                      ? 'border-blue-600 bg-blue-50/70 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-blue-300'
                  }`}
                >
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">{preset.shortLabel}</div>
                    <div className="text-[11px] font-medium text-slate-600 mt-1">
                      {preset.badge} · 40% Biết – 30% Hiểu – 30% VD
                    </div>
                  </div>
                  {active ? (
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border-2 border-slate-300 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {EXAM_MATRIX_PRESETS.filter((p) => !p.isAnGiang).map((preset) => {
              const active = presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`p-3 rounded-xl border-2 text-left transition cursor-pointer flex flex-col justify-between gap-1 ${
                    active
                      ? 'border-blue-600 bg-blue-50/70 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <span className="text-[11.5px] font-extrabold text-slate-900">
                      {preset.shortLabel}
                    </span>
                    {active && <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />}
                  </div>
                  <div className="text-[10.5px] font-medium text-slate-600">
                    {preset.badge}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. General Exam Info, An Giang Header & Point Weights */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
          <div className="sm:col-span-6">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Tên bài kiểm tra / Kỳ thi
            </label>
            <input
              type="text"
              value={examTitle}
              onChange={(e) => {
                setExamTitle(e.target.value);
                setDossier(null);
              }}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-semibold text-slate-800"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Mã đề thi</label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={examCode}
                onChange={(e) => {
                  setExamCode(e.target.value);
                  setDossier(null);
                }}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-indigo-700 text-center"
              />
              <button
                type="button"
                onClick={() => {
                  const next = generateRandomCode();
                  setExamCode(next);
                  setDossier(null);
                }}
                title="Sinh mã đề ngẫu nhiên"
                className="p-2 bg-white hover:bg-indigo-50 border border-slate-300 rounded-xl text-indigo-600 cursor-pointer shrink-0"
              >
                <Shuffle className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Thời gian (Phút)
            </label>
            <div className="relative">
              <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="number"
                min={5}
                max={180}
                value={durationMinutes}
                onChange={(e) => {
                  setDurationMinutes(Math.max(5, Math.min(180, parseInt(e.target.value, 10) || 45)));
                  setDossier(null);
                }}
                className="w-full pl-8 pr-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-800 text-center"
              />
            </div>
          </div>
        </div>

        {/* Official Document Header Fields (No cluster label) */}
        {(matrixStandard === 'an_giang' || levelMode === '3_levels') && (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs pt-2 border-t border-slate-200/70">
            <div className="sm:col-span-8">
              <label className="block text-[10.5px] font-bold text-slate-600 mb-1">
                Tiêu ngữ cơ quan ban hành (đề thi &amp; hồ sơ xuất)
              </label>
              <input
                type="text"
                value={headerAgencyLine}
                onChange={(e) => {
                  setHeaderAgencyLine(e.target.value);
                  setDossier(null);
                }}
                placeholder="SỞ GIÁO DỤC VÀ ĐÀO TẠO AN GIANG"
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl font-semibold text-slate-800"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-[10.5px] font-bold text-slate-600 mb-1">
                Năm học
              </label>
              <input
                type="text"
                value={schoolYear}
                onChange={(e) => {
                  setSchoolYear(e.target.value);
                  setDossier(null);
                }}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-800 text-center"
              />
            </div>
          </div>
        )}

        {/* Point Weights & Anti-cheat Options */}
        <div className="pt-3 border-t border-slate-200/80 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          {QUESTION_TYPES.map((t) => (
            <div
              key={t}
              className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2"
            >
              <div>
                <div className="text-[10.5px] font-bold text-slate-700">{PART_META[t].partCode}</div>
                <div className="text-[10px] text-slate-500">{PART_META[t].label}</div>
              </div>
              <div className="w-16 shrink-0">
                <input
                  type="number"
                  min={0}
                  max={10}
                  step={0.05}
                  value={pointsPerType[t]}
                  aria-label={`Điểm mỗi câu ${PART_META[t].partCode}`}
                  onChange={(e) => {
                    const val = Math.max(0, parseFloat(e.target.value) || 0);
                    setPointsPerType((prev) => ({ ...prev, [t]: val }));
                    setDossier(null);
                  }}
                  className="w-full px-2 py-1 bg-slate-50 border border-slate-300 rounded-lg text-center font-bold text-indigo-700 text-xs"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-700">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={shuffleQuestions}
                onChange={(e) => {
                  setShuffleQuestions(e.target.checked);
                  setDossier(null);
                }}
                className="rounded text-indigo-600 w-3.5 h-3.5"
              />
              <span className="font-semibold">Xáo trộn thứ tự câu trong từng phần</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={shuffleOptions}
                onChange={(e) => {
                  setShuffleOptions(e.target.checked);
                  setDossier(null);
                }}
                className="rounded text-indigo-600 w-3.5 h-3.5"
              />
              <span className="font-semibold">Hoán vị đáp án A/B/C/D &amp; Đ/S</span>
            </label>
            <label className="flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
              <span className="font-semibold">Giới hạn chuyển tab:</span>
              <input
                type="number"
                min={1}
                max={10}
                value={maxViolations}
                onChange={(e) => setMaxViolations(Math.max(1, parseInt(e.target.value, 10) || 3))}
                className="w-12 px-1.5 py-0.5 bg-white border border-slate-300 rounded-md text-center font-bold text-rose-700"
              />
            </label>
          </div>
          <div
            className={`px-3 py-1 rounded-xl font-extrabold text-xs border ${
              Math.abs(summary.totalPoints - 10) < 0.01
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-amber-50 border-amber-300 text-amber-800'
            }`}
          >
            Tổng điểm ma trận: {formatPts(summary.totalPoints)} điểm (
            {tfCountMode === 'statement'
              ? `${
                  summary.byPart.mcq.count +
                  Math.ceil(summary.byPart.true_false.count / 4) +
                  summary.byPart.short_answer.count +
                  (summary.byPart.essay.count === 5 &&
                  rows.some((r) => Boolean(r.cellPoints))
                    ? 4
                    : summary.byPart.essay.count)
                } câu · ${summary.totalQuestions} ý`
              : `${summary.totalQuestions} câu`}
            )
          </div>
        </div>
      </div>

      {/* 3. Interactive 2D Matrix Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            2. Bảng Ma trận 2 chiều ({levelMode === '3_levels' ? '3 Mức độ Sở An Giang' : '4 Mức độ Bộ GD&ĐT'} × 4 Phần)
          </div>
          {/* Level Mode Switcher */}
          <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 gap-1">
            <button
              type="button"
              onClick={() => handleSwitchLevelMode('3_levels')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                levelMode === '3_levels'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              3 mức độ (Biết · Hiểu · VD)
            </button>
            <button
              type="button"
              onClick={() => handleSwitchLevelMode('4_levels')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                levelMode === '4_levels'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              4 mức độ (NB · TH · VD · VDC)
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] text-slate-500">
            Bấm nút <strong>- / +</strong> hoặc nhập trực tiếp {tfCountMode === 'statement' ? 'số câu / số ý' : 'số câu'} trong mỗi ô:{' '}
            <strong>I</strong> (TN 4 lựa chọn) · <strong>II</strong> ({tfCountMode === 'statement' ? 'Đúng/Sai tính theo ý' : 'Đúng/Sai'}) ·{' '}
            <strong>III</strong> (Trả lời ngắn) · <strong>IV</strong> (Tự luận).
          </div>
          {tfCountMode === 'statement' && (
            <div className="px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-[11px] text-indigo-900 font-medium">
              <strong>Chuẩn Sở GD An Giang — Cuối HK1:</strong> Ô <strong>P.II (Đúng/Sai)</strong> tính theo <strong>số ý</strong> (0,25đ/ý; 4 ý = 1 câu), Phần IV Tự luận áp dụng phân bổ điểm riêng từng bài (Bài 1: 0,5đ · Bài 2: 0,5đ · Bài 3: 1,0đ · Bài 4a: 0,5đ · Bài 4b: 0,5đ).
            </div>
          )}
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full min-w-[860px] border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="p-2.5 text-left font-bold border-r border-slate-700 w-[250px]">
                  Chương / Bài học (Bản đặc tả)
                </th>
                {activeDifficulties.map((diff) => {
                  const dMeta = getDifficultyMeta(diff, levelMode);
                  return (
                    <th
                      key={diff}
                      className="p-2 text-center font-bold border-r border-slate-700 min-w-[155px]"
                    >
                      <div>{dMeta.label}</div>
                      <div className="text-[10px] font-medium text-slate-300">
                        Chuẩn {dMeta.targetPct}%
                      </div>
                    </th>
                  );
                })}
                <th className="p-2 text-center font-bold w-[105px]">Tổng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.map((row, rowIdx) => {
                const chapterObj = TOAN_9_CHAPTERS.find((c) => c.id === row.chapterId);
                const rowSummary = summary.byRow[row.rowId];
                const isSpecOpen = expandedSpecRowId === row.rowId;

                return (
                  <tr key={row.rowId} className="align-top hover:bg-slate-50/70">
                    {/* Column 1: Topic selector & Spec objective editor */}
                    <td className="p-2.5 border-r border-slate-200 space-y-2">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[10.5px] font-extrabold text-indigo-700">
                          {row.topicGroupTitle ? `Đơn vị #${rowIdx + 1}` : `Mạch #${rowIdx + 1}`}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSpecRowId(isSpecOpen ? null : row.rowId)
                            }
                            className="px-2 py-0.5 text-[10px] font-semibold bg-slate-100 hover:bg-indigo-100 text-slate-700 rounded-md cursor-pointer"
                          >
                            {isSpecOpen ? 'Ẩn đặc tả' : 'Sửa đặc tả'}
                          </button>
                          {rows.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveRow(row.rowId)}
                              title="Xóa hàng này"
                              className="p-1 text-slate-400 hover:text-rose-600 rounded-md cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {(row.topicGroupTitle || row.unitLabel) && (
                        <div className="p-2 rounded-lg bg-indigo-50/60 border border-indigo-200/80 space-y-0.5">
                          {row.topicGroupTitle && (
                            <div className="text-[10px] font-bold text-indigo-700 uppercase tracking-tight">
                              Chủ đề: {row.topicGroupTitle}
                            </div>
                          )}
                          <div className="text-[11px] font-bold text-slate-900 leading-snug">
                            {row.unitLabel || row.topicLabel}
                          </div>
                        </div>
                      )}

                      <select
                        value={row.chapterId}
                        aria-label={`Chọn chương cho hàng ${rowIdx + 1}`}
                        onChange={(e) => handleRowChapterChange(row.rowId, e.target.value)}
                        className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-[11px] font-semibold text-slate-800"
                      >
                        {TOAN_9_CHAPTERS.map((chap) => (
                          <option key={chap.id} value={chap.id}>
                            {chap.term === 'chuyende'
                              ? chap.title
                              : `Ch.${chap.number}: ${chap.title}`}
                          </option>
                        ))}
                      </select>

                      <select
                        value={row.lessonId || 'all'}
                        aria-label={`Chọn bài học cho hàng ${rowIdx + 1}`}
                        onChange={(e) => handleRowLessonChange(row.rowId, e.target.value)}
                        className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[10.5px] text-slate-700"
                      >
                        <option value="all">Toàn bộ Chương (Ưu tiên đa dạng bài)</option>
                        {(chapterObj?.lessons || []).map((les) => (
                          <option key={les.id} value={les.id}>
                            {formatLessonDisplayTitle(les)}
                          </option>
                        ))}
                      </select>

                      {isSpecOpen && (
                        <div className="pt-1">
                          <label className="text-[10px] font-bold text-indigo-800 block mb-1">
                            Yêu cầu cần đạt (Bản đặc tả):
                          </label>
                          <textarea
                            rows={3}
                            value={row.specObjective || ''}
                            onChange={(e) =>
                              handleRowObjectiveChange(row.rowId, e.target.value)
                            }
                            className="w-full p-2 text-[10.5px] bg-indigo-50/40 border border-indigo-200 rounded-lg text-slate-700"
                          />
                        </div>
                      )}
                    </td>

                    {/* Cognitive Level Columns (3 levels or 4 levels) */}
                    {activeDifficulties.map((diff) => {
                      const cellCounts = row.levels[diff];
                      return (
                        <td
                          key={diff}
                          className="p-2 border-r border-slate-200 bg-slate-50/30"
                        >
                          <div className="grid grid-cols-2 gap-1.5">
                            {QUESTION_TYPES.map((type) => {
                              const count = cellCounts[type] || 0;
                              const stat = availability.cellStatus[`${row.rowId}|${diff}|${type}`];
                              const hasShortage = count > 0 && stat && stat.missing > 0;
                              const partCodeShort =
                                type === 'mcq'
                                  ? 'I'
                                  : type === 'true_false'
                                  ? 'II'
                                  : type === 'short_answer'
                                  ? 'III'
                                  : 'IV';
                              const customUnitPts = row.cellPoints?.[diff]?.[type];
                              const partLabel =
                                type === 'true_false' && tfCountMode === 'statement'
                                  ? 'P.II (ý)'
                                  : typeof customUnitPts === 'number'
                                  ? `P.${partCodeShort} (${formatCommaPts(customUnitPts)}đ)`
                                  : `P.${partCodeShort}`;

                              return (
                                <div
                                  key={type}
                                  className={`p-1 rounded-lg border ${
                                    hasShortage
                                      ? 'bg-rose-50 border-rose-400'
                                      : count > 0
                                      ? 'bg-emerald-50/60 border-emerald-300'
                                      : 'bg-white border-slate-200'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[9.5px] font-bold text-slate-600 truncate">
                                      {partLabel}
                                    </span>
                                    {count > 0 && stat && (
                                      <span
                                        className={`text-[9px] font-bold tabular-nums ${
                                          hasShortage ? 'text-rose-700' : 'text-emerald-700'
                                        }`}
                                        title={`Ngân hàng khả dụng: ${stat.available} / Cần: ${count}`}
                                      >
                                        {hasShortage
                                          ? `-${stat.missing}`
                                          : `${stat.available}✓`}
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-0.5 flex items-center gap-0.5">
                                    <button
                                      type="button"
                                      onClick={() => handleStepCellCount(row.rowId, diff, type, -1)}
                                      disabled={count <= 0}
                                      aria-label={`Giảm ${row.topicLabel} - ${diff} - Phần ${partCodeShort}`}
                                      className="w-5 h-6 flex items-center justify-center rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-35 text-slate-700 cursor-pointer shrink-0"
                                    >
                                      <Minus className="w-2.5 h-2.5" />
                                    </button>
                                    <input
                                      type="number"
                                      min={0}
                                      max={20}
                                      value={count}
                                      aria-label={`${row.topicLabel} - ${diff} - Phần ${partCodeShort}`}
                                      onChange={(e) =>
                                        handleUpdateCellCount(row.rowId, diff, type, e.target.value)
                                      }
                                      className={`w-full min-w-0 h-6 text-center rounded text-xs font-extrabold border ${
                                        hasShortage
                                          ? 'border-rose-300 bg-white text-rose-700'
                                          : 'border-slate-200 bg-white text-slate-900'
                                      }`}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleStepCellCount(row.rowId, diff, type, 1)}
                                      aria-label={`Tăng ${row.topicLabel} - ${diff} - Phần ${partCodeShort}`}
                                      className="w-5 h-6 flex items-center justify-center rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 cursor-pointer shrink-0"
                                    >
                                      <Plus className="w-2.5 h-2.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </td>
                      );
                    })}

                    {/* Row Totals */}
                    <td className="p-2.5 text-center bg-slate-50/50">
                      <div className="text-sm font-black text-slate-900 tabular-nums">
                        {rowSummary?.totalCount || 0} câu
                      </div>
                      <div className="text-xs font-bold text-emerald-700 mt-0.5 tabular-nums">
                        {formatPts(rowSummary?.totalPoints || 0)}đ
                      </div>
                      <div className="text-[10px] font-semibold text-slate-500 mt-0.5">
                        ({rowSummary?.pointsPct || 0}%)
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-indigo-50/70 border-t-2 border-indigo-200">
              <tr className="font-bold text-slate-800">
                <td className="p-2.5 border-r border-indigo-200">
                  Tổng số câu · Điểm · Tỉ lệ %
                </td>
                {activeDifficulties.map((diff) => {
                  const ds = summary.byDifficulty[diff];
                  return (
                    <td
                      key={diff}
                      className="p-2 text-center border-r border-indigo-200 tabular-nums"
                    >
                      <div className="text-xs font-extrabold text-indigo-950">
                        {ds.count} câu ({formatPts(ds.points)}đ)
                      </div>
                      <div className="text-[10.5px] font-bold text-indigo-700 mt-0.5">
                        {ds.pointsPct}% điểm · {ds.countPct}% câu
                      </div>
                    </td>
                  );
                })}
                <td className="p-2 text-center tabular-nums">
                  <div className="text-sm font-black text-indigo-900">
                    {summary.totalQuestions} câu
                  </div>
                  <div className="text-xs font-extrabold text-emerald-700">
                    {formatPts(summary.totalPoints)}đ
                  </div>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleAddRow}
            className="px-3.5 py-2 bg-white hover:bg-indigo-50 border border-indigo-300 text-indigo-700 font-bold text-xs rounded-xl transition inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm mạch kiến thức (Chương / Bài học)</span>
          </button>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-semibold">
              P.I (MCQ): {summary.byPart.mcq.count} câu ({formatPts(summary.byPart.mcq.points)}đ)
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-semibold">
              P.II (Đ/S):{' '}
              {tfCountMode === 'statement'
                ? `${summary.byPart.true_false.count} ý (${Math.ceil(summary.byPart.true_false.count / 4)} câu)`
                : `${summary.byPart.true_false.count} câu`}{' '}
              ({formatPts(summary.byPart.true_false.points)}đ)
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-semibold">
              P.III (TLN): {summary.byPart.short_answer.count} câu ({formatPts(summary.byPart.short_answer.points)}đ)
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-semibold">
              P.IV (TL): {summary.byPart.essay.count} {tfCountMode === 'statement' ? 'ý/bài' : 'câu'} ({formatPts(summary.byPart.essay.points)}đ)
            </span>
          </div>
        </div>
      </div>

      {/* 4. Shortage Detection & AI / Study Guide Fill-in Banner */}
      {availability.totalMissing > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-rose-50 border-2 border-rose-300 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-extrabold text-rose-900">
                  Cảnh báo thiếu {availability.totalMissing} câu hỏi trong Ngân hàng đề
                </div>
                <p className="text-xs text-rose-800 mt-0.5">
                  Một số ô trong ma trận chưa đủ số lượng câu hỏi khớp đúng Chương/Bài học, Dạng bài và Mức độ. Thầy/Cô có thể bù tự động bằng AI hoặc lấy thêm từ Kho/Đề cương.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {availability.shortages.map((s) => (
              <div
                key={`${s.rowId}|${s.difficulty}|${s.type}`}
                className="p-2.5 rounded-xl bg-white border border-rose-200 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 truncate">{s.topicLabel}</div>
                  <div className="text-[11px] text-rose-700 font-semibold">
                    {getDifficultyMeta(s.difficulty, levelMode).label} • {PART_META[s.type].label}: Cần{' '}
                    {s.requested}, có {s.available} (<strong>Thiếu {s.missing}</strong>)
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={isGeneratingAi}
                    onClick={() => handleFillShortagesWithAi([s])}
                    className="px-2 py-1 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-[10.5px] rounded-lg cursor-pointer"
                  >
                    Bù AI
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenPickerForShortage(s)}
                    className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[10.5px] rounded-lg cursor-pointer"
                  >
                    Chọn kho
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={isGeneratingAi}
              onClick={() => handleFillShortagesWithAi()}
              className="px-4 py-2.5 bg-linear-to-r from-rose-600 to-indigo-600 hover:from-rose-700 hover:to-indigo-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-sm transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isGeneratingAi ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>
                {isGeneratingAi
                  ? 'AI đang soạn câu hỏi bù vào ma trận...'
                  : `Bù tất cả ${availability.totalMissing} câu thiếu bằng AI`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenPickerForShortage()}
              className="px-4 py-2.5 bg-white hover:bg-slate-50 border border-rose-300 text-rose-800 font-bold text-xs rounded-xl transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Database className="w-4 h-4" />
              <span>Lấy thêm từ Ngân hàng / Đề cương</span>
            </button>
          </div>
        </div>
      )}

      {aiError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
          {aiError}
        </div>
      )}

      {(aiSuccessMsg || savedAiNotice) && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{savedAiNotice || aiSuccessMsg}</span>
          </div>
          {aiGeneratedBatch.length > 0 && user && (
            <button
              type="button"
              disabled={isSavingAiToBank}
              onClick={handleSaveAiQuestionsToBank}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-[11px] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isSavingAiToBank ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <BookmarkPlus className="w-3.5 h-3.5" />
              )}
              <span>Lưu {aiGeneratedBatch.length} câu AI vào Kho Firestore</span>
            </button>
          )}
        </div>
      )}

      {/* 5. Generate Matrix Exam Primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200">
        <div className="text-xs text-slate-600">
          {availability.totalMissing === 0 ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold">
              <CheckCircle2 className="w-4 h-4" />
              Ngân hàng đã đủ 100% số câu cho mọi ô trong ma trận!
            </span>
          ) : (
            <span className="text-rose-700 font-semibold">
              Cần bù thêm {availability.totalMissing} câu hỏi trước khi sinh đề chuẩn ma trận.
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleOpenManualComposer}
            className="px-3.5 py-2.5 bg-white hover:bg-indigo-50 border border-indigo-300 text-indigo-800 font-bold text-xs rounded-xl transition inline-flex items-center gap-1.5 cursor-pointer"
          >
            <PenLine className="w-4 h-4 text-indigo-600" />
            <span>
              Sinh đề thủ công{extraPool.length > 0 ? ` (${extraPool.length})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleGenerateMatrixExam()}
            className="px-6 py-3 bg-linear-to-r from-indigo-600 via-blue-600 to-indigo-700 hover:from-indigo-700 hover:to-blue-800 text-white font-extrabold text-sm rounded-2xl shadow-md hover:shadow-lg transition inline-flex items-center gap-2 cursor-pointer"
          >
            <ClipboardList className="w-5 h-5" />
            <span>Sinh đề theo ma trận</span>
          </button>
        </div>
      </div>

      {/* 5b. Manual Exam Pool Preview & Builder Card (shows whenever questions are added) */}
      {extraPool.length > 0 && (
        <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/40 overflow-hidden">
          <Editor734 pool={extraPool} apply={next=>{setExtraPool(next);setDossier(null);setDrawWarning(null)}} code={examCode} mix={shuffleQuestions} options={shuffleOptions} mode={levelMode} points={pointsPerType} total={manualSummary.totalPoints} stopMix={()=>{setShuffleQuestions(false);setDossier(null)}}/>
          <div className="px-4 py-3.5 bg-white border-b border-indigo-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600 shrink-0" />
                <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
                  Sinh đề thủ công — Xem trước các câu hỏi đã thêm ({manualSummary.totalCount} câu)
                </h4>
                <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-extrabold tabular-nums">
                  {formatPts(manualSummary.totalPoints)} điểm
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-600">
                <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold">
                  P.I (TN): {manualSummary.counts.mcq}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold">
                  P.II (Đ/S): {manualSummary.counts.true_false}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold">
                  P.III (TLN): {manualSummary.counts.short_answer}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold">
                  P.IV (TL): {manualSummary.counts.essay}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleOpenManualComposer}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm câu</span>
              </button>

              <button
                type="button"
                onClick={() => handleGenerateManualExam()}
                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-xs transition inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Tạo &amp; Xuất Đề thủ công</span>
              </button>

              <button
                type="button"
                onClick={() => setShowManualAnswers((prev) => !prev)}
                className="px-2.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-[11px] rounded-xl transition inline-flex items-center gap-1 cursor-pointer"
                title={showManualAnswers ? 'Ẩn đáp án trong xem trước' : 'Hiện đáp án trong xem trước'}
              >
                {showManualAnswers ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showManualAnswers ? 'Ẩn đáp án' : 'Hiện đáp án'}</span>
              </button>

              <button
                type="button"
                onClick={handleClearExtraPool}
                className="px-2.5 py-1.5 bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-[11px] rounded-xl transition inline-flex items-center gap-1 cursor-pointer"
                title="Xóa toàn bộ câu hỏi đã thêm"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa hết</span>
              </button>

              <button
                type="button"
                onClick={() => setIsManualPreviewCollapsed((prev) => !prev)}
                className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition cursor-pointer"
                title={isManualPreviewCollapsed ? 'Mở rộng xem trước' : 'Thu gọn xem trước'}
              >
                {isManualPreviewCollapsed ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronUp className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {!isManualPreviewCollapsed && (
            <div className="p-3.5 sm:p-4 space-y-3">
              {/* Quick type filter tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { key: 'all', label: `Tất cả (${manualSummary.totalCount})` },
                      { key: 'mcq', label: `Trắc nghiệm (${manualSummary.counts.mcq})` },
                      { key: 'true_false', label: `Đúng/Sai (${manualSummary.counts.true_false})` },
                      { key: 'short_answer', label: `Trả lời ngắn (${manualSummary.counts.short_answer})` },
                      { key: 'essay', label: `Tự luận (${manualSummary.counts.essay})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setManualFilterType(tab.key)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                        manualFilterType === tab.key
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-slate-500">
                  Các câu này vừa dùng cho <strong>Đề thủ công</strong>, vừa tự động bù vào Ma trận nếu khớp.
                </span>
              </div>

              {/* Added Questions Math Preview List */}
              {filteredExtraPool.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500 bg-white rounded-xl border border-slate-200">
                  Không có câu hỏi nào thuộc dạng đang lọc.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[440px] overflow-y-auto pr-1">
                  {filteredExtraPool.map((item, idx) => {
                    const q = item.question;
                    const isAiFilled = q.id.startsWith('ai_matrix_') || aiGeneratedBatch.some((a) => a.id === q.id);
                    const isManualComposed = q.id.startsWith('manual_sg_');
                    const chapTitle =
                      TOAN_9_CHAPTERS.find((c) => c.id === q.chapterId)?.title || q.chapterTitle || q.chapterId;

                    return (
                      <div
                        key={q.id}
                        className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-extrabold text-slate-900">Câu #{idx + 1}</span>
                            <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10.5px] font-bold">
                              {PART_META[q.type].label} ({formatPts(pointsPerType[q.type])}đ)
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10.5px] font-semibold">
                              {chapTitle}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                isManualComposed
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                  : isAiFilled
                                    ? 'bg-purple-50 text-purple-800 border border-purple-200'
                                    : 'bg-sky-50 text-sky-800 border border-sky-200'
                              }`}
                            >
                              {isManualComposed ? 'Tự soạn' : isAiFilled ? 'AI bù' : 'Từ kho'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <select
                              value={q.difficulty}
                              aria-label={`Mức độ câu ${idx + 1}`}
                              onChange={(e) =>
                                handleChangeExtraDifficulty(q.id, e.target.value as Difficulty)
                              }
                              className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[10.5px] font-bold text-slate-700"
                            >
                              <option value="NB">Nhận biết (NB)</option>
                              <option value="TH">Thông hiểu (TH)</option>
                              <option value="VD">Vận dụng (VD)</option>
                              <option value="VDC">Vận dụng cao (VDC)</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => handleRemoveExtraQuestion(q.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                              title="Xóa câu này khỏi danh sách"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="text-slate-800 leading-relaxed">
                          <MathView text={q.prompt} />
                        </div>

                        {q.type === 'mcq' && q.options && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-1">
                            {q.options.map((opt, oIdx) => {
                              const isRight = showManualAnswers && oIdx === q.correctOptionIndex;
                              return (
                                <div
                                  key={oIdx}
                                  className={`px-2.5 py-1 rounded-lg border text-[11px] flex items-baseline gap-1 ${
                                    isRight
                                      ? 'bg-emerald-50 border-emerald-300 font-semibold text-emerald-900'
                                      : 'bg-slate-50 border-slate-200 text-slate-700'
                                  }`}
                                >
                                  <MathView text={opt} />
                                  {isRight && <Check className="w-3 h-3 text-emerald-700 ml-auto shrink-0" />}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {q.type === 'true_false' && q.tfStatements && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-1">
                            {q.tfStatements.map((st, sIdx) => (
                              <div
                                key={st.id || sIdx}
                                className="flex items-start justify-between gap-2 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px]"
                              >
                                <div className="min-w-0">
                                  <strong>{String.fromCharCode(97 + sIdx)}) </strong>
                                  <MathView text={st.statement} />
                                </div>
                                {showManualAnswers && (
                                  <span
                                    className={`font-bold shrink-0 ${
                                      st.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                                    }`}
                                  >
                                    {st.isCorrect ? 'Đ' : 'S'}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {showManualAnswers && q.type === 'short_answer' && q.shortAnswerKey && (
                          <div className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 inline-block">
                            Đáp số: <MathView text={q.shortAnswerKey} />
                          </div>
                        )}

                        {showManualAnswers && q.type === 'essay' && (q.essaySolution || q.explanation) && (
                          <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200 text-[11px] text-slate-800">
                            <span className="font-bold text-emerald-800">Hướng dẫn giải: </span>
                            <MathView text={q.essaySolution || q.explanation} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {drawWarning && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs font-semibold text-amber-900">
          {drawWarning}
        </div>
      )}

      {/* 6. Generated Exam & Specification Preview + Full Dossier Exports */}
      {dossier && previewQuestionsByPart && (
        <div className="space-y-5 pt-4 border-t-2 border-indigo-200">
          {/* Export Dossier Bar */}
          {mode === 'teacher' && (
            <div className="p-5 rounded-2xl bg-indigo-50/80 border border-indigo-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold text-indigo-950 uppercase tracking-wide flex items-center gap-1.5">
                    <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                    <span>
                      {dossier.isManual
                        ? '3. Xem trước Đề Sinh thủ công — Xuất Hồ Sơ (Times New Roman 13pt) & Tổ Chức Thi'
                        : '3. Xuất Trọn Bộ Hồ Sơ Kiểm Tra (Times New Roman 13pt) & Tổ Chức Thi'}
                    </span>
                  </div>
                  <p className="text-[11px] text-indigo-900/80 mt-1">
                    Bao gồm đầy đủ: <strong>Bảng Ma trận 2 chiều</strong>,{' '}
                    <strong>Bản Đặc tả (kèm Yêu cầu cần đạt &amp; vị trí câu hỏi)</strong>,{' '}
                    <strong>Đề kiểm tra</strong> và <strong>Đáp án – Hướng dẫn chấm</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextCode = generateRandomCode();
                    setExamCode(nextCode);
                    if (dossier.isManual) {
                      handleGenerateManualExam(nextCode);
                    } else {
                      handleGenerateMatrixExam(nextCode);
                    }
                  }}
                  className="px-3 py-1.5 bg-white hover:bg-indigo-100 border border-indigo-300 text-indigo-800 font-bold text-xs rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{dossier.isManual ? 'Đổi mã đề & Trộn lại' : 'Đổi mã đề & Rút lại câu'}</span>
                </button>
              </div>

              {/* Primary Matrix + Spec Dossier Exports */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={exportingMode !== 'none'}
                  onClick={() => handleExport('dossier_word')}
                  className="px-4 py-3 bg-indigo-700 hover:bg-indigo-800 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {exportingMode === 'dossier_word' ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <FileText className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {exportingMode === 'dossier_word'
                      ? 'Đang xuất hồ sơ Word...'
                      : 'Xuất kèm Bảng Ma trận & Bản Đặc tả (Word .docx)'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={exportingMode !== 'none'}
                  onClick={() => handleExport('dossier_pdf')}
                  className="px-4 py-3 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {exportingMode === 'dossier_pdf' ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <FileDown className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {exportingMode === 'dossier_pdf'
                      ? 'Đang xuất hồ sơ PDF...'
                      : 'Xuất kèm Bảng Ma trận & Bản Đặc tả (PDF)'}
                  </span>
                </button>
              </div>

              {/* Quick Paper-only / Paper+Key Exports */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  disabled={exportingMode !== 'none'}
                  onClick={() => handleExport('paper_pdf')}
                  className="px-3 py-2 bg-white hover:bg-indigo-100 disabled:opacity-60 text-indigo-800 border border-indigo-200 font-bold text-[11px] rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Chỉ Đề (PDF)</span>
                </button>
                <button
                  type="button"
                  disabled={exportingMode !== 'none'}
                  onClick={() => handleExport('paper_pdf_key')}
                  className="px-3 py-2 bg-white hover:bg-indigo-100 disabled:opacity-60 text-indigo-800 border border-indigo-200 font-bold text-[11px] rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Đề + Đáp án (PDF)</span>
                </button>
                <button
                  type="button"
                  disabled={exportingMode !== 'none'}
                  onClick={() => handleExport('paper_word')}
                  className="px-3 py-2 bg-white hover:bg-sky-100 disabled:opacity-60 text-sky-800 border border-sky-200 font-bold text-[11px] rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Chỉ Đề (Word)</span>
                </button>
                <button
                  type="button"
                  disabled={exportingMode !== 'none'}
                  onClick={() => handleExport('paper_word_key')}
                  className="px-3 py-2 bg-white hover:bg-sky-100 disabled:opacity-60 text-sky-800 border border-sky-200 font-bold text-[11px] rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Đề + Đáp án (Word)</span>
                </button>
              </div>

              <Batch736 key={dossier.config.examCode} config={dossier.config} disabled={exportingMode!=='none'}/>

              {exportError && (
                <div className="text-xs font-semibold text-rose-600">{exportError}</div>
              )}

              {/* Save Template & Online Room Push & Practice */}
              <div className="pt-3 border-t border-indigo-200 flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  disabled={isSavingTemplate}
                  onClick={async () => {
                    setExportError(null);
                    setIsSavingTemplate(true);
                    try {
                      await saveExamTemplateToCloud(dossier.config);
                      pendingMatrixSaveRef.current = null;
                      onDraftCleared?.('Đã lưu mẫu đề chính thức vào Kho đề Online và xóa bản nháp!');
                      setTemplateSavedMsg('Đã lưu cấu trúc đề vào Kho đề Online!');
                      setTimeout(() => setTemplateSavedMsg(null), 3000);
                    } catch (err) {
                      setExportError(
                        formatOnlineExamError(err, 'Không thể lưu đề lúc này. Vui lòng thử lại.')
                      );
                    } finally {
                      setIsSavingTemplate(false);
                    }
                  }}
                  className="px-4 py-2.5 bg-white hover:bg-indigo-100 text-indigo-800 border border-indigo-300 font-bold text-xs rounded-xl transition inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isSavingTemplate ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : templateSavedMsg ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <BookmarkPlus className="w-4 h-4" />
                  )}
                  <span>{templateSavedMsg || 'Lưu mẫu đề'}</span>
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleStartPracticeWithMatrix}
                    className="px-4 py-2.5 bg-white hover:bg-blue-50 text-blue-700 border border-blue-300 font-bold text-xs rounded-xl transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <PlayCircle className="w-4 h-4" />
                    <span>Làm thử trực tiếp</span>
                  </button>

                  {onCreateOnlineRoom && (
                    <button
                      type="button"
                      onClick={() => {
                        pendingMatrixSaveRef.current = null;
                        onDraftCleared?.();
                        onCreateOnlineRoom(dossier.config);
                      }}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Radio className="w-4 h-4" />
                      <span>Tổ chức phòng thi Online từ đề này</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Live Preview Tabs (Matrix vs Paper vs Specification Table vs Answer Key) */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewTab('matrix')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    previewTab === 'matrix'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Xem trước Ma trận
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('paper')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    previewTab === 'paper'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Xem trước Đề thi ({previewPaperCountLabel})
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('spec')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    previewTab === 'spec'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Xem trước Bản đặc tả
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('answer')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    previewTab === 'answer'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Xem trước Đáp án &amp; HDC
                </button>
              </div>
              <span className="text-[11px] font-bold text-slate-600">
                Mã đề {dossier.config.examCode} • {dossier.config.durationMinutes} phút
              </span>
            </div>

            {dossier.levelMode === '3_levels' && (
              <div className="px-4 py-3 bg-slate-50/70 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-center text-xs">
                <div>
                  <div className="font-extrabold text-slate-900 uppercase">
                    {dossier.headerAgencyLine || 'SỞ GIÁO DỤC VÀ ĐÀO TẠO AN GIANG'}
                  </div>
                  <div className="font-bold text-slate-700 leading-none mt-0.5">*</div>
                </div>
                <div>
                  <div className="font-black text-slate-900 uppercase">
                    {dossier.config.title}
                  </div>
                  <div className="font-semibold text-slate-700 mt-0.5">
                    Môn Toán. Năm học: {dossier.schoolYear || '2026-2027'} • Thời gian:{' '}
                    {dossier.config.durationMinutes} phút
                  </div>
                </div>
              </div>
            )}

            {previewTab === 'matrix' ? (
              <div className="p-4 sm:p-5 overflow-x-auto bg-white space-y-4 text-xs text-slate-900">
                {dossier.levelMode === '3_levels' && previewAnGiangReport ? (
                  <>
                    <div className="text-center font-black text-sm uppercase tracking-wide">
                      MA TRẬN ĐỀ KIỂM TRA
                    </div>
                    <table className="w-full min-w-[940px] border-collapse text-[11px]">
                      <thead>
                        <tr className="bg-slate-50 font-bold text-slate-900">
                          <th rowSpan={4} className="border border-slate-600 px-1.5 py-2 w-8 text-center">TT</th>
                          <th rowSpan={4} className="border border-slate-600 px-2 py-2 w-36 text-center">Chủ đề/Chương</th>
                          <th rowSpan={4} className="border border-slate-600 px-2 py-2 w-60 text-center">Nội dung/đơn vị kiến thức</th>
                          <th colSpan={12} className="border border-slate-600 px-2 py-1.5 text-center">Mức độ đánh giá</th>
                          <th colSpan={3} rowSpan={3} className="border border-slate-600 px-2 py-1.5 text-center">Tổng</th>
                          <th rowSpan={4} className="border border-slate-600 px-1.5 py-2 w-14 text-center">Tỉ lệ<br />%<br />điểm</th>
                        </tr>
                        <tr className="bg-slate-50 font-bold text-slate-900">
                          <th colSpan={9} className="border border-slate-600 px-2 py-1.5 text-center">TNKQ</th>
                          <th colSpan={3} rowSpan={2} className="border border-slate-600 px-2 py-1.5 text-center">Tự luận</th>
                        </tr>
                        <tr className="bg-slate-50 font-semibold text-slate-800">
                          <th colSpan={3} className="border border-slate-600 px-1.5 py-1 text-center">Nhiều lựa chọn</th>
                          <th colSpan={3} className="border border-slate-600 px-1.5 py-1 text-center">Đúng – Sai</th>
                          <th colSpan={3} className="border border-slate-600 px-1.5 py-1 text-center">Trả lời ngắn</th>
                        </tr>
                        <tr className="bg-slate-50 font-bold text-slate-800 text-[10.5px]">
                          {Array.from({ length: 5 }).flatMap((_, gIdx) =>
                            (['Biết', 'Hiểu', 'VD'] as const).map((lbl, lIdx) => (
                              <th key={`${gIdx}_${lIdx}`} className="border border-slate-600 px-1 py-1 text-center w-9">
                                {lbl}
                              </th>
                            ))
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {previewAnGiangReport.chapterGroups.map((grp) =>
                          grp.units.map((unit, uIdx) => (
                            <tr key={unit.rowId} className="hover:bg-slate-50/60">
                              {uIdx === 0 && (
                                <>
                                  <td rowSpan={grp.units.length} className="border border-slate-600 px-1.5 py-1.5 text-center font-semibold">
                                    {grp.orderIndex}
                                  </td>
                                  <td rowSpan={grp.units.length} className="border border-slate-600 px-2 py-1.5 text-left font-medium">
                                    {grp.chapterTitle}
                                  </td>
                                </>
                              )}
                              <td className="border border-slate-600 px-2 py-1.5 text-left">
                                {unit.unitTitle}
                              </td>
                              {QUESTION_TYPES.flatMap((t) =>
                                (['NB', 'TH', 'VD'] as const).map((lvl) => {
                                  const c = unit.counts[t][lvl];
                                  return (
                                    <td key={`${t}_${lvl}`} className="border border-slate-600 px-1 py-1.5 text-center tabular-nums">
                                      {c > 0 ? c : ''}
                                    </td>
                                  );
                                })
                              )}
                              {(['NB', 'TH', 'VD'] as const).map((lvl) => {
                                const c = unit.totalByLevel[lvl];
                                return (
                                  <td key={`tot_${lvl}`} className="border border-slate-600 px-1 py-1.5 text-center font-semibold tabular-nums">
                                    {c > 0 ? c : ''}
                                  </td>
                                );
                              })}
                              <td className="border border-slate-600 px-1.5 py-1.5 text-center font-semibold tabular-nums">
                                {formatPctCommaLocal(unit.unitPointsPct)}
                              </td>
                            </tr>
                          ))
                        )}
                        <tr className="font-bold bg-slate-50">
                          <td colSpan={3} className="border border-slate-600 px-2 py-1.5 text-center">Tổng số câu</td>
                          {QUESTION_TYPES.flatMap((t) =>
                            (['NB', 'TH', 'VD'] as const).map((lvl) => {
                              const c = previewAnGiangReport.totalCountByTypeLevel[t][lvl];
                              return (
                                <td key={`fc_${t}_${lvl}`} className="border border-slate-600 px-1 py-1.5 text-center tabular-nums">
                                  {c > 0 ? c : ''}
                                </td>
                              );
                            })
                          )}
                          {(['NB', 'TH', 'VD'] as const).map((lvl) => (
                            <td key={`fcl_${lvl}`} className="border border-slate-600 px-1 py-1.5 text-center tabular-nums">
                              {previewAnGiangReport.totalCountByLevel[lvl]}
                            </td>
                          ))}
                          <td className="border border-slate-600 px-1.5 py-1.5 text-center tabular-nums">
                            {previewAnGiangReport.totalQuestions}
                          </td>
                        </tr>
                        <tr className="font-bold bg-slate-50">
                          <td colSpan={3} className="border border-slate-600 px-2 py-1.5 text-center">Tổng số điểm</td>
                          {QUESTION_TYPES.map((t) => {
                            const pSum = (['NB', 'TH', 'VD'] as const).reduce(
                              (s, lvl) => s + previewAnGiangReport.totalPointsByTypeLevel[t][lvl],
                              0
                            );
                            return (
                              <td key={`fs_${t}`} colSpan={3} className="border border-slate-600 px-1 py-1.5 text-center tabular-nums">
                                {formatCommaPts(pSum)}
                              </td>
                            );
                          })}
                          {(['NB', 'TH', 'VD'] as const).map((lvl) => (
                            <td key={`fsl_${lvl}`} className="border border-slate-600 px-1 py-1.5 text-center tabular-nums">
                              {formatCommaPts(previewAnGiangReport.totalPointsByLevel[lvl])}
                            </td>
                          ))}
                          <td className="border border-slate-600 px-1.5 py-1.5 text-center tabular-nums">
                            {formatCommaPts(previewAnGiangReport.totalPoints)}
                          </td>
                        </tr>
                        <tr className="font-bold bg-slate-50">
                          <td colSpan={3} className="border border-slate-600 px-2 py-1.5 text-center">Tỉ lệ %</td>
                          {QUESTION_TYPES.map((t) => (
                            <td key={`fp_${t}`} colSpan={3} className="border border-slate-600 px-1 py-1.5 text-center tabular-nums">
                              {formatPctCommaLocal(previewAnGiangReport.partPointsPct[t])}
                            </td>
                          ))}
                          {(['NB', 'TH', 'VD'] as const).map((lvl) => (
                            <td key={`fpl_${lvl}`} className="border border-slate-600 px-1 py-1.5 text-center tabular-nums">
                              {formatPctCommaLocal(previewAnGiangReport.levelPointsPct[lvl])}
                            </td>
                          ))}
                          <td className="border border-slate-600 px-1.5 py-1.5 text-center tabular-nums">100</td>
                        </tr>
                      </tbody>
                    </table>
                    {dossier.matrixNotes && dossier.matrixNotes.length > 0 && (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11.5px] text-slate-800 space-y-1 leading-relaxed">
                        <div className="font-extrabold text-slate-900">Ghi chú:</div>
                        {dossier.matrixNotes.map((note, nIdx) => (
                          <div key={nIdx} className="pl-2">– {note}</div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="text-center font-black text-sm uppercase">MA TRẬN ĐỀ KIỂM TRA 2 CHIỀU</div>
                    <table className="w-full min-w-[700px] border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-100">
                          <th className="border border-slate-400 p-2 text-center w-10">TT</th>
                          <th className="border border-slate-400 p-2 text-left">Chủ đề / Nội dung</th>
                          {getActiveDifficulties(dossier.levelMode || '4_levels').map((d) => (
                            <th key={d} className="border border-slate-400 p-2 text-center">
                              {getDifficultyMeta(d, dossier.levelMode || '4_levels').label}
                            </th>
                          ))}
                          <th className="border border-slate-400 p-2 text-center w-24">Tổng điểm</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dossier.rows.map((r, rIdx) => {
                          const dMode = dossier.levelMode || '4_levels';
                          const rowStat = computeMatrixSummary([r], dossier.pointsPerType, dMode, dossier.tfCountMode || 'question');
                          return (
                            <tr key={r.rowId}>
                              <td className="border border-slate-400 p-2 text-center font-bold">{rIdx + 1}</td>
                              <td className="border border-slate-400 p-2 font-semibold">{r.unitLabel || r.topicLabel}</td>
                              {getActiveDifficulties(dMode).map((d) => {
                                const parts = QUESTION_TYPES.filter((t) => (r.levels[d]?.[t] || 0) > 0)
                                  .map((t) => `${r.levels[d][t]} ${PART_META[t].shortLabel}`);
                                return (
                                  <td key={d} className="border border-slate-400 p-2 text-center text-[11px]">
                                    {parts.length > 0 ? parts.join(', ') : '—'}
                                  </td>
                                );
                              })}
                              <td className="border border-slate-400 p-2 text-center font-bold text-emerald-700">
                                {formatCommaPts(rowStat.totalPoints)}đ
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : previewTab === 'answer' && previewQuestionsByPart ? (
              <div className="p-4 sm:p-6 overflow-x-auto bg-white space-y-5 text-xs text-slate-900">
                <div className="text-center font-black text-sm uppercase tracking-wide">
                  ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM
                </div>

                {previewQuestionsByPart.mcq.length > 0 && (
                  <div className="space-y-2">
                    <div className="font-extrabold">
                      PHẦN I. ({formatCommaPts(previewPartTotals?.mcq ?? previewQuestionsByPart.mcq.length * dossier.pointsPerType.mcq)} điểm) Câu trắc nghiệm nhiều phương án lựa chọn.
                    </div>
                    <table className="w-full min-w-[560px] border-collapse text-center">
                      <tbody>
                        <tr>
                          <th className="border border-slate-700 px-2 py-1.5 font-extrabold w-20">Câu</th>
                          {previewQuestionsByPart.mcq.map((_, idx) => (
                            <th key={idx} className="border border-slate-700 px-2 py-1.5 font-extrabold">
                              {idx + 1}
                            </th>
                          ))}
                        </tr>
                        <tr>
                          <th className="border border-slate-700 px-2 py-1.5 font-extrabold">Đáp án</th>
                          {previewQuestionsByPart.mcq.map((q) => (
                            <td key={q.id} className="border border-slate-700 px-2 py-1.5">
                              {String.fromCharCode(65 + (q.correctOptionIndex ?? 0))}
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}

                {previewQuestionsByPart.true_false.length > 0 && (
                  <div className="space-y-2">
                    <div className="font-extrabold">
                      PHẦN II. ({formatCommaPts(previewPartTotals?.true_false ?? previewQuestionsByPart.true_false.length * dossier.pointsPerType.true_false)} điểm) Câu trắc nghiệm đúng sai.
                    </div>
                    <table className="w-full min-w-[560px] border-collapse text-center">
                      <tbody>
                        <tr>
                          <th className="border border-slate-700 px-2 py-1.5 font-extrabold text-left w-20">Câu</th>
                          {previewQuestionsByPart.true_false.map((_, idx) => (
                            <th key={idx} colSpan={4} className="border border-slate-700 px-2 py-1.5 font-extrabold">
                              {idx + 1}
                            </th>
                          ))}
                        </tr>
                        <tr>
                          <th className="border border-slate-700 px-2 py-1.5 font-extrabold text-left">Đáp án</th>
                          {previewQuestionsByPart.true_false.flatMap((q) =>
                            Array.from({ length: 4 }, (_, sIdx) => {
                              const st = q.tfStatements?.[sIdx];
                              return (
                                <td key={`${q.id}_${sIdx}`} className="border border-slate-700 px-1.5 py-1.5">
                                  {st ? (st.isCorrect ? 'Đ' : 'S') : '—'}
                                </td>
                              );
                            })
                          )}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}

                {previewQuestionsByPart.short_answer.length > 0 && (
                  <div className="space-y-2">
                    <div className="font-extrabold">
                      PHẦN III. ({formatCommaPts(previewPartTotals?.short_answer ?? previewQuestionsByPart.short_answer.length * dossier.pointsPerType.short_answer)} điểm) Câu trắc nghiệm trả lời ngắn.
                    </div>
                    <table className="w-full min-w-[420px] border-collapse text-center">
                      <tbody>
                        <tr>
                          <th className="border border-slate-700 px-2 py-1.5 font-extrabold text-left w-24">Câu</th>
                          {previewQuestionsByPart.short_answer.map((_, idx) => (
                            <th key={idx} className="border border-slate-700 px-2 py-1.5 font-extrabold">
                              {idx + 1}
                            </th>
                          ))}
                        </tr>
                        <tr>
                          <th className="border border-slate-700 px-2 py-1.5 font-extrabold text-left">Đáp án</th>
                          {previewQuestionsByPart.short_answer.map((q) => (
                            <td key={q.id} className="border border-slate-700 px-2 py-1.5">
                              {q.shortAnswerKey || ''}
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}

                {previewQuestionsByPart.essay.length > 0 && (
                  <div className="space-y-2">
                    <div className="font-extrabold">
                      PHẦN IV: ({formatCommaPts(previewPartTotals?.essay ?? previewQuestionsByPart.essay.length * dossier.pointsPerType.essay)} điểm) Tự luận
                    </div>
                    <table className="w-full min-w-[560px] border-collapse">
                      <thead>
                        <tr>
                          <th className="border border-slate-700 px-2 py-1.5 font-extrabold w-16 text-center">
                            {previewGroupedEssay4ab ? 'Bài' : 'Câu'}
                          </th>
                          <th className="border border-slate-700 px-3 py-1.5 font-extrabold text-center">Nội dung</th>
                          <th className="border border-slate-700 px-2 py-1.5 font-extrabold w-20 text-center">Điểm</th>
                        </tr>
                      </thead>
                      <tbody>
                        {previewQuestionsByPart.essay.map((q, qIdx) => {
                          const essayFallbackPts =
                            dossier.config.hasVariablePoints && typeof q.defaultPoints === 'number'
                              ? q.defaultPoints
                              : dossier.pointsPerType.essay;
                          const essayRowLabel = previewGroupedEssay4ab
                            ? qIdx === 3
                              ? '4a'
                              : qIdx === 4
                              ? '4b'
                              : String(qIdx + 1)
                            : String(qIdx + 1);
                          const steps =
                            q.essayRubric && q.essayRubric.length > 0
                              ? q.essayRubric
                              : [
                                  {
                                    step:
                                      q.essaySolution ||
                                      q.explanation ||
                                      'Trình bày lời giải chi tiết đúng yêu cầu.',
                                    points: essayFallbackPts,
                                  },
                                ];
                          return steps.map((r, rIdx) => (
                            <tr key={`${q.id}_${rIdx}`}>
                              {rIdx === 0 && (
                                <td
                                  rowSpan={steps.length}
                                  className="border border-slate-700 px-2 py-1.5 text-center align-middle font-bold"
                                >
                                  {essayRowLabel}
                                </td>
                              )}
                              <td className="border border-slate-700 px-3 py-1.5 align-middle">
                                <MathView text={r.step} />
                              </td>
                              <td className="border border-slate-700 px-2 py-1.5 text-center align-middle">
                                {formatCommaPts(r.points)}
                              </td>
                            </tr>
                          ));
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <p className="italic text-xs text-slate-800 pt-1">
                  <strong>Chú ý:</strong> Học sinh làm cách khác đúng vẫn được cho điểm.
                </p>
              </div>
            ) : previewTab === 'spec' ? (
              <div className="p-4 overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse text-xs">
                  <thead>
                    <tr className="bg-indigo-50 text-indigo-950">
                      <th className="p-2 border border-slate-300 w-10">TT</th>
                      <th className="p-2 border border-slate-300 text-left w-48">
                        Nội dung / Đơn vị kiến thức
                      </th>
                      <th className="p-2 border border-slate-300 text-left">
                        Yêu cầu cần đạt
                      </th>
                      {getActiveDifficulties(dossier.levelMode || '4_levels').map((d) => (
                        <th key={d} className="p-2 border border-slate-300 w-24 text-center">
                          {getDifficultyMeta(d, dossier.levelMode || '4_levels').label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {dossier.rows.map((r, i) => {
                      const dMode = dossier.levelMode || '4_levels';
                      return (
                        <tr key={r.rowId}>
                          <td className="p-2 border border-slate-300 text-center font-bold">
                            {i + 1}
                          </td>
                          <td className="p-2 border border-slate-300 font-bold text-slate-900">
                            {r.unitLabel || r.topicLabel}
                          </td>
                          <td className="p-2 border border-slate-300 text-slate-700 whitespace-pre-line">
                            <MathView text={r.specObjective || ''} />
                          </td>
                          {getActiveDifficulties(dMode).map((d) => {
                            const matches = dossier.assignments.filter((a) =>
                              dMode === '3_levels' && d === 'VD'
                                ? a.rowId === r.rowId && (a.difficulty === 'VD' || a.difficulty === 'VDC')
                                : a.rowId === r.rowId && a.difficulty === d
                            );
                            return (
                              <td
                                key={d}
                                className="p-2 border border-slate-300 text-center text-[11px] font-semibold text-emerald-700"
                              >
                                {matches.length === 0
                                  ? '—'
                                  : matches
                                      .map(
                                        (m) =>
                                          `${PART_META[m.type].partCode.replace('Phần ', 'P.')}: ${
                                            m.type === 'essay' && previewGroupedEssay4ab
                                              ? m.questionNumberInPart === 4
                                                ? 'B4a'
                                                : m.questionNumberInPart === 5
                                                ? 'B4b'
                                                : `B${m.questionNumberInPart}`
                                              : `C${m.questionNumberInPart}`
                                          }`
                                      )
                                      .join(', ')}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {dossier.matrixNotes && dossier.matrixNotes.length > 0 && (
                  <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 space-y-1">
                    <div className="font-bold text-slate-900">Ghi chú phân bổ đề &amp; điểm:</div>
                    {dossier.matrixNotes.map((note, idx) => (
                      <div key={idx}>– {note}</div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 sm:p-5 space-y-5 max-h-[540px] overflow-y-auto">
                {(
                  [
                    {
                      key: 'mcq' as const,
                      title: `PHẦN I. Trắc nghiệm nhiều lựa chọn (${previewQuestionsByPart.mcq.length} câu – ${formatCommaPts(previewPartTotals?.mcq ?? 0)} điểm)`,
                      list: previewQuestionsByPart.mcq,
                    },
                    {
                      key: 'true_false' as const,
                      title: `PHẦN II. Trắc nghiệm Đúng / Sai (${previewQuestionsByPart.true_false.length} câu / ${previewQuestionsByPart.true_false.length * 4} ý – ${formatCommaPts(previewPartTotals?.true_false ?? 0)} điểm)`,
                      list: previewQuestionsByPart.true_false,
                    },
                    {
                      key: 'short_answer' as const,
                      title: `PHẦN III. Trả lời ngắn (${previewQuestionsByPart.short_answer.length} câu – ${formatCommaPts(previewPartTotals?.short_answer ?? 0)} điểm)`,
                      list: previewQuestionsByPart.short_answer,
                    },
                    {
                      key: 'essay' as const,
                      title: previewGroupedEssay4ab
                        ? `PHẦN IV. Tự luận (4 bài / 5 ý – ${formatCommaPts(previewPartTotals?.essay ?? 0)} điểm)`
                        : `PHẦN IV. Tự luận (${previewQuestionsByPart.essay.length} câu – ${formatCommaPts(previewPartTotals?.essay ?? 0)} điểm)`,
                      list: previewQuestionsByPart.essay,
                    },
                  ] as const
                ).map(
                  (section) =>
                    section.list.length > 0 && (
                      <div key={section.key} className="space-y-3">
                        <div className="text-xs font-black text-indigo-900 uppercase border-b border-indigo-100 pb-1">
                          {section.title}
                        </div>
                        {section.list.map((q, qIdx) => {
                          if (section.key === 'essay' && previewGroupedEssay4ab && qIdx === 4) {
                            return null;
                          }
                          if (section.key === 'essay' && previewGroupedEssay4ab && qIdx === 3) {
                            const qB = section.list[4];
                            const ptsA = typeof q.defaultPoints === 'number' ? q.defaultPoints : 0.5;
                            const ptsB = typeof qB?.defaultPoints === 'number' ? qB.defaultPoints : 0.5;
                            return (
                              <div
                                key={`${q.id}_grouped_4`}
                                className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-extrabold text-slate-900">
                                    Bài 4 ({formatCommaPts(ptsA + ptsB)} điểm).
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                                    a) Hiểu (0,5đ) · b) Vận dụng (0,5đ)
                                  </span>
                                </div>
                                <div className="space-y-1.5 pl-2 border-l-2 border-indigo-200">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-slate-900">
                                      a) ({formatCommaPts(ptsA)} điểm).
                                    </span>
                                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                      {getDifficultyMeta(q.difficulty, dossier.levelMode || '4_levels').label}
                                    </span>
                                  </div>
                                  <div className="text-slate-800">
                                    <MathView text={q.prompt} />
                                  </div>
                                </div>
                                {qB && (
                                  <div className="space-y-1.5 pl-2 border-l-2 border-amber-300">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-bold text-slate-900">
                                        b) ({formatCommaPts(ptsB)} điểm).
                                      </span>
                                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                                        {getDifficultyMeta(qB.difficulty, dossier.levelMode || '4_levels').label}
                                      </span>
                                    </div>
                                    <div className="text-slate-800">
                                      <MathView text={qB.prompt} />
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          }

                          const essayPtsVal =
                            dossier.config.hasVariablePoints && typeof q.defaultPoints === 'number'
                              ? q.defaultPoints
                              : dossier.pointsPerType.essay;
                          const itemHeading =
                            section.key === 'essay'
                              ? `${previewGroupedEssay4ab ? 'Bài' : 'Câu'} ${qIdx + 1} (${formatCommaPts(essayPtsVal)} điểm).`
                              : `Câu ${qIdx + 1}.`;

                          return (
                            <div
                              key={q.id}
                              className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-extrabold text-slate-900">{itemHeading}</span>
                                  {q.isRealLife && (
                                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                      Ứng dụng thực tế 🌍
                                    </span>
                                  )}
                                </div>
                                <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                                  {q.type === 'true_false' && dossier.tfCountMode === 'statement'
                                    ? '2 Biết · 1 Hiểu · 1 Vận dụng'
                                    : `${getDifficultyMeta(q.difficulty, dossier.levelMode || '4_levels').label} (${getDifficultyMeta(q.difficulty, dossier.levelMode || '4_levels').shortLabel})`}
                                </span>
                              </div>
                              <div className="text-slate-800">
                                <MathView text={q.prompt} />
                              </div>
                              {q.type === 'mcq' && q.options && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-2">
                                  {q.options.map((opt, oIdx) => (
                                    <div
                                      key={oIdx}
                                      className={`p-1.5 rounded-lg border text-[11px] ${
                                        oIdx === q.correctOptionIndex
                                          ? 'bg-emerald-50 border-emerald-300 font-semibold text-emerald-900'
                                          : 'bg-white border-slate-200 text-slate-700'
                                      }`}
                                    >
                                      <MathView text={opt} />
                                    </div>
                                  ))}
                                </div>
                              )}
                              {q.type === 'true_false' && q.tfStatements && (
                                <div className="space-y-1 pl-2">
                                  {q.tfStatements.map((st, sIdx) => (
                                    <div
                                      key={st.id}
                                      className="flex items-start justify-between gap-2 p-1.5 rounded bg-white border border-slate-200 text-[11px]"
                                    >
                                      <div>
                                        <strong>{String.fromCharCode(97 + sIdx)})</strong>{' '}
                                        <MathView text={st.statement} />
                                      </div>
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        {st.difficulty && (
                                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9.5px] font-bold">
                                            {getDifficultyMeta(st.difficulty, dossier.levelMode || '4_levels').label}
                                          </span>
                                        )}
                                        <span
                                          className={`font-bold ${
                                            st.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                                          }`}
                                        >
                                          {st.isCorrect ? 'Đúng' : 'Sai'}
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                              {q.type === 'short_answer' && (
                                <div className="text-[11px] font-bold text-emerald-700">
                                  Đáp số chuẩn: {q.shortAnswerKey}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bank / Manual Exam Question Picker Modal */}
      <StudyGuideAddQuestionModal
        isOpen={isPickerOpen}
        onClose={() => {
          setIsPickerOpen(false);
          setPickerTargetShortage(null);
        }}
        existingQuestions={extraPool.map((p) => p.question)}
        defaultChapterId={pickerMode === 'shortage' ? pickerTargetShortage?.chapterId : undefined}
        defaultChapterTitle={
          pickerMode === 'shortage' ? pickerTargetShortage?.chapterTitle : undefined
        }
        defaultLessonId={pickerMode === 'shortage' ? pickerTargetShortage?.lessonId : undefined}
        title={
          pickerMode === 'manual'
            ? 'Sinh đề thủ công — Chọn hoặc soạn câu hỏi'
            : 'Lấy thêm câu hỏi bù Ma trận'
        }
        subtitle={
          pickerMode === 'manual'
            ? 'Chọn câu hỏi từ Ngân hàng đề (theo Chương, Bài, Dạng, Mức độ, Nguồn) hoặc nhập câu hỏi mới thủ công để xem trước và xuất đề.'
            : 'Chọn các câu hỏi từ Ngân hàng đề để bù vào các ô ma trận còn thiếu.'
        }
        existingBadgeText="Đã có trong đề"
        manualSubmitLabel={
          pickerMode === 'manual'
            ? 'Thêm câu hỏi vào đề thủ công'
            : 'Thêm câu hỏi vào ma trận'
        }
        onAddQuestions={handleAddFromPicker}
      />
    </div>
  );
};

const parts734:QuestionType[]=['mcq','true_false','short_answer','essay'];
function fatal734(q:Question){
 if(!q.prompt?.trim())return 'Thiếu đề bài.';
 if(q.type==='mcq' && (q.options?.length!==4 || ![0,1,2,3].includes(q.correctOptionIndex??-1) || q.options.some(s=>!s.replace(/^[A-D][.):]\s*/,'').trim())))return 'Thiếu phương án hoặc đáp án đúng.';
 if(q.type==='true_false' && ((q.tfStatements?.length??0)<4 || q.tfStatements?.some(s=>!s.statement?.trim()||typeof s.isCorrect!=='boolean')))return 'Thiếu mệnh đề hoặc lựa chọn Đúng/Sai.';
 if(q.type==='short_answer'&&!q.shortAnswerKey?.trim())return 'Thiếu đáp số.';
 if(q.type==='essay'&&!(q.essaySolution?.trim()||q.explanation?.trim()))return 'Thiếu hướng dẫn giải.';
 return '';
}
function audit734(pool:MatrixPoolItem[]){
 const ids=new Set<string>(),seen=new Map<string,number>();
 return pool.map(({question:q},i)=>{
  const idError=!q.id||ids.has(q.id);ids.add(q.id);
  const text=q.prompt?.normalize('NFC').trim().replace(/\s+/g,' ')||'';
  const prior=seen.get(text);if(!prior)seen.set(text,i+1);
  const fatal=idError?'Mã câu trống hoặc bị trùng. Hãy bỏ câu này và thêm lại.':fatal734(q);
  const note=q.type==='true_false'&&(q.tfStatements?.length||0)>4?'Có hơn 4 ý. Hệ thống chọn 4 ý khi tạo đề.':'';
  return {fatal,msg:[fatal||note||check733(q),prior?'Trùng đề bài với mục '+prior+'. Đối chiếu dữ kiện và hình vẽ.':''].filter(Boolean).join(' ')};
 });
}
const btn734='px-3 py-2 text-xs font-bold bg-white rounded-xl border border-slate-200 text-slate-700 hover:bg-blue-50 disabled:opacity-40 cursor-pointer';
const main734='px-4 py-2 rounded-xl bg-blue-700 text-white font-bold text-sm cursor-pointer disabled:opacity-50';
function Editor734({pool,apply,code,mix,options,mode,points,total,stopMix}:{
 pool:MatrixPoolItem[];apply:(p:MatrixPoolItem[])=>void;code:string;mix:boolean;options:boolean;mode:MatrixLevelMode;
 points:Record<QuestionType,number>;total:number;stopMix:()=>void
}){
 const dlg=useRef<HTMLDialogElement>(null);
 const [view,setView]=useState<'edit'|'paper'|'keys'|'off'>('off');
 const [edit,setEdit]=useState(-1);
 const [draft,setDraft]=useState<Question|null>(null);
 const [undo,setUndo]=useState<MatrixPoolItem[]|null>(null);
 const [last,setLast]=useState<MatrixPoolItem[]|null>(null);
 const [notice,say]=useState('');
 const audit=useMemo(()=>audit734(pool),[pool]);
 const errors=audit.filter(a=>a.fatal).length,notes=audit.filter(a=>a.msg).length;
 const examCode=code.trim()||'101';
 const paper=useMemo(()=>view==='paper'||view==='keys'?buildManualExamDrawResult({questions:pool.map(x=>x.question),examCode,shuffleQuestions:mix,shuffleOptions:options,levelMode:mode}).questions:[],[pool,examCode,mix,options,mode,view]);
 function change(next:MatrixPoolItem[],msg:string){setUndo(pool);setLast(next);apply(next);say(msg)}
 function move(a:number,b:number){const next=pool.slice();[next[a],next[b]]=[next[b],next[a]];change(next,'Đã đổi vị trí trong phần.')}
 function save(){
  if(!draft)return;
  const issue=fatal734(draft)||review734(draft);
  if(issue){say(issue);return}
  change(pool.map((item,i)=>i===edit?{...item,question:draft}:item),'Đã cập nhật bản sao trong đề. Hãy tạo lại đề sau khi rà soát.');
  setDraft(null);setEdit(-1);
 }
 function open(v:'edit'|'paper'|'keys'){say('');setView(v);if(!dlg.current?.open)dlg.current?.showModal();dlg.current?.scrollTo(0,0)}
 const keys=view==='keys';
 const tabs=<div className="flex flex-wrap items-center gap-2">
 {(['edit','paper','keys'] as const).map((v,i)=><button type="button" key={v} className={view===v?main734:btn734} disabled={!!errors&&i>0} onClick={()=>open(v)}>{['Biên tập đề','Xem đề học sinh','Rà đáp án'][i]}</button>)}</div>;
 const patch=(p:Partial<Question>)=>setDraft(q=>q?{...q,...p}:q);
 return <div className="p-4 bg-blue-50 text-sm text-slate-800 space-y-2">
 <div className="flex flex-wrap justify-between items-center gap-2"><b>Kiểm tra đề thủ công · {pool.length} câu · {total} điểm</b>{tabs}</div>
 <p className="text-xs" role="status">{errors?errors+' câu cần sửa trước khi tạo đề. ':''}{notes?notes+' câu cần xem lại trong Biên tập đề.':'Đã kiểm tra các trường dữ liệu. Thầy cô hãy đối chiếu đáp án với lời giải.'}</p>
 <dialog ref={dlg} onCancel={e=>{if(draft)e.preventDefault()}} onClose={()=>setView('off')} className="m-auto w-full max-w-4xl max-h-[92dvh] rounded-2xl bg-slate-50 text-slate-800 shadow-xl backdrop:bg-slate-900/60">
 <div className="sticky top-0 bg-white z-10 p-3 border-b border-slate-200 space-y-2">
 <div className="flex flex-wrap gap-2 items-center justify-between"><b>{draft?'Sửa mục '+(edit+1):'Mã đề '+examCode+' · '+total+' điểm'}</b>
 {draft?<div className="flex gap-2"><button type="button" className={btn734} onClick={()=>{setDraft(null);say('');setEdit(-1)}}>Hủy sửa</button><button type="button" className={main734} onClick={save}>Lưu vào đề</button></div>:<button type="button" className={btn734} onClick={()=>dlg.current?.close()}>Đóng</button>}</div>
 {!draft&&tabs}{notice&&<p role="status" className="text-xs text-blue-900 font-semibold">{notice}</p>}</div>
 <div className="p-3 sm:p-5 space-y-3">
 {draft?<div className="bg-white rounded-xl p-4 space-y-4">
 <Write733 label="Đề bài" limit={5000} value={draft.prompt} change={prompt=>patch({prompt})}/>
 {draft.images?.map(im=><img key={im.id} src={im.dataUrl} alt={im.alt||'Hình minh họa'} className="max-w-full max-h-56"/>)}
 {draft.type==='mcq'&&Array.from('ABCD',(letter,i)=><div key={letter} className="bg-slate-50 rounded-xl p-3">
 <label><input type="radio" name="ans734" checked={draft.correctOptionIndex===i} onChange={()=>patch({correctOptionIndex:i})}/> Chọn {letter} đúng</label>
 <Write733 rows={1} label={'Phương án '+letter} value={(draft.options?.[i]||'').replace(/^[A-D][.):]\s*/,'')} change={v=>patch({options:Array.from('ABCD',(x,j)=>j===i?x+'. '+v:draft.options?.[j]||x+'. ')})}/></div>)}
 {draft.type==='true_false'&&Array.from({length:Math.max(4,draft.tfStatements?.length||0)},(_,i)=>{
 const all=Array.from({length:Math.max(4,draft.tfStatements?.length||0)},(_,j)=>draft.tfStatements?.[j]||{id:'st734_'+j,statement:'',isCorrect:false});
 const st=all[i],update=(p:Partial<typeof st>)=>patch({tfStatements:all.map((s,j)=>i===j?{...s,...p}:s)});
 return <div key={i} className="p-3 rounded-xl bg-slate-50 space-y-2">
 <Write733 label={'Mệnh đề '+(i+1)} limit={1000} value={st.statement} change={statement=>update({statement})}/>
 <select aria-label={'Kết quả '+(i+1)} value={typeof st.isCorrect==='boolean'?String(st.isCorrect):''} onChange={e=>update({isCorrect:e.target.value==='true'})} className={btn734}><option disabled value="">Chọn</option><option value="true">Đúng</option><option value="false">Sai</option></select>
 <Write733 label={'Giải thích ý '+(i+1)} value={st.explanation||''} change={explanation=>update({explanation})}/></div>})}
 {draft.type==='short_answer'&&<label>Đáp số chuẩn<input className="border rounded-lg w-full p-2" maxLength={200} value={draft.shortAnswerKey||''} onChange={e=>patch({shortAnswerKey:e.target.value})}/></label>}
 <Write733 label="Lời giải" limit={8000} rows={4} value={(draft.type==='essay'?draft.essaySolution:'')||draft.explanation||''} change={explanation=>patch(draft.type==='essay'?{essaySolution:explanation,explanation}:{explanation})}/>
 </div>:view!=='off'&&<>
 <div className="text-xs leading-relaxed text-slate-600">Trộn câu {mix?'bật':'tắt'} · Trộn phương án và ý Đ/S {options?'bật':'tắt'}. {view==='edit'?'Chỉ sửa bản sao dùng trong đề. Mỗi phần được xếp riêng.':'Bản xem nội dung theo mã đề. Đối chiếu hình vẽ và bố cục trong bản xuất.'}</div>
 {view==='edit'&&<div className="flex flex-wrap gap-2">{mix&&<button type="button" className={btn734} onClick={stopMix}>Tắt trộn câu để giữ thứ tự</button>}<button type="button" className={btn734} disabled={!undo||last!==pool} onClick={()=>{if(undo)apply(undo);setUndo(null);say('Đã hoàn tác.')}}>Hoàn tác một bước</button></div>}
 {parts734.map(t=>{
 const rows=(view==='edit'?pool.map(x=>x.question):paper).map((q,i)=>({q,i})).filter(x=>x.q.type===t);
 if(!rows.length)return null;
 return <section key={t} className="space-y-2"><h3 className="font-bold text-blue-900 mt-4">{PART_META[t].partCode} · {PART_META[t].label} · {rows.length} × {points[t]} đ</h3>
 {rows.map(({q,i},j)=><article key={i} className="rounded-xl bg-white border border-slate-200 p-4 space-y-2 overflow-x-auto">
 <div className="flex justify-between items-center gap-2 flex-wrap"><b>Câu {j+1}{view==='edit'?' · Mục '+(i+1):''}</b>
 {view==='edit'&&<div className="flex gap-1">{[-1,1].map(d=><button type="button" key={d} disabled={mix||!rows[j+d]} className={btn734} onClick={()=>move(i,rows[j+d].i)}>{d<0?'↑ Lên':'↓ Xuống'}</button>)}
 <button type="button" className={main734} onClick={()=>{setDraft(q);setEdit(i);say('');dlg.current?.scrollTo(0,0)}}>Sửa</button></div>}</div>
 {view==='edit'&&audit[i].msg&&<p className="text-amber-900 bg-amber-50 p-2">{audit[i].msg}</p>}
 <MathView text={q.prompt}/>{q.images?.map(im=><img key={im.id} src={im.dataUrl} alt={im.alt||'Hình minh họa'} className="max-w-full max-h-56"/>)}
 {q.diagramType&&<p className="text-xs">Kiểm tra hình dựng trong đề gốc.</p>}
 {q.type==='mcq'&&q.options?.map((o,k)=><div key={k}><MathView text={'ABCD'[k]+'. '+o.replace(/^[A-D][.):]\s*/,'')}/></div>)}
 {q.type==='true_false'&&q.tfStatements?.map((s,k)=><div key={k}><MathView text={String.fromCharCode(97+k)+') '+s.statement}/>{keys&&s.explanation&&<div className="text-emerald-800"><MathView text={s.explanation}/></div>}</div>)}
 {keys&&<div className="bg-emerald-50 text-emerald-900 p-3 rounded-xl"><b>{q.type==='mcq'?'Đáp án '+ 'ABCD'[q.correctOptionIndex!]:q.type==='true_false'?q.tfStatements?.map(s=>s.isCorrect?'Đ':'S').join(' · '):q.type==='short_answer'?'Đáp số '+q.shortAnswerKey:'Hướng dẫn giải'}</b><MathView text={(q.type==='essay'?q.essaySolution:'')||q.explanation||''}/></div>}
 </article>)}</section>})}</>}
 </div></dialog></div>
}
function review734(q:Question){
 const st=q.tfStatements||[];
 if(q.type!=='true_false'||st.length<=4)return check733(q);
 if(new Set(st.map(x=>x.statement.trim().normalize('NFC'))).size!==st.length)return 'Có hai mệnh đề trùng nội dung.';
 for(let i=0;i<=st.length-4;i++){
  const issue=check733({...q,tfStatements:st.slice(i,i+4)});
  if(issue)return 'Nhóm ý '+(i+1)+'–'+(i+4)+' · '+issue;
 }
 return '';
}

function Batch736({config,disabled}:{config:ExamConfig;disabled:boolean}){
  const [start,setStart]=useState('001'),[count,setCount]=useState('4');
  const [questions,setQ]=useState(true),[choices,setC]=useState(true),[statements,setS]=useState(false);
  const [message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  const controller=useRef<AbortController|null>(null);
  useEffect(()=>()=>controller.current?.abort(),[config]);
  async function run(){
    if(busy||disabled)return;
    const job=new AbortController();controller.current=job;
    setBusy(true);setMessage('Đang kiểm tra các mã đề…');
    try{
      const {exportBatch736}=await import('../services/wordExportService');
      await exportBatch736(config,{start:start.trim(),count:Number(count),questions,choices,statements},setMessage,job.signal);
    }catch(e){setMessage(e instanceof Error?e.message:'Không thể xuất bộ đề.')}
    finally{setBusy(false);controller.current=null}
  }
  const valid=/^\d{1,6}$/.test(start)&&Number.isInteger(+count)&&+count>=1&&+count<=100&&+start+(+count)<=1000000;
  return <section className="rounded-2xl border border-blue-200 bg-white p-4 space-y-3 text-sm text-slate-800">
    <h3 className="font-bold text-base text-blue-900">Xuất nhiều mã đề Word</h3>
    <p className="text-xs">Dùng {config.customQuestions?.length||0} câu trên đề đang xem. Mỗi mã có một tệp Word. Phần tự luận giữ nguyên thứ tự.</p>
    <fieldset disabled={busy||disabled} className="space-y-3 min-w-0" onChange={()=>setMessage('')}>
      <div className="flex gap-3 items-end flex-wrap">
        <label className="text-xs font-semibold">Mã đầu<input className="mt-1 block rounded-lg border border-slate-300 w-24 p-2 text-sm" value={start} inputMode="numeric" maxLength={6} onChange={e=>setStart(e.target.value)}/></label>
        <label className="text-xs font-semibold">Số mã<input className="mt-1 block rounded-lg border border-slate-300 w-24 p-2 text-sm" type="number" min={1} max={100} value={count} onChange={e=>setCount(e.target.value)}/></label>
        <b className="text-sm text-emerald-800 py-2">{valid?start+' → '+String(+start+(+count)-1).padStart(start.length,'0'):'Mã tối đa 6 chữ số · 1–100 đề'}</b>
      </div>
      <div className="flex flex-wrap gap-3 text-sm">
        <label><input type="checkbox" checked={questions} onChange={e=>setQ(e.target.checked)}/> Đảo câu trong phần I–III</label>
        <label><input type="checkbox" checked={choices} onChange={e=>setC(e.target.checked)}/> Đảo A–D</label>
        <label><input type="checkbox" checked={statements} onChange={e=>setS(e.target.checked)}/> Đảo ý a–d</label>
      </div>
      <p className="text-xs text-slate-600">Tắt đảo nếu câu hoặc phương án phụ thuộc thứ tự. Chỉ gửi thư mục Hoc_sinh cho học sinh. Thư mục Giao_vien chứa đáp án.</p>
      <button type="button" className="px-4 py-2.5 bg-blue-700 text-white font-bold rounded-xl cursor-pointer disabled:opacity-50" disabled={!valid||busy||disabled} onClick={run}>{busy?'Đang xử lý…':'Tải bộ đề ZIP'}</button>
    </fieldset>
    {busy&&<button type="button" className="text-rose-700 font-bold cursor-pointer" onClick={()=>controller.current?.abort()}>Hủy xuất</button>}
    <p role="status" className="text-sm font-semibold text-slate-700">{message}</p>
  </section>
}
