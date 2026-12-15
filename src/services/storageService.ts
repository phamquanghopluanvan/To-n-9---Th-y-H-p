import { StudentInfo, ExamSubmission, Question } from '../types/math';
import {
  CURRENT_STUDENT_STORAGE_KEY,
  getCurrentStudentSession,
  setCurrentStudentSession,
} from './classroomService';

const STUDENT_STORAGE_KEY = 'toan9_student_info';
const SUBMISSIONS_STORAGE_KEY = 'toan9_exam_submissions';

const LEGACY_MOCK_IDS = new Set(['sub-001', 'sub-002', 'sub-003', 'sub-004', 'sub-005']);

export const StorageService = {
  getStudentInfo(): StudentInfo {
    try {
      const currentSession = getCurrentStudentSession();
      if (currentSession) {
        return {
          fullName: currentSession.fullName,
          className: currentSession.className,
          studentId: currentSession.studentId,
          ...(currentSession.studentDocId ? { studentDocId: currentSession.studentDocId } : {}),
          registeredAt: currentSession.joinedAt || currentSession.loggedInAt,
          verified: currentSession.verified,
          ...(currentSession.isGuest ? { isGuest: true } : {}),
        };
      }
      const data = localStorage.getItem(STUDENT_STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data) as StudentInfo;
        if (parsed && parsed.fullName && parsed.className) {
          localStorage.setItem(
            CURRENT_STUDENT_STORAGE_KEY,
            JSON.stringify({
              fullName: parsed.fullName,
              className: parsed.className,
              studentId: parsed.studentId || '',
              ...(parsed.studentDocId ? { studentDocId: parsed.studentDocId } : {}),
              verified: Boolean(parsed.verified ?? !parsed.isGuest),
              ...(parsed.isGuest ? { isGuest: true } : {}),
              loggedInAt: parsed.registeredAt || new Date().toISOString(),
              joinedAt: parsed.registeredAt || new Date().toISOString(),
            })
          );
        }
        return parsed;
      }
    } catch {
      // ignore storage read error
    }
    return {
      fullName: '',
      className: '',
      studentId: '',
    };
  },

  setStudentInfo(info: StudentInfo): void {
    try {
      if (!info.fullName && !info.className) {
        localStorage.removeItem(STUDENT_STORAGE_KEY);
        localStorage.removeItem(CURRENT_STUDENT_STORAGE_KEY);
        return;
      }
      setCurrentStudentSession(info);
    } catch {
      // ignore storage write error
    }
  },

  getSubmissions(): ExamSubmission[] {
    try {
      const data = localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        if (!Array.isArray(parsed)) return [];
        let changed = false;
        // Strip legacy mock seed records and remove stored question/answer details
        const cleaned = parsed
          .filter(
            (s: ExamSubmission) =>
              !(
                s &&
                LEGACY_MOCK_IDS.has(s.id) &&
                Array.isArray(s.questionsSnapshot) &&
                s.questionsSnapshot.length === 0
              )
          )
          .map((s: ExamSubmission) => {
            const hasDetails =
              (s.questionsSnapshot && s.questionsSnapshot.length > 0) ||
              (s.answers && Object.keys(s.answers).length > 0) ||
              s.questionScores !== undefined;
            if (hasDetails) {
              changed = true;
              return {
                ...s,
                answers: {},
                questionsSnapshot: [],
                questionScores: undefined,
              };
            }
            return s;
          });
        if (cleaned.length !== parsed.length || changed) {
          localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(cleaned));
        }
        return cleaned;
      }
      return [];
    } catch (e) {
      console.error('Failed to load submissions', e);
      return [];
    }
  },

  saveSubmission(submission: ExamSubmission): void {
    try {
      const sanitized: ExamSubmission = {
        ...submission,
        answers: {},
        questionsSnapshot: [],
        questionScores: undefined,
      };
      const current = this.getSubmissions();
      const updated = [sanitized, ...current];
      localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save submission', e);
    }
  },

  deleteSubmission(id: string): void {
    try {
      const current = this.getSubmissions();
      const updated = current.filter((s) => s.id !== id);
      localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to delete submission', e);
    }
  },

  clearAllSubmissions(): void {
    try {
      localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify([]));
    } catch (e) {
      console.error('Failed to clear submissions', e);
    }
  },

  exportToCSV(submissions: ExamSubmission[]): void {
    const headers = [
      'STT',
      'Họ và tên',
      'Lớp',
      'Số báo danh / Mã HS',
      'Mã đề thi',
      'Tên bài kiểm tra',
      'Điểm tổng (thang 10)',
      'Thời gian làm (phút)',
      'Số lần vi phạm gian lận',
      'Trạng thái nộp bài',
      'Thời điểm nộp',
    ];

    const rows = submissions.map((sub, idx) => [
      idx + 1,
      `"${sub.studentName}"`,
      `"${sub.studentClass}"`,
      `"${sub.studentId}"`,
      `"${sub.examCode}"`,
      `"${sub.examTitle}"`,
      sub.totalScore.toFixed(2),
      Math.round(sub.durationSeconds / 60),
      sub.violationCount,
      sub.status === 'locked' ? 'Bị khoá (Vi phạm)' : 'Hoàn thành',
      `"${new Date(sub.submittedAt).toLocaleString('vi-VN')}"`,
    ]);

    const csvContent =
      '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `Danh_sach_diem_Toan_10_Binh_Son_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },
};

/**
 * Deterministic pseudo-random number generator seeded with exam code
 */
export function seededRandom(seedStr: string): () => number {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash << 5) - hash + seedStr.charCodeAt(i);
    hash |= 0;
  }
  let s = Math.abs(hash) || 123456789;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/**
 * Fisher-Yates shuffle with seeded RNG
 */
export function shuffleArray<T>(array: T[], rng: () => number): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
