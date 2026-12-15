import React, { useEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import {
  ExamConfig,
  MixedExamRoomDraft,
  Question,
  StudyGuideDocumentData,
} from '../types/math';
import {
  REFERENCE_LIBRARY_DOCS,
  REFERENCE_PERIOD_LABELS,
  REFERENCE_PERIOD_META,
  ReferenceDocKind,
  ReferenceExamPeriod,
  ReferenceLibraryDoc,
} from '../data/referenceLibraryData';
import { TOAN_9_CHAPTERS } from '../data/toan9Curriculum';
import { MathView } from './MathView';
import { MathDiagram } from './MathDiagram';
import {
  exportExamPaperToPdf,
  exportFormattedHtmlToPdf,
  exportStudyGuideToPdf,
  generateExamPaperPdfPreview,
  generateFormattedHtmlPdfPreview,
  generateStudyGuidePdfPreview,
  PdfPreviewResult,
} from '../services/pdfExportService';
import { PdfWebPreview } from './PdfWebPreview';
import {
  exportExamPaperToWord,
  exportMarkdownTextToWord,
  exportStudyGuideToWord,
} from '../services/wordExportService';
import {
  saveCustomQuestionsToFirestore,
  useQuestionBank,
} from '../services/questionBankStore';
import {
  convertPdfBlobToFormattedTextOnServer,
  deleteUploadedReferenceDoc,
  fetchReferenceFileBlob,
  subscribeUploadedReferenceDocs,
  triggerDirectBlobDownload,
  uploadAdminReferenceDoc,
  UploadedReferenceDoc,
} from '../services/referenceDocumentService';
import { useAuth } from '../contexts/AuthContext';
import {
  AlertCircle,
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  CheckSquare,
  Database,
  Download,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  Filter,
  Loader2,
  Plus,
  Radio,
  Search,
  Sparkles,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

interface ReferenceLibraryPanelProps {
  onPushToOnlineRoom?: (draft: MixedExamRoomDraft) => void;
}

type ExportActionKey =
  | 'pdf_student'
  | 'pdf_answer'
  | 'word_student'
  | 'word_answer'
  | 'uploaded_pdf'
  | 'uploaded_word';

type UnifiedCatalogEntry =
  | { source: 'builtin'; id: string; doc: ReferenceLibraryDoc }
  | { source: 'uploaded'; id: string; doc: UploadedReferenceDoc };

const DIFFICULTY_LABEL: Record<string, string> = {
  NB: 'Nhận biết',
  TH: 'Thông hiểu',
  VD: 'Vận dụng',
  VDC: 'Vận dụng cao',
};

const DIFFICULTY_STYLE: Record<string, string> = {
  NB: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  TH: 'bg-sky-50 text-sky-700 border-sky-200',
  VD: 'bg-amber-50 text-amber-800 border-amber-200',
  VDC: 'bg-rose-50 text-rose-700 border-rose-200',
};

const normalizePromptKey = (text: string): string =>
  text.trim().toLowerCase().replace(/\s+/g, ' ');

const chapterTitleMap = new Map<string, string>(
  TOAN_9_CHAPTERS.map((ch) => [ch.id, ch.title])
);

function formatBytes(bytes?: number): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function sanitizeAndRenderMathInHtml(rawHtml: string): string {
  if (!rawHtml.trim() || typeof DOMParser === 'undefined') return '';
  const parser = new DOMParser();
  const parsed = parser.parseFromString(rawHtml, 'text/html');

  // Remove executable/unsafe elements and inline event handlers
  parsed
    .querySelectorAll('script, style, iframe, object, embed, link, meta')
    .forEach((el) => el.remove());

  parsed.querySelectorAll('*').forEach((el) => {
    Array.from(el.attributes).forEach((attr) => {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
      } else if (
        (name === 'href' || name === 'src') &&
        val.startsWith('javascript:')
      ) {
        el.removeAttribute(attr.name);
      }
    });
  });

  const mathRegex =
    /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\$[^\$\n\r]+?\$|\\\([\s\S]*?\\\))/g;

  const renderMathTextToFragment = (text: string): DocumentFragment | null => {
    if (!text.includes('$') && !text.includes('\\(') && !text.includes('\\[')) {
      return null;
    }
    const frag = parsed.createDocumentFragment();
    let last = 0;
    let m: RegExpExecArray | null;
    mathRegex.lastIndex = 0;

    while ((m = mathRegex.exec(text)) !== null) {
      if (m.index > last) {
        frag.appendChild(parsed.createTextNode(text.slice(last, m.index)));
      }
      const raw = m[0];
      let expr = '';
      let displayMode = false;
      if (
        (raw.startsWith('$$') && raw.endsWith('$$')) ||
        (raw.startsWith('\\[') && raw.endsWith('\\]'))
      ) {
        expr = raw.slice(2, -2).trim();
        displayMode = true;
      } else {
        expr = raw.startsWith('$') ? raw.slice(1, -1).trim() : raw.slice(2, -2).trim();
      }
      const span = parsed.createElement(displayMode ? 'div' : 'span');
      if (displayMode) {
        span.className = 'my-2 text-center overflow-x-auto';
      }
      try {
        span.innerHTML = katex.renderToString(expr, {
          displayMode,
          throwOnError: false,
          strict: false,
        });
      } catch {
        span.textContent = raw;
      }
      frag.appendChild(span);
      last = mathRegex.lastIndex;
    }
    if (last < text.length) {
      frag.appendChild(parsed.createTextNode(text.slice(last)));
    }
    return frag;
  };

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const frag = renderMathTextToFragment(node.textContent || '');
      if (frag && node.parentNode) {
        node.parentNode.replaceChild(frag, node);
      }
      return;
    }
    Array.from(node.childNodes).forEach(walk);
  };
  walk(parsed.body);

  return parsed.body.innerHTML;
}

export const ReferenceLibraryPanel: React.FC<ReferenceLibraryPanelProps> = ({
  onPushToOnlineRoom,
}) => {
  const { user, activeTeacherId, isAdmin, canAccessTeacherTools, getActiveBranding } = useAuth();
  const { allQuestions } = useQuestionBank();

  // Scientific Filters: Kind (Đề cương vs Đề thi) + Period (Giữa kì 1, Cuối kì 1, Giữa kì 2, Cuối kì 2)
  const [kindFilter, setKindFilter] = useState<'all' | ReferenceDocKind>('all');
  const [periodFilter, setPeriodFilter] = useState<'all' | ReferenceExamPeriod>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEntryId, setSelectedEntryId] = useState<string>(
    REFERENCE_LIBRARY_DOCS[0]?.id || ''
  );

  // Admin-uploaded documents from Firestore
  const [uploadedDocs, setUploadedDocs] = useState<UploadedReferenceDoc[]>([]);
  const [isLoadingCloudDocs, setIsLoadingCloudDocs] = useState(false);

  // Admin Upload Drawer state (strictly visible & usable ONLY when isAdmin === true)
  const [showAdminUploadPanel, setShowAdminUploadPanel] = useState(false);
  const [uploadKind, setUploadKind] = useState<ReferenceDocKind>('study_guide');
  const [uploadPeriods, setUploadPeriods] = useState<Record<ReferenceExamPeriod, boolean>>({
    gk1: true,
    ck1: false,
    gk2: false,
    ck2: false,
  });
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadSubtitle, setUploadSubtitle] = useState('');
  const [uploadScope, setUploadScope] = useState('');
  const [uploadSchoolYear, setUploadSchoolYear] = useState('2026-2027');
  const [uploadDuration, setUploadDuration] = useState<number>(60);
  const [uploadWordFile, setUploadWordFile] = useState<File | null>(null);
  const [uploadPdfFile, setUploadPdfFile] = useState<File | null>(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [uploadProgressMsg, setUploadProgressMsg] = useState<string | null>(null);
  const primaryFileInputRef = useRef<HTMLInputElement | null>(null);
  const secondaryFileInputRef = useRef<HTMLInputElement | null>(null);

  // Confirm delete state (no window.confirm)
  const [pendingDeleteDocId, setPendingDeleteDocId] = useState<string | null>(null);
  const [isDeletingDocId, setIsDeletingDocId] = useState<string | null>(null);

  // Uploaded & Built-in Web PDF Preview state
  const [uploadedPdfBlob, setUploadedPdfBlob] = useState<Blob | null>(null);
  const [uploadedPdfError, setUploadedPdfError] = useState<string | null>(null);
  const [isLoadingPdfPreview, setIsLoadingPdfPreview] = useState(false);
  const [uploadedPreviewMode, setUploadedPreviewMode] = useState<'pdf' | 'word'>('pdf');

  // Built-in viewer & Question Bank state
  const [builtinPreviewMode, setBuiltinPreviewMode] = useState<'detail' | 'pdf'>('detail');
  const [pdfPreviewCache, setPdfPreviewCache] = useState<Record<string, PdfPreviewResult>>({});
  const [isGeneratingPdfPreview, setIsGeneratingPdfPreview] = useState(false);
  const [pdfPreviewError, setPdfPreviewError] = useState<string | null>(null);
  const [showAnswers, setShowAnswers] = useState(true);
  const [includeTheoryInStudyGuideExport, setIncludeTheoryInStudyGuideExport] =
    useState(true);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<Set<string>>(
    new Set()
  );
  const [targetChapterOverride, setTargetChapterOverride] = useState<string>('original');

  const [exportingAction, setExportingAction] = useState<ExportActionKey | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importingSingleId, setImportingSingleId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  // Subscribe to Admin-uploaded reference docs when signed in as verified teacher/admin
  useEffect(() => {
    if (!canAccessTeacherTools) {
      setUploadedDocs([]);
      return;
    }
    setIsLoadingCloudDocs(true);
    const unsub = subscribeUploadedReferenceDocs(
      (docs) => {
        setUploadedDocs(docs);
        setIsLoadingCloudDocs(false);
      },
      () => {
        setIsLoadingCloudDocs(false);
      }
    );
    return () => unsub();
  }, [canAccessTeacherTools]);

  // Unified catalog: Admin-uploaded docs + Built-in curated docs
  const allCatalogEntries = useMemo<UnifiedCatalogEntry[]>(() => {
    const uploaded: UnifiedCatalogEntry[] = uploadedDocs.map((doc) => ({
      source: 'uploaded',
      id: doc.id,
      doc,
    }));
    const builtin: UnifiedCatalogEntry[] = REFERENCE_LIBRARY_DOCS.map((doc) => ({
      source: 'builtin',
      id: doc.id,
      doc,
    }));
    return [...uploaded, ...builtin];
  }, [uploadedDocs]);

  // Counts for scientific filter bar
  const catalogCounts = useMemo(() => {
    const byKind: Record<'all' | ReferenceDocKind, number> = {
      all: allCatalogEntries.length,
      study_guide: 0,
      exam: 0,
    };
    const byPeriod: Record<
      ReferenceExamPeriod,
      { total: number; study_guide: number; exam: number }
    > = {
      gk1: { total: 0, study_guide: 0, exam: 0 },
      ck1: { total: 0, study_guide: 0, exam: 0 },
      gk2: { total: 0, study_guide: 0, exam: 0 },
      ck2: { total: 0, study_guide: 0, exam: 0 },
    };

    allCatalogEntries.forEach((entry) => {
      const kind = entry.doc.kind;
      byKind[kind] += 1;
      entry.doc.examPeriods.forEach((p) => {
        byPeriod[p].total += 1;
        byPeriod[p][kind] += 1;
      });
    });

    return { byKind, byPeriod };
  }, [allCatalogEntries]);

  // Filtered entries respecting Kind + Period + Search
  const filteredEntries = useMemo(() => {
    const kw = searchTerm.trim().toLowerCase();
    return allCatalogEntries.filter((entry) => {
      const doc = entry.doc;
      if (kindFilter !== 'all' && doc.kind !== kindFilter) return false;
      if (periodFilter !== 'all' && !doc.examPeriods.includes(periodFilter)) return false;
      if (kw) {
        const periodNames = doc.examPeriods
          .map((p) => REFERENCE_PERIOD_LABELS[p])
          .join(' ');
        const extra =
          entry.source === 'builtin'
            ? entry.doc.tags.join(' ')
            : `${entry.doc.wordFileName || ''} ${entry.doc.pdfFileName || ''}`;
        const haystack =
          `${doc.title} ${doc.subtitle || ''} ${doc.scopeSummary || ''} ${periodNames} ${extra}`.toLowerCase();
        if (!haystack.includes(kw)) return false;
      }
      return true;
    });
  }, [allCatalogEntries, kindFilter, periodFilter, searchTerm]);

  const selectedEntry = useMemo<UnifiedCatalogEntry | undefined>(() => {
    return (
      filteredEntries.find((e) => e.id === selectedEntryId) ||
      filteredEntries[0] ||
      allCatalogEntries[0]
    );
  }, [filteredEntries, selectedEntryId, allCatalogEntries]);

  useEffect(() => {
    if (selectedEntry && selectedEntry.id !== selectedEntryId) {
      setSelectedEntryId(selectedEntry.id);
    }
  }, [selectedEntry, selectedEntryId]);

  // Load PDF Blob when selecting an uploaded doc that has PDF
  useEffect(() => {
    let active = true;

    if (!selectedEntry || selectedEntry.source !== 'uploaded') {
      setUploadedPdfBlob(null);
      setUploadedPdfError(null);
      setIsLoadingPdfPreview(false);
      return;
    }

    const uDoc = selectedEntry.doc;
    setUploadedPdfError(null);
    if (uDoc.hasPdfFile) {
      setUploadedPreviewMode('pdf');
      setIsLoadingPdfPreview(true);
      setUploadedPdfBlob(null);
      fetchReferenceFileBlob(
        uDoc.id,
        'pdf',
        uDoc.pdfMimeType || 'application/pdf'
      )
        .then((blob) => {
          if (!active) return;
          setUploadedPdfBlob(blob);
        })
        .catch((err) => {
          if (active) {
            setUploadedPdfBlob(null);
            setUploadedPdfError(
              err instanceof Error
                ? err.message
                : 'Không thể tải tệp PDF gốc để xem trực tiếp.'
            );
          }
        })
        .finally(() => {
          if (active) setIsLoadingPdfPreview(false);
        });
    } else {
      setUploadedPreviewMode('word');
      setUploadedPdfBlob(null);
      setIsLoadingPdfPreview(false);
    }

    return () => {
      active = false;
    };
  }, [selectedEntry?.id, selectedEntry?.source]);

  // Fast lookup of questions already in Question Bank
  const existingPromptKeys = useMemo(() => {
    const keys = new Set<string>();
    allQuestions.forEach((q) => {
      if (q.prompt) keys.add(normalizePromptKey(q.prompt));
    });
    return keys;
  }, [allQuestions]);

  // Pre-select new questions when switching built-in document
  useEffect(() => {
    if (!selectedEntry || selectedEntry.source !== 'builtin') {
      setSelectedQuestionIds(new Set());
      return;
    }
    const nextSelected = new Set<string>();
    selectedEntry.doc.questions.forEach((q) => {
      if (!existingPromptKeys.has(normalizePromptKey(q.prompt))) {
        nextSelected.add(q.id);
      }
    });
    setSelectedQuestionIds(nextSelected);
    setFeedback(null);
  }, [selectedEntry?.id]);

  const builtinDoc = selectedEntry?.source === 'builtin' ? selectedEntry.doc : undefined;
  const uploadedDoc = selectedEntry?.source === 'uploaded' ? selectedEntry.doc : undefined;

  const docStats = useMemo(() => {
    if (!builtinDoc) {
      return {
        mcq: [] as Question[],
        tf: [] as Question[],
        short: [] as Question[],
        essay: [] as Question[],
        total: 0,
        alreadyInBankCount: 0,
        newCount: 0,
        selectedNewCount: 0,
        maxScore: 0,
      };
    }

    const mcq = builtinDoc.questions.filter((q) => q.type === 'mcq');
    const tf = builtinDoc.questions.filter((q) => q.type === 'true_false');
    const short = builtinDoc.questions.filter((q) => q.type === 'short_answer');
    const essay = builtinDoc.questions.filter((q) => q.type === 'essay');

    let alreadyInBankCount = 0;
    let selectedNewCount = 0;

    builtinDoc.questions.forEach((q) => {
      const inBank = existingPromptKeys.has(normalizePromptKey(q.prompt));
      if (inBank) {
        alreadyInBankCount++;
      } else if (selectedQuestionIds.has(q.id)) {
        selectedNewCount++;
      }
    });

    const maxScore = Number(
      (
        mcq.length * builtinDoc.pointsConfig.mcq +
        tf.length * builtinDoc.pointsConfig.true_false +
        short.length * builtinDoc.pointsConfig.short_answer +
        essay.length * builtinDoc.pointsConfig.essay
      ).toFixed(2)
    );

    return {
      mcq,
      tf,
      short,
      essay,
      total: builtinDoc.questions.length,
      alreadyInBankCount,
      newCount: builtinDoc.questions.length - alreadyInBankCount,
      selectedNewCount,
      maxScore,
    };
  }, [builtinDoc, existingPromptKeys, selectedQuestionIds]);

  const sanitizedUploadedWordHtml = useMemo(() => {
    if (!uploadedDoc?.previewHtml) return '';
    return sanitizeAndRenderMathInHtml(uploadedDoc.previewHtml);
  }, [uploadedDoc?.previewHtml]);

  const activeGeneratedPdfKey = useMemo(() => {
    if (builtinDoc && builtinPreviewMode === 'pdf') {
      const theoryFlag =
        builtinDoc.kind === 'study_guide' ? includeTheoryInStudyGuideExport : false;
      return `builtin:${builtinDoc.id}:${showAnswers ? 'ans' : 'stu'}:${theoryFlag ? 'th' : 'noth'}`;
    }
    if (uploadedDoc && !uploadedDoc.hasPdfFile && uploadedPreviewMode === 'pdf') {
      return `uploaded:${uploadedDoc.id}`;
    }
    return null;
  }, [
    builtinDoc,
    builtinPreviewMode,
    showAnswers,
    includeTheoryInStudyGuideExport,
    uploadedDoc,
    uploadedPreviewMode,
  ]);

  const activeGeneratedPdf = activeGeneratedPdfKey
    ? pdfPreviewCache[activeGeneratedPdfKey]
    : undefined;

  // Generate on-demand A4 PDF preview for built-in docs or Word-only uploaded docs
  useEffect(() => {
    if (!activeGeneratedPdfKey || activeGeneratedPdf) {
      setPdfPreviewError(null);
      setIsGeneratingPdfPreview(false);
      return;
    }

    let cancelled = false;
    setIsGeneratingPdfPreview(true);
    setPdfPreviewError(null);

    const run = async (): Promise<PdfPreviewResult> => {
      if (builtinDoc) {
        if (builtinDoc.kind === 'study_guide') {
          const payload = buildStudyGuidePayload(builtinDoc, showAnswers);
          return generateStudyGuidePdfPreview(payload);
        }
        const examCfg = buildExamConfigPayload(builtinDoc);
        return generateExamPaperPdfPreview(examCfg, {
          includeAnswerKey: showAnswers,
        });
      }
      if (uploadedDoc) {
        return generateFormattedHtmlPdfPreview({
          title: uploadedDoc.title,
          subtitle: uploadedDoc.subtitle || uploadedDoc.scopeSummary,
          htmlContent: uploadedDoc.previewHtml || '',
          plainTextFallback: uploadedDoc.plainText || '',
          branding: getActiveBranding(),
        });
      }
      throw new Error('Không tìm thấy dữ liệu tài liệu để hiển thị PDF.');
    };

    run()
      .then((res) => {
        if (cancelled) return;
        setPdfPreviewCache((prev) => ({ ...prev, [activeGeneratedPdfKey]: res }));
      })
      .catch((err) => {
        if (cancelled) return;
        setPdfPreviewError(
          err instanceof Error
            ? err.message
            : 'Không thể tạo bản xem trước PDF. Vui lòng thử lại.'
        );
      })
      .finally(() => {
        if (!cancelled) setIsGeneratingPdfPreview(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeGeneratedPdfKey, activeGeneratedPdf]);

  // Admin file pickers
  const handleSelectPrimaryUploadFile = (file: File | null) => {
    if (!file) return;
    const lower = file.name.toLowerCase();
    const isPdf = file.type.includes('pdf') || lower.endsWith('.pdf');
    const isDocx =
      file.type.includes('wordprocessingml.document') || lower.endsWith('.docx');

    if (!isPdf && !isDocx) {
      setFeedback({
        type: 'error',
        text: 'Chỉ hỗ trợ tải lên tệp Word (.docx) hoặc PDF (.pdf) để giữ nguyên định dạng.',
      });
      return;
    }

    if (isPdf) {
      setUploadPdfFile(file);
    } else {
      setUploadWordFile(file);
    }

    if (!uploadTitle.trim()) {
      const cleanName = file.name.replace(/\.(docx|pdf)$/i, '').replace(/[_-]+/g, ' ').trim();
      setUploadTitle(cleanName);
    }
    setFeedback(null);
  };

  const handleAdminUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !user) {
      setFeedback({
        type: 'error',
        text: 'Chỉ tài khoản Admin mới có quyền tải tài liệu lên kho tham khảo.',
      });
      return;
    }

    const chosenPeriods = (Object.keys(uploadPeriods) as ReferenceExamPeriod[]).filter(
      (k) => uploadPeriods[k]
    );
    if (chosenPeriods.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Vui lòng đánh dấu ít nhất một kì kiểm tra (Giữa kì 1, Cuối kì 1, Giữa kì 2, Cuối kì 2).',
      });
      return;
    }

    if (!uploadTitle.trim()) {
      setFeedback({
        type: 'error',
        text: 'Vui lòng nhập tiêu đề tài liệu.',
      });
      return;
    }

    if (!uploadWordFile && !uploadPdfFile) {
      setFeedback({
        type: 'error',
        text: 'Vui lòng chọn ít nhất một tệp Word (.docx) hoặc PDF (.pdf) từ máy tính.',
      });
      return;
    }

    setIsUploadingDoc(true);
    setFeedback(null);

    try {
      const branding = getActiveBranding();
      const created = await uploadAdminReferenceDoc(
        {
          kind: uploadKind,
          examPeriods: chosenPeriods,
          title: uploadTitle.trim(),
          subtitle: uploadSubtitle.trim(),
          scopeSummary: uploadScope.trim(),
          schoolYear: uploadSchoolYear.trim() || '2026-2027',
          durationMinutes: uploadDuration,
          wordFile: uploadWordFile,
          pdfFile: uploadPdfFile,
          ownerName: branding.displayName,
        },
        user,
        (msg) => setUploadProgressMsg(msg)
      );

      setSelectedEntryId(created.id);
      setShowAdminUploadPanel(false);
      setUploadTitle('');
      setUploadSubtitle('');
      setUploadScope('');
      setUploadWordFile(null);
      setUploadPdfFile(null);
      setUploadProgressMsg(null);
      setFeedback({
        type: 'success',
        text: `Đã tải lên "${created.title}" giữ nguyên định dạng gốc. Toàn thể giáo viên hiện có thể xem và tải về bản PDF & Word!`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Không thể tải tài liệu lên. Vui lòng thử lại.',
      });
    } finally {
      setIsUploadingDoc(false);
      setUploadProgressMsg(null);
    }
  };

  const handleDeleteUploadedDoc = async (docId: string, title: string) => {
    if (!isAdmin) return;
    setIsDeletingDocId(docId);
    setFeedback(null);
    try {
      await deleteUploadedReferenceDoc(docId);
      setPendingDeleteDocId(null);
      setFeedback({
        type: 'success',
        text: `Đã xóa tài liệu "${title}" khỏi kho tham khảo.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error ? err.message : 'Không thể xóa tài liệu đã tải lên.',
      });
    } finally {
      setIsDeletingDocId(null);
    }
  };

  const handleDownloadUploadedPdf = async (docItem: UploadedReferenceDoc) => {
    setExportingAction('uploaded_pdf');
    setFeedback(null);
    try {
      if (docItem.hasPdfFile) {
        const blob = await fetchReferenceFileBlob(
          docItem.id,
          'pdf',
          docItem.pdfMimeType || 'application/pdf'
        );
        triggerDirectBlobDownload(
          blob,
          docItem.pdfFileName || `${docItem.title}.pdf`
        );
        setFeedback({
          type: 'success',
          text: `Đã tải bản PDF gốc giữ nguyên 100% định dạng: "${docItem.pdfFileName || docItem.title}".`,
        });
      } else {
        await exportFormattedHtmlToPdf({
          title: docItem.title,
          subtitle: docItem.subtitle || docItem.scopeSummary,
          htmlContent: docItem.previewHtml || '',
          plainTextFallback: docItem.plainText || '',
          branding: getActiveBranding(),
        });
        setFeedback({
          type: 'success',
          text: `Đã xuất bản PDF cho "${docItem.title}".`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Không thể tải bản PDF. Vui lòng thử lại.',
      });
    } finally {
      setExportingAction(null);
    }
  };

  const handleDownloadUploadedWord = async (docItem: UploadedReferenceDoc) => {
    setExportingAction('uploaded_word');
    setFeedback(null);
    try {
      if (docItem.hasWordFile) {
        const blob = await fetchReferenceFileBlob(
          docItem.id,
          'word',
          docItem.wordMimeType ||
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        );
        triggerDirectBlobDownload(
          blob,
          docItem.wordFileName || `${docItem.title}.docx`
        );
        setFeedback({
          type: 'success',
          text: `Đã tải bản Word (.docx) giữ nguyên định dạng gốc: "${docItem.wordFileName || docItem.title}".`,
        });
      } else if (docItem.hasPdfFile) {
        const pdfBlob = await fetchReferenceFileBlob(
          docItem.id,
          'pdf',
          docItem.pdfMimeType || 'application/pdf'
        );
        const markdownContent = await convertPdfBlobToFormattedTextOnServer(
          pdfBlob,
          docItem.pdfFileName || docItem.title
        );
        await exportMarkdownTextToWord({
          title: docItem.title,
          subtitle: docItem.subtitle || docItem.scopeSummary,
          markdownContent,
          branding: getActiveBranding(),
        });
        setFeedback({
          type: 'success',
          text: `Đã chuyển đổi và tải về bản Word (.docx) với công thức toán cho "${docItem.title}".`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Không thể tải bản Word (.docx). Vui lòng thử lại.',
      });
    } finally {
      setExportingAction(null);
    }
  };

  const buildStudyGuidePayload = (
    doc: ReferenceLibraryDoc,
    includeAnswers: boolean
  ): StudyGuideDocumentData => {
    const branding = getActiveBranding();
    return {
      title: doc.title,
      scopeLabel: `${doc.scopeSummary} · Năm học ${doc.schoolYear}`,
      schoolName: branding.schoolName,
      department: branding.department,
      teacherName: branding.displayName,
      address: branding.address,
      assignmentNote: `${doc.subtitle} (${doc.semesterLabel} · ${doc.schoolYear}).`,
      includeTheory: includeTheoryInStudyGuideExport && Boolean(doc.theoryItems?.length),
      includeAnswers,
      theoryItems: doc.theoryItems || [],
      sgkExercises: doc.sgkExercises || [],
      mcqQuestions: doc.questions.filter((q) => q.type === 'mcq'),
      tfQuestions: doc.questions.filter((q) => q.type === 'true_false'),
      shortQuestions: doc.questions.filter((q) => q.type === 'short_answer'),
      essayQuestions: doc.questions.filter((q) => q.type === 'essay'),
    };
  };

  const buildExamConfigPayload = (doc: ReferenceLibraryDoc): ExamConfig => {
    const branding = getActiveBranding();
    const mcqList = doc.questions.filter((q) => q.type === 'mcq');
    const tfList = doc.questions.filter((q) => q.type === 'true_false');
    const shortList = doc.questions.filter((q) => q.type === 'short_answer');
    const essayList = doc.questions.filter((q) => q.type === 'essay');

    return {
      title: doc.title,
      chapterFilter: doc.chapterFilter,
      lessonFilter: 'all',
      lessonTitle: doc.scopeSummary,
      mcqCount: mcqList.length,
      mcqPoints: doc.pointsConfig.mcq,
      tfCount: tfList.length,
      tfPoints: doc.pointsConfig.true_false,
      shortCount: shortList.length,
      shortPoints: doc.pointsConfig.short_answer,
      essayCount: essayList.length,
      essayPoints: doc.pointsConfig.essay,
      durationMinutes: doc.durationMinutes,
      examCode: doc.examCode,
      maxViolations: 3,
      shuffleQuestions: false,
      shuffleOptions: false,
      schoolYear: doc.schoolYear,
      teacherBranding: branding,
      customQuestions: doc.questions,
    };
  };

  const handleExportBuiltin = async (action: ExportActionKey) => {
    if (!builtinDoc) return;
    setExportingAction(action);
    setFeedback(null);
    const includeAnswerKey = action === 'pdf_answer' || action === 'word_answer';

    try {
      if (builtinDoc.kind === 'study_guide') {
        const guidePayload = buildStudyGuidePayload(builtinDoc, includeAnswerKey);
        if (action === 'pdf_student' || action === 'pdf_answer') {
          await exportStudyGuideToPdf(guidePayload);
        } else {
          await exportStudyGuideToWord(guidePayload);
        }
      } else {
        const examConfig = buildExamConfigPayload(builtinDoc);
        if (action === 'pdf_student' || action === 'pdf_answer') {
          await exportExamPaperToPdf(examConfig, { includeAnswerKey });
        } else {
          await exportExamPaperToWord(examConfig, { includeAnswerKey });
        }
      }

      const formatLabel = action.startsWith('pdf') ? 'PDF' : 'Word (.docx)';
      const versionLabel = includeAnswerKey ? 'bản Kèm đáp án' : 'bản Học sinh';
      setFeedback({
        type: 'success',
        text: `Đã xuất ${formatLabel} (${versionLabel}) cho "${builtinDoc.title}".`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Không thể xuất tài liệu. Vui lòng thử lại.',
      });
    } finally {
      setExportingAction(null);
    }
  };

  const prepareQuestionsForBank = (questions: Question[]): Question[] => {
    if (!builtinDoc) return [];
    return questions.map((q) => {
      const resolvedChapterId =
        targetChapterOverride !== 'original' ? targetChapterOverride : q.chapterId;
      return {
        ...q,
        chapterId: resolvedChapterId,
        lessonId: targetChapterOverride !== 'original' ? undefined : q.lessonId,
        chapterTitle: chapterTitleMap.get(resolvedChapterId) || q.chapterTitle,
        sourceTitle: builtinDoc.title,
      };
    });
  };

  const handleImportQuestions = async (questionsToImport: Question[], singleId?: string) => {
    if (!builtinDoc) return;
    if (!activeTeacherId) {
      setFeedback({
        type: 'error',
        text: 'Vui lòng đăng nhập tài khoản Giáo viên trước khi nạp câu hỏi vào Ngân hàng.',
      });
      return;
    }

    const freshQuestions = questionsToImport.filter(
      (q) => !existingPromptKeys.has(normalizePromptKey(q.prompt))
    );

    if (freshQuestions.length === 0) {
      setFeedback({
        type: 'info',
        text: 'Các câu hỏi được chọn đều đã tồn tại trong Ngân hàng câu hỏi của hệ thống.',
      });
      return;
    }

    if (singleId) {
      setImportingSingleId(singleId);
    } else {
      setIsImporting(true);
    }
    setFeedback(null);

    try {
      const prepared = prepareQuestionsForBank(freshQuestions);
      const result = await saveCustomQuestionsToFirestore(prepared, { uid: activeTeacherId });
      setSelectedQuestionIds((prev) => {
        const next = new Set(prev);
        freshQuestions.forEach((q) => next.delete(q.id));
        return next;
      });
      setFeedback({
        type: 'success',
        text: `Đã nạp thành công ${result.savedCount} câu hỏi từ "${builtinDoc.title}" vào Ngân hàng câu hỏi!`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Không thể lưu câu hỏi vào Firestore. Vui lòng kiểm tra quyền giáo viên và thử lại.',
      });
    } finally {
      setIsImporting(false);
      setImportingSingleId(null);
    }
  };

  const handleToggleSelectQuestion = (questionId: string) => {
    setSelectedQuestionIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) {
        next.delete(questionId);
      } else {
        next.add(questionId);
      }
      return next;
    });
  };

  const handleSelectAllNew = () => {
    if (!builtinDoc) return;
    const next = new Set<string>();
    builtinDoc.questions.forEach((q) => {
      if (!existingPromptKeys.has(normalizePromptKey(q.prompt))) {
        next.add(q.id);
      }
    });
    setSelectedQuestionIds(next);
  };

  const handleClearSelection = () => {
    setSelectedQuestionIds(new Set());
  };

  const handleCreateOnlineRoom = () => {
    if (!builtinDoc || !onPushToOnlineRoom) return;
    const cfg = buildExamConfigPayload(builtinDoc);
    onPushToOnlineRoom({
      config: {
        ...cfg,
        shuffleQuestions: true,
        shuffleOptions: true,
      },
      sourceQuestions: builtinDoc.questions,
      variantCodes: ['101', '102', '103', '104'],
      sourceLabel: builtinDoc.title,
    });
  };

  const renderQuestionSection = (
    partTitle: string,
    partBadge: string,
    questions: Question[],
    startNumber: number
  ) => {
    if (questions.length === 0) return null;

    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold">
              {partBadge}
            </span>
            <h4 className="text-sm font-extrabold text-slate-900">{partTitle}</h4>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {questions.length} câu
          </span>
        </div>

        <div className="space-y-3">
          {questions.map((q, idx) => {
            const qNum = startNumber + idx;
            const inBank = existingPromptKeys.has(normalizePromptKey(q.prompt));
            const checked = selectedQuestionIds.has(q.id);
            const chTitle = chapterTitleMap.get(q.chapterId) || q.chapterId;

            return (
              <div
                key={q.id}
                className={`rounded-2xl border p-4 transition ${
                  inBank
                    ? 'bg-emerald-50/40 border-emerald-200'
                    : checked
                      ? 'bg-blue-50/35 border-blue-300'
                      : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={inBank}
                      onClick={() => handleToggleSelectQuestion(q.id)}
                      className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                        inBank
                          ? 'text-emerald-700 cursor-default'
                          : 'text-slate-700 hover:text-blue-700 cursor-pointer'
                      }`}
                    >
                      {inBank ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : checked ? (
                        <CheckSquare className="w-4 h-4 text-blue-600 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span>Câu {qNum}</span>
                    </button>

                    <span
                      className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                        DIFFICULTY_STYLE[q.difficulty] ||
                        'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {DIFFICULTY_LABEL[q.difficulty] || q.difficulty}
                    </span>

                    <span className="text-[11px] text-slate-500 font-medium">
                      {chTitle}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {inBank ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                        <Check className="w-3 h-3" />
                        <span>Đã có trong Ngân hàng</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={isImporting || importingSingleId === q.id}
                        onClick={() => handleImportQuestions([q], q.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-[11px] font-bold transition cursor-pointer"
                      >
                        {importingSingleId === q.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Plus className="w-3 h-3" />
                        )}
                        <span>Thêm vào Ngân hàng</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="text-sm text-slate-900 leading-relaxed">
                  <MathView text={q.prompt} />
                </div>

                {q.diagramType && (
                  <div className="mt-3 max-w-md">
                    <MathDiagram type={q.diagramType} question={q} compact />
                  </div>
                )}

                {q.type === 'mcq' && q.options && (
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, optIdx) => {
                      const isCorrect =
                        showAnswers && q.correctOptionIndex === optIdx;
                      return (
                        <div
                          key={optIdx}
                          className={`px-3 py-2 rounded-xl border text-xs ${
                            isCorrect
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-800'
                          }`}
                        >
                          <MathView text={opt} />
                        </div>
                      );
                    })}
                  </div>
                )}

                {q.type === 'true_false' && q.tfStatements && (
                  <div className="mt-3 space-y-1.5">
                    {q.tfStatements.map((st, sIdx) => {
                      const letter = ['a', 'b', 'c', 'd'][sIdx] || `${sIdx + 1}`;
                      return (
                        <div
                          key={st.id}
                          className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                        >
                          <div className="flex-1 text-slate-800">
                            <span className="font-bold text-slate-900 mr-1.5">
                              {letter})
                            </span>
                            <MathView text={st.statement} />
                            {showAnswers && st.explanation && (
                              <div className="mt-1 text-[11px] text-slate-600">
                                <span className="font-semibold text-slate-700">
                                  Giải thích:{' '}
                                </span>
                                <MathView text={st.explanation} />
                              </div>
                            )}
                          </div>
                          {showAnswers && (
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                                st.isCorrect
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              {st.isCorrect ? 'Đúng' : 'Sai'}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {q.type === 'short_answer' && showAnswers && q.shortAnswerKey && (
                  <div className="mt-2.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-bold">
                    <span>Đáp án trả lời ngắn:</span>
                    <span className="font-mono text-emerald-700">
                      {q.shortAnswerKey}
                    </span>
                  </div>
                )}

                {showAnswers && (q.essaySolution || q.explanation) && (
                  <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                    <div className="font-bold text-slate-900 mb-1">
                      Hướng dẫn giải chi tiết:
                    </div>
                    <MathView text={q.essaySolution || q.explanation} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & Scientific Component Navigation */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700">
              <BookMarked className="w-4 h-4" />
              <span>Kho tài liệu tham khảo chuẩn GDPT 2018 · Toán 9 (KNTT)</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Đề cương &amp; Đề thi tham khảo
            </h2>
            <p className="text-xs text-slate-600 max-w-3xl leading-relaxed">
              Phân bổ khoa học theo <strong>Đề cương ôn tập</strong> và{' '}
              <strong>Đề kiểm tra tham khảo</strong> cho 4 cột mốc{' '}
              <strong>Giữa kì 1 · Cuối kì 1 · Giữa kì 2 · Cuối kì 2</strong>. Giáo viên xem
              trực tiếp giữ nguyên định dạng, tải về cả file <strong>PDF</strong> và{' '}
              <strong>Word (.docx)</strong> hoặc nạp vào Ngân hàng câu hỏi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <span className="text-slate-500">Tổng tài liệu:</span>{' '}
              <strong className="text-slate-900">{allCatalogEntries.length} bộ</strong>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setShowAdminUploadPanel((prev) => !prev);
                  setFeedback(null);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer shadow-xs ${
                  showAdminUploadPanel
                    ? 'bg-slate-900 text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {showAdminUploadPanel ? (
                  <>
                    <X className="w-4 h-4" />
                    <span>Đóng khung tải lên</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>Tải đề lên kho (Admin)</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Scientific Filter & Period Matrix Bar (CSS selector 2 focus area) */}
        <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
          {/* Row 1: Scientific Split between Đề cương vs Đề thi + Search */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setKindFilter('all')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  kindFilter === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                <span>Tất cả nguồn</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    kindFilter === 'all' ? 'text-amber-300' : 'text-slate-400'
                  }`}
                >
                  ({catalogCounts.byKind.all})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setKindFilter('study_guide')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  kindFilter === 'study_guide'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white/70'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Đề cương ôn tập</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    kindFilter === 'study_guide' ? 'text-amber-100' : 'text-slate-400'
                  }`}
                >
                  ({catalogCounts.byKind.study_guide})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setKindFilter('exam')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  kindFilter === 'exam'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white/70'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Đề kiểm tra tham khảo</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    kindFilter === 'exam' ? 'text-blue-100' : 'text-slate-400'
                  }`}
                >
                  ({catalogCounts.byKind.exam})
                </span>
              </button>
            </div>

            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm theo tên đề, chương, kì thi..."
                className="w-full pl-10 pr-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900"
              />
            </div>
          </div>

          {/* Row 2: 4 Academic Term Slots (Giữa kì 1, Cuối kì 1, Giữa kì 2, Cuối kì 2) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            <button
              type="button"
              onClick={() => setPeriodFilter('all')}
              className={`px-3 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                periodFilter === 'all'
                  ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                  : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-800'
              }`}
            >
              <div className="text-xs font-extrabold">Tất cả 4 kì</div>
              <div
                className={`text-[10px] mt-0.5 ${
                  periodFilter === 'all' ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                {catalogCounts.byKind.study_guide} đề cương · {catalogCounts.byKind.exam}{' '}
                đề thi
              </div>
            </button>

            {REFERENCE_PERIOD_META.map((period) => {
              const active = periodFilter === period.id;
              const stats = catalogCounts.byPeriod[period.id];
              return (
                <button
                  key={period.id}
                  type="button"
                  onClick={() => setPeriodFilter(period.id)}
                  className={`px-3 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                    active
                      ? 'bg-blue-700 border-blue-700 text-white shadow-xs'
                      : 'bg-white border-slate-200 hover:border-blue-300 text-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold">{period.label}</span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        active
                          ? 'bg-blue-600 text-blue-100'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {stats.total}
                    </span>
                  </div>
                  <div
                    className={`text-[10px] mt-0.5 ${
                      active ? 'text-blue-100' : 'text-slate-500'
                    }`}
                  >
                    {stats.study_guide} đề cương · {stats.exam} đề thi
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ADMIN-ONLY UPLOAD PANEL (strictly hidden for non-admin teachers) */}
      {isAdmin && showAdminUploadPanel && (
        <form
          onSubmit={handleAdminUploadSubmit}
          className="bg-white rounded-3xl border-2 border-blue-200 p-5 sm:p-6 shadow-sm space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-blue-700">
                Khu vực dành riêng cho Quản trị viên (Admin)
              </div>
              <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
                Tải Đề cương / Đề thi tham khảo lên web (Giữ nguyên định dạng gốc)
              </h3>
            </div>
            <span className="text-[11px] font-semibold text-slate-500">
              Hỗ trợ Word (.docx) &amp; PDF (.pdf) tối đa 8 MB/tệp
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Left Column: Type & Checkbox Ticks for Periods */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold text-slate-800 mb-2">
                  1. Chọn loại tài liệu
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setUploadKind('study_guide')}
                    className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                      uploadKind === 'study_guide'
                        ? 'bg-amber-600 border-amber-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Đề cương ôn tập</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setUploadKind('exam')}
                    className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                      uploadKind === 'exam'
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    <span>Đề kiểm tra tham khảo</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-800 mb-2">
                  2. Đánh dấu tích phân loại kì kiểm tra (chọn 1 hoặc nhiều mục)
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {REFERENCE_PERIOD_META.map((p) => {
                    const checked = uploadPeriods[p.id];
                    return (
                      <label
                        key={p.id}
                        className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                          checked
                            ? 'bg-blue-50 border-blue-500 text-blue-900'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setUploadPeriods((prev) => ({
                              ...prev,
                              [p.id]: e.target.checked,
                            }))
                          }
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span>{p.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Năm học
                  </label>
                  <input
                    type="text"
                    value={uploadSchoolYear}
                    onChange={(e) => setUploadSchoolYear(e.target.value)}
                    placeholder="2026-2027"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Thời gian làm bài (phút)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={300}
                    value={uploadDuration}
                    onChange={(e) => setUploadDuration(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                  />
                </div>
              </div>
            </div>

            {/* Right Column: File Selection & Metadata */}
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-extrabold text-slate-800 mb-1">
                  3. Tiêu đề tài liệu <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="Ví dụ: Đề cương ôn tập Giữa kì 1 – Toán 9 (Năm học 2026-2027)"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Phạm vi kiến thức / Ghi chú ngắn
                </label>
                <input
                  type="text"
                  value={uploadScope}
                  onChange={(e) => setUploadScope(e.target.value)}
                  placeholder="Ví dụ: Chương I, II, III – Bộ sách Kết nối tri thức"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                />
              </div>

              {/* File Upload Slots */}
              <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-300 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-slate-800">
                    4. Chọn tệp đề gốc (.docx hoặc .pdf)
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Lưu nguyên bản giữ định dạng để GV tải cả PDF &amp; Word
                  </span>
                </div>

                <input
                  ref={primaryFileInputRef}
                  type="file"
                  accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="hidden"
                  onChange={(e) => {
                    handleSelectPrimaryUploadFile(e.target.files?.[0] || null);
                    e.target.value = '';
                  }}
                />
                <input
                  ref={secondaryFileInputRef}
                  type="file"
                  accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="hidden"
                  onChange={(e) => {
                    handleSelectPrimaryUploadFile(e.target.files?.[0] || null);
                    e.target.value = '';
                  }}
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => primaryFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-blue-50 border border-blue-300 text-blue-800 text-xs font-bold transition cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Chọn tệp Word (.docx) / PDF (.pdf)</span>
                  </button>

                  {(uploadWordFile || uploadPdfFile) && (
                    <button
                      type="button"
                      onClick={() => secondaryFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-semibold transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        Đính kèm thêm bản {uploadWordFile && !uploadPdfFile ? 'PDF' : 'Word'}{' '}
                        gốc (nếu có)
                      </span>
                    </button>
                  )}
                </div>

                {(uploadWordFile || uploadPdfFile) && (
                  <div className="space-y-1.5">
                    {uploadWordFile && (
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
                        <span className="truncate font-semibold">
                          Word gốc: {uploadWordFile.name} (
                          {formatBytes(uploadWordFile.size)})
                        </span>
                        <button
                          type="button"
                          onClick={() => setUploadWordFile(null)}
                          className="text-blue-700 hover:text-rose-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    {uploadPdfFile && (
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
                        <span className="truncate font-semibold">
                          PDF gốc: {uploadPdfFile.name} ({formatBytes(uploadPdfFile.size)})
                        </span>
                        <button
                          type="button"
                          onClick={() => setUploadPdfFile(null)}
                          className="text-rose-700 hover:text-rose-900 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              {uploadProgressMsg ||
                'Tài liệu sau khi tải lên sẽ hiển thị ngay cho toàn bộ giáo viên xem và tải PDF/Word.'}
            </div>
            <button
              type="submit"
              disabled={isUploadingDoc}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-extrabold transition cursor-pointer"
            >
              {isUploadingDoc ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>
                {isUploadingDoc ? 'Đang tải lên kho...' : 'Tải lên & Lưu nguyên định dạng'}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : feedback.type === 'info'
                ? 'bg-sky-50 border-sky-200 text-sky-900'
                : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="leading-relaxed font-medium">{feedback.text}</span>
        </div>
      )}

      {/* 2-Column Catalog + Preview Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Catalog List */}
        <div className="xl:col-span-4 space-y-2.5">
          {isLoadingCloudDocs && (
            <div className="px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
              <span>Đang đồng bộ tài liệu Admin tải lên...</span>
            </div>
          )}

          {filteredEntries.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500">
              <Filter className="w-6 h-6 text-slate-300 mx-auto mb-2" />
              Không tìm thấy tài liệu phù hợp bộ lọc hiện tại.
            </div>
          ) : (
            filteredEntries.map((entry) => {
              const doc = entry.doc;
              const active = selectedEntry?.id === entry.id;
              const isStudyGuide = doc.kind === 'study_guide';
              const isUploaded = entry.source === 'uploaded';

              const inBankCount =
                entry.source === 'builtin'
                  ? entry.doc.questions.filter((q) =>
                      existingPromptKeys.has(normalizePromptKey(q.prompt))
                    ).length
                  : 0;

              return (
                <div
                  key={entry.id}
                  onClick={() => setSelectedEntryId(entry.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedEntryId(entry.id);
                    }
                  }}
                  className={`w-full text-left rounded-2xl border p-4 transition cursor-pointer ${
                    active
                      ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                      : 'bg-white border-slate-200 hover:border-blue-300 text-slate-900'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${
                          active
                            ? isStudyGuide
                              ? 'bg-amber-400/20 text-amber-300'
                              : 'bg-sky-400/20 text-sky-300'
                            : isStudyGuide
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {isStudyGuide ? 'Đề cương' : 'Đề kiểm tra'}
                      </span>

                      {doc.examPeriods.map((p) => (
                        <span
                          key={p}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            active
                              ? 'bg-white/15 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {REFERENCE_PERIOD_LABELS[p]}
                        </span>
                      ))}
                    </div>

                    {isUploaded && (
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          active
                            ? 'bg-emerald-400/20 text-emerald-300'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        Tài liệu Admin
                      </span>
                    )}
                  </div>

                  <div className="text-sm font-extrabold leading-snug">
                    {doc.title}
                  </div>
                  {(doc.scopeSummary || doc.subtitle) && (
                    <p
                      className={`mt-1 text-xs line-clamp-2 leading-relaxed ${
                        active ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {doc.scopeSummary || doc.subtitle}
                    </p>
                  )}

                  <div
                    className={`mt-3 pt-2.5 border-t flex items-center justify-between gap-2 text-[11px] font-semibold ${
                      active
                        ? 'border-slate-800 text-slate-300'
                        : 'border-slate-100 text-slate-600'
                    }`}
                  >
                    {entry.source === 'builtin' ? (
                      <>
                        <span>
                          {entry.doc.questions.length} câu · {doc.durationMinutes} phút
                        </span>
                        <span
                          className={
                            inBankCount === entry.doc.questions.length
                              ? active
                                ? 'text-emerald-300'
                                : 'text-emerald-700'
                              : active
                                ? 'text-amber-300'
                                : 'text-blue-700'
                          }
                        >
                          {inBankCount === entry.doc.questions.length
                            ? 'Đã nạp đủ vào kho'
                            : `${entry.doc.questions.length - inBankCount} câu mới`}
                        </span>
                      </>
                    ) : (
                      <>
                        <span>
                          {entry.doc.hasPdfFile && entry.doc.hasWordFile
                            ? 'Bản gốc PDF & Word'
                            : entry.doc.hasPdfFile
                              ? 'PDF gốc (hỗ trợ xuất Word)'
                              : 'Word gốc (hỗ trợ xuất PDF)'}
                        </span>
                        <span>{doc.schoolYear}</span>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Detail & Format-Preserving Preview */}
        {uploadedDoc && (
          <div className="xl:col-span-8 space-y-4">
            <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
                      Tài liệu Admin tải lên · Giữ nguyên định dạng
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold">
                      {uploadedDoc.kind === 'study_guide'
                        ? 'Đề cương ôn tập'
                        : 'Đề kiểm tra tham khảo'}
                    </span>
                    {uploadedDoc.examPeriods.map((p) => (
                      <span
                        key={p}
                        className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-800 text-[11px] font-bold"
                      >
                        {REFERENCE_PERIOD_LABELS[p]}
                      </span>
                    ))}
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {uploadedDoc.title}
                  </h3>
                  {(uploadedDoc.scopeSummary || uploadedDoc.subtitle) && (
                    <p className="text-xs text-slate-600">
                      {uploadedDoc.scopeSummary || uploadedDoc.subtitle}
                    </p>
                  )}
                  <div className="text-[11px] text-slate-500">
                    Năm học: <strong>{uploadedDoc.schoolYear}</strong> · Thời gian:{' '}
                    <strong>{uploadedDoc.durationMinutes} phút</strong>
                    {uploadedDoc.ownerName && (
                      <>
                        {' '}
                        · Đăng bởi: <strong>{uploadedDoc.ownerName}</strong>
                      </>
                    )}
                  </div>
                </div>

                {isAdmin && (
                  <div className="shrink-0">
                    {pendingDeleteDocId === uploadedDoc.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isDeletingDocId === uploadedDoc.id}
                          onClick={() =>
                            handleDeleteUploadedDoc(uploadedDoc.id, uploadedDoc.title)
                          }
                          className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                        >
                          {isDeletingDocId === uploadedDoc.id
                            ? 'Đang xóa...'
                            : 'Xác nhận xóa'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteDocId(null)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPendingDeleteDocId(uploadedDoc.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa tài liệu</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Direct PDF & Word Download Actions */}
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                <div className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                  <Download className="w-4 h-4 text-blue-700" />
                  <span>Tải về máy (Hỗ trợ cả bản PDF &amp; bản Word .docx)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={exportingAction !== null}
                    onClick={() => handleDownloadUploadedPdf(uploadedDoc)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-extrabold transition cursor-pointer"
                  >
                    {exportingAction === 'uploaded_pdf' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <FileDown className="w-4 h-4" />
                    )}
                    <span>
                      {uploadedDoc.hasPdfFile
                        ? 'Tải bản PDF gốc (Nguyên định dạng)'
                        : 'Tải bản PDF (Từ file gốc)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={exportingAction !== null}
                    onClick={() => handleDownloadUploadedWord(uploadedDoc)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-extrabold transition cursor-pointer"
                  >
                    {exportingAction === 'uploaded_word' ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <FileText className="w-4 h-4" />
                    )}
                    <span>
                      {uploadedDoc.hasWordFile
                        ? 'Tải bản Word (.docx) gốc (Nguyên định dạng)'
                        : 'Tải bản Word (.docx)'}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Web Viewer Preserving Original Formatting */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <BookOpen className="w-4 h-4 text-blue-700" />
                  <span>Xem trực tiếp trên web (Giữ nguyên định dạng)</span>
                </div>

                {(uploadedDoc.hasPdfFile ||
                  uploadedDoc.hasWordFile ||
                  Boolean(sanitizedUploadedWordHtml) ||
                  Boolean(uploadedDoc.plainText)) && (
                  <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setUploadedPreviewMode('pdf')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                        uploadedPreviewMode === 'pdf'
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>
                        {uploadedDoc.hasPdfFile ? 'Xem dạng PDF (Gốc)' : 'Xem dạng PDF'}
                      </span>
                    </button>
                    {(uploadedDoc.hasWordFile ||
                      sanitizedUploadedWordHtml ||
                      uploadedDoc.plainText) && (
                      <button
                        type="button"
                        onClick={() => setUploadedPreviewMode('word')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                          uploadedPreviewMode === 'word'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Xem nội dung Word</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {uploadedPreviewMode === 'pdf' ? (
                uploadedDoc.hasPdfFile ? (
                  <PdfWebPreview
                    title={uploadedDoc.title}
                    pdfBlob={uploadedPdfBlob}
                    isLoading={isLoadingPdfPreview}
                    loadingText="Đang tải và hiển thị từng trang PDF gốc..."
                    errorText={uploadedPdfError}
                    onDownloadPdf={() => handleDownloadUploadedPdf(uploadedDoc)}
                    isDownloading={exportingAction === 'uploaded_pdf'}
                  />
                ) : (
                  <PdfWebPreview
                    title={uploadedDoc.title}
                    pageImages={activeGeneratedPdf?.pageImages}
                    isLoading={isGeneratingPdfPreview}
                    loadingText="Đang dựng bản xem trước PDF chuẩn A4 từ tệp Word..."
                    errorText={pdfPreviewError}
                    onDownloadPdf={() => {
                      if (activeGeneratedPdf) {
                        triggerDirectBlobDownload(
                          activeGeneratedPdf.blob,
                          activeGeneratedPdf.filename
                        );
                      } else {
                        void handleDownloadUploadedPdf(uploadedDoc);
                      }
                    }}
                    isDownloading={exportingAction === 'uploaded_pdf'}
                  />
                )
              ) : sanitizedUploadedWordHtml ? (
                <div className="bg-slate-100 rounded-2xl p-3 sm:p-6 overflow-x-auto">
                  <div
                    className="mx-auto max-w-[780px] bg-white border border-slate-200 shadow-xs rounded-xl p-6 sm:p-10 text-slate-900 text-[15px] leading-relaxed font-serif space-y-3 [&_table]:w-full [&_table]:border-collapse [&_table]:my-3 [&_td]:border [&_td]:border-slate-400 [&_td]:p-2 [&_th]:border [&_th]:border-slate-400 [&_th]:p-2 [&_th]:bg-slate-50 [&_img]:max-w-full [&_img]:h-auto [&_img]:my-3 [&_h1]:text-lg [&_h1]:font-bold [&_h2]:text-base [&_h2]:font-bold [&_h3]:text-sm [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6"
                    dangerouslySetInnerHTML={{ __html: sanitizedUploadedWordHtml }}
                  />
                </div>
              ) : uploadedDoc.plainText ? (
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                  <MathView text={uploadedDoc.plainText} />
                </div>
              ) : (
                <div className="py-10 text-center text-xs text-slate-500">
                  Tệp tài liệu đã sẵn sàng. Bấm tab Xem dạng PDF hoặc nút tải về ở phía trên.
                </div>
              )}
            </div>
          </div>
        )}

        {builtinDoc && (
          <div className="xl:col-span-8 space-y-4">
            {/* Document Overview + Export + Question Bank Controls */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold">
                      {builtinDoc.kind === 'study_guide'
                        ? 'Đề cương ôn tập'
                        : 'Đề thi tham khảo'}
                    </span>
                    {builtinDoc.examPeriods.map((p) => (
                      <span
                        key={p}
                        className="px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold"
                      >
                        {REFERENCE_PERIOD_LABELS[p]}
                      </span>
                    ))}
                    <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-bold">
                      Mã: {builtinDoc.examCode}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-bold">
                      {builtinDoc.durationMinutes} phút · Thang {docStats.maxScore} điểm
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    {builtinDoc.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {builtinDoc.subtitle}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    <strong>Phạm vi:</strong> {builtinDoc.scopeSummary}
                  </p>
                </div>
              </div>

              {/* Breakdown chips */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="text-slate-500">Trắc nghiệm</div>
                  <div className="font-extrabold text-slate-900">
                    {docStats.mcq.length} câu ({builtinDoc.pointsConfig.mcq}đ/câu)
                  </div>
                </div>
                <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="text-slate-500">Đúng / Sai</div>
                  <div className="font-extrabold text-slate-900">
                    {docStats.tf.length} câu ({builtinDoc.pointsConfig.true_false}đ/câu)
                  </div>
                </div>
                <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="text-slate-500">Trả lời ngắn</div>
                  <div className="font-extrabold text-slate-900">
                    {docStats.short.length} câu ({builtinDoc.pointsConfig.short_answer}
                    đ/câu)
                  </div>
                </div>
                <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="text-slate-500">Tự luận</div>
                  <div className="font-extrabold text-slate-900">
                    {docStats.essay.length} câu ({builtinDoc.pointsConfig.essay}đ/câu)
                  </div>
                </div>
              </div>

              {/* Download PDF & Word Action Panel */}
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                    <Download className="w-4 h-4 text-blue-700" />
                    <span>Tải về tài liệu (PDF &amp; Word .docx chỉnh sửa được)</span>
                  </div>
                  {builtinDoc.kind === 'study_guide' && (
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeTheoryInStudyGuideExport}
                        onChange={(e) =>
                          setIncludeTheoryInStudyGuideExport(e.target.checked)
                        }
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>Kèm tóm tắt công thức trọng tâm khi xuất</span>
                    </label>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  <button
                    type="button"
                    disabled={exportingAction !== null}
                    onClick={() => handleExportBuiltin('pdf_student')}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer"
                  >
                    {exportingAction === 'pdf_student' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileDown className="w-3.5 h-3.5" />
                    )}
                    <span>PDF (Bản Học sinh)</span>
                  </button>

                  <button
                    type="button"
                    disabled={exportingAction !== null}
                    onClick={() => handleExportBuiltin('pdf_answer')}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-300 disabled:opacity-60 text-rose-800 text-xs font-bold transition cursor-pointer"
                  >
                    {exportingAction === 'pdf_answer' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileDown className="w-3.5 h-3.5" />
                    )}
                    <span>PDF (Kèm đáp án)</span>
                  </button>

                  <button
                    type="button"
                    disabled={exportingAction !== null}
                    onClick={() => handleExportBuiltin('word_student')}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer"
                  >
                    {exportingAction === 'word_student' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileText className="w-3.5 h-3.5" />
                    )}
                    <span>Word (Bản Học sinh)</span>
                  </button>

                  <button
                    type="button"
                    disabled={exportingAction !== null}
                    onClick={() => handleExportBuiltin('word_answer')}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-300 disabled:opacity-60 text-blue-800 text-xs font-bold transition cursor-pointer"
                  >
                    {exportingAction === 'word_answer' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileText className="w-3.5 h-3.5" />
                    )}
                    <span>Word (Kèm đáp án)</span>
                  </button>
                </div>

                {onPushToOnlineRoom && (
                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={handleCreateOnlineRoom}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <Radio className="w-3.5 h-3.5 text-amber-300" />
                      <span>Tổ chức phòng thi Online từ tài liệu này</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Import into Question Bank Bar */}
              <div className="rounded-2xl bg-indigo-50/60 border border-indigo-200 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-indigo-950 flex items-center gap-1.5">
                      <Database className="w-4 h-4 text-indigo-700" />
                      <span>Thêm vào Ngân hàng câu hỏi của bạn</span>
                    </div>
                    <p className="text-[11px] text-indigo-800 mt-0.5">
                      Đã có <strong>{docStats.alreadyInBankCount}/{docStats.total}</strong>{' '}
                      câu trong kho · Còn <strong>{docStats.newCount} câu mới</strong> có thể
                      nạp (đã chọn {docStats.selectedNewCount} câu).
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={targetChapterOverride}
                      onChange={(e) => setTargetChapterOverride(e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl bg-white border border-indigo-200 text-[11px] font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="original">Giữ nguyên chương gốc từng câu</option>
                      {TOAN_9_CHAPTERS.map((ch) => (
                        <option key={ch.id} value={ch.id}>
                          Gán vào: {ch.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={docStats.newCount === 0}
                    onClick={handleSelectAllNew}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-indigo-200 disabled:opacity-50 text-indigo-900 text-xs font-bold transition cursor-pointer"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>Chọn tất cả câu mới ({docStats.newCount})</span>
                  </button>

                  <button
                    type="button"
                    disabled={docStats.selectedNewCount === 0}
                    onClick={handleClearSelection}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 disabled:opacity-50 text-slate-700 text-xs font-semibold transition cursor-pointer"
                  >
                    <span>Bỏ chọn</span>
                  </button>

                  <button
                    type="button"
                    disabled={isImporting || docStats.selectedNewCount === 0}
                    onClick={() =>
                      handleImportQuestions(
                        builtinDoc.questions.filter((q) =>
                          selectedQuestionIds.has(q.id)
                        )
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer"
                  >
                    {isImporting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    <span>Thêm {docStats.selectedNewCount} câu đã chọn vào kho</span>
                  </button>

                  <button
                    type="button"
                    disabled={isImporting || docStats.newCount === 0}
                    onClick={() => handleImportQuestions(builtinDoc.questions)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer"
                  >
                    {isImporting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>Nạp toàn bộ câu mới ({docStats.newCount})</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Live Document Content Preview */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <BookOpen className="w-4 h-4 text-blue-700" />
                  <span>
                    {builtinPreviewMode === 'pdf'
                      ? 'Xem trước trên web dạng PDF (Chuẩn in A4)'
                      : 'Xem trước nội dung chi tiết'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setBuiltinPreviewMode('detail')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                        builtinPreviewMode === 'detail'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Xem chi tiết</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBuiltinPreviewMode('pdf')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                        builtinPreviewMode === 'pdf'
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>Xem dạng PDF</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAnswers((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer"
                  >
                    {showAnswers ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>
                          {builtinPreviewMode === 'pdf'
                            ? 'Bản Học sinh (Ẩn ĐA)'
                            : 'Ẩn đáp án & lời giải'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>
                          {builtinPreviewMode === 'pdf'
                            ? 'Bản Kèm đáp án'
                            : 'Hiện đáp án & lời giải'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {builtinPreviewMode === 'pdf' ? (
                <PdfWebPreview
                  title={`${builtinDoc.title} (${showAnswers ? 'Kèm đáp án' : 'Bản Học sinh'})`}
                  pageImages={activeGeneratedPdf?.pageImages}
                  isLoading={isGeneratingPdfPreview}
                  loadingText="Đang dựng trang PDF chuẩn A4 với công thức Toán..."
                  errorText={pdfPreviewError}
                  onDownloadPdf={() => {
                    if (activeGeneratedPdf) {
                      triggerDirectBlobDownload(
                        activeGeneratedPdf.blob,
                        activeGeneratedPdf.filename
                      );
                    } else {
                      void handleExportBuiltin(
                        showAnswers ? 'pdf_answer' : 'pdf_student'
                      );
                    }
                  }}
                  isDownloading={
                    exportingAction === 'pdf_answer' || exportingAction === 'pdf_student'
                  }
                />
              ) : (
                <>

              {builtinDoc.theoryItems && builtinDoc.theoryItems.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
                    <span className="px-2.5 py-1 rounded-lg bg-blue-700 text-white text-[11px] font-bold">
                      A
                    </span>
                    <h4 className="text-sm font-extrabold text-slate-900">
                      Tóm tắt kiến thức &amp; Công thức trọng tâm
                    </h4>
                  </div>

                  <div className="space-y-3">
                    {builtinDoc.theoryItems.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5"
                      >
                        <div className="text-xs font-extrabold text-blue-900">
                          {idx + 1}. {item.chapterTitle} — {item.lessonTitle}
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {item.summary}
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {item.keyFormulas.map((f, fIdx) => (
                            <div
                              key={fIdx}
                              className="rounded-xl bg-white border border-slate-200 p-3 space-y-1"
                            >
                              <div className="text-[11px] font-bold text-slate-800">
                                {f.name}
                              </div>
                              <div className="overflow-x-auto text-sm text-slate-950">
                                <MathView math={f.formula} block />
                              </div>
                              {f.note && (
                                <div className="text-[11px] text-slate-500">
                                  <MathView text={f.note} />
                                </div>
                              )}
                            </div>
                          ))}
                        </div>

                        {item.keyPoints && item.keyPoints.length > 0 && (
                          <ul className="space-y-1 text-xs text-slate-700 pl-4 list-disc">
                            {item.keyPoints.map((kp, kIdx) => (
                              <li key={kIdx}>
                                <MathView text={kp} />
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {builtinDoc.sgkExercises && builtinDoc.sgkExercises.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-white text-[11px] font-bold">
                      B
                    </span>
                    <h4 className="text-sm font-extrabold text-slate-900">
                      Ví dụ &amp; Bài tập mẫu trọng tâm
                    </h4>
                  </div>
                  <div className="space-y-2.5">
                    {builtinDoc.sgkExercises.map((ex, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-slate-200 p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-extrabold text-slate-900">
                            {ex.number} · {ex.lessonTitle}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                              DIFFICULTY_STYLE[ex.difficulty] ||
                              'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {DIFFICULTY_LABEL[ex.difficulty] || ex.difficulty}
                          </span>
                        </div>
                        <div className="text-sm text-slate-900">
                          <MathView text={ex.question} />
                        </div>
                        {showAnswers && (
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                            <div className="font-bold text-slate-900 mb-1">
                              Lời giải tham khảo:
                            </div>
                            <MathView text={ex.solution} />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {renderQuestionSection(
                'Trắc nghiệm nhiều lựa chọn',
                'Phần I',
                docStats.mcq,
                1
              )}
              {renderQuestionSection(
                'Trắc nghiệm Đúng / Sai',
                'Phần II',
                docStats.tf,
                docStats.mcq.length + 1
              )}
              {renderQuestionSection(
                'Trả lời ngắn',
                'Phần III',
                docStats.short,
                docStats.mcq.length + docStats.tf.length + 1
              )}
              {renderQuestionSection(
                'Tự luận',
                'Phần IV',
                docStats.essay,
                docStats.mcq.length + docStats.tf.length + docStats.short.length + 1
              )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
