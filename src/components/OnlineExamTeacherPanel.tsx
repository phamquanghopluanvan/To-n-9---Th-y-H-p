import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_CLASS_LIST,
  ClassStudentRecord,
  ExamConfig,
  ExamRoomParticipant,
  ExamRoomStartMode,
  MixedExamRoomDraft,
  OnlineExamRoom,
  SavedExamTemplate,
} from '../types/math';
import { TOAN_9_CHAPTERS } from '../data/toan9Curriculum';
import {
  BUILT_IN_EXAM_PRESETS,
  limit743,
  createOnlineExamRoom,
  deleteOnlineExamRoom,
  deleteRoomParticipant,
  deleteSavedExamTemplate,
  endOnlineExamRoom,
  fetchRoomParticipants,
  formatOnlineExamError,
  getEffectiveRoomStatus,
  normalizeRoomCode,
  reopenOnlineExamRoom,
  startOnlineExamRoom,
  subscribeMyExamRooms,
  subscribeMySavedExams,
  subscribeRoomParticipants,
  updateOnlineExamAnswerReview,
  updateOnlineExamCloseSchedule,
} from '../services/onlineExamService';
import { normalizeClassName, parseClassList, useAuth } from '../contexts/AuthContext';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Link2,
  Loader2,
  Play,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldOff,
  Square,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { exportExamRoomResultsToExcel } from '../services/excelExportService';

interface OnlineExamTeacherPanelProps {
  draftExamConfig?: ExamConfig | null;
  onClearDraftConfig?: () => void;
  draftMixedRoom?: MixedExamRoomDraft | null;
  onClearDraftMixedRoom?: () => void;
  onGoToExamBuilder?: () => void;
}

function toDatetimeLocalValue(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function formatDateTimeShort(ms: number): string {
  if (!ms) return '—';
  return new Date(ms).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDurationMMSS(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}p ${String(s).padStart(2, '0')}s`;
}

export const OnlineExamTeacherPanel: React.FC<OnlineExamTeacherPanelProps> = ({
  draftExamConfig,
  onClearDraftConfig,
  draftMixedRoom,
  onClearDraftMixedRoom,
  onGoToExamBuilder,
}) => {
  const { user, activeTeacherId, isAdmin, managedClasses, classrooms, classStudents, cloudSyncStatus, getActiveBranding } = useAuth();
  const activeBranding = getActiveBranding();
  const isBootstrappedAdmin = isAdmin && user?.email?.toLowerCase() === 'phamquanghopluanvan@gmail.com';

  // Firestore real-time state
  const [rooms, setRooms] = useState<OnlineExamRoom[]>([]);
  const [savedExams, setSavedExams] = useState<SavedExamTemplate[]>([]);
  const [selectedRoomCode, setSelectedRoomCode] = useState<string | null>(null);
  const [participants, setParticipants] = useState<ExamRoomParticipant[]>([]);

  // View toggle: monitor existing room vs create new room
  const [showCreateForm, setShowCreateForm] = useState<boolean>(
    Boolean(draftMixedRoom || draftExamConfig)
  );

  // Create room form state
  const [selectedSourceKey, setSelectedSourceKey] = useState<string>(
    draftMixedRoom ? 'mixed_draft' : draftExamConfig ? 'draft' : BUILT_IN_EXAM_PRESETS[1].id
  );
  const [examConfig, setExamConfig] = useState<ExamConfig>(() =>
    draftMixedRoom
      ? { ...draftMixedRoom.config }
      : draftExamConfig
        ? { ...draftExamConfig }
        : { ...BUILT_IN_EXAM_PRESETS[1].config }
  );
  const [roomTitle, setRoomTitle] = useState<string>(
    draftMixedRoom?.config.title || draftExamConfig?.title || BUILT_IN_EXAM_PRESETS[1].config.title
  );
  const [cap743,assign743]=useState(0);
  const [loaded743,loadedRoom743]=useState('');
  const [applyAllClasses, setApplyAllClasses] = useState<boolean>(true);
  const [selectedClasses, setSelectedClasses] = useState<string[]>(managedClasses || []);
  const [customClassesText, setCustomClassesText] = useState<string>('');
  const [durationMinutes, setDurationMinutes] = useState<number>(
    draftMixedRoom?.config.durationMinutes ||
      draftExamConfig?.durationMinutes ||
      BUILT_IN_EXAM_PRESETS[1].config.durationMinutes
  );
  const [startMode, setStartMode] = useState<ExamRoomStartMode>('manual');
  const [openAtInput, setOpenAtInput] = useState<string>(() =>
    toDatetimeLocalValue(Date.now() + 5 * 60 * 1000)
  );
  const [closeAtInput, setCloseAtInput] = useState<string>('');
  const [antiCheatEnabled, setAntiCheatEnabled] = useState<boolean>(true);
  const [maxViolations, setMaxViolations] = useState<number>(
    draftExamConfig?.maxViolations || 3
  );
  const [allowAnswerReview, setAllowAnswerReview] = useState<boolean>(false);

  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [copiedState, setCopiedState] = useState<{ roomCode: string; kind: 'code' | 'link' } | null>(
    null
  );
  const [confirmDeleteRoom, setConfirmDeleteRoom] = useState<string | null>(null);
  const [actionBusyCode, setActionBusyCode] = useState<string | null>(null);
  const [answerReviewBusyCode, setAnswerReviewBusyCode] = useState<string | null>(null);
  const [answerReviewError, setAnswerReviewError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [roomLifecyclePanel, setRoomLifecyclePanel] = useState<{
    roomCode: string;
    action: 'reopen' | 'schedule';
    closeMode: 'manual' | 'scheduled';
    closeAtInput: string;
    error: string | null;
  } | null>(null);

  // Live monitor filters & Excel export feedback
  const [monitorFilter, setMonitorFilter] = useState<'all' | 'in_progress' | 'submitted' | 'violated'>(
    'all'
  );
  const [monitorClassFilter, setMonitorClassFilter] = useState<string>('all');
  const [monitorSearch, setMonitorSearch] = useState('');
  const [excelExportNotice, setExcelExportNotice] = useState<string | null>(null);
  const [isRefreshingParticipants, setIsRefreshingParticipants] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  // Sync incoming draftExamConfig or draftMixedRoom
  useEffect(() => {
    if (draftMixedRoom) {
      setSelectedSourceKey('mixed_draft');
      setExamConfig({ ...draftMixedRoom.config });
      setRoomTitle(draftMixedRoom.config.title);
      setDurationMinutes(draftMixedRoom.config.durationMinutes);
      const nextViolations = draftMixedRoom.config.maxViolations ?? 3;
      setMaxViolations(nextViolations);
      setAntiCheatEnabled(nextViolations > 0);
      setShowCreateForm(true);
    }
  }, [draftMixedRoom]);

  useEffect(() => {
    if (draftExamConfig && !draftMixedRoom) {
      setSelectedSourceKey('draft');
      setExamConfig({ ...draftExamConfig });
      setRoomTitle(draftExamConfig.title);
      setDurationMinutes(draftExamConfig.durationMinutes);
      const nextViolations = draftExamConfig.maxViolations ?? 3;
      setMaxViolations(nextViolations);
      setAntiCheatEnabled(nextViolations > 0);
      setShowCreateForm(true);
    }
  }, [draftExamConfig, draftMixedRoom]);

  useEffect(() => {
    if (managedClasses && managedClasses.length > 0) {
      setSelectedClasses((prev) => (prev.length === 0 ? managedClasses : prev));
    }
  }, [managedClasses]);

  // Subscribe to teacher's rooms & saved exams
  useEffect(() => {
    if (!activeTeacherId) return;
    const unsubRooms = subscribeMyExamRooms(activeTeacherId, isBootstrappedAdmin, (list) => {
      setRooms(list);
      setSelectedRoomCode((prev) => {
        if (prev && list.some((r) => r.roomCode === prev)) return prev;
        return list[0]?.roomCode || null;
      });
    });
    const unsubSaved = subscribeMySavedExams(activeTeacherId, isBootstrappedAdmin, (items) => {
      setSavedExams(items);
    });
    return () => {
      unsubRooms();
      unsubSaved();
    };
  }, [activeTeacherId, isBootstrappedAdmin]);

  const selectedRoom = useMemo(
    () => rooms.find((r) => r.roomCode === selectedRoomCode) || null,
    [rooms, selectedRoomCode]
  );

  // Reset class filter & export notice only when switching to another room
  useEffect(() => {
    setMonitorClassFilter('all');
    setExcelExportNotice(null);
  }, [selectedRoomCode]);

  // Subscribe to selected room's live participants (primitive deps keep stream alive across room updates)
  const selectedRoomOwnerId = selectedRoom?.ownerId || '';
  const selectedRoomStatus = selectedRoom ? getEffectiveRoomStatus(selectedRoom, nowMs) : 'ended';

  const watching743=React.useRef(selectedRoomCode);watching743.current=selectedRoomCode;
  const handleRefreshParticipants = useCallback(
    async (silent = false) => {
      if (!selectedRoomCode || !selectedRoomOwnerId || !activeTeacherId) return;
      if (!silent) setIsRefreshingParticipants(true);
      try {
        const useAdminList = isBootstrappedAdmin && selectedRoomOwnerId !== activeTeacherId;
        const fresh = await fetchRoomParticipants(
          selectedRoomCode,
          selectedRoomOwnerId,
          useAdminList
        );
        if(watching743.current===selectedRoomCode){setParticipants(fresh);loadedRoom743(selectedRoomCode)}
      } catch (err) {
        if (!silent) {
          console.warn('Manual participant refresh warning:', err);
        }
      } finally {
        if (!silent) setIsRefreshingParticipants(false);
      }
    },
    [selectedRoomCode, selectedRoomOwnerId, activeTeacherId, isBootstrappedAdmin]
  );

  useEffect(() => {
    if (!selectedRoomCode || !selectedRoomOwnerId || !activeTeacherId) {
      setParticipants([]);
      return;
    }
    const useAdminList = isBootstrappedAdmin && selectedRoomOwnerId !== activeTeacherId;
    loadedRoom743('');
    setParticipants([]);
    const unsub = subscribeRoomParticipants(
      selectedRoomCode,
      selectedRoomOwnerId,
      useAdminList,
      (items) => {
        if(watching743.current===selectedRoomCode){setParticipants(items);loadedRoom743(selectedRoomCode)}
      },()=>{if(watching743.current===selectedRoomCode)loadedRoom743('failed:'+selectedRoomCode)}
    );
    return () => unsub();
  }, [selectedRoomCode, selectedRoomOwnerId, activeTeacherId, isBootstrappedAdmin]);

  // Safety-net server reconciliation every 8s while room is open so scores never lag even on flaky networks
  useEffect(() => {
    if (!selectedRoomCode || !selectedRoomOwnerId || !activeTeacherId || selectedRoomStatus !== 'active') {
      return;
    }
    const timer = window.setInterval(() => {
      handleRefreshParticipants(true).catch(() => {});
    }, 8000);
    return () => window.clearInterval(timer);
  }, [selectedRoomCode, selectedRoomOwnerId, activeTeacherId, selectedRoomStatus, handleRefreshParticipants]);

  const handleSelectExamSource = (key: string) => {
    setSelectedSourceKey(key);
    if (key === 'mixed_draft' && draftMixedRoom) {
      setExamConfig({ ...draftMixedRoom.config });
      setRoomTitle(draftMixedRoom.config.title);
      setDurationMinutes(draftMixedRoom.config.durationMinutes);
      const nextViolations = draftMixedRoom.config.maxViolations ?? 3;
      setMaxViolations(nextViolations);
      setAntiCheatEnabled(nextViolations > 0);
      return;
    }
    if (key === 'draft' && draftExamConfig) {
      setExamConfig({ ...draftExamConfig });
      setRoomTitle(draftExamConfig.title);
      setDurationMinutes(draftExamConfig.durationMinutes);
      setMaxViolations(draftExamConfig.maxViolations || 3);
      return;
    }
    const preset = BUILT_IN_EXAM_PRESETS.find((p) => p.id === key);
    if (preset) {
      setExamConfig({ ...preset.config });
      setRoomTitle(preset.config.title);
      setDurationMinutes(preset.config.durationMinutes);
      setMaxViolations(preset.config.maxViolations);
      return;
    }
    const saved = savedExams.find((s) => s.id === key);
    if (saved) {
      setExamConfig({
        title: saved.title,
        chapterFilter: saved.chapterFilter,
        lessonFilter: saved.lessonFilter || 'all',
        lessonTitle: saved.lessonTitle,
        mcqCount: saved.mcqCount,
        mcqPoints: saved.mcqPoints,
        tfCount: saved.tfCount,
        tfPoints: saved.tfPoints,
        shortCount: saved.shortCount,
        shortPoints: saved.shortPoints,
        essayCount: saved.essayCount,
        essayPoints: saved.essayPoints,
        durationMinutes: saved.durationMinutes,
        examCode: saved.examCode,
        maxViolations: saved.maxViolations,
        shuffleQuestions: saved.shuffleQuestions,
        shuffleOptions: saved.shuffleOptions,
      });
      setRoomTitle(saved.title);
      setDurationMinutes(saved.durationMinutes);
      setMaxViolations(saved.maxViolations);
    }
  };

  const toggleClassChip = (cls: string) => {
    const norm = normalizeClassName(cls);
    setApplyAllClasses(false);
    setSelectedClasses((prev) =>
      prev.includes(norm) ? prev.filter((c) => c !== norm) : [...prev, norm]
    );
  };

  const availableClassChips = useMemo(() => {
    const defaults = [
      ...DEFAULT_CLASS_LIST,
      ...classrooms.map((c) => c.className),
    ];
    return Array.from(new Set([...managedClasses.map(normalizeClassName), ...defaults])).filter(
      Boolean
    );
  }, [managedClasses, classrooms]);

  const buildShareableRoomUrl = (roomCode: string): string => {
    const cleanCode = normalizeRoomCode(roomCode);
    const { origin, pathname } = window.location;
    // AI Studio dev preview URL (ais-dev-*) is only accessible to the developer session.
    // Rewrite to the public shared host (ais-pre-*) so students can open the link directly.
    const publicOrigin = origin.replace(/^(https?:\/\/)ais-dev-/i, '$1ais-pre-');
    const cleanPath = pathname && pathname !== '/' ? pathname : '/';
    return `${publicOrigin}${cleanPath}?room=${cleanCode}`;
  };

  const handleCopy = async (roomCode: string, kind: 'code' | 'link') => {
    const text = kind === 'code' ? roomCode : buildShareableRoomUrl(roomCode);
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedState({ roomCode, kind });
      setTimeout(() => setCopiedState(null), 2200);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (!roomTitle.trim()) {
      setCreateError('Vui lòng nhập Tên bài kiểm tra cho phòng thi.');
      return;
    }

    const totalQuestions =
      examConfig.mcqCount + examConfig.tfCount + examConfig.shortCount + examConfig.essayCount;
    if (totalQuestions <= 0) {
      setCreateError('Đề thi phải có ít nhất 1 câu hỏi.');
      return;
    }

    const targetClasses = applyAllClasses
      ? []
      : parseClassList([...selectedClasses, ...parseClassList(customClassesText)]);

    if (!applyAllClasses && targetClasses.length === 0) {
      setCreateError('Vui lòng chọn ít nhất 1 lớp áp dụng hoặc chọn chế độ "Tất cả các lớp".');
      return;
    }

    let openAtMs = 0;
    let closeAtMs = 0;
    if (startMode === 'scheduled') {
      openAtMs = openAtInput ? new Date(openAtInput).getTime() : 0;
      closeAtMs = closeAtInput ? new Date(closeAtInput).getTime() : 0;
      if (openAtInput && Number.isNaN(openAtMs)) {
        setCreateError('Thời điểm mở đề không hợp lệ.');
        return;
      }
      if (closeAtInput && (Number.isNaN(closeAtMs) || (openAtMs > 0 && closeAtMs <= openAtMs))) {
        setCreateError('Thời điểm đóng đề phải sau thời điểm mở đề.');
        return;
      }
    }

    if(limit743(roomTitle.trim())){setCreateError('Hãy bỏ tiền tố [BT … lượt] trong tên bài. Hệ thống sẽ tự thêm.');return}
    if(cap743){
      if(applyAllClasses||!targetClasses.length||targetClasses.some(c=>!classStudents.some(s=>normalizeClassName(s.className)===normalizeClassName(c)))){
        setCreateError('Chọn các lớp đã có học sinh trong sổ lớp.');return;
      }
      if(!cloudSyncStatus.studentsSynced){setCreateError('Chờ sổ lớp đồng bộ rồi thử lại.');return}
      if(startMode!=='scheduled'||!openAtMs||!closeAtMs||closeAtMs<=Date.now()+5000){setCreateError('Chọn giờ mở và hạn đóng còn hiệu lực.');return}
      if(roomTitle.trim().length>180){setCreateError('Tên bài tối đa 180 ký tự.');return}
      if(selectedSourceKey!=='mixed_draft'&&examConfig.chapterFilter==='matrix'&&!examConfig.customQuestions?.length){setCreateError('Mẫu này chỉ có cấu hình. Hãy mở đề đã tạo trong ma trận rồi chuyển sang phòng thi.');return}
      if((selectedSourceKey==='mixed_draft'?draftMixedRoom?.sourceQuestions.length:examConfig.customQuestions?.length)||0){
        if((selectedSourceKey==='mixed_draft'?draftMixedRoom?.sourceQuestions.length||0:examConfig.customQuestions?.length||0)>80){setCreateError('Nguồn đề riêng tối đa 80 câu.');return}
      }
    }
    setIsCreating(true);
    try {
      const isMixedSource = selectedSourceKey === 'mixed_draft' && Boolean(draftMixedRoom);
      const draftCustomQuestions =
        selectedSourceKey === 'draft' &&
        Array.isArray(examConfig.customQuestions) &&
        examConfig.customQuestions.length > 0
          ? examConfig.customQuestions
          : undefined;
      const created = await createOnlineExamRoom({
        config: {
          ...examConfig,
          title: cap743?'[BT '+cap743+' lượt] '+roomTitle.trim():roomTitle.trim(),
          durationMinutes,
          maxViolations: antiCheatEnabled ? maxViolations : 0,
        },
        targetClasses,
        startMode,
        openAtMs,
        closeAtMs,
        antiCheatEnabled,
        allowAnswerReview,
        branding: activeBranding,
        ...(isMixedSource && draftMixedRoom
          ? {
              variantCodes: draftMixedRoom.variantCodes,
              sourceQuestions: draftMixedRoom.sourceQuestions,
            }
          : draftCustomQuestions
            ? {
                sourceQuestions: draftCustomQuestions,
              }
            : {}),
      });
      setSelectedRoomCode(created.roomCode);
      setShowCreateForm(false);
      if (onClearDraftConfig) onClearDraftConfig();
      if (onClearDraftMixedRoom) onClearDraftMixedRoom();
    } catch (err) {
      console.error('Create online room failed:', err);
      setCreateError(
        formatOnlineExamError(
          err,
          'Không thể tạo phòng thi lúc này. Vui lòng kiểm tra kết nối mạng và thử lại.'
        )
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleStartRoom = async (room: OnlineExamRoom) => {
    setActionBusyCode(room.roomCode);
    try {
      await startOnlineExamRoom(room.roomCode, room);
      setRoomLifecyclePanel(null);
    } finally {
      setActionBusyCode(null);
    }
  };

  const handleEndRoom = async (roomCode: string) => {
    setActionBusyCode(roomCode);
    try {
      await endOnlineExamRoom(roomCode);
      setRoomLifecyclePanel(null);
    } finally {
      setActionBusyCode(null);
    }
  };

  const handleToggleAnswerReview = async (room: OnlineExamRoom, nextValue: boolean) => {
    setAnswerReviewBusyCode(room.roomCode);
    setAnswerReviewError(null);
    try {
      await updateOnlineExamAnswerReview(room.roomCode, nextValue);
    } catch (err) {
      setAnswerReviewError(
        formatOnlineExamError(
          err,
          'Không thể cập nhật cài đặt xem đáp án sau nộp. Vui lòng thử lại.'
        )
      );
    } finally {
      setAnswerReviewBusyCode(null);
    }
  };

  const openLifecyclePanel = (room: OnlineExamRoom, action: 'reopen' | 'schedule') => {
    const hasFutureSchedule =
      action === 'schedule' &&
      room.startMode === 'scheduled' &&
      room.closeAtMs > Date.now();
    setRoomLifecyclePanel({
      roomCode: room.roomCode,
      action,
      closeMode: hasFutureSchedule ? 'scheduled' : 'manual',
      closeAtInput: hasFutureSchedule
        ? toDatetimeLocalValue(room.closeAtMs)
        : toDatetimeLocalValue(Date.now() + 2 * 60 * 60 * 1000),
      error: null,
    });
  };

  const handleConfirmRoomLifecycle = async (room: OnlineExamRoom) => {
    if (!roomLifecyclePanel || roomLifecyclePanel.roomCode !== room.roomCode) return;

    let closeAtMs = 0;
    if (roomLifecyclePanel.closeMode === 'scheduled') {
      closeAtMs = roomLifecyclePanel.closeAtInput
        ? new Date(roomLifecyclePanel.closeAtInput).getTime()
        : 0;
      if (!roomLifecyclePanel.closeAtInput || Number.isNaN(closeAtMs) || closeAtMs <= Date.now()) {
        setRoomLifecyclePanel((prev) =>
          prev
            ? {
                ...prev,
                error: 'Vui lòng chọn thời điểm đóng link ở trong tương lai.',
              }
            : null
        );
        return;
      }
    }

    setActionBusyCode(room.roomCode);
    setRoomLifecyclePanel((prev) => (prev ? { ...prev, error: null } : null));
    try {
      if (roomLifecyclePanel.action === 'reopen') {
        await reopenOnlineExamRoom(room.roomCode, {
          closeMode: roomLifecyclePanel.closeMode,
          closeAtMs,
        });
      } else {
        await updateOnlineExamCloseSchedule(room.roomCode, {
          closeMode: roomLifecyclePanel.closeMode,
          closeAtMs,
          currentOpenAtMs: room.openAtMs,
          currentStartedAtMs: room.startedAtMs,
        });
      }
      setNowMs(Date.now());
      setRoomLifecyclePanel(null);
    } catch (err) {
      setRoomLifecyclePanel((prev) =>
        prev
          ? {
              ...prev,
              error: formatOnlineExamError(
                err,
                'Không thể cập nhật trạng thái link phòng thi. Vui lòng thử lại.'
              ),
            }
          : null
      );
    } finally {
      setActionBusyCode(null);
    }
  };

  const handleDeleteRoom = async (roomCode: string) => {
    setActionBusyCode(roomCode);
    try {
      await deleteOnlineExamRoom(roomCode);
      setConfirmDeleteRoom(null);
      if (selectedRoomCode === roomCode) {
        setSelectedRoomCode(null);
      }
    } finally {
      setActionBusyCode(null);
    }
  };

  // Live participant statistics
  const liveStats = useMemo(() => {
    const waiting = participants.filter((p) => p.status === 'waiting').length;
    const inProgress = participants.filter((p) => p.status === 'in_progress').length;
    const finished = participants.filter(
      (p) => p.status === 'submitted' || p.status === 'locked'
    ).length;
    const violations = participants.reduce((sum, p) => sum + (p.violationCount || 0), 0);
    return { waiting, inProgress, finished, violations };
  }, [participants]);

  const participantClassOptions = useMemo(() => {
    const set = new Set<string>();
    if (selectedRoom?.targetClasses) {
      selectedRoom.targetClasses.forEach((cls) => {
        const clean = cls.trim();
        if (clean) set.add(clean);
      });
    }
    participants.forEach((p) => {
      const clean = p.studentClass.trim();
      if (clean) set.add(clean);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [participants, selectedRoom]);

  const filteredParticipants = useMemo(() => {
    return participants.filter((p) => {
      if (monitorFilter === 'in_progress' && p.status !== 'in_progress' && p.status !== 'waiting') {
        return false;
      }
      if (monitorFilter === 'submitted' && p.status !== 'submitted' && p.status !== 'locked') {
        return false;
      }
      if (monitorFilter === 'violated' && p.violationCount <= 0) {
        return false;
      }
      if (monitorClassFilter !== 'all' && p.studentClass.trim() !== monitorClassFilter) {
        return false;
      }
      if (monitorSearch.trim()) {
        const q = monitorSearch.trim().toLowerCase();
        return (
          p.studentName.toLowerCase().includes(q) ||
          p.studentClass.toLowerCase().includes(q) ||
          (p.studentCode || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [participants, monitorFilter, monitorClassFilter, monitorSearch]);

  const hasActiveMonitorFilter =
    monitorFilter !== 'all' ||
    monitorClassFilter !== 'all' ||
    monitorSearch.trim().length > 0;

  const filteredSummaryStats = useMemo(() => {
    const gradedScores: number[] = [];
    filteredParticipants.forEach((p) => {
      if (p.status !== 'submitted' && p.status !== 'locked') return;
      const raw = Number(p.totalScore);
      const max = Number(p.maxScore) > 0 ? Number(p.maxScore) : 10;
      const scaled = max === 10 ? raw : (raw / max) * 10;
      if (Number.isFinite(scaled)) {
        gradedScores.push(Math.max(0, Math.min(10, scaled)));
      }
    });
    const gradedCount = gradedScores.length;
    const avg =
      gradedCount > 0
        ? (gradedScores.reduce((sum, s) => sum + s, 0) / gradedCount).toFixed(2)
        : '—';
    const max = gradedCount > 0 ? Math.max(...gradedScores).toFixed(2) : '—';
    const min = gradedCount > 0 ? Math.min(...gradedScores).toFixed(2) : '—';
    const passCount = gradedScores.filter((s) => s >= 5).length;
    const passRate =
      gradedCount > 0 ? `${((passCount / gradedCount) * 100).toFixed(1)}%` : '—';
    return { total: filteredParticipants.length, gradedCount, avg, max, min, passCount, passRate };
  }, [filteredParticipants]);

  const handleExportExcel = (scope: 'filtered' | 'all') => {
    if (!selectedRoom) return;
    const targetList =
      scope === 'all' || !hasActiveMonitorFilter ? participants : filteredParticipants;

    let scopeLabel = `Toàn bộ phòng thi (${participants.length} học sinh)`;
    if (scope === 'filtered' && hasActiveMonitorFilter) {
      const parts: string[] = [];
      if (monitorFilter === 'submitted') parts.push('Đã nộp');
      else if (monitorFilter === 'in_progress') parts.push('Đang làm/Chờ');
      else if (monitorFilter === 'violated') parts.push('Có vi phạm');
      if (monitorClassFilter !== 'all') parts.push(`Lớp ${monitorClassFilter}`);
      if (monitorSearch.trim()) parts.push(`Từ khóa "${monitorSearch.trim()}"`);
      scopeLabel = `Theo bộ lọc (${parts.join(' · ')}) — ${targetList.length}/${participants.length} HS`;
    }

    const summary = exportExamRoomResultsToExcel({
      room: selectedRoom,
      participants: targetList,
      scopeLabel,
      teacherDisplayName: selectedRoom.teacherName || activeBranding.displayName,
    });

    setExcelExportNotice(
      `Đã xuất ${summary.filename} (${summary.exportedCount} học sinh)`
    );
    setTimeout(() => setExcelExportNotice(null), 4000);
  };

  const totalConfigQuestions =
    examConfig.mcqCount + examConfig.tfCount + examConfig.shortCount + examConfig.essayCount;
  const totalConfigPoints = (
    examConfig.mcqCount * examConfig.mcqPoints +
    examConfig.tfCount * examConfig.tfPoints +
    examConfig.shortCount * examConfig.shortPoints +
    examConfig.essayCount * examConfig.essayPoints
  ).toFixed(2);

  return (
    <div className="space-y-5">
      {/* Top Action Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-lg">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>Kết nối trực tiếp Firebase Firestore</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
            Tổ Chức Phòng Thi Online &amp; Theo Dõi Trực Tiếp
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Tạo phòng thi có mã 6 ký tự từ đề có sẵn hoặc đề vừa cấu hình, hẹn giờ hoặc bấm nút Bắt
            đầu cho cả lớp cùng làm bài, và giám sát điểm số / chuyển tab theo thời gian thực.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onGoToExamBuilder && (
            <button
              type="button"
              onClick={onGoToExamBuilder}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              Soạn đề tùy chỉnh
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{showCreateForm ? 'Xem phòng đang mở' : 'Tạo phòng thi mới'}</span>
          </button>
        </div>
      </div>

      {/* Create Room Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateRoom}
          className="bg-white rounded-3xl border border-blue-200 shadow-xs p-5 sm:p-7 space-y-6"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Thiết lập Phòng kiểm tra Online mới
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Giáo viên phụ trách hiển thị trên phòng thi:{' '}
                <strong className="text-slate-800">{activeBranding.displayName}</strong>
                {activeBranding.schoolName ? ` • ${activeBranding.schoolName}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2.5 py-1 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              Đóng
            </button>
          </div>

          {createError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{createError}</span>
            </div>
          )}

          {/* Step 1: Select Exam Source */}
          <div className="space-y-2.5">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              1. Chọn nguồn đề kiểm tra (từ đề vừa tạo, đề đã lưu hoặc đề mẫu)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {draftMixedRoom && (
                <button
                  type="button"
                  onClick={() => handleSelectExamSource('mixed_draft')}
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                    selectedSourceKey === 'mixed_draft'
                      ? 'bg-emerald-50 border-emerald-600 ring-1 ring-emerald-600'
                      : 'bg-white border-slate-200 hover:border-emerald-300'
                  }`}
                >
                  <div className="text-[10px] font-extrabold uppercase text-emerald-700">
                    {draftMixedRoom.sourceLabel || 'Bộ đề trộn Đề cương'} · {draftMixedRoom.variantCodes.length} mã
                  </div>
                  <div className="text-xs font-bold text-slate-900 truncate mt-0.5">
                    {draftMixedRoom.config.title}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5 truncate">
                    Mã: {draftMixedRoom.variantCodes.join(', ')} ({draftMixedRoom.sourceQuestions.length} câu nguồn)
                  </div>
                </button>
              )}

              {draftExamConfig && (
                <button
                  type="button"
                  onClick={() => handleSelectExamSource('draft')}
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                    selectedSourceKey === 'draft'
                      ? 'bg-blue-50 border-blue-600 ring-1 ring-blue-600'
                      : 'bg-white border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <div className="text-[10px] font-extrabold uppercase text-blue-700">
                    Đề vừa cấu hình
                  </div>
                  <div className="text-xs font-bold text-slate-900 truncate mt-0.5">
                    {draftExamConfig.title}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {draftExamConfig.mcqCount +
                      draftExamConfig.tfCount +
                      draftExamConfig.shortCount +
                      draftExamConfig.essayCount}{' '}
                    câu • {draftExamConfig.durationMinutes} phút
                  </div>
                </button>
              )}

              {BUILT_IN_EXAM_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectExamSource(preset.id)}
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                    selectedSourceKey === preset.id
                      ? 'bg-blue-50 border-blue-600 ring-1 ring-blue-600'
                      : 'bg-white border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <div className="text-[10px] font-extrabold uppercase text-slate-500">
                    Đề có sẵn · {preset.badge}
                  </div>
                  <div className="text-xs font-bold text-slate-900 truncate mt-0.5">
                    {preset.label}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    TN {preset.config.mcqCount} • Đ/S {preset.config.tfCount} • TLN{' '}
                    {preset.config.shortCount} • TL {preset.config.essayCount}
                  </div>
                </button>
              ))}

              {savedExams.map((saved) => (
                <div
                  key={saved.id}
                  className={`p-3 rounded-2xl border text-left transition flex items-start justify-between gap-2 ${
                    selectedSourceKey === saved.id
                      ? 'bg-indigo-50 border-indigo-600 ring-1 ring-indigo-600'
                      : 'bg-white border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectExamSource(saved.id)}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="text-[10px] font-extrabold uppercase text-indigo-700">
                      Đề đã lưu · Mã {saved.examCode}
                    </div>
                    <div className="text-xs font-bold text-slate-900 truncate mt-0.5">
                      {saved.title}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {saved.mcqCount + saved.tfCount + saved.shortCount + saved.essayCount} câu •{' '}
                      {saved.durationMinutes} phút
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSavedExamTemplate(saved.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer shrink-0"
                    title="Xóa đề đã lưu này"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Step 2: Room Title, Chapter Scope, Duration & Exam Config summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Tên bài kiểm tra <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={roomTitle}
                onChange={(e) => setRoomTitle(e.target.value)}
                placeholder="Ví dụ: Kiểm tra 15 phút Chương I — Hệ hai phương trình bậc nhất hai ẩn"
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-semibold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Thời gian làm bài (phút)
              </label>
              <input
                type="number"
                min={1}
                max={180}
                value={durationMinutes}
                onChange={(e) =>
                  setDurationMinutes(Math.max(1, Math.min(180, Number(e.target.value) || 45)))
                }
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white font-bold text-slate-900"
              />
            </div>
          </div>

          {/* Quick Scope & Question Structure Adjustment */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-blue-600" />
                Cấu trúc đề thi áp dụng:
              </span>
              <span className="text-xs font-bold text-blue-700">
                Tổng {totalConfigQuestions} câu • Thang điểm {totalConfigPoints}đ
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Phạm vi Chương
                </label>
                <select
                  value={examConfig.chapterFilter}
                  disabled={
                    selectedSourceKey === 'mixed_draft' ||
                    (selectedSourceKey === 'draft' && examConfig.chapterFilter === 'matrix')
                  }
                  onChange={(e) =>
                    setExamConfig((prev) => ({
                      ...prev,
                      chapterFilter: e.target.value,
                      lessonFilter: 'all',
                    }))
                  }
                  className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-xl disabled:bg-slate-100"
                >
                  <option value="all">Toàn bộ Toán 9</option>
                  {selectedSourceKey === 'mixed_draft' && (
                    <option value="de-cuong">
                      {draftMixedRoom?.sourceLabel || 'Đề cương tải lên'} ({draftMixedRoom?.variantCodes.length || 1} mã trộn)
                    </option>
                  )}
                  {examConfig.chapterFilter === 'matrix' && (
                    <option value="matrix">
                      Ma trận chuẩn Bộ GD&amp;ĐT ({examConfig.customQuestions?.length || totalConfigQuestions} câu)
                    </option>
                  )}
                  {TOAN_9_CHAPTERS.map((chap) => (
                    <option key={chap.id} value={chap.id}>
                      Chương {chap.number}: {chap.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Trắc nghiệm (câu)
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={examConfig.mcqCount}
                  onChange={(e) =>
                    setExamConfig((p) => ({
                      ...p,
                      mcqCount: Math.max(0, Math.min(60, Number(e.target.value) || 0)),
                    }))
                  }
                  className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-xl font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Đúng/Sai (câu)
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={examConfig.tfCount}
                  onChange={(e) =>
                    setExamConfig((p) => ({
                      ...p,
                      tfCount: Math.max(0, Math.min(30, Number(e.target.value) || 0)),
                    }))
                  }
                  className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-xl font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Trả lời ngắn (câu)
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={examConfig.shortCount}
                  onChange={(e) =>
                    setExamConfig((p) => ({
                      ...p,
                      shortCount: Math.max(0, Math.min(30, Number(e.target.value) || 0)),
                    }))
                  }
                  className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-xl font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Tự luận (câu)
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={examConfig.essayCount}
                  onChange={(e) =>
                    setExamConfig((p) => ({
                      ...p,
                      essayCount: Math.max(0, Math.min(20, Number(e.target.value) || 0)),
                    }))
                  }
                  className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-xl font-bold"
                />
              </div>
            </div>
          </div>

          <Settings743 count={cap743} setCount={v=>{
            assign743(v);
            if(v&&!cap743){
              setApplyAllClasses(false);setSelectedClasses([]);setCustomClassesText('');
              setStartMode('scheduled');setOpenAtInput(toDatetimeLocalValue(Date.now()));
              setCloseAtInput(toDatetimeLocalValue(Date.now()+86400000));setAllowAnswerReview(false);
            }
          }}/>
          {/* Step 3: Target Classes */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                2. Lớp áp dụng
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!!cap743} checked={applyAllClasses}
                  onChange={(e) => setApplyAllClasses(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
                <span>Áp dụng cho tất cả các lớp</span>
              </label>
            </div>

            {!applyAllClasses && (
              <div className="space-y-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex flex-wrap gap-1.5">
                  {availableClassChips.map((cls) => {
                    const active = selectedClasses.includes(cls);
                    return (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => toggleClassChip(cls)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          active
                            ? 'bg-blue-700 text-white border-blue-700'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {cls}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={customClassesText}
                  onChange={(e) => setCustomClassesText(e.target.value)}
                  placeholder="Hoặc nhập thêm tên lớp cách nhau dấu phẩy (VD: 9A9, 9B1)..."
                  className="w-full px-3.5 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}
          </div>

          {/* Step 4: Start Mode & Anti-cheat */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Start Mode */}
            <div className="p-4 rounded-2xl border border-slate-200 space-y-3">
              <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 text-indigo-600" />
                <span>3. Thời điểm mở / đóng đề</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!!cap743} onClick={() => setStartMode('manual')}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    startMode === 'manual'
                      ? 'bg-indigo-50 border-indigo-600 text-indigo-950'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-bold">Bấm nút "Bắt đầu"</div>
                  <div className="text-[11px] opacity-80 mt-0.5">
                    Giờ làm tính từ lúc từng HS bắt đầu; link mở để ôn luyện tới khi GV đóng
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setStartMode('scheduled')}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    startMode === 'scheduled'
                      ? 'bg-indigo-50 border-indigo-600 text-indigo-950'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-bold">Hẹn giờ mở / đóng</div>
                  <div className="text-[11px] opacity-80 mt-0.5">
                    Tự động mở link đúng giờ &amp; đóng link theo lịch hẹn
                  </div>
                </button>
              </div>

              {startMode === 'scheduled' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Thời điểm mở đề
                    </label>
                    <input
                      type="datetime-local"
                      value={openAtInput}
                      onChange={(e) => setOpenAtInput(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {cap743?'Hạn nộp bài':'Thời điểm đóng đề (tùy chọn)'}
                    </label>
                    <input
                      type="datetime-local"
                      value={closeAtInput}
                      onChange={(e) => setCloseAtInput(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Anti-cheat */}
            <div className="p-4 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  <span>4. Chống chuyển tab &amp; toàn màn hình</span>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={antiCheatEnabled}
                    onChange={(e) => setAntiCheatEnabled(e.target.checked)}
                    className="rounded text-rose-600 focus:ring-rose-500 w-4 h-4"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    {antiCheatEnabled ? 'Đang BẬT' : 'Đang TẮT'}
                  </span>
                </label>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                {antiCheatEnabled
                  ? 'Hệ thống tự bật toàn màn hình, đếm số lần chuyển tab/rời cửa sổ theo thời gian thực và tự khóa bài nếu vượt giới hạn.'
                  : 'Chế độ mở: Học sinh không bị khóa chuyển tab và không bắt buộc toàn màn hình.'}
              </p>

              {antiCheatEnabled && (
                <div className="flex items-center gap-3 pt-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Giới hạn cảnh báo khóa bài:
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={maxViolations}
                    onChange={(e) =>
                      setMaxViolations(Math.max(1, Math.min(20, Number(e.target.value) || 3)))
                    }
                    className="w-20 px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl font-bold text-center"
                  />
                  <span className="text-xs text-slate-500">lần</span>
                </div>
              )}
            </div>

            {/* Allow Answer Review after submission */}
            <div className="lg:col-span-2 p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  {allowAnswerReview ? (
                    <Eye className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <EyeOff className="w-4 h-4 text-slate-500" />
                  )}
                  <span>5. Cho phép học sinh xem đáp án sau khi nộp bài</span>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 transition">
                  <input
                    type="checkbox"
                    checked={allowAnswerReview}
                    onChange={(e) => setAllowAnswerReview(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                  />
                  <span
                    className={`text-xs font-bold ${
                      allowAnswerReview ? 'text-emerald-700' : 'text-slate-600'
                    }`}
                  >
                    {allowAnswerReview
                      ? 'CHO PHÉP xem đáp án & đối chiếu'
                      : 'KHÔNG CHO PHÉP (chỉ báo điểm)'}
                  </span>
                </label>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {allowAnswerReview
                  ? 'Sau khi nộp bài, học sinh được xem số câu đúng/sai, điểm từng phần, đối chiếu đáp án đúng và lời giải chi tiết để tự ôn luyện. Giáo viên có thể bật/tắt tùy chọn này bất kỳ lúc nào trong màn hình phòng thi.'
                  : 'Mặc định bảo mật: sau khi nộp bài, học sinh chỉ xem được tổng điểm trên thang điểm. Khi muốn học sinh tự ôn luyện và đối chiếu kết quả, giáo viên tích chọn ô này (có thể bật lại sau khi thi xong).'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-bold shadow-sm transition cursor-pointer"
            >
              {isCreating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              <span>{isCreating ? 'Đang tạo phòng...' : cap743?'Tạo bài và lấy mã phòng':'Tạo phòng thi & Sinh mã 6 ký tự'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Room List + Live Monitor */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Rooms List */}
        <div className="xl:col-span-4 bg-white rounded-3xl border border-slate-200 p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Danh sách phòng thi ({rooms.length})
            </h3>
          </div>

          {rooms.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 space-y-2 border border-dashed border-slate-200 rounded-2xl">
              <Radio className="w-7 h-7 text-slate-300 mx-auto" />
              <p>Chưa có phòng thi Online nào. Nhấn "Tạo phòng thi mới" để bắt đầu.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-0.5">
              {rooms.map((room) => {
                const isSelected = selectedRoom?.roomCode === room.roomCode;
                const effectiveStatus = getEffectiveRoomStatus(room, nowMs);
                const expiredBySchedule =
                  effectiveStatus === 'ended' &&
                  room.roomStatus !== 'ended' &&
                  room.startMode === 'scheduled' &&
                  room.closeAtMs > 0;
                const statusBadge =
                  effectiveStatus === 'active'
                    ? { label: 'Link đang mở', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' }
                    : effectiveStatus === 'waiting'
                      ? { label: 'Đang chờ mở', cls: 'bg-amber-100 text-amber-800 border-amber-200' }
                      : expiredBySchedule
                        ? { label: 'Hết giờ hẹn đóng', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
                        : { label: 'Đã đóng link', cls: 'bg-slate-100 text-slate-600 border-slate-200' };

                return (
                  <button
                    key={room.roomCode}
                    type="button"
                    onClick={() => {
                      setSelectedRoomCode(room.roomCode);
                      setRoomLifecyclePanel(null);
                    }}
                    className={`w-full text-left p-3.5 rounded-2xl border transition cursor-pointer space-y-2 ${
                      isSelected
                        ? 'bg-blue-50/70 border-blue-600 ring-1 ring-blue-600'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-black text-sm tracking-widest text-blue-800 bg-blue-100/80 px-2.5 py-0.5 rounded-lg">
                        {room.roomCode}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${statusBadge.cls}`}
                      >
                        {statusBadge.label}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 line-clamp-2">
                      {room.title}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <span>{room.durationMinutes} phút</span>
                      <span>•</span>
                      <span>
                        {room.targetClasses.length > 0
                          ? `Lớp ${room.targetClasses.join(', ')}`
                          : 'Tất cả lớp'}
                      </span>
                      {room.variantCodes && room.variantCodes.length > 0 && (
                        <>
                          <span>•</span>
                          <span className="font-bold text-indigo-700">
                            Trộn {room.variantCodes.length} mã
                          </span>
                        </>
                      )}
                      {effectiveStatus === 'active' &&
                        room.startMode === 'scheduled' &&
                        room.closeAtMs > 0 && (
                          <>
                            <span>•</span>
                            <span className="text-blue-700 font-semibold">
                              Đóng {formatDateTimeShort(room.closeAtMs)}
                            </span>
                          </>
                        )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Selected Room Live Monitor */}
        <div className="xl:col-span-8 space-y-4">
          {selectedRoom ? (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
              {/* Room Banner */}
              <div className="p-5 sm:p-6 bg-slate-950 text-white space-y-4">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-lg sm:text-xl font-black tracking-[0.2em] bg-blue-600 text-white px-3 py-1 rounded-xl">
                        {selectedRoom.roomCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(selectedRoom.roomCode, 'code')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold transition cursor-pointer"
                      >
                        {copiedState?.roomCode === selectedRoom.roomCode &&
                        copiedState.kind === 'code' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {copiedState?.roomCode === selectedRoom.roomCode &&
                          copiedState.kind === 'code'
                            ? 'Đã chép mã'
                            : 'Chép mã'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(selectedRoom.roomCode, 'link')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition cursor-pointer"
                      >
                        {copiedState?.roomCode === selectedRoom.roomCode &&
                        copiedState.kind === 'link' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Link2 className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {copiedState?.roomCode === selectedRoom.roomCode &&
                          copiedState.kind === 'link'
                            ? 'Đã chép link vào phòng!'
                            : 'Sao chép link nhanh'}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={participants.length === 0}
                        onClick={() =>
                          handleExportExcel(hasActiveMonitorFilter ? 'filtered' : 'all')
                        }
                        title={
                          participants.length === 0
                            ? 'Chưa có học sinh nào trong phòng để xuất'
                            : hasActiveMonitorFilter
                              ? `Xuất Excel theo danh sách đang lọc (${filteredParticipants.length} HS)`
                              : `Xuất toàn bộ kết quả phòng thi ra Excel (${participants.length} HS)`
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-white/10 disabled:text-slate-400 disabled:cursor-not-allowed text-slate-950 text-xs font-bold transition cursor-pointer shadow-xs"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>
                          Xuất Excel
                          {hasActiveMonitorFilter
                            ? ` (${filteredParticipants.length})`
                            : participants.length > 0
                              ? ` (${participants.length})`
                              : ''}
                        </span>
                      </button>
                    </div>

                    <h3 className="text-base sm:text-lg font-extrabold text-white pt-1">
                      {selectedRoom.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-amber-300" />
                        {selectedRoom.durationMinutes} phút
                      </span>
                      <span>•</span>
                      <span>
                        Lớp:{' '}
                        <strong className="text-white">
                          {selectedRoom.targetClasses.length > 0
                            ? selectedRoom.targetClasses.join(', ')
                            : 'Tất cả các lớp'}
                        </strong>
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        {selectedRoom.antiCheatEnabled ? (
                          <>
                            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                            Chống chuyển tab (tối đa {selectedRoom.maxViolations} lần)
                          </>
                        ) : (
                          <>
                            <ShieldOff className="w-3.5 h-3.5 text-slate-400" />
                            Không khóa chuyển tab
                          </>
                        )}
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        {selectedRoom.allowAnswerReview ? (
                          <>
                            <Eye className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-300 font-semibold">
                              Cho phép xem đáp án sau nộp
                            </span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                            <span>Ẩn đáp án sau nộp (chỉ báo điểm)</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white cursor-pointer select-none transition">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedRoom.allowAnswerReview)}
                          disabled={answerReviewBusyCode === selectedRoom.roomCode}
                          onChange={(e) => handleToggleAnswerReview(selectedRoom, e.target.checked)}
                          className="rounded text-emerald-500 focus:ring-emerald-400 w-4 h-4 cursor-pointer"
                        />
                        <span>Cho phép HS xem đáp án sau khi làm bài</span>
                        {answerReviewBusyCode === selectedRoom.roomCode && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-300" />
                        )}
                      </label>
                      {answerReviewError && (
                        <span className="text-[11px] text-rose-300 font-semibold">
                          {answerReviewError}
                        </span>
                      )}
                    </div>

                    {selectedRoom.variantCodes && selectedRoom.variantCodes.length > 0 && (
                      <div className="text-[11px] text-emerald-300 font-semibold pt-0.5">
                        Bộ mã đề phát ngẫu nhiên ({selectedRoom.variantCodes.length} mã):{' '}
                        <span className="font-mono text-white">
                          {selectedRoom.variantCodes.join(', ')}
                        </span>
                      </div>
                    )}

                    {(() => {
                      const effectiveStatus = getEffectiveRoomStatus(selectedRoom, nowMs);
                      return (
                        <div className="text-[11px] flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
                          {effectiveStatus === 'active' && (
                            <span className="text-emerald-300 font-semibold">
                              {selectedRoom.startMode === 'scheduled' && selectedRoom.closeAtMs > 0
                                ? `Link đang mở • Tự động đóng lúc ${formatDateTimeShort(
                                    selectedRoom.closeAtMs
                                  )}`
                                : `Link đang mở (đóng thủ công) • HS làm bài giới hạn ${selectedRoom.durationMinutes} phút từ lúc bắt đầu`}
                            </span>
                          )}
                          {effectiveStatus === 'waiting' && (
                            <span className="text-amber-300 font-semibold">
                              {selectedRoom.startMode === 'scheduled' &&
                              selectedRoom.openAtMs > nowMs
                                ? `Đang chờ đến giờ mở: ${formatDateTimeShort(selectedRoom.openAtMs)}${
                                    selectedRoom.closeAtMs > 0
                                      ? ` • Đóng lúc ${formatDateTimeShort(selectedRoom.closeAtMs)}`
                                      : ''
                                  }`
                                : 'Đang chờ Giáo viên bấm Bắt đầu'}
                            </span>
                          )}
                          {effectiveStatus === 'ended' && (
                            <span className="text-slate-300 font-semibold">
                              Link đã đóng
                              {selectedRoom.startMode === 'scheduled' && selectedRoom.closeAtMs > 0
                                ? ` (hạn đóng: ${formatDateTimeShort(selectedRoom.closeAtMs)})`
                                : ''}
                              {' · Có thể mở lại để học sinh tiếp tục làm bài'}
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Teacher Live Room Controls */}
                  {(() => {
                    const effectiveStatus = getEffectiveRoomStatus(selectedRoom, nowMs);
                    return (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {effectiveStatus === 'waiting' && (
                          <button
                            type="button"
                            disabled={actionBusyCode === selectedRoom.roomCode}
                            onClick={() => handleStartRoom(selectedRoom)}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-md transition cursor-pointer"
                          >
                            <Play className="w-4 h-4 fill-current" />
                            <span>Bắt đầu làm bài ngay</span>
                          </button>
                        )}

                        {effectiveStatus === 'active' && (
                          <>
                            <button
                              type="button"
                              disabled={actionBusyCode === selectedRoom.roomCode}
                              onClick={() =>
                                roomLifecyclePanel?.roomCode === selectedRoom.roomCode &&
                                roomLifecyclePanel.action === 'schedule'
                                  ? setRoomLifecyclePanel(null)
                                  : openLifecyclePanel(selectedRoom, 'schedule')
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/15 transition cursor-pointer"
                            >
                              <CalendarClock className="w-3.5 h-3.5 text-amber-300" />
                              <span>Hẹn giờ đóng link</span>
                            </button>

                            <button
                              type="button"
                              disabled={actionBusyCode === selectedRoom.roomCode}
                              onClick={() => handleEndRoom(selectedRoom.roomCode)}
                              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md transition cursor-pointer"
                            >
                              <Square className="w-3.5 h-3.5 fill-current" />
                              <span>Đóng link phòng thi</span>
                            </button>
                          </>
                        )}

                        {effectiveStatus === 'ended' && (
                          <button
                            type="button"
                            disabled={actionBusyCode === selectedRoom.roomCode}
                            onClick={() =>
                              roomLifecyclePanel?.roomCode === selectedRoom.roomCode &&
                              roomLifecyclePanel.action === 'reopen'
                                ? setRoomLifecyclePanel(null)
                                : openLifecyclePanel(selectedRoom, 'reopen')
                            }
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-md transition cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Mở lại link làm bài</span>
                          </button>
                        )}

                        {confirmDeleteRoom === selectedRoom.roomCode ? (
                          <div className="inline-flex items-center gap-1.5 bg-rose-950/80 border border-rose-500/60 px-2.5 py-1.5 rounded-xl">
                            <span className="text-[11px] text-rose-200 font-semibold">Xóa?</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteRoom(selectedRoom.roomCode)}
                              className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Đồng ý
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteRoom(null)}
                              className="px-2 py-1 rounded-lg bg-slate-800 text-slate-200 text-[11px] cursor-pointer"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteRoom(selectedRoom.roomCode)}
                            className="p-2.5 rounded-xl bg-white/10 hover:bg-rose-600/80 text-slate-300 hover:text-white transition cursor-pointer"
                            title="Xóa phòng thi này"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Inline Reopen / Close-Schedule Editor */}
                {roomLifecyclePanel && roomLifecyclePanel.roomCode === selectedRoom.roomCode && (
                  <div className="mt-2 p-4 rounded-2xl bg-slate-900/90 border border-white/15 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-extrabold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                        {roomLifecyclePanel.action === 'reopen' ? (
                          <>
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Mở lại link bài thi đã đóng để tiếp tục làm bài</span>
                          </>
                        ) : (
                          <>
                            <CalendarClock className="w-3.5 h-3.5" />
                            <span>Cài đặt chế độ đóng link phòng thi</span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setRoomLifecyclePanel(null)}
                        className="text-[11px] text-slate-300 hover:text-white cursor-pointer"
                      >
                        Đóng
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setRoomLifecyclePanel((prev) =>
                            prev ? { ...prev, closeMode: 'manual', error: null } : null
                          )
                        }
                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                          roomLifecyclePanel.closeMode === 'manual'
                            ? 'bg-emerald-500/15 border-emerald-400 text-white'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <div className="text-xs font-bold">Mở liên tục · Đóng thủ công</div>
                        <div className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                          Link mở cho học sinh vào làm (chỉ giới hạn {selectedRoom.durationMinutes}{' '}
                          phút mỗi lượt làm bài) đến khi bạn bấm Đóng link.
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setRoomLifecyclePanel((prev) =>
                            prev ? { ...prev, closeMode: 'scheduled', error: null } : null
                          )
                        }
                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                          roomLifecyclePanel.closeMode === 'scheduled'
                            ? 'bg-blue-500/20 border-blue-400 text-white'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <div className="text-xs font-bold">Hẹn giờ tự động đóng link</div>
                        <div className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                          Link mở ngay cho học sinh làm bài và tự động đóng vào thời điểm hẹn bên
                          dưới.
                        </div>
                      </button>
                    </div>

                    {roomLifecyclePanel.closeMode === 'scheduled' && (
                      <div className="space-y-2 pt-1">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                          <label className="text-[11px] font-semibold text-slate-300 shrink-0">
                            Thời điểm đóng link:
                          </label>
                          <input
                            type="datetime-local"
                            value={roomLifecyclePanel.closeAtInput}
                            onChange={(e) =>
                              setRoomLifecyclePanel((prev) =>
                                prev
                                  ? { ...prev, closeAtInput: e.target.value, error: null }
                                  : null
                              )
                            }
                            className="px-3 py-1.5 text-xs bg-slate-950 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-400"
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-slate-400">Chọn nhanh:</span>
                          {[
                            { label: '+1 giờ', ms: 60 * 60 * 1000 },
                            { label: '+2 giờ', ms: 2 * 60 * 60 * 1000 },
                            { label: '+1 ngày', ms: 24 * 60 * 60 * 1000 },
                            { label: '+3 ngày', ms: 3 * 24 * 60 * 60 * 1000 },
                            { label: '+7 ngày', ms: 7 * 24 * 60 * 60 * 1000 },
                          ].map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() =>
                                setRoomLifecyclePanel((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        closeAtInput: toDatetimeLocalValue(Date.now() + preset.ms),
                                        error: null,
                                      }
                                    : null
                                )
                              }
                              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-slate-200 cursor-pointer"
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {roomLifecyclePanel.error && (
                      <div className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-500/60 text-rose-200 text-xs flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{roomLifecyclePanel.error}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setRoomLifecyclePanel(null)}
                        className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-semibold cursor-pointer"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        disabled={actionBusyCode === selectedRoom.roomCode}
                        onClick={() => handleConfirmRoomLifecycle(selectedRoom)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-extrabold cursor-pointer"
                      >
                        {actionBusyCode === selectedRoom.roomCode ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : roomLifecyclePanel.action === 'reopen' ? (
                          <RotateCcw className="w-3.5 h-3.5" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {roomLifecyclePanel.action === 'reopen'
                            ? 'Xác nhận mở lại link'
                            : 'Lưu chế độ đóng link'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {limit743(selectedRoom.title)>0&&(loaded743===selectedRoom.roomCode?
                <Board743 key={selectedRoom.roomCode} room={selectedRoom} students={classStudents} participants={participants} now={nowMs} synced={cloudSyncStatus.studentsSynced}/>:
                <p className="p-4 text-sm">{loaded743==='failed:'+selectedRoom.roomCode?'Chưa đọc được lượt làm. Kiểm tra kết nối và tải lại.':'Đang chờ danh sách lượt làm để đối chiếu…'}</p>)}
              {/* 4 Live KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-slate-200 bg-slate-50/70 divide-x divide-y sm:divide-y-0 divide-slate-200">
                <div className="p-3.5">
                  <div className="text-[11px] font-semibold text-slate-500">Đang chờ mở</div>
                  <div className="text-xl font-black text-amber-600 tabular-nums mt-0.5">
                    {liveStats.waiting}
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="text-[11px] font-semibold text-slate-500">Đang làm bài</div>
                  <div className="text-xl font-black text-blue-700 tabular-nums mt-0.5">
                    {liveStats.inProgress}
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="text-[11px] font-semibold text-slate-500">Đã nộp / Khóa</div>
                  <div className="text-xl font-black text-emerald-700 tabular-nums mt-0.5">
                    {liveStats.finished}
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="text-[11px] font-semibold text-slate-500">Vi phạm chuyển tab</div>
                  <div
                    className={`text-xl font-black tabular-nums mt-0.5 ${
                      liveStats.violations > 0 ? 'text-rose-600' : 'text-slate-700'
                    }`}
                  >
                    {liveStats.violations}
                  </div>
                </div>
              </div>

              {/* Monitor Filter, Search & Excel Export Toolbar */}
              <div className="p-4 border-b border-slate-100 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: `Tất cả (${participants.length})` },
                        {
                          id: 'in_progress',
                          label: `Đang làm/Chờ (${liveStats.waiting + liveStats.inProgress})`,
                        },
                        { id: 'submitted', label: `Đã nộp (${liveStats.finished})` },
                        {
                          id: 'violated',
                          label: `Có vi phạm (${participants.filter((p) => p.violationCount > 0).length})`,
                        },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setMonitorFilter(f.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                          monitorFilter === f.id
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={monitorClassFilter}
                      onChange={(e) => setMonitorClassFilter(e.target.value)}
                      aria-label="Lọc theo lớp"
                      className="px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="all">Tất cả lớp</option>
                      {participantClassOptions.map((cls) => (
                        <option key={cls} value={cls}>
                          Lớp {cls}
                        </option>
                      ))}
                    </select>

                    <div className="relative w-full sm:w-52">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={monitorSearch}
                        onChange={(e) => setMonitorSearch(e.target.value)}
                        placeholder="Tìm tên, SBD, lớp..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Export Excel Bar above table */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <div className="text-[11px] text-slate-500">
                    {excelExportNotice ? (
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {excelExportNotice}
                      </span>
                    ) : filteredSummaryStats.gradedCount > 0 ? (
                      <span>
                        Thống kê nhanh ({filteredSummaryStats.total} HS): ĐTB{' '}
                        <strong className="text-slate-800">{filteredSummaryStats.avg}</strong> • Cao nhất{' '}
                        <strong className="text-emerald-700">{filteredSummaryStats.max}</strong> • Thấp nhất{' '}
                        <strong className="text-rose-700">{filteredSummaryStats.min}</strong> • Đạt ≥ 5:{' '}
                        <strong className="text-blue-700">
                          {filteredSummaryStats.passRate} ({filteredSummaryStats.passCount}/
                          {filteredSummaryStats.gradedCount})
                        </strong>
                      </span>
                    ) : (
                      <span>
                        Hiển thị {filteredParticipants.length}/{participants.length} học sinh trong phòng
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isRefreshingParticipants}
                      onClick={() => handleRefreshParticipants(false)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-60 text-slate-700 text-xs font-bold transition cursor-pointer"
                      title="Đồng bộ lại danh sách điểm trực tiếp từ máy chủ"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 text-blue-600 ${
                          isRefreshingParticipants ? 'animate-spin' : ''
                        }`}
                      />
                      <span>{isRefreshingParticipants ? 'Đang tải...' : 'Làm mới điểm'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={
                        hasActiveMonitorFilter
                          ? filteredParticipants.length === 0
                          : participants.length === 0
                      }
                      onClick={() =>
                        handleExportExcel(hasActiveMonitorFilter ? 'filtered' : 'all')
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-xs font-bold shadow-xs transition cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>
                        {hasActiveMonitorFilter
                          ? `Xuất Excel đang lọc (${filteredParticipants.length} HS)`
                          : `Xuất Excel (${participants.length} HS)`}
                      </span>
                    </button>

                    {hasActiveMonitorFilter && participants.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleExportExcel('all')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>Xuất toàn bộ phòng ({participants.length} HS)</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Live Participants Table */}
              <div className="overflow-x-auto">
                {filteredParticipants.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-500 space-y-2">
                    <Users className="w-8 h-8 text-slate-300 mx-auto" />
                    <p>
                      {participants.length === 0
                        ? `Chưa có học sinh nào vào phòng. Hãy chia sẻ mã ${selectedRoom.roomCode} hoặc nút Sao chép link nhanh cho cả lớp.`
                        : 'Không tìm thấy học sinh nào khớp bộ lọc.'}
                    </p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                        <th className="py-3 px-4">Học sinh</th>
                        <th className="py-3 px-3">Lớp</th>
                        <th className="py-3 px-3">Mã đề</th>
                        <th className="py-3 px-3">Trạng thái</th>
                        <th className="py-3 px-3">Tiến độ</th>
                        <th className="py-3 px-3">Điểm số</th>
                        <th className="py-3 px-3">Chuyển tab</th>
                        <th className="py-3 px-3">Thời gian</th>
                        <th className="py-3 px-3 text-right">Xóa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredParticipants.map((p) => {
                        const progressPct =
                          p.totalQuestions > 0
                            ? Math.min(100, Math.round((p.answeredCount / p.totalQuestions) * 100))
                            : 0;
                        const isFinished = p.status === 'submitted' || p.status === 'locked';
                        const isRecentlySubmitted =
                          isFinished && p.submittedAtMs > 0 && nowMs - p.submittedAtMs <= 120000;

                        return (
                          <tr
                            key={p.participantId}
                            className={`hover:bg-slate-50/70 transition ${
                              isRecentlySubmitted ? 'bg-emerald-50/45' : ''
                            }`}
                          >
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-slate-900">{p.studentName}</span>
                                {isRecentlySubmitted && (
                                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-600 text-white font-bold text-[10px]">
                                    Mới nộp
                                  </span>
                                )}
                              </div>
                              {p.studentCode && (
                                <div className="text-[11px] text-slate-400 font-mono">
                                  SBD: {p.studentCode}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 font-semibold text-slate-700">
                              {p.studentClass}
                            </td>
                            <td className="py-3 px-3">
                              <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200 font-mono font-bold text-[11px]">
                                {p.assignedVariantCode || selectedRoom.examCode}
                              </span>
                            </td>
                            <td className="py-3 px-3">
                              {p.status === 'waiting' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 font-bold text-[11px]">
                                  <Clock className="w-3 h-3" /> Đang chờ
                                </span>
                              )}
                              {p.status === 'in_progress' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 font-bold text-[11px]">
                                  <Eye className="w-3 h-3 animate-pulse" /> Đang làm bài
                                </span>
                              )}
                              {p.status === 'submitted' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                                  <CheckCircle2 className="w-3 h-3" /> Đã nộp bài
                                </span>
                              )}
                              {p.status === 'locked' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[11px]">
                                  <XCircle className="w-3 h-3" /> Bị khóa
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-slate-700">
                                  {p.answeredCount}/{p.totalQuestions || '?'}
                                </span>
                                <div className="w-16 h-1.5 rounded-full bg-slate-200 overflow-hidden hidden sm:block">
                                  <div
                                    className="h-full bg-blue-600 transition-all duration-300"
                                    style={{ width: `${progressPct}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              {isFinished ? (
                                <span className="font-black text-sm text-blue-800 tabular-nums">
                                  {p.totalScore}{' '}
                                  <span className="text-[11px] font-normal text-slate-400">
                                    /{p.maxScore}
                                  </span>
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg font-bold text-[11px] tabular-nums ${
                                  p.violationCount > 0
                                    ? 'bg-rose-100 text-rose-700 border border-rose-200'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                <ShieldAlert className="w-3 h-3" />
                                {p.violationCount}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-slate-500 text-[11px] tabular-nums">
                              {isFinished ? (
                                <div>
                                  <div className="font-semibold text-slate-700">
                                    {formatDurationMMSS(p.durationSeconds)}
                                  </div>
                                  {p.submittedAtMs > 0 && (
                                    <div className="text-[10px] text-slate-400">
                                      {new Date(p.submittedAtMs).toLocaleTimeString('vi-VN')}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                formatDateTimeShort(p.joinedAtMs)
                              )}
                            </td>
                            <td className="py-3 px-3 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  deleteRoomParticipant(selectedRoom.roomCode, p.participantId)
                                }
                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer"
                                title="Xóa lượt tham gia này"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-xs text-slate-500 space-y-3">
              <Radio className="w-10 h-10 text-blue-200 mx-auto" />
              <div className="text-sm font-bold text-slate-800">
                Chọn một phòng thi ở danh sách bên trái hoặc tạo phòng mới
              </div>
              <p className="max-w-md mx-auto">
                Sau khi tạo phòng, học sinh nhập mã phòng 6 ký tự tại mục Ôn luyện &amp; Kiểm tra
                hoặc bấm trực tiếp vào link chia sẻ để tham gia làm bài.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const status743={done:'Đã nộp đúng hạn',late:'Nộp muộn',active:'Đang làm',waiting:'Đang chờ',missing:'Chưa vào',locked:'Bị khóa',expired:'Chưa nộp khi hết hạn',review:'Cần đối chiếu'};
function match743(room:OnlineExamRoom,students:ClassStudentRecord[],participants:ExamRoomParticipant[],now:number){
 const classes=Array.from(new Set(room.targetClasses.map(normalizeClassName)));
 const norm=(s:string)=>s.trim().toUpperCase();
 const key=(c:string,id:string)=>JSON.stringify([normalizeClassName(c),norm(id)]);
 const roster=students.filter(x=>classes.includes(normalizeClassName(x.className)));
 const index=new Map<string,ClassStudentRecord[]>(),groups=new Map<string,ExamRoomParticipant[]>();
 const unmatched:ExamRoomParticipant[]=[];
 for(const s of roster){
   const k=key(s.className,s.studentId);
   index.set(k,[...(index.get(k)||[]),s]);
 }
 const same=(s:string)=>s.normalize('NFC').toLowerCase().trim().replace(/\s+/g,' ');
 for(const p of participants){
   if(p.roomCode!==room.roomCode)continue;
   const k=key(p.studentClass,p.studentCode||''),a=index.get(k);
   if(!p.studentCode||a?.length!==1||same(a[0].fullName)!==same(p.studentName)){
     unmatched.push(p);continue;
   }
   groups.set(k,[...(groups.get(k)||[]),p]);
 }
 const end=room.startMode==='scheduled'?room.closeAtMs:0;
 const closed=room.roomStatus==='ended'||(end>0&&now>=end);
 const rows=roster.map(s=>{
   const k=key(s.className,s.studentId),list=groups.get(k)||[];
   const submitted=list.filter(x=>x.status==='submitted'&&x.submittedAtMs>0).sort((a,b)=>a.submittedAtMs-b.submittedAtMs);
   const first=submitted[0];
   const issue=index.get(k)!.length!==1||unmatched.some(p=>key(p.studentClass,p.studentCode||'')===k)||list.some(p=>p.status==='submitted'&&!p.submittedAtMs);
   const status:keyof typeof status743=issue?'review':first?(end>0&&first.submittedAtMs>end?'late':'done'):
    list.some(x=>x.status==='locked')?'locked':!list.length?'missing':closed?'expired':list.some(x=>x.status==='in_progress')?'active':'waiting';
   return {cls:normalizeClassName(s.className),code:s.studentId,name:s.fullName,status,
     attempts:list.length,time:first?.submittedAtMs||0,
     again:!!first&&list.some(x=>x.status==='in_progress'||x.status==='locked')};
 });
 return {rows,unmatched,classes};
}
function Board743({room,students,participants,now,synced}:{room:OnlineExamRoom;students:ClassStudentRecord[];participants:ExamRoomParticipant[];now:number;synced:boolean}){
 const [cls,pick]=useState(''),[kind,choose]=useState(''),[term,type]=useState('');
 const {rows,unmatched,classes}=useMemo(()=>match743(room,students,participants,now),[room,students,participants,now]);
 const filtered=rows.filter(r=>(!cls||r.cls===cls)&&(!kind||r.status===kind)&&
    (r.name+' '+r.code).toLowerCase().includes(term.toLowerCase().trim()));
 const date=(ms:number)=>ms>0?new Date(ms).toLocaleString('vi-VN'):'—';
 const caption=(r:typeof rows[number])=>status743[r.status]+(r.again?' · Xem lượt sau':'');
 function download(){
   const safe=(v:string)=>'"'+(/^\s*[=+@-]/.test(v)?"'":'')+v.replace(/"/g,'""')+'"';
   const matrix=[['Mã phòng','Lớp','Mã HS','Họ tên','Trạng thái','Lượt vào','Lần nộp đầu'],...filtered.map(r=>[room.roomCode,r.cls,r.code,r.name,caption(r),String(r.attempts),date(r.time)])];
   const url=URL.createObjectURL(new Blob(['\uFEFF'+matrix.map(row=>row.map(safe).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
   const a=document.createElement('a');a.href=url;a.download='Tien_do_'+room.roomCode+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
 }
 const field='p-2 text-xs rounded-lg border border-slate-300 bg-white min-w-0';
 return <section className="bg-blue-50 p-4 space-y-3 text-sm text-slate-800">
 <h3 className="text-base font-bold text-blue-950">Tiến độ theo sổ lớp · {room.roomCode}</h3>
 <p className="text-xs">Mở {date(room.openAtMs)} · Hạn {date(room.closeAtMs)} · Tối đa {limit743(room.title)} lượt · {room.allowAnswerReview?'Cho xem đáp án':'Ẩn đáp án'}</p>
 {!synced&&<p className="text-amber-800">Sổ lớp chưa đồng bộ. Hãy kiểm tra lại trước khi nhắc học sinh.</p>}
 <div className="grid sm:grid-cols-2 gap-2">
 {classes.map(c=>{
   const group=rows.filter(x=>x.cls===c),done=group.filter(x=>['done','late'].includes(x.status)).length;
   return <button key={c} type="button" onClick={()=>{pick(c);choose('');type('')}} className={'text-left rounded-xl p-3 border bg-white cursor-pointer '+(cls===c?'border-blue-700':'border-slate-200')}>
   <b>{c} · {group.length?done+'/'+group.length+' đã nộp':'Chưa có danh sách'}</b>
   <progress className="block w-full accent-teal-600 my-2" max={group.length||1} value={done}/>
   <span className="text-xs">Chưa vào {group.filter(x=>x.status==='missing').length} · Nộp muộn {group.filter(x=>x.status==='late').length} · Cần đối chiếu {group.filter(x=>x.status==='review').length}</span></button>
 })}</div>
 <div className="flex flex-wrap gap-2">
 <select className={field} aria-label="Lọc lớp giao bài" value={cls} onChange={e=>pick(e.target.value)}><option value="">Tất cả lớp</option>{classes.map(c=><option key={c}>{c}</option>)}</select>
 <select className={field} aria-label="Lọc tiến độ" value={kind} onChange={e=>choose(e.target.value)}><option value="">Mọi trạng thái</option>{Object.entries(status743).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
 <input className={field+' flex-1 basis-36'} value={term} placeholder="Tìm theo tên hoặc mã" onChange={e=>type(e.target.value)}/>
 <button type="button" className="px-3 py-2 rounded-xl bg-blue-800 disabled:opacity-50 text-white font-bold text-xs cursor-pointer" disabled={!filtered.length||!synced} onClick={download}>Tải CSV · {filtered.length} HS</button></div>
 <div className="max-h-72 overflow-auto rounded-xl bg-white divide-y divide-slate-100">
 {filtered.map((r,i)=><div key={i} className="flex flex-wrap justify-between p-3 gap-1 text-xs"><div><b>{r.name}</b><div>{r.cls} · {r.code} · {r.attempts} lượt</div></div>
 <div><b className={r.status==='done'?'text-emerald-800':'text-amber-800'}>{caption(r)}</b><div>{date(r.time)}</div></div></div>)}
 {!filtered.length&&<p className="p-3">Không có kết quả.</p>}</div>
 {!!unmatched.length&&<details><summary className="text-amber-900 font-semibold cursor-pointer">{unmatched.length} lượt chưa khớp sổ lớp</summary>{unmatched.map(p=><p key={p.participantId}>{p.studentClass} · {p.studentCode||'Thiếu mã'} · {p.studentName}</p>)}</details>}
 <p className="text-xs text-slate-600">Mỗi học sinh được tính một lần theo lần nộp hợp lệ đầu tiên. Giờ nộp ghi từ thiết bị. Hạn đóng chặn lượt mới. Bài đồng bộ sau hạn có thể hiện nộp muộn. Kiểm tra các lượt cụ thể ở bảng bên dưới.</p>
 </section>
}
function Settings743({count,setCount}:{count:number;setCount:(n:number)=>void}){
 return <section className="bg-blue-50 border border-blue-200 rounded-2xl p-4 space-y-2 text-sm text-blue-950">
 <label className="block font-bold cursor-pointer"><input type="checkbox" checked={!!count} onChange={e=>setCount(e.target.checked?1:0)}/> Giao bài theo lớp</label>
 {count>0&&<><label className="block">Số lượt tối đa mỗi học sinh <select className="bg-white rounded-lg border p-1" value={count} onChange={e=>setCount(+e.target.value)}>{[1,2,3].map(v=><option key={v}>{v}</option>)}</select></label>
 <p className="text-xs">Chọn lớp và lịch bên dưới. Học sinh đăng nhập bằng mã trong sổ lớp rồi vào bằng mã phòng hoặc liên kết. Lượt mới chỉ mở sau khi nộp lượt trước. Tự chia sẻ mã với học sinh.</p>
 {count>1&&<p className="text-xs text-amber-900">Nếu cho xem đáp án, học sinh có thể thấy lời giải trước lượt tiếp theo.</p>}</>}
 </section>
}
