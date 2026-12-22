import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  writeBatch,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  ExamConfig,
  ExamRoomParticipant,
  ExamRoomParticipantStatus,
  ExamRoomStartMode,
  ExamRoomStatus,
  ExamSubmission,
  OnlineExamRoom,
  Question,
  SavedExamTemplate,
  SavedOnlineExamDraft,
  StudentInfo,
  TeacherBranding,
} from '../types/math';
import { normalizeClassName, parseClassList } from '../contexts/AuthContext';
import { SYSTEM_BRAND_NAME } from '../utils/branding';
import { getAuthorizedTeacherActor } from './teacherAccountService';

const ROOM_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function toMillis(val: unknown): number | undefined {
  if (val instanceof Timestamp) return val.toMillis();
  if (
    val &&
    typeof val === 'object' &&
    'seconds' in val &&
    typeof (val as { seconds: unknown }).seconds === 'number'
  ) {
    return (val as { seconds: number }).seconds * 1000;
  }
  return undefined;
}

export function generateRoomCode(): string {
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 6; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

function generateSafeId(prefix: string): string {
  const randBytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(randBytes);
  } else {
    for (let i = 0; i < randBytes.length; i++) {
      randBytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(randBytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${Date.now().toString(36)}_${hex}`.slice(0, 120);
}

function getOrCreateClientKey(): string {
  const keyName = 'toan9_exam_client_key_v1';
  try {
    const existing = localStorage.getItem(keyName);
    if (existing && existing.length >= 16) return existing;
    const generated = generateSafeId('ck');
    localStorage.setItem(keyName, generated);
    return generated;
  } catch {
    return generateSafeId('ck');
  }
}

export interface ExamPresetTemplate {
  id: string;
  label: string;
  badge: string;
  config: Omit<ExamConfig, 'teacherBranding'>;
}

export const BUILT_IN_EXAM_PRESETS: ExamPresetTemplate[] = [
  {
    id: 'preset_quick_15',
    label: 'Kiểm tra nhanh 15 phút',
    badge: '10 câu · 15p',
    config: {
      title: 'Kiểm tra nhanh 15 phút môn Toán 9',
      chapterFilter: 'all',
      lessonFilter: 'all',
      mcqCount: 6,
      mcqPoints: 0.5,
      tfCount: 2,
      tfPoints: 2.0,
      shortCount: 2,
      shortPoints: 1.5,
      essayCount: 0,
      essayPoints: 0,
      durationMinutes: 15,
      examCode: '101',
      maxViolations: 3,
      shuffleQuestions: true,
      shuffleOptions: true,
    },
  },
  {
    id: 'preset_standard_45',
    label: 'Kiểm tra định kì 45 phút (Chuẩn Bộ GD&ĐT)',
    badge: '17 câu · 45p',
    config: {
      title: 'Đề kiểm tra định kì 45 phút - Chuẩn Bộ GD&ĐT',
      chapterFilter: 'all',
      lessonFilter: 'all',
      mcqCount: 8,
      mcqPoints: 0.25,
      tfCount: 4,
      tfPoints: 1.0,
      shortCount: 4,
      shortPoints: 0.5,
      essayCount: 1,
      essayPoints: 2.0,
      durationMinutes: 45,
      examCode: '201',
      maxViolations: 3,
      shuffleQuestions: true,
      shuffleOptions: true,
    },
  },
  {
    id: 'preset_term_90',
    label: 'Thi Học Kì 90 phút (Tổng hợp 4 phần)',
    badge: '22 câu · 90p',
    config: {
      title: 'Đề thi Tổng hợp Cuối Kì môn Toán 9',
      chapterFilter: 'all',
      lessonFilter: 'all',
      mcqCount: 12,
      mcqPoints: 0.25,
      tfCount: 4,
      tfPoints: 1.0,
      shortCount: 4,
      shortPoints: 0.5,
      essayCount: 2,
      essayPoints: 0.5,
      durationMinutes: 90,
      examCode: '301',
      maxViolations: 3,
      shuffleQuestions: true,
      shuffleOptions: true,
    },
  },
];

export function clampExamConfigFields(config: ExamConfig) {
  const rawMaxViolations = Number(config.maxViolations ?? 3);
  return {
    title: (config.title || '').trim().slice(0, 200) || 'Bài kiểm tra Toán 9',
    chapterFilter: (config.chapterFilter || '').trim().slice(0, 64) || 'all',
    lessonFilter: (config.lessonFilter || 'all').trim().slice(0, 64),
    lessonTitle: (config.lessonTitle || '').trim().slice(0, 160),
    examCode: (config.examCode || '').trim().slice(0, 30) || '101',
    durationMinutes: Math.max(1, Math.min(180, Math.round(Number(config.durationMinutes) || 45))),
    mcqCount: Math.max(0, Math.min(60, Math.round(Number(config.mcqCount) || 0))),
    mcqPoints: Math.max(0, Math.min(10, Number(config.mcqPoints) || 0)),
    tfCount: Math.max(0, Math.min(30, Math.round(Number(config.tfCount) || 0))),
    tfPoints: Math.max(0, Math.min(10, Number(config.tfPoints) || 0)),
    shortCount: Math.max(0, Math.min(30, Math.round(Number(config.shortCount) || 0))),
    shortPoints: Math.max(0, Math.min(10, Number(config.shortPoints) || 0)),
    essayCount: Math.max(0, Math.min(20, Math.round(Number(config.essayCount) || 0))),
    essayPoints: Math.max(0, Math.min(10, Number(config.essayPoints) || 0)),
    maxViolations: Math.max(
      0,
      Math.min(20, Math.round(Number.isFinite(rawMaxViolations) ? rawMaxViolations : 3))
    ),
    shuffleQuestions: Boolean(config.shuffleQuestions),
    shuffleOptions: Boolean(config.shuffleOptions),
  };
}

export function formatOnlineExamError(error: unknown, fallback: string): string {
  const rawMessage = error instanceof Error ? error.message : String(error || '');
  let innerError = rawMessage;
  try {
    const parsed = JSON.parse(rawMessage) as { error?: string };
    if (parsed && typeof parsed.error === 'string') {
      innerError = parsed.error;
    }
  } catch {
    // Plain text error
  }

  const lower = innerError.toLowerCase();
  if (
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions')
  ) {
    return 'Tài khoản của bạn chưa được đồng bộ quyền Giáo viên hoặc đã bị tạm khóa. Vui lòng kiểm tra mục Quản lý Giáo viên hoặc đăng nhập lại.';
  }
  if (lower.includes('unauthenticated')) {
    return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại rồi thử lại.';
  }
  if (lower.includes('resource-exhausted') || lower.includes('quota')) {
    return 'Hệ thống cơ sở dữ liệu tạm thời đạt giới hạn truy cập. Vui lòng thử lại sau ít phút.';
  }
  if (lower.includes('invalid-argument') || lower.includes('exceeds the maximum')) {
    return 'Nội dung đề thi vượt quá giới hạn cho phép của hệ thống. Vui lòng kiểm tra lại độ dài tiêu đề hoặc số lượng câu hỏi.';
  }
  if (
    rawMessage.startsWith('Bạn cần') ||
    rawMessage.startsWith('Tài khoản') ||
    rawMessage.startsWith('Đề thi')
  ) {
    return rawMessage;
  }
  return fallback;
}

export function roomToExamConfig(
  room: OnlineExamRoom,
  participantId?: string,
  overrideExamCode?: string,
  customQuestions?: Question[]
): ExamConfig {
  const hasPersonalTeacher =
    Boolean(room.teacherName) && room.teacherName !== SYSTEM_BRAND_NAME;
  const branding: TeacherBranding = {
    uid: room.ownerId,
    displayName: room.teacherName || SYSTEM_BRAND_NAME,
    schoolName: room.schoolName || '',
    department: room.department || '',
    address: room.teacherAddress || '',
    isPersonalized: hasPersonalTeacher,
  };

  return {
    title: room.title,
    chapterFilter: room.chapterFilter,
    lessonFilter: room.lessonFilter || 'all',
    lessonTitle: room.lessonTitle || undefined,
    mcqCount: room.mcqCount,
    mcqPoints: room.mcqPoints,
    tfCount: room.tfCount,
    tfPoints: room.tfPoints,
    shortCount: room.shortCount,
    shortPoints: room.shortPoints,
    essayCount: room.essayCount,
    essayPoints: room.essayPoints,
    durationMinutes: room.durationMinutes,
    examCode: overrideExamCode || room.examCode || room.roomCode,
    maxViolations: room.antiCheatEnabled ? room.maxViolations : 0,
    shuffleQuestions: room.shuffleQuestions,
    shuffleOptions: room.shuffleOptions,
    antiCheatEnabled: room.antiCheatEnabled,
    allowAnswerReview: Boolean(room.allowAnswerReview),
    onlineRoomCode: room.roomCode,
    onlineParticipantId: participantId,
    teacherBranding: branding,
    ...(customQuestions && customQuestions.length > 0 ? { customQuestions } : {}),
  };
}

export function isRoomEffectivelyClosed(
  room: OnlineExamRoom,
  nowMs = Date.now()
): boolean {
  if (room.roomStatus === 'ended') return true;
  if (room.startMode === 'scheduled' && room.closeAtMs > 0 && nowMs >= room.closeAtMs) {
    return true;
  }
  return false;
}

export function getEffectiveRoomStatus(
  room: OnlineExamRoom,
  nowMs = Date.now()
): ExamRoomStatus {
  if (isRoomEffectivelyClosed(room, nowMs)) return 'ended';
  if (room.startMode === 'scheduled') {
    if (room.openAtMs > nowMs) return 'waiting';
    return 'active';
  }
  return room.roomStatus === 'waiting' ? 'waiting' : 'active';
}

export function computeEffectiveRemainingSeconds(
  room: OnlineExamRoom,
  nowMs = Date.now(),
  participantStartedAtMs?: number
): number {
  if (isRoomEffectivelyClosed(room, nowMs)) return 0;
  const fullSeconds = Math.max(60, room.durationMinutes * 60);
  const elapsedSeconds =
    participantStartedAtMs && participantStartedAtMs > 0
      ? Math.max(0, Math.floor((nowMs - participantStartedAtMs) / 1000))
      : 0;
  const personalRemaining = Math.max(0, fullSeconds - elapsedSeconds);

  if (room.startMode === 'scheduled' && room.closeAtMs > 0) {
    const remainingToClose = Math.max(0, Math.floor((room.closeAtMs - nowMs) / 1000));
    return Math.min(personalRemaining, remainingToClose);
  }

  return personalRemaining;
}

// ==========================================
// 1. Saved Exam Templates (Kho đề đã tạo)
// ==========================================

export async function saveExamTemplateToCloud(
  config: ExamConfig
): Promise<SavedExamTemplate> {
  const actor = getAuthorizedTeacherActor();
  const uid = actor?.uid;
  if (!uid) {
    throw new Error('Bạn cần đăng nhập tài khoản Giáo viên hoặc Quản trị viên để lưu đề.');
  }
  const examId = generateSafeId('exam');
  const path = `savedExams/${examId}`;
  const clean = clampExamConfigFields(config);
  const payload = {
    id: examId,
    ownerId: uid,
    title: clean.title,
    chapterFilter: clean.chapterFilter,
    ...(clean.lessonFilter ? { lessonFilter: clean.lessonFilter } : {}),
    ...(clean.lessonTitle ? { lessonTitle: clean.lessonTitle } : {}),
    examCode: clean.examCode,
    durationMinutes: clean.durationMinutes,
    mcqCount: clean.mcqCount,
    mcqPoints: clean.mcqPoints,
    tfCount: clean.tfCount,
    tfPoints: clean.tfPoints,
    shortCount: clean.shortCount,
    shortPoints: clean.shortPoints,
    essayCount: clean.essayCount,
    essayPoints: clean.essayPoints,
    maxViolations: clean.maxViolations,
    shuffleQuestions: clean.shuffleQuestions,
    shuffleOptions: clean.shuffleOptions,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'savedExams', examId), payload);
    return {
      ...clean,
      id: examId,
      ownerId: uid,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeMySavedExams(
  ownerUid: string,
  isBootstrappedAdmin: boolean,
  onData: (items: SavedExamTemplate[]) => void
): Unsubscribe {
  const path = 'savedExams';
  const q = isBootstrappedAdmin
    ? query(collection(db, 'savedExams'))
    : query(collection(db, 'savedExams'), where('ownerId', '==', ownerUid));

  return onSnapshot(
    q,
    (snap) => {
      const list: SavedExamTemplate[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || ''),
          title: String(data.title || 'Đề kiểm tra Toán 9'),
          chapterFilter: String(data.chapterFilter || 'all'),
          lessonFilter: data.lessonFilter ? String(data.lessonFilter) : undefined,
          lessonTitle: data.lessonTitle ? String(data.lessonTitle) : undefined,
          examCode: String(data.examCode || '101'),
          durationMinutes: Number(data.durationMinutes || 45),
          mcqCount: Number(data.mcqCount || 0),
          mcqPoints: Number(data.mcqPoints || 0),
          tfCount: Number(data.tfCount || 0),
          tfPoints: Number(data.tfPoints || 0),
          shortCount: Number(data.shortCount || 0),
          shortPoints: Number(data.shortPoints || 0),
          essayCount: Number(data.essayCount || 0),
          essayPoints: Number(data.essayPoints || 0),
          maxViolations: Number(data.maxViolations ?? 3),
          shuffleQuestions: Boolean(data.shuffleQuestions),
          shuffleOptions: Boolean(data.shuffleOptions),
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        };
      });
      list.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function deleteSavedExamTemplate(examId: string): Promise<void> {
  const path = `savedExams/${examId}`;
  try {
    await deleteDoc(doc(db, 'savedExams', examId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==========================================
// 2. Online Exam Rooms (Phòng thi có mã)
// ==========================================

function mapRoomDoc(roomCode: string, data: Record<string, unknown>): OnlineExamRoom {
  return {
    roomCode,
    ownerId: String(data.ownerId || ''),
    title: String(data.title || 'Phòng kiểm tra Toán 9'),
    teacherName: String(data.teacherName || SYSTEM_BRAND_NAME),
    schoolName: String(data.schoolName || ''),
    department: String(data.department || ''),
    teacherAddress: String(data.teacherAddress || ''),
    targetClasses: Array.isArray(data.targetClasses)
      ? data.targetClasses.filter((c): c is string => typeof c === 'string')
      : [],
    durationMinutes: Number(data.durationMinutes || 45),
    startMode: data.startMode === 'scheduled' ? 'scheduled' : 'manual',
    roomStatus:
      data.roomStatus === 'active'
        ? 'active'
        : data.roomStatus === 'ended'
          ? 'ended'
          : 'waiting',
    openAtMs: Number(data.openAtMs || 0),
    closeAtMs: Number(data.closeAtMs || 0),
    startedAtMs: Number(data.startedAtMs || 0),
    antiCheatEnabled: Boolean(data.antiCheatEnabled),
    maxViolations: Number(data.maxViolations ?? 3),
    allowAnswerReview: Boolean(data.allowAnswerReview),
    chapterFilter: String(data.chapterFilter || 'all'),
    lessonFilter: data.lessonFilter ? String(data.lessonFilter) : undefined,
    lessonTitle: data.lessonTitle ? String(data.lessonTitle) : undefined,
    examCode: String(data.examCode || roomCode),
    variantCodes: Array.isArray(data.variantCodes)
      ? data.variantCodes.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
      : undefined,
    hasCustomSource: Boolean(data.hasCustomSource),
    mcqCount: Number(data.mcqCount || 0),
    mcqPoints: Number(data.mcqPoints || 0),
    tfCount: Number(data.tfCount || 0),
    tfPoints: Number(data.tfPoints || 0),
    shortCount: Number(data.shortCount || 0),
    shortPoints: Number(data.shortPoints || 0),
    essayCount: Number(data.essayCount || 0),
    essayPoints: Number(data.essayPoints || 0),
    shuffleQuestions: Boolean(data.shuffleQuestions),
    shuffleOptions: Boolean(data.shuffleOptions),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function sanitizeQuestionForRoomSource(q: Question, idx: number): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: (q.id || `sg_q_${idx + 1}`).slice(0, 128),
    chapterId: (q.chapterId || 'de-cuong').slice(0, 64),
    type: q.type,
    difficulty: q.difficulty || 'TH',
    prompt: String(q.prompt || '').slice(0, 5000),
    explanation: String(q.explanation || '').slice(0, 8000),
    defaultPoints: Number(q.defaultPoints) || 0.25,
  };
  if (q.chapterTitle) base.chapterTitle = String(q.chapterTitle).slice(0, 160);
  if (q.lessonId) base.lessonId = String(q.lessonId).slice(0, 64);
  if (q.type === 'mcq' && Array.isArray(q.options)) {
    base.options = q.options.slice(0, 4).map((o) => String(o || '').slice(0, 1000));
    base.correctOptionIndex =
      typeof q.correctOptionIndex === 'number' && q.correctOptionIndex >= 0 && q.correctOptionIndex <= 3
        ? q.correctOptionIndex
        : 0;
  }
  if (q.type === 'true_false' && Array.isArray(q.tfStatements)) {
    base.tfStatements = q.tfStatements.slice(0, 4).map((s, si) => {
      const item: Record<string, unknown> = {
        id: (s.id || `s${si + 1}`).slice(0, 20),
        statement: String(s.statement || '').slice(0, 1500),
        isCorrect: Boolean(s.isCorrect),
      };
      if (s.explanation) item.explanation = String(s.explanation).slice(0, 2000);
      return item;
    });
  }
  if (q.type === 'short_answer') {
    base.shortAnswerKey = String(q.shortAnswerKey || '').slice(0, 200);
  }
  if (q.type === 'essay') {
    base.essaySolution = String(q.essaySolution || q.explanation || '').slice(0, 8000);
  }
  if (Array.isArray(q.images) && q.images.length > 0) {
    const cleanImages = q.images
      .filter((img) => img && typeof img.dataUrl === 'string' && img.dataUrl.startsWith('data:image/'))
      .slice(0, 8)
      .map((img, imgIdx) => {
        const cleanImg: Record<string, unknown> = {
          id: String(img.id || `img_${idx + 1}_${imgIdx + 1}`).slice(0, 64),
          dataUrl: img.dataUrl.slice(0, 220000),
        };
        if (img.alt) cleanImg.alt = String(img.alt).slice(0, 120);
        if (typeof img.width === 'number' && Number.isFinite(img.width)) cleanImg.width = Math.round(img.width);
        if (typeof img.height === 'number' && Number.isFinite(img.height)) cleanImg.height = Math.round(img.height);
        if (typeof img.inline === 'boolean') cleanImg.inline = img.inline;
        return cleanImg;
      });
    if (cleanImages.length > 0) {
      base.images = cleanImages;
    }
  }
  return base;
}

export interface CreateOnlineRoomInput {
  config: ExamConfig;
  targetClasses: string[];
  startMode: ExamRoomStartMode;
  openAtMs?: number;
  closeAtMs?: number;
  antiCheatEnabled: boolean;
  allowAnswerReview?: boolean;
  branding: TeacherBranding;
  variantCodes?: string[];
  sourceQuestions?: Question[];
}

export async function createOnlineExamRoom(
  input: CreateOnlineRoomInput
): Promise<OnlineExamRoom> {
  const actor = getAuthorizedTeacherActor();
  const uid = actor?.uid;
  if (!uid) {
    throw new Error('Bạn cần đăng nhập tài khoản Giáo viên hoặc Quản trị viên để tạo phòng thi.');
  }

  // Generate an unused 6-char room code
  let roomCode = generateRoomCode();
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const existing = await getDoc(doc(db, 'examRooms', roomCode));
      if (!existing.exists()) break;
    } catch {
      break;
    }
    roomCode = generateRoomCode();
  }

  const clean = clampExamConfigFields(input.config);
  const safeClasses = parseClassList(input.targetClasses);
  const openAtMs = input.startMode === 'scheduled' ? Math.max(0, Number(input.openAtMs) || 0) : 0;
  const closeAtMs = input.startMode === 'scheduled' ? Math.max(0, Number(input.closeAtMs) || 0) : 0;
  const now = Date.now();
  const initialStatus: ExamRoomStatus =
    input.startMode === 'scheduled' && (openAtMs === 0 || now >= openAtMs)
      ? closeAtMs > 0 && now >= closeAtMs
        ? 'ended'
        : 'active'
      : 'waiting';
  const startedAtMs = initialStatus === 'active' ? (openAtMs > 0 ? openAtMs : now) : 0;

  const teacherName =
    (input.branding.isPersonalized ? input.branding.displayName : SYSTEM_BRAND_NAME)
      .trim()
      .slice(0, 100) || SYSTEM_BRAND_NAME;
  const schoolName = (input.branding.schoolName || '').trim().slice(0, 150);
  const department = (input.branding.department || '').trim().slice(0, 100);
  const teacherAddress = (input.branding.address || '').trim().slice(0, 200);

  const safeVariantCodes = Array.isArray(input.variantCodes)
    ? Array.from(
        new Set(
          input.variantCodes
            .map((c) => String(c || '').trim().slice(0, 30))
            .filter(Boolean)
        )
      ).slice(0, 24)
    : [];
  const safeSourceQuestions = Array.isArray(input.sourceQuestions)
    ? input.sourceQuestions.slice(0, 80)
    : [];
  const hasCustomSource = safeSourceQuestions.length > 0;

  const path = `examRooms/${roomCode}`;
  const docPayload = {
    roomCode,
    ownerId: uid,
    title: clean.title,
    teacherName,
    schoolName,
    department,
    teacherAddress,
    targetClasses: safeClasses,
    durationMinutes: clean.durationMinutes,
    startMode: input.startMode,
    roomStatus: initialStatus,
    openAtMs,
    closeAtMs,
    startedAtMs,
    antiCheatEnabled: Boolean(input.antiCheatEnabled),
    maxViolations: input.antiCheatEnabled ? Math.max(1, clean.maxViolations || 3) : 0,
    allowAnswerReview: Boolean(input.allowAnswerReview),
    chapterFilter: clean.chapterFilter,
    ...(clean.lessonFilter ? { lessonFilter: clean.lessonFilter } : {}),
    ...(clean.lessonTitle ? { lessonTitle: clean.lessonTitle } : {}),
    examCode: safeVariantCodes[0] || clean.examCode,
    ...(safeVariantCodes.length > 0 ? { variantCodes: safeVariantCodes } : {}),
    ...(hasCustomSource ? { hasCustomSource: true } : {}),
    mcqCount: clean.mcqCount,
    mcqPoints: clean.mcqPoints,
    tfCount: clean.tfCount,
    tfPoints: clean.tfPoints,
    shortCount: clean.shortCount,
    shortPoints: clean.shortPoints,
    essayCount: clean.essayCount,
    essayPoints: clean.essayPoints,
    shuffleQuestions: clean.shuffleQuestions,
    shuffleOptions: clean.shuffleOptions,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    // Master Gate requires parent examRooms/{roomCode} to exist BEFORE creating examData/source
    await setDoc(doc(db, 'examRooms', roomCode), docPayload);
    if (hasCustomSource) {
      try {
        await setDoc(doc(db, 'examRooms', roomCode, 'examData', 'source'), {
          roomCode,
          ownerId: uid,
          status: 'active',
          questions: safeSourceQuestions.map((q, i) => sanitizeQuestionForRoomSource(q, i)),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (sourceErr) {
        // Roll back dangling parent room doc if custom source upload fails
        await deleteDoc(doc(db, 'examRooms', roomCode)).catch(() => {});
        throw sourceErr;
      }
    }
    return {
      roomCode,
      ownerId: uid,
      title: clean.title,
      teacherName,
      schoolName,
      department,
      teacherAddress,
      targetClasses: safeClasses,
      durationMinutes: clean.durationMinutes,
      startMode: input.startMode,
      roomStatus: initialStatus,
      openAtMs,
      closeAtMs,
      startedAtMs,
      antiCheatEnabled: Boolean(input.antiCheatEnabled),
      maxViolations: docPayload.maxViolations,
      allowAnswerReview: Boolean(input.allowAnswerReview),
      chapterFilter: clean.chapterFilter,
      lessonFilter: clean.lessonFilter,
      lessonTitle: clean.lessonTitle,
      examCode: docPayload.examCode,
      ...(safeVariantCodes.length > 0 ? { variantCodes: safeVariantCodes } : {}),
      ...(hasCustomSource ? { hasCustomSource: true } : {}),
      mcqCount: clean.mcqCount,
      mcqPoints: clean.mcqPoints,
      tfCount: clean.tfCount,
      tfPoints: clean.tfPoints,
      shortCount: clean.shortCount,
      shortPoints: clean.shortPoints,
      essayCount: clean.essayCount,
      essayPoints: clean.essayPoints,
      shuffleQuestions: clean.shuffleQuestions,
      shuffleOptions: clean.shuffleOptions,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function startOnlineExamRoom(
  roomCode: string,
  currentRoom?: OnlineExamRoom
): Promise<void> {
  const safeCode = normalizeRoomCode(roomCode);
  const path = `examRooms/${safeCode}`;
  const now = Date.now();
  const keepsFutureClose =
    currentRoom?.startMode === 'scheduled' &&
    currentRoom.closeAtMs > now;
  try {
    await updateDoc(doc(db, 'examRooms', safeCode), {
      roomStatus: 'active',
      startMode: keepsFutureClose ? 'scheduled' : 'manual',
      openAtMs: keepsFutureClose ? now : 0,
      closeAtMs: keepsFutureClose ? currentRoom.closeAtMs : 0,
      startedAtMs: now,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function endOnlineExamRoom(roomCode: string): Promise<void> {
  const safeCode = normalizeRoomCode(roomCode);
  const path = `examRooms/${safeCode}`;
  try {
    await updateDoc(doc(db, 'examRooms', safeCode), {
      roomStatus: 'ended',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface RoomClosePolicyOptions {
  closeMode?: 'manual' | 'scheduled';
  closeAtMs?: number;
}

export async function reopenOnlineExamRoom(
  roomCode: string,
  options: RoomClosePolicyOptions = {}
): Promise<void> {
  const safeCode = normalizeRoomCode(roomCode);
  const path = `examRooms/${safeCode}`;
  const now = Date.now();
  const closeMode = options.closeMode === 'scheduled' ? 'scheduled' : 'manual';
  const closeAtMs = Number(options.closeAtMs || 0);

  if (closeMode === 'scheduled' && (!Number.isFinite(closeAtMs) || closeAtMs <= now)) {
    throw new Error('Thời điểm hẹn giờ đóng link phải lớn hơn thời gian hiện tại.');
  }

  try {
    await updateDoc(doc(db, 'examRooms', safeCode), {
      roomStatus: 'active',
      startMode: closeMode,
      openAtMs: closeMode === 'scheduled' ? now : 0,
      closeAtMs: closeMode === 'scheduled' ? closeAtMs : 0,
      startedAtMs: now,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOnlineExamCloseSchedule(
  roomCode: string,
  options: RoomClosePolicyOptions & { currentOpenAtMs?: number; currentStartedAtMs?: number }
): Promise<void> {
  const safeCode = normalizeRoomCode(roomCode);
  const path = `examRooms/${safeCode}`;
  const now = Date.now();
  const closeMode = options.closeMode === 'scheduled' ? 'scheduled' : 'manual';
  const closeAtMs = Number(options.closeAtMs || 0);

  if (closeMode === 'scheduled' && (!Number.isFinite(closeAtMs) || closeAtMs <= now)) {
    throw new Error('Thời điểm hẹn giờ đóng link phải lớn hơn thời gian hiện tại.');
  }

  const preservedOpenAtMs =
    options.currentOpenAtMs && options.currentOpenAtMs > 0
      ? Math.min(options.currentOpenAtMs, now)
      : options.currentStartedAtMs && options.currentStartedAtMs > 0
        ? Math.min(options.currentStartedAtMs, now)
        : now;

  try {
    await updateDoc(doc(db, 'examRooms', safeCode), {
      roomStatus: 'active',
      startMode: closeMode,
      openAtMs: closeMode === 'scheduled' ? preservedOpenAtMs : 0,
      closeAtMs: closeMode === 'scheduled' ? closeAtMs : 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOnlineExamAnswerReview(
  roomCode: string,
  allowAnswerReview: boolean
): Promise<void> {
  const safeCode = normalizeRoomCode(roomCode);
  const path = `examRooms/${safeCode}`;
  try {
    await updateDoc(doc(db, 'examRooms', safeCode), {
      allowAnswerReview: Boolean(allowAnswerReview),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOnlineExamRoom(roomCode: string): Promise<void> {
  const safeCode = normalizeRoomCode(roomCode);
  const path = `examRooms/${safeCode}`;
  try {
    await deleteDoc(doc(db, 'examRooms', safeCode, 'examData', 'source')).catch(() => {});
    await deleteDoc(doc(db, 'examRooms', safeCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function getExamRoomSourceQuestions(roomCode: string): Promise<Question[]> {
  const safeCode = normalizeRoomCode(roomCode);
  if (safeCode.length !== 6) return [];
  const path = `examRooms/${safeCode}/examData/source`;
  try {
    const snap = await getDoc(doc(db, 'examRooms', safeCode, 'examData', 'source'));
    if (!snap.exists()) return [];
    const data = snap.data() as Record<string, unknown>;
    return Array.isArray(data.questions) ? (data.questions as Question[]) : [];
  } catch (error) {
    console.warn('getExamRoomSourceQuestions warning:', path, error);
    return [];
  }
}

export async function getExamRoomByCode(roomCode: string): Promise<OnlineExamRoom | null> {
  const safeCode = normalizeRoomCode(roomCode);
  if (safeCode.length !== 6) return null;
  const path = `examRooms/${safeCode}`;
  const roomRef = doc(db, 'examRooms', safeCode);
  try {
    let snap;
    try {
      snap = await getDocFromServer(roomRef);
    } catch {
      snap = await getDoc(roomRef);
    }
    if (!snap.exists()) return null;
    return mapRoomDoc(safeCode, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeExamRoomByCode(
  roomCode: string,
  onData: (room: OnlineExamRoom | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const safeCode = normalizeRoomCode(roomCode);
  const path = `examRooms/${safeCode}`;
  return onSnapshot(
    doc(db, 'examRooms', safeCode),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapRoomDoc(safeCode, snap.data() as Record<string, unknown>));
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeMyExamRooms(
  ownerUid: string,
  isBootstrappedAdmin: boolean,
  onData: (rooms: OnlineExamRoom[]) => void
): Unsubscribe {
  const path = 'examRooms';
  const q = isBootstrappedAdmin
    ? query(collection(db, 'examRooms'))
    : query(collection(db, 'examRooms'), where('ownerId', '==', ownerUid));

  return onSnapshot(
    q,
    (snap) => {
      const rooms = snap.docs.map((d) =>
        mapRoomDoc(d.id, d.data() as Record<string, unknown>)
      );
      rooms.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onData(rooms);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// ==========================================
// 3. Live Exam Room Participants
// ==========================================

function mapParticipantDoc(
  participantId: string,
  data: Record<string, unknown>
): ExamRoomParticipant {
  const rawStatus = String(data.status || 'waiting');
  const status: ExamRoomParticipantStatus =
    rawStatus === 'in_progress'
      ? 'in_progress'
      : rawStatus === 'submitted'
        ? 'submitted'
        : rawStatus === 'locked'
          ? 'locked'
          : 'waiting';

  return {
    participantId,
    roomCode: String(data.roomCode || ''),
    teacherUid: String(data.teacherUid || ''),
    ownerUid: String(data.ownerUid || ''),
    clientKey: String(data.clientKey || ''),
    studentName: String(data.studentName || 'Học sinh'),
    studentClass: String(data.studentClass || ''),
    studentCode: data.studentCode ? String(data.studentCode) : undefined,
    assignedVariantCode: data.assignedVariantCode ? String(data.assignedVariantCode) : undefined,
    status,
    answeredCount: Number(data.answeredCount || 0),
    totalQuestions: Number(data.totalQuestions || 0),
    violationCount: Number(data.violationCount || 0),
    totalScore: Number(data.totalScore || 0),
    maxScore: Number(data.maxScore || 10),
    mcqScore: Number(data.mcqScore || 0),
    tfScore: Number(data.tfScore || 0),
    shortScore: Number(data.shortScore || 0),
    essayScore: Number(data.essayScore || 0),
    durationSeconds: Number(data.durationSeconds || 0),
    joinedAtMs: Number(data.joinedAtMs || 0),
    startedAtMs: Number(data.startedAtMs || 0),
    submittedAtMs: Number(data.submittedAtMs || 0),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export async function joinOnlineExamRoom(params: {
  room: OnlineExamRoom;
  studentInfo: StudentInfo;
  totalQuestions: number;
  initialStatus: 'waiting' | 'in_progress';
  assignedVariantCode?: string;
}): Promise<ExamRoomParticipant> {
  const safeCode = normalizeRoomCode(params.room.roomCode);
  let participantId = generateSafeId('p');
  const clientKey = getOrCreateClientKey();
  const ownerUid = auth.currentUser?.uid || '';
  const now = Date.now();
  const rawCls = (params.studentInfo.className || '9A').trim();
  const isFreeCls = rawCls.toLowerCase() === 'tự do' || rawCls.toLowerCase() === 'tu do';
  const normalizedCls = isFreeCls
    ? 'Tự do'
    : normalizeClassName(rawCls) || rawCls.slice(0, 30) || '9A';
  const safeName = (params.studentInfo.fullName || 'Học sinh').trim().slice(0, 100);
  const safeStudentCode = (params.studentInfo.studentId || '').trim().slice(0, 40);
  const safeAssignedVariantCode = (params.assignedVariantCode || params.room.examCode || '')
    .trim()
    .slice(0, 30);

  const path = `examRooms/${safeCode}/participants/${participantId}`;
  const docPayload = {
    participantId,
    roomCode: safeCode,
    teacherUid: params.room.ownerId,
    ownerUid,
    clientKey,
    studentName: safeName,
    studentClass: normalizedCls,
    ...(safeStudentCode ? { studentCode: safeStudentCode } : {}),
    ...(safeAssignedVariantCode ? { assignedVariantCode: safeAssignedVariantCode } : {}),
    status: params.initialStatus,
    answeredCount: 0,
    totalQuestions: Math.max(0, Math.min(200, params.totalQuestions)),
    violationCount: 0,
    totalScore: 0,
    maxScore: 10,
    mcqScore: 0,
    tfScore: 0,
    shortScore: 0,
    essayScore: 0,
    durationSeconds: 0,
    joinedAtMs: now,
    startedAtMs: params.initialStatus === 'in_progress' ? now : 0,
    submittedAtMs: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const cap=limit743(params.room.title);
  if(cap){
    if(!params.studentInfo.verified||params.studentInfo.isGuest||!params.room.targetClasses.map(normalizeClassName).includes(normalizedCls))
      throw Error('Bài tập · Hãy đăng nhập tài khoản học sinh đúng lớp.');
    if(getEffectiveRoomStatus(params.room)!=='active'||computeEffectiveRemainingSeconds(params.room)<=5)
      throw Error('Bài tập · Chưa đến giờ hoặc đã hết thời gian vào làm.');
    const rosterId=params.studentInfo.studentDocId;
    if(!rosterId)throw Error('Bài tập · Vui lòng đăng nhập bằng mã học sinh trong sổ lớp.');
    const record=await getDocFromServer(doc(db,'classStudents',rosterId));
    const student=record.data();
    if(!student||student.status!=='active'||student.className!==normalizedCls||student.studentId!==safeStudentCode||
       student.fullName.trim().normalize('NFC')!==safeName.normalize('NFC'))
      throw Error('Bài tập · Hồ sơ chưa khớp sổ lớp. Hãy đăng nhập lại hoặc liên hệ giáo viên.');
    const ref=(id:string)=>doc(db,'examRooms',safeCode,'participants',id);
    participantId=await reserve743(normalizedCls,safeStudentCode.toUpperCase(),cap,async id=>{
      try{
        const snap=await getDocFromServer(ref(id));
        return snap.exists()?String(snap.data().status):undefined;
      }catch(e){
        // A missing record may be unreadable under the current read rules.
        // A new write includes createdAt, which cannot replace an existing creation timestamp.
        if((e as {code?:string}).code==='permission-denied')return undefined;
        throw e;
      }
    },async id=>{
      if(computeEffectiveRemainingSeconds(params.room)<=5)throw Error('Bài tập · Đã hết giờ.');
      try{await setDoc(ref(id),{...docPayload,participantId:id})}
      catch{throw Error('Bài tập · Không tạo được lượt. Kiểm tra kết nối, tài khoản và lượt đang mở trên thiết bị khác.')}
    });
  }
  try {
    if(!cap)await setDoc(doc(db, 'examRooms', safeCode, 'participants', participantId), docPayload);
    return {
      participantId,
      roomCode: safeCode,
      teacherUid: params.room.ownerId,
      ownerUid,
      clientKey,
      studentName: safeName,
      studentClass: normalizedCls,
      studentCode: safeStudentCode || undefined,
      assignedVariantCode: safeAssignedVariantCode || undefined,
      status: params.initialStatus,
      answeredCount: 0,
      totalQuestions: docPayload.totalQuestions,
      violationCount: 0,
      totalScore: 0,
      maxScore: 10,
      mcqScore: 0,
      tfScore: 0,
      shortScore: 0,
      essayScore: 0,
      durationSeconds: 0,
      joinedAtMs: now,
      startedAtMs: docPayload.startedAtMs,
      submittedAtMs: 0,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markParticipantStarted(
  roomCode: string,
  participantId: string,
  totalQuestions: number,
  startedAtMs = Date.now()
): Promise<void> {
  const safeCode = normalizeRoomCode(roomCode);
  const path = `examRooms/${safeCode}/participants/${participantId}`;
  try {
    await updateDoc(doc(db, 'examRooms', safeCode, 'participants', participantId), {
      status: 'in_progress',
      totalQuestions: Math.max(0, Math.min(200, totalQuestions)),
      startedAtMs,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('markParticipantStarted warning:', path, error);
  }
}

export async function syncParticipantProgress(
  roomCode: string,
  participantId: string,
  progress: { answeredCount: number; violationCount: number; totalQuestions?: number }
): Promise<void> {
  const safeCode = normalizeRoomCode(roomCode);
  try {
    await updateDoc(doc(db, 'examRooms', safeCode, 'participants', participantId), {
      status: 'in_progress',
      answeredCount: Math.max(0, Math.min(200, progress.answeredCount)),
      violationCount: Math.max(0, Math.min(100, progress.violationCount)),
      ...(typeof progress.totalQuestions === 'number'
        ? { totalQuestions: Math.max(0, Math.min(200, progress.totalQuestions)) }
        : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('syncParticipantProgress warning:', error);
  }
}

export function sortParticipantsForMonitor(
  list: ExamRoomParticipant[]
): ExamRoomParticipant[] {
  const order: Record<ExamRoomParticipantStatus, number> = {
    submitted: 0,
    locked: 1,
    in_progress: 2,
    waiting: 3,
  };
  return [...list].sort((a, b) => {
    const diff = order[a.status] - order[b.status];
    if (diff !== 0) return diff;
    return (
      (b.submittedAtMs || b.updatedAtMs || b.joinedAtMs) -
      (a.submittedAtMs || a.updatedAtMs || a.joinedAtMs)
    );
  });
}

function isNonRetryableFirestoreError(error: unknown): boolean {
  const msg = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
  return (
    msg.includes('permission-denied') ||
    msg.includes('missing or insufficient permissions') ||
    msg.includes('invalid-argument')
  );
}

export async function submitParticipantResult(
  roomCode: string,
  participantId: string,
  submission: ExamSubmission,
  answeredCount: number,
  totalQuestions: number
): Promise<void> {
  const safeCode = normalizeRoomCode(roomCode);
  const path = `examRooms/${safeCode}/participants/${participantId}`;
  const docRef = doc(db, 'examRooms', safeCode, 'participants', participantId);
  const payload = {
    status: submission.status === 'locked' ? 'locked' : 'submitted',
    answeredCount: Math.max(0, Math.min(200, answeredCount)),
    totalQuestions: Math.max(0, Math.min(200, totalQuestions)),
    violationCount: Math.max(0, Math.min(100, Number(submission.violationCount) || 0)),
    totalScore: Math.max(0, Math.min(100, Number(submission.totalScore) || 0)),
    maxScore: Math.max(0, Math.min(100, Number(submission.maxScore) || 10)),
    mcqScore: Math.max(0, Math.min(100, Number(submission.mcqScore) || 0)),
    tfScore: Math.max(0, Math.min(100, Number(submission.tfScore) || 0)),
    shortScore: Math.max(0, Math.min(100, Number(submission.shortScore) || 0)),
    essayScore: Math.max(0, Math.min(100, Number(submission.essayScore) || 0)),
    durationSeconds: Math.max(0, Math.min(14400, Number(submission.durationSeconds) || 0)),
    submittedAtMs: Date.now(),
    updatedAt: serverTimestamp(),
  };

  // The result and its optional analysis must refer to the very same submission.
  // If the project still runs the old rules, retry using the original score-only path.
  try {
    const items=outcomes745(submission);
    const essays=submission.status==='completed'?submission.questionsSnapshot.filter(q=>q.type==='essay').map(q=>({id:q.id,prompt:q.prompt,text:submission.answers[q.id]?.essayAnswerText||''})):[];
    if(essays.length||(items.length>0&&items.length<=800)){
      const batch=writeBatch(db);
      batch.update(docRef,payload);
      if(essays.length)batch.set(doc(db,'examRooms',safeCode,'papers746',participantId),{items:essays,time:payload.submittedAtMs,rev:0});
      if(items.length&&items.length<=800)batch.set(doc(db,'examRooms',safeCode,'analysis745',participantId),{
        items,time:payload.submittedAtMs,createdAt:serverTimestamp()
      });
      await batch.commit();
      return;
    }
  } catch {
    if(submission.questionsSnapshot?.some(q=>q.type==='essay')){
      if(window.confirm('Chưa đồng bộ được bài tự luận. Hãy báo giáo viên. Bấm OK để tải bản sao câu trả lời về máy. Điểm khách quan sẽ được thử lưu riêng.')){
        try{
          const body=submission.questionsSnapshot.filter(q=>q.type==='essay').map((q,i)=>'Câu '+(i+1)+' ('+q.id+')\n'+(submission.answers[q.id]?.essayAnswerText||'')).join('\n\n');
          const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));a.download='Bai_tu_luan.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
        }catch{console.warn('Không tải được bản sao.')}
      }
    }
    console.info('V07.4.5 · Dùng luồng nộp điểm thông thường.');
  }

  const retryDelays = [500, 1200];
  for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
    try {
      await updateDoc(docRef, payload);
      return;
    } catch (error) {
      // If a prior timed-out attempt actually succeeded on server, avoid failing on permission-denied
      const msg = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
      if (msg.includes('permission-denied')) {
        try {
          const snap = await getDoc(docRef);
          if (snap.exists()) {
            const serverStatus = snap.data().status;
            if (serverStatus === 'submitted' || serverStatus === 'locked') {
              return;
            }
          }
        } catch {
          // Ignore verification read failure and handle original error below
        }
      }

      if (attempt < retryDelays.length && !isNonRetryableFirestoreError(error)) {
        await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
        continue;
      }
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export async function fetchRoomParticipants(
  roomCode: string,
  teacherUid: string,
  isBootstrappedAdmin: boolean
): Promise<ExamRoomParticipant[]> {
  const safeCode = normalizeRoomCode(roomCode);
  const path = `examRooms/${safeCode}/participants`;
  const colRef = collection(db, 'examRooms', safeCode, 'participants');
  const q = isBootstrappedAdmin
    ? query(colRef)
    : query(colRef, where('teacherUid', '==', teacherUid));
  try {
    let snap;
    try {
      snap = await getDocsFromServer(q);
    } catch {
      snap = await getDocs(q);
    }
    const list = snap.docs.map((d) =>
      mapParticipantDoc(d.id, d.data() as Record<string, unknown>)
    );
    return sortParticipantsForMonitor(list);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeRoomParticipants(
  roomCode: string,
  teacherUid: string,
  isBootstrappedAdmin: boolean,
  onData: (participants: ExamRoomParticipant[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const safeCode = normalizeRoomCode(roomCode);
  const path = `examRooms/${safeCode}/participants`;
  const colRef = collection(db, 'examRooms', safeCode, 'participants');
  const q = isBootstrappedAdmin
    ? query(colRef)
    : query(colRef, where('teacherUid', '==', teacherUid));

  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) =>
        mapParticipantDoc(d.id, d.data() as Record<string, unknown>)
      );
      onData(sortParticipantsForMonitor(list));
    },
    (error) => {
      console.warn('subscribeRoomParticipants listener warning:', path, error);
      if (onError) onError(error);
    }
  );
}

export async function deleteRoomParticipant(
  roomCode: string,
  participantId: string
): Promise<void> {
  const safeCode = normalizeRoomCode(roomCode);
  const path = `examRooms/${safeCode}/participants/${participantId}`;
  try {
    await deleteDoc(doc(db, 'examRooms', safeCode, 'participants', participantId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==========================================
// 4. Connection-Drop Recovery & Pending Submit Retry
// ==========================================

const ONLINE_DRAFT_KEY_PREFIX = 'toan9_online_exam_draft_v1_';
const ACTIVE_ONLINE_ROOM_KEY = 'toan9_active_online_room_code_v1';
const PENDING_PARTICIPANT_RESULTS_KEY = 'toan9_pending_participant_results_v1';

// A full snapshot first, then synchronous progress writes for the same immutable exam.
let cache712:{key:string;tag:string;config:SavedOnlineExamDraft['config'];questions:SavedOnlineExamDraft['questions'];student:SavedOnlineExamDraft['studentInfo'];pid:string;start:number}|null=null;
if(typeof window!=='undefined')window.addEventListener('storage',e=>{
 if(!e.key||e.key.startsWith(ONLINE_DRAFT_KEY_PREFIX))cache712=null;
});
export function saveOnlineExamDraft(draft:SavedOnlineExamDraft):boolean{
 const code=normalizeRoomCode(draft.roomCode);
 if(code.length!==6)return false;
 const key=ONLINE_DRAFT_KEY_PREFIX+code;
 const delta=key+':state712';
 const {config,questions,studentInfo,...state}=draft;
 function full(){
   const tag=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
   localStorage.setItem(key,JSON.stringify({...draft,base712:tag}));
   localStorage.removeItem(delta);
   cache712={key,tag,config,questions,student:studentInfo,pid:draft.participantId,start:draft.startedAtMs};
 }
 try{
   const a=cache712;
   if(a&&a.key===key&&a.config===config&&a.questions===questions&&a.student===studentInfo&&a.pid===draft.participantId&&a.start===draft.startedAtMs&&key in localStorage){
     localStorage.setItem(delta,JSON.stringify({...state,base712:a.tag}));
   }else full();
   if(localStorage.getItem(ACTIVE_ONLINE_ROOM_KEY)!==code)localStorage.setItem(ACTIVE_ONLINE_ROOM_KEY,code);
   return true;
 }catch{
   cache712=null;
   try{
     full();
     localStorage.setItem(ACTIVE_ONLINE_ROOM_KEY,code);
     return true;
   }catch{return false}
 }
}

export function getOnlineExamDraft(roomCode: string): SavedOnlineExamDraft | null {
  const safeCode = normalizeRoomCode(roomCode);
  if (safeCode.length !== 6) return null;
  try {
    const raw = localStorage.getItem(`${ONLINE_DRAFT_KEY_PREFIX}${safeCode}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedOnlineExamDraft;
    if (!parsed || parsed.roomCode !== safeCode || !parsed.participantId || !parsed.startedAtMs) {
      return null;
    }
    const tag=(parsed as SavedOnlineExamDraft & {base712?:string}).base712;
    if(tag){
      const patch=localStorage.getItem(ONLINE_DRAFT_KEY_PREFIX+safeCode+':state712');
      if(patch){
        const state=JSON.parse(patch);
        if(state.base712===tag&&state.participantId===parsed.participantId&&state.startedAtMs===parsed.startedAtMs&&state.roomCode===safeCode){
          return {...parsed,...state,config:parsed.config,studentInfo:parsed.studentInfo,questions:parsed.questions};
        }
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getLatestActiveOnlineExamDraft(): SavedOnlineExamDraft | null {
  try {
    const activeCode = localStorage.getItem(ACTIVE_ONLINE_ROOM_KEY);
    if (!activeCode) return null;
    return getOnlineExamDraft(activeCode);
  } catch {
    return null;
  }
}

export function clearOnlineExamDraft(roomCode?: string): void {
  try {
    if (roomCode) {
      const safeCode = normalizeRoomCode(roomCode);
      if (safeCode) {
        localStorage.removeItem(`${ONLINE_DRAFT_KEY_PREFIX}${safeCode}`);
        localStorage.removeItem(ONLINE_DRAFT_KEY_PREFIX+safeCode+':state712');
        cache712=null;
        const currentActive = localStorage.getItem(ACTIVE_ONLINE_ROOM_KEY);
        if (currentActive === safeCode) {
          localStorage.removeItem(ACTIVE_ONLINE_ROOM_KEY);
        }
      }
    } else {
      const currentActive = localStorage.getItem(ACTIVE_ONLINE_ROOM_KEY);
      if (currentActive) {
        localStorage.removeItem(`${ONLINE_DRAFT_KEY_PREFIX}${currentActive}`);
        localStorage.removeItem(ONLINE_DRAFT_KEY_PREFIX+currentActive+':state712');
        cache712=null;
      }
      localStorage.removeItem(ACTIVE_ONLINE_ROOM_KEY);
    }
  } catch {
    // ignore storage cleanup error
  }
}

interface PendingParticipantSubmitItem {
  roomCode: string;
  participantId: string;
  submission: ExamSubmission;
  answeredCount: number;
  totalQuestions: number;
}

export function enqueuePendingParticipantResult(item: PendingParticipantSubmitItem): void {
  try {
    const raw = localStorage.getItem(PENDING_PARTICIPANT_RESULTS_KEY);
    const list: PendingParticipantSubmitItem[] = raw ? JSON.parse(raw) : [];
    const safeList = Array.isArray(list) ? list : [];
    const filtered = safeList.filter(
      (x) => !(x.roomCode === item.roomCode && x.participantId === item.participantId)
    );
    const slimSubmission: ExamSubmission = {
      ...item.submission,
      answers: {},
      questionsSnapshot: [],
    };
    filtered.push({ ...item, submission: slimSubmission });
    localStorage.setItem(PENDING_PARTICIPANT_RESULTS_KEY, JSON.stringify(filtered.slice(-20)));
  } catch {
    // ignore storage error
  }
}

export function hasPendingParticipantResults(): boolean {
  try {
    const raw = localStorage.getItem(PENDING_PARTICIPANT_RESULTS_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw);
    return Array.isArray(list) && list.length > 0;
  } catch {
    return false;
  }
}

export async function flushPendingParticipantResults(): Promise<boolean> {
  try {
    const raw = localStorage.getItem(PENDING_PARTICIPANT_RESULTS_KEY);
    if (!raw) return true;
    const list: PendingParticipantSubmitItem[] = JSON.parse(raw);
    if (!Array.isArray(list) || list.length === 0) return true;

    const remaining: PendingParticipantSubmitItem[] = [];
    for (const item of list) {
      try {
        await submitParticipantResult(
          item.roomCode,
          item.participantId,
          item.submission,
          item.answeredCount,
          item.totalQuestions
        );
      } catch {
        remaining.push(item);
      }
    }
    if (remaining.length === 0) {
      localStorage.removeItem(PENDING_PARTICIPANT_RESULTS_KEY);
      return true;
    } else {
      localStorage.setItem(PENDING_PARTICIPANT_RESULTS_KEY, JSON.stringify(remaining));
      return false;
    }
  } catch {
    return false;
  }
}


// V07.4.3. The prefix travels with the existing room schema.
export function limit743(title:string){
  return Number(/^\[BT ([123]) lượt\] /.exec(title)?.[1]||0);
}
export async function reserve743(cls:string,code:string,limit:number,
 read:(id:string)=>Promise<string|undefined>,create:(id:string)=>Promise<void>){
 if(!/^[A-Z0-9_-]{1,30}$/.test(cls)||!/^[A-Z0-9_-]{1,40}$/.test(code))throw Error('Bài tập · Kiểm tra mã học sinh và lớp đăng nhập.');
 for(let n=1;n<=limit;n++){
   const id='bt743_'+cls.length+'_'+cls+'_'+code+'_'+n;
   const status=await read(id);
   if(status==='submitted')continue;
   if(status==='locked')throw Error('Bài tập · Lượt làm đã bị khóa. Hãy liên hệ giáo viên.');
   if(status)throw Error('Bài tập · Có lượt chưa kết thúc. Hãy tiếp tục trên thiết bị ban đầu hoặc liên hệ giáo viên.');
   await create(id);
   return id;
 }
 throw Error('Bài tập · Đã dùng hết '+limit+' lượt làm bài.');
}

export type Item745={q:string;part:string;r:'D'|'S'|'B'};
// Only item identifiers and correctness are sent. No selected answer or free text.
export function outcomes745(sub:ExamSubmission):Item745[]{
 if(sub.status!=='completed')return [];
 const out:Item745[]=[];
 for(const q of sub.questionsSnapshot){
  const a=sub.answers[q.id];
  if(q.type==='essay'||!q.id||q.id.length>128)continue;
  const add=(part:string,blank:boolean,right:boolean)=>out.push({q:q.id,part,r:blank?'B':right?'D':'S'});
  if(q.type==='mcq'&&q.options?.length===4&&[0,1,2,3].includes(q.correctOptionIndex??-1))
    add('',a?.selectedOption==null,a?.selectedOption===q.correctOptionIndex);
  if(q.type==='short_answer'&&q.shortAnswerKey?.trim()){
    const norm=(s:string)=>s.trim().toLowerCase().replace(/\s+/g,'').replace(',','.');
    const t=norm(a?.shortAnswerText||'');
    add('',!t,t===norm(q.shortAnswerKey));
  }
  if(q.type==='true_false'){
    const list=q.tfStatements||[];
    if(new Set(list.map(x=>x.id)).size!==list.length)continue;
    for(const st of list){
      const v=a?.tfSelections?.[st.id];
      if(st.id&&st.id.length<=128&&typeof st.isCorrect==='boolean')add(st.id,typeof v!=='boolean',v===st.isCorrect);
    }
  }
 }
 return out;
}
