// V07.4.12 · Excel is fetched only for an import or export.
function excel712(callback:(api:typeof import('xlsx'))=>void){
  void import('xlsx').then(callback).catch(()=>window.alert('Chưa xuất được Excel. Kiểm tra kết nối rồi thử lại.'));
}
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getDocsFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  runTransaction,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { getAuthorizedTeacherActor } from './teacherAccountService';
import {
  ClassroomRecord,
  ClassStudentPasswordMode,
  ClassStudentRecord,
  CurrentStudentSession,
  DEFAULT_CLASS_LIST,
  ExamSubmission,
  GameScoreRecord,
  StudentInfo,
} from '../types/math';

export const CLASSROOMS_STORAGE_KEY = 'toan9_classrooms_v1';
export const CLASS_STUDENTS_STORAGE_KEY = 'toan9_class_students_v1';
export const CURRENT_STUDENT_STORAGE_KEY = 'current_student';
export const STUDENT_INFO_STORAGE_KEY = 'toan9_student_info';
export const GAME_SCORES_STORAGE_KEY = 'toan9_arena_scores_v1';
export const PENDING_EXAMS_STORAGE_KEY = 'toan9_pending_exam_sync_v1';
export const PENDING_GAME_SCORES_STORAGE_KEY = 'toan9_pending_game_sync_v1';
export const DEFAULT_STUDENT_PASSWORD = '123456';

export function normalizeClassCode(raw: string): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 30);
}

export function normalizeStudentCode(raw: string): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 40);
}

export function sanitizeFirestoreId(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  return cleaned || `doc_${Date.now()}`;
}

export function buildStudentDocId(className: string, studentId: string): string {
  const c = normalizeClassCode(className) || '9A1';
  const s = normalizeStudentCode(studentId) || `HS${Date.now()}`;
  return sanitizeFirestoreId(`${c}__${s}`);
}

/**
 * Pure TypeScript synchronous SHA-256 hex digest (with domain salt)
 * so password verification works identically across all browsers/devices.
 */
export function hashStudentPassword(rawPassword: string): string {
  const input = `toan10_pw_v1:${String(rawPassword || '').trim()}`;
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const W = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      W[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H, (x) => x.toString(16).padStart(8, '0')).join('');
}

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

export function getDefaultClassrooms(): ClassroomRecord[] {
  return DEFAULT_CLASS_LIST.map((cls) => ({
    id: cls,
    className: cls,
    schoolYear: '2026-2027',
    note: cls.startsWith('9B') ? 'Lớp mặc định khối 9B' : 'Lớp mặc định khối 9A',
    isDefault: true,
    ownerId: 'system',
    teacherName: 'Hệ thống',
  }));
}

export function mergeClassroomLists(
  localList: ClassroomRecord[],
  cloudList: ClassroomRecord[] = []
): ClassroomRecord[] {
  const defaults = getDefaultClassrooms();
  const map = new Map<string, ClassroomRecord>();

  defaults.forEach((c) => map.set(c.id, c));

  [...localList, ...cloudList].forEach((raw) => {
    const id = normalizeClassCode(raw.id || raw.className);
    if (!id) return;
    const isDefault = (DEFAULT_CLASS_LIST as readonly string[]).includes(id);
    const existing = map.get(id);
    const rawYear = typeof raw.schoolYear === 'string' ? raw.schoolYear.trim() : '';
    const resolvedSchoolYear =
      raw.ownerId === 'system' && (!rawYear || rawYear === '2025 - 2026' || rawYear === '2025-2026')
        ? '2026-2027'
        : (rawYear || existing?.schoolYear || '2026-2027').slice(0, 40);
    map.set(id, {
      id,
      className: id,
      schoolYear: resolvedSchoolYear,
      note: (raw.note ?? existing?.note ?? '').slice(0, 300),
      isDefault,
      ownerId: raw.ownerId || existing?.ownerId || 'system',
      teacherName: raw.teacherName || existing?.teacherName || '',
      createdAtMs: raw.createdAtMs ?? existing?.createdAtMs,
      updatedAtMs: raw.updatedAtMs ?? existing?.updatedAtMs,
    });
  });

  return Array.from(map.values()).sort((a, b) => {
    if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
    return a.className.localeCompare(b.className, 'vi');
  });
}

export function getLocalClassrooms(): ClassroomRecord[] {
  try {
    const raw = localStorage.getItem(CLASSROOMS_STORAGE_KEY);
    if (!raw) {
      const defaults = getDefaultClassrooms();
      localStorage.setItem(CLASSROOMS_STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return getDefaultClassrooms();
    return mergeClassroomLists(parsed as ClassroomRecord[]);
  } catch {
    return getDefaultClassrooms();
  }
}

export function saveLocalClassrooms(list: ClassroomRecord[]): ClassroomRecord[] {
  const merged = mergeClassroomLists(list);
  try {
    localStorage.setItem(CLASSROOMS_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage quota
  }
  return merged;
}

export function getLocalClassStudents(): ClassStudentRecord[] {
  try {
    const raw = localStorage.getItem(CLASS_STUDENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ClassStudentRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalClassStudents(list: ClassStudentRecord[]): void {
  try {
    localStorage.setItem(CLASS_STUDENTS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota
  }
}

export function mergeStudentRosters(
  localList: ClassStudentRecord[],
  cloudList: ClassStudentRecord[] = [],
  cloudAuthoritative = false
): ClassStudentRecord[] {
  const localPreviewById = new Map<string, string>();
  localList.forEach((item) => {
    if (item?.id && item.localPasswordPreview) {
      localPreviewById.set(item.id, item.localPasswordPreview);
    }
  });

  const map = new Map<string, ClassStudentRecord>();
  if (!cloudAuthoritative) {
    localList.forEach((item) => {
      if (item && item.id) map.set(item.id, item);
    });
  }
  cloudList.forEach((cloudItem) => {
    if (!cloudItem || !cloudItem.id) return;
    map.set(cloudItem.id, {
      ...cloudItem,
      localPasswordPreview:
        cloudItem.localPasswordPreview || localPreviewById.get(cloudItem.id),
    });
  });

  return Array.from(map.values()).sort((a, b) => {
    const clsCmp = a.className.localeCompare(b.className, 'vi');
    if (clsCmp !== 0) return clsCmp;
    const ordA = a.orderNumber ?? 9999;
    const ordB = b.orderNumber ?? 9999;
    if (ordA !== ordB) return ordA - ordB;
    return a.fullName.localeCompare(b.fullName, 'vi');
  });
}

export async function fetchClassroomsFromCloud(): Promise<ClassroomRecord[]> {
  try {
    const q = query(collection(db, 'classrooms'), where('status', '==', 'active'), limit(300));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const id = normalizeClassCode(String(data.className || d.id));
      return {
        id,
        className: id,
        schoolYear: typeof data.schoolYear === 'string' ? data.schoolYear : '2026-2027',
        note: typeof data.note === 'string' ? data.note : '',
        isDefault: Boolean(data.isDefault) || (DEFAULT_CLASS_LIST as readonly string[]).includes(id),
        ownerId: typeof data.ownerId === 'string' ? data.ownerId : 'system',
        teacherName: typeof data.teacherName === 'string' ? data.teacherName : '',
        createdAtMs: toMillis(data.createdAt),
        updatedAtMs: toMillis(data.updatedAt),
      };
    });
  } catch {
    return [];
  }
}

export function subscribeClassrooms(
  onUpdate: (list: ClassroomRecord[]) => void,
  onSyncStatus?: (synced: boolean) => void
): Unsubscribe {
  const q = query(collection(db, 'classrooms'), where('status', '==', 'active'), limit(300));
  return onSnapshot(
    q,
    (snap) => {
      const cloud: ClassroomRecord[] = snap.docs.map((d) => {
        const data = d.data();
        const id = normalizeClassCode(String(data.className || d.id));
        return {
          id,
          className: id,
          schoolYear: typeof data.schoolYear === 'string' ? data.schoolYear : '2026-2027',
          note: typeof data.note === 'string' ? data.note : '',
          isDefault:
            Boolean(data.isDefault) || (DEFAULT_CLASS_LIST as readonly string[]).includes(id),
          ownerId: typeof data.ownerId === 'string' ? data.ownerId : 'system',
          teacherName: typeof data.teacherName === 'string' ? data.teacherName : '',
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        };
      });
      // Firestore is authoritative when snapshot succeeds: defaults + cloud docs only
      const merged = saveLocalClassrooms(mergeClassroomLists([], cloud));
      onSyncStatus?.(true);
      onUpdate(merged);
    },
    () => {
      onSyncStatus?.(false);
      onUpdate(getLocalClassrooms());
    }
  );
}

export async function upsertClassroom(input: {
  className: string;
  schoolYear?: string;
  note?: string;
  teacherName?: string;
}): Promise<ClassroomRecord> {
  const classId = normalizeClassCode(input.className);
  if (!classId || classId.length < 2) {
    throw new Error('Tên lớp không hợp lệ (ví dụ: 9A9, 9B4).');
  }
  const actor = getAuthorizedTeacherActor();
  if (!actor) {
    throw new Error(
      'Vui lòng đăng nhập tài khoản Giáo viên hoặc Quản trị viên để lưu lớp học lên Cloud.'
    );
  }

  const isDefault = (DEFAULT_CLASS_LIST as readonly string[]).includes(classId);
  const nowIso = Date.now();
  const safeSchoolYear = (input.schoolYear || '2026-2027').trim().slice(0, 40) || '2026-2027';
  const safeNote = (input.note || '').trim().slice(0, 300);
  const safeTeacherName = (input.teacherName || actor.displayName || 'Giáo viên').slice(
    0,
    100
  );

  const path = `classrooms/${classId}`;
  const ref = doc(db, 'classrooms', classId);
  let resolvedOwnerId = actor.uid;
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      resolvedOwnerId =
        actor.authKind === 'teacher_account'
          ? actor.uid
          : typeof existingData.ownerId === 'string'
            ? existingData.ownerId
            : actor.uid;
      await updateDoc(ref, {
        className: classId,
        schoolYear: safeSchoolYear,
        note: safeNote,
        ...(actor.authKind === 'teacher_account' ? { ownerId: actor.uid } : {}),
        teacherName: safeTeacherName,
        status: 'active',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: classId,
        className: classId,
        schoolYear: safeSchoolYear,
        note: safeNote,
        isDefault,
        ownerId: actor.uid,
        teacherName: safeTeacherName,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  const record: ClassroomRecord = {
    id: classId,
    className: classId,
    schoolYear: safeSchoolYear,
    note: safeNote,
    isDefault,
    ownerId: resolvedOwnerId,
    teacherName: safeTeacherName,
    createdAtMs: nowIso,
    updatedAtMs: nowIso,
  };

  const existingLocal = getLocalClassrooms().filter((c) => c.id !== classId);
  saveLocalClassrooms([...existingLocal, record]);
  return record;
}

export async function deleteCustomClassroom(classIdInput: string): Promise<void> {
  const classId = normalizeClassCode(classIdInput);
  if (!classId) return;
  if ((DEFAULT_CLASS_LIST as readonly string[]).includes(classId)) {
    throw new Error('Không thể xóa lớp mặc định của hệ thống.');
  }
  const actor = getAuthorizedTeacherActor();
  if (!actor) {
    throw new Error('Vui lòng đăng nhập tài khoản Giáo viên hoặc Quản trị viên để xóa lớp.');
  }

  const members741=await getDocsFromServer(query(collection(db,'classStudents'),where('status','==','active'),where('className','==',classId),limit(1)));
  if(!members741.empty)throw Error('Lớp vẫn có học sinh. Hãy kiểm tra lại danh sách.');
  const path = `classrooms/${classId}`;
  const ref = doc(db, 'classrooms', classId);
  try {
    if (actor.authKind === 'teacher_account') {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists() && existingSnap.data().ownerId !== actor.uid) {
        await updateDoc(ref, { ownerId: actor.uid, updatedAt: serverTimestamp() });
      }
    }
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  const nextLocal = getLocalClassrooms().filter((c) => c.id !== classId);
  saveLocalClassrooms(nextLocal);
}

export async function fetchClassStudentsFromCloud(
  classNameFilter?: string
): Promise<ClassStudentRecord[]> {
  try {
    const q = classNameFilter
      ? query(
          collection(db, 'classStudents'),
          where('className', '==', normalizeClassCode(classNameFilter)),
          where('status', '==', 'active'),
          limit(300)
        )
      : query(collection(db, 'classStudents'), where('status', '==', 'active'), limit(2000));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        className: normalizeClassCode(String(data.className || '')),
        studentId: normalizeStudentCode(String(data.studentId || '')),
        fullName: String(data.fullName || ''),
        orderNumber: typeof data.orderNumber === 'number' ? data.orderNumber : undefined,
        passwordHash: String(data.passwordHash || ''),
        passwordMode:
          data.passwordMode === 'studentId' || data.passwordMode === 'custom'
            ? data.passwordMode
            : '123456',
        passwordChangedByStudent: Boolean(data.passwordChangedByStudent),
        joinedAt: typeof data.joinedAt === 'string' ? data.joinedAt : new Date().toISOString(),
        ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
      };
    });
  } catch {
    return [];
  }
}

export function subscribeClassStudents(
  onUpdate: (list: ClassStudentRecord[]) => void,
  onSyncStatus?: (synced: boolean) => void
): Unsubscribe {
  const q = query(collection(db, 'classStudents'), where('status', '==', 'active'), limit(2000));
  return onSnapshot(
    q,
    (snap) => {
      const cloud: ClassStudentRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          className: normalizeClassCode(String(data.className || '')),
          studentId: normalizeStudentCode(String(data.studentId || '')),
          fullName: String(data.fullName || ''),
          orderNumber: typeof data.orderNumber === 'number' ? data.orderNumber : undefined,
          passwordHash: String(data.passwordHash || ''),
          passwordMode:
            data.passwordMode === 'studentId' || data.passwordMode === 'custom'
              ? data.passwordMode
              : '123456',
          passwordChangedByStudent: Boolean(data.passwordChangedByStudent),
          joinedAt: typeof data.joinedAt === 'string' ? data.joinedAt : new Date().toISOString(),
          ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
        };
      });
      // Firestore is authoritative: never resurrect deleted students from localStorage
      const merged = mergeStudentRosters(getLocalClassStudents(), cloud, true);
      saveLocalClassStudents(merged);
      onSyncStatus?.(true);
      onUpdate(merged);
    },
    () => {
      onSyncStatus?.(false);
      onUpdate(getLocalClassStudents());
    }
  );
}

export async function upsertClassStudent(input: {
  className: string;
  studentId: string;
  fullName: string;
  orderNumber?: number;
  passwordMode: ClassStudentPasswordMode;
  customPassword?: string;
  joinedAt?: string;
}): Promise<ClassStudentRecord> {
  const normClass = normalizeClassCode(input.className);
  const normSid = normalizeStudentCode(input.studentId);
  const cleanName = input.fullName.trim().slice(0, 100);
  if (!normClass) throw new Error('Vui lòng chọn lớp học.');
  if (!normSid) throw new Error('Vui lòng nhập Mã học sinh / STT.');
  if (!cleanName) throw new Error('Vui lòng nhập Họ và tên học sinh.');

  const actor = getAuthorizedTeacherActor();
  if (!actor) {
    throw new Error(
      'Vui lòng đăng nhập tài khoản Giáo viên hoặc Quản trị viên để lưu danh sách học sinh lên Cloud.'
    );
  }

  const rawPassword =
    input.passwordMode === 'studentId'
      ? normSid
      : input.passwordMode === 'custom'
        ? (input.customPassword || DEFAULT_STUDENT_PASSWORD).trim()
        : DEFAULT_STUDENT_PASSWORD;

  const docId = buildStudentDocId(normClass, normSid);
  const passwordHash = hashStudentPassword(rawPassword);
  const joinedAt = (input.joinedAt || new Date().toISOString()).slice(0, 60);
  const orderNumber =
    typeof input.orderNumber === 'number' && Number.isFinite(input.orderNumber)
      ? Math.max(0, Math.min(500, Math.round(input.orderNumber)))
      : undefined;

  const path = `classStudents/${docId}`;
  const ref = doc(db, 'classStudents', docId);
  let resolvedOwnerId = actor.uid;
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      resolvedOwnerId =
        actor.authKind === 'teacher_account'
          ? actor.uid
          : typeof existingData.ownerId === 'string'
            ? existingData.ownerId
            : actor.uid;
      await updateDoc(ref, {
        className: normClass,
        studentId: normSid,
        fullName: cleanName,
        ...(orderNumber !== undefined ? { orderNumber } : {}),
        passwordHash,
        passwordMode: input.passwordMode,
        passwordChangedByStudent: false,
        joinedAt,
        ...(actor.authKind === 'teacher_account' ? { ownerId: actor.uid } : {}),
        status: 'active',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: docId,
        className: normClass,
        studentId: normSid,
        fullName: cleanName,
        ...(orderNumber !== undefined ? { orderNumber } : {}),
        passwordHash,
        passwordMode: input.passwordMode,
        passwordChangedByStudent: false,
        joinedAt,
        ownerId: actor.uid,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  const record: ClassStudentRecord = {
    id: docId,
    className: normClass,
    studentId: normSid,
    fullName: cleanName,
    orderNumber,
    passwordHash,
    passwordMode: input.passwordMode,
    passwordChangedByStudent: false,
    localPasswordPreview: rawPassword,
    joinedAt,
    ownerId: resolvedOwnerId,
  };

  const local = getLocalClassStudents().filter((s) => s.id !== docId);
  saveLocalClassStudents(mergeStudentRosters([...local, record]));
  return record;
}

export async function batchUpsertClassStudents(
  items: Array<{
    className: string;
    studentId: string;
    fullName: string;
    orderNumber?: number;
    passwordMode: ClassStudentPasswordMode;
    customPassword?: string;
    joinedAt?: string;
  }>
): Promise<ClassStudentRecord[]> {
  if (items.length === 0) return [];
  const actor = getAuthorizedTeacherActor();
  if (!actor) {
    throw new Error(
      'Vui lòng đăng nhập tài khoản Giáo viên hoặc Quản trị viên để nhập danh sách lên Cloud.'
    );
  }

  const firstClass = normalizeClassCode(items[0].className);
  const importCodes = new Set<string>();
  for (const entry of items) {
    const key = normalizeStudentCode(entry.studentId);
    if (!key || normalizeClassCode(entry.className) !== firstClass || importCodes.has(key))
      throw new Error('Danh sách có mã học sinh trùng, thiếu mã hoặc khác lớp. Hãy kiểm tra lại.');
    importCodes.add(key);
  }
  if(items.length>350)throw Error('Tối đa 350 học sinh mỗi đợt.');
  const existingSnap=await getDocsFromServer(query(collection(db,'classStudents'),where('status','==','active'),where('className','==',firstClass)));
  const usedOrders=new Set<number>();
  existingSnap.forEach(d=>{
    if(importCodes.has(normalizeStudentCode(d.data().studentId))||items.some(x=>buildStudentDocId(firstClass,x.studentId)===d.id))
      throw Error('Có mã đã tồn tại trên máy chủ. Hãy tải lại danh sách để đối chiếu.');
    if(d.data().orderNumber)usedOrders.add(d.data().orderNumber);
  });
  for(const x of items){
    if(!x.fullName.trim()||x.fullName.trim().length>100)throw Error('Kiểm tra họ tên.');
    if(x.orderNumber!==undefined){
      if(usedOrders.has(x.orderNumber))throw Error('STT '+x.orderNumber+' đã được dùng. Hãy kiểm tra lại.');
      usedOrders.add(x.orderNumber);
    }
  }
  const savedRecords: ClassStudentRecord[] = [];
  const chunkSize = 350;
  for (let start = 0; start < items.length; start += chunkSize) {
    const chunk = items.slice(start, start + chunkSize);
    const batch = writeBatch(db);

    for (const input of chunk) {
      const normClass = normalizeClassCode(input.className);
      const normSid = normalizeStudentCode(input.studentId);
      const cleanName = input.fullName.trim().slice(0, 100);
      if (!normClass || !normSid || !cleanName) continue;

      const rawPassword =
        input.passwordMode === 'studentId'
          ? normSid
          : input.passwordMode === 'custom'
            ? (input.customPassword || DEFAULT_STUDENT_PASSWORD).trim()
            : DEFAULT_STUDENT_PASSWORD;
      const docId = buildStudentDocId(normClass, normSid);
      const passwordHash = hashStudentPassword(rawPassword);
      const joinedAt = (input.joinedAt || new Date().toISOString()).slice(0, 60);
      const orderNumber =
        typeof input.orderNumber === 'number' && Number.isFinite(input.orderNumber)
          ? Math.max(0, Math.min(500, Math.round(input.orderNumber)))
          : undefined;
      const ref = doc(db, 'classStudents', docId);
        batch.set(ref, {
          id: docId,
          className: normClass,
          studentId: normSid,
          fullName: cleanName,
          ...(orderNumber !== undefined ? { orderNumber } : {}),
          passwordHash,
          passwordMode: input.passwordMode,
          passwordChangedByStudent: false,
          joinedAt,
          ownerId: actor.uid,
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

      savedRecords.push({
        id: docId,
        className: normClass,
        studentId: normSid,
        fullName: cleanName,
        orderNumber,
        passwordHash,
        passwordMode: input.passwordMode,
        passwordChangedByStudent: false,
        localPasswordPreview: rawPassword,
        joinedAt,
        ownerId: actor.uid,
      });
    }

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `classStudents/${firstClass}`);
      throw error;
    }
  }

  const savedIds = new Set(savedRecords.map((r) => r.id));
  const local = getLocalClassStudents().filter((s) => !savedIds.has(s.id));
  saveLocalClassStudents(mergeStudentRosters([...local, ...savedRecords]));
  return savedRecords;
}

export async function removeClassStudent(docId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(docId);
  const actor = getAuthorizedTeacherActor();
  if (!actor) {
    throw new Error('Vui lòng đăng nhập tài khoản Giáo viên hoặc Quản trị viên để xóa học sinh.');
  }

  const path = `classStudents/${safeId}`;
  const ref = doc(db, 'classStudents', safeId);
  try {
    if (actor.authKind === 'teacher_account') {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists() && existingSnap.data().ownerId !== actor.uid) {
        await updateDoc(ref, { ownerId: actor.uid, updatedAt: serverTimestamp() });
      }
    }
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  const nextLocal = getLocalClassStudents().filter((s) => s.id !== safeId);
  saveLocalClassStudents(nextLocal);
}

export function getDisplayDefaultPassword(student: ClassStudentRecord): string {
  if (student.passwordChangedByStudent) return '(HS đã tự đổi MK)';
  if (student.passwordMode === '123456') return DEFAULT_STUDENT_PASSWORD;
  if (student.passwordMode === 'studentId') return student.studentId;
  return student.localPasswordPreview || '(Tùy chỉnh)';
}

export type StudentCodeLoginResult =
  | {
      ok: true;
      matchedStudent: ClassStudentRecord;
      studentInfo: StudentInfo;
    }
  | {
      ok: false;
      error: string;
      notFound?: boolean;
      wrongPassword?: boolean;
      multipleMatches?: ClassStudentRecord[];
    };

export function verifyStudentLoginByCode(params: {
  studentCode: string;
  className?: string;
  password: string;
  roster: ClassStudentRecord[];
}): StudentCodeLoginResult {
  const normCode = normalizeStudentCode(params.studentCode);
  const normClass = params.className ? normalizeClassCode(params.className) : '';
  const passwordClean = params.password.trim();

  if (!normCode) {
    return { ok: false, error: 'Vui lòng nhập Mã số học sinh (ví dụ: 9A1_01).' };
  }
  if (!passwordClean) {
    return {
      ok: false,
      error: 'Vui lòng nhập mật khẩu (mặc định do giáo viên cấp hoặc mật khẩu đã đổi).',
    };
  }

  let matches = params.roster.filter(
    (s) => normalizeStudentCode(s.studentId) === normCode
  );
  if (normClass) {
    const classMatches = matches.filter(
      (s) => normalizeClassCode(s.className) === normClass
    );
    if (classMatches.length > 0) {
      matches = classMatches;
    }
  }

  if (matches.length === 0) {
    return {
      ok: false,
      notFound: true,
      error: `Không tìm thấy mã số học sinh "${normCode}" trong danh sách lớp. Nếu bạn là học sinh tự do hoặc chưa có tên trong danh sách, hãy chọn tab "Học sinh tự do" để khai báo Tên & Lớp (không cần mật khẩu).`,
    };
  }

  if (matches.length > 1) {
    return {
      ok: false,
      multipleMatches: matches,
      error: `Mã số "${normCode}" xuất hiện ở nhiều lớp (${matches
        .map((m) => m.className)
        .join(', ')}). Vui lòng chọn đúng lớp học của bạn.`,
    };
  }

  const matched = matches[0];
  const inputHash = hashStudentPassword(passwordClean);
  if (inputHash !== matched.passwordHash) {
    return {
      ok: false,
      wrongPassword: true,
      error: matched.passwordChangedByStudent
        ? 'Mật khẩu không chính xác. Nếu bạn quên mật khẩu đã đổi, vui lòng liên hệ giáo viên để được cấp lại mật khẩu mặc định.'
        : 'Mật khẩu không chính xác. Hãy kiểm tra lại mật khẩu mặc định giáo viên đã cấp hoặc liên hệ giáo viên để được cấp lại.',
    };
  }

  return {
    ok: true,
    matchedStudent: matched,
    studentInfo: {
      fullName: matched.fullName,
      className: matched.className,
      studentId: matched.studentId,
      studentDocId: matched.id,
      registeredAt: matched.joinedAt || new Date().toISOString(),
      verified: true,
      isGuest: false,
    },
  };
}

export async function changeStudentOwnPassword(params: {
  studentDocId: string;
  currentPassword: string;
  newPassword: string;
}): Promise<ClassStudentRecord> {
  const safeId = sanitizeFirestoreId(params.studentDocId);
  const currentPw = params.currentPassword.trim();
  const nextPw = params.newPassword.trim();

  if (!safeId) {
    throw new Error('Không xác định được hồ sơ học sinh.');
  }
  if (!currentPw) {
    throw new Error('Vui lòng nhập mật khẩu hiện tại.');
  }
  if (nextPw.length < 4 || nextPw.length > 40) {
    throw new Error('Mật khẩu mới phải có từ 4 đến 40 ký tự.');
  }
  if (nextPw === currentPw) {
    throw new Error('Mật khẩu mới cần khác mật khẩu hiện tại.');
  }

  const path = `classStudents/${safeId}`;
  const ref = doc(db, 'classStudents', safeId);
  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap || !snap.exists()) {
    throw new Error('Không tìm thấy tài khoản học sinh trên hệ thống. Vui lòng liên hệ giáo viên.');
  }

  const data = snap.data();
  const existingHash = String(data.passwordHash || '');
  if (hashStudentPassword(currentPw) !== existingHash) {
    throw new Error('Mật khẩu hiện tại không chính xác.');
  }

  const nextHash = hashStudentPassword(nextPw);
  try {
    await updateDoc(ref, {
      passwordHash: nextHash,
      passwordMode: 'custom',
      passwordChangedByStudent: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  const updatedRecord: ClassStudentRecord = {
    id: safeId,
    className: normalizeClassCode(String(data.className || '')),
    studentId: normalizeStudentCode(String(data.studentId || '')),
    fullName: String(data.fullName || ''),
    orderNumber: typeof data.orderNumber === 'number' ? data.orderNumber : undefined,
    passwordHash: nextHash,
    passwordMode: 'custom',
    passwordChangedByStudent: true,
    joinedAt: typeof data.joinedAt === 'string' ? data.joinedAt : new Date().toISOString(),
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
  };

  const local = getLocalClassStudents().filter((s) => s.id !== safeId);
  saveLocalClassStudents(mergeStudentRosters([...local, updatedRecord]));
  return updatedRecord;
}

export async function resetStudentPasswordByTeacher(params: {
  student: ClassStudentRecord;
  passwordMode: ClassStudentPasswordMode;
  customPassword?: string;
}): Promise<ClassStudentRecord> {
  const { student, passwordMode, customPassword } = params;
  if (passwordMode === 'custom' && !(customPassword || '').trim()) {
    throw new Error('Vui lòng nhập mật khẩu mới cần cấp lại cho học sinh.');
  }
  return upsertClassStudent({
    className: student.className,
    studentId: student.studentId,
    fullName: student.fullName,
    orderNumber: student.orderNumber,
    passwordMode,
    customPassword: customPassword?.trim(),
    joinedAt: student.joinedAt,
  });
}

export function verifyStudentLoginAgainstRoster(params: {
  className: string;
  studentIdOrName: string;
  password: string;
  roster: ClassStudentRecord[];
}):
  | {
      ok: true;
      matchedStudent?: ClassStudentRecord;
      studentInfo: StudentInfo;
      hasRosterForClass: boolean;
    }
  | { ok: false; error: string } {
  const normClass = normalizeClassCode(params.className);
  const queryText = params.studentIdOrName.trim();
  const queryUpper = normalizeStudentCode(queryText);
  const queryLower = queryText.toLowerCase();
  const passwordClean = params.password.trim();

  if (!normClass) {
    return { ok: false, error: 'Vui lòng chọn hoặc nhập Lớp học.' };
  }
  if (!queryText) {
    return { ok: false, error: 'Vui lòng chọn học sinh hoặc nhập Họ tên / Mã học sinh.' };
  }
  if (!passwordClean) {
    return { ok: false, error: 'Vui lòng nhập mật khẩu tham gia (mặc định: 123456).' };
  }

  const classRoster = params.roster.filter(
    (s) => normalizeClassCode(s.className) === normClass
  );

  if (classRoster.length === 0) {
    // Class has no imported roster yet -> verify against default student password '123456'
    if (passwordClean !== DEFAULT_STUDENT_PASSWORD) {
      return {
        ok: false,
        error: `Lớp ${normClass} chưa có danh sách riêng, vui lòng nhập mật khẩu mặc định là ${DEFAULT_STUDENT_PASSWORD}.`,
      };
    }
    const generatedId =
      queryUpper && /^[A-Z0-9_-]{2,15}$/.test(queryText.trim())
        ? queryUpper
        : `HS-${Math.floor(1000 + Math.random() * 9000)}`;
    return {
      ok: true,
      hasRosterForClass: false,
      studentInfo: {
        fullName: queryText,
        className: normClass,
        studentId: generatedId,
        registeredAt: new Date().toISOString(),
        verified: true,
      },
    };
  }

  const matched = classRoster.find(
    (s) =>
      normalizeStudentCode(s.studentId) === queryUpper ||
      s.fullName.trim().toLowerCase() === queryLower
  );

  if (!matched) {
    return {
      ok: false,
      error: `Không tìm thấy học sinh "${queryText}" trong danh sách lớp ${normClass}. Vui lòng chọn đúng tên/mã học sinh từ danh sách.`,
    };
  }

  const inputHash = hashStudentPassword(passwordClean);
  if (inputHash !== matched.passwordHash) {
    const hint =
      matched.passwordMode === 'studentId'
        ? 'Mật khẩu mặc định của lớp là Mã học sinh.'
        : 'Vui lòng kiểm tra lại mật khẩu mặc định (thường là 123456) hoặc liên hệ giáo viên.';
    return {
      ok: false,
      error: `Mật khẩu không chính xác. ${hint}`,
    };
  }

  return {
    ok: true,
    matchedStudent: matched,
    hasRosterForClass: true,
    studentInfo: {
      fullName: matched.fullName,
      className: matched.className,
      studentId: matched.studentId,
      studentDocId: matched.id,
      registeredAt: matched.joinedAt || new Date().toISOString(),
      verified: true,
      isGuest: false,
    },
  };
}

export function getCurrentStudentSession(): CurrentStudentSession | null {
  try {
    const raw = localStorage.getItem(CURRENT_STUDENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CurrentStudentSession;
    if (!parsed || !parsed.fullName || !parsed.className) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setCurrentStudentSession(info: StudentInfo): CurrentStudentSession {
  const session: CurrentStudentSession = {
    fullName: info.fullName.trim(),
    className: normalizeClassCode(info.className) || info.className.trim(),
    studentId: info.studentId.trim() || `HS-${Math.floor(1000 + Math.random() * 9000)}`,
    ...(info.studentDocId ? { studentDocId: info.studentDocId } : {}),
    verified: Boolean(info.verified ?? !info.isGuest),
    ...(info.isGuest ? { isGuest: true } : {}),
    loggedInAt: new Date().toISOString(),
    joinedAt: info.registeredAt || new Date().toISOString(),
  };
  try {
    localStorage.setItem(CURRENT_STUDENT_STORAGE_KEY, JSON.stringify(session));
    localStorage.setItem(
      STUDENT_INFO_STORAGE_KEY,
      JSON.stringify({
        fullName: session.fullName,
        className: session.className,
        studentId: session.studentId,
        ...(session.studentDocId ? { studentDocId: session.studentDocId } : {}),
        registeredAt: session.joinedAt,
        verified: session.verified,
        ...(session.isGuest ? { isGuest: true } : {}),
      } satisfies StudentInfo)
    );
  } catch {
    // ignore storage quota
  }
  return session;
}

export function clearCurrentStudentSession(): void {
  try {
    localStorage.removeItem(CURRENT_STUDENT_STORAGE_KEY);
    localStorage.removeItem(STUDENT_INFO_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function getLocalGameScores(): GameScoreRecord[] {
  try {
    const raw = localStorage.getItem(GAME_SCORES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GameScoreRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalGameScore(record: GameScoreRecord): GameScoreRecord[] {
  const current = getLocalGameScores().filter((r) => r.id !== record.id);
  const next = [record, ...current]
    .sort((a, b) => b.score - a.score)
    .slice(0, 200);
  try {
    localStorage.setItem(GAME_SCORES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function saveCloudGameScoresCache(cloudList: GameScoreRecord[]): void {
  try {
    localStorage.setItem(GAME_SCORES_STORAGE_KEY, JSON.stringify(cloudList.slice(0, 200)));
  } catch {
    // ignore
  }
}

export function getPendingExamSubmissions(): ExamSubmission[] {
  try {
    const raw = localStorage.getItem(PENDING_EXAMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ExamSubmission[]) : [];
  } catch {
    return [];
  }
}

export function enqueuePendingExamSubmission(submission: ExamSubmission): void {
  try {
    const next = [
      submission,
      ...getPendingExamSubmissions().filter((s) => s.id !== submission.id),
    ].slice(0, 50);
    localStorage.setItem(PENDING_EXAMS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function removePendingExamSubmission(submissionId: string): void {
  try {
    const next = getPendingExamSubmissions().filter((s) => s.id !== submissionId);
    localStorage.setItem(PENDING_EXAMS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function getPendingGameScores(): GameScoreRecord[] {
  try {
    const raw = localStorage.getItem(PENDING_GAME_SCORES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GameScoreRecord[]) : [];
  } catch {
    return [];
  }
}

export function enqueuePendingGameScore(score: GameScoreRecord): void {
  try {
    const next = [score, ...getPendingGameScores().filter((s) => s.id !== score.id)].slice(0, 50);
    localStorage.setItem(PENDING_GAME_SCORES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function removePendingGameScore(scoreId: string): void {
  try {
    const next = getPendingGameScores().filter((s) => s.id !== scoreId);
    localStorage.setItem(PENDING_GAME_SCORES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function mergeGameScores(
  pendingOrLocalList: GameScoreRecord[],
  cloudList: GameScoreRecord[]
): GameScoreRecord[] {
  const map = new Map<string, GameScoreRecord>();
  [...cloudList, ...pendingOrLocalList].forEach((item) => {
    if (!item) return;
    const key =
      item.id ||
      `${item.playerName}_${item.className || ''}_${item.score}_${item.playedAt || ''}`;
    if (!map.has(key)) {
      map.set(key, item);
    }
  });
  return Array.from(map.values()).sort((a, b) => b.score - a.score);
}

export interface ConsolidatedStudentReportRow {
  key: string;
  studentName: string;
  studentId: string;
  className: string;
  latestExamScore: number | null;
  latestExamMaxScore: number;
  latestExamTitle: string;
  latestExamCorrectWrong: string;
  examCount: number;
  bestArenaScore: number | null;
  bestArenaAccuracy: number | null;
  bestArenaStreak: number | null;
  bestArenaMode: string;
  joinedAt: string;
}

export function buildConsolidatedStudentReport(params: {
  roster: ClassStudentRecord[];
  submissions: ExamSubmission[];
  gameScores: GameScoreRecord[];
  classFilter?: string;
  allowedClasses?: Set<string> | null;
  searchQuery?: string;
}): ConsolidatedStudentReportRow[] {
  const { roster, submissions, gameScores, classFilter = 'all', allowedClasses, searchQuery = '' } =
    params;

  const map = new Map<string, ConsolidatedStudentReportRow>();
  const rosterKeyByClassAndName = new Map<string, string>();

  const normalizeNameKey = (name: string) =>
    name.trim().toLowerCase().replace(/\s+/g, ' ');

  const isAutoGeneratedStudentId = (cleanSid: string) =>
    !cleanSid || cleanSid.startsWith('HS-') || cleanSid.startsWith('TD-');

  const makeKey = (cls: string, sid: string, name: string) => {
    const c = normalizeClassCode(cls) || 'KHAC';
    const cleanSid = normalizeStudentCode(sid);
    const cleanName = normalizeNameKey(name);
    // Group primarily by class + studentId when studentId is meaningful, fallback to name
    return !isAutoGeneratedStudentId(cleanSid) ? `${c}::${cleanSid}` : `${c}::${cleanName}`;
  };

  const upsertRow = (
    clsRaw: string,
    sidRaw: string,
    nameRaw: string,
    joinedAtCandidate?: string
  ): ConsolidatedStudentReportRow | null => {
    const cls = normalizeClassCode(clsRaw) || clsRaw.trim().toUpperCase();
    if (!cls) return null;
    if (allowedClasses && !allowedClasses.has(cls)) return null;
    if (classFilter !== 'all' && cls !== normalizeClassCode(classFilter)) return null;

    const key = makeKey(cls, sidRaw, nameRaw);
    let existing = map.get(key);
    if (!existing) {
      const altNameKey = `${cls}::${normalizeNameKey(nameRaw)}`;
      const mappedRosterKey = rosterKeyByClassAndName.get(altNameKey);
      if (mappedRosterKey && map.has(mappedRosterKey)) {
        existing = map.get(mappedRosterKey);
      } else if (map.has(altNameKey)) {
        existing = map.get(altNameKey);
      }
    }

    if (!existing) {
      existing = {
        key,
        studentName: nameRaw.trim() || 'Học sinh',
        studentId: sidRaw.trim() || '—',
        className: cls,
        latestExamScore: null,
        latestExamMaxScore: 10,
        latestExamTitle: '—',
        latestExamCorrectWrong: '—',
        examCount: 0,
        bestArenaScore: null,
        bestArenaAccuracy: null,
        bestArenaStreak: null,
        bestArenaMode: '—',
        joinedAt: joinedAtCandidate || '',
      };
      map.set(key, existing);
    } else if (joinedAtCandidate) {
      if (!existing.joinedAt || joinedAtCandidate < existing.joinedAt) {
        existing.joinedAt = joinedAtCandidate;
      }
    }
    return existing;
  };

  // 1. Seed from class roster first (so every registered student appears even before taking a test)
  roster.forEach((stu) => {
    const row = upsertRow(stu.className, stu.studentId, stu.fullName, stu.joinedAt);
    if (row) {
      const altNameKey = `${row.className}::${normalizeNameKey(stu.fullName)}`;
      if (!rosterKeyByClassAndName.has(altNameKey)) {
        rosterKeyByClassAndName.set(altNameKey, row.key);
      }
    }
  });

  // 2. Fold in exam submissions (sorted newest-first)
  const sortedSubs = [...submissions].sort((a, b) => {
    const ta = Date.parse(String(a.submittedAt || '')) || 0;
    const tb = Date.parse(String(b.submittedAt || '')) || 0;
    if (tb !== ta) return tb - ta;
    return String(b.submittedAt || '').localeCompare(String(a.submittedAt || ''));
  });
  sortedSubs.forEach((sub) => {
    const row = upsertRow(
      sub.studentClass,
      sub.studentId,
      sub.studentName,
      sub.submittedAt
    );
    if (!row) return;
    row.examCount += 1;
    if (row.latestExamScore === null) {
      row.latestExamScore = Number(sub.totalScore.toFixed(2));
      row.latestExamMaxScore = sub.maxScore || 10;
      row.latestExamTitle = sub.examTitle || 'Bài kiểm tra';
      if (typeof sub.correctCount === 'number' || typeof sub.wrongCount === 'number') {
        row.latestExamCorrectWrong = `${sub.correctCount ?? 0}Đ / ${sub.wrongCount ?? 0}S`;
      } else {
        row.latestExamCorrectWrong = `${sub.totalScore.toFixed(1)}đ`;
      }
    }
  });

  // 3. Fold in Math Arena scores
  gameScores.forEach((gs) => {
    const row = upsertRow(
      gs.className || '',
      gs.studentId || '',
      gs.playerName,
      gs.playedAt
    );
    if (!row) return;
    if (row.bestArenaScore === null || gs.score > row.bestArenaScore) {
      row.bestArenaScore = gs.score;
      row.bestArenaAccuracy = gs.accuracy;
      row.bestArenaStreak = gs.maxCombo;
      row.bestArenaMode = gs.modeLabel || 'Đấu trường Toán 9';
    }
  });

  const q = searchQuery.trim().toLowerCase();
  const rows = Array.from(map.values()).filter((r) => {
    if (!q) return true;
    return (
      r.studentName.toLowerCase().includes(q) ||
      r.studentId.toLowerCase().includes(q) ||
      r.className.toLowerCase().includes(q)
    );
  });

  rows.sort((a, b) => {
    const clsCmp = a.className.localeCompare(b.className, 'vi');
    if (clsCmp !== 0) return clsCmp;
    return a.studentName.localeCompare(b.studentName, 'vi');
  });

  return rows;
}

function formatDateVi(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function exportConsolidatedReportToExcel(params: {
  rows: ConsolidatedStudentReportRow[];
  classLabel: string;
  teacherName?: string;
}): void {
  excel712(XLSX=>{
  const { rows, classLabel, teacherName } = params;
  const headerRows: (string | number)[][] = [
    ['BẢNG TỔNG HỢP KẾT QUẢ HỌC TẬP & ĐẤU TRƯỜNG TOÁN 9'],
    [`Phạm vi: ${classLabel} | Giáo viên: ${teacherName || 'Hệ thống Toán 9'} | Ngày xuất: ${new Date().toLocaleString('vi-VN')}`],
    [],
    [
      'STT',
      'Mã HS / SBD',
      'Họ tên học sinh',
      'Lớp',
      'Điểm kiểm tra gần nhất',
      'Chi tiết Đúng/Sai',
      'Số lượt thi',
      'Điểm cao nhất Đấu trường',
      'Độ chính xác (%)',
      'Chuỗi thắng (Streak)',
      'Ngày tham gia',
    ],
  ];

  const dataRows = rows.map((r, idx) => [
    idx + 1,
    r.studentId,
    r.studentName,
    r.className,
    r.latestExamScore !== null ? Number(r.latestExamScore.toFixed(2)) : 'Chưa thi',
    r.latestExamCorrectWrong,
    r.examCount,
    r.bestArenaScore !== null ? r.bestArenaScore : 'Chưa chơi',
    r.bestArenaAccuracy !== null ? `${r.bestArenaAccuracy}%` : '—',
    r.bestArenaStreak !== null ? `x${r.bestArenaStreak}` : '—',
    formatDateVi(r.joinedAt),
  ]);

  const sheet = XLSX.utils.aoa_to_sheet([...headerRows, ...dataRows]);
  sheet['!cols'] = [
    { wch: 6 },
    { wch: 14 },
    { wch: 26 },
    { wch: 10 },
    { wch: 22 },
    { wch: 16 },
    { wch: 12 },
    { wch: 24 },
    { wch: 16 },
    { wch: 18 },
    { wch: 15 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, 'BangDiemTongHop');
  const out = XLSX.write(wb, { bookType: 'xls', type: 'array' });
  const blob = new Blob([out], { type: 'application/vnd.ms-excel' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Bang_diem_Toan9_${normalizeClassCode(classLabel) || 'TongHop'}_${new Date()
    .toISOString()
    .slice(0, 10)}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  });
}

export function exportConsolidatedReportToCSV(params: {
  rows: ConsolidatedStudentReportRow[];
  classLabel: string;
}): void {
  const { rows, classLabel } = params;
  const headers = [
    'STT',
    'Mã HS / SBD',
    'Họ tên học sinh',
    'Lớp',
    'Điểm kiểm tra gần nhất',
    'Số câu Đúng/Sai',
    'Số lượt thi',
    'Điểm cao nhất Đấu trường',
    'Độ chính xác (%)',
    'Chuỗi thắng',
    'Ngày tham gia',
  ];

  const csvRows = rows.map((r, idx) => [
    idx + 1,
    `"${r.studentId}"`,
    `"${r.studentName}"`,
    `"${r.className}"`,
    r.latestExamScore !== null ? r.latestExamScore.toFixed(2) : '"Chưa thi"',
    `"${r.latestExamCorrectWrong}"`,
    r.examCount,
    r.bestArenaScore !== null ? r.bestArenaScore : '"Chưa chơi"',
    r.bestArenaAccuracy !== null ? `${r.bestArenaAccuracy}%` : '"—"',
    r.bestArenaStreak !== null ? `x${r.bestArenaStreak}` : '"—"',
    `"${formatDateVi(r.joinedAt)}"`,
  ]);

  const content =
    '\uFEFF' + [headers.join(','), ...csvRows.map((row) => row.join(','))].join('\r\n');
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Bang_diem_Toan9_${normalizeClassCode(classLabel) || 'TongHop'}_${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export interface ParsedRosterImportRow {
  orderNumber: number;
  studentId: string;
  fullName: string;
  customPassword?: string;
}

function isRosterHeaderRow(cells: string[]): boolean {
  const joined = cells
    .join(' ')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return (
    (joined.includes('ho') && joined.includes('ten')) ||
    joined.includes('ma hoc sinh') ||
    joined.includes('ma hs') ||
    /^stt\b/.test(joined.trim())
  );
}

function looksLikeStudentCode(token: string): boolean {
  const trimmed = token.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  if (/^\d+$/.test(trimmed) && trimmed.length <= 3) return false;
  return /^[A-Za-z0-9_-]{2,30}$/.test(trimmed);
}

function splitDelimitedLine(line: string): string[] {
  if (line.includes('\t')) {
    return line.split('\t').map((p) => p.trim());
  }
  if (line.includes('|')) {
    return line.split('|').map((p) => p.trim());
  }
  if (line.includes(';')) {
    return line.split(';').map((p) => p.trim());
  }
  if (line.includes(' - ')) {
    return line.split(/\s+-\s+/).map((p) => p.trim());
  }
  if (line.includes(',')) {
    return line.split(',').map((p) => p.trim().replace(/^"|"$/g, ''));
  }
  return [line.trim()];
}

export function parseRosterTextRows(
  rawText: string,
  className: string,
  baseOrderOffset = 0
): ParsedRosterImportRow[] {
  const targetClass = normalizeClassCode(className) || '9A1';
  const lines = rawText.split(/\r?\n/).filter(l=>l.trim());

  const results: ParsedRosterImportRow[] = [];
  let runningOrder = baseOrderOffset;
  let header: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const rawCells = splitDelimitedLine(rawLine).filter((c) => c.length > 0);
    if (rawCells.length === 0) continue;
    if (i <= 3 && isRosterHeaderRow(rawCells)) {
      header = splitDelimitedLine(rawLine).map(c=>c.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim());
      continue;
    }

    runningOrder += 1;
    let orderNum = runningOrder;
    let sid = '';
    let name = '';
    let customPw: string | undefined;

    const columns = splitDelimitedLine(rawLine);
    const idCol = header.findIndex(x=>/^ma (hs|hoc sinh)$/.test(x));
    const nameCol = header.findIndex(x=>/^ho (va )?ten/.test(x));
    if (idCol >= 0 && nameCol >= 0) {
      sid = normalizeStudentCode(columns[idCol] || '');
      name = columns[nameCol] || '';
      const order = columns[header.indexOf('stt')];
      if (order && /^\d+$/.test(order)) orderNum=Number(order);
      customPw = columns[header.findIndex(x=>x.startsWith('mat khau'))] || undefined;
    } else if (rawCells.length >= 4 && /^\d+$/.test(rawCells[0])) {
      orderNum = Number(rawCells[0]);
      sid = normalizeStudentCode(rawCells[1]);
      name = rawCells[2];
      customPw = rawCells[3] || undefined;
    } else if (rawCells.length === 3 && /^\d+$/.test(rawCells[0])) {
      orderNum = Number(rawCells[0]);
      if (looksLikeStudentCode(rawCells[1]) || /^\d+$/.test(rawCells[1])) {
        sid = normalizeStudentCode(rawCells[1]);
        name = rawCells[2];
      } else {
        name = rawCells[1];
        sid = normalizeStudentCode(rawCells[2]);
      }
    } else if (rawCells.length === 3) {
      if (looksLikeStudentCode(rawCells[0])) {
        sid = normalizeStudentCode(rawCells[0]);
        name = rawCells[1];
        customPw = rawCells[2] || undefined;
      } else {
        name = rawCells[0];
        sid = normalizeStudentCode(rawCells[1]);
        customPw = rawCells[2] || undefined;
      }
    } else if (rawCells.length === 2) {
      if (/^\d+$/.test(rawCells[0])) {
        orderNum = Number(rawCells[0]);
        name = rawCells[1];
      } else if (looksLikeStudentCode(rawCells[0])) {
        sid = normalizeStudentCode(rawCells[0]);
        name = rawCells[1];
      } else {
        name = rawCells[0];
        sid = normalizeStudentCode(rawCells[1]);
      }
    } else {
      // Single column: handle optional leading numbering like "1. Nguyễn Văn An" or "1) Nguyễn Văn An"
      const numMatch = rawCells[0].match(/^(\d{1,3})\s*[.)]\s+(.+)$/);
      if (numMatch) {
        orderNum = Number(numMatch[1]);
        name = numMatch[2].trim();
      } else {
        name = rawCells[0];
      }
    }

    name = name.trim().slice(0, 100);
    if (!name) continue;

    if (!sid) {
      sid = `${targetClass}_${String(orderNum).padStart(2, '0')}`;
    }
    // V07.2: preserve duplicate codes so that the teacher can correct them.
    results.push({
      orderNumber: Math.max(1, Math.min(500, Math.round(orderNum))),
      studentId: sid,
      fullName: name,
      ...(customPw ? { customPassword: customPw.trim().slice(0, 40) } : {}),
    });
  }

  return results;
}

export async function readRosterFileToRows(
  file: File,
  className: string,
  baseOrderOffset = 0
): Promise<ParsedRosterImportRow[]> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.csv') || lower.endsWith('.txt')) {
    const text = await file.text();
    return parseRosterTextRows(text, className, baseOrderOffset);
  }

  const buffer = await file.arrayBuffer();
  const XLSX=await import('xlsx');
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];
  const sheet = workbook.Sheets[firstSheetName];
  const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '', raw: false });
  const textLines = aoa
    .map((row) =>
      (Array.isArray(row) ? row : [])
        .map((cell) => String(cell ?? '').trim())
        .join('\t')
    )
    .filter(Boolean)
    .join('\n');

  return parseRosterTextRows(textLines, className, baseOrderOffset);
}

export function downloadClassRosterTemplateExcel(className: string): void {
  excel712(XLSX=>{
  const cls = normalizeClassCode(className) || '9A1';
  const rows: (string | number)[][] = [
    ['STT', 'Mã học sinh', 'Họ và tên', 'Lớp'],
    [1, `${cls}_01`, 'Nguyễn Văn An', cls],
    [2, `${cls}_02`, 'Trần Thị Mai', cls],
    [3, `${cls}_03`, 'Lê Hoàng Long', cls],
    [4, `${cls}_04`, 'Phạm Quỳnh Như', cls],
  ];

  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = [{ wch: 8 }, { wch: 16 }, { wch: 28 }, { wch: 22 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, `Lop_${cls}`);
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Mau_danh_sach_lop_${cls}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  });
}


// V07.4.1: never use the account creation/reset path to correct a roster entry.
export async function correctRoster741(before:ClassStudentRecord,name:string,order?:number){
  const actor=getAuthorizedTeacherActor();
  if(!actor)throw Error('Hãy đăng nhập lại bằng tài khoản giáo viên.');
  const fullName=name.normalize('NFC').trim().replace(/\s+/g,' ');
  if(!fullName||fullName.length>100)throw Error('Họ tên phải có từ 1 đến 100 ký tự.');
  if(order!==undefined&&(!Number.isInteger(order)||order<1||order>500))throw Error('Số thứ tự từ 1 đến 500.');
  const ref=doc(db,'classStudents',before.id);
  await runTransaction(db,async tx=>{
    const snapshot=await tx.get(ref);
    if(!snapshot.exists())throw Error('Học sinh không còn trong danh sách. Hãy tải lại.');
    const cur=snapshot.data();
    if(cur.id!==before.id||cur.className!==before.className||cur.studentId!==before.studentId||
       cur.fullName!==before.fullName||cur.orderNumber!==before.orderNumber||cur.status!=='active')
      throw Error('Thông tin đã thay đổi ở thiết bị khác. Hãy tải lại trước khi sửa.');
    if(actor.authKind==='teacher_account'&&cur.ownerId!==actor.uid)throw Error('Tài khoản này không sở hữu hồ sơ học sinh.');
    tx.update(ref,{fullName,...(order===undefined?{}:{orderNumber:order}),updatedAt:serverTimestamp()});
  });
}

export type Sheet742={title:string;rows:string[][];header:number};
export const labels742=['STT','Mã học sinh','Họ và tên / Họ đệm','Tên riêng','Lớp'];
const aliases742=[
 ['stt','sothutu','tt','sott'],
 ['mahs','mahocsinh','masohocsinh','masohs','mshs','mahsmoet','mahocsinhmoet','mahocsinhsmas','studentid','studentcode','mahsbo','mahocsinhbo'],
 ['hovaten','hoten','hovatenhocsinh','hotenhs','hotenhocsinh','hovatenhs','fullname','tenhocsinh','hovadem','hodem','holot','hovatenlot','ho','hovachudem','hochudem'],
 ['ten','tenrieng','firstname'],
 ['lop','tenlop','malop','lophoc','class','classname']
];
const normal742=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]/g,'');
export function columns742(row:string[]){
 const keys=row.map(normal742);
 const out=aliases742.map(a=>keys.findIndex(x=>a.includes(x)));
 if(out[2]<0&&out[3]>=0){out[2]=out[3];out[3]=-1}
 return out;
}
export async function read742(file:File):Promise<Sheet742[]>{
 if(file.size>8*1024*1024)throw Error('Tệp vượt 8 MB. Hãy tách riêng danh sách lớp.');
 const opt={raw:true,cellText:true,sheetRows:5002};
  const XLSX=await import('xlsx');
 const wb=/\.(csv|txt)$/i.test(file.name)?XLSX.read(await file.text(),{...opt,type:'string'}):XLSX.read(await file.arrayBuffer(),{...opt,type:'array'});
 return wb.SheetNames.map(title=>{
   const sh=wb.Sheets[title];
   if(!sh?.['!ref'])return {title,rows:[],header:0};
   const range=XLSX.utils.decode_range(sh['!fullref']||sh['!ref']);
   if(range.e.r>=5000||range.e.c>=200)throw Error('Trang “'+title+'” quá rộng hoặc dài. Giữ tối đa 5000 dòng, 200 cột.');
   range.s={r:0,c:0};
   const rows=XLSX.utils.sheet_to_json<string[]>(sh,{header:1,defval:'',raw:false,blankrows:true,range})
     .map(row=>row.map(v=>String(v??'').normalize('NFC').trim().replace(/\s+/g,' ')));
   let header=0,best=-1;
   rows.slice(0,60).forEach((row,i)=>{
     const cols=columns742(row),score=cols.filter(x=>x>=0).length+(cols[1]>=0?3:0)+(cols[2]>=0?3:0);
     if(score>best){best=score;header=i}
   });
   return {title,rows,header};
 });
}
export function inspect742(sheet:Sheet742,head:number,c:number[],cls:string,students:ClassStudentRecord[]){
 const old=new Map(students.filter(s=>s.className===cls).map(s=>[normalizeStudentCode(s.studentId),s]));
 const taken=new Set(Array.from(old.values()).map(s=>s.orderNumber));
 const raw=sheet.rows.slice(head+1).map((row,i)=>{
   const [stt,code,a,b,group]=c.map(j=>row[j]||'');
   return {line:i+head+2,stt,code,fullName:[a,b].filter(Boolean).join(' '),group,studentId:code.toUpperCase()};
 }).filter(r=>r.stt||r.code||r.fullName||r.group);
 const ids=new Map<string,number>(),nums=new Map<number,number>();
 const here=(v:string)=>c[4]<0||v.toUpperCase().replace(/\s/g,'')===cls.toUpperCase().replace(/\s/g,'');
 for(const r of raw){
   if(!here(r.group))continue;
   ids.set(r.studentId,(ids.get(r.studentId)||0)+1);
   if(r.stt&&!old.has(r.studentId))nums.set(+r.stt,(nums.get(+r.stt)||0)+1);
 }
 const used=new Set([...taken,...nums.keys()]);
 let next=1;
 return raw.map(r=>{
   const errors:string[]=[];
   const match=old.get(r.studentId);
   if(!here(r.group))errors.push(r.group?'Khác lớp '+cls:'Thiếu lớp');
   if(!/^[a-zA-Z0-9_-]{1,40}$/.test(r.code))errors.push(r.code?'Mã không hợp lệ':'Thiếu mã');
   if(here(r.group)&&r.studentId&&(ids.get(r.studentId)||0)>1)errors.push('Trùng mã trong tệp');
   if(c[3]>=0&&(!sheet.rows[r.line-1][c[2]]||!sheet.rows[r.line-1][c[3]]))errors.push('Thiếu họ đệm hoặc tên');
   if(!r.fullName||r.fullName.length>100||!/[\p{L}]/u.test(r.fullName))errors.push('Kiểm tra họ tên');
   if(match&&match.fullName.trim().replace(/\s+/g,' ').normalize('NFC').toLowerCase()!==r.fullName.toLowerCase())errors.push('Mã đã có, khác tên');
   let orderNumber=match?.orderNumber||Number(r.stt);
   if(!match&&here(r.group)){
     if(r.stt){
       if(!/^\d+$/.test(r.stt)||orderNumber<1||orderNumber>500)errors.push('STT từ 1 đến 500');
       else if(taken.has(orderNumber)||(nums.get(orderNumber)||0)>1)errors.push('Trùng STT');
     }else if(!errors.length){
       while(used.has(next))next++;
       if(next>500)errors.push('Hết STT trống');else orderNumber=next++;
     }
   }
   return {...r,orderNumber,kind:errors.length?'bad':match?'old':'new',reason:errors.join(' · ')||(match?'Đã có · Giữ nguyên':r.stt?'Mới':'Mới · Tự xếp STT')};
 });
}
export function download742(rows:ReturnType<typeof inspect742>,cls:string){
  excel712(XLSX=>{
 const wb=XLSX.utils.book_new();
 const sh=XLSX.utils.aoa_to_sheet([['Dòng gốc','STT','Mã học sinh','Họ và tên','Lớp','Cần sửa'],...rows.filter(x=>x.kind==='bad').map(x=>[x.line,x.stt,x.code,x.fullName,x.group||cls,x.reason])]);
 sh['!cols']=[12,9,20,32,14,56].map(wch=>({wch}));
 XLSX.utils.book_append_sheet(wb,sh,'Can sua');
 XLSX.writeFile(wb,'Can_sua_'+cls+'.xlsx');
  });
}
