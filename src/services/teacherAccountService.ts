import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  TeacherAccountRecord,
  TeacherAccountSession,
  TeacherPasswordMode,
  UserRole,
} from '../types/math';
import { hashStudentPassword, sanitizeFirestoreId } from './classroomService';

export const DEFAULT_TEACHER_PASSWORD = '123456';
export const TEACHER_SESSION_STORAGE_KEY = 'toan9_teacher_session_v1';

export interface ActiveCloudActor {
  uid: string;
  displayName: string;
  username?: string;
  email?: string;
  role: UserRole;
  authKind: 'google_admin' | 'google_user' | 'teacher_account';
}

let currentCloudActor: ActiveCloudActor | null = null;

export function setActiveCloudActor(actor: ActiveCloudActor | null): void {
  currentCloudActor = actor;
}

export function getActiveCloudActor(): ActiveCloudActor | null {
  if (currentCloudActor) return currentCloudActor;
  const fbUser = auth.currentUser;
  if (fbUser && fbUser.emailVerified) {
    return {
      uid: fbUser.uid,
      displayName: fbUser.displayName || fbUser.email || 'Giáo viên',
      email: fbUser.email || undefined,
      role: 'student',
      authKind: 'google_user',
    };
  }
  return null;
}

export function getAuthorizedTeacherActor(): ActiveCloudActor | null {
  const actor = getActiveCloudActor();
  if (!actor) return null;
  if (actor.role === 'admin' || actor.role === 'teacher') {
    return actor;
  }
  return null;
}

export function normalizeTeacherUsername(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 40);
}

export function buildTeacherAccountId(username: string): string {
  const norm = normalizeTeacherUsername(username);
  if (!norm) return '';
  return sanitizeFirestoreId(`tch__${norm}`);
}

export function hashTeacherPassword(rawPassword: string): string {
  return hashStudentPassword(rawPassword);
}

function toMillis(val: unknown): number {
  if (!val) return 0;
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  if (
    typeof val === 'object' &&
    val !== null &&
    'toMillis' in val &&
    typeof (val as { toMillis: unknown }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export function mapTeacherAccountDoc(
  id: string,
  data: Record<string, unknown>
): TeacherAccountRecord {
  const rawMode = String(data.passwordMode || '123456');
  const passwordMode: TeacherPasswordMode =
    rawMode === 'username' || rawMode === 'custom' ? rawMode : '123456';
  const rawStatus = String(data.status || 'active');
  const status: 'active' | 'disabled' = rawStatus === 'disabled' ? 'disabled' : 'active';

  return {
    id,
    username: normalizeTeacherUsername(String(data.username || '')),
    displayName: String(data.displayName || 'Giáo viên Toán 9'),
    schoolName: typeof data.schoolName === 'string' ? data.schoolName : '',
    department: typeof data.department === 'string' ? data.department : '',
    workplaceAddress: typeof data.workplaceAddress === 'string' ? data.workplaceAddress : '',
    managedClasses: Array.isArray(data.managedClasses)
      ? data.managedClasses.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
      : [],
    passwordHash: String(data.passwordHash || ''),
    passwordMode,
    passwordChangedByTeacher: Boolean(data.passwordChangedByTeacher),
    status,
    createdBy: String(data.createdBy || ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export function getStoredTeacherSession(): TeacherAccountSession | null {
  try {
    const raw = localStorage.getItem(TEACHER_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TeacherAccountSession>;
    if (!parsed || typeof parsed.id !== 'string' || typeof parsed.username !== 'string') {
      return null;
    }
    const cleanId = parsed.id.trim();
    const cleanUsername = normalizeTeacherUsername(parsed.username);
    if (!cleanId || !cleanUsername) return null;
    return {
      id: cleanId,
      username: cleanUsername,
      displayName: String(parsed.displayName || cleanUsername),
      schoolName: typeof parsed.schoolName === 'string' ? parsed.schoolName : '',
      department: typeof parsed.department === 'string' ? parsed.department : '',
      workplaceAddress: typeof parsed.workplaceAddress === 'string' ? parsed.workplaceAddress : '',
      managedClasses: Array.isArray(parsed.managedClasses)
        ? parsed.managedClasses.filter((c): c is string => typeof c === 'string')
        : [],
      loggedInAt: typeof parsed.loggedInAt === 'string' ? parsed.loggedInAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveStoredTeacherSession(session: TeacherAccountSession): void {
  try {
    // Store only non-sensitive display/session identifiers (never passwords or password hashes)
    const clean: TeacherAccountSession = {
      id: session.id,
      username: session.username,
      displayName: session.displayName,
      schoolName: session.schoolName || '',
      department: session.department || '',
      workplaceAddress: session.workplaceAddress || '',
      managedClasses: session.managedClasses || [],
      loggedInAt: session.loggedInAt,
    };
    localStorage.setItem(TEACHER_SESSION_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage errors
  }
}

export function clearStoredTeacherSession(): void {
  try {
    localStorage.removeItem(TEACHER_SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function getDisplayTeacherPasswordHint(account: TeacherAccountRecord): string {
  if (account.passwordChangedByTeacher) return '(GV đã tự đổi MK)';
  if (account.passwordMode === '123456') return DEFAULT_TEACHER_PASSWORD;
  if (account.passwordMode === 'username') return account.username;
  return account.localPasswordPreview || '(Tùy chỉnh)';
}

export async function fetchTeacherAccountByUsername(
  usernameInput: string
): Promise<TeacherAccountRecord | null> {
  const norm = normalizeTeacherUsername(usernameInput);
  if (!norm || norm.length < 3) return null;
  const docId = buildTeacherAccountId(norm);
  const path = `teacherAccounts/${docId}`;
  try {
    const snap = await getDoc(doc(db, 'teacherAccounts', docId));
    if (snap.exists()) {
      return mapTeacherAccountDoc(snap.id, snap.data() as Record<string, unknown>);
    }
    return null;
  } catch (err) {
    console.warn('fetchTeacherAccountByUsername warning:', path, err);
    return null;
  }
}

export async function fetchAllTeacherAccounts(): Promise<TeacherAccountRecord[]> {
  const path = 'teacherAccounts';
  try {
    const snap = await getDocs(query(collection(db, 'teacherAccounts'), limit(200)));
    const list = snap.docs.map((d) =>
      mapTeacherAccountDoc(d.id, d.data() as Record<string, unknown>)
    );
    list.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function verifyTeacherAccountLogin(
  usernameInput: string,
  passwordInput: string
): Promise<{ ok: boolean; account?: TeacherAccountRecord; error?: string }> {
  const norm = normalizeTeacherUsername(usernameInput);
  const cleanPw = String(passwordInput || '').trim();
  if (!norm || norm.length < 3) {
    return {
      ok: false,
      error: 'Tên đăng nhập giáo viên phải có ít nhất 3 ký tự (chữ không dấu, số, _ hoặc -).',
    };
  }
  if (!cleanPw) {
    return { ok: false, error: 'Vui lòng nhập mật khẩu giáo viên.' };
  }

  const matched = await fetchTeacherAccountByUsername(norm);
  if (!matched) {
    return {
      ok: false,
      error: `Không tìm thấy tài khoản giáo viên "${norm}". Vui lòng kiểm tra lại tên đăng nhập hoặc liên hệ Admin.`,
    };
  }

  if (matched.status !== 'active') {
    return {
      ok: false,
      error: 'Tài khoản giáo viên này hiện đang bị tạm khóa. Vui lòng liên hệ Quản trị viên (Admin).',
    };
  }

  const inputHash = hashTeacherPassword(cleanPw);
  if (inputHash !== matched.passwordHash) {
    return {
      ok: false,
      error: 'Mật khẩu không đúng. Nếu quên mật khẩu, vui lòng liên hệ Admin để được cấp lại.',
    };
  }

  return { ok: true, account: matched };
}

export async function changeTeacherOwnPassword(params: {
  teacherId: string;
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  const safeId = sanitizeFirestoreId(params.teacherId);
  const currentPw = String(params.currentPassword || '').trim();
  const nextPw = String(params.newPassword || '').trim();

  if (!safeId) {
    throw new Error('Không xác định được tài khoản giáo viên hiện tại.');
  }
  if (!currentPw) {
    throw new Error('Vui lòng nhập mật khẩu hiện tại.');
  }
  if (nextPw.length < 4 || nextPw.length > 64) {
    throw new Error('Mật khẩu mới phải từ 4 đến 64 ký tự.');
  }
  if (nextPw === currentPw) {
    throw new Error('Mật khẩu mới phải khác mật khẩu hiện tại.');
  }

  const path = `teacherAccounts/${safeId}`;
  const ref = doc(db, 'teacherAccounts', safeId);
  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap || !snap.exists()) {
    throw new Error('Tài khoản giáo viên không còn tồn tại trên hệ thống.');
  }

  const currentAccount = mapTeacherAccountDoc(snap.id, snap.data() as Record<string, unknown>);
  if (currentAccount.status !== 'active') {
    throw new Error('Tài khoản giáo viên hiện đang bị tạm khóa.');
  }

  if (hashTeacherPassword(currentPw) !== currentAccount.passwordHash) {
    throw new Error('Mật khẩu hiện tại không chính xác.');
  }

  try {
    await updateDoc(ref, {
      passwordHash: hashTeacherPassword(nextPw),
      passwordMode: 'custom',
      passwordChangedByTeacher: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeTeacherAccount(
  teacherId: string,
  onUpdate: (account: TeacherAccountRecord | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const safeId = sanitizeFirestoreId(teacherId);
  if (!safeId) {
    onUpdate(null);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'teacherAccounts', safeId),
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      onUpdate(mapTeacherAccountDoc(snap.id, snap.data() as Record<string, unknown>));
    },
    (err) => {
      onError?.(err);
    }
  );
}
