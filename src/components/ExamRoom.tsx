import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ExamConfig,
  Question,
  SavedOnlineExamDraft,
  StudentInfo,
  StudentAnswer,
  ExamSubmission,
  ViolationLog,
} from '../types/math';
import { buildExamQuestions, gradeExamSubmission } from '../services/examGenerator';
import { groupExamQuestionsByMoetParts } from '../services/examMixerService';
import { clearOnlineExamDraft, saveOnlineExamDraft } from '../services/onlineExamService';
import { MathView } from './MathView';
import { QuestionImagesBlock } from './QuestionImagesBlock';
import {
  Clock,
  ShieldAlert,
  AlertTriangle,
  CheckCircle,
  Flag,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Lock,
  Send,
  HelpCircle,
  User,
} from 'lucide-react';

interface ExamRoomProps {
  config: ExamConfig;
  studentInfo: StudentInfo;
  initialRemainingSeconds?: number;
  resumeDraft?: SavedOnlineExamDraft | null;
  roomCloseAtMs?: number;
  forceAutoSubmit?: boolean;
  onProgressUpdate?: (progress: {
    answeredCount: number;
    violationCount: number;
    totalQuestions: number;
  }) => void;
  onFinishExam: (submission: ExamSubmission) => void;
  onExitExam: () => void;
}

// Toán 9 V05 — isolate the clock from the question tree.
function ExamClock({initial, listener}: {
  initial: number;
  listener: React.MutableRefObject<((value: number) => void) | null>;
}) {
  const [secondsRemaining, setSecondsRemaining] = useState(initial);
  React.useLayoutEffect(() => {
    listener.current = setSecondsRemaining;
    return () => { listener.current = null; };
  }, [listener]);
  // Format MM:SS
  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  const timeFormatted = `${minutes.toString().padStart(2, '0')}:${seconds
    .toString()
    .padStart(2, '0')}`;
  const isUrgent = secondsRemaining < 300; // under 5 min

  return (
        <div
          className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-xl border font-mono font-bold text-xs sm:text-sm tracking-wider shadow-inner shrink-0 ${
            isUrgent
              ? 'bg-rose-950/80 border-rose-500 text-rose-300 animate-pulse'
              : 'bg-slate-900 border-slate-700 text-amber-300'
          }`}
        >
          <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>{timeFormatted}</span>
        </div>

  );
}

export const ExamRoom: React.FC<ExamRoomProps> = ({
  config,
  studentInfo,
  initialRemainingSeconds,
  resumeDraft,
  roomCloseAtMs,
  forceAutoSubmit = false,
  onProgressUpdate,
  onFinishExam,
  onExitExam,
}) => {
  // 1. Generate questions pool based on resumed draft, prebuilt mixed variant, or deterministic examCode seed
  const examQuestions = useMemo(
    () =>
      resumeDraft?.questions && resumeDraft.questions.length > 0
        ? resumeDraft.questions
        : config.customQuestions && config.customQuestions.length > 0
          ? config.customQuestions
          : buildExamQuestions(config),
    [config, resumeDraft]
  );
  const examSections = useMemo(
    () => groupExamQuestionsByMoetParts(examQuestions),
    [examQuestions]
  );
  const sectionMetaByIndex = useMemo(() => {
    const map = new Map<
      number,
      {
        shortLabel: string;
        title: string;
        instruction: string;
        partNumber: number;
        partTotal: number;
      }
    >();
    for (const sec of examSections) {
      for (const item of sec.items) {
        map.set(item.globalIndex, {
          shortLabel: sec.shortLabel,
          title: sec.title,
          instruction: sec.instruction,
          partNumber: item.partNumber,
          partTotal: sec.items.length,
        });
      }
    }
    return map;
  }, [examSections]);
  const antiCheatEnabled = config.antiCheatEnabled !== false;
  const teacherLabel = config.teacherBranding?.isPersonalized
    ? config.teacherBranding.displayName
    : 'Giáo viên phụ trách';

  // Current Question index
  const [currentIndex, setCurrentIndex] = useState(() =>
    resumeDraft ? Math.min(Math.max(0, resumeDraft.currentIndex), Math.max(0, examQuestions.length - 1)) : 0
  );

  // Student Answers Map
  const [saveError712,setSaveError712]=useState(false);
  const [answers, setAnswers] = useState<Record<string, StudentAnswer>>(() => resumeDraft?.answers || {});
  const [flagged, setFlagged] = useState<Record<string, boolean>>(() => resumeDraft?.flagged || {});

  // Wall-clock personal timer from when this student started
  const startedAtMsRef = useRef<number>(resumeDraft?.startedAtMs || Date.now());
  const durationLimitSeconds = Math.max(
    60,
    resumeDraft?.durationSeconds || config.durationMinutes * 60
  );
  const personalDeadlineMsRef = useRef<number>(
    resumeDraft
      ? resumeDraft.startedAtMs + durationLimitSeconds * 1000
      : typeof initialRemainingSeconds === 'number'
        ? Date.now() + Math.max(0, initialRemainingSeconds) * 1000
        : startedAtMsRef.current + durationLimitSeconds * 1000
  );
  const effectiveRoomCloseAtMs =
    roomCloseAtMs !== undefined ? roomCloseAtMs : (resumeDraft?.roomCloseAtMs || 0);
  const effectiveRoomCloseAtMsRef = useRef<number>(effectiveRoomCloseAtMs);
  effectiveRoomCloseAtMsRef.current = effectiveRoomCloseAtMs;

  const computeRemainingMs = () => {
    const closeAt = effectiveRoomCloseAtMsRef.current;
    const deadlineMs =
      closeAt > 0
        ? Math.min(personalDeadlineMsRef.current, closeAt)
        : personalDeadlineMsRef.current;
    return Math.max(0, deadlineMs - Date.now());
  };

  const tickListener = useRef<((value: number) => void) | null>(null);

  // Anti-Cheat State
  const [violationCount, setViolationCount] = useState(() => resumeDraft?.violationCount || 0);
  const [violationLogs, setViolationLogs] = useState<ViolationLog[]>(
    () => resumeDraft?.violationLogs || []
  );
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');
  const [isLocked, setIsLocked] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const hasSubmittedRef = useRef(false);
  const progressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const violationCountRef = useRef(violationCount);
  violationCountRef.current = violationCount;
  const violationLogsRef = useRef(violationLogs);
  violationLogsRef.current = violationLogs;
  const handleSubmitExamRef = useRef<
    (
      status: 'completed' | 'locked',
      reason?: string,
      overrideViolationCount?: number,
      overrideViolationLogs?: ViolationLog[]
    ) => void
  >(() => {});

  // Request fullscreen on mount only if anti-cheat is enabled
  useEffect(() => {
    if (!antiCheatEnabled) return;
    try {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {
          // Fullscreen might be denied if not user-gesture, which is fine
        });
      }
    } catch (e) {
      console.log('Fullscreen request', e);
    }

    return () => {
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      } catch (e) {
        // cleanup ignore
      }
    };
  }, [antiCheatEnabled]);

  // Wall-clock Timer Countdown + exact deadline auto-submit (resistant to background throttling, sleep & network drops)
  useEffect(() => {
    if (isLocked || hasSubmittedRef.current) return;

    const checkExpiryAndTick = () => {
      const remainingMs = computeRemainingMs();
      const nextRemaining = Math.max(0, Math.ceil(remainingMs / 1000));
      tickListener.current?.(nextRemaining);
      if (remainingMs <= 0 && !hasSubmittedRef.current) {
        handleSubmitExamRef.current('completed', 'Hết thời gian làm bài.');
        return true;
      }
      return false;
    };

    if (checkExpiryAndTick()) return;

    const interval = setInterval(() => {
      if (checkExpiryAndTick()) {
        clearInterval(interval);
      }
    }, 1000);

    const exactTimeout = setTimeout(() => {
      checkExpiryAndTick();
    }, computeRemainingMs() + 30);

    const handleWakeUp = () => {
      checkExpiryAndTick();
    };
    document.addEventListener('visibilitychange', handleWakeUp);
    window.addEventListener('focus', handleWakeUp);
    window.addEventListener('pageshow', handleWakeUp);

    return () => {
      clearInterval(interval);
      clearTimeout(exactTimeout);
      document.removeEventListener('visibilitychange', handleWakeUp);
      window.removeEventListener('focus', handleWakeUp);
      window.removeEventListener('pageshow', handleWakeUp);
    };
  }, [isLocked, effectiveRoomCloseAtMs]);

  // Auto-save online exam checkpoint to survive connection loss / reload
  useEffect(() => {
    if (!config.onlineRoomCode || !config.onlineParticipantId || hasSubmittedRef.current) return;
    const stored712=saveOnlineExamDraft({
      roomCode: config.onlineRoomCode,
      participantId: config.onlineParticipantId,
      studentInfo,
      config,
      questions: examQuestions,
      answers,
      flagged,
      currentIndex,
      violationCount,
      violationLogs,
      startedAtMs: startedAtMsRef.current,
      durationSeconds: durationLimitSeconds,
      ...(effectiveRoomCloseAtMs > 0 ? { roomCloseAtMs: effectiveRoomCloseAtMs } : {}),
      updatedAtMs: Date.now(),
    });
    setSaveError712(stored712===false);
  }, [
    config,
    studentInfo,
    examQuestions,
    answers,
    flagged,
    currentIndex,
    violationCount,
    violationLogs,
    durationLimitSeconds,
    effectiveRoomCloseAtMs,
  ]);

  // Force auto-submit when online exam room is ended by teacher
  useEffect(() => {
    if (forceAutoSubmit && !hasSubmittedRef.current) {
      handleSubmitExamRef.current('completed', 'Phòng thi đã kết thúc theo lệnh giáo viên.');
    }
  }, [forceAutoSubmit]);

  const questionPanel = useRef<HTMLDivElement>(null);
  const hiddenVisit = useRef<number | null>(null);
  const lastMove = useRef({at: -Infinity, direction: 0});
  const move = (direction: number) => {
    const now = performance.now();
    if (lastMove.current.direction === direction && now - lastMove.current.at < 200) return;
    lastMove.current = {at: now, direction};
    setCurrentIndex(i => Math.max(0, Math.min(examQuestions.length - 1, i + direction)));
  };
  const jump = React.useCallback((index: number) => {
    lastMove.current.direction = 0;
    setCurrentIndex(index);
  },[]);
  React.useLayoutEffect(() => {
    const panel = questionPanel.current;
    if (!panel) return;
    panel.scrollTop = 0;
    const current = containerRef.current?.querySelector<HTMLButtonElement>('button[aria-current="step"]');
    if (current && current.offsetWidth) current.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [currentIndex]);

  // Record a violation
  const triggerViolation = (reason: string) => {
    if (!antiCheatEnabled || isLocked || hasSubmittedRef.current) return;

    const newCount = ++violationCountRef.current;
    const log: ViolationLog = {
      timestamp: new Date().toLocaleTimeString('vi-VN'),
      reason,
    };

    setViolationCount(newCount);
    violationLogsRef.current = [...violationLogsRef.current, log];
    setViolationLogs(violationLogsRef.current);

    if (newCount > config.maxViolations) {
      setIsLocked(true);
      setShowWarningModal(false);
      // Auto submit locked exam
      handleSubmitExam(
        'locked',
        `Tự động khóa bài: Vượt quá ${config.maxViolations} lần vi phạm quy chế thi!`,
        newCount,
        violationLogsRef.current
      );
    } else {
      setWarningMessage(
        `${reason}\n\nĐã ghi nhận ${newCount}/${config.maxViolations} lần. Bài sẽ tự khóa ở lần thứ ${config.maxViolations + 1}.\nĐồng hồ vẫn chạy. Hãy tiếp tục làm bài.`
      );
      setShowWarningModal(true);
    }
  };

  // Anti-Cheat Event Listeners: Page Visibility / ContextMenu
  useEffect(() => {
    if (!antiCheatEnabled || isLocked) return;

    // V07.4.13 · A busy UI must not extend an already finished hidden visit.
    const limitMs = 1000;
    let pending: ReturnType<typeof setTimeout> | undefined;
    const recordHidden = (end: number) => {
      const start = hiddenVisit.current;
      if (start === null || start < 0 || end - start < limitMs) return;
      hiddenVisit.current = -1;
      if (computeRemainingMs() > 0) triggerViolation('Trình duyệt báo trang làm bài bị ẩn ít nhất 1 giây. Nếu thiết bị tự khóa hoặc có cuộc gọi, hãy báo giáo viên.');
    };
    const handleVisibilityChange = (event: Event) => {
      const now = performance.now();
      // Some engines give timestamps in Unix time rather than the performance timebase.
      const stamp = event.timeStamp > 1e12 ? event.timeStamp - performance.timeOrigin : event.timeStamp;
      const at = Number.isFinite(stamp) && stamp > 0 && stamp <= now ? stamp : now;
      if (document.visibilityState === 'visible') {
        clearTimeout(pending);
        recordHidden(at);
        hiddenVisit.current = null;
      } else if (document.visibilityState === 'hidden' && hiddenVisit.current === null) {
        hiddenVisit.current = at;
        pending = setTimeout(() => {
          if (document.visibilityState === 'hidden' && hiddenVisit.current === at) {
            recordHidden(performance.now());
          }
        }, Math.max(0, limitMs + 10 - (now - at)));
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent devtools and shortcuts
      if (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'C' || e.key === 'J')) ||
        (e.ctrlKey && (e.key === 'u' || e.key === 'U'))
      ) {
        e.preventDefault();
        triggerViolation('Cố gắng mở công cụ kiểm tra trang web (Developer Tools)');
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('copy', handleCopy);

    return () => {
      clearTimeout(pending);
      hiddenVisit.current = null;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('copy', handleCopy);
    };
  }, [antiCheatEnabled, config.maxViolations, isLocked]);

  // Answer handlers
  const handleSelectMCQ = (qId: string, optIndex: number) => {
    if (isLocked) return;
    lastMove.current.direction = 0;
    setAnswers((prev) => ({
      ...prev,
      [qId]: {
        questionId: qId,
        type: 'mcq',
        selectedOption: optIndex,
      },
    }));
  };

  const handleSelectTF = (qId: string, sId: string, val: boolean) => {
    if (isLocked) return;
    lastMove.current.direction = 0;
    setAnswers((prev) => {
      const currentTF = prev[qId]?.tfSelections || {};
      return {
        ...prev,
        [qId]: {
          questionId: qId,
          type: 'true_false',
          tfSelections: {
            ...currentTF,
            [sId]: val,
          },
        },
      };
    });
  };

  const handleUpdateShort = (qId: string, text: string) => {
    if (isLocked) return;
    lastMove.current.direction = 0;
    setAnswers((prev) => ({
      ...prev,
      [qId]: {
        questionId: qId,
        type: 'short_answer',
        shortAnswerText: text,
      },
    }));
  };

  const handleUpdateEssay = (qId: string, text: string) => {
    if (isLocked) return;
    lastMove.current.direction = 0;
    setAnswers((prev) => ({
      ...prev,
      [qId]: {
        questionId: qId,
        type: 'essay',
        essayAnswerText: text,
      },
    }));
  };

  // Submit and grade the exam (reads from refs so timer/force-submit always have latest answers)
  const handleSubmitExam = (
    status: 'completed' | 'locked',
    reason?: string,
    overrideViolationCount?: number,
    overrideViolationLogs?: ViolationLog[]
  ) => {
    if (hasSubmittedRef.current) return;
    hasSubmittedRef.current = true;
    setShowSubmitConfirm(false);
    setShowWarningModal(false);
    if (progressTimerRef.current) {
      clearTimeout(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    if (config.onlineRoomCode) {
      clearOnlineExamDraft(config.onlineRoomCode);
    }

    const latestAnswers = answersRef.current;
    const finalViolations =
      typeof overrideViolationCount === 'number'
        ? overrideViolationCount
        : violationCountRef.current;
    const finalLogs = overrideViolationLogs || violationLogsRef.current;
    const elapsedSeconds = Math.min(
      durationLimitSeconds,
      Math.max(0, Math.round((Date.now() - startedAtMsRef.current) / 1000))
    );

    const autoSubmittedReason =
      reason === 'Hết thời gian làm bài.'
        ? 'Đã hết thời gian làm bài — hệ thống đã tự động nộp bài và chấm điểm.'
        : reason === 'Phòng thi đã kết thúc theo lệnh giáo viên.'
          ? 'Phòng thi đã kết thúc — hệ thống đã tự động nộp bài và chấm điểm.'
          : undefined;

    const submission = gradeExamSubmission({
      config,
      studentInfo,
      examQuestions,
      answers: latestAnswers,
      elapsedSeconds,
      violationCount: finalViolations,
      violationLogs: finalLogs,
      status,
      autoSubmittedReason,
    });

    onFinishExam(submission);
  };
  handleSubmitExamRef.current = handleSubmitExam;

  const currentQ = examQuestions[currentIndex];

  const progress = useMemo(() => examQuestions.map(q => {
    const a = answers[q.id];
    if (q.type === 'true_false') {
      const total = q.tfStatements?.length ?? 0;
      const count = q.tfStatements?.filter(t => typeof a?.tfSelections?.[t.id] === 'boolean').length ?? 0;
      return { done: total > 0 && count === total, partial: count > 0 && count < total, count, total };
    }
    const done = q.type === 'mcq' ? a?.selectedOption !== undefined :
      Boolean((q.type === 'essay' ? a?.essayAnswerText : a?.shortAnswerText)?.trim());
    return { done, partial: false, count: Number(done), total: 1 };
  }), [examQuestions, answers]);
  const answeredCount = progress.filter(p => p.done).length;
  const partialCount = progress.filter(p => p.partial).length;
  const review715 = useRef<HTMLDialogElement>(null);
  const reviewing715 = showSubmitConfirm && !showWarningModal && !isLocked;
  React.useLayoutEffect(()=>{
    const box=review715.current;
    if (!box || !reviewing715) return;
    if (typeof box.showModal==='function') box.showModal();
    else box.setAttribute('open','');
    box.querySelector<HTMLElement>('h3')?.focus();
    return ()=>{ if(box.open) box.close?.() };
  },[reviewing715]);
  const nextGap = () => {
    const after = progress.findIndex((p,i) => i > currentIndex && !p.done);
    const target = after < 0 ? progress.findIndex(p => !p.done) : after;
    if (target >= 0) jump(target);
    setShowSubmitConfirm(false);
  };

  // Real-time live progress sync for Online Exam Rooms
  useEffect(() => {
    if (!onProgressUpdate || hasSubmittedRef.current) return;
    if (progressTimerRef.current) {
      clearTimeout(progressTimerRef.current);
    }
    progressTimerRef.current = setTimeout(() => {
      progressTimerRef.current = null;
      if (hasSubmittedRef.current) return;
      onProgressUpdate({
        answeredCount,
        violationCount,
        totalQuestions: examQuestions.length,
      });
    }, 350);
    return () => {
      if (progressTimerRef.current) {
        clearTimeout(progressTimerRef.current);
        progressTimerRef.current = null;
      }
    };
  }, [answeredCount, violationCount, examQuestions.length, onProgressUpdate]);

  const [large714,setLarge714]=useState(false);
  const wide712=React.useSyncExternalStore(watch712,desktopMode712,()=>true);
  const navKey712=progress.map(x=>x.done?'D':x.partial?'P':'B').join('');
  const desktop712=useMemo(()=>wide712?(
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-bold uppercase tracking-wider text-[11px]">Bảng câu hỏi</span>
              <span>
                {answeredCount}/{examQuestions.length} đã làm
              </span>
            </div>

            {/* Questions Grid grouped by MoET Part I-IV */}
            <div className="space-y-3.5">
              {examSections.map((sec) => (
                <div key={sec.type} className="space-y-1.5">
                  <div className="text-[11px] font-bold text-indigo-300 flex items-center justify-between">
                    <span>{sec.shortLabel}</span>
                    <span className="text-slate-500">{sec.items.length} câu</span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {sec.items.map(({ question: q, partNumber, globalIndex }) => {
                      const isCurrent = currentIndex === globalIndex;
                      const isFlagged = flagged[q.id];
                      const { done: isDone, partial } = progress[globalIndex];

                      let btnStyle = 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700';
                      if (partial) btnStyle = 'bg-amber-950 border-amber-500 text-amber-200';
                      if (isDone) {
                        btnStyle = 'bg-blue-600 border-blue-500 text-white font-bold';
                      }
                      if (isCurrent) {
                        btnStyle += ' ring-2 ring-amber-400 border-amber-400 text-white';
                      }

                      return (
                        <button
                          key={q.id}
                          aria-current={isCurrent ? "step" : undefined}
                          aria-label={`${sec.shortLabel}, câu ${partNumber}, ${isDone?'đã làm':partial?'làm dở':'chưa làm'}${flagged[q.id]?', đã đánh dấu':''}`}
                      onClick={() => jump(globalIndex)}
                          className={`h-10 rounded-xl border flex flex-col items-center justify-center text-xs relative transition cursor-pointer ${btnStyle}`}
                        >
                          <span>{partNumber}</span>
                          {isFlagged && (
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 absolute top-1 right-1" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
  ):null,[wide712,examSections,answeredCount,currentIndex,flagged,navKey712,jump]);
  const mobile712=useMemo(()=>!wide712?(
          <div className="md:hidden flex items-center gap-1.5 p-1 mb-2 overflow-x-auto border-b border-slate-800 mb-3 shrink-0">
            {examSections.map((sec) => (
              <div key={sec.type} className="flex items-center gap-1.5 shrink-0">
                <span className="px-2 py-1 rounded-md bg-slate-800/90 text-[10px] font-bold text-indigo-300 shrink-0">
                  {sec.shortLabel}
                </span>
                {sec.items.map(({ question: q, partNumber, globalIndex }) => {
                  const isCurrent = currentIndex === globalIndex;
                  const { done: isDone, partial } = progress[globalIndex];

                  return (
                    <button
                      key={q.id}
                      aria-current={isCurrent ? "step" : undefined}
                      aria-label={`${sec.shortLabel}, câu ${partNumber}, ${isDone?'đã làm':partial?'làm dở':'chưa làm'}${flagged[q.id]?', đã đánh dấu':''}`}
                      onClick={() => jump(globalIndex)}
                      className={`w-10 h-10 rounded-lg shrink-0 text-xs font-bold transition flex items-center justify-center cursor-pointer ${
                        isCurrent
                          ? 'bg-amber-400 text-slate-950 shadow-md ring-2 ring-white'
                          : isDone
                          ? 'bg-blue-600 text-white'
                          : partial ? 'bg-amber-950 text-amber-200 border border-amber-500' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {partNumber}{flagged[q.id] ? '⚑' : ''}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
  ):null,[wide712,examSections,answeredCount,currentIndex,flagged,navKey712,jump]);
  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 bg-slate-900 text-slate-100 flex flex-col select-none overflow-hidden"
    >
      {saveError712&&<p role="alert" className="shrink-0 p-2 text-sm bg-amber-100 text-amber-950">Chưa lưu được bản nháp trên máy. Giữ trang mở, không tải lại và báo giáo viên.</p>}
      <style>{`
.sheet714{--size:17px;background:#f8fafc;padding:clamp(12px,2vw,24px);border-radius:18px;color:#142b46;box-shadow:0 8px 22px #02061724}
.sheet714.big714{--size:21px}
.sheet714 .hint714{font-size:13px;color:#405b77;margin-bottom:10px}
.sheet714 .prompt714{font-size:calc(var(--size) + 1px);line-height:1.72;overflow-x:auto;padding:2px 0 16px;margin-bottom:15px;border-bottom:1px solid #d9e2ee}
.sheet714 .katex{font-size:1.14em}
.sheet714 .katex-inline{display:inline-block;max-width:100%;padding-block:3px}
.choices714{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}
.choice714{display:flex;align-items:center;gap:10px;padding:11px;border-radius:13px;min-height:58px;border:1px solid #c4d1e2;background:white;text-align:left;color:#122943;cursor:pointer}
.letter714{display:grid;place-items:center;flex:none;background:#eaf0f8;color:#325277;border-radius:50%;width:32px;height:32px;font-weight:700;font-size:15px}
.body714{min-width:0;flex:1;font-size:var(--size);overflow-x:auto;padding:2px 0;line-height:1.65}
.choice714[aria-pressed=true]{border-color:#1162bf;box-shadow:inset 0 0 0 1px #1162bf;background:#e8f2ff;color:#0b4385}
.choice714[aria-pressed=true] .letter714{background:#145bb3;color:white}
.sheet714 :focus-visible{outline:3px solid #0284c7;outline-offset:2px}
.sheet714 .tf714,.sheet714 input,.sheet714 textarea{background:white;border-color:#c4d1e2;color:#142b46;font-size:var(--size)}
.sheet714 .text-slate-300:not(button),.sheet714 .text-slate-400,.sheet714 .text-amber-400{color:#365571}
.sheet714 .tf714 .body714{color:#142b46}
.sheet714 .tf714 button{min-height:44px}
.sheet714 input::placeholder,.sheet714 textarea::placeholder{color:#60728a}
@media(hover:hover){.choice714:hover{border-color:#1162bf}}
@media(min-width:640px) and (max-width:767px),(min-width:960px){.sheet714:not(.big714) .short714{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:639px){.sheet714{--size:16px}.sheet714.big714{--size:20px}.choice714{min-height:48px;padding:7px 10px}.choices714{gap:8px}.sheet714 .prompt714{padding-bottom:10px;margin-bottom:10px}}
      `}</style>
      {/* Top Header Bar */}
      <div className="bg-slate-950 border-b border-slate-800 px-3 sm:px-4 py-2.5 sm:py-3 shrink-0 flex items-center justify-between gap-2 sm:gap-4 max-w-full overflow-hidden">
        {/* Left: Exam Info & Code */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
            {config.examCode}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 truncate">
              <span className="text-xs font-bold text-white tracking-tight truncate">
                Mã: {config.examCode}
              </span>
              <span className="text-[10px] bg-blue-500/20 text-blue-300 border border-blue-400/30 px-1.5 py-0.5 rounded font-mono truncate hidden sm:inline">
                {config.title}
              </span>
            </div>
            <div className="text-[10px] sm:text-[11px] text-slate-400 flex items-center gap-1.5 truncate">
              <span className="truncate">HS: <strong className="text-white">{studentInfo.fullName}</strong></span>
              <span>•</span>
              <span className="shrink-0">{studentInfo.className}</span>
            </div>
          </div>
        </div>

        <ExamClock initial={Math.ceil(computeRemainingMs()/1000)} listener={tickListener} />
        {/* Right: Anti-Cheat Badge & Submit */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {antiCheatEnabled ? (
            <div
              className={`hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-xl border text-xs font-semibold ${
                violationCount > 0
                  ? 'bg-rose-950/50 border-rose-500 text-rose-300'
                  : 'bg-slate-900 border-slate-800 text-emerald-400'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Vi phạm: {violationCount}/{config.maxViolations}</span>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-xl border border-slate-800 bg-slate-900 text-slate-300 text-xs font-semibold">
              <span>Chế độ mở · Không khóa tab</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowSubmitConfirm(true)}
            className="px-3 sm:px-4 py-1.5 sm:py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Nộp bài thi</span>
            <span className="sm:hidden">Nộp bài</span>
          </button>
        </div>
      </div>

      <div className="shrink-0 bg-slate-950 px-3 sm:px-6 py-2">
        <div className="flex items-center gap-2 text-xs">
          <span className="font-bold text-teal-300">Đã làm {answeredCount}/{examQuestions.length}</span>
          {partialCount > 0 && <span className="text-amber-300">Dở {partialCount}</span>}
          {answeredCount < examQuestions.length &&
            <button type="button" className="ml-auto text-sky-200 font-semibold py-1 px-2 rounded-lg bg-sky-950" onClick={nextGap}>
              Còn {examQuestions.length-answeredCount} câu →
            </button>}
        </div>
        <div className="flex h-1.5 mt-1.5 rounded-full overflow-hidden bg-slate-800">
          <div className="bg-teal-400" style={{width: (100*answeredCount/Math.max(1,examQuestions.length))+'%'}} />
          <div className="bg-amber-400" style={{width: (100*partialCount/Math.max(1,examQuestions.length))+'%'}} />
        </div>
      </div>
      {/* Main Workspace Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar: Question Navigator (Desktop) */}
        <div className="w-72 bg-slate-950/60 border-r border-slate-800 p-4 flex flex-col justify-between shrink-0 hidden md:flex overflow-y-auto">
          {desktop712}

          {/* Teacher Credit Notice */}
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px] text-slate-400 leading-relaxed">
            <span className="font-semibold text-slate-200 block">Quy chế phòng thi:</span>
            {antiCheatEnabled
              ? `Giữ toàn màn hình, không mở tab khác. Khi trang thi bị ẩn từ 1 giây, hệ thống ghi nhật ký và báo về ${teacherLabel}.`
              : `Bài kiểm tra mở do ${teacherLabel} tổ chức. Vui lòng hoàn thành và nộp bài trước khi hết giờ.`}
          </div>
        </div>

        {/* Center: Current Question Area */}
        <div className="flex flex-col flex-1 min-w-0 min-h-0">
        <div ref={questionPanel} className="flex-1 min-w-0 bg-slate-900 flex flex-col overflow-y-auto p-2 sm:p-5">
          {/* Mobile Horizontal Questions Bar */}
          {mobile712}

          {currentQ ? (
            <div key={currentIndex} className="max-w-3xl mx-auto w-full space-y-3 sm:space-y-4">
              {/* Question Meta */}
              <div className="flex flex-wrap gap-2 items-center justify-between">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-extrabold text-xs shrink-0">
                    {sectionMetaByIndex.get(currentIndex)
                      ? `${sectionMetaByIndex.get(currentIndex)!.shortLabel} • Câu ${sectionMetaByIndex.get(currentIndex)!.partNumber} / ${sectionMetaByIndex.get(currentIndex)!.partTotal}`
                      : `Câu ${currentIndex + 1} / ${examQuestions.length}`}
                  </span>
                  <span className="hidden sm:inline text-xs font-semibold text-slate-300 truncate">
                    {currentQ.type === 'mcq' && 'Trắc nghiệm 4 lựa chọn'}
                    {currentQ.type === 'true_false' && 'Trắc nghiệm Đúng / Sai'}
                    {currentQ.type === 'short_answer' && 'Trả lời ngắn / Điền số'}
                    {currentQ.type === 'essay' && 'Tự luận'}
                  </span>
                  {currentQ.isRealLife && (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold shrink-0">
                      Ứng dụng thực tế 🌍
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                <button type="button" aria-label="Phóng to chữ và công thức" aria-pressed={large714}
                  onClick={()=>setLarge714(v=>!v)} className="rounded-lg border border-slate-600 px-2 text-sm font-bold" style={{height:40,background:large714?'#0369a1':'#1e293b'}}>
                  {large714?'A−':'A+'}
                </button>
                <button aria-pressed={!!flagged[currentQ.id]} style={{minHeight:40}}
                  type="button"
                  onClick={() =>
                    setFlagged((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }))
                  }
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium border transition cursor-pointer shrink-0 ${
                    flagged[currentQ.id]
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500'
                      : 'bg-slate-800 text-slate-200 border-slate-700 hover:text-white'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{flagged[currentQ.id] ? 'Đã đánh dấu xem lại' : 'Đánh dấu xem lại'}</span>
                  <span className="sm:hidden">{flagged[currentQ.id] ? 'Đã đánh dấu' : 'Đánh dấu'}</span>
                </button>
              </div>

              </div>
              <div className={large714?'sheet714 big714':'sheet714'}>
                <p className="hint714">{sectionMetaByIndex.get(currentIndex)?.instruction.replace("từ câu 1 đến câu 1.","câu 1.")}</p>
              {/* Question Prompt */}
              <div className="prompt714">
                <MathView text={currentQ.prompt} images={currentQ.images} />
                <QuestionImagesBlock question={currentQ} className="mt-3" />
              </div>

              {/* Answers Input by Type */}
              {/* 1. MCQ */}
              {currentQ.type === 'mcq' && currentQ.options && (
                <div>
                  <div className={currentQ.options.every(o=>o.length<=36&&!o.includes('\n')&&!o.includes('$$')&&!o.includes('!['))?'choices714 short714':'choices714'}>
                    {currentQ.options.map((opt, optIdx) => {
                      const isSelected =
                        answers[currentQ.id]?.selectedOption === optIdx;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => handleSelectMCQ(currentQ.id, optIdx)}
                          className="choice714"
                        >
                          <span className="letter714">{String.fromCharCode(65+optIdx)}</span>
                          <span className="body714">
                            <MathView text={opt.replace(new RegExp('^'+String.fromCharCode(65+optIdx)+'[.)]\\s*'),'')} images={currentQ.images} />
                          </span>
                          <span aria-hidden="true" style={{width:14}}>{isSelected?'✓':''}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {/* 2. True / False */}
              {currentQ.type === 'true_false' && currentQ.tfStatements && (
                <div className="space-y-3">
                  <div className="text-xs text-slate-300 font-semibold uppercase tracking-wider">
                    Đúng / Sai · Đã chọn {progress[currentIndex].count}/{progress[currentIndex].total} ý
                  </div>
                  <div className="space-y-2.5">
                    {currentQ.tfStatements.map((stmt, sIdx) => {
                      const letter = String.fromCharCode(97 + sIdx);
                      const currentVal = answers[currentQ.id]?.tfSelections?.[stmt.id];

                      return (
                        <div
                          key={stmt.id}
                          className="tf714 p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-2.5 max-w-xl min-w-0 text-[15px] sm:text-base text-slate-200">
                            <span className="font-bold text-amber-400 shrink-0">{letter})</span>
                            <span className="body714"><MathView text={stmt.statement} images={currentQ.images} /></span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                            <button
                              type="button"
                              aria-pressed={currentVal === true} onClick={() => handleSelectTF(currentQ.id, stmt.id, true)}
                              className={`px-4 py-3 rounded-lg text-xs font-bold border transition ${
                                currentVal === true
                                  ? 'bg-blue-600 text-white border-blue-500 shadow-md'
                                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                              }`}
                            >
                              ĐÚNG
                            </button>
                            <button
                              type="button"
                              aria-pressed={currentVal === false} onClick={() => handleSelectTF(currentQ.id, stmt.id, false)}
                              className={`px-4 py-3 rounded-lg text-xs font-bold border transition ${
                                currentVal === false
                                  ? 'bg-blue-600 text-white border-blue-500 shadow-md'
                                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                              }`}
                            >
                              SAI
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 3. Short Answer */}
              {currentQ.type === 'short_answer' && (
                <div className="space-y-3">
                  <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                    Điền kết quả vào ô bên dưới:
                  </div>
                  <input
                    type="text"
                    value={answers[currentQ.id]?.shortAnswerText || ''}
                    onChange={(e) => handleUpdateShort(currentQ.id, e.target.value)}
                    aria-label="Kết quả" placeholder="Nhập giá trị số (ví dụ: 12 hoặc -3/4 hoặc 5.5)..."
                    className="w-full max-w-md px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl text-white font-mono text-base focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-400">
                    💡 Chỉ nhập số hoặc phân số tối giản (vd: 720, 6, 40).
                  </p>
                </div>
              )}

              {/* 4. Essay */}
              {currentQ.type === 'essay' && (
                <div className="space-y-3">
                  <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                    Trình bày bài làm tự luận của bạn:
                  </div>
                  <textarea
                    aria-label="Bài làm tự luận" rows={5}
                    value={answers[currentQ.id]?.essayAnswerText || ''}
                    onChange={(e) => handleUpdateEssay(currentQ.id, e.target.value)}
                    placeholder="Trình bày lời giải tự luận của bạn tại đây..."
                    className="w-full p-4 bg-slate-950 border border-slate-700 rounded-xl text-white text-base leading-relaxed focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-400">
                    Bài làm tự luận của bạn sẽ được ghi nhận và tổng hợp điểm sau khi nộp bài.
                  </p>
                </div>
              )}

              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-500 text-xs">
              Đang tải danh sách câu hỏi...
            </div>
          )}
        </div>
              {/* Bottom Navigation */}
              <div className="flex items-center justify-between shrink-0 px-2 sm:px-8 py-2 bg-slate-950 border-t border-slate-700">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => move(-1)}
                  className="flex items-center gap-1.5 px-2 sm:px-4 py-3 touch-manipulation bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed rounded-xl text-xs font-semibold text-white transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Câu trước</span>
                </button>

                <span className="text-xs text-slate-300">
                  {currentIndex + 1} / {examQuestions.length}
                </span>

                <button
                  type="button"
                  disabled={currentIndex === examQuestions.length - 1}
                  onClick={() => move(1)}
                  className="flex items-center gap-1.5 px-2 sm:px-4 py-3 touch-manipulation bg-blue-600 hover:bg-blue-500 disabled:opacity-30 disabled:cursor-not-allowed rounded-xl text-xs font-semibold text-white transition"
                >
                  <span>Câu tiếp theo</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
        </div>
      </div>

      {/* Warning Anti-Cheat Modal */}
      {showWarningModal && (
        <div className="fixed inset-0 z-60 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
          <div role="alertdialog" aria-label="Lưu ý phòng thi" style={{maxHeight:"90vh",overflowY:"auto"}} className="bg-slate-900 border-2 border-rose-500 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl text-center space-y-4">
            <div className="w-14 h-14 bg-rose-500/20 border border-rose-500 rounded-2xl flex items-center justify-center mx-auto text-rose-500">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-rose-400">Lưu ý phòng thi</h3>
            <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line text-left bg-slate-950 p-4 rounded-xl border border-slate-800">
              {warningMessage}
            </p>
            <button
              type="button"
              onClick={() => setShowWarningModal(false)}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-lg transition"
            >
              Đã hiểu, tiếp tục làm bài
            </button>
          </div>
        </div>
      )}

      {reviewing715 && (()=>{
        const ids=examQuestions.map((_,i)=>i);
        const blank=ids.filter(i=>!progress[i].done&&!progress[i].partial);
        const partial=ids.filter(i=>progress[i].partial);
        const marked=ids.filter(i=>flagged[examQuestions[i].id]);
        const missing=blank.length+partial.length;
        const group=(title:string,list:number[])=>list.length>0 && (
          <section key={title}>
            <h4>{title} · {list.length}</h4>
            <div className="links715">
              {list.map(i=>{
                const meta=sectionMetaByIndex.get(i);
                const p=progress[i];
                const label=meta?meta.shortLabel+' · Câu '+meta.partNumber:'Câu '+(i+1);
                return <button key={i} type="button" onClick={()=>{
                  setShowSubmitConfirm(false);
                  jump(i);
                  if(questionPanel.current) questionPanel.current.scrollTop=0;
                }}>
                  {label}{p.partial?' ('+p.count+'/'+p.total+' ý)':''}
                </button>
              })}
            </div>
          </section>
        );
        return <dialog className="review715" ref={review715} aria-labelledby="title715"
          onCancel={ev=>{ev.preventDefault();setShowSubmitConfirm(false)}}>
          <style>{`
.review715[open]{position:fixed;inset:0;margin:auto;padding:0;width:min(540px,94vw);max-width:94vw;max-height:92vh;max-height:92dvh;border:0;border-radius:20px;display:flex;flex-direction:column;overflow:hidden;color:#183250;background:#fff;box-shadow:0 18px 65px #02061755;font-size:14px;line-height:1.45;z-index:90}
.review715::backdrop{background:#020a1cc9}
.review715 header{background:#102b49;color:white;padding:16px 20px}
.review715 header h3{font-size:20px;font-weight:700;outline:none}
.review715 header p{font-size:13px;color:#c3e6fa;margin-top:3px}
.review715 article{overflow-y:auto;min-height:0;padding:16px;overscroll-behavior:contain}
.review715 .counts715{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;text-align:center}
.counts715 div{background:#eef3fa;border-radius:12px;padding:8px 1px;font-size:13px;font-weight:600}
.counts715 div:first-child{color:#06675a;background:#def6ef}
.counts715 div:nth-child(2){color:#924508;background:#fff2d8}
.counts715 b{display:block;font-size:23px}
.review715 h4{font-weight:700;margin:14px 0 6px}
.links715{display:flex;flex-wrap:wrap;gap:7px}
.review715 button{font-weight:600;cursor:pointer;border-radius:10px;min-height:44px;padding:8px 10px;font-size:13px}
.links715 button{border:1px solid #c5d8ef;background:#f5f9ff;color:#164d8c}
.links715 button:hover{background:#dcecff}
.review715 button:focus-visible{outline:3px solid #0284c7;outline-offset:2px}
.review715 footer{padding:12px 16px 16px;border-top:1px solid #dce5ee}
.review715 footer p{margin-bottom:10px;font-size:13px;font-weight:600}
.review715 footer div{display:flex;gap:8px}
.review715 footer button{flex:1}
@media(max-height:470px){.review715 header,.review715 footer{padding:6px 12px}.review715 header p{display:none}.review715 header h3{font-size:16px}.review715 footer p{margin-bottom:4px}}
          `}</style>
          <header><h3 id="title715" tabIndex={-1}>Kiểm tra trước khi nộp</h3>
            <p>Mã đề {config.examCode} · {ids.length} câu · Đồng hồ vẫn chạy</p>
          </header>
          <article>
            <div className="counts715">
              <div><b>{answeredCount}</b>Đã làm</div>
              <div><b>{partial.length}</b>Làm dở</div>
              <div><b>{blank.length}</b>Chưa làm</div>
            </div>
            {(missing>0||marked.length>0)&&<p style={{marginTop:12,color:'#435d77',fontSize:13}}>Chọn số câu để quay lại làm bài.</p>}
            {group('Đã đánh dấu',marked)}
            {group('Làm dở',partial)}
            {group('Chưa làm',blank)}
          </article>
          <footer>
            <p style={{color:missing?'#963a12':'#076757'}}>{missing?
              'Còn '+missing+' câu chưa hoàn tất. Sau khi nộp, em không thể sửa bài.':
              'Đã trả lời đủ '+ids.length+' câu. Sau khi nộp, em không thể sửa bài.'}</p>
            <div>
              <button type="button" style={{background:'#e8eff7',color:'#173b61'}} onClick={()=>setShowSubmitConfirm(false)}>Tiếp tục làm bài</button>
              <button type="button" style={{background:missing?'#aa400c':'#057565',color:'white'}} onClick={()=>handleSubmitExam('completed')}>{missing?'Vẫn nộp bài':'Xác nhận nộp'}</button>
            </div>
          </footer>
        </dialog>
      })()}

    </div>
  );
};

function desktopMode712(){return window.matchMedia('(min-width: 48rem)').matches}
function watch712(onChange:()=>void){
 const m=window.matchMedia('(min-width: 48rem)');
 m.addEventListener('change',onChange);
 return ()=>m.removeEventListener('change',onChange)
}
