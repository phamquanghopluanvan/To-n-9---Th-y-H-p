import React, { useEffect, useMemo, useRef, useState } from 'react';
import { TOAN_9_CHAPTERS } from '../data/toan9Curriculum';
import { QUESTION_BANK } from '../data/questionsBank';
import { Difficulty, Question, QuestionType } from '../types/math';
import { useAuth } from '../contexts/AuthContext';
import {
  deleteCustomQuestionFromFirestore,
  saveCustomQuestionsToFirestore,
  useQuestionBank,
} from '../services/questionBankStore';
import { QuestionImagesBlock } from './QuestionImagesBlock';
import { MathDiagram } from './MathDiagram';
import { MathView } from './MathView';
import { check733, StudyGuideAddQuestionModal } from './StudyGuideAddQuestionModal';
import { DraftStatusBar } from './DraftStatusBar';
import { useDraftGuard } from '../contexts/DraftGuardContext';
import {
  DRAFT_STORAGE_KEYS,
  readDraftFromStorage,
  removeDraftFromStorage,
  writeDraftToStorage,
} from '../utils/draftStorage';
import { normalizeClientAiErrorMessage } from '../utils/aiError';
import { formatLessonDisplayTitle, formatLessonShortTitle } from '../utils/lessonFormat';
import {
  extractQuestionsFromSources,
  ImportProgressEvent,
  MAX_PDF_PAGES_PER_RUN,
  parsePageRangeInputs,
} from '../services/questionImportService';
import {
  Sparkles,
  Upload,
  FileText,
  Trash2,
  Edit3,
  Check,
  X,
  Loader2,
  Database,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  LogIn,
  ChevronDown,
  ChevronUp,
  Search,
  Plus,
} from 'lucide-react';

interface LocalUploadItem {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  base64: string;
}

interface SourceSummary {
  label: string;
  status: 'ok' | 'error';
  detail: string;
}

const MAX_TOTAL_SOURCES = 6;
const MAX_LOCAL_FILE_BYTES = 10 * 1024 * 1024; // 10 MB per uploaded file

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

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const TF_LETTERS = ['a', 'b', 'c', 'd'] as const;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',').pop() || '' : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error(`Không thể đọc tệp "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

interface QuestionBankDraftStorageData {
  selectedChapterId: string;
  selectedLessonId: string;
  extractionNote: string;
  pdfFromPage: string;
  pdfToPage: string;
  draftQuestions: Question[];
  selectedDraftIds: Record<string, boolean>;
  savedAt?: number;
  isDirty?: boolean;
}

export const QuestionImporterPanel: React.FC = () => {
  const { user, teacherSession, activeTeacherId, isAdmin, openLoginModal } = useAuth();
  const { customQuestions, allQuestions, isLoading: isBankLoading, error: syncError731, reload } = useQuestionBank();
  const { setEditorDirty, clearEditorDirty } = useDraftGuard();

  const [initialBankDraft] = useState<QuestionBankDraftStorageData | null>(() =>
    readDraftFromStorage<QuestionBankDraftStorageData>(DRAFT_STORAGE_KEYS.QUESTION_BANK)
  );

  // Form states
  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    () => initialBankDraft?.selectedChapterId ?? TOAN_9_CHAPTERS[0].id
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    () => initialBankDraft?.selectedLessonId ?? 'all'
  );
  const [uploadedFiles, setUploadedFiles] = useState<LocalUploadItem[]>([]);
  const [extractionNote, setExtractionNote] = useState<string>(
    () => initialBankDraft?.extractionNote ?? ''
  );
  const [pdfFromPage, setPdfFromPage] = useState<string>(
    () => initialBankDraft?.pdfFromPage ?? ''
  );
  const [pdfToPage, setPdfToPage] = useState<string>(
    () => initialBankDraft?.pdfToPage ?? ''
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Extraction state
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractProgress, setExtractProgress] = useState<ImportProgressEvent | null>(null);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [sourceSummaries, setSourceSummaries] = useState<SourceSummary[]>([]);

  // Draft review & edit states
  const [draftQuestions, setDraftQuestions] = useState<Question[]>(
    () => initialBankDraft?.draftQuestions ?? []
  );
  const [selectedDraftIds, setSelectedDraftIds] = useState<Record<string, boolean>>(
    () => initialBankDraft?.selectedDraftIds ?? {}
  );
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [showManualModal, setShowManualModal] = useState(false);

  // Save to Firestore states
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Saved Cloud Bank filter & delete states
  const [view731,setView731] = useState<'browse'|'import'|'manage'>(()=>initialBankDraft?.isDirty?'import':'browse');
  const [bankChapterFilter, setBankChapterFilter] = useState<string>('all');
  const [bankTypeFilter, setBankTypeFilter] = useState<string>('all');
  const [bankSearch, setBankSearch] = useState<string>('');
  const [expandedSavedId, setExpandedSavedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [bankActionError, setBankActionError] = useState<string | null>(null);

  // Auto-save draft tracking
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(
    () => initialBankDraft?.savedAt ?? null
  );
  const [isDirty, setIsDirty] = useState<boolean>(() => Boolean(initialBankDraft?.isDirty));
  const [officialNotice, setOfficialNotice] = useState<string | null>(null);

  const bankDraftPayload = useMemo<QuestionBankDraftStorageData>(
    () => ({
      selectedChapterId,
      selectedLessonId,
      extractionNote,
      pdfFromPage,
      pdfToPage,
      draftQuestions,
      selectedDraftIds,
    }),
    [
      selectedChapterId,
      selectedLessonId,
      extractionNote,
      pdfFromPage,
      pdfToPage,
      draftQuestions,
      selectedDraftIds,
    ]
  );

  const serializedBankDraft = useMemo(
    () => JSON.stringify(bankDraftPayload),
    [bankDraftPayload]
  );
  const prevSerializedBankRef = useRef<string>(serializedBankDraft);
  const suppressNextBankSaveRef = useRef(false);
  const pendingBankSaveRef = useRef<{
    payload: QuestionBankDraftStorageData;
    savedAt: number;
  } | null>(null);

  useEffect(() => {
    setEditorDirty('question_bank', isDirty);
  }, [isDirty, setEditorDirty]);

  useEffect(() => {
    return () => {
      clearEditorDirty('question_bank');
    };
  }, [clearEditorDirty]);

  useEffect(() => {
    if (suppressNextBankSaveRef.current) {
      suppressNextBankSaveRef.current = false;
      prevSerializedBankRef.current = serializedBankDraft;
      return;
    }
    if (serializedBankDraft === prevSerializedBankRef.current) return;
    prevSerializedBankRef.current = serializedBankDraft;

    const now = Date.now();
    const snapshot: QuestionBankDraftStorageData = {
      ...bankDraftPayload,
      savedAt: now,
      isDirty: true,
    };
    pendingBankSaveRef.current = { payload: snapshot, savedAt: now };

    setOfficialNotice(null);
    setIsDirty(true);
    setLastSavedAt(now);

    const timer = window.setTimeout(() => {
      writeDraftToStorage<QuestionBankDraftStorageData>(
        DRAFT_STORAGE_KEYS.QUESTION_BANK,
        snapshot
      );
      pendingBankSaveRef.current = null;
    }, 150);

    return () => {
      window.clearTimeout(timer);
      if (pendingBankSaveRef.current) {
        writeDraftToStorage<QuestionBankDraftStorageData>(
          DRAFT_STORAGE_KEYS.QUESTION_BANK,
          pendingBankSaveRef.current.payload
        );
        pendingBankSaveRef.current = null;
      }
    };
  }, [serializedBankDraft, bankDraftPayload]);

  const clearBankDraftState = (notice?: string) => {
    pendingBankSaveRef.current = null;
    suppressNextBankSaveRef.current = true;
    removeDraftFromStorage(DRAFT_STORAGE_KEYS.QUESTION_BANK);
    setIsDirty(false);
    setLastSavedAt(null);
    clearEditorDirty('question_bank');
    if (notice) {
      setOfficialNotice(notice);
    }
  };

  const handleResetBankDraft = () => {
    pendingBankSaveRef.current = null;
    suppressNextBankSaveRef.current = true;
    removeDraftFromStorage(DRAFT_STORAGE_KEYS.QUESTION_BANK);
    setSelectedChapterId(TOAN_9_CHAPTERS[0].id);
    setSelectedLessonId('all');
    setUploadedFiles([]);
    setExtractionNote('');
    setPdfFromPage('');
    setPdfToPage('');
    setExtractError(null);
    setSourceSummaries([]);
    setDraftQuestions([]);
    setSelectedDraftIds({});
    setEditingDraftId(null);
    setSaveMessage(null);
    setOfficialNotice(null);
    setIsDirty(false);
    setLastSavedAt(null);
    clearEditorDirty('question_bank');
  };

  const currentChapter = useMemo(
    () => TOAN_9_CHAPTERS.find((c) => c.id === selectedChapterId) || TOAN_9_CHAPTERS[0],
    [selectedChapterId]
  );

  const currentLesson = useMemo(() => {
    if (selectedLessonId === 'all') return undefined;
    return currentChapter.lessons.find((l) => l.id === selectedLessonId);
  }, [currentChapter, selectedLessonId]);

  const totalSourceCount = uploadedFiles.length;

  const handleChangeChapter = (chapId: string) => {
    setSelectedChapterId(chapId);
    setSelectedLessonId('all');
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setExtractError(null);

    const nextItems: LocalUploadItem[] = [];
    const errors: string[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      if (uploadedFiles.length + nextItems.length >= MAX_TOTAL_SOURCES) {
        errors.push(`Tối đa ${MAX_TOTAL_SOURCES} tệp tài liệu mỗi lượt xử lý.`);
        break;
      }
      if (file.size > MAX_LOCAL_FILE_BYTES) {
        errors.push(`Tệp "${file.name}" vượt quá 10 MB.`);
        continue;
      }
      try {
        const base64 = await readFileAsBase64(file);
        nextItems.push({
          id: `file_${Date.now()}_${i}`,
          name: file.name,
          size: file.size,
          mimeType: file.type || 'application/octet-stream',
          base64,
        });
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Lỗi đọc tệp "${file.name}".`);
      }
    }

    if (nextItems.length > 0) {
      setUploadedFiles((prev) => [...prev, ...nextItems]);
    }
    if (errors.length > 0) {
      setExtractError(errors.join(' '));
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveUploadedFile = (id: string) => {
    setUploadedFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleExtractQuestions = async () => {
    setExtractError(null);
    setSaveMessage(null);
    setSourceSummaries([]);

    if (totalSourceCount === 0) {
      setExtractError(
        'Vui lòng chọn ít nhất 1 tệp đề thi hoặc tài liệu từ máy (.pdf, .docx, .txt, ảnh chụp).'
      );
      return;
    }

    if (totalSourceCount > MAX_TOTAL_SOURCES) {
      setExtractError(`Mỗi lượt xử lý hỗ trợ tối đa ${MAX_TOTAL_SOURCES} tệp tài liệu.`);
      return;
    }

    const rangeCheck = parsePageRangeInputs(pdfFromPage, pdfToPage);
    if (rangeCheck.error) {
      setExtractError(rangeCheck.error);
      return;
    }

    setIsExtracting(true);
    setExtractProgress(null);
    try {
      const chapterTitle =
        currentChapter.term === 'chuyende'
          ? currentChapter.title
          : `Chương ${currentChapter.number}: ${currentChapter.title}`;
      const lessonTitle = currentLesson
        ? formatLessonDisplayTitle(currentLesson)
        : undefined;

      const data = await extractQuestionsFromSources({
        chapterId: currentChapter.id,
        chapterTitle,
        lessonId: selectedLessonId !== 'all' ? selectedLessonId : undefined,
        lessonTitle,
        uploadedFiles: uploadedFiles.map((f) => ({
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

      const extracted = Array.isArray(data.questions) ? data.questions : [];
      if (extracted.length === 0) {
        setExtractError(
          'AI đã đọc tài liệu nhưng chưa tìm thấy câu hỏi Toán học rõ ràng trong khoảng trang đã chọn. Hãy thử tệp/khoảng trang khác hoặc ghi rõ yêu cầu bổ sung.'
        );
        return;
      }

      setDraftQuestions(extracted);
      const initialSelection: Record<string, boolean> = {};
      extracted.forEach((q) => {
        initialSelection[q.id] = true;
      });
      setSelectedDraftIds(initialSelection);
      setEditingDraftId(null);
    } catch (err) {
      console.error('Extract questions error:', err);
      setExtractError(normalizeClientAiErrorMessage(err));
    } finally {
      setIsExtracting(false);
      setExtractProgress(null);
    }
  };

  // Draft editing helpers
  const updateDraft = (id: string, updater: (q: Question) => Question) => {
    setDraftQuestions((prev) => prev.map((q) => (q.id === id ? updater(q) : q)));
  };

  const removeDraft = (id: string) => {
    setDraftQuestions((prev) => prev.filter((q) => q.id !== id));
    setSelectedDraftIds((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    if (editingDraftId === id) setEditingDraftId(null);
  };

  const selectedDraftList = useMemo(
    () => draftQuestions.filter((q) => selectedDraftIds[q.id]),
    [draftQuestions, selectedDraftIds]
  );

  const draftCountsByType = useMemo(() => {
    const counts = { mcq: 0, true_false: 0, short_answer: 0, essay: 0 };
    draftQuestions.forEach((q) => {
      counts[q.type]++;
    });
    return counts;
  }, [draftQuestions]);

  const handleToggleAllDrafts = (checked: boolean) => {
    const next: Record<string, boolean> = {};
    draftQuestions.forEach((q) => {
      next[q.id] = checked;
    });
    setSelectedDraftIds(next);
  };

  const handleSaveToFirestore = async () => {
    setSaveMessage(null);
    if (selectedDraftList.length === 0) {
      setSaveMessage({
        type: 'error',
        text: 'Vui lòng chọn ít nhất 1 câu hỏi để lưu vào ngân hàng đề.',
      });
      return;
    }

    if (!activeTeacherId) {
      setSaveMessage({
        type: 'error',
        text: 'Vui lòng đăng nhập tài khoản Giáo viên hoặc Quản trị viên để lưu câu hỏi lên hệ thống.',
      });
      return;
    }

    for (const row of selectedDraftList) {
      if(!row.id.startsWith('manual_sg_'))continue;
      const issue=check733(row);
      if(issue){setSaveMessage({type:'error',text:'Câu '+(draftQuestions.indexOf(row)+1)+' · '+issue});return;}
    }
    const completed733 = new Set<string>();
    setIsSaving(true);
    try {
      const { savedCount } = await saveCustomQuestionsToFirestore(selectedDraftList, {
        uid: activeTeacherId,
      }, saved => completed733.add(saved.id));
      if(savedCount!==selectedDraftList.length)throw new Error('Một số câu chưa được lưu.');
      const savedSet = new Set(selectedDraftList.map((q) => q.id));
      const remaining = draftQuestions.filter((q) => !savedSet.has(q.id));
      if (remaining.length === 0) {
        clearBankDraftState('Đã lưu câu hỏi lên Ngân hàng Cloud và xóa bản nháp.');
      }
      setDraftQuestions(remaining);
      setSelectedDraftIds({});
      setEditingDraftId(null);
      setSaveMessage({
        type: 'success',
        text: `Đã lưu thành công ${savedCount} câu hỏi vào ngân hàng đề trực tuyến! Các câu hỏi này đã tự động gộp vào bộ sinh đề kiểm tra, tự luyện, đề cương và trò chơi.`,
      });
    } catch (err) {
      if(completed733.size) {
        setDraftQuestions(prev=>prev.filter(q=>!completed733.has(q.id)));
        setSelectedDraftIds(prev=>Object.fromEntries(Object.entries(prev).filter(([id])=>!completed733.has(id))));
        void reload().catch(()=>{});
      }
      if(selectedDraftList.some(q=>q.images?.some(img=>img.id==='figure733')&&!completed733.has(q.id))){
        setSaveMessage({type:'error',text:'Chưa lưu hết các câu. Bản nháp chưa lưu được giữ lại. Kiểm tra kết nối, tài khoản và cấu hình lưu ảnh trong Firebase.'});
        return;
      }
      console.error('Save custom questions error:', err);
      const rawMsg = err instanceof Error ? err.message : '';
      const isPermDenied =
        rawMsg.includes('permission-denied') || rawMsg.includes('Missing or insufficient permissions');
      setSaveMessage({
        type: 'error',
        text: isPermDenied
          ? 'Tài khoản hiện tại chưa được đồng bộ quyền Giáo viên hoặc Quản trị viên để ghi vào kho đề chung.'
          : 'Không thể lưu câu hỏi lên cơ sở dữ liệu lúc này. Vui lòng kiểm tra kết nối và thử lại.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSavedQuestion = async (id: string) => {
    setBankActionError(null);
    setDeletingId(id);
    try {
      await deleteCustomQuestionFromFirestore(id);
      setConfirmDeleteId(null);
      if (expandedSavedId === id) setExpandedSavedId(null);
    } catch (err) {
      console.error('Delete custom question error:', err);
      setBankActionError(
        'Không thể xóa câu hỏi. Bạn chỉ có thể xóa câu hỏi do chính mình nạp hoặc cần quyền Quản trị viên.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const filteredSavedQuestions = useMemo(() => {
    const q = bankSearch.trim().toLowerCase();
    return customQuestions.filter((item) => {
      const matchChap = bankChapterFilter === 'all' || item.chapterId === bankChapterFilter;
      const matchType = bankTypeFilter === 'all' || item.type === bankTypeFilter;
      const matchSearch =
        !q ||
        item.prompt.toLowerCase().includes(q) ||
        (item.sourceTitle || '').toLowerCase().includes(q) ||
        (item.chapterTitle || '').toLowerCase().includes(q);
      return matchChap && matchType && matchSearch;
    });
  }, [customQuestions, bankChapterFilter, bankTypeFilter, bankSearch]);

  const chapterLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    TOAN_9_CHAPTERS.forEach((c) => {
      map.set(c.id, c.term === 'chuyende' ? c.title : `Chương ${c.number}: ${c.title}`);
    });
    return map;
  }, []);

  const handleAddManualExercises = (added: Question[]) => {
    if (added.length === 0) return;
    setSaveMessage(null);
    setDraftQuestions((prev) => [...added, ...prev]);
    setSelectedDraftIds((prev) => {
      const next = { ...prev };
      added.forEach((q) => {
        next[q.id] = true;
      });
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-slate-900 p-4 sm:p-5 text-white">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div><div className="text-xs font-bold text-teal-300">TOÁN 9 · NGÂN HÀNG CÂU HỎI</div>
          <h2 className="text-2xl font-extrabold mt-1">{allQuestions.length.toLocaleString('vi-VN')} câu đang dùng</h2>
          <p className="mt-1 text-xs text-slate-300">Kho gốc {QUESTION_BANK.length.toLocaleString('vi-VN')} · Giáo viên bổ sung {customQuestions.length}</p></div>
          <button type="button" disabled={isBankLoading} onClick={()=>reload()} className="inline-flex items-center gap-2 bg-slate-800 rounded-xl py-2 px-3 text-xs border border-slate-600"><RefreshCw className={'w-4 h-4 '+(isBankLoading?'animate-spin':'')}/>{isBankLoading?'Đang tải…':'Đồng bộ'}</button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {(['browse','import','manage'] as const).map(k=><button key={k} type="button" aria-pressed={view731===k}
            onClick={()=>{setView731(k);setConfirmDeleteId(null);}}
            className={'text-sm font-bold rounded-xl py-2.5 px-3 '+(view731===k?'bg-white text-slate-900':'bg-slate-800 text-slate-200 hover:bg-slate-700')}>
            {k==='browse'?'Tra cứu':k==='import'?'Soạn và nhập'+(draftQuestions.length?' ('+draftQuestions.length+')':''):'Câu giáo viên'}
          </button>)}
        </div>
      </div>
      {syncError731 && <p role="alert" className="bg-amber-50 p-3 rounded-xl text-amber-900 text-sm">Chưa đồng bộ được đầy đủ câu giáo viên. Thầy cô có thể tiếp tục tra cứu kho hiện có.</p>}
      <BankExplore731 owner={activeTeacherId||''} key={activeTeacherId||'guest'} questions={allQuestions} custom={customQuestions} active={view731==='browse'}/>
      {view731==='import'&&<>
      <DraftStatusBar
        lastSavedAt={lastSavedAt}
        isDirty={isDirty}
        onResetDraft={handleResetBankDraft}
        officialNotice={officialNotice}
      />

      {/* Step 1: Source Input Card */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
              1. Chọn Chương / Bài &amp; Nhập tệp đề thi
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Tải tệp PDF, Word (.docx), TXT hoặc ảnh chụp đề từ máy tính để AI bóc tách thành câu hỏi chuẩn KaTeX.
            </p>
          </div>
          {!activeTeacherId ? (
            <button
              type="button"
              onClick={() => openLoginModal('teacher')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Đăng nhập Giáo viên để lưu kho</span>
            </button>
          ) : (
            <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl shrink-0">
              Tài khoản lưu kho:{' '}
              <strong className="text-slate-900">
                {teacherSession ? `@${teacherSession.username}` : user?.email}
              </strong>
            </div>
          )}
        </div>

        {/* Chapter & Lesson Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Gắn vào Chương học
            </label>
            <select
              value={selectedChapterId}
              onChange={(e) => handleChangeChapter(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900"
            >
              {TOAN_9_CHAPTERS.map((chap) => (
                <option key={chap.id} value={chap.id}>
                  {chap.term === 'chuyende'
                    ? chap.title
                    : `Chương ${chap.number}: ${chap.title} (${chap.termLabel})`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Gắn vào Bài học cụ thể (Tùy chọn)
            </label>
            <select
              value={selectedLessonId}
              onChange={(e) => setSelectedLessonId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900"
            >
              <option value="all">
                Áp dụng chung cho toàn bộ{' '}
                {currentChapter.term === 'chuyende'
                  ? currentChapter.title
                  : `Chương ${currentChapter.number}`}
              </option>
              {currentChapter.lessons.map((lesson) => (
                <option key={lesson.id} value={lesson.id}>
                  {formatLessonDisplayTitle(lesson)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Local File Upload Dropzone */}
        <div className="space-y-2.5">
          <label className="flex items-center justify-between text-xs font-bold text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-emerald-600" />
              <span>Tải tệp đề thi / tài liệu từ máy tính</span>
            </span>
            {uploadedFiles.length > 0 && (
              <span className="text-[11px] font-bold text-emerald-700 tabular-nums">
                {uploadedFiles.length}/{MAX_TOTAL_SOURCES} tệp đã chọn
              </span>
            )}
          </label>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/40 rounded-2xl p-6 text-center transition cursor-pointer flex flex-col items-center justify-center min-h-[132px]"
          >
            <Upload className="w-6 h-6 text-blue-600 mb-2" />
            <div className="text-xs font-bold text-slate-800">
              Bấm để chọn tệp đề thi / tài liệu Toán 9
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Hỗ trợ PDF, Word (.docx), TXT, ảnh chụp đề PNG/JPG (tối đa {MAX_TOTAL_SOURCES} tệp, 10 MB/tệp)
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg,.webp"
              onChange={(e) => handleFilesSelected(e.target.files)}
              className="hidden"
            />
          </div>

          {uploadedFiles.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {uploadedFiles.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="font-semibold text-slate-800 truncate">{file.name}</span>
                    <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                      ({formatBytes(file.size)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveUploadedFile(file.id)}
                    className="p-1 rounded-lg hover:bg-rose-100 text-slate-400 hover:text-rose-600 transition cursor-pointer shrink-0"
                    title="Gỡ tệp"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Optional PDF Page Range + AI Note + Submit Action */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              PDF Từ trang (tùy chọn)
            </label>
            <input
              type="number"
              min={1}
              inputMode="numeric"
              value={pdfFromPage}
              onChange={(e) => setPdfFromPage(e.target.value)}
              placeholder="1 (mặc định)"
              className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-800 tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              PDF Đến trang (tối đa {MAX_PDF_PAGES_PER_RUN} trang/lượt)
            </label>
            <input
              type="number"
              min={1}
              inputMode="numeric"
              value={pdfToPage}
              onChange={(e) => setPdfToPage(e.target.value)}
              placeholder="Quét đến cuối"
              className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-800 tabular-nums"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Ghi chú hướng dẫn AI bóc tách (Tùy chọn)
            </label>
            <input
              type="text"
              value={extractionNote}
              onChange={(e) => setExtractionNote(e.target.value)}
              placeholder="Ví dụ: Chỉ tách câu mức Thông hiểu - Vận dụng, đảm bảo câu Đúng/Sai cân bằng 2 Đúng - 2 Sai..."
              className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-800"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="text-[11px] text-slate-500">
            Tệp PDF nhiều trang sẽ được tự động chia thành cụm 2–3 trang để đọc đầy đủ toàn bộ câu hỏi và công thức.
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowManualModal(true)}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer min-h-[42px]"
            >
              <Plus className="w-4 h-4" />
              <span>Soạn bài tập mới thủ công</span>
            </button>
            <button
              type="button"
              disabled={isExtracting || totalSourceCount === 0}
              onClick={handleExtractQuestions}
              className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-bold text-xs shadow-sm transition flex items-center justify-center gap-2 cursor-pointer shrink-0 min-h-[42px]"
            >
              {isExtracting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    {extractProgress?.pageFrom
                      ? `Đang tách trang ${extractProgress.pageFrom}–${extractProgress.pageTo}/${extractProgress.totalPages}...`
                      : 'Đang tải tài liệu & tách câu hỏi AI...'}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Tách câu hỏi tự động bằng AI ({totalSourceCount} nguồn)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {isExtracting && (
          <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-blue-900">
                {extractProgress
                  ? extractProgress.pageFrom
                    ? `Cụm ${extractProgress.currentChunk}/${extractProgress.totalChunks}: Trang ${extractProgress.pageFrom}–${extractProgress.pageTo} / ${extractProgress.totalPages}`
                    : `Đang xử lý phần ${extractProgress.currentChunk}/${extractProgress.totalChunks}`
                  : 'Đang đọc cấu trúc trang tài liệu trên máy chủ...'}
              </span>
              {extractProgress && (
                <span className="font-bold text-blue-700 tabular-nums shrink-0">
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
              className="w-full h-2 rounded-full overflow-hidden bg-blue-100 [&::-webkit-progress-bar]:bg-blue-100 [&::-webkit-progress-value]:bg-blue-600 [&::-webkit-progress-value]:transition-all [&::-webkit-progress-value]:duration-300 [&::-moz-progress-bar]:bg-blue-600"
            />
          </div>
        )}

        {/* Extraction Error */}
        {extractError && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{extractError}</span>
          </div>
        )}

        {/* Per-source fetch summary */}
        {sourceSummaries.length > 0 && (
          <div className="space-y-1.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Kết quả đọc tài liệu nguồn
            </div>
            {sourceSummaries.map((item, idx) => (
              <div
                key={idx}
                className="flex flex-wrap items-center justify-between gap-2 text-xs py-1 border-b border-slate-200/70 last:border-b-0"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {item.status === 'ok' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  )}
                  <span className="font-semibold text-slate-800 truncate">{item.label}</span>
                </div>
                <span
                  className={`text-[11px] ${
                    item.status === 'ok' ? 'text-emerald-700' : 'text-rose-700 font-medium'
                  }`}
                >
                  {item.detail}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Save confirmation message */}
        {saveMessage && (
          <div
            className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
              saveMessage.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {saveMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <span className="font-medium leading-relaxed">{saveMessage.text}</span>
          </div>
        )}
      </section>

      {/* Step 2: Review & Edit AI-Extracted Questions */}
      {draftQuestions.length > 0 && (
        <section className="bg-white rounded-3xl border border-blue-200 shadow-xs p-5 sm:p-7 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                2. Duyệt và chỉnh sửa câu hỏi ({draftQuestions.length} câu)
              </h2>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-1 tabular-nums">
                <span>Trắc nghiệm: <strong>{draftCountsByType.mcq}</strong></span>
                <span>Đúng/Sai: <strong>{draftCountsByType.true_false}</strong></span>
                <span>Trả lời ngắn: <strong>{draftCountsByType.short_answer}</strong></span>
                <span>Tự luận: <strong>{draftCountsByType.essay}</strong></span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  handleToggleAllDrafts(selectedDraftList.length < draftQuestions.length)
                }
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer"
              >
                {selectedDraftList.length < draftQuestions.length
                  ? 'Chọn tất cả'
                  : 'Bỏ chọn tất cả'}
              </button>

              {!activeTeacherId ? (
                <button
                  type="button"
                  onClick={() => openLoginModal('teacher')}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Đăng nhập Giáo viên để lưu ({selectedDraftList.length} câu)</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSaving || selectedDraftList.length === 0}
                  onClick={handleSaveToFirestore}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm transition flex items-center gap-1.5 cursor-pointer"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang lưu vào ngân hàng đề...</span>
                    </>
                  ) : (
                    <>
                      <Database className="w-4 h-4" />
                      <span>Lưu vào ngân hàng đề ({selectedDraftList.length} câu)</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {draftQuestions.map((q, idx) => {
              const isSelected = Boolean(selectedDraftIds[q.id]);
              const isEditing = editingDraftId === q.id;
              const tfTrueCount =
                q.type === 'true_false'
                  ? (q.tfStatements || []).filter((s) => s.isCorrect).length
                  : 0;
              const tfFalseCount =
                q.type === 'true_false' ? (q.tfStatements || []).length - tfTrueCount : 0;

              return (
                <div
                  key={q.id}
                  className={`rounded-2xl border p-4 sm:p-5 space-y-3 transition ${
                    isSelected
                      ? 'border-blue-200 bg-white'
                      : 'border-slate-200 bg-slate-50/70 opacity-70'
                  }`}
                >
                  {/* Draft Card Top Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) =>
                            setSelectedDraftIds((prev) => ({
                              ...prev,
                              [q.id]: e.target.checked,
                            }))
                          }
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="font-extrabold text-sm text-slate-900">
                          Câu {idx + 1}
                        </span>
                      </label>

                      <span className="text-xs font-semibold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md">
                        {TYPE_LABELS[q.type]}
                      </span>
                      <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                        {DIFF_LABELS[q.difficulty]}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {q.defaultPoints}đ
                      </span>
                      {q.type === 'true_false' && (
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded-md tabular-nums ${
                            tfTrueCount === 2 && tfFalseCount === 2
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {tfTrueCount} Đúng – {tfFalseCount} Sai
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingDraftId(isEditing ? null : q.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition cursor-pointer ${
                          isEditing
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {isEditing ? <Check className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
                        <span>{isEditing ? 'Xong' : 'Sửa'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeDraft(q.id)}
                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition cursor-pointer"
                        title="Xóa câu nháp này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Preview vs. Inline Editor */}
                  {!isEditing ? (
                    <div className="space-y-3 text-xs sm:text-sm text-slate-800">
                      <div className="leading-relaxed whitespace-pre-line font-medium">
                        <MathView text={q.prompt} images={q.images} /><QuestionImagesBlock question={q} compact/>
                      </div>

                      {q.type === 'mcq' && q.options && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, optIdx) => {
                            const isAns = optIdx === q.correctOptionIndex;
                            return (
                              <div
                                key={optIdx}
                                className={`px-3 py-2 rounded-xl border text-xs ${
                                  isAns
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-semibold'
                                    : 'bg-slate-50 border-slate-200 text-slate-700'
                                }`}
                              >
                                <MathView text={opt} />
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {q.type === 'true_false' && q.tfStatements && (
                        <div className="space-y-1.5">
                          {q.tfStatements.map((st, sIdx) => (
                            <div
                              key={st.id}
                              className="flex items-start justify-between gap-3 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                            >
                              <div className="min-w-0">
                                <span className="font-bold mr-1.5">{TF_LETTERS[sIdx]})</span>
                                <MathView text={st.statement} />
                              </div>
                              <span
                                className={`shrink-0 font-bold px-2 py-0.5 rounded-md ${
                                  st.isCorrect
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {st.isCorrect ? 'Đúng' : 'Sai'}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {q.type === 'short_answer' && (
                        <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                          Đáp án ngắn: <strong className="font-mono">{q.shortAnswerKey}</strong>
                        </div>
                      )}

                      {q.type === 'essay' && q.essaySolution && (
                        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-1">
                          <div className="font-bold text-emerald-900">Lời giải tự luận:</div>
                          <div className="whitespace-pre-line text-slate-800">
                            <MathView text={q.essaySolution} />
                          </div>
                        </div>
                      )}

                      {q.explanation && q.type !== 'essay' && (
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                          <div className="font-bold text-slate-900">Hướng dẫn giải:</div>
                          <div className="whitespace-pre-line">
                            <MathView text={q.explanation} />
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3 bg-slate-50/80 p-4 rounded-xl border border-slate-200 text-xs">
                      {/* Meta row */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Dạng câu hỏi
                          </label>
                          <select
                            value={q.type}
                            onChange={(e) => {
                              const nextType = e.target.value as QuestionType;
                              updateDraft(q.id, (curr) => ({
                                ...curr,
                                type: nextType,
                                defaultPoints:
                                  nextType === 'mcq'
                                    ? 0.25
                                    : nextType === 'true_false'
                                      ? 1.0
                                      : nextType === 'short_answer'
                                        ? 0.5
                                        : 2.0,
                                options:
                                  nextType === 'mcq'
                                    ? curr.options && curr.options.length === 4
                                      ? curr.options
                                      : ['A. ', 'B. ', 'C. ', 'D. ']
                                    : curr.options,
                                correctOptionIndex:
                                  nextType === 'mcq' ? curr.correctOptionIndex ?? 0 : curr.correctOptionIndex,
                                tfStatements:
                                  nextType === 'true_false'
                                    ? curr.tfStatements && curr.tfStatements.length === 4
                                      ? curr.tfStatements
                                      : [
                                          { id: 's1', statement: 'Mệnh đề a', isCorrect: true },
                                          { id: 's2', statement: 'Mệnh đề b', isCorrect: true },
                                          { id: 's3', statement: 'Mệnh đề c', isCorrect: false },
                                          { id: 's4', statement: 'Mệnh đề d', isCorrect: false },
                                        ]
                                    : curr.tfStatements,
                                shortAnswerKey:
                                  nextType === 'short_answer' ? curr.shortAnswerKey || '' : curr.shortAnswerKey,
                                essaySolution:
                                  nextType === 'essay'
                                    ? curr.essaySolution || curr.explanation
                                    : curr.essaySolution,
                              }));
                            }}
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold"
                          >
                            <option value="mcq">Trắc nghiệm 4 lựa chọn</option>
                            <option value="true_false">Đúng / Sai (4 ý)</option>
                            <option value="short_answer">Trả lời ngắn</option>
                            <option value="essay">Tự luận</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Mức độ
                          </label>
                          <select
                            value={q.difficulty}
                            onChange={(e) =>
                              updateDraft(q.id, (curr) => ({
                                ...curr,
                                difficulty: e.target.value as Difficulty,
                              }))
                            }
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold"
                          >
                            <option value="NB">Nhận biết (NB)</option>
                            <option value="TH">Thông hiểu (TH)</option>
                            <option value="VD">Vận dụng (VD)</option>
                            <option value="VDC">Vận dụng cao (VDC)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Điểm mặc định
                          </label>
                          <input
                            type="number"
                            step="0.05"
                            min="0"
                            max="10"
                            value={q.defaultPoints}
                            onChange={(e) =>
                              updateDraft(q.id, (curr) => ({
                                ...curr,
                                defaultPoints: Math.max(0, Math.min(10, parseFloat(e.target.value) || 0)),
                              }))
                            }
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-semibold"
                          />
                        </div>
                      </div>

                      {/* Prompt */}
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Đề bài (hỗ trợ LaTeX $...$)
                        </label>
                        <textarea
                          rows={3}
                          value={q.prompt}
                          onChange={(e) =>
                            updateDraft(q.id, (curr) => ({ ...curr, prompt: e.target.value }))
                          }
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-xs"
                        />
                      </div>

                      {/* MCQ Editor */}
                      {q.type === 'mcq' && (
                        <div className="space-y-2">
                          <label className="block text-[11px] font-bold text-slate-600">
                            4 phương án trả lời (chọn chấm tròn để đánh dấu đáp án đúng)
                          </label>
                          {(q.options || ['A. ', 'B. ', 'C. ', 'D. ']).map((opt, optIdx) => (
                            <div key={optIdx} className="flex items-center gap-2">
                              <input
                                type="radio"
                                name={`correct-${q.id}`}
                                checked={q.correctOptionIndex === optIdx}
                                onChange={() =>
                                  updateDraft(q.id, (curr) => ({
                                    ...curr,
                                    correctOptionIndex: optIdx,
                                  }))
                                }
                                className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 shrink-0"
                              />
                              <span className="font-bold text-slate-700 w-5 shrink-0">
                                {OPTION_LETTERS[optIdx]}.
                              </span>
                              <input
                                type="text"
                                value={opt.replace(/^[A-D]\.\s*/i, '')}
                                onChange={(e) =>
                                  updateDraft(q.id, (curr) => {
                                    const nextOpts = [...(curr.options || ['A. ', 'B. ', 'C. ', 'D. '])];
                                    nextOpts[optIdx] = `${OPTION_LETTERS[optIdx]}. ${e.target.value}`;
                                    return { ...curr, options: nextOpts };
                                  })
                                }
                                className="flex-1 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs"
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      {/* True / False Editor */}
                      {q.type === 'true_false' && (
                        <div className="space-y-2">
                          <label className="block text-[11px] font-bold text-slate-600">
                            4 mệnh đề Đúng / Sai (khuyến nghị cân bằng 2 Đúng – 2 Sai)
                          </label>
                          {(q.tfStatements || []).map((st, sIdx) => (
                            <div key={st.id} className="flex flex-col sm:flex-row sm:items-center gap-2">
                              <span className="font-bold text-slate-700 w-5 shrink-0">
                                {TF_LETTERS[sIdx]})
                              </span>
                              <input
                                type="text"
                                value={st.statement}
                                onChange={(e) =>
                                  updateDraft(q.id, (curr) => ({
                                    ...curr,
                                    tfStatements: (curr.tfStatements || []).map((item, idx2) =>
                                      idx2 === sIdx ? { ...item, statement: e.target.value } : item
                                    ),
                                  }))
                                }
                                className="flex-1 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft(q.id, (curr) => ({
                                    ...curr,
                                    tfStatements: (curr.tfStatements || []).map((item, idx2) =>
                                      idx2 === sIdx ? { ...item, isCorrect: !item.isCorrect } : item
                                    ),
                                  }))
                                }
                                className={`px-3 py-1.5 rounded-lg font-bold text-xs shrink-0 cursor-pointer transition ${
                                  st.isCorrect
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-rose-600 text-white'
                                }`}
                              >
                                {st.isCorrect ? 'Đúng' : 'Sai'}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Short Answer Editor */}
                      {q.type === 'short_answer' && (
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Đáp án trả lời ngắn (số hoặc phân số tối giản)
                          </label>
                          <input
                            type="text"
                            value={q.shortAnswerKey || ''}
                            onChange={(e) =>
                              updateDraft(q.id, (curr) => ({
                                ...curr,
                                shortAnswerKey: e.target.value,
                              }))
                            }
                            className="w-full sm:w-64 px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-mono font-bold text-xs"
                          />
                        </div>
                      )}

                      {/* Essay Solution Editor */}
                      {q.type === 'essay' && (
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Lời giải chi tiết tự luận
                          </label>
                          <textarea
                            rows={4}
                            value={q.essaySolution || ''}
                            onChange={(e) =>
                              updateDraft(q.id, (curr) => ({
                                ...curr,
                                essaySolution: e.target.value,
                                explanation: e.target.value,
                              }))
                            }
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-xs"
                          />
                        </div>
                      )}

                      {/* Explanation Editor */}
                      {q.type !== 'essay' && (
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Lời giải / Giải thích đáp án
                          </label>
                          <textarea
                            rows={2}
                            value={q.explanation}
                            onChange={(e) =>
                              updateDraft(q.id, (curr) => ({ ...curr, explanation: e.target.value }))
                            }
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono text-xs"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      </>}
      {view731==='manage'&&<>
      <section className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
              Câu giáo viên đã lưu ({customQuestions.length} câu)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tất cả câu hỏi ở đây được tự động gộp chung với kho gốc khi tạo đề kiểm tra, luyện tập, đề cương và trò chơi Toán học.
            </p>
          </div>
          <button
            type="button"
            onClick={() => reload()}
            disabled={isBankLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isBankLoading ? 'animate-spin' : ''}`} />
            <span>Đồng bộ lại</span>
          </button>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select
            value={bankChapterFilter}
            onChange={(e) => setBankChapterFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl"
          >
            <option value="all">Tất cả các chương</option>
            {TOAN_9_CHAPTERS.map((chap) => (
              <option key={chap.id} value={chap.id}>
                {chap.term === 'chuyende'
                  ? chap.title
                  : `Chương ${chap.number}: ${chap.title}`}
              </option>
            ))}
          </select>

          <select
            value={bankTypeFilter}
            onChange={(e) => setBankTypeFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl"
          >
            <option value="all">Tất cả dạng câu hỏi</option>
            <option value="mcq">Trắc nghiệm 4 lựa chọn</option>
            <option value="true_false">Đúng / Sai (4 ý)</option>
            <option value="short_answer">Trả lời ngắn</option>
            <option value="essay">Tự luận</option>
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={bankSearch}
              onChange={(e) => setBankSearch(e.target.value)}
              placeholder="Tìm nội dung hoặc nguồn tài liệu..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        {bankActionError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{bankActionError}</span>
          </div>
        )}

        {/* Saved List */}
        {filteredSavedQuestions.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
            {customQuestions.length === 0
              ? 'Chưa có câu hỏi nào được thêm từ tệp đề thi. Chọn Soạn và nhập để thêm câu.'
              : 'Không có câu hỏi nào khớp với bộ lọc hiện tại.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
            {filteredSavedQuestions.map((item, idx) => {
              const isExpanded = expandedSavedId === item.id;
              const isConfirming = confirmDeleteId === item.id;
              const isDeleting = deletingId === item.id;

              return (
                <div key={item.id} className="p-4 bg-white hover:bg-slate-50/50 transition space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span className="font-bold text-slate-800 tabular-nums">#{idx + 1}</span>
                        <span className="font-semibold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md">
                          {TYPE_LABELS[item.type]}
                        </span>
                        <span className="font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                          {DIFF_LABELS[item.difficulty]}
                        </span>
                        <span>{chapterLabelMap.get(item.chapterId) || item.chapterId}</span>
                        {item.sourceTitle && (
                          <span className="text-slate-400 truncate max-w-[240px]" title={item.sourceTitle}>
                            · Nguồn: {item.sourceTitle}
                          </span>
                        )}
                      </div>

                      <div className="text-xs sm:text-sm text-slate-800 font-medium leading-relaxed">
                        <MathView text={item.prompt} images={item.images} /><QuestionImagesBlock question={item} compact/>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setExpandedSavedId(isExpanded ? null : item.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="w-3.5 h-3.5" />
                            <span>Thu gọn</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-3.5 h-3.5" />
                            <span>Chi tiết</span>
                          </>
                        )}
                      </button>

                      {(isAdmin || (activeTeacherId && item.ownerId === activeTeacherId)) && (isConfirming ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDeleteSavedQuestion(item.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                          >
                            {isDeleting ? 'Đang xóa...' : 'Xóa hẳn'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded-lg bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition cursor-pointer"
                          title="Xóa câu hỏi này khỏi kho"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-2 border-t border-slate-100 space-y-2 text-xs">
                      {item.type === 'mcq' && item.options && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {item.options.map((opt, optIdx) => (
                            <div
                              key={optIdx}
                              className={`px-3 py-1.5 rounded-lg border ${
                                optIdx === item.correctOptionIndex
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-semibold'
                                  : 'bg-slate-50 border-slate-200 text-slate-700'
                              }`}
                            >
                              <MathView text={opt} />
                            </div>
                          ))}
                        </div>
                      )}

                      {item.type === 'true_false' && item.tfStatements && (
                        <div className="space-y-1">
                          {item.tfStatements.map((st, sIdx) => (
                            <div
                              key={st.id}
                              className="flex items-start justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200"
                            >
                              <div>
                                <strong className="mr-1.5">{TF_LETTERS[sIdx]})</strong>
                                <MathView text={st.statement} />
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

                      {item.type === 'short_answer' && (
                        <div className="text-emerald-800 font-semibold">
                          Đáp án: <span className="font-mono">{item.shortAnswerKey}</span>
                        </div>
                      )}

                      {(item.essaySolution || item.explanation) && (
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 whitespace-pre-line">
                          <div className="font-bold text-slate-900 mb-1">Lời giải chi tiết:</div>
                          <MathView text={item.essaySolution || item.explanation} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      </>}
      <StudyGuideAddQuestionModal
        isOpen={showManualModal}
        onClose={() => setShowManualModal(false)}
        existingQuestions={draftQuestions}
        defaultChapterId={currentChapter.id}
        defaultChapterTitle={
          currentChapter.term === 'chuyende'
            ? currentChapter.title
            : `Chương ${currentChapter.number}: ${currentChapter.title}`
        }
        defaultLessonId={selectedLessonId}
        initialTab="manual"
        title="Soạn bài tập mới vào Ngân hàng câu hỏi"
        subtitle="Bài tập vừa soạn sẽ được thêm vào danh sách duyệt bên dưới để bạn kiểm tra công thức trước khi lưu chính thức lên Cloud."
        manualSubmitLabel="Thêm vào danh sách duyệt"
        onAddQuestions={handleAddManualExercises}
      />
    </div>
  );
};

// V07.3.2 — numbers refer to the exercise types in each curriculum lesson.
const rules732:Record<string,[number,RegExp][]> = {
  'bai-1':[[2,/nghiem|cap so/],[1,/bac nhat hai an/]],
  'bai-2':[[2,/the|cong dai so/],[1,/he hai phuong trinh/]],
  'bai-3':[[2,/van toc|nang suat|phan tram|chuyen dong/],[1,/giai bai toan bang cach lap he/]],
  'bai-4':[[2,/chua an o mau|dieu kien xac dinh/],[1,/phuong trinh tich/]],
  'bai-5':[[2,/tinh chat|so sanh/],[1,/bat dang thuc/]],
  'bai-6':[[2,/tuong duong|nghiem/],[1,/bat phuong trinh bac nhat mot an/]],
  'bai-7':[[2,/dieu kien xac dinh|hang dang thuc/],[1,/can bac hai|can thuc/]],
  'bai-8':[[2,/khai thuong|khai tich/],[1,/nhan|chia|can thuc/]],
  'bai-9':[[2,/truc can thuc|dua thua so/],[1,/bien doi don gian|rut gon/]],
  'bai-10':[[2,/rut gon|tinh/],[1,/can bac ba/]],
  'bai-11':[[2,/bang gia tri|goc nhon/],[1,/sin|cos|tan|cot/]],
  'bai-12':[[2,/giai tam giac|chieu cao|khoang cach/],[1,/he thuc.*canh.*goc/]],
  'bai-13':[[2,/doi xung|duong kinh/],[1,/duong tron|tam|ban kinh/]],
  'bai-14':[[2,/so sanh|day cung/],[1,/cung|day/]],
  'bai-15':[[2,/hinh quat|hinh vanh khuyen/],[1,/do dai cung|dien tich/]],
  'bai-16':[[2,/vi tri tuong doi|cat nhau|tiep xuc/],[1,/duong thang.*duong tron/]],
  'bai-17':[[2,/hai duong tron/],[1,/tiep xuc|cat nhau|vi tri tuong doi/]],
  'bai-18':[[2,/do thi|parabol/],[1,/y = ax|a \\ne 0/]],
  'bai-19':[[2,/cong thuc nghiem|biet thuc/],[1,/phuong trinh bac hai/]],
  'bai-20':[[2,/nham nghiem|lap phuong trinh/],[1,/viete|vi-et|tong va tich/]],
  'bai-21':[[2,/chuyen dong|nang suat|hinh hoc/],[1,/lap phuong trinh bac hai/]],
  'bai-22':[[2,/tan so|bieu do/],[1,/mau so lieu/]],
  'bai-23':[[2,/tan so tuong doi|phan tram/],[1,/bieu do/]],
  'bai-24':[[2,/ghep nhom|tan so tuong doi/],[1,/nhom so lieu/]],
  'bai-25':[[2,/khong gian mau/],[1,/phep thu ngau nhien/]],
  'bai-26':[[2,/dong xu|xuc xac|rut the/],[1,/xac suat/]],
  'bai-27':[[2,/goc o tam|cung bi chan/],[1,/goc noi tiep/]],
  'bai-28':[[2,/tam giac deu|tam giac vuong/],[1,/ngoai tiep|noi tiep/]],
  'bai-29':[[2,/tinh goc|chung minh/],[1,/tu giac noi tiep/]],
  'bai-30':[[2,/quay|phep quay/],[1,/da giac deu/]],
  'bai-31':[[2,/dien tich xung quanh|the tich/],[1,/hinh tru|hinh non/]],
  'bai-32':[[2,/dien tich mat cau|the tich/],[1,/hinh cau|mat cau/]]
};
function suggestion732(q:Question){
  const id=q.lessonId||'';
  const real:Record<string,number>={'bai-3':1,'bai-12':2,'bai-15':2,'bai-21':1,'bai-31':2,'bai-32':2};
  if(q.isRealLife && real[id])return real[id];
  const text=fold731(q.prompt);
  return rules732[id]?.find(([,rule])=>rule.test(text))?.[0] || 0;
}
type Shelf732={ids:string[]; tags:Record<string,string>};
function load732(key:string):Shelf732{
  const empty={ids:[],tags:{}};
  try {
    const raw=key && localStorage.getItem(key);
    if(!raw)return empty;
    const value=JSON.parse(raw);
    return {ids:Array.from(new Set<string>(value.ids.filter((x:unknown)=>typeof x==='string' && x.length>0))),
      tags:Object.fromEntries(Object.entries(value.tags||{}).filter(([,v])=>typeof v==='string')) as Record<string,string>};
  } catch {return empty;}
}

// Toán 9 V07.3.1
const fold731 = (s:string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  .replace(/đ/g,'d').replace(/\s+/g,' ').trim();
const formats731: Record<QuestionType,string> = {mcq:'Trắc nghiệm',true_false:'Đúng / Sai',short_answer:'Trả lời ngắn',essay:'Tự luận'};
const tones731 = ['bg-blue-50 text-blue-800','bg-teal-50 text-teal-800','bg-orange-50 text-orange-900','bg-indigo-50 text-indigo-800'];
const types731 = Object.keys(formats731) as QuestionType[];
const pageSize731 = 8;
function lessonName731(l:{number:number|string;title:string}){
  return /^\d+$/.test(String(l.number)) ? 'Bài '+l.number+' · '+l.title : l.title;
}
function BankExplore731({questions,custom,active,owner}:{owner:string;questions:Question[];custom:Question[];active:boolean}){
  const [query,setQuery]=useState('');
  const [chapter,setChapter]=useState('');
  const [lesson,setLesson]=useState('');
  const [level,setLevel]=useState('');
  const [origin,setOrigin]=useState('');
  const [kind,setKind]=useState('');
  const storageKey=owner?'toan9.basket.v1.'+owner:'';
  const [shelf,saveShelf]=useState(()=>load732(storageKey));
  const [failed,setFailed]=useState(!storageKey);
  const [topic,setTopic]=useState('');
  const [term,setTerm]=useState('');
  const [restore,setRestore]=useState('');
  const [message,setMessage]=useState('');
  const [confirm,setConfirm]=useState(false);
  const selected=useMemo(()=>new Set(shelf.ids),[shelf.ids]);
  const [only,setOnly]=useState(false);
  function save(next:Shelf732){
    saveShelf(next);setConfirm(false);setMessage('');
    try {
      if(!storageKey)throw new Error();
      localStorage.setItem(storageKey,JSON.stringify(next));setFailed(false);
    } catch {setFailed(true);}
  }
  function toggle(id:string){
    save({...shelf,ids:selected.has(id)?shelf.ids.filter(k=>k!==id):[...shelf.ids,id]});
  }
  function move(id:string,d:number){
    const copy=[...shelf.ids],from=copy.indexOf(id),to=from+d;
    if(from<0||to<0||to>=copy.length)return;
    [copy[from],copy[to]]=[copy[to],copy[from]];
    save({...shelf,ids:copy});setPage(Math.floor(to/pageSize731));
  }
  const [page,setPage]=useState(0);
  const [opened,setOpened]=useState('');
  const [solution,setSolution]=useState(false);
  const [showCodes,setShowCodes]=useState(false);
  const top=useRef<HTMLDivElement>(null);
  const chapterData=TOAN_9_CHAPTERS.find(c=>c.id===chapter);
  const choices=useMemo(()=>TOAN_9_CHAPTERS.flatMap(c=>c.lessons.flatMap(l=>
    (l.exerciseTypes||[]).map((t,i)=>({chapter:c.id,lesson:l.id,term:String(c.term),id:l.id+'#'+(i+1),title:formatLessonShortTitle(l)+' · '+t.title.replace(/\$/g,''),formatted:t.title}))
  )),[]);
  const index=useMemo(()=>{
    const added=new Set(custom.map(q=>q.id));
    const chapters=new Map(TOAN_9_CHAPTERS.map(c=>[c.id,c]));
    return questions.map(q=>{
      const c=chapters.get(q.chapterId);
      const l=c?.lessons.find(x=>x.id===q.lessonId);
      const title=l?lessonName731(l):q.chapterTitle||q.chapterId;
      const key=fold731([q.id,q.prompt,q.sourceTitle,c?.title,title,...(q.options||[]),...(q.tfStatements||[]).map(x=>x.statement)].join(' '));
      const types=choices.filter(t=>t.chapter===q.chapterId&&t.lesson===q.lessonId);
      const manual=shelf.tags[q.id];
      const suggested=suggestion732(q);
      const tag=manual==='none'?undefined:types.find(t=>t.id===(manual||q.lessonId+'#'+suggested));
      return {q,title,key,tag,types,manual,term:String(c?.term),added:added.has(q.id),chapterLabel:c?.term==='chuyende'?'Thực hành':c?'Chương '+c.number:'Chưa phân chương'};
    });
  },[questions,custom,choices,shelf.tags]);
  const ids=shelf.ids;
  const lookup=useMemo(()=>new Map(index.map(x=>[x.q.id,x])),[index]);
  const basket=useMemo(()=>ids.flatMap(id=>{const row=lookup.get(id);return row?[row]:[]}),[ids,lookup]);
  const missing=ids.filter(id=>!lookup.has(id));
  const visibleChoices=choices.filter(t=>(!term||term===t.term)&&(!chapter||chapter===t.chapter)&&(!lesson||lesson===t.lesson));
  const needle=fold731(query);
  const pool=useMemo(()=>(only?basket:index).filter(({q,key,added,tag,term:sem})=>
    (!term||term===sem)&&(!topic||(topic==="none"?!tag:tag?.id===topic))&&
    (!only||selected.has(q.id))&&(!chapter||q.chapterId===chapter)&&(!lesson||q.lessonId===lesson)&&
    (!origin||(origin==='custom')===added)&&(!level||level===q.difficulty)&&(!needle||key.includes(needle))
  ),[index,basket,only,selected,chapter,lesson,origin,level,needle,topic,term]);
  const results=useMemo(()=>kind?pool.filter(x=>x.q.type===kind):pool,[pool,kind]);
  const pages=Math.max(1,Math.ceil(results.length/pageSize731));
  const at=Math.min(page,pages-1);
  function reset(){setPage(0);setOpened('');setSolution(false);}
  function clear(){reset();setTerm('');setTopic('');setQuery('');setChapter('');setLesson('');setLevel('');setOrigin('');setKind('');setOnly(false);}
  function turn(n:number){reset();setPage(n);top.current?.scrollIntoView({block:'start'});}
  const selectStyle='min-w-0 w-full text-sm text-slate-800 border border-slate-200 bg-slate-50 rounded-xl px-2 py-2.5';
  const sortedView=only&&!query.trim()&&!term&&!chapter&&!lesson&&!level&&!kind&&!origin&&!topic&&!missing.length;
  const pager=<div className="flex justify-between gap-2 items-center text-xs font-semibold flex-wrap">
    <span role="status">{results.length} câu phù hợp</span>
    <div className="flex gap-2 items-center">
      <button type="button" disabled={!at} className="p-2 rounded-lg bg-white border border-slate-200 disabled:opacity-40" onClick={()=>turn(at-1)}>Trước</button>
      <select aria-label="Chọn trang" className="border border-slate-200 bg-white py-2 px-1 rounded-lg" value={at} onChange={e=>turn(Number(e.target.value))}>
        {Array.from({length:pages},(_,i)=><option key={i} value={i}>{i+1} / {pages}</option>)}
      </select>
      <button type="button" disabled={at>=pages-1} onClick={()=>turn(at+1)} className="p-2 rounded-lg bg-white border border-slate-200 disabled:opacity-40">Sau</button>
    </div>
  </div>;
  if(!active) return null;
  return <section className="space-y-4 min-w-0 text-slate-900">
    <section className="rounded-2xl bg-slate-900 text-white p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-lg font-extrabold mr-auto">Giỏ câu hỏi · {ids.length}</h3>
        <button type="button" onClick={()=>{clear();setOnly(!only);setConfirm(false)}} className="text-sm font-bold px-3 py-2 rounded-lg bg-teal-300 text-slate-950">{only?'Về toàn kho':'Mở giỏ'}</button>
        <button type="button" className="text-sm font-semibold py-2 px-3 rounded-lg bg-slate-700" onClick={()=>setShowCodes(!showCodes)}>{showCodes?'Đóng mã':'Lấy / nhập mã'}</button>
      </div>
      {ids.length>0&&<div className="flex flex-wrap gap-2 text-xs">{types731.map(t=><span key={t} className="rounded-lg bg-slate-800 px-2 py-1.5">{formats731[t]} · {basket.filter(x=>x.q.type===t).length}</span>)}</div>}
      {only&&basket.length>0&&<div className="text-sm space-y-2">
        <p className="text-teal-200">{Object.entries(DIFF_LABELS).map(([key])=>key+' '+basket.filter(x=>x.q.difficulty===key).length).join('　·　')}</p>
        <p>{Array.from(new Set(basket.map(x=>x.chapterLabel))).map(c=>c+' ('+basket.filter(x=>x.chapterLabel===c).length+')').join(' · ')}</p>
        <p className="text-xs text-slate-300">Tổng điểm mặc định {basket.reduce((v,x)=>v+(Number(x.q.defaultPoints)||0),0).toLocaleString('vi-VN',{maximumFractionDigits:3})}. Chưa quy đổi về thang 10.</p>
      </div>}
      {missing.length>0&&<p className="text-sm text-amber-200">Chưa tải được {missing.length} mã. Các mã vẫn được giữ trong giỏ. Hãy kiểm tra đồng bộ trước khi sử dụng.</p>}
      {missing.length>0&&only&&<details className="text-xs text-amber-100">
        <summary className="cursor-pointer">Kiểm tra các mã chưa tải được</summary>
        {missing.map(id=><div key={id} className="flex gap-3 items-center py-1"><code className="break-all">{id}</code><button type="button" onClick={()=>toggle(id)} className="p-2 underline shrink-0">Bỏ mã này</button></div>)}
      </details>}
      {failed?<p role="alert" className="text-amber-200 text-xs">Không lưu được trên trình duyệt. Hãy tải danh sách mã trước khi rời trang.</p>:<p className="text-xs text-slate-300">Giỏ và nhãn được lưu riêng trên trình duyệt này. Tải mã để chuyển danh sách sang máy khác.</p>}
      {showCodes&&<div className="space-y-2 text-sm">
        <label className="block">Mã theo thứ tự giỏ
          <textarea readOnly className="mt-1 w-full bg-white text-slate-900 p-2 rounded-lg font-mono" value={ids.join('\n')} onClick={e=>e.currentTarget.select()}/>
        </label>
        <button type="button" disabled={!ids.length} className="rounded-lg bg-blue-700 px-3 py-2 disabled:opacity-50" onClick={()=>{
          const url=URL.createObjectURL(new Blob([ids.join('\n')],{type:'text/plain;charset=utf-8'}));
          const link=document.createElement('a');link.href=url;link.download='Gio_Toan9.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
        }}>Tải tệp mã .txt</button>
        <label className="block">Dán mã từ tệp, mỗi dòng một mã
          <textarea className="mt-1 w-full bg-white text-slate-900 p-2 rounded-lg font-mono" value={restore} onChange={e=>setRestore(e.target.value)}/>
        </label>
        <button type="button" disabled={!restore.trim()} className="rounded-lg bg-teal-700 px-3 py-2 disabled:opacity-50" onClick={()=>{
          const unique=Array.from(new Set(restore.split(/[\s,;]+/).filter(Boolean)));
          const add=unique.filter(k=>lookup.has(k)&&!selected.has(k));
          const unknown=unique.filter(k=>!lookup.has(k)&&!selected.has(k));
          save({...shelf,ids:[...ids,...add]});setRestore(unknown.join('\n'));
          setMessage('Thêm '+add.length+' câu · Đã có '+(unique.length-unknown.length-add.length)+' · Không tìm thấy '+unknown.length);
        }}>Gộp vào giỏ</button>
        {message&&<p role="status">{message}</p>}
      </div>}
      {only&&ids.length>0&&<div className="flex flex-wrap gap-3 text-xs items-center">
        {confirm?<><span>Bỏ tất cả mã khỏi giỏ? Câu gốc vẫn được giữ.</span><button type="button" className="p-2 rounded-lg bg-rose-700" onClick={()=>{save({...shelf,ids:[]});reset()}}>Xác nhận bỏ hết</button><button type="button" className="p-2" onClick={()=>setConfirm(false)}>Hủy</button></>:<button type="button" className="py-1 text-rose-200 underline" onClick={()=>setConfirm(true)}>Làm trống giỏ</button>}
      </div>}
    </section>
    <div className="rounded-2xl p-4 sm:p-5 bg-white border border-slate-200 space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-0 w-full">
          <Search className="absolute top-3 left-3 w-4 h-4 text-slate-500"/>
          <input aria-label="Tìm câu hỏi" type="search" placeholder="Tìm nội dung, mã câu, tên bài…" value={query}
            onChange={e=>{reset();setQuery(e.target.value)}} className="w-full text-sm border border-slate-300 bg-white pl-9 pr-2 py-2.5 rounded-xl"/>
        </div>
        <button type="button" onClick={clear} className="text-blue-700 text-xs font-bold px-2 py-2">Bỏ bộ lọc</button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <select aria-label="Học kỳ" className={selectStyle} value={term} onChange={e=>{reset();setTerm(e.target.value);setChapter('');setLesson('');setTopic('')}}>
          <option value="">Cả năm và thực hành</option><option value="1">Học kỳ I</option><option value="2">Học kỳ II</option><option value="chuyende">Hoạt động thực hành</option>
        </select>
        <select aria-label="Chương" className={selectStyle} value={chapter} onChange={e=>{reset();setChapter(e.target.value);setLesson('');setTopic('')}}>
          <option value="">Tất cả chương</option>{TOAN_9_CHAPTERS.filter(c=>!term||String(c.term)===term).map(c=><option key={c.id} value={c.id}>{c.term==='chuyende'?c.title:'Chương '+c.number+' · '+c.title}</option>)}
        </select>
        <select aria-label="Bài học" disabled={!chapter} className={selectStyle} value={lesson} onChange={e=>{reset();setLesson(e.target.value);setTopic('')}}>
          <option value="">{chapter?'Tất cả bài học':'Chọn chương để lọc bài'}</option>{chapterData?.lessons.map(l=><option key={l.id} value={l.id}>{lessonName731(l)}</option>)}
        </select>
        <select aria-label="Dạng toán" className={selectStyle} value={topic} onChange={e=>{reset();setTopic(e.target.value)}}>
          <option value="">Tất cả dạng toán</option><option value="none">Chưa phân dạng</option>
          {visibleChoices.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
        <select aria-label="Mức độ" className={selectStyle} value={level} onChange={e=>{reset();setLevel(e.target.value)}}>
          <option value="">Mọi mức độ</option>{Object.entries(DIFF_LABELS).map(([k,v])=><option key={k} value={k}>{k} · {v}</option>)}
        </select>
        <select aria-label="Nguồn" className={selectStyle} value={origin} onChange={e=>{reset();setOrigin(e.target.value)}}>
          <option value="">Tất cả nguồn</option><option value="base">Kho gốc</option><option value="custom">Giáo viên bổ sung</option>
        </select>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {types731.map((k,i)=><button type="button" key={k} aria-pressed={kind===k} onClick={()=>{reset();setKind(kind===k?'':k)}}
          className={'rounded-xl p-3 text-left '+tones731[i]+(kind===k?' ring-2 ring-blue-700':'')}>
          <span className="text-xs font-semibold block">{formats731[k]}</span>
          <b className="text-xl tabular-nums">{pool.filter(x=>x.q.type===k).length}</b>
        </button>)}
      </div>
      <p className="text-xs text-slate-600">Dạng toán được gợi ý theo từ khóa. Mở chi tiết để chỉnh nhãn theo bài. Bài chưa có danh mục dạng được xếp vào “Chưa phân dạng”.</p>
      {only&&!sortedView&&!missing.length&&<button type="button" className="font-semibold text-blue-700 text-sm" onClick={()=>{clear();setOnly(true)}}>Hiện toàn giỏ để sắp xếp</button>}
    </div>
    <div ref={top} className="scroll-mt-24">{pager}</div>
    {!results.length&&<div className="p-6 text-center bg-white rounded-2xl border border-slate-200 text-sm">Không có câu phù hợp. <button type="button" onClick={clear} className="text-blue-700 font-bold">Xem toàn kho</button></div>}
    {results.slice(at*pageSize731,at*pageSize731+pageSize731).map(({q,title,added,chapterLabel,tag,manual,types},i)=>{
      const expanded=opened===q.id;
      return <article key={q.id} className={'rounded-2xl bg-white border p-4 sm:p-5 space-y-3 min-w-0 overflow-hidden '+(expanded?'border-blue-400 shadow-sm':'border-slate-200')}>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-slate-500">#{at*pageSize731+i+1}</span>
          <span className={'px-2 py-1 rounded-lg font-bold '+tones731[types731.indexOf(q.type)]}>{formats731[q.type]}</span>
          <span className="font-semibold text-slate-600">{DIFF_LABELS[q.difficulty]||q.difficulty}</span>
          <label className="flex gap-1.5 items-center ml-auto font-semibold cursor-pointer"><input type="checkbox" className="w-4 h-4" checked={selected.has(q.id)}
            onChange={()=>toggle(q.id)}/>{selected.has(q.id)?'Trong giỏ':'Chọn' }</label>
        </div>
        <div className="text-xs text-slate-500 break-words">{chapterLabel} · {title} · {added?'Giáo viên':'Kho gốc'}</div>
        <div className="text-xs text-blue-800 flex gap-1 flex-wrap">
          <span>{manual?'Đã chỉnh':tag?'Gợi ý':'Chưa phân dạng'}{tag?' · ':''}</span>
          {tag&&<MathView text={tag.formatted}/>}
        </div>
        {sortedView&&<div className="flex gap-3 items-center text-sm">
          <button type="button" className="p-2 bg-slate-100 rounded-lg disabled:opacity-40" disabled={at===0&&i===0} onClick={()=>move(q.id,-1)}>↑ Lên</button>
          <button type="button" className="p-2 bg-slate-100 rounded-lg disabled:opacity-40" disabled={at*pageSize731+i===ids.length-1} onClick={()=>move(q.id,1)}>↓ Xuống</button>
          <button type="button" className="p-2 text-rose-700" onClick={()=>toggle(q.id)}>Bỏ khỏi giỏ</button>
        </div>}
        <div className="leading-relaxed overflow-x-auto text-base"><MathView text={q.prompt} images={q.images}/></div>
        {expanded && <div className="space-y-3">
          {types.length>0&&<label className="block text-xs font-semibold">Dạng toán của câu này
            <select className={selectStyle} value={manual||''} onChange={e=>{
              const tags={...shelf.tags};if(e.target.value) tags[q.id]=e.target.value;else delete tags[q.id];save({...shelf,tags});
            }}>
              <option value="">Theo gợi ý tự động</option><option value="none">Chưa phân dạng</option>
              {types.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}
            </select></label>}
          <QuestionImagesBlock question={q} compact/>
          {q.diagramType&&!q.images?.length&&<MathDiagram question={q} type={q.diagramType} title="Hình minh họa" interactive={false} compact/>}
          {q.type==='mcq'&&q.options?.map((opt,j)=><div key={j} className={'text-sm rounded-xl p-3 overflow-x-auto '+(solution&&j===q.correctOptionIndex?'bg-teal-50 text-teal-900 ring-1 ring-inset ring-teal-500':'bg-slate-50')}>
            <MathView text={/^[A-D][.)]\s*/.test(opt.trim())?opt:OPTION_LETTERS[j]+'. '+opt} images={q.images}/>
          </div>)}
          {q.type==='true_false'&&q.tfStatements?.map((st,j)=><div key={st.id} className="rounded-xl p-3 bg-slate-50 text-sm overflow-x-auto">
            <MathView text={TF_LETTERS[j]+') '+st.statement} images={q.images}/>
            {solution&&<div className="mt-2"><b className="text-blue-800">{st.isCorrect?'Đúng':'Sai'} </b>{st.explanation&&<MathView text={st.explanation} images={q.images}/>}</div>}
          </div>)}
          <button type="button" aria-expanded={solution} className="rounded-xl bg-blue-700 text-white text-sm font-semibold py-2.5 px-4" onClick={()=>setSolution(!solution)}>
            {solution?'Ẩn lời giải':'Xem đáp án và lời giải'}
          </button>
          {solution&&<div className="rounded-xl bg-teal-50 p-4 space-y-3 text-sm leading-relaxed overflow-x-auto">
            {q.type==='mcq'&&<strong>Đáp án {OPTION_LETTERS[q.correctOptionIndex??-1]||'chưa có'}</strong>}
            {q.type==='short_answer'&&<div><strong>Đáp số </strong><MathView text={String(q.shortAnswerKey??'Chưa có')} images={q.images}/></div>}
            <div className="whitespace-pre-line"><MathView text={q.essaySolution||q.explanation||'Chưa có lời giải chung.'} images={q.images}/></div>
            {q.essayRubric?.map((r,j)=><div key={j} className="pt-2 border-t border-teal-200"><b>{r.points} điểm · </b><MathView text={r.step} images={q.images}/></div>)}
          </div>}
          {q.sourceTitle&&<p className="text-xs text-slate-500">{q.sourceTitle}</p>}
        </div>}
        <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-slate-100">
          <code className="text-xs text-slate-500 break-all">{q.id}</code>
          <button type="button" aria-expanded={expanded} onClick={()=>{setOpened(expanded?'':q.id);setSolution(false)}} className="py-2 text-sm font-bold text-blue-700">{expanded?'Thu gọn':'Xem chi tiết'}</button>
        </div>
      </article>
    })}
    {results.length>pageSize731&&pager}
  </section>;
}
