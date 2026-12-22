import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  StudentInfo,
  ExamConfig,
  ExamSubmission,
  OnlineExamRoom,
  ExamRoomParticipant,
  SavedOnlineExamDraft,
} from './types/math';
import { StorageService } from './services/storageService';
import { gradeExamSubmission } from './services/examGrading';

import {
  clearOnlineExamDraft,
  computeEffectiveRemainingSeconds,
  enqueuePendingParticipantResult,
  flushPendingParticipantResults,
  getExamRoomByCode,
  getLatestActiveOnlineExamDraft,
  hasPendingParticipantResults,
  isRoomEffectivelyClosed,
  normalizeRoomCode,
  submitParticipantResult,
  subscribeExamRoomByCode,
  syncParticipantProgress,
} from './services/onlineExamService';
import { getPendingExamSubmissions } from './services/classroomService';
import { useAuth } from './contexts/AuthContext';
import { useDraftGuard } from './contexts/DraftGuardContext';
import { Navbar, ActiveTab } from './components/Navbar';
import { StudentModal } from './components/StudentModal';
import { OverviewView } from './components/OverviewView';
import { importWithRetry, lazyWithRetry } from './utils/lazyWithRetry';
import type { AssessmentSubTab } from './components/AssessmentHubView';

const loadRoom = () => importWithRetry(() => import('./components/ExamRoom'));
const TheoryView = lazyWithRetry(() =>
  import('./components/TheoryView').then((m) => ({ default: m.TheoryView }))
);
const AssessmentHubView = lazyWithRetry(async () => {
  const [view, bank] = await Promise.all([
    importWithRetry(() => import('./components/AssessmentHubView')),
    importWithRetry(() => import('./services/questionBankStore')),
    loadRoom(),
  ]);
  void bank.loadCustomQuestionsFromFirestore().catch(() => {});
  return { default: view.AssessmentHubView };
});
const ExamRoom = lazyWithRetry(() => loadRoom().then((m) => ({ default: m.ExamRoom })));
const ExamResultView = lazyWithRetry(() =>
  import('./components/ExamResultView').then((m) => ({ default: m.ExamResultView }))
);
const TeacherDashboard = lazyWithRetry(async () => {
  const [view, bank] = await Promise.all([
    importWithRetry(() => import('./components/TeacherDashboard')),
    importWithRetry(() => import('./services/questionBankStore')),
    loadRoom(),
  ]);
  void bank.loadCustomQuestionsFromFirestore().catch(() => {});
  return { default: view.TeacherDashboard };
});
const MathGameView = lazyWithRetry(async () => {
  const [view, bank] = await Promise.all([
    importWithRetry(() => import('./components/MathGameView')),
    importWithRetry(() => import('./services/questionBankStore')),
  ]);
  void bank.loadCustomQuestionsFromFirestore().catch(() => {});
  return { default: view.MathGameView };
});
import { FloatingAiTutor } from './components/FloatingAiTutor';
import { ExternalAiPrompt } from './components/AiTutorView';
import { TeacherLoginModal } from './components/TeacherLoginModal';
import { Footer } from './components/Footer';
import { SYSTEM_BRAND_NAME } from './utils/branding';
import { recordAndGetVisitStats, VisitStats } from './utils/visitCounter';

const waiting = <p role="status" className="p-6 text-center text-slate-600">Đang tải nội dung…</p>;

function readRoomCodeFromLocation(): string {
  try {
    const searchCode = new URLSearchParams(window.location.search).get('room');
    if (searchCode) return normalizeRoomCode(searchCode);
    const hash = window.location.hash || '';
    const qIdx = hash.indexOf('?');
    if (qIdx >= 0) {
      const hashCode = new URLSearchParams(hash.slice(qIdx)).get('room');
      if (hashCode) return normalizeRoomCode(hashCode);
    }
    return '';
  } catch {
    return '';
  }
}

export default function App() {
  const {
    user,
    roleLoading,
    canAccessTeacherTools,
    getActiveBranding,
    syncStudentProfile,
    saveSubmissionToCloud,
    subscribeCloudSubmissions,
    flushPendingCloudSync,
  } = useAuth();
  const { guardNavigation } = useDraftGuard();

  const [initialRoomCode, setInitialRoomCode] = useState<string>(() => readRoomCodeFromLocation());

  // LMS Navigation State (4 primary tabs + role-gated teacher_workspace)
  const [activeTab, setActiveTab] = useState<ActiveTab>(() =>
    readRoomCodeFromLocation().length === 6 ? 'assessment' : 'overview'
  );
  const [lastNonGameTab, setLastNonGameTab] = useState<ActiveTab>('overview');

  // Deep-link state for Learning Hub & Assessment Hub
  const [learningChapterId, setLearningChapterId] = useState<string | undefined>(undefined);
  const [learningSubTab, setLearningSubTab] = useState<'theory' | 'sgk'>('theory');
  const [assessmentSubTab, setAssessmentSubTab] = useState<AssessmentSubTab>(() =>
    readRoomCodeFromLocation().length === 6 ? 'exam' : 'practice'
  );
  const [assessmentChapterId, setAssessmentChapterId] = useState<string>('all');

  // Floating AI Tutor contextual prompt state (for "Hỏi Trợ lý AI" on exercises)
  const [pendingAiPrompt, setPendingAiPrompt] = useState<ExternalAiPrompt | null>(null);

  // Student Info state
  const [studentInfo, setStudentInfo] = useState<StudentInfo>(() =>
    StorageService.getStudentInfo()
  );
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [requiredBeforeExam, setRequiredBeforeExam] = useState(false);

  // Exam taking state
  const [activeExamConfig, setActiveExamConfig] = useState<ExamConfig | null>(null);
  const [activeInitialRemainingSeconds, setActiveInitialRemainingSeconds] = useState<
    number | undefined
  >(undefined);
  const [activeResumeDraft, setActiveResumeDraft] = useState<SavedOnlineExamDraft | null>(null);
  const [activeRoomCloseAtMs, setActiveRoomCloseAtMs] = useState<number | undefined>(undefined);
  const [activeOnlineRoomEnded, setActiveOnlineRoomEnded] = useState(false);
  const [activeSubmission, setActiveSubmission] = useState<ExamSubmission | null>(null);
  const [examCloudSyncState, setExamCloudSyncState] = useState<'syncing' | 'synced' | 'pending'>(
    'synced'
  );

  const isSubmittingExamRef = useRef(false);
  const activeRoomAllowAnswerReviewRef = useRef(false);

  // Local submissions cache merged with cloud submissions for signed-in students
  const [submissions, setSubmissions] = useState<ExamSubmission[]>(() =>
    StorageService.getSubmissions()
  );

  useEffect(() => {
    if (!user || canAccessTeacherTools) {
      setSubmissions(StorageService.getSubmissions());
      return;
    }
    const unsub = subscribeCloudSubmissions(
      (cloudRows) => {
        const localRows = StorageService.getSubmissions();
        const map = new Map<string, ExamSubmission>();
        cloudRows.forEach((rec) => {
          const normKey = rec.id.startsWith('sub_') ? rec.id.slice(4) : rec.id;
          map.set(normKey, {
            id: normKey,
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
          });
        });
        localRows.forEach((ls) => map.set(ls.id, ls));
        setSubmissions(
          Array.from(map.values()).sort((a, b) =>
            String(b.submittedAt || '').localeCompare(String(a.submittedAt || ''))
          )
        );
      },
      () => {
        // fallback to local cache
      }
    );
    return () => unsub();
  }, [user, canAccessTeacherTools, subscribeCloudSubmissions]);

  // Visit counter (tracked for all visitors; UI strictly restricted to Admin)
  const [visitStats] = useState<VisitStats>(() => recordAndGetVisitStats());

  // Auto-open Assessment Hub when entering with ?room=XXXXXX link or on popstate
  useEffect(() => {
    if (initialRoomCode.length === 6) {
      setAssessmentSubTab('exam');
      setActiveTab('assessment');
    }
  }, [initialRoomCode]);

  useEffect(() => {
    const onPopState = () => {
      const code = readRoomCodeFromLocation();
      if (code.length === 6) {
        setInitialRoomCode(code);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Listen for teacher ending an active Online Exam Room while a student is taking the test
  useEffect(() => {
    const roomCode = activeExamConfig?.onlineRoomCode;
    if (!roomCode) {
      setActiveOnlineRoomEnded(false);
      return;
    }
    const unsub = subscribeExamRoomByCode(
      roomCode,
      (room) => {
        if (room) {
          activeRoomAllowAnswerReviewRef.current = Boolean(room.allowAnswerReview);
        }
        if (!room || isRoomEffectivelyClosed(room)) {
          setActiveOnlineRoomEnded(true);
          return;
        }
        setActiveRoomCloseAtMs(room.startMode === 'scheduled' ? room.closeAtMs : 0);
      },
      () => {
        // ignore listener network glitches during exam
      }
    );
    return () => unsub();
  }, [activeExamConfig?.onlineRoomCode]);

  const activeBranding = getActiveBranding(studentInfo.className);

  // Sync browser page title dynamically with active teacher branding or generic system brand
  useEffect(() => {
    document.title = activeBranding.isPersonalized
      ? `${SYSTEM_BRAND_NAME} — ${activeBranding.displayName}`
      : SYSTEM_BRAND_NAME;
  }, [activeBranding]);

  // Preload the room for direct invitation links.
  useEffect(() => {
    if (initialRoomCode) {
      void loadRoom().catch(() => {});
    }
  }, [initialRoomCode]);

  const retryExamCloudSync = useCallback(async () => {
    setExamCloudSyncState('syncing');
    try {
      await Promise.all([
        flushPendingParticipantResults().catch(() => false),
        flushPendingCloudSync().catch(() => {}),
      ]);
      const stillPending =
        hasPendingParticipantResults() || getPendingExamSubmissions().length > 0;
      setExamCloudSyncState(stillPending ? 'pending' : 'synced');
    } catch {
      setExamCloudSyncState('pending');
    }
  }, [flushPendingCloudSync]);

  // Flush queued participant results on boot, when connectivity returns, and every 5s while pending
  useEffect(() => {
    flushPendingParticipantResults().catch(() => false);
    const onOnline = () => {
      retryExamCloudSync().catch(() => {});
    };
    const interval = window.setInterval(() => {
      if (
        hasPendingParticipantResults() ||
        getPendingExamSubmissions().length > 0 ||
        examCloudSyncState === 'pending'
      ) {
        retryExamCloudSync().catch(() => {});
      }
    }, 5000);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.clearInterval(interval);
    };
  }, [examCloudSyncState, retryExamCloudSync]);

  // Auto-restore unfinished online exam session if browser reloaded mid-test (connection drop recovery)
  useEffect(() => {
    if (activeExamConfig) return;
    const draft = getLatestActiveOnlineExamDraft();
    if (!draft) return;
    void loadRoom().catch(() => {});
    let cancelled = false;
    getExamRoomByCode(draft.roomCode)
      .then((room) => {
        if (cancelled) return;
        if (!room || isRoomEffectivelyClosed(room)) {
          handleAutoSubmitExpiredDraftRef.current(
            {
              ...draft,
              config: {
                ...draft.config,
                allowAnswerReview: Boolean(room?.allowAnswerReview),
              },
            },
            'Phòng thi đã kết thúc — hệ thống đã tự động nộp bài và chấm điểm.'
          );
          return;
        }
        const remaining = computeEffectiveRemainingSeconds(room, Date.now(), draft.startedAtMs);
        if (remaining <= 0) {
          handleAutoSubmitExpiredDraftRef.current(
            {
              ...draft,
              config: {
                ...draft.config,
                allowAnswerReview: Boolean(room.allowAnswerReview),
              },
            },
            'Đã hết thời gian làm bài — hệ thống đã tự động nộp bài và chấm điểm.'
          );
          return;
        }
        activeRoomAllowAnswerReviewRef.current = Boolean(room.allowAnswerReview);
        setStudentInfo(draft.studentInfo);
        StorageService.setStudentInfo(draft.studentInfo);
        setActiveSubmission(null);
        setActiveOnlineRoomEnded(false);
        setActiveResumeDraft(draft);
        setActiveRoomCloseAtMs(room.startMode === 'scheduled' ? room.closeAtMs : 0);
        setActiveInitialRemainingSeconds(remaining);
        setActiveExamConfig({
          ...draft.config,
          allowAnswerReview: Boolean(room.allowAnswerReview),
        });
      })
      .catch(() => {
        // If still offline on reload, still resume from local checkpoint so student doesn't lose work
        if (cancelled) return;
        const fallbackDeadline =
          draft.roomCloseAtMs && draft.roomCloseAtMs > 0
            ? Math.min(draft.startedAtMs + draft.durationSeconds * 1000, draft.roomCloseAtMs)
            : draft.startedAtMs + draft.durationSeconds * 1000;
        const remaining = Math.max(0, Math.ceil((fallbackDeadline - Date.now()) / 1000));
        if (remaining <= 0) {
          handleAutoSubmitExpiredDraftRef.current(
            draft,
            'Đã hết thời gian làm bài — hệ thống đã tự động nộp bài và chấm điểm.'
          );
          return;
        }
        activeRoomAllowAnswerReviewRef.current = Boolean(draft.config.allowAnswerReview);
        setStudentInfo(draft.studentInfo);
        setActiveSubmission(null);
        setActiveOnlineRoomEnded(false);
        setActiveResumeDraft(draft);
        setActiveRoomCloseAtMs(draft.roomCloseAtMs);
        setActiveInitialRemainingSeconds(remaining);
        setActiveExamConfig(draft.config);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Automatically redirect students/guests away from Teacher Workspace
  useEffect(() => {
    if (!roleLoading && !canAccessTeacherTools) {
      if (activeTab === 'teacher_workspace') {
        setActiveTab('overview');
      }
      if (lastNonGameTab === 'teacher_workspace') {
        setLastNonGameTab('overview');
      }
    }
  }, [roleLoading, canAccessTeacherTools, activeTab, lastNonGameTab]);

  // Pre-fill student name from Google account when not set yet
  useEffect(() => {
    if (user?.displayName && !studentInfo.fullName) {
      const updated: StudentInfo = {
        ...studentInfo,
        fullName: user.displayName,
      };
      setStudentInfo(updated);
      StorageService.setStudentInfo(updated);
    }
  }, [user, studentInfo]);

  const handleSaveStudentInfo = (info: StudentInfo) => {
    setStudentInfo(info);
    StorageService.setStudentInfo(info);
    if (user) {
      syncStudentProfile(info).catch((err) =>
        console.error('Sync student profile failed:', err)
      );
    }
  };

  const refreshSubmissions = () => {
    setSubmissions(StorageService.getSubmissions());
  };

  // Exam flow handlers
  const handleStartExam = (config: ExamConfig) => {
    if (!studentInfo.fullName || !studentInfo.className) {
      setRequiredBeforeExam(true);
      setIsStudentModalOpen(true);
      return;
    }
    isSubmittingExamRef.current = false;
    activeRoomAllowAnswerReviewRef.current = Boolean(config.allowAnswerReview);
    setActiveSubmission(null);
    setActiveResumeDraft(null);
    setActiveRoomCloseAtMs(undefined);
    setActiveInitialRemainingSeconds(undefined);
    setActiveOnlineRoomEnded(false);
    setActiveExamConfig(config);
  };

  const handleLaunchOnlineRoom = useCallback(
    (payload: {
      config: ExamConfig;
      studentInfo: StudentInfo;
      room: OnlineExamRoom;
      participant: ExamRoomParticipant;
      remainingSeconds: number;
      resumeDraft?: SavedOnlineExamDraft | null;
    }) => {
      isSubmittingExamRef.current = false;
      activeRoomAllowAnswerReviewRef.current = Boolean(
        payload.room.allowAnswerReview ?? payload.config.allowAnswerReview
      );
      setStudentInfo(payload.studentInfo);
      StorageService.setStudentInfo(payload.studentInfo);
      setActiveSubmission(null);
      setActiveOnlineRoomEnded(false);
      setActiveResumeDraft(payload.resumeDraft || null);
      setActiveRoomCloseAtMs(payload.room.startMode === 'scheduled' ? payload.room.closeAtMs : 0);
      setActiveInitialRemainingSeconds(payload.remainingSeconds);
      setActiveExamConfig(payload.config);
    },
    []
  );

  const handleExamProgressUpdate = useCallback(
    (progress: { answeredCount: number; violationCount: number; totalQuestions: number }) => {
      if (isSubmittingExamRef.current) return;
      const roomCode = activeExamConfig?.onlineRoomCode;
      const participantId = activeExamConfig?.onlineParticipantId;
      if (!roomCode || !participantId) return;
      syncParticipantProgress(roomCode, participantId, progress).catch(() => {});
    },
    [activeExamConfig?.onlineRoomCode, activeExamConfig?.onlineParticipantId]
  );

  const finalizeExamSubmission = useCallback(
    (submission: ExamSubmission, roomCode?: string, participantId?: string) => {
      isSubmittingExamRef.current = true;
      const allowAnswerReview = roomCode
        ? activeRoomAllowAnswerReviewRef.current
        : Boolean(submission.allowAnswerReview);

      const studentSafeSubmission: ExamSubmission = {
        ...submission,
        allowAnswerReview,
        answers: {},
        questionsSnapshot: [],
        questionScores: undefined,
      };
      const presentationSubmission: ExamSubmission = allowAnswerReview
        ? {
            ...submission,
            allowAnswerReview: true,
          }
        : studentSafeSubmission;

      const syncTasks: Promise<boolean>[] = [];

      if (roomCode && participantId) {
        const totalQ = submission.questionsSnapshot.length;
        const answeredCount = submission.questionsSnapshot.filter((q) => {
          const a = submission.answers[q.id];
          if (!a) return false;
          if (q.type === 'mcq') return a.selectedOption !== undefined;
          if (q.type === 'true_false')
            return Boolean(a.tfSelections && Object.keys(a.tfSelections).length > 0);
          if (q.type === 'short_answer')
            return Boolean((a.shortAnswerText || '').trim().length > 0);
          if (q.type === 'essay')
            return Boolean((a.essayAnswerText || '').trim().length > 0);
          return false;
        }).length;
        syncTasks.push(
          submitParticipantResult(roomCode, participantId, submission, answeredCount, totalQ)
            .then(() => true)
            .catch((err) => {
              console.error('Online exam participant submit sync failed, queuing retry:', err);
              enqueuePendingParticipantResult({
                roomCode,
                participantId,
                submission,
                answeredCount,
                totalQuestions: totalQ,
              });
              return false;
            })
        );
      }

      StorageService.saveSubmission(studentSafeSubmission);
      refreshSubmissions();
      setExamCloudSyncState('syncing');

      syncTasks.push(
        saveSubmissionToCloud(studentSafeSubmission)
          .then(() => true)
          .catch(() => false)
      );

      Promise.all(syncTasks).then((results) => {
        setExamCloudSyncState(results.every(Boolean) ? 'synced' : 'pending');
      });

      setActiveExamConfig(null);
      setActiveResumeDraft(null);
      setActiveRoomCloseAtMs(undefined);
      setActiveInitialRemainingSeconds(undefined);
      setActiveOnlineRoomEnded(false);
      activeRoomAllowAnswerReviewRef.current = false;
      setActiveSubmission(presentationSubmission);
    },
    [saveSubmissionToCloud]
  );

  const handleFinishExam = (submission: ExamSubmission) => {
    finalizeExamSubmission(
      submission,
      activeExamConfig?.onlineRoomCode,
      activeExamConfig?.onlineParticipantId
    );
  };

  const handleAutoSubmitExpiredDraft = useCallback(
    (draft: SavedOnlineExamDraft, reason: string) => {
      clearOnlineExamDraft(draft.roomCode);
      setStudentInfo(draft.studentInfo);
      StorageService.setStudentInfo(draft.studentInfo);
      const elapsedSeconds = Math.min(
        draft.durationSeconds,
        Math.max(0, Math.round((Date.now() - draft.startedAtMs) / 1000))
      );
      const graded = gradeExamSubmission({
        config: draft.config,
        studentInfo: draft.studentInfo,
        examQuestions: draft.questions,
        answers: draft.answers,
        elapsedSeconds,
        violationCount: draft.violationCount,
        violationLogs: draft.violationLogs,
        status: 'completed',
        autoSubmittedReason: reason,
      });
      activeRoomAllowAnswerReviewRef.current = Boolean(draft.config.allowAnswerReview);
      finalizeExamSubmission(graded, draft.roomCode, draft.participantId);
    },
    [finalizeExamSubmission]
  );

  const handleAutoSubmitExpiredDraftRef = useRef(handleAutoSubmitExpiredDraft);
  handleAutoSubmitExpiredDraftRef.current = handleAutoSubmitExpiredDraft;

  const handleExitExam = () => {
    if (
      window.confirm(
        'Bạn có chắc chắn muốn rời phòng thi không? Tiến trình làm bài sẽ không được lưu.'
      )
    ) {
      isSubmittingExamRef.current = false;
      activeRoomAllowAnswerReviewRef.current = false;
      if (activeExamConfig?.onlineRoomCode) {
        clearOnlineExamDraft(activeExamConfig.onlineRoomCode);
      }
      setActiveExamConfig(null);
      setActiveResumeDraft(null);
      setActiveRoomCloseAtMs(undefined);
      setActiveInitialRemainingSeconds(undefined);
      setActiveOnlineRoomEnded(false);
    }
  };

  // Tab switch helper with RBAC route guard and unsaved-draft protection
  const handleSelectTab = (tab: ActiveTab) => {
    if (tab === 'teacher_workspace' && !canAccessTeacherTools) {
      setActiveSubmission(null);
      setActiveTab('overview');
      return;
    }
    if (tab === activeTab && !activeSubmission) {
      return;
    }
    guardNavigation(() => {
      setActiveSubmission(null);
      if (tab !== 'math_game') {
        setLastNonGameTab(tab);
      }
      setActiveTab(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  // Cross-view LMS navigation helpers
  const handleOpenLearning = (chapterId?: string, subTab: 'theory' | 'sgk' = 'theory') => {
    if (chapterId) setLearningChapterId(chapterId);
    setLearningSubTab(subTab);
    handleSelectTab('learning');
  };

  const handleOpenAssessment = (subTab: AssessmentSubTab = 'practice', chapterId = 'all') => {
    setAssessmentSubTab(subTab);
    setAssessmentChapterId(chapterId);
    handleSelectTab('assessment');
  };

  const handleAskAi = (promptText: string) => {
    setPendingAiPrompt({
      id: Date.now(),
      text: promptText,
      autoSend: true,
    });
  };

  // Fullscreen ExamRoom (anti-cheat mode — Floating AI Tutor is intentionally NOT rendered here)
  if (activeExamConfig) {
    return (
      <React.Suspense fallback={waiting}>
      <ExamRoom
        config={activeExamConfig}
        studentInfo={studentInfo}
        initialRemainingSeconds={activeInitialRemainingSeconds}
        resumeDraft={activeResumeDraft}
        roomCloseAtMs={activeRoomCloseAtMs}
        forceAutoSubmit={activeOnlineRoomEnded}
        onProgressUpdate={
          activeExamConfig.onlineRoomCode ? handleExamProgressUpdate : undefined
        }
        onFinishExam={handleFinishExam}
        onExitExam={handleExitExam}
      />
      </React.Suspense>
    );
  }

  // Full-viewport 2D Game Shell
  if (activeTab === 'math_game') {
    return (
      <React.Suspense fallback={waiting}>
      <MathGameView
        studentInfo={studentInfo}
        onExitGame={() => setActiveTab(lastNonGameTab)}
      />
      </React.Suspense>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top 4-Item LMS Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={handleSelectTab}
        studentInfo={studentInfo}
        onOpenStudentModal={() => {
          setRequiredBeforeExam(false);
          setIsStudentModalOpen(true);
        }}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 pt-6 pb-10">
        <React.Suspense fallback={waiting}>
        {activeSubmission ? (
          <ExamResultView
            submission={activeSubmission}
            cloudSyncState={examCloudSyncState}
            onRetrySync={retryExamCloudSync}
            onRetake={() => {
              if (activeSubmission.onlineRoomCode) {
                setInitialRoomCode(activeSubmission.onlineRoomCode);
              }
              handleOpenAssessment('exam');
            }}
            onGoToTheory={() => handleOpenLearning(undefined, 'theory')}
          />
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewView
                studentInfo={studentInfo}
                submissions={submissions}
                visitStats={visitStats}
                onOpenLearning={handleOpenLearning}
                onOpenAssessment={handleOpenAssessment}
                onOpenGame={() => handleSelectTab('math_game')}
                onOpenTeacherWorkspace={
                  canAccessTeacherTools
                    ? () => handleSelectTab('teacher_workspace')
                    : undefined
                }
              />
            )}

            {activeTab === 'learning' && (
              <TheoryView
                initialChapterId={learningChapterId}
                initialLessonSubTab={learningSubTab}
                studentClass={studentInfo.className}
                onGoToPractice={(chapterId) => handleOpenAssessment('practice', chapterId)}
                onAskAi={handleAskAi}
              />
            )}

            {activeTab === 'assessment' && (
              <AssessmentHubView
                initialSubTab={assessmentSubTab}
                initialChapterId={assessmentChapterId}
                studentInfo={studentInfo}
                onSaveStudentInfo={handleSaveStudentInfo}
                initialRoomCode={initialRoomCode}
                onConsumeInitialRoomCode={() => setInitialRoomCode('')}
                onLaunchOnlineRoom={handleLaunchOnlineRoom}
                onStartExam={handleStartExam}
                onAutoSubmitExpiredDraft={handleAutoSubmitExpiredDraft}
                onOpenStudentModal={() => {
                  setRequiredBeforeExam(true);
                  setIsStudentModalOpen(true);
                }}
              />
            )}

            {activeTab === 'teacher_workspace' && canAccessTeacherTools && (
              <TeacherDashboard
                submissions={submissions}
                onRefreshSubmissions={refreshSubmissions}
                studentInfo={studentInfo}
                onStartExam={handleStartExam}
                onOpenStudentModal={() => {
                  setRequiredBeforeExam(true);
                  setIsStudentModalOpen(true);
                }}
                onExitWorkspace={() => handleSelectTab('learning')}
              />
            )}
          </>
        )}
        </React.Suspense>
      </main>

      {/* Footer */}
      <Footer branding={activeBranding} visitStats={visitStats} />

      {/* Bottom-Right Floating AI Tutor Chat Widget */}
      <FloatingAiTutor
        externalPrompt={pendingAiPrompt}
        onConsumeExternalPrompt={() => setPendingAiPrompt(null)}
      />

      {/* Student Class Declaration Modal */}
      <StudentModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        currentInfo={studentInfo}
        onSave={handleSaveStudentInfo}
        requiredBeforeExam={requiredBeforeExam}
      />

      {/* Teacher Username/Password & Admin Google Login Modal */}
      <TeacherLoginModal />
    </div>
  );
}
