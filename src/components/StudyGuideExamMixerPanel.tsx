import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Difficulty,
  ExamConfig,
  MixedExamRoomDraft,
  MixedExamVariant,
  Question,
  QuestionType,
} from '../types/math';
import { useAuth } from '../contexts/AuthContext';
import {
  buildVariantFromSourcePool,
  generateMixedExamSet,
  generateVariantCodeList,
  groupExamQuestionsByMoetParts,
} from '../services/examMixerService';
import { exportMixedExamSetToPdf } from '../services/pdfExportService';
import { exportMixedExamSetToWord } from '../services/wordExportService';
import { MathView } from './MathView';
import { QuestionImagesBlock } from './QuestionImagesBlock';
import { StudyGuideAddQuestionModal } from './StudyGuideAddQuestionModal';
import { DraftStatusBar } from './DraftStatusBar';
import { useDraftGuard } from '../contexts/DraftGuardContext';
import {
  DRAFT_STORAGE_KEYS,
  readDraftFromStorage,
  removeDraftFromStorage,
  writeDraftToStorage,
} from '../utils/draftStorage';
import { normalizeClientAiErrorMessage } from '../utils/aiError';
import {
  extractQuestionsFromSources,
  ImportProgressEvent,
  MAX_PDF_PAGES_PER_RUN,
  parsePageRangeInputs,
} from '../services/questionImportService';
import { parseExamSourcesLocally } from '../services/localExamParserService';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Download,
  Edit3,
  FileDown,
  FileText,
  Layers,
  Loader2,
  Plus,
  Radio,
  RefreshCw,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';

interface StudyGuideExamMixerPanelProps {
  onPushToOnlineRoom: (draft: MixedExamRoomDraft) => void;
}

interface LocalUploadItem {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  base64: string;
  lastModified?: number;
  rawFile?: File;
  fileHandle?: { getFile: () => Promise<File> };
}

interface SourceSummary {
  label: string;
  status: 'ok' | 'error';
  detail: string;
}

const MAX_TOTAL_SOURCES = 6;
const MAX_LOCAL_FILE_BYTES = 10 * 1024 * 1024;
const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const TF_LETTERS = ['a', 'b', 'c', 'd'] as const;

const TYPE_LABELS: Record<QuestionType, string> = {
  mcq: 'Trắc nghiệm 4 lựa chọn',
  true_false: 'Đúng / Sai (4 ý)',
  short_answer: 'Trả lời ngắn',
  essay: 'Tự luận',
};

const DIFF_LABELS: Record<Difficulty, string> = {
  NB: 'Nhận biết',
  TH: 'Thông hiểu',
  VD: 'Vận dụng',
  VDC: 'Vận dụng cao',
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function readSingleAttemptBase64(file: File): Promise<string> {
  if (typeof file.arrayBuffer === 'function') {
    try {
      const buf = await file.arrayBuffer();
      if (buf.byteLength > 0 || file.size === 0) {
        return arrayBufferToBase64(buf);
      }
    } catch {
      // Fallback to Response / FileReader below if file is locked by Word/editor
    }
  }

  try {
    const buf = await new Response(file).arrayBuffer();
    if (buf.byteLength > 0 || file.size === 0) {
      return arrayBufferToBase64(buf);
    }
  } catch {
    // Fallback to FileReader below
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',').pop() || '' : result;
      resolve(base64);
    };
    reader.onerror = () =>
      reject(
        new Error(
          `Không thể đọc tệp "${file.name}" (tệp có thể đang được lưu dở; hãy nhấn Ctrl+S trong Word rồi thử lại).`
        )
      );
    reader.readAsDataURL(file);
  });
}

async function readFileAsBase64Resilient(file: File, maxAttempts = 4): Promise<string> {
  let lastErr: unknown = null;
  const delays = [150, 300, 500];
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      return await readSingleAttemptBase64(file);
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts - 1) {
        await new Promise((r) => setTimeout(r, delays[attempt] ?? 400));
      }
    }
  }
  throw lastErr instanceof Error
    ? lastErr
    : new Error(`Không thể đọc tệp "${file.name}".`);
}

function formatScore(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(2).replace(/\.?0+$/, '');
}

interface MixerDraftStorageData {
  extractMode?: 'fast_local' | 'ai';
  sourceTitleInput: string;
  pastedExamText?: string;
  extractionNote: string;
  pdfFromPage: string;
  pdfToPage: string;
  extractedQuestions: Question[];
  selectedIds: Record<string, boolean>;
  examTitle: string;
  durationMinutes: number;
  mcqCount: number;
  mcqPoints: number;
  tfCount: number;
  tfPoints: number;
  shortCount: number;
  shortPoints: number;
  essayCount: number;
  essayPoints: number;
  variantCount: number;
  startCode: string;
  customCodesCsv: string;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  mixedVariants: MixedExamVariant[];
  activePreviewTab: string;
  savedAt?: number;
  isDirty?: boolean;
}

const SAMPLE_AZOTA_EXAM_TEXT = `PHẦN I. TRẮC NGHIỆM KHÁCH QUAN
Câu 1: Tập nghiệm của bất phương trình $x^2 - 5x + 6 \\le 0$ là:
*A. $[2; 3]$
B. $(-\\infty; 2] \\cup [3; +\\infty)$
C. $(2; 3)$
D. $[1; 6]$

Câu 2: Trong mặt phẳng $Oxy$, vectơ pháp tuyến của đường thẳng $d: 2x - 3y + 5 = 0$ là:
A. $\\vec{n} = (3; 2)$
*B. $\\vec{n} = (2; -3)$
C. $\\vec{n} = (-3; 2)$
D. $\\vec{n} = (2; 3)$

PHẦN II. TRẮC NGHIỆM ĐÚNG SAI
Câu 1: Cho hàm số bậc hai $y = x^2 - 4x + 3$.
a) Đồ thị hàm số có đỉnh $I(2; -1)$. (Đ)
b) Trục đối xứng là đường thẳng $x = -2$. (S)
c) Hàm số đồng biến trên khoảng $(2; +\\infty)$. (Đ)
d) Giá trị nhỏ nhất của hàm số bằng $3$. (S)

PHẦN III. TRẢ LỜI NGẮN
Câu 1: Có bao nhiêu giá trị nguyên của tham số $m$ thuộc $[-5; 5]$ để $x^2 - 2x + m > 0$ với mọi $x \\in \\mathbb{R}$?
Đáp án: 4`;

export const StudyGuideExamMixerPanel: React.FC<StudyGuideExamMixerPanelProps> = ({
  onPushToOnlineRoom,
}) => {
  const { getActiveBranding } = useAuth();
  const { setEditorDirty, clearEditorDirty } = useDraftGuard();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [initialMixerDraft] = useState<MixerDraftStorageData | null>(() =>
    readDraftFromStorage<MixerDraftStorageData>(DRAFT_STORAGE_KEYS.MIXER)
  );

  // Step 1: Source & extraction mode (fast_local Azota/Youngmix vs AI OCR)
  const [extractMode, setExtractMode] = useState<'fast_local' | 'ai'>(
    () => initialMixerDraft?.extractMode ?? 'fast_local'
  );
  const [sourceTitleInput, setSourceTitleInput] = useState(
    () => initialMixerDraft?.sourceTitleInput ?? 'Đề kiểm tra / Đề cương Toán 9'
  );
  const [pastedExamText, setPastedExamText] = useState(
    () => initialMixerDraft?.pastedExamText ?? ''
  );
  const [uploadedFiles, setUploadedFiles] = useState<LocalUploadItem[]>([]);
  const [extractionNote, setExtractionNote] = useState(
    () => initialMixerDraft?.extractionNote ?? ''
  );
  const [pdfFromPage, setPdfFromPage] = useState(
    () => initialMixerDraft?.pdfFromPage ?? ''
  );
  const [pdfToPage, setPdfToPage] = useState(
    () => initialMixerDraft?.pdfToPage ?? ''
  );
  const [isExtracting, setIsExtracting] = useState(false);
  const [isLocalParsing, setIsLocalParsing] = useState(false);
  const [extractProgress, setExtractProgress] = useState<ImportProgressEvent | null>(null);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [sourceSummaries, setSourceSummaries] = useState<SourceSummary[]>([]);

  // Extracted pool & selection/editing
  const [extractedQuestions, setExtractedQuestions] = useState<Question[]>(
    () => initialMixerDraft?.extractedQuestions ?? []
  );
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>(
    () => initialMixerDraft?.selectedIds ?? {}
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | QuestionType>('all');
  const [showAddQuestionModal, setShowAddQuestionModal] = useState(false);

  // Step 2: Draw & Mix configuration
  const [examTitle, setExamTitle] = useState(
    () => initialMixerDraft?.examTitle ?? 'ĐỀ KIỂM TRA TỪ ĐỀ CƯƠNG ÔN TẬP'
  );
  const [durationMinutes, setDurationMinutes] = useState(
    () => initialMixerDraft?.durationMinutes ?? 45
  );
  const [mcqCount, setMcqCount] = useState(() => initialMixerDraft?.mcqCount ?? 0);
  const [mcqPoints, setMcqPoints] = useState(() => initialMixerDraft?.mcqPoints ?? 0.25);
  const [tfCount, setTfCount] = useState(() => initialMixerDraft?.tfCount ?? 0);
  const [tfPoints, setTfPoints] = useState(() => initialMixerDraft?.tfPoints ?? 1.0);
  const [shortCount, setShortCount] = useState(() => initialMixerDraft?.shortCount ?? 0);
  const [shortPoints, setShortPoints] = useState(() => initialMixerDraft?.shortPoints ?? 0.5);
  const [essayCount, setEssayCount] = useState(() => initialMixerDraft?.essayCount ?? 0);
  const [essayPoints, setEssayPoints] = useState(() => initialMixerDraft?.essayPoints ?? 1.0);
  const [variantCount, setVariantCount] = useState(() => initialMixerDraft?.variantCount ?? 4);
  const [startCode, setStartCode] = useState(() => initialMixerDraft?.startCode ?? '101');
  const [customCodesCsv, setCustomCodesCsv] = useState(
    () => initialMixerDraft?.customCodesCsv ?? ''
  );
  const [shuffleQuestions, setShuffleQuestions] = useState(
    () => initialMixerDraft?.shuffleQuestions ?? true
  );
  const [shuffleOptions, setShuffleOptions] = useState(
    () => initialMixerDraft?.shuffleOptions ?? true
  );
  const maxViolations = 3;

  // Step 3: Preview & Export status
  const [mixedVariants, setMixedVariants] = useState<MixedExamVariant[]>(
    () => initialMixerDraft?.mixedVariants ?? []
  );
  const [activePreviewTab, setActivePreviewTab] = useState<string>(
    () => initialMixerDraft?.activePreviewTab ?? 'matrix'
  );
  const [exportBusy, setExportBusy] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Auto-save draft tracking
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(
    () => initialMixerDraft?.savedAt ?? null
  );
  const [isDirty, setIsDirty] = useState<boolean>(() => Boolean(initialMixerDraft?.isDirty));
  const [officialNotice, setOfficialNotice] = useState<string | null>(null);

  const mixerDraftPayload = useMemo<MixerDraftStorageData>(
    () => ({
      extractMode,
      sourceTitleInput,
      pastedExamText,
      extractionNote,
      pdfFromPage,
      pdfToPage,
      extractedQuestions,
      selectedIds,
      examTitle,
      durationMinutes,
      mcqCount,
      mcqPoints,
      tfCount,
      tfPoints,
      shortCount,
      shortPoints,
      essayCount,
      essayPoints,
      variantCount,
      startCode,
      customCodesCsv,
      shuffleQuestions,
      shuffleOptions,
      mixedVariants,
      activePreviewTab,
    }),
    [
      extractMode,
      sourceTitleInput,
      pastedExamText,
      extractionNote,
      pdfFromPage,
      pdfToPage,
      extractedQuestions,
      selectedIds,
      examTitle,
      durationMinutes,
      mcqCount,
      mcqPoints,
      tfCount,
      tfPoints,
      shortCount,
      shortPoints,
      essayCount,
      essayPoints,
      variantCount,
      startCode,
      customCodesCsv,
      shuffleQuestions,
      shuffleOptions,
      mixedVariants,
      activePreviewTab,
    ]
  );

  const serializedMixerDraft = useMemo(
    () => JSON.stringify(mixerDraftPayload),
    [mixerDraftPayload]
  );
  const prevSerializedMixerRef = useRef<string>(serializedMixerDraft);
  const suppressNextMixerSaveRef = useRef(false);
  const pendingMixerSaveRef = useRef<{
    payload: MixerDraftStorageData;
    savedAt: number;
  } | null>(null);

  useEffect(() => {
    setEditorDirty('mixer', isDirty);
  }, [isDirty, setEditorDirty]);

  useEffect(() => {
    return () => {
      clearEditorDirty('mixer');
    };
  }, [clearEditorDirty]);

  useEffect(() => {
    if (suppressNextMixerSaveRef.current) {
      suppressNextMixerSaveRef.current = false;
      prevSerializedMixerRef.current = serializedMixerDraft;
      return;
    }
    if (serializedMixerDraft === prevSerializedMixerRef.current) return;
    prevSerializedMixerRef.current = serializedMixerDraft;

    const now = Date.now();
    const snapshot: MixerDraftStorageData = {
      ...mixerDraftPayload,
      savedAt: now,
      isDirty: true,
    };
    pendingMixerSaveRef.current = { payload: snapshot, savedAt: now };

    setOfficialNotice(null);
    setIsDirty(true);
    setLastSavedAt(now);

    const timer = window.setTimeout(() => {
      writeDraftToStorage<MixerDraftStorageData>(DRAFT_STORAGE_KEYS.MIXER, snapshot);
      pendingMixerSaveRef.current = null;
    }, 150);

    return () => {
      window.clearTimeout(timer);
      if (pendingMixerSaveRef.current) {
        writeDraftToStorage<MixerDraftStorageData>(
          DRAFT_STORAGE_KEYS.MIXER,
          pendingMixerSaveRef.current.payload
        );
        pendingMixerSaveRef.current = null;
      }
    };
  }, [serializedMixerDraft, mixerDraftPayload]);

  const clearMixerDraftState = (notice?: string) => {
    pendingMixerSaveRef.current = null;
    removeDraftFromStorage(DRAFT_STORAGE_KEYS.MIXER);
    setIsDirty(false);
    setLastSavedAt(null);
    clearEditorDirty('mixer');
    if (notice) {
      setOfficialNotice(notice);
    }
  };

  const handleResetMixerDraft = () => {
    pendingMixerSaveRef.current = null;
    suppressNextMixerSaveRef.current = true;
    removeDraftFromStorage(DRAFT_STORAGE_KEYS.MIXER);
    setSourceTitleInput('Đề kiểm tra / Đề cương Toán 9');
    setPastedExamText('');
    setUploadedFiles([]);
    setExtractionNote('');
    setPdfFromPage('');
    setPdfToPage('');
    setExtractError(null);
    setSourceSummaries([]);
    setExtractedQuestions([]);
    setSelectedIds({});
    setEditingId(null);
    setFilterType('all');
    setExamTitle('ĐỀ KIỂM TRA TỪ ĐỀ CƯƠNG ÔN TẬP');
    setDurationMinutes(45);
    setMcqCount(0);
    setMcqPoints(0.25);
    setTfCount(0);
    setTfPoints(1.0);
    setShortCount(0);
    setShortPoints(0.5);
    setEssayCount(0);
    setEssayPoints(1.0);
    setVariantCount(4);
    setStartCode('101');
    setCustomCodesCsv('');
    setShuffleQuestions(true);
    setShuffleOptions(true);
    setMixedVariants([]);
    setActivePreviewTab('matrix');
    setActionFeedback(null);
    setOfficialNotice(null);
    setIsDirty(false);
    setLastSavedAt(null);
    clearEditorDirty('mixer');
  };

  const handleFinalizeMixerOfficial = () => {
    clearMixerDraftState('Đã lưu chính thức bộ đề trộn hiện tại và xóa bản nháp.');
  };

  const totalSourceCount = uploadedFiles.length;

  const activePool = useMemo(
    () => extractedQuestions.filter((q) => selectedIds[q.id]),
    [extractedQuestions, selectedIds]
  );

  const poolCounts = useMemo(
    () => ({
      mcq: activePool.filter((q) => q.type === 'mcq').length,
      true_false: activePool.filter((q) => q.type === 'true_false').length,
      short_answer: activePool.filter((q) => q.type === 'short_answer').length,
      essay: activePool.filter((q) => q.type === 'essay').length,
    }),
    [activePool]
  );

  const resolvedVariantCodes = useMemo(
    () => generateVariantCodeList(variantCount, startCode, customCodesCsv),
    [variantCount, startCode, customCodesCsv]
  );

  const effectiveDraw = useMemo(
    () => ({
      mcq: Math.min(Math.max(0, mcqCount), poolCounts.mcq),
      tf: Math.min(Math.max(0, tfCount), poolCounts.true_false),
      short: Math.min(Math.max(0, shortCount), poolCounts.short_answer),
      essay: Math.min(Math.max(0, essayCount), poolCounts.essay),
    }),
    [mcqCount, tfCount, shortCount, essayCount, poolCounts]
  );

  const totalDrawnQuestions =
    effectiveDraw.mcq + effectiveDraw.tf + effectiveDraw.short + effectiveDraw.essay;

  const totalMixScore = useMemo(
    () =>
      Number(
        (
          effectiveDraw.mcq * mcqPoints +
          effectiveDraw.tf * tfPoints +
          effectiveDraw.short * shortPoints +
          effectiveDraw.essay * essayPoints
        ).toFixed(2)
      ),
    [effectiveDraw, mcqPoints, tfPoints, shortPoints, essayPoints]
  );

  const baseExamConfig = useMemo<ExamConfig>(
    () => ({
      title: examTitle.trim() || 'ĐỀ KIỂM TRA TỪ ĐỀ CƯƠNG ÔN TẬP',
      chapterFilter: 'de-cuong',
      lessonFilter: 'all',
      lessonTitle: sourceTitleInput.trim() || 'Đề cương ôn tập',
      mcqCount: effectiveDraw.mcq,
      mcqPoints,
      tfCount: effectiveDraw.tf,
      tfPoints,
      shortCount: effectiveDraw.short,
      shortPoints,
      essayCount: effectiveDraw.essay,
      essayPoints,
      durationMinutes: Math.max(5, Math.min(180, durationMinutes || 45)),
      examCode: resolvedVariantCodes[0] || '101',
      maxViolations,
      shuffleQuestions,
      shuffleOptions,
      antiCheatEnabled: true,
      teacherBranding: getActiveBranding(),
    }),
    [
      examTitle,
      sourceTitleInput,
      effectiveDraw,
      mcqPoints,
      tfPoints,
      shortPoints,
      essayPoints,
      durationMinutes,
      resolvedVariantCodes,
      maxViolations,
      shuffleQuestions,
      shuffleOptions,
      getActiveBranding,
    ]
  );

  const handleFilesSelected = async (
    fileList: FileList | File[] | null,
    fileHandles?: Array<{ getFile: () => Promise<File> }>
  ) => {
    if (!fileList || fileList.length === 0) return;
    setExtractError(null);
    const nextItems: LocalUploadItem[] = [];
    const errors: string[] = [];

    for (let i = 0; i < fileList.length; i += 1) {
      const file = fileList[i];
      if (!file) continue;
      // Ignore Microsoft Word temporary lock files (~$filename.docx) created when a document is open
      if (file.name.startsWith('~$')) {
        errors.push(`Bỏ qua tệp khóa tạm "${file.name}" của Word.`);
        continue;
      }
      const existingSameName = uploadedFiles.some((u) => u.name === file.name);
      if (!existingSameName && uploadedFiles.length + nextItems.length >= MAX_TOTAL_SOURCES) {
        errors.push(`Tối đa ${MAX_TOTAL_SOURCES} tệp tài liệu mỗi lượt bóc tách.`);
        break;
      }
      if (file.size > MAX_LOCAL_FILE_BYTES) {
        errors.push(`Tệp "${file.name}" vượt quá 10 MB.`);
        continue;
      }
      try {
        const base64 = await readFileAsBase64Resilient(file, 4);
        nextItems.push({
          id: `sg_file_${Date.now()}_${i}`,
          name: file.name,
          size: file.size,
          mimeType: file.type || 'application/octet-stream',
          base64,
          lastModified: file.lastModified,
          rawFile: file,
          fileHandle: fileHandles?.[i],
        });
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Lỗi đọc tệp "${file.name}".`);
      }
    }

    if (nextItems.length > 0) {
      setUploadedFiles((prev) => {
        const merged = [...prev];
        for (const item of nextItems) {
          const existingIdx = merged.findIndex((u) => u.name === item.name);
          if (existingIdx >= 0) {
            merged[existingIdx] = item;
          } else {
            merged.push(item);
          }
        }
        return merged;
      });
      if (
        (sourceTitleInput === 'Đề cương ôn tập Toán 9' ||
          sourceTitleInput === 'Đề kiểm tra / Đề cương Toán 9') &&
        nextItems[0]?.name
      ) {
        const cleanedName = nextItems[0].name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        if (cleanedName) setSourceTitleInput(cleanedName);
      }
    }
    if (errors.length > 0) {
      setExtractError(errors.join(' '));
    }
  };

  const handleOpenFilePicker = async () => {
    const pickerWindow = window as unknown as {
      showOpenFilePicker?: (opts?: unknown) => Promise<Array<{ getFile: () => Promise<File> }>>;
    };
    const canUseFileSystemAccess =
      typeof window !== 'undefined' &&
      window.self === window.top &&
      typeof pickerWindow.showOpenFilePicker === 'function';

    if (canUseFileSystemAccess && pickerWindow.showOpenFilePicker) {
      try {
        const handles = await pickerWindow.showOpenFilePicker({
          multiple: true,
          types: [
            {
              description: 'Tài liệu đề thi',
              accept: {
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
                'application/pdf': ['.pdf'],
                'text/plain': ['.txt', '.md'],
                ...(extractMode === 'ai'
                  ? { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] }
                  : {}),
              },
            },
          ],
        });
        const files = await Promise.all(handles.map((h) => h.getFile()));
        await handleFilesSelected(files, handles);
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // Fallback to standard file input below if File System Access is blocked
      }
    }
    fileInputRef.current?.click();
  };

  /**
   * Re-reads the latest saved version on disk from FileSystemFileHandle or open File reference
   * right before parsing, silently falling back to the last readable snapshot if locked.
   */
  const getLatestSavedUploadedFiles = async (): Promise<LocalUploadItem[]> => {
    const refreshed = await Promise.all(
      uploadedFiles.map(async (item) => {
        try {
          const freshFile = item.fileHandle
            ? await item.fileHandle.getFile()
            : item.rawFile;
          if (!freshFile) return item;
          const freshBase64 = await readFileAsBase64Resilient(freshFile, 2);
          return {
            ...item,
            size: freshFile.size,
            lastModified: freshFile.lastModified,
            base64: freshBase64,
            rawFile: freshFile,
          };
        } catch {
          return item;
        }
      })
    );
    setUploadedFiles(refreshed);
    return refreshed;
  };

  const applyPoolCountsToDraw = (questions: Question[]) => {
    const m = questions.filter((q) => q.type === 'mcq').length;
    const t = questions.filter((q) => q.type === 'true_false').length;
    const s = questions.filter((q) => q.type === 'short_answer').length;
    const e = questions.filter((q) => q.type === 'essay').length;
    setMcqCount(m);
    setTfCount(t);
    setShortCount(s);
    setEssayCount(e);
    return { m, t, s, e };
  };

  const handleInstantLocalMix = async () => {
    setExtractError(null);
    setActionFeedback(null);

    const hasPasted = pastedExamText.trim().length > 0;
    if (totalSourceCount === 0 && !hasPasted) {
      setExtractError(
        'Vui lòng tải lên tệp Word (.docx), Text (.txt), PDF có chữ, hoặc dán nội dung đề trực tiếp vào ô văn bản.'
      );
      return;
    }

    const rangeCheck = parsePageRangeInputs(pdfFromPage, pdfToPage);
    if (rangeCheck.error) {
      setExtractError(rangeCheck.error);
      return;
    }

    setIsLocalParsing(true);
    setSourceSummaries([]);

    try {
      const latestFiles = totalSourceCount > 0 ? await getLatestSavedUploadedFiles() : [];
      const result = await parseExamSourcesLocally({
        sourceTitle: sourceTitleInput.trim() || 'Đề kiểm tra tải lên',
        uploadedFiles: latestFiles.map((f) => ({
          name: f.name,
          mimeType: f.mimeType,
          base64: f.base64,
        })),
        pastedText: pastedExamText,
        fromPage: rangeCheck.fromPage,
        toPage: rangeCheck.toPage,
      });

      setSourceSummaries(result.fileSummaries);

      if (result.questions.length === 0) {
        const firstErr = result.fileSummaries.find((s) => s.status === 'error')?.detail;
        throw new Error(
          firstErr ||
            'Không tách được câu hỏi theo định dạng chuẩn ("Câu 1: ... A. ... B. ... C. ... D. ..."). Nếu là ảnh chụp/PDF scan, hãy chuyển sang tab "Bóc tách bằng AI".'
        );
      }

      const items = result.questions;
      setExtractedQuestions(items);
      const nextSel: Record<string, boolean> = {};
      items.forEach((q) => {
        nextSel[q.id] = true;
      });
      setSelectedIds(nextSel);
      setEditingId(null);

      const { m, t, s, e } = applyPoolCountsToDraw(items);

      const initialConfig: ExamConfig = {
        ...baseExamConfig,
        mcqCount: m,
        tfCount: t,
        shortCount: s,
        essayCount: e,
      };
      const variants = generateMixedExamSet(items, initialConfig, resolvedVariantCodes);
      setMixedVariants(variants);
      setActivePreviewTab(variants.length > 1 ? 'matrix' : variants[0]?.examCode || 'matrix');

      const missingNotice =
        result.missingAnswerCount > 0
          ? ` (Lưu ý: có ${result.missingAnswerCount} câu chưa thấy đánh dấu đáp án ở file gốc, tạm mặc định A — bạn có thể bấm nút sửa ở cột bên phải để chọn lại).`
          : '';

      setActionFeedback({
        type: 'success',
        text: `Trộn nhanh tức thì trong ${result.durationMs}ms (0 AI): đã tách ${items.length} câu (tự nhận diện đáp án ${result.detectedAnswerCount}/${items.length} câu) và tạo sẵn ${variants.length} mã đề (${resolvedVariantCodes.join(', ')}).${missingNotice}`,
      });
    } catch (err) {
      setExtractError(err instanceof Error ? err.message : 'Lỗi phân tích đề cục bộ.');
    } finally {
      setIsLocalParsing(false);
    }
  };

  const handleExtractStudyGuide = async () => {
    setExtractError(null);
    setActionFeedback(null);

    if (totalSourceCount === 0) {
      setExtractError(
        'Vui lòng tải lên ít nhất 1 tệp đề cương từ máy (.docx, .pdf, .txt hoặc ảnh chụp).'
      );
      return;
    }

    const rangeCheck = parsePageRangeInputs(pdfFromPage, pdfToPage);
    if (rangeCheck.error) {
      setExtractError(rangeCheck.error);
      return;
    }

    setIsExtracting(true);
    setExtractProgress(null);
    setSourceSummaries([]);

    try {
      const latestFiles = await getLatestSavedUploadedFiles();
      const data = await extractQuestionsFromSources({
        mode: 'study_guide',
        chapterId: 'de-cuong',
        chapterTitle: sourceTitleInput.trim() || 'Đề cương ôn tập Toán 9',
        uploadedFiles: latestFiles.map((f) => ({
          name: f.name,
          mimeType: f.mimeType,
          base64: f.base64,
        })),
        extractionNote: extractionNote.trim() || undefined,
        fromPage: rangeCheck.fromPage,
        toPage: rangeCheck.toPage,
        onProgress: (progress) => setExtractProgress(progress),
        onSourceSummaries: (summaries) => setSourceSummaries(summaries),
      });

      const items = Array.isArray(data.questions) ? data.questions : [];
      if (items.length === 0) {
        throw new Error('AI không tìm thấy câu hỏi Toán học hợp lệ trong tài liệu/khoảng trang đã chọn.');
      }

      setExtractedQuestions(items);
      const nextSel: Record<string, boolean> = {};
      items.forEach((q) => {
        nextSel[q.id] = true;
      });
      setSelectedIds(nextSel);
      setEditingId(null);

      const { m, t, s, e } = applyPoolCountsToDraw(items);

      // Immediately generate initial mixed variants so teacher can preview or export in 1 click
      const initialConfig: ExamConfig = {
        ...baseExamConfig,
        mcqCount: m,
        tfCount: t,
        shortCount: s,
        essayCount: e,
      };
      const variants = generateMixedExamSet(items, initialConfig, resolvedVariantCodes);
      setMixedVariants(variants);
      setActivePreviewTab(variants.length > 1 ? 'matrix' : variants[0]?.examCode || 'matrix');
      setActionFeedback({
        type: 'success',
        text: `Đã bóc tách ${items.length} câu hỏi từ đề cương và tạo sẵn ${variants.length} mã đề trộn (${resolvedVariantCodes.join(', ')}).`,
      });
    } catch (err) {
      setExtractError(normalizeClientAiErrorMessage(err));
    } finally {
      setIsExtracting(false);
      setExtractProgress(null);
    }
  };

  const handleGenerateMixedSet = () => {
    setActionFeedback(null);
    if (activePool.length === 0) {
      setActionFeedback({
        type: 'error',
        text: 'Chưa có câu hỏi nào được chọn trong danh sách đề cương.',
      });
      return;
    }
    if (totalDrawnQuestions === 0) {
      setActionFeedback({
        type: 'error',
        text: 'Vui lòng chọn số lượng câu hỏi cần rút lớn hơn 0 ở ít nhất một phần.',
      });
      return;
    }
    const variants = generateMixedExamSet(activePool, baseExamConfig, resolvedVariantCodes);
    setMixedVariants(variants);
    setActivePreviewTab((prev) =>
      prev === 'matrix' || variants.some((v) => v.examCode === prev)
        ? prev
        : variants.length > 1
          ? 'matrix'
          : variants[0]?.examCode || 'matrix'
    );
    setActionFeedback({
      type: 'success',
      text: `Đã trộn thành công ${variants.length} mã đề (${variants.map((v) => v.examCode).join(', ')}), mỗi mã gồm ${totalDrawnQuestions} câu (${formatScore(totalMixScore)} điểm).`,
    });
  };

  const handleAutoScaleTo10 = () => {
    const m = effectiveDraw.mcq;
    const t = effectiveDraw.tf;
    const s = effectiveDraw.short;
    const e = effectiveDraw.essay;
    const total = m + t + s + e;
    if (total === 0) return;

    // Weight ratios aligned with MoET structure (MCQ: 0.25, T/F: 1.0, Short: 0.5, Essay: 1.5)
    const rawWeight = m * 0.25 + t * 1.0 + s * 0.5 + e * 1.5;
    if (rawWeight <= 0) return;
    const factor = 10 / rawWeight;
    const roundQuarter = (v: number) => Math.max(0.1, Math.round(v * 100) / 100);

    const nextMcq = m > 0 ? roundQuarter(0.25 * factor) : mcqPoints;
    const nextTf = t > 0 ? roundQuarter(1.0 * factor) : tfPoints;
    const nextShort = s > 0 ? roundQuarter(0.5 * factor) : shortPoints;
    let nextEssay = e > 0 ? roundQuarter(1.5 * factor) : essayPoints;

    // Adjust last non-zero section slightly to hit exact 10.00
    const partial =
      (m > 0 ? m * nextMcq : 0) +
      (t > 0 ? t * nextTf : 0) +
      (s > 0 ? s * nextShort : 0) +
      (e > 0 ? e * nextEssay : 0);
    const diff = Number((10 - partial).toFixed(2));
    if (Math.abs(diff) > 0 && Math.abs(diff) <= 0.5) {
      if (e > 0) nextEssay = Math.max(0.1, Number((nextEssay + diff / e).toFixed(2)));
      else if (s > 0) {
        setShortPoints(Math.max(0.1, Number((nextShort + diff / s).toFixed(2))));
      } else if (t > 0) {
        setTfPoints(Math.max(0.1, Number((nextTf + diff / t).toFixed(2))));
      } else if (m > 0) {
        setMcqPoints(Math.max(0.1, Number((nextMcq + diff / m).toFixed(2))));
      }
    }

    if (m > 0) setMcqPoints(nextMcq);
    if (t > 0) setTfPoints(nextTf);
    if (s > 0) setShortPoints(nextShort);
    if (e > 0) setEssayPoints(nextEssay);
  };

  const handleUpdateQuestion = (qId: string, updater: (prev: Question) => Question) => {
    setExtractedQuestions((prev) => prev.map((q) => (q.id === qId ? updater(q) : q)));
  };

  const handleDeleteQuestion = (qId: string) => {
    setExtractedQuestions((prev) => prev.filter((q) => q.id !== qId));
    setSelectedIds((prev) => {
      const next = { ...prev };
      delete next[qId];
      return next;
    });
    if (editingId === qId) setEditingId(null);
  };

  const handleAddQuestionsFromModal = (added: Question[]) => {
    if (added.length === 0) return;
    const wasEmpty = extractedQuestions.length === 0;
    const nextPool = [...extractedQuestions, ...added];
    setExtractedQuestions(nextPool);
    setSelectedIds((prev) => {
      const next = { ...prev };
      added.forEach((q) => {
        next[q.id] = true;
      });
      return next;
    });
    if (wasEmpty) {
      applyPoolCountsToDraw(nextPool);
    }
    setFilterType('all');
    setActionFeedback({
      type: 'success',
      text: `Đã bổ sung ${added.length} câu hỏi vào kho đề cương trộn đề.`,
    });
  };

  const ensureCurrentVariants = (): MixedExamVariant[] => {
    if (activePool.length === 0 || totalDrawnQuestions === 0) return [];
    const generated = generateMixedExamSet(activePool, baseExamConfig, resolvedVariantCodes);
    setMixedVariants(generated);
    return generated;
  };

  const handleExport = async (format: 'word' | 'pdf', includeAnswerKey: boolean) => {
    const variantsToExport = mixedVariants.length > 0 ? mixedVariants : ensureCurrentVariants();
    if (variantsToExport.length === 0) {
      setActionFeedback({
        type: 'error',
        text: 'Vui lòng bóc tách đề cương và rút ít nhất 1 câu hỏi trước khi xuất file.',
      });
      return;
    }

    const busyKey = `${format}_${includeAnswerKey ? 'key' : 'exam'}`;
    setExportBusy(busyKey);
    setActionFeedback(null);
    try {
      const opts = {
        includeAnswerKey,
        scopeLabel: sourceTitleInput.trim() || 'Đề cương ôn tập',
      };
      if (format === 'word') {
        await exportMixedExamSetToWord(variantsToExport, baseExamConfig, opts);
      } else {
        await exportMixedExamSetToPdf(variantsToExport, baseExamConfig, opts);
      }
      setActionFeedback({
        type: 'success',
        text: `Đã xuất thành công ${variantsToExport.length} mã đề sang ${format === 'word' ? 'Word (.docx)' : 'PDF'}${includeAnswerKey ? ' kèm bảng đáp án tổng hợp' : ''}.`,
      });
    } catch (err) {
      setActionFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Lỗi khi xuất bộ đề trộn.',
      });
    } finally {
      setExportBusy(null);
    }
  };

  const handlePushToRoom = () => {
    if (activePool.length === 0 || totalDrawnQuestions === 0) {
      setActionFeedback({
        type: 'error',
        text: 'Vui lòng bóc tách đề cương và chọn số câu cần rút trước khi đẩy sang Phòng kiểm tra Online.',
      });
      return;
    }

    // Limit sourceQuestions stored in Firestore examData/source to activePool (max 80 docs/room)
    // Also verify variant build works cleanly before pushing
    const previewOne = buildVariantFromSourcePool(activePool, {
      ...baseExamConfig,
      examCode: resolvedVariantCodes[0] || '101',
    });
    if (previewOne.length === 0) {
      setActionFeedback({
        type: 'error',
        text: 'Không tạo được câu hỏi hợp lệ từ đề cương đã chọn.',
      });
      return;
    }

    clearMixerDraftState();
    onPushToOnlineRoom({
      config: baseExamConfig,
      sourceQuestions: activePool.slice(0, 80),
      variantCodes: resolvedVariantCodes,
      sourceLabel: sourceTitleInput.trim() || 'Đề cương ôn tập',
    });
  };

  const filteredQuestions = useMemo(() => {
    if (filterType === 'all') return extractedQuestions;
    return extractedQuestions.filter((q) => q.type === filterType);
  }, [extractedQuestions, filterType]);

  const activeVariantPreview = useMemo(() => {
    if (activePreviewTab === 'matrix') return null;
    return mixedVariants.find((v) => v.examCode === activePreviewTab) || mixedVariants[0] || null;
  }, [mixedVariants, activePreviewTab]);

  return (
    <div className="space-y-6">
      <DraftStatusBar
        lastSavedAt={lastSavedAt}
        isDirty={isDirty}
        onResetDraft={handleResetMixerDraft}
        onFinalizeOfficial={handleFinalizeMixerOfficial}
        officialNotice={officialNotice}
      />

      {/* Header Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-700">
              <Shuffle className="w-4 h-4 shrink-0" />
              <span>TRỘN ĐỀ NHANH KIỂU AZOTA / YOUNGMIX &amp; BÓC TÁCH ĐỀ CƯƠNG</span>
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Trộn đề tức thì từ file có sẵn hoặc Bóc tách Đề cương
            </h2>
            <p className="text-xs text-slate-500 max-w-3xl leading-relaxed">
              Nếu bạn đã có sẵn file đề <strong>Word (.docx), Text (.txt), PDF có lớp chữ</strong> hoặc văn bản copy từ
              Word (định dạng kiểu Azota / Youngmix: gạch chân, tô đỏ, bôi vàng, *A. hoặc bảng đáp án cuối đề), hãy dùng
              chế độ <strong>Trộn nhanh không cần AI</strong> để trộn tức thì trong chưa tới 1 giây. Nếu là ảnh chụp hoặc
              PDF scan, chọn tab <strong>Bóc tách bằng AI</strong>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
            <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 font-bold">
              Nguồn câu hỏi: {extractedQuestions.length} câu
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-800 font-bold">
              Đang chọn: {activePool.length} câu
            </span>
          </div>
        </div>

        {/* STEP 1: Upload File / Paste Text & Parse/Extract */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-4">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-indigo-700 text-white inline-flex items-center justify-center text-[11px]">
                1
              </span>
              <span>Nguồn đề &amp; Phương thức xử lý</span>
            </div>

            {/* Mode Selector: Fast Local (Azota/Youngmix) vs AI OCR */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setExtractMode('fast_local');
                  setExtractError(null);
                }}
                className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  extractMode === 'fast_local'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white/70'
                }`}
              >
                <Zap className="w-3.5 h-3.5 shrink-0" />
                <span>Trộn nhanh</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setExtractMode('ai');
                  setExtractError(null);
                }}
                className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  extractMode === 'ai'
                    ? 'bg-indigo-700 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white/70'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Bóc tách AI (Ảnh/Scan)</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tên đề kiểm tra / Nguồn tài liệu
              </label>
              <input
                type="text"
                value={sourceTitleInput}
                onChange={(e) => setSourceTitleInput(e.target.value)}
                placeholder="VD: Đề kiểm tra giữa học kỳ II Toán 9"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {/* Local File Upload */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {extractMode === 'fast_local'
                  ? 'Tải file đề có sẵn (.docx, .txt, PDF có chữ)'
                  : 'Tải tệp đề cương từ máy (.docx, .pdf, .txt, ảnh chụp)'}
              </label>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={
                  extractMode === 'fast_local'
                    ? '.docx,.txt,.md,.pdf'
                    : '.pdf,.docx,.txt,.md,image/png,image/jpeg,image/webp'
                }
                className="hidden"
                onChange={(e) => {
                  void handleFilesSelected(e.target.files);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => void handleOpenFilePicker()}
                onDragOver={(e) => {
                  e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleFilesSelected(e.dataTransfer.files);
                }}
                className={`w-full border-2 border-dashed rounded-2xl p-4 text-center transition cursor-pointer ${
                  extractMode === 'fast_local'
                    ? 'border-emerald-200 hover:border-emerald-400 bg-emerald-50/40 hover:bg-emerald-50'
                    : 'border-indigo-200 hover:border-indigo-400 bg-indigo-50/40 hover:bg-indigo-50'
                }`}
              >
                <Upload
                  className={`w-5 h-5 mx-auto mb-1.5 ${
                    extractMode === 'fast_local' ? 'text-emerald-600' : 'text-indigo-600'
                  }`}
                />
                <div className="text-xs font-bold text-slate-800">
                  {extractMode === 'fast_local'
                    ? 'Chọn hoặc kéo thả file Word (.docx), Text (.txt), PDF có lớp chữ'
                    : 'Chọn hoặc kéo thả file Word (.docx), PDF hoặc ảnh đề cương'}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Tối đa {MAX_TOTAL_SOURCES} nguồn • Dung lượng tối đa 10 MB/tệp • Tự lấy bản đã lưu gần nhất dù chưa đóng file
                </div>
              </button>

              {uploadedFiles.length > 0 && (
                <div className="mt-2 space-y-1.5">
                  {uploadedFiles.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span className="font-semibold text-slate-800 truncate">{f.name}</span>
                        <span className="text-slate-400 shrink-0">({formatBytes(f.size)})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setUploadedFiles((prev) => prev.filter((item) => item.id !== f.id))
                        }
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Bỏ tệp này"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {extractMode === 'fast_local' ? (
              <>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="inline-flex items-center gap-1 text-xs font-bold text-slate-700">
                      <ClipboardPaste className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Hoặc dán trực tiếp nội dung đề (tùy chọn)</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setPastedExamText(SAMPLE_AZOTA_EXAM_TEXT)}
                      className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                    >
                      Chèn mẫu chuẩn Azota
                    </button>
                  </div>
                  <textarea
                    rows={5}
                    value={pastedExamText}
                    onChange={(e) => setPastedExamText(e.target.value)}
                    placeholder={`Câu 1: Tập nghiệm của phương trình...\n*A. $x = 1$\nB. $x = 2$\nC. $x = 3$\nD. $x = 4$`}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-[11px] text-emerald-950 space-y-1 leading-relaxed">
                  <div className="font-extrabold text-emerald-800">
                    Tự động nhận diện đáp án chuẩn Azota / Youngmix (0 tốn AI):
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 text-emerald-900">
                    <li>
                      <strong>Trong Word (.docx):</strong> giữ công thức Word Equation ($...$), nhận diện đáp án{' '}
                      <strong>gạch chân</strong>, <strong>tô màu đỏ</strong>, <strong>highlight vàng</strong>,{' '}
                      <strong>in đậm riêng phương án đúng</strong> hoặc <strong>Bảng đáp án</strong> cuối file.
                    </li>
                    <li>
                      <strong>Trong Text / Dán trực tiếp:</strong> đánh dấu <code>*A.</code>, <code>#A.</code>,{' '}
                      <code>Đáp án: A</code>, Đúng/Sai <code>(Đ)</code>/<code>(S)</code>, hoặc bảng đáp án cuối đề.
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => void handleInstantLocalMix()}
                  disabled={isLocalParsing}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white text-sm font-bold shadow-xs transition cursor-pointer"
                >
                  {isLocalParsing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang đọc tệp &amp; trộn đề tức thì...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      <span>Phân tích &amp; Trộn đề</span>
                    </>
                  )}
                </button>
              </>
            ) : (
              <>
                {/* Optional PDF Page Range */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700">
                      Khoảng trang PDF (tùy chọn)
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Để trống = quét toàn bộ • Tối đa {MAX_PDF_PAGES_PER_RUN} trang/lượt
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Từ trang
                      </label>
                      <input
                        type="number"
                        min={1}
                        inputMode="numeric"
                        value={pdfFromPage}
                        onChange={(e) => setPdfFromPage(e.target.value)}
                        placeholder="1"
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:border-indigo-500 focus:outline-none tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Đến trang
                      </label>
                      <input
                        type="number"
                        min={1}
                        inputMode="numeric"
                        value={pdfToPage}
                        onChange={(e) => setPdfToPage(e.target.value)}
                        placeholder="Cuối file"
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:border-indigo-500 focus:outline-none tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ghi chú cho AI khi bóc tách (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={extractionNote}
                    onChange={(e) => setExtractionNote(e.target.value)}
                    placeholder="VD: Chỉ lấy phần trắc nghiệm & đúng/sai, giữ nguyên ký hiệu vectơ..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleExtractStudyGuide}
                  disabled={isExtracting}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:bg-indigo-400 text-white text-sm font-bold shadow-xs transition cursor-pointer"
                >
                  {isExtracting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {extractProgress?.pageFrom
                          ? `Đang bóc tách trang ${extractProgress.pageFrom}–${extractProgress.pageTo}/${extractProgress.totalPages}...`
                          : 'Đang chuẩn bị & chia cụm trang PDF...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Bóc tách Đề cương bằng AI</span>
                    </>
                  )}
                </button>

                {isExtracting && (
                  <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-indigo-900">
                        {extractProgress
                          ? extractProgress.pageFrom
                            ? `Cụm ${extractProgress.currentChunk}/${extractProgress.totalChunks}: Trang ${extractProgress.pageFrom}–${extractProgress.pageTo} / ${extractProgress.totalPages}`
                            : `Đang xử lý phần ${extractProgress.currentChunk}/${extractProgress.totalChunks}`
                          : 'Đang đọc cấu trúc trang PDF trên máy chủ...'}
                      </span>
                      {extractProgress && (
                        <span className="font-bold text-indigo-700 tabular-nums shrink-0">
                          Đã tách {extractProgress.extractedCount} câu
                        </span>
                      )}
                    </div>
                    <progress
                      max={100}
                      value={
                        extractProgress
                          ? Math.min(
                              100,
                              Math.round(
                                ((extractProgress.chunkCompleted
                                  ? extractProgress.currentChunk
                                  : Math.max(0.15, extractProgress.currentChunk - 0.5)) /
                                  Math.max(1, extractProgress.totalChunks)) *
                                  100
                              )
                            )
                          : 8
                      }
                      className="w-full h-2 rounded-full overflow-hidden bg-indigo-100 [&::-webkit-progress-bar]:bg-indigo-100 [&::-webkit-progress-value]:bg-indigo-600 [&::-webkit-progress-value]:transition-all [&::-webkit-progress-value]:duration-300 [&::-moz-progress-bar]:bg-indigo-600"
                    />
                    {extractProgress?.sourceLabel && (
                      <div className="text-[11px] text-indigo-700 truncate">
                        Tệp: {extractProgress.sourceLabel}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {extractError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{extractError}</span>
              </div>
            )}

            {sourceSummaries.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {sourceSummaries.map((s, idx) => (
                  <div
                    key={`${s.label}_${idx}`}
                    className={`px-3 py-2 rounded-xl border text-xs flex items-start gap-2 ${
                      s.status === 'ok'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}
                  >
                    {s.status === 'ok' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="font-bold truncate">{s.label}</div>
                      <div className="text-[11px] opacity-90">{s.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Extracted Question Pool Review & Editor */}
          <div className="lg:col-span-7 flex flex-col border border-slate-200 rounded-2xl bg-slate-50/70 overflow-hidden">
            <div className="px-4 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold text-slate-900">
                  Kho câu hỏi đã bóc tách ({activePool.length}/{extractedQuestions.length} câu chọn)
                </span>
                {extractedQuestions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const allSelected = extractedQuestions.every((q) => selectedIds[q.id]);
                      const next: Record<string, boolean> = {};
                      extractedQuestions.forEach((q) => {
                        next[q.id] = !allSelected;
                      });
                      setSelectedIds(next);
                    }}
                    className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
                  >
                    {extractedQuestions.every((q) => selectedIds[q.id]) ? 'Bỏ chọn hết' : 'Chọn tất cả'}
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as 'all' | QuestionType)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
                >
                  <option value="all">Tất cả dạng ({extractedQuestions.length})</option>
                  <option value="mcq">
                    Trắc nghiệm ({extractedQuestions.filter((q) => q.type === 'mcq').length})
                  </option>
                  <option value="true_false">
                    Đúng/Sai ({extractedQuestions.filter((q) => q.type === 'true_false').length})
                  </option>
                  <option value="short_answer">
                    Trả lời ngắn ({extractedQuestions.filter((q) => q.type === 'short_answer').length})
                  </option>
                  <option value="essay">
                    Tự luận ({extractedQuestions.filter((q) => q.type === 'essay').length})
                  </option>
                </select>
                <button
                  type="button"
                  onClick={() => setShowAddQuestionModal(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm câu</span>
                </button>
              </div>
            </div>

            <div className="p-3 sm:p-4 space-y-3 max-h-[520px] overflow-y-auto">
              {filteredQuestions.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <Layers className="w-9 h-9 text-slate-300 mx-auto" />
                  <div className="text-sm font-bold text-slate-600">
                    Chưa có câu hỏi nào trong kho trộn đề
                  </div>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Tải file Word/Text hoặc dán đề ở cột bên trái rồi bấm &ldquo;Phân tích &amp; Trộn đề ngay&rdquo;
                    (không cần AI), hoặc dùng tab &ldquo;Bóc tách AI&rdquo; cho ảnh chụp/PDF scan.
                  </p>
                </div>
              ) : (
                filteredQuestions.map((q, idx) => {
                  const isSelected = Boolean(selectedIds[q.id]);
                  const isEditing = editingId === q.id;
                  return (
                    <div
                      key={q.id}
                      className={`rounded-2xl border p-3.5 transition ${
                        isSelected
                          ? 'bg-white border-indigo-200 shadow-2xs'
                          : 'bg-slate-100/80 border-slate-200 opacity-70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) =>
                              setSelectedIds((prev) => ({
                                ...prev,
                                [q.id]: e.target.checked,
                              }))
                            }
                            className="w-4 h-4 rounded text-indigo-600"
                          />
                          <span className="text-xs font-extrabold text-slate-900">
                            Câu #{idx + 1}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[11px] font-bold">
                            {TYPE_LABELS[q.type]}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-semibold">
                            {DIFF_LABELS[q.difficulty]}
                          </span>
                        </label>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingId(isEditing ? null : q.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-700 cursor-pointer"
                            title={isEditing ? 'Đóng chỉnh sửa' : 'Chỉnh sửa câu hỏi'}
                          >
                            {isEditing ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Edit3 className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            title="Xóa câu hỏi"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {isEditing ? (
                        <div className="space-y-2.5 text-xs pt-1 border-t border-slate-100">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block font-bold text-slate-600 mb-1">Dạng câu hỏi</label>
                              <select
                                value={q.type}
                                onChange={(e) => {
                                  const nextType = e.target.value as QuestionType;
                                  handleUpdateQuestion(q.id, (prev) => ({
                                    ...prev,
                                    type: nextType,
                                    options:
                                      nextType === 'mcq'
                                        ? prev.options || [
                                            'A. Phương án 1',
                                            'B. Phương án 2',
                                            'C. Phương án 3',
                                            'D. Phương án 4',
                                          ]
                                        : prev.options,
                                    correctOptionIndex:
                                      nextType === 'mcq' ? prev.correctOptionIndex ?? 0 : prev.correctOptionIndex,
                                    tfStatements:
                                      nextType === 'true_false'
                                        ? prev.tfStatements || [
                                            { id: 's1', statement: 'Mệnh đề a', isCorrect: true },
                                            { id: 's2', statement: 'Mệnh đề b', isCorrect: false },
                                            { id: 's3', statement: 'Mệnh đề c', isCorrect: true },
                                            { id: 's4', statement: 'Mệnh đề d', isCorrect: false },
                                          ]
                                        : prev.tfStatements,
                                    shortAnswerKey:
                                      nextType === 'short_answer' ? prev.shortAnswerKey || '0' : prev.shortAnswerKey,
                                    essaySolution:
                                      nextType === 'essay' ? prev.essaySolution || prev.explanation : prev.essaySolution,
                                  }));
                                }}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                              >
                                <option value="mcq">Trắc nghiệm 4 lựa chọn</option>
                                <option value="true_false">Đúng / Sai (4 ý)</option>
                                <option value="short_answer">Trả lời ngắn</option>
                                <option value="essay">Tự luận</option>
                              </select>
                            </div>
                            <div>
                              <label className="block font-bold text-slate-600 mb-1">Mức độ</label>
                              <select
                                value={q.difficulty}
                                onChange={(e) =>
                                  handleUpdateQuestion(q.id, (prev) => ({
                                    ...prev,
                                    difficulty: e.target.value as Difficulty,
                                  }))
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                              >
                                <option value="NB">Nhận biết</option>
                                <option value="TH">Thông hiểu</option>
                                <option value="VD">Vận dụng</option>
                                <option value="VDC">Vận dụng cao</option>
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="block font-bold text-slate-600 mb-1">
                              Nội dung đề bài (hỗ trợ KaTeX $...$)
                            </label>
                            <textarea
                              rows={2}
                              value={q.prompt}
                              onChange={(e) =>
                                handleUpdateQuestion(q.id, (prev) => ({
                                  ...prev,
                                  prompt: e.target.value,
                                }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono"
                            />
                          </div>

                          {q.type === 'mcq' && (
                            <div className="space-y-1.5">
                              <label className="block font-bold text-slate-600">
                                4 phương án (chọn nút radio cho đáp án đúng)
                              </label>
                              {(q.options || ['', '', '', '']).map((opt, optIdx) => (
                                <div key={optIdx} className="flex items-center gap-2">
                                  <input
                                    type="radio"
                                    name={`edit_mcq_${q.id}`}
                                    checked={q.correctOptionIndex === optIdx}
                                    onChange={() =>
                                      handleUpdateQuestion(q.id, (prev) => ({
                                        ...prev,
                                        correctOptionIndex: optIdx,
                                      }))
                                    }
                                  />
                                  <input
                                    type="text"
                                    value={opt}
                                    onChange={(e) =>
                                      handleUpdateQuestion(q.id, (prev) => {
                                        const nextOpts = [...(prev.options || ['', '', '', ''])];
                                        nextOpts[optIdx] = e.target.value;
                                        return { ...prev, options: nextOpts };
                                      })
                                    }
                                    className="flex-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white"
                                  />
                                </div>
                              ))}
                            </div>
                          )}

                          {q.type === 'true_false' && (
                            <div className="space-y-1.5">
                              <label className="block font-bold text-slate-600">4 mệnh đề Đúng / Sai</label>
                              {(q.tfStatements || []).map((st, sIdx) => (
                                <div key={st.id} className="flex items-center gap-2">
                                  <span className="font-bold w-5">{TF_LETTERS[sIdx]})</span>
                                  <input
                                    type="text"
                                    value={st.statement}
                                    onChange={(e) =>
                                      handleUpdateQuestion(q.id, (prev) => {
                                        const nextSt = [...(prev.tfStatements || [])];
                                        nextSt[sIdx] = { ...nextSt[sIdx], statement: e.target.value };
                                        return { ...prev, tfStatements: nextSt };
                                      })
                                    }
                                    className="flex-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleUpdateQuestion(q.id, (prev) => {
                                        const nextSt = [...(prev.tfStatements || [])];
                                        nextSt[sIdx] = {
                                          ...nextSt[sIdx],
                                          isCorrect: !nextSt[sIdx].isCorrect,
                                        };
                                        return { ...prev, tfStatements: nextSt };
                                      })
                                    }
                                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                                      st.isCorrect
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-rose-100 text-rose-800'
                                    }`}
                                  >
                                    {st.isCorrect ? 'Đúng' : 'Sai'}
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          {q.type === 'short_answer' && (
                            <div>
                              <label className="block font-bold text-slate-600 mb-1">Đáp số chuẩn</label>
                              <input
                                type="text"
                                value={q.shortAnswerKey || ''}
                                onChange={(e) =>
                                  handleUpdateQuestion(q.id, (prev) => ({
                                    ...prev,
                                    shortAnswerKey: e.target.value,
                                  }))
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono"
                              />
                            </div>
                          )}

                          {q.type === 'essay' && (
                            <div>
                              <label className="block font-bold text-slate-600 mb-1">Lời giải chi tiết tự luận</label>
                              <textarea
                                rows={3}
                                value={q.essaySolution || ''}
                                onChange={(e) =>
                                  handleUpdateQuestion(q.id, (prev) => ({
                                    ...prev,
                                    essaySolution: e.target.value,
                                  }))
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                              />
                            </div>
                          )}

                          <div>
                            <label className="block font-bold text-slate-600 mb-1">Giải thích / Hướng dẫn chấm</label>
                            <textarea
                              rows={2}
                              value={q.explanation}
                              onChange={(e) =>
                                handleUpdateQuestion(q.id, (prev) => ({
                                  ...prev,
                                  explanation: e.target.value,
                                }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
                            />
                          </div>

                          {q.images && q.images.length > 0 && (
                            <div>
                              <label className="block font-bold text-slate-600 mb-1">
                                Hình ảnh / Công thức ảnh đính kèm ({q.images.length})
                              </label>
                              <QuestionImagesBlock
                                question={q}
                                editable
                                compact
                                onRemoveImage={(imgId) =>
                                  handleUpdateQuestion(q.id, (prev) => {
                                    const token = `[[IMG:${imgId}]]`;
                                    return {
                                      ...prev,
                                      prompt: (prev.prompt || '').split(token).join('').trim(),
                                      options: prev.options?.map((o) => o.split(token).join('').trim()),
                                      tfStatements: prev.tfStatements?.map((s) => ({
                                        ...s,
                                        statement: s.statement.split(token).join('').trim(),
                                      })),
                                      images: (prev.images || []).filter((im) => im.id !== imgId),
                                    };
                                  })
                                }
                              />
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2 text-xs text-slate-800">
                          <MathView text={q.prompt} images={q.images} className="font-medium leading-relaxed" />
                          <QuestionImagesBlock question={q} compact className="mt-1.5" />

                          {q.type === 'mcq' && q.options && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-2">
                              {q.options.map((opt, optIdx) => {
                                const isAns = optIdx === q.correctOptionIndex;
                                return (
                                  <div
                                    key={optIdx}
                                    className={`px-2.5 py-1.5 rounded-lg border ${
                                      isAns
                                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                                        : 'bg-slate-50 border-slate-200 text-slate-700'
                                    }`}
                                  >
                                    <MathView text={opt} images={q.images} />
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {q.type === 'true_false' && q.tfStatements && (
                            <div className="space-y-1 pl-2">
                              {q.tfStatements.map((st, sIdx) => (
                                <div
                                  key={st.id}
                                  className="flex items-start justify-between gap-2 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200"
                                >
                                  <div className="flex items-start gap-1.5">
                                    <span className="font-bold">{TF_LETTERS[sIdx]})</span>
                                    <MathView text={st.statement} images={q.images} />
                                  </div>
                                  <span
                                    className={`shrink-0 font-bold ${
                                      st.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                                    }`}
                                  >
                                    {st.isCorrect ? 'Đúng' : 'Sai'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          {q.type === 'short_answer' && (
                            <div className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 inline-block font-bold">
                              Đáp số: <span className="font-mono">{q.shortAnswerKey || '—'}</span>
                            </div>
                          )}

                          {q.type === 'essay' && (q.essaySolution || q.explanation) && (
                            <div className="px-2.5 py-1.5 rounded-lg bg-blue-50/70 border border-blue-200 text-slate-700">
                              <span className="font-bold text-blue-900">Hướng dẫn: </span>
                              <MathView text={q.essaySolution || q.explanation} images={q.images} />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* STEP 2: Configure Draw Counts & Variant Mixing */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-600">
            <span className="w-5 h-5 rounded-full bg-indigo-700 text-white inline-flex items-center justify-center text-[11px]">
              2
            </span>
            <span>Cấu hình rút đề &amp; trộn mã đề</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => applyPoolCountsToDraw(activePool)}
              disabled={activePool.length === 0}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 text-xs font-bold cursor-pointer"
            >
              Rút toàn bộ ({activePool.length} câu)
            </button>
            <button
              type="button"
              onClick={handleAutoScaleTo10}
              disabled={totalDrawnQuestions === 0}
              className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 text-emerald-800 border border-emerald-200 text-xs font-bold cursor-pointer"
            >
              Tự động chia thang 10đ
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Tiêu đề đề kiểm tra</label>
            <input
              type="text"
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Thời gian làm bài (phút)</label>
            <input
              type="number"
              min={5}
              max={180}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Math.max(5, Math.min(180, Number(e.target.value) || 45)))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Question Type Draw Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {
              label: 'Phần I: Trắc nghiệm',
              available: poolCounts.mcq,
              count: effectiveDraw.mcq,
              setCount: setMcqCount,
              points: mcqPoints,
              setPoints: setMcqPoints,
              accent: 'border-blue-200 bg-blue-50/40',
            },
            {
              label: 'Phần II: Đúng / Sai',
              available: poolCounts.true_false,
              count: effectiveDraw.tf,
              setCount: setTfCount,
              points: tfPoints,
              setPoints: setTfPoints,
              accent: 'border-emerald-200 bg-emerald-50/40',
            },
            {
              label: 'Phần III: Trả lời ngắn',
              available: poolCounts.short_answer,
              count: effectiveDraw.short,
              setCount: setShortCount,
              points: shortPoints,
              setPoints: setShortPoints,
              accent: 'border-amber-200 bg-amber-50/40',
            },
            {
              label: 'Phần IV: Tự luận',
              available: poolCounts.essay,
              count: effectiveDraw.essay,
              setCount: setEssayCount,
              points: essayPoints,
              setPoints: setEssayPoints,
              accent: 'border-purple-200 bg-purple-50/40',
            },
          ].map((part) => (
            <div key={part.label} className={`rounded-2xl border p-3.5 space-y-2.5 ${part.accent}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900">{part.label}</span>
                <span className="text-[11px] font-bold text-slate-500">
                  Có {part.available} câu
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                    Số câu rút
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={part.available}
                    value={part.count}
                    onChange={(e) =>
                      part.setCount(
                        Math.max(0, Math.min(part.available, Math.floor(Number(e.target.value) || 0)))
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-sm font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                    Điểm / câu
                  </label>
                  <input
                    type="number"
                    min={0.05}
                    max={10}
                    step={0.05}
                    value={part.points}
                    onChange={(e) =>
                      part.setPoints(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-sm font-bold text-slate-900"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Mixing Options */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end bg-slate-50 rounded-2xl border border-slate-200 p-4">
          <div className="lg:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Số mã đề trộn</label>
            <input
              type="number"
              min={1}
              max={20}
              value={variantCount}
              onChange={(e) =>
                setVariantCount(Math.max(1, Math.min(20, Math.floor(Number(e.target.value) || 1))))
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-900"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Mã đề bắt đầu</label>
            <input
              type="text"
              value={startCode}
              onChange={(e) => setStartCode(e.target.value)}
              placeholder="101"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-900 font-mono"
            />
          </div>
          <div className="lg:col-span-4">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Hoặc danh sách mã đề riêng (tùy chọn)
            </label>
            <input
              type="text"
              value={customCodesCsv}
              onChange={(e) => setCustomCodesCsv(e.target.value)}
              placeholder="VD: 101, 102, 103, 104"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 font-mono"
            />
          </div>
          <div className="lg:col-span-4 space-y-1.5">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={shuffleQuestions}
                onChange={(e) => setShuffleQuestions(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600"
              />
              <span>Xáo trộn thứ tự câu hỏi trong từng phần</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={shuffleOptions}
                onChange={(e) => setShuffleOptions(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600"
              />
              <span>Xáo trộn đáp án A/B/C/D &amp; ý Đúng/Sai (giữ đúng đáp án chuẩn)</span>
            </label>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-3 py-1.5 rounded-xl bg-slate-100 font-bold text-slate-800">
              Cấu trúc rút: {totalDrawnQuestions} câu ({effectiveDraw.mcq} TN · {effectiveDraw.tf} Đ/S ·{' '}
              {effectiveDraw.short} TLN · {effectiveDraw.essay} TL)
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-blue-50 font-extrabold text-blue-800">
              Thang điểm: {formatScore(totalMixScore)} điểm
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-indigo-50 font-bold text-indigo-800">
              Mã đề sẽ tạo: {resolvedVariantCodes.join(', ')}
            </span>
          </div>

          <button
            type="button"
            onClick={handleGenerateMixedSet}
            disabled={activePool.length === 0 || totalDrawnQuestions === 0}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-sm font-bold shadow-xs transition cursor-pointer shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Trộn &amp; Xem trước {resolvedVariantCodes.length} mã đề</span>
          </button>
        </div>

        {actionFeedback && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
              actionFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {actionFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <span>{actionFeedback.text}</span>
          </div>
        )}
      </div>

      {/* STEP 3: Flexible Outputs & Variant Preview */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-600">
              <span className="w-5 h-5 rounded-full bg-indigo-700 text-white inline-flex items-center justify-center text-[11px]">
                3
              </span>
              <span>Đầu ra linh hoạt &amp; Đối chiếu bảng đáp án</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Xuất trọn bộ {resolvedVariantCodes.length} mã đề sang Word/PDF kèm bảng đáp án chi tiết, hoặc đẩy sang
              Phòng kiểm tra Online để phát ngẫu nhiên 1 mã đề cho mỗi học sinh.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleExport('word', true)}
              disabled={exportBusy !== null || totalDrawnQuestions === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xs font-bold transition cursor-pointer"
            >
              {exportBusy === 'word_key' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileDown className="w-3.5 h-3.5" />
              )}
              <span>Xuất Word (Kèm đáp án)</span>
            </button>
            <button
              type="button"
              onClick={() => void handleExport('word', false)}
              disabled={exportBusy !== null || totalDrawnQuestions === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 disabled:opacity-50 text-blue-800 border border-blue-200 text-xs font-bold transition cursor-pointer"
            >
              {exportBusy === 'word_exam' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileText className="w-3.5 h-3.5" />
              )}
              <span>Word (Chỉ đề thi)</span>
            </button>

            <button
              type="button"
              onClick={() => void handleExport('pdf', true)}
              disabled={exportBusy !== null || totalDrawnQuestions === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:bg-slate-300 text-white text-xs font-bold transition cursor-pointer"
            >
              {exportBusy === 'pdf_key' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>Xuất PDF (Kèm đáp án)</span>
            </button>
            <button
              type="button"
              onClick={() => void handleExport('pdf', false)}
              disabled={exportBusy !== null || totalDrawnQuestions === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-800 border border-rose-200 text-xs font-bold transition cursor-pointer"
            >
              {exportBusy === 'pdf_exam' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileText className="w-3.5 h-3.5" />
              )}
              <span>PDF (Chỉ đề thi)</span>
            </button>

            <button
              type="button"
              onClick={handlePushToRoom}
              disabled={totalDrawnQuestions === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-extrabold shadow-xs transition cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Đẩy sang Phòng kiểm tra Online</span>
            </button>
          </div>
        </div>

        {/* Variant & Answer Key Preview Tabs */}
        {mixedVariants.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400">
            Sau khi phân tích đề có sẵn (hoặc bóc tách AI) và bấm &ldquo;Trộn &amp; Xem trước&rdquo;, các mã đề và bảng
            đáp án sẽ hiển thị tại đây.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setActivePreviewTab('matrix')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer transition ${
                  activePreviewTab === 'matrix'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                }`}
              >
                Bảng đáp án tổng hợp ({mixedVariants.length} mã)
              </button>
              {mixedVariants.map((v) => (
                <button
                  key={v.examCode}
                  type="button"
                  onClick={() => setActivePreviewTab(v.examCode)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                    activePreviewTab === v.examCode
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Mã đề {v.examCode}
                </button>
              ))}
            </div>

            {activePreviewTab === 'matrix' ? (
              <div className="space-y-4">
                {Math.max(...mixedVariants.map((v) => v.mcqCount)) > 0 && (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200">
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-extrabold text-slate-800">
                      Phần I — Bảng đối chiếu đáp án Trắc nghiệm theo từng mã đề
                    </div>
                    <table className="w-full text-xs text-center border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <th className="py-2 px-3 text-left font-bold">Câu</th>
                          {mixedVariants.map((v) => (
                            <th key={v.examCode} className="py-2 px-3 font-extrabold text-indigo-800">
                              Mã {v.examCode}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {Array.from(
                          { length: Math.max(...mixedVariants.map((v) => v.mcqCount)) },
                          (_, i) => (
                            <tr key={i} className="border-b border-slate-100 hover:bg-slate-50/70">
                              <td className="py-2 px-3 text-left font-bold text-slate-700">
                                Câu {i + 1}
                              </td>
                              {mixedVariants.map((v) => {
                                const mcq = v.questions.filter((q) => q.type === 'mcq')[i];
                                const letter = mcq
                                  ? OPTION_LETTERS[mcq.correctOptionIndex ?? 0] || 'A'
                                  : '—';
                                return (
                                  <td
                                    key={v.examCode}
                                    className="py-2 px-3 font-extrabold text-emerald-700"
                                  >
                                    {letter}
                                  </td>
                                );
                              })}
                            </tr>
                          )
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {Math.max(...mixedVariants.map((v) => v.tfCount)) > 0 && (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200">
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-extrabold text-slate-800">
                      Phần II — Bảng đối chiếu đáp án Đúng / Sai theo từng mã đề
                    </div>
                    <table className="w-full text-xs text-center border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <th className="py-2 px-3 text-left font-bold">Câu</th>
                          {mixedVariants.map((v) => (
                            <th key={v.examCode} className="py-2 px-3 font-extrabold text-indigo-800">
                              Mã {v.examCode}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {Array.from(
                          { length: Math.max(...mixedVariants.map((v) => v.tfCount)) },
                          (_, i) => (
                            <tr key={i} className="border-b border-slate-100 hover:bg-slate-50/70">
                              <td className="py-2 px-3 text-left font-bold text-slate-700">
                                Câu {i + 1}
                              </td>
                              {mixedVariants.map((v) => {
                                const tfq = v.questions.filter((q) => q.type === 'true_false')[i];
                                const summary = tfq?.tfStatements
                                  ? tfq.tfStatements
                                      .map((s, si) => `${TF_LETTERS[si]})${s.isCorrect ? 'Đ' : 'S'}`)
                                      .join(' ')
                                  : '—';
                                return (
                                  <td
                                    key={v.examCode}
                                    className="py-2 px-3 font-bold text-emerald-700 whitespace-nowrap"
                                  >
                                    {summary}
                                  </td>
                                );
                              })}
                            </tr>
                          )
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {Math.max(...mixedVariants.map((v) => v.shortCount)) > 0 && (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200">
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-extrabold text-slate-800">
                      Phần III — Bảng đáp án Trả lời ngắn theo từng mã đề
                    </div>
                    <table className="w-full text-xs text-center border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <th className="py-2 px-3 text-left font-bold">Câu</th>
                          {mixedVariants.map((v) => (
                            <th key={v.examCode} className="py-2 px-3 font-extrabold text-indigo-800">
                              Mã {v.examCode}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {Array.from(
                          { length: Math.max(...mixedVariants.map((v) => v.shortCount)) },
                          (_, i) => (
                            <tr key={i} className="border-b border-slate-100 hover:bg-slate-50/70">
                              <td className="py-2 px-3 text-left font-bold text-slate-700">
                                Câu {i + 1}
                              </td>
                              {mixedVariants.map((v) => {
                                const sq = v.questions.filter((q) => q.type === 'short_answer')[i];
                                return (
                                  <td
                                    key={v.examCode}
                                    className="py-2 px-3 font-mono font-extrabold text-emerald-700"
                                  >
                                    {sq?.shortAnswerKey || '—'}
                                  </td>
                                );
                              })}
                            </tr>
                          )
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : activeVariantPreview ? (
              <div className="space-y-3 border border-slate-200 rounded-2xl p-4 bg-slate-50/60">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                  <div className="text-sm font-extrabold text-slate-900">
                    Xem trước Mã đề {activeVariantPreview.examCode} ({activeVariantPreview.questions.length} câu •{' '}
                    {formatScore(activeVariantPreview.totalScore)} điểm)
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    Thời gian: {durationMinutes} phút
                  </span>
                </div>

                <div className="space-y-4">
                  {groupExamQuestionsByMoetParts(activeVariantPreview.questions).map((section) => (
                    <div key={`${activeVariantPreview.examCode}_${section.type}`} className="space-y-2.5">
                      <div className="px-3.5 py-2.5 rounded-xl bg-indigo-50/90 border border-indigo-200">
                        <div className="text-xs sm:text-sm font-extrabold text-indigo-950">
                          {section.title}
                        </div>
                        <div className="text-[11px] sm:text-xs italic text-slate-600 mt-0.5">
                          {section.instruction}
                        </div>
                      </div>

                      {section.items.map(({ question: q, partNumber }) => (
                        <div
                          key={`${activeVariantPreview.examCode}_${section.type}_${q.id}_${partNumber}`}
                          className="p-3 rounded-xl bg-white border border-slate-200 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-indigo-900">
                              Câu {partNumber} ({TYPE_LABELS[q.type]})
                            </span>
                            {q.type === 'mcq' && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-extrabold">
                                Đáp án: {OPTION_LETTERS[q.correctOptionIndex ?? 0] || 'A'}
                              </span>
                            )}
                            {q.type === 'short_answer' && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-mono font-extrabold">
                                Đáp số: {q.shortAnswerKey || '—'}
                              </span>
                            )}
                          </div>

                          <MathView text={q.prompt} images={q.images} className="text-slate-900 font-medium" />
                          <QuestionImagesBlock question={q} compact className="mt-1.5" />

                          {q.type === 'mcq' && q.options && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-2">
                              {q.options.map((opt, oi) => (
                                <div
                                  key={oi}
                                  className={`px-2.5 py-1 rounded-lg border ${
                                    oi === q.correctOptionIndex
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                                      : 'bg-slate-50 border-slate-200 text-slate-700'
                                  }`}
                                >
                                  <MathView text={opt} images={q.images} />
                                </div>
                              ))}
                            </div>
                          )}

                          {q.type === 'true_false' && q.tfStatements && (
                            <div className="space-y-1 pl-2">
                              {q.tfStatements.map((st, si) => (
                                <div
                                  key={st.id}
                                  className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200"
                                >
                                  <div className="flex items-start gap-1.5">
                                    <span className="font-bold">{TF_LETTERS[si]})</span>
                                    <MathView text={st.statement} images={q.images} />
                                  </div>
                                  <span
                                    className={`font-bold shrink-0 ${
                                      st.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                                    }`}
                                  >
                                    {st.isCorrect ? 'Đúng' : 'Sai'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>

      <StudyGuideAddQuestionModal
        isOpen={showAddQuestionModal}
        onClose={() => setShowAddQuestionModal(false)}
        existingQuestions={extractedQuestions}
        defaultChapterTitle={sourceTitleInput}
        onAddQuestions={handleAddQuestionsFromModal}
      />
    </div>
  );
};
