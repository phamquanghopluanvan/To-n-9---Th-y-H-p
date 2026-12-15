import * as XLSX from 'xlsx';
import {
  ExamRoomParticipant,
  ExamRoomParticipantStatus,
  OnlineExamRoom,
} from '../types/math';
import { SYSTEM_BRAND_NAME } from '../utils/branding';

export interface ExportExamRoomExcelOptions {
  room: OnlineExamRoom;
  participants: ExamRoomParticipant[];
  scopeLabel?: string;
  teacherDisplayName?: string;
}

export interface ExamRoomExportSummary {
  filename: string;
  exportedCount: number;
  gradedCount: number;
  averageScore: number | null;
  maxScore: number | null;
  minScore: number | null;
  passCount: number;
  passRatePercent: number | null;
}

const toSafeFileSlug = (str: string, maxLen = 45): string =>
  str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, maxLen) || 'BaiThi';

const triggerBlobDownload = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};

function formatParticipantStatus(status: ExamRoomParticipantStatus): string {
  switch (status) {
    case 'submitted':
      return 'Đã nộp bài';
    case 'locked':
      return 'Bị khóa (vi phạm)';
    case 'in_progress':
      return 'Đang làm bài';
    case 'waiting':
    default:
      return 'Đang chờ mở';
  }
}

function formatDurationVietnamese(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}p ${String(secs).padStart(2, '0')}s`;
}

function formatDateTimeFull(ms: number): string {
  if (!ms || ms <= 0) return '—';
  return new Date(ms).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function normalizeScoreOnScale10(p: ExamRoomParticipant): number | null {
  if (p.status !== 'submitted' && p.status !== 'locked') {
    return null;
  }
  const raw = Number(p.totalScore);
  if (!Number.isFinite(raw)) return 0;
  const max = Number(p.maxScore) > 0 ? Number(p.maxScore) : 10;
  const scaled = max === 10 ? raw : (raw / max) * 10;
  return Number(Math.max(0, Math.min(10, scaled)).toFixed(2));
}

function textCell(value: string): XLSX.CellObject {
  return { t: 's', v: value };
}

function numCell(value: number, format = '0.00'): XLSX.CellObject {
  return { t: 'n', v: value, z: format };
}

export function buildExamRoomExcelFilename(room: OnlineExamRoom): string {
  const roomCode = (room.roomCode || 'PHONG').trim().toUpperCase();
  const titleSlug = toSafeFileSlug(room.title || 'BaiKiemTra', 45);
  return `KetQua_${roomCode}_${titleSlug}.xlsx`;
}

export function exportExamRoomResultsToExcel(
  options: ExportExamRoomExcelOptions
): ExamRoomExportSummary {
  const { room, participants, scopeLabel, teacherDisplayName } = options;

  const totalRoomQuestions =
    (room.mcqCount || 0) +
    (room.tfCount || 0) +
    (room.shortCount || 0) +
    (room.essayCount || 0);

  const teacherName =
    (teacherDisplayName || room.teacherName || SYSTEM_BRAND_NAME).trim() ||
    SYSTEM_BRAND_NAME;

  const classLabel =
    room.targetClasses && room.targetClasses.length > 0
      ? room.targetClasses.join(', ')
      : 'Tất cả các lớp';

  const exportDateStr = formatDateTimeFull(Date.now());
  const effectiveScopeLabel =
    scopeLabel || `Toàn bộ phòng thi (${participants.length} học sinh)`;

  const gradedScores: number[] = [];
  let totalViolations = 0;

  const dataRows: Array<Array<string | number | XLSX.CellObject>> = participants.map(
    (p, idx) => {
      const totalQ = p.totalQuestions > 0 ? p.totalQuestions : totalRoomQuestions;
      const progressText = `${p.answeredCount || 0}/${totalQ || '?'}`;
      const score10 = normalizeScoreOnScale10(p);
      const isFinished = p.status === 'submitted' || p.status === 'locked';
      const violations = Math.max(0, Number(p.violationCount) || 0);

      totalViolations += violations;
      if (score10 !== null) {
        gradedScores.push(score10);
      }

      const workDurationText = isFinished
        ? formatDurationVietnamese(p.durationSeconds)
        : p.status === 'in_progress'
          ? 'Đang làm'
          : '—';

      const submittedAtText =
        isFinished && p.submittedAtMs > 0
          ? formatDateTimeFull(p.submittedAtMs)
          : '—';

      return [
        numCell(idx + 1, '0'),
        textCell(p.studentName || 'Học sinh'),
        textCell(p.studentCode ? p.studentCode : '—'),
        textCell(p.studentClass || '—'),
        textCell(p.assignedVariantCode || room.examCode || room.roomCode),
        textCell(formatParticipantStatus(p.status)),
        textCell(progressText),
        score10 !== null ? numCell(score10, '0.00') : textCell('Chưa nộp'),
        numCell(violations, '0'),
        textCell(workDurationText),
        textCell(submittedAtText),
      ];
    }
  );

  // Compute summary stats across graded participants
  const gradedCount = gradedScores.length;
  const averageScore =
    gradedCount > 0
      ? Number(
          (gradedScores.reduce((acc, s) => acc + s, 0) / gradedCount).toFixed(2)
        )
      : null;
  const maxScore = gradedCount > 0 ? Math.max(...gradedScores) : null;
  const minScore = gradedCount > 0 ? Math.min(...gradedScores) : null;
  const passCount = gradedScores.filter((s) => s >= 5).length;
  const passRatePercent =
    gradedCount > 0 ? Number(((passCount / gradedCount) * 100).toFixed(1)) : null;

  const avgText = averageScore !== null ? averageScore.toFixed(2) : '—';
  const maxText = maxScore !== null ? maxScore.toFixed(2) : '—';
  const minText = minScore !== null ? minScore.toFixed(2) : '—';
  const passRateText =
    passRatePercent !== null
      ? `${passRatePercent}% (${passCount}/${gradedCount})`
      : '—';

  const sheetRows: Array<Array<string | number | XLSX.CellObject>> = [
    [textCell('BẢNG KẾT QUẢ PHÒNG KIỂM TRA ONLINE - TOÁN 9')],
    [
      textCell('Tên bài kiểm tra:'),
      textCell(room.title || 'Bài kiểm tra Toán 9'),
    ],
    [
      textCell('Mã phòng:'),
      textCell(room.roomCode),
      textCell('Lớp áp dụng:'),
      textCell(classLabel),
      textCell('Thời gian làm bài:'),
      textCell(`${room.durationMinutes} phút`),
    ],
    [
      textCell('Giáo viên phụ trách:'),
      textCell(teacherName),
      textCell('Ngày xuất:'),
      textCell(exportDateStr),
      textCell('Phạm vi xuất:'),
      textCell(effectiveScopeLabel),
    ],
    [],
    [
      textCell('STT'),
      textCell('Họ và tên'),
      textCell('SBD'),
      textCell('Lớp'),
      textCell('Mã đề'),
      textCell('Trạng thái'),
      textCell('Tiến độ'),
      textCell('Điểm số (thang 10)'),
      textCell('Số lần chuyển tab'),
      textCell('Thời gian làm bài'),
      textCell('Thời điểm nộp bài'),
    ],
    ...dataRows,
    [
      textCell('THỐNG KÊ'),
      textCell(`Tổng số HS: ${participants.length}`),
      textCell(`Đã chấm: ${gradedCount}`),
      textCell(`ĐTB: ${avgText}`),
      textCell(`Cao nhất: ${maxText}`),
      textCell(`Thấp nhất: ${minText}`),
      textCell(`Đạt ≥ 5: ${passCount}/${gradedCount}`),
      averageScore !== null ? numCell(averageScore, '0.00') : textCell('—'),
      numCell(totalViolations, '0'),
      textCell(`Tỷ lệ đạt ≥ 5: ${passRatePercent !== null ? `${passRatePercent}%` : '—'}`),
      textCell(
        `Tổng ${participants.length} HS | ĐTB: ${avgText} | Cao nhất: ${maxText} | Thấp nhất: ${minText} | Đạt ≥ 5: ${passRateText}`
      ),
    ],
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(sheetRows);

  // Merge header title and long metadata value cells cleanly across columns
  worksheet['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 10 } }, // Title A1:K1
    { s: { r: 1, c: 1 }, e: { r: 1, c: 10 } }, // Tên bài kiểm tra B2:K2
    { s: { r: 2, c: 5 }, e: { r: 2, c: 10 } }, // Thời gian làm bài value F3:K3
    { s: { r: 3, c: 5 }, e: { r: 3, c: 10 } }, // Phạm vi xuất value F4:K4
  ];

  // Auto-size column widths for clean Vietnamese display
  worksheet['!cols'] = [
    { wch: 12 }, // A: STT / THỐNG KÊ
    { wch: 28 }, // B: Họ và tên
    { wch: 15 }, // C: SBD
    { wch: 14 }, // D: Lớp
    { wch: 15 }, // E: Mã đề
    { wch: 20 }, // F: Trạng thái
    { wch: 16 }, // G: Tiến độ
    { wch: 20 }, // H: Điểm số (thang 10)
    { wch: 18 }, // I: Số lần chuyển tab
    { wch: 20 }, // J: Thời gian làm bài
    { wch: 42 }, // K: Thời điểm nộp bài + quick summary note
  ];

  const workbook = XLSX.utils.book_new();
  const safeSheetName = `KetQua_${room.roomCode}`.slice(0, 31);
  XLSX.utils.book_append_sheet(workbook, worksheet, safeSheetName);

  const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbout], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const filename = buildExamRoomExcelFilename(room);
  triggerBlobDownload(blob, filename);

  return {
    filename,
    exportedCount: participants.length,
    gradedCount,
    averageScore,
    maxScore,
    minScore,
    passCount,
    passRatePercent,
  };
}
