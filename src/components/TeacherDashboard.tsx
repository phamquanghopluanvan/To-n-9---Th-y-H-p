import {Answer749,Stem749,type Q749,type Task749} from './Practice749';
import {SlipView747,download747,type Slip747} from './ReturnSlip747';
import { MathView } from './MathView';
import { TOAN_9_CHAPTERS } from '../data/toan9Curriculum';
import type { Question } from '../types/math';
import type { Item745 } from '../services/onlineExamService';
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { ExamConfig, ExamSubmission, GameScoreRecord, MixedExamRoomDraft, StudentInfo } from '../types/math';
import { StorageService } from '../services/storageService';
import { exportExamResultToPdf } from '../services/pdfExportService';
import { exportExamResultToWord } from '../services/wordExportService';
import { QuestionImporterPanel } from './QuestionImporterPanel';
import { TeacherManagementPanel } from './TeacherManagementPanel';
import { ClassroomManagementPanel } from './ClassroomManagementPanel';
import { StudyGuideView } from './StudyGuideView';
import { ExamGeneratorModal } from './ExamGeneratorModal';
import { OnlineExamTeacherPanel } from './OnlineExamTeacherPanel';
import { StudyGuideExamMixerPanel } from './StudyGuideExamMixerPanel';
import { ReferenceLibraryPanel } from './ReferenceLibraryPanel';
import { REFERENCE_LIBRARY_DOCS } from '../data/referenceLibraryData';
import { useQuestionBank } from '../services/questionBankStore';
import { SYSTEM_BRAND_NAME, getDocumentHeaderLines } from '../utils/branding';
import {
  buildConsolidatedStudentReport,
  exportConsolidatedReportToCSV,
  exportConsolidatedReportToExcel,
} from '../services/classroomService';
import {
  CloudExamRecord,
  normalizeClassName,
  parseClassList,
  useAuth,
} from '../contexts/AuthContext';
import { useDraftGuard } from '../contexts/DraftGuardContext';
import {
  ShieldCheck,
  ShieldAlert,
  Download,
  Trash2,
  Eye,
  Search,
  Filter,
  Users,
  Award,
  GraduationCap,
  CheckCircle,
  X,
  Loader2,
  FileText,
  BarChart3,
  Database,
  UserCog,
  UserCheck,
  Building2,
  MapPin,
  Briefcase,
  Save,
  RefreshCw,
  School,
  Plus,
  Check,
  Cloud,
  AlertCircle,
  ClipboardList,
  PenTool,
  ArrowLeft,
  Radio,
  Shuffle,
  Gamepad2,
  FileSpreadsheet,
  BookMarked,
  KeyRound,
  EyeOff,
} from 'lucide-react';

export type TeacherToolTab =
  | 'overview'
  | 'stats'
  | 'classes'
  | 'study_guide'
  | 'exam_builder'
  | 'study_guide_mixer'
  | 'reference_library'
  | 'online_rooms'
  | 'question_bank'
  | 'profile'
  | 'teachers';

interface TeacherDashboardProps {
  submissions: ExamSubmission[];
  onRefreshSubmissions: () => void;
  studentInfo: StudentInfo;
  onStartExam: (config: ExamConfig) => void;
  onOpenStudentModal: () => void;
  onExitWorkspace?: () => void;
  initialTool?: TeacherToolTab;
}

interface UnifiedSubmission extends ExamSubmission {
  source: 'cloud' | 'local' | 'both';
  cloudDocId?: string;
  localId?: string;
}

function cloudRecordToExamSubmission(rec: CloudExamRecord): ExamSubmission {
  return {
    id: rec.id,
    studentName: rec.studentName,
    studentClass: rec.studentClass,
    studentId: rec.studentId,
    examCode: rec.examCode,
    examTitle: rec.examTitle,
    chapterFilterName: rec.chapterFilterName,
    submittedAt: rec.submittedAt,
    durationSeconds: rec.durationSeconds,
    maxScore: rec.maxScore,
    totalScore: rec.totalScore,
    mcqScore: rec.mcqScore,
    tfScore: rec.tfScore,
    shortScore: rec.shortScore,
    essayScore: rec.essayScore,
    correctCount: rec.correctCount,
    wrongCount: rec.wrongCount,
    violationCount: rec.violationCount,
    violationLogs: [],
    status: rec.status,
    answers: {},
    questionsSnapshot: [],
    teacherBranding: rec.teacherName
      ? {
          displayName: rec.teacherName,
          schoolName: rec.schoolName || '',
          department: rec.department || '',
          address: rec.teacherAddress || '',
          isPersonalized: rec.teacherName !== SYSTEM_BRAND_NAME,
        }
      : undefined,
  };
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  submissions,
  onRefreshSubmissions,
  studentInfo,
  onStartExam,
  onOpenStudentModal,
  onExitWorkspace,
  initialTool = 'overview',
}) => {
  const {
    user,
    teacherSession,
    isAdmin,
    isTeacher,
    canAccessTeacherTools,
    managedClasses,
    classrooms,
    classStudents, activeTeacherId, cloudSyncStatus,
    myTeacherProfile,
    fetchCloudSubmissions,
    subscribeCloudSubmissions,
    fetchLeaderboard,
    subscribeLeaderboard,
    deleteCloudSubmission,
    updateMyManagedClasses,
    updateMyTeacherProfile,
    changeMyTeacherPassword,
    getActiveBranding,
    flushPendingCloudSync,
  } = useAuth();
  const { allQuestions } = useQuestionBank();
  const { guardNavigation } = useDraftGuard();

  // Unified Teacher Workspace tool switcher
  const [activeTool, setActiveTool] = useState<TeacherToolTab>(initialTool);
  const [draftRoomExamConfig, setDraftRoomExamConfig] = useState<ExamConfig | null>(null);
  const [draftMixedRoom, setDraftMixedRoom] = useState<MixedExamRoomDraft | null>(null);

  const handleSelectTool = (tool: TeacherToolTab) => {
    if (tool === activeTool) return;
    guardNavigation(() => setActiveTool(tool));
  };

  useEffect(() => {
    setActiveTool(initialTool);
  }, [initialTool]);

  // Personal teacher branding profile form state
  const [profileDisplayName, setProfileDisplayName] = useState('');
  const [profileSchoolName, setProfileSchoolName] = useState('');
  const [profileDepartment, setProfileDepartment] = useState('');
  const [profileAddress, setProfileAddress] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Teacher self-service password change state
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showChangePwFields, setShowChangePwFields] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (myTeacherProfile) {
      setProfileDisplayName(myTeacherProfile.displayName || '');
      setProfileSchoolName(myTeacherProfile.schoolName || '');
      setProfileDepartment(myTeacherProfile.department || '');
      setProfileAddress(myTeacherProfile.address || '');
    } else if (teacherSession) {
      setProfileDisplayName(teacherSession.displayName || '');
    } else if (user) {
      setProfileDisplayName(user.displayName || '');
    }
  }, [myTeacherProfile, teacherSession, user]);

  // Cloud submissions & Math Arena scores state
  const [cloudSubmissions, setCloudSubmissions] = useState<CloudExamRecord[]>([]);
  const [arenaScores, setArenaScores] = useState<GameScoreRecord[]>([]);
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);

  // Teacher managed classes editor state
  const [isEditingMyClasses, setIsEditingMyClasses] = useState(false);
  const [myClassesDraft, setMyClassesDraft] = useState('');
  const [isSavingClasses, setIsSavingClasses] = useState(false);
  const [classFeedback, setClassFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Filters & inspector state
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDetailSubmission, setSelectedDetailSubmission] =
    useState<UnifiedSubmission | null>(null);
  const [exportingDetailFormat, setExportingDetailFormat] = useState<'none' | 'pdf' | 'word'>(
    'none'
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Ensure non-admin cannot stay on teachers management tool
  useEffect(() => {
    if (!isAdmin && activeTool === 'teachers') {
      setActiveTool('stats');
    }
  }, [isAdmin, activeTool]);

  const loadCloudSubmissions = useCallback(async () => {
    if (!canAccessTeacherTools || (!user && !teacherSession)) return;
    setIsLoadingCloud(true);
    setCloudError(null);
    try {
      await flushPendingCloudSync().catch(() => {});
      onRefreshSubmissions();
      const [records, scores] = await Promise.all([
        fetchCloudSubmissions(),
        fetchLeaderboard().catch(() => [] as GameScoreRecord[]),
      ]);
      setCloudSubmissions(records);
      setArenaScores(scores);
    } catch (err) {
      console.error('Failed to fetch cloud exam submissions:', err);
      setCloudError('Không thể tải bảng điểm từ đám mây lúc này. Vui lòng thử làm mới lại.');
    } finally {
      setIsLoadingCloud(false);
    }
  }, [
    user,
    teacherSession,
    canAccessTeacherTools,
    flushPendingCloudSync,
    onRefreshSubmissions,
    fetchCloudSubmissions,
    fetchLeaderboard,
  ]);

  useEffect(() => {
    if (!canAccessTeacherTools || (!user && !teacherSession)) return;
    setIsLoadingCloud(true);
    setCloudError(null);

    const unsubSubs = subscribeCloudSubmissions(
      (records) => {
        setCloudSubmissions(records);
        setIsLoadingCloud(false);
      },
      (err) => {
        console.error('Live cloud exam submissions listener warning:', err);
        setCloudError('Không thể đồng bộ bảng điểm trực tiếp từ Cloud lúc này.');
        setIsLoadingCloud(false);
      }
    );

    const unsubScores = subscribeLeaderboard(
      (scores) => {
        setArenaScores(scores);
      },
      () => {
        // Fallback already handled inside subscribeLeaderboard
      }
    );

    return () => {
      unsubSubs();
      unsubScores();
    };
  }, [user, teacherSession, canAccessTeacherTools, subscribeCloudSubmissions, subscribeLeaderboard]);

  // Merge cloud submissions & local submissions respecting RBAC scope
  const mergedSubmissions = useMemo<UnifiedSubmission[]>(() => {
    const map = new Map<string, UnifiedSubmission>();
    const managedSet = new Set(managedClasses.map(normalizeClassName));

    cloudSubmissions.forEach((rec) => {
      const base = cloudRecordToExamSubmission(rec);
      const normKey = rec.id.startsWith('sub_') ? rec.id.slice(4) : rec.id;
      map.set(normKey, {
        ...base,
        source: 'cloud',
        cloudDocId: rec.id,
      });
    });

    submissions.forEach((localSub) => {
      const normCls = normalizeClassName(localSub.studentClass || '');
      if (!isAdmin && (!normCls || !managedSet.has(normCls))) {
        return;
      }
      const existing = map.get(localSub.id);
      if (existing) {
        map.set(localSub.id, {
          ...localSub,
          source: 'both',
          cloudDocId: existing.cloudDocId,
          localId: localSub.id,
        });
      } else {
        map.set(localSub.id, {
          ...localSub,
          source: 'local',
          localId: localSub.id,
        });
      }
    });

    const list = Array.from(map.values());
    list.sort((a, b) => {
      const ta = Date.parse(String(a.submittedAt || '')) || 0;
      const tb = Date.parse(String(b.submittedAt || '')) || 0;
      if (tb !== ta) return tb - ta;
      return String(b.submittedAt || '').localeCompare(String(a.submittedAt || ''));
    });
    return list;
  }, [cloudSubmissions, submissions, isAdmin, managedClasses]);

  const presetClassNames = useMemo(
    () => classrooms.map((c) => c.className),
    [classrooms]
  );

  // Distinct classes for filtering (includes default 9A/9B, custom classes, and classes with records)
  const distinctClasses = useMemo(() => {
    const set = new Set<string>();
    if (!isAdmin) {
      managedClasses.forEach((cls) => set.add(cls));
    } else {
      classrooms.forEach((c) => set.add(c.className));
    }
    mergedSubmissions.forEach((s) => {
      if (s.studentClass) set.add(normalizeClassName(s.studentClass) || s.studentClass);
    });
    if (isAdmin) {
      arenaScores.forEach((g) => {
        if (g.className) set.add(normalizeClassName(g.className) || g.className);
      });
    }
    return Array.from(new Set(Array.from(set).map(normalizeClassName).filter(Boolean))).sort();
  }, [mergedSubmissions, arenaScores, classrooms, isAdmin, managedClasses]);

  const consolidatedReportRows = useMemo(() => {
    const allowedSet = isAdmin
      ? null
      : new Set(managedClasses.map(normalizeClassName).filter(Boolean));
    return buildConsolidatedStudentReport({
      roster: classStudents,
      submissions: mergedSubmissions,
      gameScores: arenaScores,
      classFilter: selectedClass,
      allowedClasses: allowedSet,
      searchQuery,
    });
  }, [classStudents, mergedSubmissions, arenaScores, selectedClass, isAdmin, managedClasses, searchQuery]);

  // Filtered submissions
  const filteredSubmissions = useMemo(() => {
    return mergedSubmissions.filter((s) => {
      const normCls = normalizeClassName(s.studentClass || '') || s.studentClass;
      const matchClass = selectedClass === 'all' || normCls === selectedClass;
      const q = searchQuery.toLowerCase().trim();
      if (!q) return matchClass;

      const matchSearch =
        s.studentName.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        s.examCode.toLowerCase().includes(q) ||
        s.examTitle.toLowerCase().includes(q);

      return matchClass && matchSearch;
    });
  }, [mergedSubmissions, selectedClass, searchQuery]);

  // Summary Metrics
  const metrics = useMemo(() => {
    const total = filteredSubmissions.length;
    if (total === 0) {
      return { total: 0, avgScore: '0.00', passRate: 0, highRate: 0, totalViolations: 0 };
    }

    const marks = filteredSubmissions.map(score71).filter((x): x is number => x !== null);
    const sumScore = marks.reduce((acc, value) => acc + value, 0);
    const passCount = marks.filter(x => x >= 5).length;
    const highCount = marks.filter(x => x >= 8).length;
    const totalViolations = filteredSubmissions.reduce((acc, curr) => acc + curr.violationCount, 0);

    return {
      total,
      avgScore: marks.length ? (sumScore / marks.length).toFixed(2) : '—',
      passRate: Math.round((passCount / (marks.length || 1)) * 100),
      highRate: Math.round((highCount / (marks.length || 1)) * 100),
      totalViolations,
    };
  }, [filteredSubmissions]);

  const handleDeleteRow = async (row: UnifiedSubmission) => {
    setDeletingId(row.id);
    try {
      if (row.cloudDocId) {
        await deleteCloudSubmission(row.cloudDocId);
        setCloudSubmissions((prev) => prev.filter((c) => c.id !== row.cloudDocId));
      }
      if (row.localId) {
        StorageService.deleteSubmission(row.localId);
        onRefreshSubmissions();
      }
      setConfirmDeleteId(null);
      if (selectedDetailSubmission?.id === row.id) {
        setSelectedDetailSubmission(null);
      }
    } catch (err) {
      console.error('Delete submission error:', err);
      setCloudError('Không thể xóa bản ghi điểm này. Vui lòng thử lại.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportExcelReport = () => {
    const classLabel = selectedClass === 'all' ? 'ToanTruong' : `Lop_${selectedClass}`;
    exportConsolidatedReportToExcel({
      rows: consolidatedReportRows,
      classLabel,
      teacherName:
        myTeacherProfile?.displayName ||
        teacherSession?.displayName ||
        user?.displayName ||
        SYSTEM_BRAND_NAME,
    });
  };

  const handleExportCSV = () => {
    if (consolidatedReportRows.length > 0) {
      const classLabel = selectedClass === 'all' ? 'ToanTruong' : `Lop_${selectedClass}`;
      exportConsolidatedReportToCSV({
        rows: consolidatedReportRows,
        classLabel,
      });
      return;
    }
    StorageService.exportToCSV(filteredSubmissions);
  };

  const handleOpenEditMyClasses = () => {
    setMyClassesDraft(managedClasses.join(', '));
    setClassFeedback(null);
    setIsEditingMyClasses(true);
  };

  const toggleMyPresetClass = (cls: string) => {
    const curr = parseClassList(myClassesDraft);
    const next = curr.includes(cls) ? curr.filter((c) => c !== cls) : [...curr, cls];
    setMyClassesDraft(next.join(', '));
  };

  const handleSaveMyClasses = async () => {
    setIsSavingClasses(true);
    setClassFeedback(null);
    try {
      const parsed = parseClassList(myClassesDraft);
      await updateMyManagedClasses(parsed);
      setIsEditingMyClasses(false);
      setClassFeedback({
        type: 'success',
        text:
          parsed.length > 0
            ? `Đã lưu danh sách lớp phụ trách: ${parsed.join(', ')}. Các bài thi mới của học sinh những lớp này sẽ tự động đồng bộ vào bảng điểm của bạn.`
            : 'Đã cập nhật danh sách lớp phụ trách (hiện chưa chọn lớp nào).',
      });
      await loadCloudSubmissions();
    } catch (err) {
      setClassFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể cập nhật danh sách lớp phụ trách.',
      });
    } finally {
      setIsSavingClasses(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);
    if (!profileDisplayName.trim()) {
      setProfileFeedback({
        type: 'error',
        text: 'Vui lòng nhập Tên hiển thị (ví dụ: Thầy Nguyễn Văn A hoặc Cô Trần Thị B).',
      });
      return;
    }
    setIsSavingProfile(true);
    try {
      await updateMyTeacherProfile({
        displayName: profileDisplayName.trim(),
        schoolName: profileSchoolName.trim(),
        department: profileDepartment.trim(),
        address: profileAddress.trim(),
      });
      setProfileFeedback({
        type: 'success',
        text: 'Đã lưu thông tin cá nhân lên Firebase Firestore. Tên và đơn vị của bạn đã được đồng bộ tự động cho đề cương, đề kiểm tra, tiêu đề trang, chân trang và các lớp bạn phụ trách.',
      });
    } catch (err) {
      setProfileFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể lưu thông tin cá nhân lúc này.',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);
    if (!currentPasswordInput.trim()) {
      setPasswordFeedback({ type: 'error', text: 'Vui lòng nhập mật khẩu hiện tại.' });
      return;
    }
    if (newPasswordInput.trim().length < 4) {
      setPasswordFeedback({
        type: 'error',
        text: 'Mật khẩu mới phải có ít nhất 4 ký tự.',
      });
      return;
    }
    if (newPasswordInput.trim() !== confirmPasswordInput.trim()) {
      setPasswordFeedback({
        type: 'error',
        text: 'Mật khẩu mới và xác nhận mật khẩu không khớp.',
      });
      return;
    }
    setIsChangingPassword(true);
    try {
      await changeMyTeacherPassword(currentPasswordInput, newPasswordInput);
      setCurrentPasswordInput('');
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      setPasswordFeedback({
        type: 'success',
        text: 'Đã đổi mật khẩu đăng nhập Giáo viên thành công! Từ lần sau bạn hãy đăng nhập bằng mật khẩu mới.',
      });
    } catch (err) {
      setPasswordFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể đổi mật khẩu lúc này.',
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  if (!canAccessTeacherTools) {
    return null;
  }

  const profilePreviewLines = getDocumentHeaderLines({
    displayName:
      profileDisplayName.trim() ||
      teacherSession?.displayName ||
      user?.displayName ||
      'Giáo viên Toán 9',
    schoolName: profileSchoolName.trim(),
    department: profileDepartment.trim(),
    address: profileAddress.trim(),
    isPersonalized: true,
  });

  const allWorkspaceTools: Array<{
    id: TeacherToolTab;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    countLabel?: string;
    adminOnly?: boolean;
  }> = [
    {
      id: 'overview',
      label: 'Tổng quan',
      description: 'Theo dõi bài nộp và điểm',
      icon: ClipboardList,
    },
    {
      id: 'stats',
      label: 'Quản lý điểm',
      description: isAdmin ? 'Báo cáo Kiểm tra & Trò chơi' : 'Bảng điểm lớp phụ trách',
      icon: BarChart3,
      countLabel: `${mergedSubmissions.length}`,
    },
    {
      id: 'classes',
      label: 'Quản lý Lớp & HS',
      description: 'Tạo lớp, nhập HS & mật khẩu',
      icon: School,
      countLabel: `${classrooms.length}`,
    },
    {
      id: 'study_guide',
      label: 'Tạo đề cương',
      description: 'Xuất đề cương PDF & Word',
      icon: ClipboardList,
    },
    {
      id: 'exam_builder',
      label: 'Tạo đề kiểm tra',
      description: 'Từ ngân hàng câu hỏi',
      icon: PenTool,
    },
    {
      id: 'study_guide_mixer',
      label: 'Trộn đề Đề cương',
      description: 'Tải file & trộn nhiều mã',
      icon: Shuffle,
    },
    {
      id: 'reference_library',
      label: 'Đề cương & Đề tham khảo',
      description: 'Tải PDF/Word & nạp vào kho',
      icon: BookMarked,
      countLabel: `${REFERENCE_LIBRARY_DOCS.length}`,
    },
    {
      id: 'online_rooms',
      label: 'Tổ chức thi Online',
      description: 'Phòng thi có mã & live',
      icon: Radio,
    },
    {
      id: 'question_bank',
      label: 'Ngân hàng câu hỏi',
      description: 'Nhập file & quản lý kho',
      icon: Database,
      countLabel: allQuestions.length.toLocaleString('vi-VN'),
    },
    {
      id: 'profile',
      label: 'Hồ sơ & Đổi mật khẩu',
      description: 'Thông tin & mật khẩu',
      icon: UserCheck,
    },
    {
      id: 'teachers',
      label: 'Quản lý Giáo viên',
      description: 'Tạo User & reset MK',
      icon: UserCog,
      adminOnly: true,
    },
  ];

  const workspaceTools = allWorkspaceTools.filter((t) => !t.adminOnly || isAdmin);

  return (
    <div className="space-y-6">
      {/* Dedicated Teacher Workspace Top Banner */}
      <div className="bg-slate-950 rounded-2xl p-5 sm:p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-300">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{isAdmin ? 'Quản trị viên (Admin)' : 'Giáo viên đã xác thực'}</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-slate-300 font-normal">
              {teacherSession ? `User: ${teacherSession.username}` : user?.email}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Không Gian Giáo Viên
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            {isAdmin
              ? 'Toàn quyền tạo đề cương, tạo đề kiểm tra, quản lý ngân hàng câu hỏi & nhập đề từ file, theo dõi bảng điểm toàn trường và phân quyền đồng nghiệp.'
              : 'Dùng chung ngân hàng câu hỏi Toán 9, tạo đề cương & đề kiểm tra, nhập câu hỏi từ tệp đề thi và quản lý riêng bảng điểm các lớp phụ trách.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onExitWorkspace && (
            <button
              type="button"
              onClick={onExitWorkspace}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Về trang Học tập</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile / Tablet Tool Navigation Bar */}
      <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-1">
        {workspaceTools.map((tool) => {
          const Icon = tool.icon;
          const active = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => handleSelectTool(tool.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tool.label}</span>
              {tool.countLabel && (
                <span
                  className={`text-[11px] tabular-nums ${
                    active ? 'text-slate-300' : 'text-slate-400'
                  }`}
                >
                  ({tool.countLabel})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main 2-Column LMS Teacher Workspace */}
      <div className="flex items-start gap-6">
        {/* Desktop Sidebar Navigation */}
        <aside className="hidden lg:block w-60 shrink-0 sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 p-2.5 space-y-1 shadow-xs">
            <div className="px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              Công cụ nghiệp vụ
            </div>

            {workspaceTools.map((tool) => {
              const Icon = tool.icon;
              const active = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => handleSelectTool(tool.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{tool.label}</div>
                      <div
                        className={`text-[10px] truncate ${
                          active ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {tool.description}
                      </div>
                    </div>
                  </div>
                  {tool.countLabel && (
                    <span
                      className={`text-[11px] font-bold tabular-nums shrink-0 ${
                        active ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      {tool.countLabel}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Tool Stage */}
        <div className="flex-1 min-w-0 space-y-5">
          {activeTool === 'overview' && (
            <TeacherOverview71 rows={mergedSubmissions}
              classes={distinctClasses}
              scope={selectedClass} setScope={setSelectedClass}
              open={tool => { if (tool === 'stats') setSearchQuery(''); handleSelectTool(tool); }}
              inspect={setSelectedDetailSubmission} busy={isLoadingCloud} error={cloudError}
              reload={loadCloudSubmissions} />
          )}
          {activeTool === 'study_guide' && (
            <StudyGuideView
              onPushToOnlineRoom={(draft) => {
                setDraftRoomExamConfig(null);
                setDraftMixedRoom(draft);
                setActiveTool('online_rooms');
              }}
            />
          )}

          {activeTool === 'exam_builder' && (
            <ExamGeneratorModal
              studentInfo={studentInfo}
              onStartExam={onStartExam}
              onOpenStudentModal={onOpenStudentModal}
              onCreateOnlineRoom={(cfg) => {
                setDraftMixedRoom(null);
                setDraftRoomExamConfig(cfg);
                setActiveTool('online_rooms');
              }}
              mode="teacher"
            />
          )}

          {activeTool === 'study_guide_mixer' && (
            <StudyGuideExamMixerPanel
              onPushToOnlineRoom={(draft) => {
                setDraftRoomExamConfig(null);
                setDraftMixedRoom(draft);
                setActiveTool('online_rooms');
              }}
            />
          )}

          {activeTool === 'reference_library' && (
            <ReferenceLibraryPanel
              onPushToOnlineRoom={(draft) => {
                setDraftRoomExamConfig(null);
                setDraftMixedRoom(draft);
                setActiveTool('online_rooms');
              }}
            />
          )}

          {activeTool === 'online_rooms' && (
            <OnlineExamTeacherPanel
              draftExamConfig={draftRoomExamConfig}
              onClearDraftConfig={() => setDraftRoomExamConfig(null)}
              draftMixedRoom={draftMixedRoom}
              onClearDraftMixedRoom={() => setDraftMixedRoom(null)}
              onGoToExamBuilder={() => setActiveTool('exam_builder')}
            />
          )}

          {activeTool === 'question_bank' && <QuestionImporterPanel />}

          {activeTool === 'profile' && (
            <div className="space-y-5">
              <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-7 space-y-5">
                <div className="border-b border-slate-100 pb-4">
                  <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-blue-700" />
                    <span>Cài đặt thông tin cá nhân &amp; Thương hiệu giảng dạy</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Thông tin này được lưu trên Firebase Firestore và tự động hiển thị trên Đề cương,
                    Đề kiểm tra, Phiếu kết quả (PDF &amp; Word), Tiêu đề trang và Chân trang khi bạn
                    đăng nhập hoặc khi học sinh thuộc lớp bạn phụ trách làm bài.
                  </p>
                </div>

                {profileFeedback && (
                  <div
                    className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
                      profileFeedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="leading-relaxed font-medium">{profileFeedback.text}</span>
                  </div>
                )}

                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Tên hiển thị (VD: Thầy/Cô...) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={profileDisplayName}
                        onChange={(e) => setProfileDisplayName(e.target.value)}
                        placeholder="Ví dụ: Thầy Nguyễn Văn A / Cô Trần Thị B"
                        className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900 font-semibold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Đơn vị / Trường
                      </label>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={profileSchoolName}
                          onChange={(e) => setProfileSchoolName(e.target.value)}
                          placeholder="Ví dụ: Trường THCS Nguyễn Du"
                          className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Tổ chuyên môn
                      </label>
                      <div className="relative">
                        <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={profileDepartment}
                          onChange={(e) => setProfileDepartment(e.target.value)}
                          placeholder="Ví dụ: Tổ Toán - Tin"
                          className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Địa chỉ / Địa phương
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={profileAddress}
                          onChange={(e) => setProfileAddress(e.target.value)}
                          placeholder="Ví dụ: Quận 1, TP. Hồ Chí Minh"
                          className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Live Document Header & Footer Preview */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Xem trước hiển thị trên Đề thi, Đề cương &amp; Chân trang
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-1 text-xs">
                      <div className="text-[11px] font-semibold text-slate-500 uppercase">
                        {profilePreviewLines.topAgencyLine}
                      </div>
                      <div className="font-bold text-slate-900 uppercase">
                        {profilePreviewLines.schoolLine}
                      </div>
                      <div className="text-slate-600 italic">{profilePreviewLines.teacherLine}</div>
                      <div className="pt-2 mt-2 border-t border-slate-100 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
                        <span>{profilePreviewLines.footerAuthor}</span>
                        <span>Toán 9 · GDPT 2018</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isSavingProfile}
                      className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-bold text-xs shadow-sm transition inline-flex items-center gap-2 cursor-pointer"
                    >
                      {isSavingProfile ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Đang lưu hồ sơ...</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          <span>Lưu thông tin cá nhân</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>

              {/* Teacher Self-Service Password Change Card */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-7 space-y-4">
                <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                      <KeyRound className="w-5 h-5 text-indigo-700" />
                      <span>Đổi mật khẩu đăng nhập Giáo viên</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      {teacherSession
                        ? `Đang đăng nhập với User: @${teacherSession.username}. Nếu quên mật khẩu hiện tại, vui lòng liên hệ Quản trị viên (Admin) để được cấp lại.`
                        : 'Quản trị viên đăng nhập bằng tài khoản Google. Giáo viên sử dụng tài khoản User/Mật khẩu có thể tự đổi mật khẩu tại mục này.'}
                    </p>
                  </div>
                </div>

                {teacherSession ? (
                  <form onSubmit={handleChangeOwnPassword} className="space-y-4">
                    {passwordFeedback && (
                      <div
                        className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
                          passwordFeedback.type === 'success'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-rose-50 border-rose-200 text-rose-800'
                        }`}
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span className="leading-relaxed font-medium">{passwordFeedback.text}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Mật khẩu hiện tại *
                        </label>
                        <input
                          type={showChangePwFields ? 'text' : 'password'}
                          required
                          value={currentPasswordInput}
                          onChange={(e) => setCurrentPasswordInput(e.target.value)}
                          placeholder="Nhập mật khẩu đang dùng"
                          className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Mật khẩu mới *
                        </label>
                        <input
                          type={showChangePwFields ? 'text' : 'password'}
                          required
                          value={newPasswordInput}
                          onChange={(e) => setNewPasswordInput(e.target.value)}
                          placeholder="Tối thiểu 4 ký tự"
                          className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Xác nhận mật khẩu mới *
                        </label>
                        <input
                          type={showChangePwFields ? 'text' : 'password'}
                          required
                          value={confirmPasswordInput}
                          onChange={(e) => setConfirmPasswordInput(e.target.value)}
                          placeholder="Nhập lại mật khẩu mới"
                          className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setShowChangePwFields((p) => !p)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        {showChangePwFields ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Ẩn mật khẩu</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>Hiện mật khẩu</span>
                          </>
                        )}
                      </button>

                      <button
                        type="submit"
                        disabled={isChangingPassword}
                        className="px-5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-60 text-white font-bold text-xs shadow-sm transition inline-flex items-center gap-2 cursor-pointer"
                      >
                        {isChangingPassword ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Đang cập nhật mật khẩu...</span>
                          </>
                        ) : (
                          <>
                            <KeyRound className="w-4 h-4" />
                            <span>Cập nhật mật khẩu mới</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
                    Bạn đang sử dụng tài khoản Quản trị viên (Google). Để tạo tài khoản hoặc cấp lại
                    mật khẩu cho giáo viên khác, vui lòng mở mục <strong>Quản lý Giáo viên</strong>.
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTool === 'teachers' && isAdmin && <TeacherManagementPanel />}

          {activeTool === 'classes' && <ClassroomManagementPanel submissions={mergedSubmissions} initialClass={selectedClass}
            syncWarning={isLoadingCloud?'Đang cập nhật bài nộp.':cloudError || undefined} />}

          {activeTool === 'stats' && (
            <div className="space-y-5">
              <Teacher710 local={!!teacherSession||!user||activeTeacherId!==user.uid} email={user?.email||user?.displayName||'Google'}/>
              <Grade744 key={activeTeacherId||'none'} owner={activeTeacherId||''} initial={selectedClass}
                students={classStudents.filter(s=>isAdmin||managedClasses.some(c=>normalizeClassName(c)===normalizeClassName(s.className)))}
                synced={cloudSyncStatus.studentsSynced} bank749={allQuestions} load={cloud744} read745={(code,id)=>cloud745(code,allQuestions,id)}/>
              {/* Gradebook Action Strip */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    {isAdmin ? 'Bảng điểm & Giám sát toàn trường' : 'Bảng điểm các lớp phụ trách'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Đồng bộ bài nộp học sinh từ Firebase Cloud và bộ nhớ thiết bị, xuất báo cáo Excel/CSV.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={loadCloudSubmissions}
                    disabled={isLoadingCloud}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded-xl transition cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingCloud ? 'animate-spin' : ''}`} />
                    <span>Đồng bộ điểm</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportExcelReport}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Xuất bảng điểm Excel (.xls)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCSV}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-xs rounded-xl transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Xuất CSV</span>
                  </button>
                </div>
              </div>

              {/* Managed Classes Assignment Panel (for Teachers) */}
              {isTeacher && (
                <div className="bg-white rounded-2xl border border-blue-200/90 p-4 sm:p-5 shadow-xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                        <School className="w-4 h-4 text-blue-600" />
                        <span>Các lớp bạn đang phụ trách</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Bảng điểm bên dưới chỉ hiển thị bài nộp của học sinh thuộc các lớp bạn phụ trách.
                      </p>
                    </div>

                    {!isEditingMyClasses && (
                      <button
                        type="button"
                        onClick={handleOpenEditMyClasses}
                        className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Cập nhật lớp phụ trách</span>
                      </button>
                    )}
                  </div>

                  {!isEditingMyClasses ? (
                    <div className="flex flex-wrap items-center gap-2">
                      {managedClasses.length > 0 ? (
                        <div className="text-xs font-bold text-blue-800">
                          {managedClasses.map((cls) => `Lớp ${cls}`).join(' · ')}
                        </div>
                      ) : (
                        <span className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl font-medium">
                          Bạn chưa chọn lớp phụ trách. Bấm &ldquo;Cập nhật lớp phụ trách&rdquo; để thêm lớp (ví dụ: 9A1, 9A2).
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3 pt-2 border-t border-slate-100">
                      <div className="flex flex-wrap gap-1.5">
                        {presetClassNames.map((cls) => {
                          const active = parseClassList(myClassesDraft).includes(cls);
                          return (
                            <button
                              key={cls}
                              type="button"
                              onClick={() => toggleMyPresetClass(cls)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                                active
                                  ? 'bg-blue-700 text-white border-blue-700'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {cls}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <input
                          type="text"
                          value={myClassesDraft}
                          onChange={(e) => setMyClassesDraft(e.target.value)}
                          placeholder="Nhập tên các lớp cách nhau bằng dấu phẩy, ví dụ: 9A1, 9A2, 9B1"
                          className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isSavingClasses}
                            onClick={handleSaveMyClasses}
                            className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {isSavingClasses ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            <span>Lưu lớp</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsEditingMyClasses(false)}
                            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs cursor-pointer"
                          >
                            Hủy
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {classFeedback && (
                    <div
                      className={`p-3 rounded-xl text-xs border flex items-start gap-2 ${
                        classFeedback.type === 'success'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-rose-50 border-rose-200 text-rose-800'
                      }`}
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{classFeedback.text}</span>
                    </div>
                  )}
                </div>
              )}

              {cloudError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{cloudError}</span>
                </div>
              )}

              {/* KPI Summary Strip */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-blue-600" />
                    <span>Lượt làm bài</span>
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-1.5 tabular-nums">
                    {metrics.total}
                  </div>
                  <div className="text-[11px] text-slate-400">gồm cả lần làm lại</div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-500" />
                    <span>Điểm trung bình</span>
                  </div>
                  <div className="text-2xl font-extrabold text-blue-700 mt-1.5 tabular-nums">
                    {metrics.avgScore}đ
                  </div>
                  <div className="text-[11px] text-slate-400">thang điểm 10</div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Tỉ lệ Đạt (≥5.0)</span>
                  </div>
                  <div className="text-2xl font-extrabold text-emerald-600 mt-1.5 tabular-nums">
                    {metrics.passRate}%
                  </div>
                  <div className="text-[11px] text-slate-400">đạt yêu cầu</div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Tỉ lệ Giỏi (≥8.0)</span>
                  </div>
                  <div className="text-2xl font-extrabold text-indigo-600 mt-1.5 tabular-nums">
                    {metrics.highRate}%
                  </div>
                  <div className="text-[11px] text-slate-400">năng lực tốt</div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200 col-span-2 md:col-span-1">
                  <div className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                    <span>Cảnh báo vi phạm</span>
                  </div>
                  <div className="text-2xl font-extrabold text-rose-600 mt-1.5 tabular-nums">
                    {metrics.totalViolations}
                  </div>
                  <div className="text-[11px] text-slate-400">lần chuyển tab</div>
                </div>
              </div>

              {/* Filter & Search Bar */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2 w-full md:w-auto">
                  <Filter className="w-4 h-4 text-slate-400 shrink-0" />
                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">
                      {isAdmin ? 'Tất cả các lớp học' : 'Tất cả lớp tôi phụ trách'}
                    </option>
                    {distinctClasses.map((cls) => (
                      <option key={cls} value={cls}>
                        Lớp {cls}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="relative w-full md:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm theo tên học sinh, SBD hoặc mã đề..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Consolidated Student Summary Report (Exams + Math Arena) */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="px-4 py-3.5 bg-slate-50/90 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Gamepad2 className="w-4 h-4 text-indigo-600 shrink-0" />
                    <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">
                      Báo cáo Tổng hợp theo Học sinh (Kiểm tra &amp; Đấu trường trò chơi)
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {consolidatedReportRows.length} học sinh {selectedClass === 'all' ? '' : `· Lớp ${selectedClass}`}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                        <th className="py-3 px-4 text-center">STT</th>
                        <th className="py-3 px-4">Họ tên học sinh</th>
                        <th className="py-3 px-4">Lớp</th>
                        <th className="py-3 px-4 text-center">Điểm kiểm tra gần nhất</th>
                        <th className="py-3 px-4 text-center">Điểm cao nhất Đấu trường</th>
                        <th className="py-3 px-4 text-center">Ngày tham gia</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {consolidatedReportRows.map((row, idx) => (
                        <tr key={row.key} className="hover:bg-slate-50/70 transition">
                          <td className="py-2.5 px-4 text-center font-bold text-slate-400 tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="font-bold text-slate-900">{row.studentName}</div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              Mã HS: {row.studentId}
                            </div>
                          </td>
                          <td className="py-2.5 px-4 font-bold text-slate-700">{row.className}</td>
                          <td className="py-2.5 px-4 text-center tabular-nums">
                            {row.latestExamScore !== null ? (
                              <div>
                                <span
                                  className={`font-extrabold text-sm ${
                                    row.latestExamScore >= 8
                                      ? 'text-blue-700'
                                      : row.latestExamScore >= 5
                                        ? 'text-emerald-700'
                                        : 'text-rose-600'
                                  }`}
                                >
                                  {row.latestExamScore.toFixed(2)}đ
                                </span>
                                <div className="text-[10px] text-slate-500">
                                  {row.latestExamCorrectWrong} · {row.examCount} lượt thi
                                </div>
                              </div>
                            ) : (
                              <span className="text-slate-400 italic text-[11px]">Chưa làm bài</span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-center tabular-nums">
                            {row.bestArenaScore !== null ? (
                              <div>
                                <span className="font-extrabold text-sm text-amber-700">
                                  {row.bestArenaScore} điểm
                                </span>
                                <div className="text-[10px] text-slate-500">
                                  {row.bestArenaAccuracy ?? 0}% · Chuỗi x{row.bestArenaStreak ?? 0} · {row.bestArenaMode}
                                </div>
                              </div>
                            ) : (
                              <span className="text-slate-400 italic text-[11px]">Chưa tham gia</span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-center text-slate-600 text-[11px] tabular-nums">
                            {row.joinedAt
                              ? new Date(row.joinedAt).toLocaleDateString('vi-VN')
                              : '—'}
                          </td>
                        </tr>
                      ))}
                      {consolidatedReportRows.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                            Chưa có dữ liệu học sinh cho bộ lọc này. Bạn có thể thêm danh sách lớp ở mục &ldquo;Quản lý Lớp &amp; HS&rdquo;.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Detailed Exam Submissions Table */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-4 py-3 bg-slate-50/80 border-b border-slate-200 text-xs font-extrabold text-slate-800">
                  Chi tiết các lượt nộp Bài kiểm tra trực tuyến ({filteredSubmissions.length})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                        <th className="py-3 px-4 text-center">STT</th>
                        <th className="py-3 px-4">Họ và tên</th>
                        <th className="py-3 px-4">Lớp</th>
                        <th className="py-3 px-4">Mã Đề</th>
                        <th className="py-3 px-4">Bài Kiểm Tra</th>
                        <th className="py-3 px-4 text-center">Điểm / 10</th>
                        <th className="py-3 px-4 text-center">Thời gian</th>
                        <th className="py-3 px-4 text-center">Vi phạm</th>
                        <th className="py-3 px-4 text-center">Trạng thái</th>
                        <th className="py-3 px-4 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSubmissions.map((sub, idx) => {
                        const mins = Math.floor(sub.durationSeconds / 60);
                        const isLocked = sub.status === 'locked';
                        const isConfirming = confirmDeleteId === sub.id;
                        const isDeleting = deletingId === sub.id;

                        return (
                          <tr key={sub.id} className="hover:bg-slate-50/70 transition">
                            <td className="py-3 px-4 text-center font-bold text-slate-400 tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="py-3 px-4 font-bold text-slate-900">
                              <div className="flex items-center gap-1.5">
                                <span>{sub.studentName}</span>
                                {sub.source !== 'local' && (
                                  <span title="Đã đồng bộ Cloud Firestore">
                                    <Cloud className="w-3 h-3 text-blue-500 shrink-0" />
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono font-normal">
                                SBD: {sub.studentId}
                              </div>
                            </td>
                            <td className="py-3 px-4 font-semibold text-slate-700">
                              {sub.studentClass}
                            </td>
                            <td className="py-3 px-4 font-mono font-bold text-blue-700">
                              {sub.examCode}
                            </td>
                            <td
                              className="py-3 px-4 text-slate-700 max-w-[180px] truncate"
                              title={sub.examTitle}
                            >
                              {sub.examTitle}
                            </td>
                            <td className="py-3 px-4 text-center tabular-nums">
                              <span
                                className={`font-extrabold text-sm ${
                                  (score71(sub) ?? -1) >= 8.0
                                    ? 'text-blue-700'
                                    : (score71(sub) ?? -1) >= 5.0
                                      ? 'text-emerald-700'
                                      : 'text-rose-600'
                                }`}
                              >
                                {score71(sub)?.toFixed(2) ?? '—'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center text-slate-500 font-medium tabular-nums">
                              {mins} phút
                            </td>
                            <td className="py-3 px-4 text-center tabular-nums">
                              {sub.violationCount > 0 ? (
                                <span className="inline-flex items-center gap-1 font-bold text-rose-600 text-[11px]">
                                  <ShieldAlert className="w-3 h-3" />
                                  <span>{sub.violationCount}</span>
                                </span>
                              ) : (
                                <span className="text-emerald-600 font-bold text-[11px]">0</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span
                                className={`text-[11px] font-bold ${
                                  isLocked ? 'text-rose-700' : 'text-emerald-700'
                                }`}
                              >
                                {isLocked ? 'Bị khoá' : 'Hoàn thành'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedDetailSubmission(sub)}
                                  className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 transition cursor-pointer"
                                  title="Xem chi tiết bài làm & vi phạm"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>

                                {isConfirming ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={isDeleting}
                                      onClick={() => handleDeleteRow(sub)}
                                      className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                                    >
                                      {isDeleting ? '...' : 'Xóa'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
                                    >
                                      Hủy
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(sub.id)}
                                    className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition cursor-pointer"
                                    title="Xóa bản ghi này"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}

                      {filteredSubmissions.length === 0 && (
                        <tr>
                          <td colSpan={10} className="py-12 text-center text-slate-400 text-xs">
                            {isLoadingCloud
                              ? 'Đang tải bảng điểm từ hệ thống...'
                              : isTeacher && managedClasses.length === 0
                                ? 'Hãy thêm các lớp bạn phụ trách ở khung phía trên để theo dõi bảng điểm học sinh.'
                                : 'Chưa có bài kiểm tra nào được nộp hoặc không khớp với bộ lọc.'}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Detail Submission Inspector Modal */}
      {selectedDetailSubmission && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  Chi Tiết Bài Thi: {selectedDetailSubmission.studentName}
                </h3>
                <div className="text-xs text-slate-500">
                  Lớp {selectedDetailSubmission.studentClass} · SBD:{' '}
                  {selectedDetailSubmission.studentId} · Mã đề: {selectedDetailSubmission.examCode}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetailSubmission(null)}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scores */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-center tabular-nums">
              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200">
                <div className="text-[10px] text-slate-500 font-bold">Tổng điểm</div>
                <div className="text-lg font-extrabold text-blue-700">
                  {Number(selectedDetailSubmission.totalScore.toFixed(2))}/
                  {Number((selectedDetailSubmission.maxScore || 10).toFixed(2))}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] text-slate-500 font-bold">Phần I (MCQ)</div>
                <div className="text-base font-bold text-slate-800">
                  {Number(selectedDetailSubmission.mcqScore.toFixed(2))}
                  {selectedDetailSubmission.mcqMaxScore !== undefined
                    ? `/${Number(selectedDetailSubmission.mcqMaxScore.toFixed(2))}`
                    : 'đ'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] text-slate-500 font-bold">Phần II (Đúng/Sai)</div>
                <div className="text-base font-bold text-slate-800">
                  {Number(selectedDetailSubmission.tfScore.toFixed(2))}
                  {selectedDetailSubmission.tfMaxScore !== undefined
                    ? `/${Number(selectedDetailSubmission.tfMaxScore.toFixed(2))}`
                    : 'đ'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] text-slate-500 font-bold">Phần III (Điền số)</div>
                <div className="text-base font-bold text-slate-800">
                  {Number(selectedDetailSubmission.shortScore.toFixed(2))}
                  {selectedDetailSubmission.shortMaxScore !== undefined
                    ? `/${Number(selectedDetailSubmission.shortMaxScore.toFixed(2))}`
                    : 'đ'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] text-slate-500 font-bold">Phần IV (Tự luận)</div>
                <div className="text-base font-bold text-slate-800">
                  {Number(selectedDetailSubmission.essayScore.toFixed(2))}
                  {selectedDetailSubmission.essayMaxScore !== undefined
                    ? `/${Number(selectedDetailSubmission.essayMaxScore.toFixed(2))}`
                    : 'đ'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[10px] text-slate-500 font-bold">Thời gian làm</div>
                <div className="text-base font-bold text-slate-800">
                  {Math.round(selectedDetailSubmission.durationSeconds / 60)} phút
                </div>
              </div>
            </div>

            {/* Anti-cheat audit logs */}
            <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 text-xs space-y-2">
              <div className="font-bold text-rose-900 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                <span>
                  Nhật ký chống gian lận ({selectedDetailSubmission.violationCount} vi phạm):
                </span>
              </div>
              {selectedDetailSubmission.violationLogs.length > 0 ? (
                <div className="space-y-1.5">
                  {selectedDetailSubmission.violationLogs.map((vl, vIdx) => (
                    <div
                      key={vIdx}
                      className="p-2 rounded-lg bg-white border border-rose-100 flex items-start gap-2 text-[11px]"
                    >
                      <span className="font-mono font-bold text-rose-600 shrink-0">
                        {vl.timestamp}
                      </span>
                      <span className="text-slate-700">{vl.reason}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-emerald-700 text-[11px] font-medium">
                  {selectedDetailSubmission.violationCount > 0
                    ? `Hệ thống ghi nhận ${selectedDetailSubmission.violationCount} lượt cảnh báo chuyển màn hình.`
                    : 'Không ghi nhận bất kỳ vi phạm rời màn hình hoặc chuyển tab nào.'}
                </div>
              )}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={exportingDetailFormat !== 'none'}
                onClick={async () => {
                  if (exportingDetailFormat !== 'none') return;
                  setExportingDetailFormat('pdf');
                  try {
                    await exportExamResultToPdf({
                      ...selectedDetailSubmission,
                      teacherBranding:
                        selectedDetailSubmission.teacherBranding ||
                        getActiveBranding(selectedDetailSubmission.studentClass),
                    });
                  } finally {
                    setExportingDetailFormat('none');
                  }
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
              >
                {exportingDetailFormat === 'pdf' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>{exportingDetailFormat === 'pdf' ? 'Đang xuất PDF...' : 'Tải phiếu PDF'}</span>
              </button>
              <button
                type="button"
                disabled={exportingDetailFormat !== 'none'}
                onClick={async () => {
                  if (exportingDetailFormat !== 'none') return;
                  setExportingDetailFormat('word');
                  try {
                    await exportExamResultToWord({
                      ...selectedDetailSubmission,
                      teacherBranding:
                        selectedDetailSubmission.teacherBranding ||
                        getActiveBranding(selectedDetailSubmission.studentClass),
                    });
                  } finally {
                    setExportingDetailFormat('none');
                  }
                }}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
              >
                {exportingDetailFormat === 'word' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileText className="w-3.5 h-3.5" />
                )}
                <span>
                  {exportingDetailFormat === 'word'
                    ? 'Đang xuất Word...'
                    : 'Tải phiếu Word (.docx)'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedDetailSubmission(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function score71(r: UnifiedSubmission): number | null {
  const max = r.maxScore ?? 10;
  return Number.isFinite(max) && max > 0 && Number.isFinite(r.totalScore) &&
    r.totalScore >= 0 && r.totalScore <= max ? r.totalScore * 10 / max : null;
}
// Toán 9A V07.1
function TeacherOverview71({rows, classes, scope, setScope, open, inspect, busy, error, reload}: {
  rows: UnifiedSubmission[];
  classes: string[];
  scope: string;
  setScope: (value: string) => void;
  open: (tool: TeacherToolTab) => void;
  inspect: (row: UnifiedSubmission) => void;
  busy: boolean;
  error: string | null;
  reload: () => void;
}) {
  const [days, setDays] = useState(0);
  const [band, setBand] = useState(-1);
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState('');
  const [today, setToday] = useState(() => Math.floor((Date.now()+25200000)/86400000));
  useEffect(() => {
    const timer = setInterval(() => setToday(Math.floor((Date.now()+25200000)/86400000)), 60000);
    return () => clearInterval(timer);
  }, []);
  const reset = () => { setBand(-1); setPage(0); setQuery(''); };
  const filterBy = (value: number) => { setBand(value); setPage(0); setQuery(''); };
  const fmt = (n: number) => n.toLocaleString('vi-VN', {maximumFractionDigits:2});
  const fold = (s:string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');
  const summary = useMemo(() => {
    const scoped = rows.filter(r => {
      if (scope !== 'all' && normalizeClassName(r.studentClass || '') !== scope) return false;
      if (days === 0) return true;
      const day = Math.floor((Date.parse(r.submittedAt)+25200000)/86400000);
      return day <= today && day > today-days;
    });
    const groups = [0,0,0,0];
    let sum = 0, valid = 0;
    const items = scoped.map(r => {
      const mark = score71(r);
      const group = mark === null ? -1 : mark < 5 ? 0 : mark < 6.5 ? 1 : mark < 8 ? 2 : 3;
      if (mark !== null) {groups[group]++; valid++; sum += mark;}
      return {r, mark, group, key: fold([r.studentName,r.studentId,r.examTitle,r.examCode,r.studentClass].join(' '))};
    });
    return {items, groups, valid, sum};
  },[rows,scope,days,today]);
  const {items, groups, valid, sum} = summary;
  const needle = fold(query.trim());
  const list = items.filter(x => (band === -1 || band === x.group) && x.key.includes(needle));
  const pages = Math.max(1,Math.ceil(list.length/5));
  const current = Math.min(pages-1,page);
  const labels = ['Dưới 5','5 đến dưới 6,5','6,5 đến dưới 8','8 đến 10'];
  const colors = ['bg-orange-500','bg-amber-400','bg-blue-500','bg-teal-500'];
  const actions: [TeacherToolTab,string,typeof School,string][] = [
    ['classes','Lớp học',School,'text-blue-700 bg-blue-50'],
    ['exam_builder','Tạo đề',PenTool,'text-indigo-700 bg-indigo-50'],
    ['online_rooms','Phòng thi',Radio,'text-teal-700 bg-teal-50'],
    ['question_bank','Kho câu hỏi',Database,'text-amber-800 bg-amber-50']
  ];
  return <section className="space-y-4 text-slate-900 min-w-0" aria-label="Tổng quan giáo viên">
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
      {actions.map(([id,label,Icon,tone]) => <button key={id} type="button" onClick={()=>open(id)}
        className="p-3 rounded-2xl border border-slate-200 bg-white text-left flex items-center gap-2.5 text-sm font-bold hover:border-blue-400 transition-colors cursor-pointer">
        <span className={'p-2 rounded-xl '+tone}><Icon className="w-5 h-5"/></span>{label}
      </button>)}
    </div>
    <div className="flex flex-wrap gap-2 items-center">
      <h2 className="font-extrabold text-lg mr-auto">Kết quả kiểm tra</h2>
      <div className="flex items-center gap-1.5 flex-wrap">
        <select aria-label="Lọc theo lớp" className="rounded-xl bg-white border border-slate-200 p-2 text-xs font-semibold max-w-40" value={scope}
          onChange={e=>{setScope(e.target.value);reset();}}>
          <option value="all">Tất cả lớp</option>
          {classes.map(c=><option key={c} value={c}>{c}</option>)}
        </select>
        <select aria-label="Khoảng thời gian" value={days} onChange={e=>{setDays(Number(e.target.value));reset();}}
          className="rounded-xl bg-white border border-slate-200 p-2 text-xs font-semibold">
          <option value={0}>Mọi thời điểm</option><option value={1}>Hôm nay</option>
          <option value={7}>7 ngày qua</option><option value={30}>30 ngày qua</option>
        </select>
        <button type="button" aria-label="Cập nhật dữ liệu" title="Cập nhật dữ liệu" disabled={busy} onClick={reload} className="p-2 rounded-xl bg-white border border-slate-200">
          <RefreshCw className={'w-4 h-4 '+(busy?'animate-spin':'')}/></button>
      </div>
    </div>
    {(error || busy) && <p role="status" className="text-sm p-3 bg-amber-50 text-amber-900 rounded-xl">{busy?'Đang cập nhật bài nộp…':error} Dữ liệu hiện tại có thể chưa đầy đủ.</p>}
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
      {['Lượt nộp','Điểm trung bình','Từ 5 điểm','Dưới 5 điểm'].map((title,i)=>
        <div key={title} className={'rounded-2xl p-4 border '+['bg-slate-900 border-slate-900 text-white','bg-white border-slate-200','bg-teal-50 border-teal-100 text-teal-900','bg-orange-50 border-orange-100 text-orange-900'][i]}>
          <p className="text-xs font-semibold">{title}</p>
          <p className="text-2xl font-extrabold mt-2 tabular-nums">{[items.length, valid?fmt(sum/valid):'—',valid?fmt(100*(valid-groups[0])/valid)+'%':'—',groups[0]][i]}</p>
          <p className="mt-1 text-xs">{['Gồm cả lần làm lại','Thang điểm 10',(valid-groups[0])+' bài','Cần xem lại'][i]}</p>
        </div>)}
    </div>
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold">Phân bố điểm</h3>
        <button type="button" className="text-xs font-bold text-blue-700 py-1" onClick={reset}>Xem tất cả ({items.length})</button>
      </div>
      <p className="text-xs text-slate-500 mb-2 mt-1">Chọn khoảng điểm để lọc danh sách bên dưới. Điểm được quy đổi theo điểm tối đa từng đề.</p>
      {labels.map((label,i)=><button key={i} type="button" aria-pressed={i===band} onClick={()=>filterBy(i===band?-1:i)}
        className={'w-full flex gap-2 sm:gap-4 text-xs items-center py-2.5 px-1.5 rounded-lg hover:bg-slate-50 '+(i===band?'bg-blue-50 ring-1 ring-blue-300':'')}>
        <span className="w-24 text-left font-semibold shrink-0">{label}</span>
        <span className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden"><span className={'block rounded-full h-full '+colors[i]} style={{width:(valid?100*groups[i]/valid:0)+'%'}}/></span>
        <b className="min-w-10 text-right">{groups[i]} bài</b><span className="w-10 text-right text-slate-600">{valid?Math.round(100*groups[i]/valid)+'%':'—'}</span>
      </button>)}
      {valid < items.length && <p className="text-xs text-amber-800">{items.length-valid} bài thiếu điểm hợp lệ, chưa tính vào thống kê điểm.</p>}
    </div>
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 p-4">
        <h3 className="font-bold mr-auto">{band<0?'Bài đã nộp':labels[band]+' điểm'} · {list.length}</h3>
        <input value={query} type="search" aria-label="Tìm trong danh sách bài nộp" placeholder="Tên, SBD, mã đề…" onChange={e=>{setQuery(e.target.value);setPage(0);}}
          className="px-3 py-2 rounded-xl text-sm bg-slate-50 border border-slate-200 max-w-full"/>
      </div>
      {!list.length && <div className="px-4 py-5 text-sm text-slate-600">{busy?'Đang tải…':items.length?'Không có bài phù hợp.':'Chưa có bài nộp trong phạm vi này.'}
        <button type="button" className="text-blue-700 ml-2 font-semibold" onClick={()=>{reset();setDays(0);setScope('all');}}>Bỏ bộ lọc</button></div>}
      {list.slice(current*5,current*5+5).map(({r,mark})=>
        <button type="button" key={r.id} onClick={()=>inspect(r)} className="w-full flex items-center gap-3 border-t border-slate-100 p-4 hover:bg-blue-50 text-left">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold truncate">{r.studentName} · {r.studentClass}</p>
            <p className="text-xs text-slate-500 truncate mt-1">{r.examCode} · {r.examTitle}</p>
            <p className="text-xs text-slate-500 mt-1">{Number.isFinite(Date.parse(r.submittedAt))?new Date(r.submittedAt).toLocaleString('vi-VN',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Ho_Chi_Minh'}):'Chưa rõ thời gian'}{r.status==='locked'?' · Bài bị khóa':''}</p>
          </div>
          <b className={'text-sm rounded-xl py-1.5 px-2 '+(mark===null?'bg-slate-100':mark<5?'text-orange-800 bg-orange-50':'text-teal-800 bg-teal-50')}>{mark===null?'—':fmt(mark)+'/10'}</b>
          <Eye className="w-4 h-4 text-slate-500 shrink-0"/>
        </button>)}
      <div className="flex justify-between flex-wrap items-center gap-2 p-3 border-t border-slate-100 text-xs">
        <div className="flex items-center gap-2">
          <button type="button" disabled={!current} onClick={()=>setPage(current-1)} className="rounded-lg p-2 bg-slate-100 disabled:opacity-40">Trước</button>
          <span>{current+1} / {pages}</span>
          <button type="button" disabled={current+1>=pages} onClick={()=>setPage(current+1)} className="rounded-lg p-2 bg-slate-100 disabled:opacity-40">Sau</button>
        </div>
        <button type="button" className="font-bold text-blue-700 p-2" onClick={()=>open('stats')}>Bảng điểm theo lớp →</button>
      </div>
    </div>
    <p className="text-xs text-slate-500">Gồm bài đã khóa và điểm hiện có của bài tự luận. Bảng điểm theo lớp chỉ giữ bộ lọc lớp.</p>
  </section>;
}

type Room744={cap?:number;count?:number;code:string;title:string;classes:string[];essay:boolean;time:number};
type Attempt744={uid?:string;base?:number;graded?:boolean;room:string;id:string;cls:string;sid:string;name:string;state:string;time:number;score:number;max:number};
type Student744={className:string;studentId:string;fullName:string;orderNumber?:number};
type Load744={rooms:(owner:string)=>Promise<Room744[]>;results:(owner:string,room:string)=>Promise<Attempt744[]>};
const policy744={best:'Điểm cao nhất',first:'Lần nộp đầu',last:'Lần nộp cuối'};
type Policy744=keyof typeof policy744;
const band744=['Dưới 5','5 – dưới 6,5','6,5 – dưới 8','8 – 10'];
const fold744=(s:string)=>s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/\s+/g,' ');
const id744=(s:string)=>s.trim().toUpperCase();
const round744=(v:number)=>Math.round((v+Number.EPSILON)*100)/100;
const fmt744=(v:number|null)=>v===null?'—':v.toLocaleString('vi-VN',{maximumFractionDigits:2});
function stats744(values:(number|null)[]){
 const a=values.filter((v):v is number=>v!==null);
 const avg=a.length?round744(a.reduce((s,v)=>s+v,0)/a.length):null;
 return {avg,n:a.length,min:a.length?Math.min(...a):null,max:a.length?Math.max(...a):null,
  bands:[a.filter(v=>v<5).length,a.filter(v=>v>=5&&v<6.5).length,a.filter(v=>v>=6.5&&v<8).length,a.filter(v=>v>=8).length]};
}
function book744(cls:string,students:Student744[],rooms:Room744[],all:Attempt744[],policy:Policy744){
 const roster=students.filter(s=>normalizeClassName(s.className)===cls).sort((a,b)=>(a.orderNumber||999)-(b.orderNumber||999)||a.fullName.localeCompare(b.fullName,'vi'));
 const byId=new Map<string,Student744[]>(),groups=new Map<string,Attempt744[]>(),exceptions:Attempt744[]=[];
 const key=(code:string,id:string)=>JSON.stringify([code,id744(id)]);
 const same=(s:string)=>s.trim().normalize('NFC').toLowerCase().replace(/\s+/g,' ');
 for(const s of roster){const id=id744(s.studentId);byId.set(id,[...(byId.get(id)||[]),s])}
 const active=new Set(rooms.map(r=>r.code));
 const seen=new Set<string>();
 for(const a of all){
  if(!active.has(a.room)||normalizeClassName(a.cls)!==cls)continue;
  const unique=JSON.stringify([a.room,a.id]);if(seen.has(unique))continue;seen.add(unique);
  const k=key(a.room,a.sid),p=byId.get(id744(a.sid));
  if(!a.sid||p?.length!==1||same(p[0].fullName)!==same(a.name))exceptions.push(a);
  groups.set(k,[...(groups.get(k)||[]),a]);
 }
 const rows=roster.map(s=>{
  const cells=rooms.map(room=>{
   const attempts=groups.get(key(room.code,s.studentId))||[];
   const valid=attempts.filter(a=>a.state==='submitted').sort((a,b)=>a.time-b.time||a.id.localeCompare(b.id));
   const bad=!s.studentId||byId.get(id744(s.studentId))?.length!==1||attempts.some(a=>same(s.fullName)!==same(a.name))||
    valid.some(a=>!Number.isFinite(a.time)||a.time<=0||!Number.isFinite(a.max)||!Number.isFinite(a.score)||a.max<=0||a.score<0||a.score>a.max);
   const picked=policy==='first'?valid[0]:policy==='last'?valid[valid.length-1]:valid.reduce<Attempt744|undefined>((x,y)=>!x||y.score/y.max>x.score/x.max?y:x,undefined);
   const status=bad?'Đối chiếu':picked?(room.essay&&(!picked.graded||(policy==='best'&&valid.some(a=>!a.graded)))?'Chờ chấm':'Có điểm'):attempts.some(a=>a.state==='locked')?'Bị khóa':attempts.some(a=>a.state==='in_progress')?'Đang làm':'Chưa nộp';
   const score=status==='Có điểm'&&picked?round744(10*picked.score/picked.max):null;
   return {status,score,valid,picked:bad?undefined:picked,attempts,submitted:!!picked&&!bad};
  });
  const scores=stats744(cells.map(c=>c.score));
  return {s,cells,avg:scores.avg,low:scores.bands[0]>0,missing:cells.some(c=>!c.submitted&&c.status!=='Đối chiếu'),review:cells.some(c=>['Đối chiếu','Chờ chấm','Bị khóa'].includes(c.status)),n:scores.n};
 });
 const summaries=rooms.map((room,i)=>({...stats744(rows.map(r=>r.cells[i].score)),submitted:rows.filter(r=>r.cells[i].submitted).length,room}));
 return {rows,summaries,exceptions,overall:stats744(rows.map(r=>r.avg)),cls,rooms,policy};
}
async function export744(book:ReturnType<typeof book744>){
 const [XLSX,{default:Zip}]=await Promise.all([import('xlsx'),import('jszip')]);
 const wb=XLSX.utils.book_new();
 type Cell=number|string|null;
 function sheet(name:string,rows:Cell[][],widths:number[]){
  const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=widths.map(wch=>({wch}));
  ws['!autofilter']={ref:ws['!ref']!};
  XLSX.utils.book_append_sheet(wb,ws,name);
 }
 const {rows,rooms,cls,policy,summaries,exceptions}=book;
 sheet('So diem',[
  ['STT','Mã HS','Họ và tên',...rooms.map(r=>r.code),'TB / 10','Số điểm','Ghi chú'],
  ...rows.map(({s,cells,avg,n,low,missing,review})=>[s.orderNumber||'',s.studentId,s.fullName,...cells.map(c=>c.score??(c.status==='Chưa nộp'?null:c.status)),avg,n,[low?'Có điểm < 5':'',missing?'Thiếu bài':'',review?'Cần kiểm tra':''].filter(Boolean).join(' · ')])
 ],[8,18,30,...rooms.map(()=>16),12,12,45]);
 sheet('Thong ke',[
  ['Lớp','Mã phòng','Tên bài','Chọn lượt','Sĩ số','Đã nộp','Có điểm','TB','Thấp nhất','Cao nhất',...band744,'Ghi chú'],
  ...summaries.map(x=>[cls,x.room.code,x.room.title,policy744[policy],rows.length,x.submitted,x.n,x.avg,x.min,x.max,...x.bands,x.room.essay?'Có tự luận':'Thang 10']),
  [cls,'Tổng hợp','Theo trung bình từng HS',policy744[policy],rows.length,null,book.overall.n,book.overall.avg,book.overall.min,book.overall.max,...book.overall.bands,'Ô trống là chưa nộp. TB chỉ tính các ô số.']
 ],[12,15,45,21,10,12,12,10,13,13,12,16,16,12,42]);
 const details:Cell[][]=[['Mã phòng','Lớp','Mã HS','Họ và tên','Nộp lúc','Trạng thái','Điểm gốc','Tối đa','Điểm dùng / 10']];
 const stamp=(a:Attempt744)=>a.time>0?new Date(a.time).toLocaleString('vi-VN'):'';
 rows.forEach(({s,cells})=>cells.forEach((c,i)=>{
   if(c.status==='Đối chiếu'||!c.attempts.length){details.push([rooms[i].code,cls,s.studentId,s.fullName,'',c.status]);return}
   for(const a of c.attempts)details.push([a.room,cls,s.studentId,s.fullName,stamp(a),
    a.state==='submitted'?(rooms[i].essay&&!a.graded?'Chờ chấm':c.picked===a?'Được chọn':'Không chọn'):a.state==='locked'?'Bị khóa':'Chưa nộp',
    a.state==='submitted'&&(!rooms[i].essay||a.graded)?a.score:null,a.max,c.picked===a?c.score:null]);
 }));
 exceptions.forEach(a=>details.push([a.room,cls,a.sid,a.name,stamp(a),'Lệch sổ lớp']));
 sheet('Doi chieu',details,[16,12,18,32,26,20,14,12,19]);
 const zip=await Zip.loadAsync(XLSX.write(wb,{type:'array',bookType:'xlsx'}));
 const styleFile=zip.file('xl/styles.xml')!;
 let xml=await styleFile.async('string');
 function append(tag:string,content:string,count:number){
   let start=0;
   xml=xml.replace(new RegExp('<'+tag+' count="(\\d+)">([\\s\\S]*?)</'+tag+'>'),(_,n,prev)=>{start=Number(n);return '<'+tag+' count="'+(start+count)+'">'+prev+content+'</'+tag+'>'});
   return start;
 }
 const font=append('fonts','<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>',1);
 const fill=append('fills',['164668','FCE3DC','E1F5F1'].map(rgb=>'<fill><patternFill patternType="solid"><fgColor rgb="FF'+rgb+'"/><bgColor indexed="64"/></patternFill></fill>').join(''),3);
 const style=append('cellXfs',[0,1,2].map(i=>'<xf numFmtId="0" fontId="'+(i===0?font:0)+'" fillId="'+(fill+i)+'" borderId="0" xfId="0" applyFill="1" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>').join(''),3);
 zip.file('xl/styles.xml',xml);
 for(let i=1;i<=3;i++){
   const file='xl/worksheets/sheet'+i+'.xml';
   let data=await zip.file(file)!.async('string');
   data=data.replace(/<sheetViews>[\s\S]*?<\/sheetViews>/,'<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" '+(i===1?'xSplit="3" topLeftCell="D2" activePane="bottomRight"':'topLeftCell="A2" activePane="bottomLeft"')+' state="frozen"/></sheetView></sheetViews>');
   data=data.replace(/<row r="1"/,'<row r="1" ht="32" customHeight="1"').replace(/<c r="([A-Z]+)(\d+)"([^>]*)>/g,(whole,col,row,attrs)=>{
    const j=XLSX.utils.decode_col(col),k=Number(row)-2;
    const value=i===1&&k>=0&&j>=3&&j<=rooms.length+3?(j===rooms.length+3?rows[k].avg:rows[k].cells[j-3].score):null;
    const ix=k===-1?style:value!==null&&value<5?style+1:i===1&&j===rooms.length+3?style+2:-1;
    return ix<0?whole:'<c r="'+col+row+'" s="'+ix+'"'+attrs.replace(/ s="\d+"/,'')+'>';
   });
   data=data.replace('<dimension ', '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ');
   const setup='<pageMargins left="0.25" right="0.25" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>';
   data=data.replace(/<ignoredErrors>|<\/worksheet>/,x=>setup+x);
   zip.file(file,data);
 }
 const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
 const a=document.createElement('a');a.download='So_diem_'+cls+'_'+policy+'.xlsx';a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function Grade744({owner,students,load,synced,initial,read745,bank749}:{bank749:Question[];read745:Reader745;owner:string;students:Student744[];load:Load744;synced:boolean;initial:string}){
 const [list,setList]=useState<Room744[]>([]),[codes,pick]=useState<string[]>([]),[chosen,setClass]=useState(initial);
 const [policy,change]=useState<Policy744>('best'),[filter,select]=useState('all'),[term,search]=useState(''),[focus,focusOn]=useState('');
 const [snapshot,save]=useState<{key:string;items:Attempt744[];time:number}|null>(null);
 const [busy,wait]=useState(false),[err,notify]=useState(''),[exporting,writing]=useState(false);
 const [detail,show]=useState('');
 const [student748,choose748]=useState<Student744|null>(null);
 const classes=useMemo(()=>Array.from(new Set(students.map(s=>normalizeClassName(s.className)).filter(Boolean))).sort((a,b)=>a.localeCompare(b,'vi',{numeric:true})),[students]);
 const cls=classes.includes(chosen)?chosen:classes[0]||'';
 const available=useMemo(()=>list.filter(x=>x.classes.includes(cls)),[list,cls]);
 const rooms=useMemo(()=>available.filter(r=>codes.includes(r.code)),[available,codes]);
 const key=JSON.stringify([owner,cls,rooms.map(r=>r.code)]);
 function reset(){choose748(null);save(null);focusOn('');show('');notify('');select('all');search('')}
 const [hasList,ready]=useState(false);
 async function find(){
   reset();wait(true);pick([]);setList([]);ready(false);
   try{const a=await load.rooms(owner);setList(a);pick(a.filter(r=>r.classes.includes(cls)).slice(0,4).map(r=>r.code));ready(true)}
   catch{notify('Không đọc được danh sách phòng. Kiểm tra mạng và tài khoản giáo viên.')}
   finally{wait(false)}
 }
 async function calculate(){
   reset();wait(true);
   try{
    const items:Attempt744[]=[];
    for(let i=0;i<rooms.length;i+=3){
      const batches=await Promise.all(rooms.slice(i,i+3).map(r=>load.results(owner,r.code)));
      batches.forEach(b=>items.push(...b));
    }
    const es=items.map((a,i)=>({a,i,r:rooms.find(r=>r.code===a.room)!})).filter(({a,r})=>r.essay&&a.state==='submitted'&&normalizeClassName(a.cls)===cls&&!owner.startsWith('tch__'));
    let failed=false;
    for(let i=0;i<es.length;i+=10)await Promise.all(es.slice(i,i+10).map(async j=>{
      try{const d=await read746(j);if(d)items[j.i]=apply746(j.a,j.r,d)}catch{failed=true}
    }));
    if(failed)notify('Chưa đọc được một số bài tự luận. Kiểm tra mạng và quyền chủ phòng trước khi dùng sổ.');
    save({key,items,time:Date.now()});
   }catch{notify('Chưa đọc đủ lượt làm. Hãy tải lại để tránh tính thiếu điểm.')}
   finally{wait(false)}
 }
 const book=useMemo(()=>snapshot&&snapshot.key===key?book744(cls,students,rooms,snapshot.items,policy):null,[cls,students,rooms,snapshot,key,policy]);
 const summary=book?.summaries.find(x=>x.room.code===focus)||book?.overall;
 const result=book?.rows.filter(x=>(filter==='all'||filter==='low'&&x.low||filter==='missing'&&x.missing||filter==='review'&&x.review)&&fold744(x.s.studentId+' '+x.s.fullName).includes(fold744(term)))||[];
 const field='rounded-xl bg-white border border-slate-300 px-3 py-2 text-sm min-w-0 max-w-full';
 const btn='rounded-xl px-4 py-2 text-sm font-semibold bg-blue-700 text-white cursor-pointer disabled:opacity-50';
 return <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 min-w-0 text-slate-800 text-sm" style={{maxWidth:'100%'}}>
 <div className="flex gap-3 flex-wrap justify-between items-center"><h2 className="text-lg font-bold">Sổ điểm theo lớp</h2><span className="text-xs text-slate-600">Điểm quy về thang 10 · {snapshot?'Cập nhật '+new Date(snapshot.time).toLocaleTimeString('vi-VN'):'Chỉ đọc dữ liệu'}</span></div>
 <p className="text-xs">Mỗi phòng đã giao đích danh cho lớp là một cột. Các mã đề trong cùng phòng được tính chung. Chọn tối đa 12 bài mỗi lần.</p>
 <fieldset disabled={busy||exporting} className="space-y-3 min-w-0">
 <div className="flex flex-wrap items-center gap-2">
 <select aria-label="Lớp" value={cls} className={field} onChange={e=>{const c=e.target.value;setClass(c);reset();pick(list.filter(r=>r.classes.includes(c)).slice(0,4).map(r=>r.code))}}>
 {classes.map(c=><option key={c}>{c}</option>)}</select>
 <button type="button" className={field} disabled={!cls||!owner||!synced} onClick={find}>Tải danh sách bài</button>
 <select aria-label="Chọn lượt" value={policy} className={field} onChange={e=>change(e.target.value as Policy744)}>{Object.entries(policy744).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></div>
 {(!synced||!cls||!owner)&&<p className="text-amber-800">Kiểm tra tài khoản, danh sách lớp phụ trách và đồng bộ sổ lớp trước khi tính điểm.</p>}
 {hasList&&(!available.length?<p>Chưa thấy phòng do tài khoản này giao riêng cho lớp {cls}. Kiểm tra mục Phòng thi.</p>:<>
 <div className="grid sm:grid-cols-2 gap-2 max-h-52 overflow-auto bg-slate-50 rounded-xl p-3">{available.map(r=>
 <label key={r.code} className="text-xs break-words"><input type="checkbox" checked={codes.includes(r.code)} disabled={!codes.includes(r.code)&&codes.length>=12} onChange={()=>{reset();pick(codes.includes(r.code)?codes.filter(c=>c!==r.code):[...codes,r.code])}}/> <b>{r.code}</b> · {r.title}{r.essay?' · Có tự luận':''}</label>)}</div>
 <div className="flex flex-wrap gap-2"><button type="button" className={btn} disabled={!rooms.length||!synced} onClick={calculate}>{book?'Cập nhật điểm':'Lập sổ điểm'} · {rooms.length} bài</button>
 <button type="button" className={field} onClick={()=>{reset();pick([])}}>Bỏ chọn</button></div></>)}</fieldset>
 {busy&&<p role="status">Đang tải dữ liệu…</p>}
 {err&&<p role="alert" className="text-rose-800">{err}</p>}
 {book&&summary&&<>
 <Flow711 key={'check'+key} book={book} read={check711}/>
 <Desk746 key={'essay'+key} book={book} read={open747} send={send747} write={write746} done={a=>save(prev=>prev&&prev.key===key?{...prev,items:prev.items.map(x=>x.room===a.room&&x.id===a.id&&x.time===a.time?a:x)}:prev)}/>
 <Panel745 key={key} book={book} read={read745}/>
 <div className="p-3 rounded-xl bg-blue-50 space-y-3">
 <select className={field} aria-label="Phổ điểm" value={focus} onChange={e=>focusOn(e.target.value)}><option value="">Phổ điểm trung bình từng học sinh</option>{rooms.map(r=><option key={r.code} value={r.code}>{r.code} · {r.title}</option>)}</select>
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{[['Có điểm',summary.n+'/'+book.rows.length],['Trung bình',fmt744(summary.avg)],['Thấp nhất',fmt744(summary.min)],['Cao nhất',fmt744(summary.max)]].map(([l,v])=><div key={l} className="rounded-xl bg-white p-3 text-xs">{l}<b className="block text-xl text-blue-950">{v}</b></div>)}</div>
 {summary.n>0?summary.bands.map((v,i)=><div className="flex gap-3 items-center text-xs" key={i}><span className="w-24">{band744[i]}</span><div className="bg-white rounded-full flex-1"><div className="rounded-full h-3" style={{width:100*v/summary.n+'%',background:['#ca4939','#ce870a','#2c72c9','#0c927d'][i]}}/></div><b className="w-12">{v} HS</b></div>):<p>Chưa có điểm hợp lệ để lập phổ điểm.</p>}</div>
 <p className="text-xs leading-relaxed">Thống kê áp dụng cho toàn lớp. TB là trung bình cộng các điểm hợp lệ, có tính điểm 0. Bài chưa nộp, bị khóa hoặc cần đối chiếu không tự chuyển thành 0. {rooms.some(r=>r.essay)&&<b className="text-amber-800">Chờ chấm không tính vào TB. Với điểm cao nhất cần chấm đủ mọi lượt hợp lệ. Nếu không đọc được bài, kiểm tra mạng và quyền chủ phòng.</b>}</p>
 <div className="flex flex-wrap gap-2">
 <input className={field+' flex-1 basis-40'} aria-label="Tìm học sinh" placeholder="Tên hoặc mã HS" value={term} onChange={e=>search(e.target.value)}/>
 <select className={field} aria-label="Lọc học sinh" value={filter} onChange={e=>select(e.target.value)}><option value="all">Tất cả · {book.rows.length}</option><option value="low">Có điểm dưới 5 · {book.rows.filter(x=>x.low).length}</option><option value="missing">Thiếu bài · {book.rows.filter(x=>x.missing).length}</option><option value="review">Cần kiểm tra · {book.rows.filter(x=>x.review).length}</option></select>
 <button type="button" className={btn} disabled={exporting||!synced} onClick={async()=>{writing(true);notify('');try{await export744(book)}catch{notify('Chưa xuất được tệp. Vui lòng thử lại.')}finally{writing(false)}}}>{exporting?'Đang xuất…':'Excel toàn lớp'}</button></div>
 <div className="overflow-auto max-h-96 rounded-xl border border-slate-200"><table className="w-full text-xs text-center whitespace-nowrap"><thead className="sticky top-0 z-10 bg-blue-950 text-white"><tr><th className="text-left p-3 sticky left-0 bg-blue-950">Học sinh · {result.length}</th>{rooms.map(r=><th key={r.code} title={r.title} className="p-3">{r.code}</th>)}<th className="p-3">TB</th></tr></thead>
 <tbody>{result.map((x,i)=><tr key={x.s.studentId+'_'+i} className="border-b border-slate-100">
 <td className="sticky left-0 bg-white text-left p-2"><button type="button" className="text-blue-800 underline font-bold cursor-pointer" onClick={()=>{choose748(x.s);requestAnimationFrame(()=>document.getElementById('profile748')?.scrollIntoView({block:'nearest'}))}}>{x.s.fullName}</button><div className="text-slate-500">{x.s.studentId}</div></td>
 {x.cells.map((c,j)=><td key={j} className="p-1"><button type="button" onClick={()=>show(x.s.studentId+'|'+rooms[j].code)} className={'rounded-lg p-2 font-semibold cursor-pointer '+(c.score===null?'text-slate-600 bg-slate-100':c.score<5?'bg-rose-50 text-rose-800':'bg-teal-50 text-teal-800')}>{c.score===null?c.status:fmt744(c.score)}{c.valid.length>1?' ×'+c.valid.length:''}</button></td>)}
 <td className="p-2 font-bold text-blue-900">{fmt744(x.avg)}</td></tr>)}</tbody></table></div>
 <p className="text-xs text-slate-500">Bấm tên để mở hồ sơ. Bấm vào điểm để xem các lượt. ×2 nghĩa là có hai lượt nộp. Excel gồm toàn lớp, kể cả học sinh đang ẩn bởi bộ lọc.</p>
 {book.rows.filter(x=>x.s===student748).map(x=><Profile748 key={JSON.stringify([key,x.s.studentId,x.s.fullName,policy,x.cells.map(c=>[c.picked?.id,c.score])])} row={x} book={book} bank={bank749} send={deliver749} read={read745} close={()=>choose748(null)}/>)}
 {detail&&book.rows.map(x=>x.cells.map((c,i)=>detail===x.s.studentId+'|'+rooms[i].code?<div key={i} className="rounded-xl bg-slate-50 p-3 text-xs space-y-1">
 <b>{x.s.fullName} · {rooms[i].title} · {c.status}</b>
 {c.status!=='Đối chiếu'&&c.valid.map(a=><p key={a.id}>{new Date(a.time).toLocaleString('vi-VN')} · {rooms[i].essay&&!a.graded?'Chờ chấm':a.score+'/'+a.max+(a===c.picked?' · Đã chọn':'')}</p>)}
 <button className="font-semibold text-blue-800" type="button" onClick={()=>show('')}>Đóng chi tiết</button></div>:null))}
 {!!book.exceptions.length&&<details><summary className="text-amber-900 cursor-pointer">{book.exceptions.length} lượt không khớp sổ lớp</summary>{book.exceptions.map(a=><p key={a.room+'_'+a.id}>{a.room} · {a.sid} · {a.name}</p>)}</details>}
 </>}
 </section>
}

const cloud744:Load744={
 async rooms(owner){
  const {db}=await import('../firebase');
  const {collection,query,where,getDocsFromServer}=await import('firebase/firestore');
  const snap=await getDocsFromServer(query(collection(db,'examRooms'),where('ownerId','==',owner)));
  return snap.docs.map(doc=>{
    const d=doc.data();
    return {code:doc.id,title:String(d.title||doc.id),classes:Array.isArray(d.targetClasses)?d.targetClasses.map(x=>normalizeClassName(String(x))):[],cap:Number(d.essayPoints),count:Number(d.essayCount),essay:Number(d.essayCount)!==0,time:d.createdAt?.toMillis?.()||0};
  }).sort((a,b)=>b.time-a.time);
 },
 async results(owner,room){
  const {db}=await import('../firebase');
  const {collection,query,where,getDocsFromServer}=await import('firebase/firestore');
  const snap=await getDocsFromServer(query(collection(db,'examRooms',room,'participants'),where('teacherUid','==',owner)));
  return snap.docs.map(doc=>{
   const d=doc.data();
   return {id:doc.id,room,cls:String(d.studentClass||''),sid:String(d.studentCode||''),name:String(d.studentName||''),uid:String(d.ownerUid||""),base:round744(d.totalScore-d.essayScore),state:d.status,time:d.submittedAtMs,score:d.totalScore,max:d.maxScore};
  });
 }
};

type Data745={details:Map<string,{time:number;items:Item745[]}>;bank:Question[]};
type Reader745=(code:string,id?:string)=>Promise<Data745>;
type Count745={D:number;S:number;B:number};
const total745=(v:Count745)=>v.D+v.S+v.B;
const rate745=(v:Count745)=>total745(v)?Math.round(1000*v.D/total745(v))/10:0;
function report745(book:ReturnType<typeof book744>,index:number,data:Data745,individual=false){
 const sources=new Map<string,Question>();
 for(const q of data.bank)if(!sources.has(q.id))sources.set(q.id,q);
 const counts=new Map<string,Count745&{chapterId:string;lesson:string;id:string;part:string;prompt:string;chapter:string;level:string;type:string;label:string}>();
 const chapters=new Map<string,Count745>();
 let picked=0,used=0,unknown=0;
 const room=book.rooms[index];
 for(const row of book.rows){
   const cell=row.cells[index];
   const a=!individual&&room.essay&&cell.picked?cell.valid[0]:cell.picked;
   if(!a)continue;
   picked++;
   const detail=data.details.get(a.id);
   if(!detail||detail.time!==a.time||!Array.isArray(detail.items)||detail.items.length>800)continue;
   const seen=new Set<string>();
   for(const x of detail.items){
     if(!x||!['D','S','B'].includes(x.r)||typeof x.q!=='string'||typeof x.part!=='string')continue;
     const q=sources.get(x.q);
     const st=q?.tfStatements?.find(t=>t.id===x.part);
     if(!q||q.type==='essay'||(q.type==='true_false'?!st:!!x.part)){unknown++;continue}
     const k=JSON.stringify([x.q,x.part]);
     if(seen.has(k))continue;
     seen.add(k);
     const chapter=q.chapterTitle||TOAN_9_CHAPTERS.find(t=>t.id===q.chapterId)?.title||q.chapterId||'Chưa phân chương';
     const c=counts.get(k)||{D:0,S:0,B:0,chapterId:q.chapterId,lesson:q.lessonId||'',id:x.q,part:x.part,chapter,level:q.difficulty||'—',type:q.type,
      label:st?'Đúng/Sai · '+x.part:q.type==='mcq'?'Trắc nghiệm':'Trả lời ngắn',
      prompt:q.prompt+(st?' — '+st.statement:'')};
     c[x.r]++;counts.set(k,c);
     const g=chapters.get(chapter)||{D:0,S:0,B:0};g[x.r]++;chapters.set(chapter,g);
   }
   if(seen.size)used++;
 }
 return {picked,used,unknown,items:Array.from(counts.values()).sort((a,b)=>b.S-a.S||b.B-a.B||a.id.localeCompare(b.id)),
  groups:Array.from(chapters.entries()).sort((a,b)=>rate745(a[1])-rate745(b[1]))};
}
async function save745(report:ReturnType<typeof report745>,cls:string,room:Room744,policy:string){
 const X=await import('xlsx'),wb=X.utils.book_new();
 function add(name:string,grid:(string|number)[][],widths:number[]){
   const sh=X.utils.aoa_to_sheet(grid);sh['!cols']=widths.map(wch=>({wch}));sh['!autofilter']={ref:sh['!ref']!};X.utils.book_append_sheet(wb,sh,name);
 }
 const header=['Lượt gặp','Đúng','Sai','Bỏ trống','% đúng'];
 const stats=(c:Count745)=>[total745(c),c.D,c.S,c.B,rate745(c)];
 add('Tung cau',[['Lớp','Phòng','Mã câu','Dạng / ý','Chương','Mức',...header,'Nội dung'],...report.items.map(c=>[cls,room.code,c.id,c.label,c.chapter,c.level,...stats(c),c.prompt])],[12,14,22,21,35,10,14,10,10,15,12,90]);
 add('Theo chuong',[['Chương',...header],...report.groups.map(([name,c])=>[name,...stats(c)])],[48,14,12,12,15,14]);
 add('Pham vi',[['Chỉ tiêu','Giá trị'],['Lớp',cls],['Phòng',room.code],['Tên bài',room.title],['Chọn lượt',policy],['Đã nộp khớp sổ lớp',report.picked],['Có chi tiết dùng được',report.used],['Mục không khớp nguồn',report.unknown],['Cách tính','Mỗi ý Đúng/Sai là một mục. % đúng = 100 × đúng / lượt gặp. Không tính tự luận.']],[34,92]);
 X.writeFile(wb,'Phan_tich_'+cls+'_'+room.code+'.xlsx');
}
function Panel745({book,read}:{book:ReturnType<typeof book744>;read:Reader745}){
 const [index,set]=useState(0),[data,save]=useState<Data745|null>(null),[busy,wait]=useState(false),[msg,say]=useState('');
 const [filter,select]=useState('all'),[chapter,choose]=useState(''),[level,pick]=useState('');
 const room=book.rooms[index];
 const result=useMemo(()=>data?report745(book,index,data):null,[book,index,data]);
 const policy=room.essay?'Lần nộp đầu':policy744[book.policy];
 const view=result?.items.filter(r=>(!chapter||chapter===r.chapter)&&(!level||level===r.level)&&(filter==='all'||(filter==='wrong'?r.S>0:filter==='weak'?rate745(r)<50:r.B>0)))||[];
 const field='bg-white p-2 text-sm max-w-full rounded-xl border border-slate-200 min-w-0';
 async function load(){
   wait(true);save(null);say('');select('all');choose('');pick('');
   try{save(await read(room.code))}catch(e){say('Chưa đọc được chi tiết. Kiểm tra kết nối, tài khoản Firebase của chủ phòng và quy tắc V07.4.5. Sổ điểm tổng vẫn sử dụng được.')}
   finally{wait(false)}
 }
 return <section className="rounded-2xl border border-teal-200 p-4 space-y-3 bg-teal-50 text-slate-800 min-w-0">
 <h3 className="font-bold text-base text-teal-950">Phân tích câu sai</h3>
 <div className="flex gap-2 flex-wrap">
 <select className={field+' flex-1 basis-52'} aria-label="Bài cần phân tích" value={index} disabled={busy} onChange={e=>{set(+e.target.value);save(null);say('')}}>{book.rooms.map((r,i)=><option key={r.code} value={i}>{r.code} · {r.title}</option>)}</select>
 <button type="button" className="bg-teal-800 text-white text-sm rounded-xl px-4 py-2 font-bold cursor-pointer disabled:opacity-60" disabled={busy} onClick={load}>{busy?'Đang đọc…':'Phân tích bài'}</button></div>
 <p className="text-xs">Lớp {book.cls} · {policy}. {room.essay?'Với đề có tự luận, chỉ xét phần khách quan ở lần nộp đầu. ':''}Bài cũ chỉ có điểm tổng sẽ không được suy đoán kết quả từng câu.</p>
 {msg&&<p role="alert" className="text-amber-900">{msg}</p>}
 {result&&<>
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
 {([['Đủ chi tiết để xét',result.used+'/'+result.picked],['Thiếu chi tiết',result.picked-result.used],['Câu / ý đã gặp',result.items.length],['Dưới 50% đúng',result.items.filter(x=>rate745(x)<50).length]] as const).map(([label,v])=><div key={label} className="bg-white rounded-xl p-3 text-xs"><b className="block text-xl">{v}</b>{label}</div>)}</div>
 {result.unknown>0&&<p className="text-xs text-amber-900">Đã bỏ qua {result.unknown} mục không khớp nguồn câu hỏi. Một số bài chỉ có dữ liệu một phần.</p>}
 {!result.used?<p>Không có chi tiết trắc nghiệm phù hợp. Kiểm tra bài nộp mới, nguồn đề và mã học sinh.</p>:<>
 <p className="text-xs">Tỉ lệ đúng tính trên số lượt gặp, gồm cả bỏ trống. Mỗi ý Đúng/Sai tính riêng. Thống kê chương gộp các lượt trả lời, không phải điểm trung bình.</p>
 {result.groups.map(([name,g])=><div key={name} className="text-xs space-y-1"><div className="flex justify-between gap-2"><b>{name}</b><span>{g.D}/{total745(g)} · {fmt744(rate745(g))}%</span></div>
 <div className="bg-white rounded-full h-2"><div className="h-2 rounded-full bg-teal-600" style={{width:rate745(g)+'%'}}/></div></div>)}
 <div className="flex flex-wrap gap-2">
 <select className={field} aria-label="Lọc chương" value={chapter} onChange={e=>choose(e.target.value)}><option value="">Mọi chương</option>{result.groups.map(([name])=><option key={name}>{name}</option>)}</select>
 <select className={field} aria-label="Mức độ" value={level} onChange={e=>pick(e.target.value)}><option value="">Mọi mức</option>{Array.from(new Set(result.items.map(x=>x.level))).map(x=><option key={x}>{x}</option>)}</select>
 <select className={field} aria-label="Lọc câu" value={filter} onChange={e=>select(e.target.value)}><option value="all">Tất cả câu / ý</option><option value="wrong">Có học sinh làm sai</option><option value="weak">Dưới 50% đúng</option><option value="blank">Có bỏ trống</option></select>
 <button type="button" className="rounded-xl text-xs bg-white p-2 font-bold cursor-pointer text-teal-900" onClick={()=>save745(result,book.cls,room,policy).catch(()=>say('Chưa xuất được Excel.'))}>Excel toàn bài</button></div>
 <p className="text-xs">Hiện {view.length}/{result.items.length} mục · Xếp theo số lượt sai giảm dần. Bấm vào từng mục để xem nội dung.</p>
 <div className="max-h-96 overflow-y-auto space-y-2">{view.map(c=><details key={JSON.stringify([c.id,c.part])} className="rounded-xl bg-white p-3 text-xs">
 <summary className="cursor-pointer"><b className="break-all">{c.id} · {c.label} · {c.level}</b>
 <span className="block mt-2">Gặp {total745(c)}　<b className="text-teal-800">Đúng {c.D} ({fmt744(rate745(c))}%)</b>　<b className="text-rose-700">Sai {c.S}</b>　Trống {c.B}</span></summary>
 <div className="mt-3 text-sm overflow-x-auto"><MathView text={c.prompt}/></div></details>)}</div>
 </>}</>}
 </section>
}

async function cloud745(code:string,bank:Question[],id?:string):Promise<Data745>{
 const {db}=await import('../firebase');
 const {collection,getDocsFromServer,doc,getDocFromServer}=await import('firebase/firestore');
 const room=await getDocFromServer(doc(db,'examRooms',code));
 const source=room.data()?.hasCustomSource?await getDocFromServer(doc(db,'examRooms',code,'examData','source')):null;
 const list=id?[await getDocFromServer(doc(db,'examRooms',code,'analysis745',id))]:await getDocsFromServer(collection(db,'examRooms',code,'analysis745'));
 const details:Data745['details']=new Map();
 list.forEach(d=>{
   const v=d.data();
   if(v&&Array.isArray(v.items)&&v.time>0)details.set(d.id,{time:v.time,items:v.items});
 });
 return {details,bank:source?(source.data()?.questions||[]):bank};
}
type Paper746={slip?:Slip747;unreadable?:boolean;time:number;rev:number;items:{id:string;prompt:string;text:string}[];points?:number[];note?:string};
type Job746={a:Attempt744;r:Room744};
function usable746(a:Attempt744,r:Room744,d:Paper746){
 return d&&d.time===a.time&&Number.isInteger(d.rev)&&d.rev>=0&&Array.isArray(d.items)&&d.items.length===r.count&&d.items.length>0&&
 new Set(d.items.map(i=>i?.id)).size===d.items.length&&d.items.every(i=>i&&typeof i.id==='string'&&typeof i.prompt==='string'&&typeof i.text==='string')&&
 Number.isFinite(r.cap)&&r.cap!>0&&a.base!>=0&&a.base!+round744(r.cap!*d.items.length)<=a.max+0.001;
}
function apply746(a:Attempt744,r:Room744,d:Paper746):Attempt744{
 const v=d?.points;
 if(!usable746(a,r,d)||!Array.isArray(v)||v.length!==d.items.length||!v.every(x=>Number.isFinite(x)&&x>=0&&x<=r.cap!))return a;
 return {...a,graded:true,score:round744(a.base!+v.reduce((s,x)=>s+x,0))};
}
function Desk746({book,read,write,done,send}:{send:Send747;book:ReturnType<typeof book744>;read:(j:Job746)=>Promise<Paper746>;write:(j:Job746,d:Paper746)=>Promise<void>;done:(a:Attempt744)=>void}){
 const [id,set]=useState(''),[d,open]=useState<Paper746|null>(null),[marks,edit]=useState<string[]>([]),[note,say]=useState(''),[busy,wait]=useState(false),[msg,info]=useState(''),[dirty,touch]=useState(false);
 const jobs=book.rows.flatMap(row=>row.cells.flatMap((c,i)=>book.rooms[i].essay&&c.status!=='Đối chiếu'?c.valid.map(a=>({a,r:book.rooms[i]})):[]));
 const j=jobs[Number(id||0)];
 if(!book.rooms.some(r=>r.essay))return null;
 const points=marks.map(t=>/^\d{1,3}([.,]\d{1,2})?$/.test(t.trim())?Number(t.replace(',','.')):NaN);
 const ok=d&&j&&points.every(x=>Number.isFinite(x)&&x>=0&&x<=j.r.cap!);
 async function load(){
   wait(true);info('');open(null);
   try{const v=await read(j);
    if(!usable746(j.a,j.r,v))throw Error();
    open(v);edit(v.items.map((_,i)=>String(v.points?.[i]??'')));say(v.note||'');touch(false)
   }catch{info('Không có bài tự luận phù hợp. Kiểm tra bản học sinh đã dùng, quyền chủ phòng, kết nối và thang điểm.')}
   finally{wait(false)}
 }
 async function save(){
  if(!ok||!d)return;
  if(d.slip&&!confirm('Lưu sẽ thu hồi phiếu đang công bố và xóa nhận xét đã gửi. Tiếp tục?'))return;
  wait(true);info('');
  const v={...d,slip:undefined,points,note,rev:d.rev+1};
  try{await write(j,{...v,slip:d.slip});open(v);done(apply746(j.a,j.r,v));touch(false);info('Đã lưu điểm vào sổ lớp.')}
  catch{info('Chưa lưu được. Giữ lại điểm vừa nhập, kiểm tra mạng và mở lại bài nếu có người khác vừa chấm.')}
  finally{wait(false)}
 }
 const btn='rounded-xl px-4 py-2 bg-blue-800 text-white font-semibold cursor-pointer disabled:opacity-50';
 return <section className="rounded-2xl bg-blue-50 p-4 space-y-3 text-sm text-slate-800">
 <h3 className="font-bold text-lg">Chấm tự luận</h3>
 <p>{jobs.filter(x=>x.a.graded).length}/{jobs.length} lượt đã chấm · Mở từng lượt để xem bài làm. Điểm chỉ cập nhật trong sổ lớp.</p>
 {j&&<div className="flex flex-wrap gap-2">
 <select aria-label="Lượt nộp" className="bg-white rounded-xl p-2 min-w-0 max-w-full flex-1 basis-60" disabled={busy} value={id||'0'} onChange={e=>{if(dirty&&!confirm('Bỏ phần đang nhập để chuyển bài?'))return;set(e.target.value);open(null);touch(false);info('')}}>
 {jobs.map(({a,r},i)=><option key={i} value={i}>{a.graded?'✓':'○'} {a.name} · {a.sid} · {r.code} · {new Date(a.time).toLocaleString('vi-VN')}</option>)}</select>
 <button type="button" disabled={busy} className={btn} onClick={()=>{if(!dirty||confirm('Tải lại sẽ bỏ phần đang nhập. Tiếp tục?'))load()}}>Mở bài</button></div>}
 {d&&j&&<><p>Phần khách quan <b>{fmt744(j.a.base!)}</b> điểm · Mỗi câu tự luận tối đa {fmt744(j.r.cap!)} điểm</p>
 {d.items.map((q,i)=><article key={i} className="bg-white rounded-xl p-4 space-y-2">
 <b className="text-blue-800">Câu tự luận {i+1}</b>
 <div className="overflow-x-auto"><Prompt746 text={q.prompt}/></div>
 <div className="p-3 bg-slate-50 rounded-xl whitespace-pre-wrap break-words"><b>Bài làm</b><p>{q.text.trim()||'Học sinh bỏ trống'}</p></div>
 <label>Điểm câu {i+1}　<input disabled={busy} className="border rounded-lg p-2 w-24" inputMode="decimal" value={marks[i]} onChange={e=>{edit(marks.map((v,k)=>i===k?e.target.value:v));touch(true);info('')}}/> / {fmt744(j.r.cap!)}</label>
 </article>)}
 <textarea className="w-full p-3 rounded-xl bg-white" aria-label="Ghi chú" placeholder="Ghi chú riêng của giáo viên" maxLength={1500} disabled={busy} value={note} onChange={e=>{say(e.target.value);touch(true);info('')}}/>
 <div className="flex flex-wrap gap-3 items-center justify-between"><b>{ok?'Tổng điểm '+fmt744(round744(j.a.base!+points.reduce((a,b)=>a+b,0)))+' / '+j.a.max:'Nhập đủ điểm từ 0 đến '+fmt744(j.r.cap!)+' (tối đa 2 chữ số thập phân).'}</b>
 <button type="button" className={btn} disabled={!ok||busy||!dirty} onClick={save}>Lưu điểm</button></div>
 {d.rev>0&&d.points&&<div hidden={dirty}><Return747 key={j.a.id+'_'+d.rev} j={j} d={d} send={async(...args)=>{await send(...args);open({...d,slip:args[1]||undefined})}} lock={wait}/></div>}
 {dirty&&<p>Chưa lưu. Hãy lưu trước khi đổi lớp, lập lại sổ hoặc rời trang.</p>}</>}
 <p role="status">{msg}</p></section>
}
import katex746 from 'katex';
function Prompt746({text}:{text:string}){
 return <div className="whitespace-pre-wrap break-words">{text.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\])/g).map((s,i)=>{
 if(i%2===0||s.length>2500)return s;
 const k=s.startsWith('$')&&!s.startsWith('$$')?1:2;
 try{return <span key={i} dangerouslySetInnerHTML={{__html:katex746.renderToString(s.slice(k,-k),{trust:false,throwOnError:true,maxExpand:500,maxSize:8})}}/>}catch{return s}
 })}</div>
}

async function read746({a}:Job746){
 const {db}=await import('../firebase');
 const {doc,getDocFromServer}=await import('firebase/firestore');
 return (await getDocFromServer(doc(db,'examRooms',a.room,'papers746',a.id))).data() as Paper746;
}
async function write746({a}:Job746,d:Paper746){
 const {db}=await import('../firebase');
 const {doc,runTransaction}=await import('firebase/firestore');
 const ref=doc(db,'examRooms',a.room,'papers746',a.id);
 await runTransaction(db,async tx=>{
   const paper=(await tx.get(ref)).data();
   if(!paper||paper.time!==a.time||paper.rev!==d.rev-1)throw Error('stale');
   if(a.uid){
     const card=doc(db,'examRooms',a.room,'returns747',a.id);
     const oldCard=(await tx.get(card)).data();
     if((oldCard?.stamp||'')!==(d.slip?.stamp||''))throw Error('stale');
     if(oldCard)tx.delete(card);
   }
   tx.update(ref,{rev:d.rev,points:d.points,note:d.note});
 });
}
type Send747=(j:Job746,s:Slip747|null,rev:number,stamp:string)=>Promise<void>;
function Return747({j,d,send,lock}:{j:Job746;d:Paper746;send:Send747;lock:(b:boolean)=>void}){
 const [live,set]=useState(d.slip),[text,edit]=useState(d.slip?.feedback||''),[peek,show]=useState(false),[busy,wait]=useState(false),[msg,info]=useState('');
 const s:Slip747={room:j.r.code,title:j.r.title,time:j.a.time,rev:d.rev,points:d.points!,base:j.a.base!,cap:j.r.cap!,max:j.a.max,feedback:text.trim(),stamp:''};
 const can=!!j.a.uid&&!d.unreadable;
 async function change(publish:boolean){
   if(!confirm(publish?'Công bố phiếu cho '+j.a.name+' ('+j.a.sid+')?':'Thu hồi phiếu trên web? Bản đã tải hoặc chụp vẫn còn.'))return;
   lock(true);wait(true);info('');
   try{
    const next=publish?{...s,stamp:crypto.randomUUID()}:null;
    await send(j,next,d.rev,live?.stamp||'');set(next||undefined);info(next?'Đã công bố phiếu.':'Đã thu hồi phiếu trên web.');
   }catch{info('Chưa xác nhận được thay đổi. Hãy mở lại bài và kiểm tra quyền hoặc kết nối.')}
   finally{lock(false);wait(false)}
 }
 return <section className="rounded-xl p-4 bg-teal-50 space-y-3 border border-teal-200">
 <h3 className="font-bold text-teal-900">Trả bài · {d.unreadable?'Chưa đọc được trạng thái':live?'Đã công bố':'Chưa công bố'}</h3>
 <p>{j.a.name} · {j.a.sid} · {j.a.cls}</p>
 <label className="block">Nhận xét gửi học sinh<textarea className="bg-white w-full rounded-xl p-3 mt-1" rows={3} maxLength={1500} disabled={busy} placeholder="Nêu điều em đã làm tốt và một việc cần sửa…" value={text} onChange={e=>{edit(e.target.value);show(false);info('')}}/></label>
 <p className="text-xs">Ghi chú riêng không xuất hiện trên phiếu. Nhận xét chỉ lưu khi công bố. Lưu lại điểm hoặc ghi chú riêng sẽ thu hồi phiếu và xóa nhận xét đã công bố.</p>
 {!can&&<p>{j.a.uid?'Kiểm tra quyền đọc returns747.':'Lượt khách chỉ hỗ trợ tải phiếu để gửi riêng.'}</p>}
 <div className="flex flex-wrap gap-2">
 <button type="button" className="bg-white rounded-xl px-3 py-2 font-bold" onClick={()=>show(!peek)}>{peek?'Đóng xem trước':'Xem trước phiếu'}</button>
 {live&&<button type="button" disabled={busy} className="bg-white text-rose-800 p-2 rounded-xl" onClick={()=>change(false)}>Thu hồi</button>}</div>
 {peek&&<><SlipView747 value={s}/><div className="flex gap-2 flex-wrap">
 <button type="button" className="bg-white p-2 rounded-xl" onClick={()=>download747(s,j.a.name+' · '+j.a.sid+' · '+j.a.cls)}>Tải phiếu TXT</button>
 {can&&<button type="button" className="bg-teal-800 text-white p-2 rounded-xl font-semibold" disabled={busy} onClick={()=>change(true)}>{live?'Cập nhật phiếu':'Công bố điểm'}</button>}</div></>}
 <p role="status">{msg}</p></section>
}
async function send747(j:Job746,s:Slip747|null,rev:number,stamp:string){
 const {db}=await import('../firebase');
 const {doc,runTransaction}=await import('firebase/firestore');
 const a=j.a;
 const ref=doc(db,'examRooms',a.room,'returns747',a.id);
 await runTransaction(db,async tx=>{
  const paper=(await tx.get(doc(db,'examRooms',a.room,'papers746',a.id))).data();
  const prev=(await tx.get(ref)).data();
  if(!a.uid||paper?.time!==a.time||paper?.rev!==rev||(prev?.stamp||'')!==stamp)throw Error('stale');
  if(s)tx.set(ref,{...s,uid:a.uid});else tx.delete(ref);
 });
}

async function open747(j:Job746){
 const d=await read746(j);
 if(!d||!j.a.uid)return d;
 const {db}=await import('../firebase');
 const {doc,getDocFromServer}=await import('firebase/firestore');
 try{
  const snap=await getDocFromServer(doc(db,'examRooms',j.a.room,'returns747',j.a.id));
  return {...d,slip:snap.data() as Slip747|undefined};
 }catch{return {...d,unreadable:true}}
}
type Book748=ReturnType<typeof book744>;
type Row748=Book748['rows'][number];
function series748(book:Book748,row:Row748){
 return row.cells.map((c,i)=>({c,i,r:book.rooms[i],time:c.picked?.time||0})).sort((x,y)=>(x.time||Infinity)-(y.time||Infinity)||x.r.code.localeCompare(y.r.code));
}
async function analyze748(book:Book748,row:Row748,read:Reader745){
 const groups=new Map<string,Count745>(), missing:string[]=[],failed:string[]=[],partial:string[]=[];
 const seen:ReturnType<typeof report745>['items']=[];
 const errors:(ReturnType<typeof report745>['items'][number]&{code:string})[]=[];
 const scored=series748(book,row).filter(x=>x.c.score!==null);
 let used=0;
 async function one(x:typeof scored[number]){
  const {i,r,c}=x;
  try{
   const data=await read(r.code,c.picked!.id);
   const report=report745({...book,rows:[row]},i,data,true);
   if(!report.used){missing.push(r.code);return}
   if(report.unknown)partial.push(r.code);
   used++;
   for(const [k,v] of report.groups){
    const g=groups.get(k)||{D:0,S:0,B:0};
    g.D+=v.D;g.S+=v.S;g.B+=v.B;groups.set(k,g);
   }
   seen.push(...report.items);
   for(const q of report.items)if(q.S||q.B)errors.push({...q,code:r.code});
  }catch{failed.push(r.code)}
 }
 for(let i=0;i<scored.length;i+=3)await Promise.all(scored.slice(i,i+3).map(one));
 return {seen,used,missing,failed,partial,errors:errors.sort((a,b)=>a.code.localeCompare(b.code)||a.id.localeCompare(b.id)),
 groups:Array.from(groups).sort((a,b)=>rate745(a[1])-rate745(b[1])||a[0].localeCompare(b[0],'vi'))};
}
type Analysis748=Awaited<ReturnType<typeof analyze748>>;
function advice748(v:Count745){
 if(total745(v)<3)return 'Ít dữ liệu · cần kiểm tra thêm';
 if(v.B>v.S)return 'Làm lại các ý bỏ trống trước';
 if(rate745(v)<50)return 'Ôn lại kiến thức và làm lại câu sai';
 return v.S+v.B?'Xem lại từng lỗi':'Duy trì luyện tập';
}
async function file748(book:Book748,row:Row748,data:Analysis748|null){
 const X=await import('xlsx'),wb=X.utils.book_new();
 function sheet(name:string,grid:(string|number|null)[][],widths:number[]){
 const ws=X.utils.aoa_to_sheet(grid);ws['!cols']=widths.map(wch=>({wch}));X.utils.book_append_sheet(wb,ws,name)
 }
 sheet('Ho so',[['Học sinh',row.s.fullName],['Lớp',book.cls],['Mã học sinh',row.s.studentId],['Chọn lượt',policy744[book.policy]],['Điểm trung bình / 10',row.avg],['Bài có điểm',row.n],['Bài đã chọn',book.rooms.length],['Bài có chi tiết dùng được',data?.used??'Chưa tải'],['Thiếu chi tiết phù hợp',data?.missing.join(', ')||''],['Lỗi đọc',data?.failed.join(', ')||''],['Khớp một phần',data?.partial.join(', ')||''],['Phạm vi','Chỉ phần khách quan. Mỗi ý đúng sai tính riêng, kể cả bỏ trống.']],[32,80]);
 sheet('Diem tung bai',[['Phòng','Bài','Thời điểm nộp','Lượt hợp lệ','Trạng thái','Điểm gốc','Tối đa','Thang 10'],...series748(book,row).map(({r,c,time})=>[r.code,r.title,time?new Date(time).toLocaleString('vi-VN'):'',c.valid.length,c.status,c.score===null?null:c.picked!.score,c.score===null?null:c.picked!.max,c.score])],[14,40,27,16,20,14,12,13]);
 if(data){
 sheet('Theo chuong',[['Chương','Lượt gặp','Đúng','Sai','Trống','% đúng','Gợi ý'],...data.groups.map(([k,v])=>[k,total745(v),v.D,v.S,v.B,rate745(v),advice748(v)])],[40,12,10,10,10,12,52]);
 sheet('Can xem lai',[['Phòng','Chương','Mã câu','Dạng / ý','Mức','Kết quả','Đề bài'],...data.errors.map(q=>[q.code,q.chapter,q.id,q.label,q.level,q.S?'Sai':'Bỏ trống',q.prompt])],[14,36,22,20,12,14,85]);
 }
 X.writeFile(wb,'Ho_so_'+row.s.studentId.replace(/[^a-z0-9_-]/gi,'_')+'.xlsx')
}
function Profile748({book,row,read,close,bank,send}:{bank:Question[];send:Delivery749;book:Book748;row:Row748;read:Reader745;close:()=>void}){
 const [data,set]=useState<Analysis748|null>(null),[busy,wait]=useState(false),[err,say]=useState('');
 const series=series748(book,row),scores=series.flatMap(x=>x.c.score===null?[]:[x.c.score]);
 const diff=scores.length>=2?round744(scores[scores.length-1]-scores[0]):null;
 const btn='rounded-xl py-2 px-3 bg-white text-sm font-bold text-blue-900 cursor-pointer disabled:opacity-50';
 async function run(work:()=>Promise<void>){wait(true);say('');try{await work()}catch{say('Chưa hoàn tất. Vui lòng thử lại.')}finally{wait(false)}}
 return <section id="profile748" className="my-3 rounded-2xl border border-slate-200 overflow-hidden bg-white text-sm text-slate-800">
 <header className="p-4 bg-blue-950 text-white space-y-3">
 <div className="flex flex-wrap gap-2 justify-between items-center"><div><p className="text-xs">HỒ SƠ HỌC TẬP　/　{book.cls} · {row.s.studentId}</p><b className="text-xl">{row.s.fullName}</b></div><button type="button" className={btn} onClick={close}>Đóng hồ sơ</button></div>
 <div className="flex flex-wrap gap-4">{[['Trung bình',fmt744(row.avg)],['Bài có điểm',row.n+'/'+series.length],['Gần nhất',fmt744(scores[scores.length-1]??null)],['Cuối − đầu',diff===null?'—':(diff>0?'+':'')+fmt744(diff)]].map(([k,v])=><div key={k}><p className="text-xs">{k}</p><b className="text-xl">{v}</b></div>)}</div>
 <p className="text-xs">{policy744[book.policy]} · Thang 10 · Chênh lệch giữa hai bài có thể phụ thuộc độ khó.</p></header>
 <div className="p-4 space-y-3">
 <b>Điểm theo thời gian nộp</b>
 <p className="text-xs">Từ cũ đến mới. Chọn một bài để xem chi tiết. Bài chưa có điểm không tính vào trung bình.</p>
 {series.map(({r,c,time})=><details key={r.code} className="border-b pb-2"><summary className="cursor-pointer">
 <span className="font-semibold">{r.title}</span> · {r.code}
 {c.score===null?<b className="block text-amber-800">{c.status}</b>:<span className="flex items-center gap-3"><span className="flex-1 bg-slate-100 rounded-full h-3"><span className="block rounded-full h-3" style={{width:c.score*10+'%',background:c.score<5?'#c2410c':'#0d9488'}}/></span><b>{fmt744(c.score)}</b></span>}</summary>
 <p className="p-2 text-xs">{time?new Date(time).toLocaleString('vi-VN')+' · ':''}{c.valid.length} lượt hợp lệ · {c.score===null?c.status:fmt744(c.picked!.score)+' / '+fmt744(c.picked!.max)+' điểm gốc'}</p></details>)}
 <div className="flex gap-2 flex-wrap"><button type="button" disabled={busy||!row.n} className="bg-teal-800 text-white rounded-xl px-3 py-2 font-semibold disabled:opacity-50" onClick={()=>run(async()=>set(await analyze748(book,row,read)))}>{data?'Tải lại phân tích':'Phân tích theo chương'}</button>
 <button type="button" disabled={busy} className={btn+' border'} onClick={()=>run(()=>file748(book,row,data))}>{data?'Excel hồ sơ':'Excel điểm'}</button></div>
 <p role="status">{busy?'Đang xử lý…':err}</p>
 {data&&<><b>Phần khách quan · {data.used}/{row.n} bài có chi tiết dùng được</b>
 <p className="text-xs">Mỗi câu hoặc ý Đúng/Sai tính một lượt, kể cả bỏ trống. Dưới 3 lượt chỉ dùng để tham khảo.</p>
 {data.missing.length>0&&<p>Thiếu chi tiết phù hợp · {data.missing.join(', ')}</p>}
 {data.partial.length>0&&<p>Chỉ khớp một phần · {data.partial.join(', ')}</p>}
 {data.failed.length>0&&<p>Chưa đọc được · {data.failed.join(', ')}. Kiểm tra mạng và quyền chủ phòng.</p>}
 {data.groups.length>0&&<Practice749 key={JSON.stringify(data.seen.map(q=>[q.id,q.S,q.B]))} bank={bank} data={data} row={row} book={book} send={send}/>}
 {data.groups.map(([k,v])=><details key={k} className="bg-slate-50 rounded-xl p-3">
 <summary className="cursor-pointer"><b>{k} · {fmt744(rate745(v))}% đúng</b><p>Đúng {v.D} · Sai {v.S} · Trống {v.B}</p><p className="text-teal-800">{advice748(v)}</p></summary>
 {data.errors.filter(q=>q.chapter===k).map(q=><div key={JSON.stringify([q.code,q.id,q.part])} className="mt-2 rounded-lg bg-white p-3 overflow-auto"><b className="text-xs">{q.code} · {q.id} · {q.label} · {q.S?'Sai':'Bỏ trống'}</b><Prompt746 text={q.prompt}/></div>)}</details>)}</>}
 </div></section>
}
type Pool749=Q749&{id:string;rank:number;priority:number};
type Delivery749=(a:Attempt744,t:Task749|null)=>Promise<void>;
const short749=(s:string)=>fold744(s).replace(/^chuong\s+[ivx0-9]+\s*[:.\-–]?\s*/,'').replace(/\s+/g,'');
function pool749(bank:Question[],data:Analysis748,k:string,repeat:boolean){
 const miss=data.errors.filter(x=>x.chapter===k),lessons=new Set(miss.map(x=>x.lesson).filter(Boolean));
 const ids=new Set(data.seen.filter(x=>x.chapter===k).map(x=>x.chapterId).filter(Boolean));
 const used=new Set(data.seen.map(x=>x.id)),stem=(s:string)=>s.replace(/\s+/g,'').normalize('NFC');
 const old=new Set(data.seen.map(x=>stem(x.prompt)));
 const unique=new Set<string>(),pool:Pool749[]=[];
 for(const q of bank){
  if(!q.id||q.type!=='mcq'||!q.prompt?.trim()||!q.options||q.options.length!==4||!Number.isInteger(q.correctOptionIndex)||q.correctOptionIndex!<0||q.correctOptionIndex!>3||q.images?.length||q.preservedOmmlMap&&Object.keys(q.preservedOmmlMap).length)continue;
  if(!ids.has(q.chapterId)&&short749(q.chapterTitle||TOAN_9_CHAPTERS.find(x=>x.id===q.chapterId)?.title||q.chapterId||'')!==short749(k))continue;
  const key=stem(q.prompt);
  if(unique.has(key)||unique.has('id:'+q.id)||(!repeat&&(used.has(q.id)||old.has(key))))continue;
  const options=q.options.map((x,i)=>x?.trim().replace(new RegExp('^'+'ABCD'[i]+'[.)]\\s+'),''));
  if(options.some(x=>!x)||new Set(options.map(stem)).size!==4||/hình (vẽ|bên|sau|dưới)|bảng (sau|dưới)|\[image|<img/i.test([q.prompt,...options].join(' ')))continue;
  const rank=['NB','TH','VD','VDC'].indexOf(q.difficulty);if(rank<0)continue;
  unique.add(key);unique.add('id:'+q.id);
  pool.push({id:q.id,rank,priority:lessons.has(q.lessonId||'')?0:1,level:q.difficulty,prompt:q.prompt,options,answer:q.correctOptionIndex!,why:q.explanation||''})
 }
 return pool.sort((x,y)=>x.priority-y.priority||x.rank-y.rank);
}
function suggest749(pool:Pool749[],n:number,weak:boolean){
 const plan=weak?[0,0,1,0,1,2,0,1,2,2]:[0,1,2,0,1,2,1,2,2,3];
 const result:Pool749[]=[];
 for(const level of plan.slice(0,n)){
  const v=pool.filter(q=>!result.includes(q)).sort((a,b)=>Math.abs(a.rank-level)-Math.abs(b.rank-level))[0];
  if(v)result.push(v)
 }
 return result.sort((a,b)=>a.rank-b.rank)
}
function Practice749({bank,data,book,row,send}:{bank:Question[];data:Analysis748;book:Book748;row:Row748;send:Delivery749}){
 const choices=data.groups.filter(([k])=>k!=='Chưa phân chương');
 const [k,pick]=useState(choices.find(([,v])=>total745(v)>=3&&v.S+v.B>0)?.[0]||choices[0]?.[0]||'');
 const [n,count]=useState(5),[repeat,allow]=useState(false),[items,set]=useState<Pool749[]>([]),[msg,say]=useState(''),[busy,wait]=useState(false),[ix,select]=useState(0);
 const pool=useMemo(()=>pool749(bank,data,k,repeat),[bank,data,k,repeat]);
 const jobs=series748(book,row).filter(x=>x.c.score!==null&&x.c.picked?.uid).reverse();
 const a=jobs[ix]?.c.picked;
 if(!k)return null;
 const v=choices.find(([name])=>name===k)![1];
 const btn='rounded-xl px-3 py-2 bg-white text-blue-900 border text-sm font-bold disabled:opacity-50';
 function clear(){say('');set([])}
 function swap(i:number){
  const free=pool.filter(x=>!items.includes(x)),q=items[i];
  const same=free.filter(x=>x.rank===q.rank);
  const next=(same.length?same:free).sort((x,y)=>(pool.indexOf(x)-pool.indexOf(q)+pool.length)%pool.length-(pool.indexOf(y)-pool.indexOf(q)+pool.length)%pool.length)[0];
  if(next){set(items.map((x,j)=>i===j?next:x).sort((x,y)=>x.rank-y.rank));say('Đã đổi câu trong bản xem trước.')}
 }
 async function deliver(remove:boolean){
  if(!a||!confirm((remove?'Thu hồi bài luyện':'Giao bài và thay bộ luyện trước nếu có')+' cho '+row.s.fullName+' · '+row.s.studentId+' · '+a.room+'?'))return;
  wait(true);say('');
  try{
   const task={chapter:k,stamp:crypto.randomUUID(),items:items.map(({prompt,options,level,answer,why})=>({prompt,options,level,answer,why}))};
   await send(a,remove?null:task);say(remove?'Đã thu hồi bộ luyện.':'Đã giao. Học sinh nhập mã '+a.room+' và chọn Bài luyện của em.')
  }catch{say('Chưa xác nhận được. Kiểm tra mạng, quyền chủ phòng và quy tắc practice749.')}
  finally{wait(false)}
 }
 function print(){
  const w=window.open('','_blank');
  if(!w){say('Cho phép mở cửa sổ để in.');return}
  w.opener=null;w.document.title='Phiếu luyện tập';
  document.querySelectorAll('style,link[rel="stylesheet"]').forEach(x=>w.document.head.append(x.cloneNode(true)));
  const h=w.document.createElement('h1');h.textContent='TOÁN 9 · '+k+' — '+row.s.fullName+' · '+book.cls;h.style.cssText='font-size:18px;font-weight:bold;margin:15px';w.document.body.append(h);
  document.querySelectorAll('#practice749 .print749').forEach(x=>{const c=x.cloneNode(true) as HTMLElement;c.style.cssText='break-inside:avoid;margin:16px;font-size:14px';w.document.body.append(c)});
  const b=w.document.createElement('button');b.textContent='In / Lưu PDF';b.style.cssText='color:white;background:#164e63;padding:10px;margin:15px';b.onclick=()=>w.print();w.document.body.prepend(b);
  const style=w.document.createElement('style');style.textContent='@media print{html,body{background:white!important;color:black!important;font-family:Arial}.print749{line-height:1.45}button{display:none} @page{margin:17mm}}';w.document.head.append(style)
 }
 return <fieldset disabled={busy} id="practice749" className="bg-blue-50 rounded-xl p-3 space-y-3 min-w-0">
 <h3 className="font-bold text-lg">Luyện tập cá nhân</h3>
 <p>Ưu tiên chương có tỉ lệ đúng thấp và ít nhất 3 lượt. Có thể đổi chương trước khi soạn.</p>
 <select aria-label="Chương luyện tập" className={btn+' max-w-full'} value={k} onChange={e=>{pick(e.target.value);clear()}}>{choices.map(([x])=><option key={x}>{x}</option>)}</select>
 <p>Đúng {v.D}/{total745(v)} · Có {pool.length} câu trắc nghiệm phù hợp. Kiểm tra đề và hình trước khi giao.</p>
 <label><input type="checkbox" checked={repeat} onChange={e=>{allow(e.target.checked);clear()}}/> Cho phép câu đã gặp trong dữ liệu hiện có</label>
 <div className="flex gap-2 flex-wrap"><select className={btn} aria-label="Số câu" value={n} onChange={e=>{count(+e.target.value);clear()}}>{[3,5,8,10].map(x=><option value={x} key={x}>{x} câu</option>)}</select>
 <button className={btn} type="button" disabled={!pool.length} onClick={()=>{set(suggest749(pool,n,rate745(v)<50));say('')}}>Tạo bộ luyện</button></div>
 {items.length>0&&<><b className="block">Xem trước · {items.length}/{n} câu</b>
 {items.map((q,i)=><article key={q.id} className="bg-white rounded-xl p-3 space-y-2">
 <div className="print749"><b>Câu {i+1} · {q.level}</b><Stem749 q={q}/>{q.options.map((x,j)=><Prompt746 key={j} text={'ABCD'[j]+'. '+x}/>)}</div>
 <details><summary className="cursor-pointer">Đáp án và giải thích</summary><Answer749 q={q}/></details>
 <button type="button" className={btn} disabled={pool.length===items.length} onClick={()=>swap(i)}>Đổi câu</button></article>)}
 <button type="button" className={btn} onClick={print}>In phiếu không đáp án</button></>}
 {a?<><p>Giao theo tài khoản đã nộp bài. Mỗi lượt giữ một bộ luyện. Chỉ giao câu dùng để ôn, vì bộ luyện có sẵn đáp án để tự kiểm tra.</p>
 <select aria-label="Lượt nhận bài" value={ix} className={btn+' max-w-full'} onChange={e=>{select(+e.target.value);say('')}}>{jobs.map(({r,c},i)=><option key={r.code} value={i}>{r.code} · {new Date(c.picked!.time).toLocaleString('vi-VN')}</option>)}</select>
 <div className="flex flex-wrap gap-2"><button type="button" disabled={!items.length} className="bg-teal-800 text-white px-3 py-2 rounded-xl disabled:opacity-50" onClick={()=>deliver(false)}>Giao bài cho {row.s.fullName}</button>
 <button type="button" className={btn} onClick={()=>deliver(true)}>Thu hồi bài luyện</button></div></>:<p>Không có lượt đăng nhập phù hợp. Dùng phiếu in để giao riêng.</p>}
 <p role="status">{busy?'Đang xử lý…':msg}</p></fieldset>
}

async function deliver749(a:Attempt744,t:Task749|null){
 const {db}=await import('../firebase');
 const {doc,deleteDoc,setDoc}=await import('firebase/firestore');
 const ref=doc(db,'examRooms',a.room,'practice749',a.id);
 if(t)await setDoc(ref,{...t,uid:a.uid,time:a.time});else await deleteDoc(ref)
}

function Teacher710({local,email}:{local:boolean;email:string}){
 return <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2 text-sm text-slate-800">
 <b className="block">Đồng bộ sổ điểm · V07.4.10</b>
 {local?<><b className="text-amber-800">Phiên nội bộ · chưa dùng được chấm tự luận và trả bài trực tuyến theo tài khoản.</b>
 <p>Để dùng các tính năng này, đăng xuất rồi chọn Google với email đã được cấp quyền giáo viên. Kiểm tra lớp được phân công và tạo phòng thử mới. Phòng cũ vẫn thuộc tài khoản đã tạo.</p></>:
 <><p className="break-all">Tài khoản Google · {email}</p>
 <p>Chỉ dùng phòng do chính tài khoản này tạo. Kiểm tra Rules với lớp thử trước khi giao bài. Học sinh cần đăng nhập Google trước lúc vào thi để nhận phiếu trực tuyến.</p></>}
 </section>
}
type Job711={r:Room744;a:Attempt744};
type Source711='papers746'|'analysis745'|'returns747'|'practice749';
type Read711=(j:Job711,k:Source711)=>Promise<any>;
type Line711={name:string;sid:string;time:number;submission:string;paper:string;mark:string;detail:string;slip:string;practice:string;notes:string[];urgent:boolean};
async function review711(j:Job711,read:Read711):Promise<Line711>{
 const {r,a}=j,notes:string[]=[];
 const line:Line711={name:a.name,sid:a.sid,time:a.time,submission:'Đã nộp',paper:'Không áp dụng',mark:'Điểm khách quan',detail:'—',slip:'Không áp dụng',practice:'—',notes,urgent:false};
 function flag(s:string){line.urgent=true;notes.push(s)}
 const denied=Symbol();
 async function get(k:Source711){
  try{return await read(j,k)}catch{return denied}
 }
 const [paper,detail,slip,practice]=await Promise.all([r.essay?get('papers746'):null,get('analysis745'),r.essay&&a.uid?get('returns747'):null,a.uid?get('practice749'):null]);
 const same=(x:any)=>x&&x.time===a.time;
 const mine=(x:any)=>same(x)&&x.uid===a.uid;
 const missing='Chưa đọc được';
 if(!a.uid){line.practice='Lượt khách';if(r.essay)line.slip='Lượt khách';notes.push('Gửi riêng bằng phiếu tải xuống hoặc bản in.')}
 if(r.essay){
  line.mark='Chưa xác nhận';
  if(paper===denied){line.paper=missing;flag('Kiểm tra kết nối và quyền đọc bài tự luận.')}
  else if(!paper){line.paper='Thiếu bản lưu';flag('Có điểm tổng nhưng thiếu tệp tự luận. Kiểm tra bản sao của học sinh, không tự cho 0.')}
  else if(!usable746(a,r,paper)){line.paper='Không khớp';flag('Đối chiếu thời gian nộp, cấu trúc bài và thang điểm.')}
  else{
   const blanks=paper.items.filter((x:any)=>!x.text.trim()).length;
   line.paper=blanks?'Đã lưu · trống '+blanks+'/'+paper.items.length:'Đã lưu đủ văn bản';
   if(blanks)notes.push('Mở bài để kiểm tra phần để trống.');
   if(paper.rev===0){line.mark='Chờ chấm';notes.push('Mở bài trong Chấm tự luận.')}
   else{
    const graded=apply746({...a,graded:false},r,paper);
    if(graded.graded){line.mark=fmt744(graded.score)+' / '+fmt744(a.max);
     if(!a.graded||graded.score!==a.score)flag('Điểm khác bản trong sổ. Lập lại sổ trước khi xuất Excel.')}
    else flag('Điểm tự luận không hợp lệ. Kiểm tra lại bài.')
   }
  }
  if(a.uid){
   if(slip===denied){line.slip=missing;flag('Kiểm tra quyền đọc phiếu.')}
   else if(!slip){line.slip='Chưa có phiếu';if(paper?.rev>0)notes.push('Có thể công bố phiếu sau khi soát điểm.')}
   else if(!mine(slip)||!paper||paper===denied||!usable746(a,r,paper)||!paper.rev||!apply746({...a,graded:false},r,paper).graded||slip.rev!==paper.rev||slip.max!==a.max||slip.base!==a.base||slip.cap!==r.cap||JSON.stringify(slip.points)!==JSON.stringify(paper.points)){
    line.slip='Cần đối chiếu';flag('Chưa xác nhận phiếu khớp điểm và lượt thi. Kiểm tra trước khi gửi lại.')
   }else line.slip='Đã công bố'
  }
 }
 if(detail===denied){line.detail=missing;flag('Kiểm tra quyền đọc phân tích hoặc mạng.')}
 else if(!detail){line.detail='Không có dữ liệu';notes.push('Không suy ra câu sai từ điểm tổng. Đề chỉ có tự luận có thể không có dữ liệu này.')}
 else if(!same(detail)||!Array.isArray(detail.items)||!detail.items.length){line.detail='Không khớp';flag('Đối chiếu dữ liệu từng câu.')}
 else line.detail=detail.items.length+' câu / ý';
 if(a.uid){
  if(practice===denied){line.practice=missing;flag('Kiểm tra mạng và quyền get của chủ phòng tại practice749.')}
  else if(!practice)line.practice='Chưa có bộ luyện';
  else if(!mine(practice)||!Array.isArray(practice.items)||!practice.items.length){line.practice='Không khớp';flag('Kiểm tra người nhận và lượt giao.')}
  else line.practice='Đã giao · '+practice.items.length+' câu'
 }
 return line
}
async function scan711(book:Book748,i:number,read:Read711){
 const r=book.rooms[i],lines:Line711[]=[],jobs:Job711[]=[];
 for(const row of book.rows){
  const c=row.cells[i];
  if(c.status==='Đối chiếu'||!c.valid.length){
   lines.push({name:row.s.fullName,sid:row.s.studentId,time:0,submission:c.status,paper:'—',mark:'—',detail:'—',slip:'—',practice:'—',urgent:['Đối chiếu','Bị khóa'].includes(c.status),notes:[c.status==='Đối chiếu'?'Kiểm tra mã, họ tên và điểm trước khi xử lý.':'Chưa có lượt nộp hợp lệ.']});
  }else for(const a of c.valid)jobs.push({r,a})
 }
 for(let x=0;x<jobs.length;x+=3)lines.push(...await Promise.all(jobs.slice(x,x+3).map(j=>review711(j,read))));
 return {r,lines:lines.sort((a,b)=>Number(b.urgent)-Number(a.urgent)||a.sid.localeCompare(b.sid,'vi',{numeric:true})||a.time-b.time),count:jobs.length,at:Date.now(),exceptions:book.exceptions.filter(x=>x.room===r.code).length}
}
type Scan711=Awaited<ReturnType<typeof scan711>>;
async function excel711(s:Scan711,cls:string){
 const X=await import('xlsx'),w=X.utils.book_new();
 const grid=[['Lớp','Phòng','Mã HS','Họ tên','Nộp lúc','Trạng thái','Tự luận','Điểm gốc / tối đa','Chi tiết','Trả bài','Bài luyện','Cần kiểm tra','Gợi ý'],...s.lines.map(x=>[cls,s.r.code,x.sid,x.name,x.time?new Date(x.time).toLocaleString('vi-VN'):'',x.submission,x.paper,x.mark,x.detail,x.slip,x.practice,x.urgent?'Có':'',x.notes.join(' ')])];
 const sh=X.utils.aoa_to_sheet(grid);sh['!cols']=[12,14,16,25,25,18,28,23,24,22,24,18,90].map(wch=>({wch}));sh['!autofilter']={ref:sh['!ref']!};X.utils.book_append_sheet(w,sh,'Kiem tra');
 X.utils.book_append_sheet(w,X.utils.aoa_to_sheet([['Thời điểm kiểm tra',new Date(s.at).toLocaleString('vi-VN')],['Tên bài',s.r.title],['Lượt nộp đã kiểm tra',s.count],['Lượt ngoài sổ cần đối chiếu',s.exceptions],['Phạm vi','Ảnh chụp trạng thái. Không xác nhận học sinh đã xem phiếu hoặc làm bài luyện.']]),'Pham vi');
 X.writeFile(w,'Kiem_tra_'+cls+'_'+s.r.code+'.xlsx')
}
function Flow711({book,read}:{book:Book748;read:Read711}){
 const [i,choose]=useState(0),[s,set]=useState<Scan711|null>(null),[busy,wait]=useState(false),[mode,filter]=useState('all'),[q,search]=useState(''),[err,say]=useState('');
 const list=s?.lines.filter(x=>fold744(x.name+' '+x.sid).includes(fold744(q))&&(mode==='all'||mode==='risk'&&x.urgent||mode==='pending'&&x.mark==='Chờ chấm'||mode==='missing'&&!x.time||mode==='sent'&&x.slip==='Đã công bố'))||[];
 const btn='rounded-xl border bg-white p-2 text-sm font-bold text-blue-900 max-w-full';
 async function run(download=false){
  wait(true);say('');
  try{if(download&&s)await excel711(s,book.cls);else{set(null);filter('all');search('');set(await scan711(book,i,read))}}
  catch{say(download?'Không xuất được Excel.':'Chưa hoàn tất. Kiểm tra kết nối rồi thử lại.')}finally{wait(false)}
 }
 return <section className="rounded-2xl border border-blue-200 bg-blue-50 p-4 space-y-3 text-sm text-slate-800">
 <h3 className="font-bold text-lg">Kiểm tra nộp và trả bài</h3>
 <p>Đọc từng lượt nộp của lớp {book.cls} trong một phòng. Không sửa điểm. Lập lại sổ nếu vừa có bài nộp mới.</p>
 <div className="flex gap-2 flex-wrap"><select aria-label="Chọn phòng kiểm tra" value={i} disabled={busy} className={btn} onChange={e=>{choose(+e.target.value);set(null);say('')}}>{book.rooms.map((r,n)=><option key={r.code} value={n}>{r.code} · {r.title}</option>)}</select>
 <button type="button" className="bg-blue-900 rounded-xl p-2 text-white font-bold" disabled={busy} onClick={()=>run()}>{s?'Kiểm tra lại':'Kiểm tra phòng'}</button></div>
 <p role="status">{busy?'Đang xử lý…':err}</p>
 {s&&<><div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{[['Lượt đã nộp',s.count],['Dòng cần kiểm tra',s.lines.filter(x=>x.urgent).length],['Chờ chấm',s.lines.filter(x=>x.mark==='Chờ chấm').length],['Đã công bố',s.lines.filter(x=>x.slip==='Đã công bố').length]].map(([k,v])=><div key={k} className="rounded-xl p-3 bg-white text-xs">{k}<b className="block text-xl">{v}</b></div>)}</div>
 <p className="text-xs">Kiểm tra lúc {new Date(s.at).toLocaleTimeString('vi-VN')}. Bấm kiểm tra lại sau khi chấm, giao hoặc thu hồi. Đã giao không xác nhận học sinh đã mở. {s.exceptions>0&&'Có '+s.exceptions+' lượt cần đối chiếu ngoài sổ.'}</p>
 <div className="flex gap-2 flex-wrap"><input aria-label="Tìm trong báo cáo" className={btn} placeholder="Họ tên hoặc mã HS" value={q} onChange={e=>search(e.target.value)}/>
 <select className={btn} aria-label="Lọc báo cáo" value={mode} onChange={e=>filter(e.target.value)}><option value="all">Tất cả</option><option value="risk">Cần kiểm tra</option><option value="pending">Chờ chấm</option><option value="missing">Chưa có lượt hợp lệ</option><option value="sent">Đã công bố</option></select>
 <button className={btn} type="button" disabled={busy} onClick={()=>run(true)}>Excel toàn phòng</button></div>
 <div className="space-y-2 max-h-96 overflow-auto">{!list.length&&'Không có dòng phù hợp.'}{list.map((x,j)=><details key={x.sid+'_'+x.time+'_'+j} className="rounded-xl bg-white p-3">
 <summary className="cursor-pointer"><b>{x.name} · {x.sid}</b> · {x.submission} {x.time?new Date(x.time).toLocaleString('vi-VN'):''}<div className="mt-1 text-xs">{x.urgent&&<b className="text-amber-800">Cần kiểm tra · </b>}{x.paper} · {x.mark} · {x.slip}</div></summary>
 <p className="mt-2">Chi tiết khách quan · {x.detail}</p><p>Bài luyện · {x.practice}</p>{x.notes.map(n=><p key={n} className="text-amber-900">{n}</p>)}</details>)}</div></>}
 </section>
}

async function check711({a}:Job711,k:Source711){
 const {db}=await import('../firebase');
 const {getDocFromServer,doc}=await import('firebase/firestore');
 return (await getDocFromServer(doc(db,'examRooms',a.room,k,a.id))).data()
}
