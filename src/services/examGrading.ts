import type {
  ExamConfig,
  ExamSubmission,
  Question,
  QuestionScoreDetail,
  StudentAnswer,
  StudentInfo,
  ViolationLog,
} from '../types/math';
import { TOAN_9_CHAPTERS } from '../data/toan9Curriculum';
import { formatChapterDisplayTitle, formatLessonDisplayTitle } from '../utils/lessonFormat';

export function getExamScopeLabel(config: ExamConfig): string {
  if (config.chapterFilter === 'matrix') {
    return config.lessonTitle || 'Theo Ma trận & Bản đặc tả chuẩn Bộ GD&ĐT';
  }
  if (config.chapterFilter === 'de-cuong') {
    return config.lessonTitle || 'Đề cương ôn tập';
  }
  if (config.chapterFilter === 'giua-hk1') {
    return 'Đề thi mẫu Ôn tập Giữa Học kì I';
  }
  if (config.chapterFilter === 'cuoi-hk1') {
    return 'Đề thi mẫu Ôn tập Cuối Học kì I';
  }
  if (config.chapterFilter === 'giua-hk2') {
    return 'Đề thi mẫu Ôn tập Giữa Học kì II';
  }
  if (config.chapterFilter === 'cuoi-hk2') {
    return 'Đề thi mẫu Ôn tập Cuối Học kì II';
  }
  if (config.chapterFilter === 'all') return 'Toàn bộ chương trình Toán 9';
  const chap = TOAN_9_CHAPTERS.find((c) => c.id === config.chapterFilter);
  const chapLabel = chap ? formatChapterDisplayTitle(chap) : config.chapterFilter;
  if (config.lessonFilter && config.lessonFilter !== 'all') {
    const lesson = chap?.lessons.find((l) => l.id === config.lessonFilter);
    const lessonLabel =
      config.lessonTitle || (lesson ? formatLessonDisplayTitle(lesson) : config.lessonFilter);
    return `${chapLabel} — ${lessonLabel}`;
  }
  return chapLabel;
}

export function gradeExamSubmission(params: {
  config: ExamConfig;
  studentInfo: StudentInfo;
  examQuestions: Question[];
  answers: Record<string, StudentAnswer>;
  elapsedSeconds: number;
  violationCount: number;
  violationLogs: ViolationLog[];
  status: 'completed' | 'locked';
  autoSubmittedReason?: string;
}): ExamSubmission {
  const {
    config,
    studentInfo,
    examQuestions,
    answers,
    elapsedSeconds,
    violationCount,
    violationLogs,
    status,
    autoSubmittedReason,
  } = params;

  let mcqEarned = 0;
  let tfEarned = 0;
  let shortEarned = 0;
  let essayEarned = 0;

  let mcqMax = 0;
  let tfMax = 0;
  let shortMax = 0;
  let essayMax = 0;

  const partCounts = { mcq: 0, true_false: 0, short_answer: 0, essay: 0 };
  const questionScores: Record<string, QuestionScoreDetail> = {};

  examQuestions.forEach((q) => {
    partCounts[q.type] += 1;
    const ans = answers[q.id];

    // Part I: MCQ
    if (q.type === 'mcq') {
      const qMax = config.mcqPoints;
      const qEarned = ans && ans.selectedOption === q.correctOptionIndex ? qMax : 0;
      mcqMax += qMax;
      mcqEarned += qEarned;
      questionScores[q.id] = {
        earned: Number(qEarned.toFixed(2)),
        max: Number(qMax.toFixed(2)),
      };
    }

    // Part II: True / False (4 sub-items)
    if (q.type === 'true_false') {
      const qMax = config.tfPoints;
      let qEarned = 0;
      if (q.tfStatements && ans && ans.tfSelections) {
        let correctCount = 0;
        q.tfStatements.forEach((stmt) => {
          if (ans.tfSelections?.[stmt.id] === stmt.isCorrect) {
            correctCount++;
          }
        });
        // MoET rubric: 1 correct = 0.1, 2 = 0.25, 3 = 0.5, 4 = 1.0 (proportional to tfPoints)
        const ratio =
          correctCount === 4
            ? 1.0
            : correctCount === 3
              ? 0.5
              : correctCount === 2
                ? 0.25
                : correctCount === 1
                  ? 0.1
                  : 0;
        qEarned = ratio * qMax;
      }
      tfMax += qMax;
      tfEarned += qEarned;
      questionScores[q.id] = {
        earned: Number(qEarned.toFixed(2)),
        max: Number(qMax.toFixed(2)),
      };
    }

    // Part III: Short answer
    if (q.type === 'short_answer') {
      const qMax = config.shortPoints;
      const normalizeShort = (val: string) =>
        val.trim().toLowerCase().replace(/\s+/g, '').replace(',', '.');
      const studentText = normalizeShort(ans?.shortAnswerText || '');
      const expected = normalizeShort(q.shortAnswerKey || '');
      const qEarned = studentText && expected && studentText === expected ? qMax : 0;
      shortMax += qMax;
      shortEarned += qEarned;
      questionScores[q.id] = {
        earned: Number(qEarned.toFixed(2)),
        max: Number(qMax.toFixed(2)),
      };
    }

    // Part IV: Essay
    if (q.type === 'essay') {
      const qMax =
        config.hasVariablePoints && typeof q.defaultPoints === 'number' && q.defaultPoints >= 0
          ? q.defaultPoints
          : config.essayPoints;
      const studentText = (ans?.essayAnswerText || '').trim();
      const qEarned = studentText.length > 20 ? qMax * 0.8 : 0;
      essayMax += qMax;
      essayEarned += qEarned;
      questionScores[q.id] = {
        earned: Number(qEarned.toFixed(2)),
        max: Number(qMax.toFixed(2)),
      };
    }
  });

  const totalRaw = mcqEarned + tfEarned + shortEarned + essayEarned;
  const maxScore = Number((mcqMax + tfMax + shortMax + essayMax).toFixed(2)) || 10;
  const totalScore = Math.min(maxScore, Math.round(totalRaw * 100) / 100);

  let correctCount = 0;
  let wrongCount = 0;
  examQuestions.forEach((q) => {
    const qs = questionScores[q.id];
    const ans = answers[q.id];
    if (!qs) {
      wrongCount += 1;
      return;
    }
    if (qs.max > 0) {
      if (qs.earned >= qs.max * 0.5) {
        correctCount += 1;
      } else {
        wrongCount += 1;
      }
    } else if (q.type === 'mcq') {
      if (ans?.selectedOption === q.correctOptionIndex) correctCount += 1;
      else wrongCount += 1;
    } else {
      wrongCount += 1;
    }
  });

  return {
    id: `sub-${Date.now()}`,
    studentName: studentInfo.fullName,
    studentClass: studentInfo.className,
    studentId: studentInfo.studentId,
    examCode: config.onlineRoomCode
      ? config.examCode && config.examCode !== config.onlineRoomCode
        ? `${config.onlineRoomCode} (Mã ${config.examCode})`.slice(0, 30)
        : config.onlineRoomCode
      : config.examCode,
    examTitle: config.title,
    chapterFilterName: getExamScopeLabel(config),
    submittedAt: new Date().toISOString(),
    durationSeconds: Math.max(0, Math.round(elapsedSeconds)),
    maxScore,
    totalScore,
    mcqScore: Number(mcqEarned.toFixed(2)),
    tfScore: Number(tfEarned.toFixed(2)),
    shortScore: Number(shortEarned.toFixed(2)),
    essayScore: Number(essayEarned.toFixed(2)),
    mcqMaxScore: Number(mcqMax.toFixed(2)),
    tfMaxScore: Number(tfMax.toFixed(2)),
    shortMaxScore: Number(shortMax.toFixed(2)),
    essayMaxScore: Number(essayMax.toFixed(2)),
    partCounts,
    questionScores,
    correctCount,
    wrongCount,
    violationCount,
    violationLogs,
    status,
    answers,
    questionsSnapshot: examQuestions,
    teacherBranding: config.teacherBranding,
    ...(config.onlineRoomCode
      ? {
          isOnlineExam: true,
          onlineRoomCode: config.onlineRoomCode,
        }
      : {}),
    ...(config.allowAnswerReview ? { allowAnswerReview: true } : {}),
    ...(autoSubmittedReason ? { autoSubmittedReason } : {}),
  };
}
