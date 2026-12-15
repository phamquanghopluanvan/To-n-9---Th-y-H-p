import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  Timestamp,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  ClassroomRecord,
  ClassStudentRecord,
  ExamSubmission,
  GameScoreRecord,
  StudentInfo,
  TeacherAccountRecord,
  TeacherAccountSession,
  TeacherPasswordMode,
  UserRole,
} from '../types/math';
import {
  DEFAULT_SYSTEM_BRANDING,
  SYSTEM_BRAND_NAME,
  TeacherBranding,
} from '../utils/branding';
import {
  enqueuePendingExamSubmission,
  enqueuePendingGameScore,
  fetchClassroomsFromCloud,
  fetchClassStudentsFromCloud,
  getLocalClassrooms,
  getLocalClassStudents,
  getLocalGameScores,
  getPendingExamSubmissions,
  getPendingGameScores,
  mergeClassroomLists,
  mergeGameScores,
  mergeStudentRosters,
  removePendingExamSubmission,
  removePendingGameScore,
  saveCloudGameScoresCache,
  saveLocalClassrooms,
  saveLocalClassStudents,
  saveLocalGameScore,
  subscribeClassrooms,
  subscribeClassStudents,
} from '../services/classroomService';
import {
  buildTeacherAccountId,
  changeTeacherOwnPassword,
  clearStoredTeacherSession,
  DEFAULT_TEACHER_PASSWORD,
  fetchAllTeacherAccounts,
  getStoredTeacherSession,
  hashTeacherPassword,
  mapTeacherAccountDoc,
  normalizeTeacherUsername,
  saveStoredTeacherSession,
  setActiveCloudActor,
  subscribeTeacherAccount,
  verifyTeacherAccountLogin,
} from '../services/teacherAccountService';

export const ADMIN_EMAIL = 'phamquanghopluanvan@gmail.com';

export function emailToInviteId(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .slice(0, 128);
}

export function normalizeClassName(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 30);
}

export function parseClassList(raw: string | string[]): string[] {
  const arr = Array.isArray(raw) ? raw : raw.split(/[,;\n]+/);
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of arr) {
    const norm = normalizeClassName(String(item || ''));
    if (norm && !seen.has(norm)) {
      seen.add(norm);
      result.push(norm);
      if (result.length >= 20) break;
    }
  }
  return result;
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

export interface CloudGameScore extends GameScoreRecord {}

export interface CloudExamRecord {
  id: string;
  ownerId: string;
  studentName: string;
  studentClass: string;
  studentId: string;
  examCode: string;
  examTitle: string;
  chapterFilterName: string;
  submittedAt: string;
  durationSeconds: number;
  maxScore: number;
  totalScore: number;
  mcqScore: number;
  tfScore: number;
  shortScore: number;
  essayScore: number;
  violationCount: number;
  correctCount?: number;
  wrongCount?: number;
  status: 'completed' | 'locked';
  teacherIds?: string[];
  teacherName?: string;
  schoolName?: string;
  department?: string;
  teacherAddress?: string;
}

export interface ManagedUserRecord {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  studentClass?: string;
  studentCode?: string;
  role: UserRole;
  managedClasses: string[];
  schoolName?: string;
  department?: string;
  address?: string;
  updatedAtMs?: number;
}

export interface TeacherInviteRecord {
  id: string;
  email: string;
  displayName?: string;
  schoolName?: string;
  department?: string;
  address?: string;
  managedClasses: string[];
  invitedBy: string;
  updatedAtMs?: number;
}

export interface PublicTeacherBrandingRecord {
  uid: string;
  displayName: string;
  schoolName: string;
  department: string;
  workplaceAddress: string;
  managedClasses: string[];
  role: 'admin' | 'teacher';
  updatedAtMs?: number;
}

export interface TeacherProfileInput {
  displayName: string;
  schoolName?: string;
  department?: string;
  address?: string;
}

interface AuthContextValue {
  user: User | null;
  teacherSession: TeacherAccountSession | null;
  activeTeacherId: string | null;
  loading: boolean;
  roleLoading: boolean;
  userRole: UserRole;
  managedClasses: string[];
  classrooms: ClassroomRecord[];
  classStudents: ClassStudentRecord[];
  cloudSyncStatus: { classroomsSynced: boolean; studentsSynced: boolean };
  refreshClassroomsAndStudents: () => Promise<void>;
  myTeacherProfile: TeacherBranding | null;
  teacherBrandings: PublicTeacherBrandingRecord[];
  isAdmin: boolean;
  isTeacher: boolean;
  canAccessTeacherTools: boolean;
  authError: string | null;
  isLoginModalOpen: boolean;
  openLoginModal: (initialMode?: 'teacher' | 'google') => void;
  closeLoginModal: () => void;
  loginModalInitialMode: 'teacher' | 'google';
  signInWithGoogle: () => Promise<void>;
  signInTeacher: (username: string, password: string) => Promise<TeacherAccountSession>;
  signOutUser: () => Promise<void>;
  changeMyTeacherPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  syncStudentProfile: (info: StudentInfo) => Promise<void>;
  saveSubmissionToCloud: (submission: ExamSubmission) => Promise<void>;
  fetchCloudSubmissions: () => Promise<CloudExamRecord[]>;
  subscribeCloudSubmissions: (
    onUpdate: (records: CloudExamRecord[]) => void,
    onError?: (err: unknown) => void
  ) => () => void;
  deleteCloudSubmission: (submissionId: string) => Promise<void>;
  updateMyManagedClasses: (classes: string[]) => Promise<void>;
  updateMyTeacherProfile: (profile: TeacherProfileInput) => Promise<void>;
  getActiveBranding: (studentClass?: string) => TeacherBranding;
  resolveBrandingForClass: (studentClass?: string) => TeacherBranding;
  fetchAdminDirectory: () => Promise<{
    users: ManagedUserRecord[];
    invites: TeacherInviteRecord[];
    teacherAccounts: TeacherAccountRecord[];
  }>;
  createTeacherAccountByAdmin: (params: {
    username: string;
    displayName: string;
    passwordMode: TeacherPasswordMode;
    customPassword?: string;
    schoolName?: string;
    department?: string;
    address?: string;
    managedClasses: string[];
  }) => Promise<TeacherAccountRecord>;
  updateTeacherAccountByAdmin: (params: {
    id: string;
    displayName: string;
    schoolName?: string;
    department?: string;
    address?: string;
    managedClasses: string[];
    status?: 'active' | 'disabled';
  }) => Promise<void>;
  resetTeacherPasswordByAdmin: (params: {
    id: string;
    passwordMode: TeacherPasswordMode;
    customPassword?: string;
  }) => Promise<string>;
  deleteTeacherAccountByAdmin: (teacherId: string) => Promise<void>;
  grantTeacherAccess: (params: {
    email: string;
    displayName?: string;
    schoolName?: string;
    department?: string;
    address?: string;
    managedClasses: string[];
  }) => Promise<void>;
  updateTeacherClasses: (params: {
    email: string;
    uid?: string;
    displayName?: string;
    managedClasses: string[];
  }) => Promise<void>;
  updateTeacherProfileByAdmin: (params: {
    email: string;
    uid?: string;
    displayName: string;
    schoolName?: string;
    department?: string;
    address?: string;
    managedClasses?: string[];
  }) => Promise<void>;
  revokeTeacherAccess: (params: { email: string; uid?: string }) => Promise<void>;
  saveGameScoreToCloud: (entry: {
    playerName: string;
    className?: string;
    studentId?: string;
    modeLabel?: string;
    score: number;
    maxCombo: number;
    levelReached: number;
    accuracy: number;
  }) => Promise<void>;
  fetchLeaderboard: () => Promise<CloudGameScore[]>;
  subscribeLeaderboard: (
    onUpdate: (scores: CloudGameScore[]) => void,
    onError?: (err: unknown) => void
  ) => () => void;
  flushPendingCloudSync: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sanitizeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
  return cleaned || `doc_${Date.now()}`;
}

function getStudentSyncClientKey(): string {
  const storageKey = 'toan9_exam_client_key_v1';
  try {
    const existing = localStorage.getItem(storageKey);
    if (existing && existing.length >= 8) return existing.slice(0, 120);
    const created = `stu_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(storageKey, created);
    return created;
  } catch {
    return `stu_${Date.now().toString(36)}_fallback`;
  }
}

function isBootstrappedAdminUser(firebaseUser: User | null): boolean {
  return Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      firebaseUser.email?.trim().toLowerCase() === ADMIN_EMAIL
  );
}

async function syncTeacherBrandingDoc(params: {
  uid: string;
  displayName: string;
  schoolName?: string;
  department?: string;
  address?: string;
  managedClasses: string[];
  role: 'admin' | 'teacher';
}): Promise<void> {
  const safeUid = params.uid.trim();
  if (!safeUid || !/^[a-zA-Z0-9_-]{1,128}$/.test(safeUid)) return;
  const ref = doc(db, 'teacherBrandings', safeUid);
  const path = `teacherBrandings/${safeUid}`;
  const safeDisplayName = (params.displayName || 'Giáo viên Toán 9').trim().slice(0, 100);
  const safeSchoolName = (params.schoolName || '').trim().slice(0, 150);
  const safeDepartment = (params.department || '').trim().slice(0, 100);
  const safeAddress = (params.address || '').trim().slice(0, 200);
  const safeClasses = parseClassList(params.managedClasses);

  try {
    await setDoc(ref, {
      uid: safeUid,
      displayName: safeDisplayName,
      schoolName: safeSchoolName,
      department: safeDepartment,
      workplaceAddress: safeAddress,
      managedClasses: safeClasses,
      role: params.role,
      status: 'active',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

async function syncClassRosterForTeacher(
  teacherUid: string,
  teacherName: string,
  addClasses: string[],
  removeClasses: string[]
): Promise<void> {
  const safeName = (teacherName || 'Giáo viên').slice(0, 80);

  for (const rawCls of addClasses) {
    const classId = normalizeClassName(rawCls);
    if (!classId) continue;
    const ref = doc(db, 'classRosters', classId);
    const path = `classRosters/${classId}`;
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          id: classId,
          className: classId,
          teacherUids: [teacherUid],
          teacherNames: [safeName],
          status: 'active',
          updatedAt: serverTimestamp(),
        });
      } else {
        const data = snap.data();
        const existingUids: string[] = Array.isArray(data.teacherUids)
          ? data.teacherUids.filter((u): u is string => typeof u === 'string')
          : [];
        const existingNames: string[] = Array.isArray(data.teacherNames)
          ? data.teacherNames.filter((n): n is string => typeof n === 'string')
          : [];
        const existingIdx = existingUids.indexOf(teacherUid);
        if (existingIdx === -1 && existingUids.length < 10) {
          const nextUids = [...existingUids, teacherUid].slice(0, 10);
          const nextNames = [...existingNames, safeName].slice(0, 10);
          await updateDoc(ref, {
            className: classId,
            teacherUids: nextUids,
            teacherNames: nextNames,
            status: 'active',
            updatedAt: serverTimestamp(),
          });
        } else if (existingIdx !== -1 && existingNames[existingIdx] !== safeName) {
          const nextNames = existingUids.map((u, i) =>
            u === teacherUid ? safeName : existingNames[i] || 'Giáo viên'
          );
          await updateDoc(ref, {
            className: classId,
            teacherUids: existingUids,
            teacherNames: nextNames,
            status: 'active',
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  for (const rawCls of removeClasses) {
    const classId = normalizeClassName(rawCls);
    if (!classId) continue;
    const ref = doc(db, 'classRosters', classId);
    const path = `classRosters/${classId}`;
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) continue;
      const data = snap.data();
      const existingUids: string[] = Array.isArray(data.teacherUids)
        ? data.teacherUids.filter((u): u is string => typeof u === 'string')
        : [];
      const idx = existingUids.indexOf(teacherUid);
      if (idx === -1) continue;
      const nextUids = existingUids.filter((u) => u !== teacherUid);
      const existingNames: string[] = Array.isArray(data.teacherNames)
        ? data.teacherNames.filter((n): n is string => typeof n === 'string')
        : [];
      const nextNames = existingNames.filter((_, i) => i !== idx);
      await updateDoc(ref, {
        className: classId,
        teacherUids: nextUids,
        teacherNames: nextNames,
        status: 'active',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [teacherSession, setTeacherSession] = useState<TeacherAccountSession | null>(() =>
    getStoredTeacherSession()
  );
  const [loading, setLoading] = useState(true);
  const [roleLoading, setRoleLoading] = useState(true);
  const [userRole, setUserRole] = useState<UserRole>(() =>
    getStoredTeacherSession() ? 'teacher' : 'student'
  );
  const [managedClasses, setManagedClasses] = useState<string[]>(
    () => getStoredTeacherSession()?.managedClasses || []
  );
  const [classrooms, setClassrooms] = useState<ClassroomRecord[]>(() => getLocalClassrooms());
  const [classStudents, setClassStudents] = useState<ClassStudentRecord[]>(() =>
    getLocalClassStudents()
  );
  const [cloudSyncStatus, setCloudSyncStatus] = useState({
    classroomsSynced: false,
    studentsSynced: false,
  });
  const [myTeacherProfile, setMyTeacherProfile] = useState<TeacherBranding | null>(() => {
    const s = getStoredTeacherSession();
    if (!s) return null;
    return {
      uid: s.id,
      displayName: s.displayName,
      schoolName: s.schoolName || '',
      department: s.department || '',
      address: s.workplaceAddress || '',
      isPersonalized: true,
    };
  });
  const [teacherBrandingsMap, setTeacherBrandingsMap] = useState<
    Record<string, PublicTeacherBrandingRecord>
  >({});
  const [classRosterMap, setClassRosterMap] = useState<
    Record<string, { teacherUids: string[]; teacherNames: string[] }>
  >({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginModalInitialMode, setLoginModalInitialMode] = useState<'teacher' | 'google'>('teacher');

  const userDocUnsubRef = useRef<(() => void) | null>(null);
  const inviteDocUnsubRef = useRef<(() => void) | null>(null);
  const teacherSessionRef = useRef<TeacherAccountSession | null>(teacherSession);
  teacherSessionRef.current = teacherSession;
  const activeInviteRef = useRef<{
    hasInvite: boolean;
    classes: string[];
    displayName: string;
    schoolName: string;
    department: string;
    address: string;
  }>({
    hasInvite: false,
    classes: [],
    displayName: '',
    schoolName: '',
    department: '',
    address: '',
  });

  const isBootstrappedGoogleAdmin = Boolean(user && isBootstrappedAdminUser(user));
  const effectiveRole: UserRole = isBootstrappedGoogleAdmin
    ? 'admin'
    : teacherSession
      ? 'teacher'
      : user
        ? userRole
        : 'student';
  const isAdmin = effectiveRole === 'admin';
  const isTeacher = effectiveRole === 'teacher';
  const canAccessTeacherTools = isAdmin || isTeacher;
  const activeTeacherId =
    isAdmin && user ? user.uid : teacherSession ? teacherSession.id : user && isTeacher ? user.uid : null;

  useEffect(() => {
    if (isBootstrappedGoogleAdmin && user) {
      setActiveCloudActor({
        uid: user.uid,
        displayName: myTeacherProfile?.displayName || user.displayName || user.email || 'Admin',
        email: user.email || undefined,
        role: 'admin',
        authKind: 'google_admin',
      });
    } else if (teacherSession) {
      setActiveCloudActor({
        uid: teacherSession.id,
        displayName: teacherSession.displayName || teacherSession.username,
        username: teacherSession.username,
        role: 'teacher',
        authKind: 'teacher_account',
      });
    } else if (user && user.emailVerified) {
      setActiveCloudActor({
        uid: user.uid,
        displayName: myTeacherProfile?.displayName || user.displayName || user.email || 'Người dùng',
        email: user.email || undefined,
        role: userRole,
        authKind: 'google_user',
      });
    } else {
      setActiveCloudActor(null);
    }
  }, [isBootstrappedGoogleAdmin, user, teacherSession, userRole, myTeacherProfile]);

  // Listen to active non-PII teacherBrandings and classRosters so students & guests always resolve class teachers dynamically
  useEffect(() => {
    const brandingsQuery = query(
      collection(db, 'teacherBrandings'),
      where('status', '==', 'active'),
      limit(100)
    );
    const unsubBrandings = onSnapshot(
      brandingsQuery,
      (snap) => {
        const next: Record<string, PublicTeacherBrandingRecord> = {};
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const role = d.role === 'admin' ? 'admin' : 'teacher';
          next[docSnap.id] = {
            uid: docSnap.id,
            displayName: String(d.displayName || 'Giáo viên Toán 9'),
            schoolName: typeof d.schoolName === 'string' ? d.schoolName : '',
            department: typeof d.department === 'string' ? d.department : '',
            workplaceAddress: typeof d.workplaceAddress === 'string' ? d.workplaceAddress : '',
            managedClasses: Array.isArray(d.managedClasses) ? parseClassList(d.managedClasses) : [],
            role,
            updatedAtMs: toMillis(d.updatedAt),
          };
        });
        setTeacherBrandingsMap(next);
      },
      (err) => {
        console.warn('Teacher brandings listener warning:', err);
      }
    );

    const rostersQuery = query(
      collection(db, 'classRosters'),
      where('status', '==', 'active'),
      limit(150)
    );
    const unsubRosters = onSnapshot(
      rostersQuery,
      (snap) => {
        const next: Record<string, { teacherUids: string[]; teacherNames: string[] }> = {};
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const classId = normalizeClassName(String(d.className || docSnap.id));
          if (!classId) return;
          next[classId] = {
            teacherUids: Array.isArray(d.teacherUids)
              ? d.teacherUids.filter((u): u is string => typeof u === 'string')
              : [],
            teacherNames: Array.isArray(d.teacherNames)
              ? d.teacherNames.filter((n): n is string => typeof n === 'string')
              : [],
          };
        });
        setClassRosterMap(next);
      },
      (err) => {
        console.warn('Class rosters listener warning:', err);
      }
    );

    const unsubClassrooms = subscribeClassrooms(
      (nextList) => {
        setClassrooms(nextList);
      },
      (synced) => {
        setCloudSyncStatus((prev) => ({ ...prev, classroomsSynced: synced }));
      }
    );
    const unsubStudents = subscribeClassStudents(
      (nextStudents) => {
        setClassStudents(nextStudents);
      },
      (synced) => {
        setCloudSyncStatus((prev) => ({ ...prev, studentsSynced: synced }));
      }
    );

    return () => {
      unsubBrandings();
      unsubRosters();
      unsubClassrooms();
      unsubStudents();
    };
  }, []);

  const refreshClassroomsAndStudents = useCallback(async () => {
    const [cloudCls, cloudStu] = await Promise.all([
      fetchClassroomsFromCloud(),
      fetchClassStudentsFromCloud(),
    ]);
    const nextCls = saveLocalClassrooms(mergeClassroomLists([], cloudCls));
    const nextStu = mergeStudentRosters(getLocalClassStudents(), cloudStu, true);
    saveLocalClassStudents(nextStu);
    setClassrooms(nextCls);
    setClassStudents(nextStu);
  }, []);

  const ensureUserProfileAndRole = useCallback(async (firebaseUser: User) => {
    const userPath = `users/${firebaseUser.uid}`;
    const userRef = doc(db, 'users', firebaseUser.uid);
    const bootstrappedAdmin = isBootstrappedAdminUser(firebaseUser);
    const emailLower = (firebaseUser.email || '').trim().toLowerCase();

    // Check if there is an admin-issued teacher invite for this verified Google email
    let inviteClasses: string[] = [];
    let inviteDisplayName = '';
    let inviteSchoolName = '';
    let inviteDepartment = '';
    let inviteAddress = '';
    let hasInvite = false;
    if (!bootstrappedAdmin && firebaseUser.emailVerified && emailLower) {
      const inviteId = emailToInviteId(emailLower);
      if (inviteId) {
        try {
          const inviteSnap = await getDoc(doc(db, 'teacherInvites', inviteId));
          if (inviteSnap.exists()) {
            hasInvite = true;
            const invData = inviteSnap.data();
            if (Array.isArray(invData.managedClasses)) {
              inviteClasses = parseClassList(invData.managedClasses);
            }
            if (typeof invData.displayName === 'string') inviteDisplayName = invData.displayName.trim();
            if (typeof invData.schoolName === 'string') inviteSchoolName = invData.schoolName.trim();
            if (typeof invData.department === 'string') inviteDepartment = invData.department.trim();
            if (typeof invData.address === 'string') inviteAddress = invData.address.trim();
          }
        } catch {
          // Non-invited user or unverified token; silently treat as no invite
          hasInvite = false;
        }
      }
    }

    activeInviteRef.current = {
      hasInvite,
      classes: inviteClasses,
      displayName: inviteDisplayName,
      schoolName: inviteSchoolName,
      department: inviteDepartment,
      address: inviteAddress,
    };

    let fallbackRole: UserRole = bootstrappedAdmin ? 'admin' : hasInvite ? 'teacher' : 'student';
    let fallbackClasses: string[] = fallbackRole === 'student' ? [] : inviteClasses;
    let fallbackProfile: TeacherBranding | null =
      fallbackRole === 'teacher' || fallbackRole === 'admin'
        ? {
            uid: firebaseUser.uid,
            displayName: (
              inviteDisplayName ||
              firebaseUser.displayName ||
              'Giáo viên Toán 9'
            ).slice(0, 100),
            schoolName: inviteSchoolName,
            department: inviteDepartment,
            address: inviteAddress,
            isPersonalized: true,
          }
        : null;

    try {
      const snap = await getDoc(userRef);

      if (!snap.exists()) {
        const resolvedRole: UserRole = bootstrappedAdmin
          ? 'admin'
          : hasInvite
            ? 'teacher'
            : 'student';
        const resolvedClasses = resolvedRole === 'student' ? [] : inviteClasses;
        const resolvedDisplayName = (
          inviteDisplayName ||
          firebaseUser.displayName ||
          'Người dùng Toán 9'
        ).slice(0, 100);

        await setDoc(userRef, {
          uid: firebaseUser.uid,
          displayName: resolvedDisplayName,
          email: emailLower.slice(0, 150),
          photoURL: (firebaseUser.photoURL || '').slice(0, 500),
          studentClass: '',
          studentCode: '',
          schoolName: inviteSchoolName.slice(0, 150),
          department: inviteDepartment.slice(0, 100),
          address: inviteAddress.slice(0, 200),
          role: resolvedRole,
          managedClasses: resolvedClasses,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        setUserRole(resolvedRole);
        setManagedClasses(resolvedClasses);

        if (resolvedRole === 'teacher' || resolvedRole === 'admin') {
          setMyTeacherProfile({
            uid: firebaseUser.uid,
            displayName: resolvedDisplayName,
            schoolName: inviteSchoolName,
            department: inviteDepartment,
            address: inviteAddress,
            isPersonalized: true,
          });
          await syncTeacherBrandingDoc({
            uid: firebaseUser.uid,
            displayName: resolvedDisplayName,
            schoolName: inviteSchoolName,
            department: inviteDepartment,
            address: inviteAddress,
            managedClasses: resolvedClasses,
            role: resolvedRole,
          }).catch((e) => console.warn('Initial teacher branding sync warning:', e));

          if (resolvedClasses.length > 0) {
            await syncClassRosterForTeacher(
              firebaseUser.uid,
              resolvedDisplayName,
              resolvedClasses,
              []
            ).catch((e) => console.warn('Initial class roster sync warning:', e));
          }
        } else {
          setMyTeacherProfile(null);
        }
      } else {
        const data = snap.data();
        const existingRole =
          data.role === 'admin' || data.role === 'teacher' || data.role === 'student'
            ? (data.role as UserRole)
            : undefined;
        const existingClasses = Array.isArray(data.managedClasses)
          ? parseClassList(data.managedClasses)
          : [];

        let resolvedRole: UserRole = 'student';
        if (bootstrappedAdmin || existingRole === 'admin') {
          resolvedRole = 'admin';
        } else if (existingRole === 'teacher' || hasInvite) {
          resolvedRole = 'teacher';
        } else {
          resolvedRole = 'student';
        }

        const resolvedClasses =
          resolvedRole === 'student'
            ? []
            : parseClassList([...existingClasses, ...inviteClasses]);

        // Preserve teacher/admin's custom saved displayName instead of overwriting with Google account name
        const savedDisplayName =
          typeof data.displayName === 'string' ? data.displayName.trim() : '';
        const shouldUseSavedName =
          Boolean(savedDisplayName) &&
          savedDisplayName !== 'Người dùng Toán 10' &&
          savedDisplayName !== 'Người dùng Toán 9';
        const resolvedDisplayName = (
          (shouldUseSavedName ? savedDisplayName : '') ||
          inviteDisplayName ||
          firebaseUser.displayName ||
          savedDisplayName ||
          'Người dùng Toán 9'
        ).slice(0, 100);

        const resolvedSchoolName = (
          (typeof data.schoolName === 'string' && data.schoolName.trim()) ||
          inviteSchoolName ||
          ''
        ).slice(0, 150);
        const resolvedDepartment = (
          (typeof data.department === 'string' && data.department.trim()) ||
          inviteDepartment ||
          ''
        ).slice(0, 100);
        const resolvedAddress = (
          (typeof data.address === 'string' && data.address.trim()) ||
          inviteAddress ||
          ''
        ).slice(0, 200);

        fallbackRole = resolvedRole;
        fallbackClasses = resolvedClasses;
        fallbackProfile =
          resolvedRole === 'teacher' || resolvedRole === 'admin'
            ? {
                uid: firebaseUser.uid,
                displayName: resolvedDisplayName,
                schoolName: resolvedSchoolName,
                department: resolvedDepartment,
                address: resolvedAddress,
                isPersonalized: true,
              }
            : null;

        try {
          await updateDoc(userRef, {
            displayName: resolvedDisplayName,
            email: emailLower.slice(0, 150),
            photoURL: (firebaseUser.photoURL || '').slice(0, 500),
            schoolName: resolvedSchoolName,
            department: resolvedDepartment,
            address: resolvedAddress,
            role: resolvedRole,
            managedClasses: resolvedClasses,
            updatedAt: serverTimestamp(),
          });
        } catch (fullUpdateErr) {
          // Fallback to minimal role/class sync if profile field normalization hit a constraint
          if (resolvedRole !== existingRole) {
            await updateDoc(userRef, {
              role: resolvedRole,
              managedClasses: resolvedClasses,
              updatedAt: serverTimestamp(),
            }).catch(() => {
              throw fullUpdateErr;
            });
          } else {
            throw fullUpdateErr;
          }
        }

        setUserRole(resolvedRole);
        setManagedClasses(resolvedClasses);

        if (resolvedRole === 'teacher' || resolvedRole === 'admin') {
          setMyTeacherProfile(fallbackProfile);
          await syncTeacherBrandingDoc({
            uid: firebaseUser.uid,
            displayName: resolvedDisplayName,
            schoolName: resolvedSchoolName,
            department: resolvedDepartment,
            address: resolvedAddress,
            managedClasses: resolvedClasses,
            role: resolvedRole,
          }).catch((e) => console.warn('Teacher branding sync warning:', e));

          if (resolvedClasses.length > 0) {
            await syncClassRosterForTeacher(
              firebaseUser.uid,
              resolvedDisplayName,
              resolvedClasses,
              []
            ).catch((e) => console.warn('Class roster sync warning:', e));
          }
        } else {
          setMyTeacherProfile(null);
        }
      }
    } catch (error) {
      // Preserve bootstrapped admin or verified teacher invite/existing teacher role even if profile update failed
      setUserRole(fallbackRole);
      setManagedClasses(fallbackClasses);
      setMyTeacherProfile(fallbackProfile);
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
  }, []);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (userDocUnsubRef.current) {
        userDocUnsubRef.current();
        userDocUnsubRef.current = null;
      }
      if (inviteDocUnsubRef.current) {
        inviteDocUnsubRef.current();
        inviteDocUnsubRef.current = null;
      }
      activeInviteRef.current = {
        hasInvite: false,
        classes: [],
        displayName: '',
        schoolName: '',
        department: '',
        address: '',
      };

      setUser(firebaseUser);
      setLoading(false);

      if (!firebaseUser) {
        if (!teacherSessionRef.current) {
          setUserRole('student');
          setManagedClasses([]);
          setMyTeacherProfile(null);
        }
        setRoleLoading(false);
        return;
      }

      setRoleLoading(true);
      const bootstrappedAdmin = isBootstrappedAdminUser(firebaseUser);
      if (bootstrappedAdmin) {
        clearStoredTeacherSession();
        setTeacherSession(null);
        setUserRole('admin');
      }

      try {
        await ensureUserProfileAndRole(firebaseUser);
      } catch (err) {
        console.error('User profile & role sync warning:', err);
      } finally {
        setRoleLoading(false);
      }

      // Live listener so Admin role/class/branding changes apply immediately
      const userRef = doc(db, 'users', firebaseUser.uid);
      userDocUnsubRef.current = onSnapshot(
        userRef,
        (snap) => {
          if (!snap.exists()) return;
          const data = snap.data();
          const inviteState = activeInviteRef.current;
          const docRole: UserRole =
            data.role === 'admin' || data.role === 'teacher' || data.role === 'student'
              ? (data.role as UserRole)
              : 'student';
          const nextRole: UserRole = bootstrappedAdmin
            ? 'admin'
            : docRole === 'admin'
              ? 'admin'
              : docRole === 'teacher' || inviteState.hasInvite
                ? 'teacher'
                : 'student';
          const nextClasses =
            nextRole === 'student'
              ? []
              : parseClassList([
                  ...(Array.isArray(data.managedClasses) ? data.managedClasses : []),
                  ...(inviteState.hasInvite ? inviteState.classes : []),
                ]);
          setUserRole(nextRole);
          setManagedClasses(nextClasses);

          if (nextRole === 'admin' || nextRole === 'teacher') {
            setMyTeacherProfile({
              uid: firebaseUser.uid,
              displayName:
                (typeof data.displayName === 'string' && data.displayName.trim()) ||
                inviteState.displayName ||
                firebaseUser.displayName ||
                'Giáo viên Toán 9',
              schoolName:
                (typeof data.schoolName === 'string' && data.schoolName.trim()) ||
                inviteState.schoolName ||
                '',
              department:
                (typeof data.department === 'string' && data.department.trim()) ||
                inviteState.department ||
                '',
              address:
                (typeof data.address === 'string' && data.address.trim()) ||
                inviteState.address ||
                '',
              isPersonalized: true,
            });
          } else {
            setMyTeacherProfile(null);
          }
        },
        (err) => {
          console.warn('User role listener warning:', err);
        }
      );

      // Live listener on teacherInvites/{inviteId} so granting/revoking applies immediately without re-login
      const emailLower = (firebaseUser.email || '').trim().toLowerCase();
      const inviteId =
        !bootstrappedAdmin && firebaseUser.emailVerified && emailLower
          ? emailToInviteId(emailLower)
          : '';
      if (inviteId) {
        inviteDocUnsubRef.current = onSnapshot(
          doc(db, 'teacherInvites', inviteId),
          (invSnap) => {
            const wasInvited = activeInviteRef.current.hasInvite;
            if (invSnap.exists()) {
              const invData = invSnap.data();
              const invClasses = Array.isArray(invData.managedClasses)
                ? parseClassList(invData.managedClasses)
                : [];
              activeInviteRef.current = {
                hasInvite: true,
                classes: invClasses,
                displayName: typeof invData.displayName === 'string' ? invData.displayName.trim() : '',
                schoolName: typeof invData.schoolName === 'string' ? invData.schoolName.trim() : '',
                department: typeof invData.department === 'string' ? invData.department.trim() : '',
                address: typeof invData.address === 'string' ? invData.address.trim() : '',
              };
              setUserRole((prev) => (prev === 'admin' ? 'admin' : 'teacher'));
              if (invClasses.length > 0) {
                setManagedClasses((prev) => parseClassList([...prev, ...invClasses]));
              }
              if (!wasInvited) {
                ensureUserProfileAndRole(firebaseUser).catch((e) =>
                  console.warn('Invite activation sync warning:', e)
                );
              }
            } else {
              activeInviteRef.current = {
                hasInvite: false,
                classes: [],
                displayName: '',
                schoolName: '',
                department: '',
                address: '',
              };
              if (wasInvited) {
                ensureUserProfileAndRole(firebaseUser).catch((e) =>
                  console.warn('Invite revocation sync warning:', e)
                );
              }
            }
          },
          () => {
            // Non-invited or unavailable invite doc; ignore silently
          }
        );
      }
    });

    return () => {
      unsubAuth();
      if (userDocUnsubRef.current) {
        userDocUnsubRef.current();
        userDocUnsubRef.current = null;
      }
      if (inviteDocUnsubRef.current) {
        inviteDocUnsubRef.current();
        inviteDocUnsubRef.current = null;
      }
    };
  }, [ensureUserProfileAndRole]);

  // Live subscription on active username/password teacherAccount so edits/revocation sync immediately
  const activeTeacherSessionId = !isBootstrappedGoogleAdmin ? teacherSession?.id || '' : '';
  useEffect(() => {
    if (!activeTeacherSessionId) return;
    const unsubTeacher = subscribeTeacherAccount(
      activeTeacherSessionId,
      (account) => {
        if (!account || account.status !== 'active') {
          clearStoredTeacherSession();
          setTeacherSession(null);
          if (!auth.currentUser) {
            setUserRole('student');
            setManagedClasses([]);
            setMyTeacherProfile(null);
          }
          return;
        }
        const nextSession: TeacherAccountSession = {
          id: account.id,
          username: account.username,
          displayName: account.displayName,
          schoolName: account.schoolName || '',
          department: account.department || '',
          workplaceAddress: account.workplaceAddress || '',
          managedClasses: parseClassList(account.managedClasses),
          loggedInAt: teacherSessionRef.current?.loggedInAt || new Date().toISOString(),
        };
        saveStoredTeacherSession(nextSession);
        setTeacherSession((prev) => {
          if (
            prev &&
            prev.id === nextSession.id &&
            prev.displayName === nextSession.displayName &&
            prev.schoolName === nextSession.schoolName &&
            prev.department === nextSession.department &&
            prev.workplaceAddress === nextSession.workplaceAddress &&
            prev.managedClasses.join(',') === nextSession.managedClasses.join(',')
          ) {
            return prev;
          }
          return nextSession;
        });
        setUserRole('teacher');
        setManagedClasses(nextSession.managedClasses);
        setMyTeacherProfile({
          uid: nextSession.id,
          displayName: nextSession.displayName,
          schoolName: nextSession.schoolName || '',
          department: nextSession.department || '',
          address: nextSession.workplaceAddress || '',
          isPersonalized: true,
        });
      },
      (err) => {
        console.warn('Teacher account live listener warning:', err);
      }
    );
    return () => unsubTeacher();
  }, [activeTeacherSessionId]);

  const openLoginModal = useCallback((initialMode: 'teacher' | 'google' = 'teacher') => {
    setAuthError(null);
    setLoginModalInitialMode(initialMode);
    setIsLoginModalOpen(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    setIsLoginModalOpen(false);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred?.user && isBootstrappedAdminUser(cred.user)) {
        clearStoredTeacherSession();
        setTeacherSession(null);
      }
      setIsLoginModalOpen(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Không thể đăng nhập bằng Google.';
      if (!message.includes('popup-closed-by-user')) {
        setAuthError('Đăng nhập Google không thành công. Vui lòng thử lại.');
      }
    }
  }, []);

  const signInTeacher = useCallback(async (username: string, password: string) => {
    setAuthError(null);
    const result = await verifyTeacherAccountLogin(username, password);
    if (!result.ok || !result.account) {
      const msg = result.error || 'Đăng nhập giáo viên không thành công.';
      setAuthError(msg);
      throw new Error(msg);
    }

    if (auth.currentUser) {
      await signOut(auth).catch(() => {});
    }

    const account = result.account;
    const session: TeacherAccountSession = {
      id: account.id,
      username: account.username,
      displayName: account.displayName,
      schoolName: account.schoolName || '',
      department: account.department || '',
      workplaceAddress: account.workplaceAddress || '',
      managedClasses: parseClassList(account.managedClasses),
      loggedInAt: new Date().toISOString(),
    };

    saveStoredTeacherSession(session);
    setTeacherSession(session);
    setUserRole('teacher');
    setManagedClasses(session.managedClasses);
    setMyTeacherProfile({
      uid: session.id,
      displayName: session.displayName,
      schoolName: session.schoolName || '',
      department: session.department || '',
      address: session.workplaceAddress || '',
      isPersonalized: true,
    });
    setIsLoginModalOpen(false);
    return session;
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    if (userDocUnsubRef.current) {
      userDocUnsubRef.current();
      userDocUnsubRef.current = null;
    }
    if (inviteDocUnsubRef.current) {
      inviteDocUnsubRef.current();
      inviteDocUnsubRef.current = null;
    }
    activeInviteRef.current = {
      hasInvite: false,
      classes: [],
      displayName: '',
      schoolName: '',
      department: '',
      address: '',
    };
    clearStoredTeacherSession();
    setTeacherSession(null);
    setUserRole('student');
    setManagedClasses([]);
    setMyTeacherProfile(null);
    if (auth.currentUser) {
      await signOut(auth);
    }
  }, []);

  const changeMyTeacherPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!teacherSession) {
        throw new Error('Chỉ tài khoản Giáo viên đăng nhập bằng User mới có thể tự đổi mật khẩu tại đây.');
      }
      await changeTeacherOwnPassword({
        teacherId: teacherSession.id,
        currentPassword,
        newPassword,
      });
    },
    [teacherSession]
  );

  const resolveBrandingForClass = useCallback(
    (studentClass?: string): TeacherBranding => {
      const normCls = normalizeClassName(studentClass || '');
      if (!normCls) return DEFAULT_SYSTEM_BRANDING;

      const roster = classRosterMap[normCls];
      const candidateRecords: PublicTeacherBrandingRecord[] = [];
      const seenUids = new Set<string>();

      if (roster) {
        roster.teacherUids.forEach((uid) => {
          const rec = teacherBrandingsMap[uid];
          if (rec && !seenUids.has(uid)) {
            seenUids.add(uid);
            candidateRecords.push(rec);
          }
        });
      }

      Object.values(teacherBrandingsMap).forEach((rec) => {
        if (!seenUids.has(rec.uid) && rec.managedClasses.includes(normCls)) {
          seenUids.add(rec.uid);
          candidateRecords.push(rec);
        }
      });

      if (candidateRecords.length > 0) {
        // Prefer dedicated subject teacher over admin when both manage the class
        const chosen =
          candidateRecords.find((r) => r.role === 'teacher') || candidateRecords[0];
        return {
          uid: chosen.uid,
          displayName: chosen.displayName,
          schoolName: chosen.schoolName,
          department: chosen.department,
          address: chosen.workplaceAddress,
          isPersonalized: true,
        };
      }

      if (roster && roster.teacherNames.length > 0 && roster.teacherNames[0]) {
        return {
          uid: roster.teacherUids[0],
          displayName: roster.teacherNames[0],
          schoolName: '',
          department: '',
          address: '',
          isPersonalized: true,
        };
      }

      return DEFAULT_SYSTEM_BRANDING;
    },
    [classRosterMap, teacherBrandingsMap]
  );

  const getActiveBranding = useCallback(
    (studentClass?: string): TeacherBranding => {
      if (canAccessTeacherTools) {
        if (myTeacherProfile) return myTeacherProfile;
        return {
          uid: activeTeacherId || undefined,
          displayName:
            teacherSession?.displayName || user?.displayName || 'Giáo viên Toán 9',
          schoolName: teacherSession?.schoolName || '',
          department: teacherSession?.department || '',
          address: teacherSession?.workplaceAddress || '',
          isPersonalized: true,
        };
      }
      return resolveBrandingForClass(studentClass);
    },
    [canAccessTeacherTools, myTeacherProfile, activeTeacherId, teacherSession, user, resolveBrandingForClass]
  );

  const syncStudentProfile = useCallback(
    async (info: StudentInfo) => {
      if (!user) return;
      const userPath = `users/${user.uid}`;
      const normalizedCls = normalizeClassName(info.className || '');
      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const existingData = snap.data();
          const hasValidRole =
            existingData.role === 'admin' ||
            existingData.role === 'teacher' ||
            existingData.role === 'student';
          await updateDoc(userRef, {
            displayName: (info.fullName || user.displayName || 'Học sinh').slice(0, 100),
            studentClass: (normalizedCls || info.className || '').slice(0, 30),
            studentCode: (info.studentId || '').slice(0, 40),
            ...(!hasValidRole
              ? { role: isBootstrappedAdminUser(user) ? 'admin' : 'student', managedClasses: [] }
              : {}),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(userRef, {
            uid: user.uid,
            displayName: (info.fullName || user.displayName || 'Học sinh').slice(0, 100),
            email: (user.email || '').trim().toLowerCase().slice(0, 150),
            photoURL: (user.photoURL || '').slice(0, 500),
            studentClass: (normalizedCls || info.className || '').slice(0, 30),
            studentCode: (info.studentId || '').slice(0, 40),
            role: isBootstrappedAdminUser(user) ? 'admin' : 'student',
            managedClasses: [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }
    },
    [user]
  );

  const saveSubmissionToCloud = useCallback(
    async (submission: ExamSubmission) => {
      const docId = sanitizeDocId(`sub_${submission.id || Date.now()}`);
      const path = `examSubmissions/${docId}`;
      const rawCls = (submission.studentClass || '9A1').trim();
      const isFreeCls = rawCls.toLowerCase() === 'tự do' || rawCls.toLowerCase() === 'tu do';
      const normalizedCls = isFreeCls
        ? 'Tự do'
        : normalizeClassName(rawCls) || rawCls.slice(0, 30) || '9A1';
      const classLookupId = isFreeCls ? '' : normalizeClassName(rawCls);

      // Collect managing teacher UIDs immediately from in-memory caches & online room branding
      const teacherIdSet = new Set<string>();
      const brandingUid = submission.teacherBranding?.uid;
      if (
        typeof brandingUid === 'string' &&
        brandingUid.length > 0 &&
        brandingUid !== 'system' &&
        brandingUid !== 'local_teacher'
      ) {
        teacherIdSet.add(brandingUid);
      }
      if (classLookupId) {
        const cachedRoster = classRosterMap[classLookupId];
        if (cachedRoster?.teacherUids) {
          cachedRoster.teacherUids.forEach((uid) => {
            if (typeof uid === 'string' && uid.length > 0) teacherIdSet.add(uid);
          });
        }
        const matchedClassroom = classrooms.find(
          (c) => c.id === classLookupId || normalizeClassName(c.className) === classLookupId
        );
        if (
          matchedClassroom?.ownerId &&
          matchedClassroom.ownerId !== 'system' &&
          matchedClassroom.ownerId !== 'local_teacher'
        ) {
          teacherIdSet.add(matchedClassroom.ownerId);
        }
        Object.values(teacherBrandingsMap).forEach((tb) => {
          if (tb.managedClasses.includes(classLookupId)) {
            teacherIdSet.add(tb.uid);
          }
        });

        // Only query Firestore if in-memory caches had no managing teacher for this class yet (bounded wait so submission never stalls)
        if (teacherIdSet.size === 0) {
          try {
            const lookupPromise = Promise.all([
              getDoc(doc(db, 'classRosters', classLookupId)).catch(() => null),
              getDoc(doc(db, 'classrooms', classLookupId)).catch(() => null),
            ]);
            const timeoutPromise = new Promise<null>((resolve) =>
              setTimeout(() => resolve(null), 900)
            );
            const resolved = await Promise.race([lookupPromise, timeoutPromise]);
            if (Array.isArray(resolved)) {
              const [rosterSnap, classroomSnap] = resolved;
              if (rosterSnap?.exists()) {
                const rawUids = rosterSnap.data().teacherUids;
                if (Array.isArray(rawUids)) {
                  rawUids.forEach((uid) => {
                    if (typeof uid === 'string' && uid.length > 0) teacherIdSet.add(uid);
                  });
                }
              }
              if (classroomSnap?.exists()) {
                const ownerId = classroomSnap.data().ownerId;
                if (
                  typeof ownerId === 'string' &&
                  ownerId.length > 0 &&
                  ownerId !== 'system' &&
                  ownerId !== 'local_teacher'
                ) {
                  teacherIdSet.add(ownerId);
                }
              }
            }
          } catch {
            // Continue with current teacherIdSet
          }
        }
      }
      const teacherIds = Array.from(teacherIdSet).slice(0, 10);

      const resolvedBranding =
        submission.teacherBranding || resolveBrandingForClass(classLookupId || normalizedCls);
      const isSignedVerified = Boolean(user && user.emailVerified);
      const ownerId = isSignedVerified && user ? user.uid : 'student_session';
      const clientKey = getStudentSyncClientKey();

      const submissionPayload = {
        ownerId,
        ...(!isSignedVerified ? { clientKey } : {}),
        studentName: (submission.studentName || 'Học sinh').slice(0, 100),
        studentClass: normalizedCls.slice(0, 30),
        studentId: (submission.studentId || 'HS01').slice(0, 40),
        examCode: (submission.examCode || '001').slice(0, 30),
        examTitle: (submission.examTitle || 'Bài kiểm tra Toán 9').slice(0, 200),
        chapterFilterName: (submission.chapterFilterName || 'Toán 9').slice(0, 120),
        submittedAt: (submission.submittedAt || new Date().toISOString()).slice(0, 60),
        durationSeconds: Math.max(0, Math.min(14400, Number(submission.durationSeconds) || 0)),
        maxScore: Math.max(0, Math.min(100, Number(submission.maxScore) || 10)),
        totalScore: Math.max(0, Math.min(100, Number(submission.totalScore) || 0)),
        mcqScore: Math.max(0, Math.min(100, Number(submission.mcqScore) || 0)),
        tfScore: Math.max(0, Math.min(100, Number(submission.tfScore) || 0)),
        shortScore: Math.max(0, Math.min(100, Number(submission.shortScore) || 0)),
        essayScore: Math.max(0, Math.min(100, Number(submission.essayScore) || 0)),
        violationCount: Math.max(0, Math.min(100, Number(submission.violationCount) || 0)),
        ...(typeof submission.correctCount === 'number'
          ? {
              correctCount: Math.max(0, Math.min(200, Math.round(submission.correctCount))),
            }
          : {}),
        ...(typeof submission.wrongCount === 'number'
          ? {
              wrongCount: Math.max(0, Math.min(200, Math.round(submission.wrongCount))),
            }
          : {}),
        status: submission.status === 'locked' ? 'locked' : 'completed',
        teacherIds,
        teacherName: (
          resolvedBranding.isPersonalized ? resolvedBranding.displayName : SYSTEM_BRAND_NAME
        ).slice(0, 100),
        schoolName: (resolvedBranding.schoolName || '').slice(0, 150),
        department: (resolvedBranding.department || '').slice(0, 100),
        teacherAddress: (resolvedBranding.address || '').slice(0, 200),
        createdAt: serverTimestamp(),
      };

      const submissionRef = doc(db, 'examSubmissions', docId);
      let lastError: unknown = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          await setDoc(submissionRef, submissionPayload);
          removePendingExamSubmission(submission.id);
          return;
        } catch (error) {
          lastError = error;
          const lower = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
          if (
            attempt === 0 &&
            !lower.includes('permission-denied') &&
            !lower.includes('invalid-argument')
          ) {
            await new Promise((resolve) => setTimeout(resolve, 500));
            continue;
          }
          break;
        }
      }
      enqueuePendingExamSubmission(submission);
      handleFirestoreError(lastError, OperationType.CREATE, path);
    },
    [user, resolveBrandingForClass, teacherBrandingsMap, classRosterMap, classrooms]
  );

  const fetchCloudSubmissions = useCallback(async (): Promise<CloudExamRecord[]> => {
    if (!user && !teacherSession) return [];
    const path = 'examSubmissions';
    try {
      const q = isBootstrappedGoogleAdmin
        ? query(collection(db, 'examSubmissions'), orderBy('createdAt', 'desc'), limit(500))
        : teacherSession
          ? query(
              collection(db, 'examSubmissions'),
              where('teacherIds', 'array-contains', teacherSession.id),
              limit(1500)
            )
          : user && userRole === 'teacher'
            ? query(
                collection(db, 'examSubmissions'),
                where('teacherIds', 'array-contains', user.uid),
                limit(1500)
              )
            : query(
                collection(db, 'examSubmissions'),
                where('ownerId', '==', user!.uid),
                limit(200)
              );
      const snap = await getDocs(q);
      const rows = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CloudExamRecord, 'id'>),
      }));
      rows.sort((a, b) => {
        const ta = Date.parse(String(a.submittedAt || '')) || 0;
        const tb = Date.parse(String(b.submittedAt || '')) || 0;
        if (tb !== ta) return tb - ta;
        return String(b.submittedAt || '').localeCompare(String(a.submittedAt || ''));
      });
      return rows;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }, [user, teacherSession, userRole, isBootstrappedGoogleAdmin]);

  const subscribeCloudSubmissions = useCallback(
    (onUpdate: (records: CloudExamRecord[]) => void, onError?: (err: unknown) => void) => {
      if (!user && !teacherSession) {
        onUpdate([]);
        return () => {};
      }
      const q = isBootstrappedGoogleAdmin
        ? query(collection(db, 'examSubmissions'), orderBy('createdAt', 'desc'), limit(500))
        : teacherSession
          ? query(
              collection(db, 'examSubmissions'),
              where('teacherIds', 'array-contains', teacherSession.id),
              limit(1500)
            )
          : user && userRole === 'teacher'
            ? query(
                collection(db, 'examSubmissions'),
                where('teacherIds', 'array-contains', user.uid),
                limit(1500)
              )
            : query(
                collection(db, 'examSubmissions'),
                where('ownerId', '==', user!.uid),
                limit(200)
              );

      return onSnapshot(
        q,
        (snap) => {
          const rows = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CloudExamRecord, 'id'>),
          }));
          rows.sort((a, b) => {
            const ta = Date.parse(String(a.submittedAt || '')) || 0;
            const tb = Date.parse(String(b.submittedAt || '')) || 0;
            if (tb !== ta) return tb - ta;
            return String(b.submittedAt || '').localeCompare(String(a.submittedAt || ''));
          });
          onUpdate(rows);
        },
        (err) => {
          onError?.(err);
        }
      );
    },
    [user, teacherSession, userRole, isBootstrappedGoogleAdmin]
  );

  const deleteCloudSubmission = useCallback(
    async (submissionId: string) => {
      if (!user && !teacherSession) return;
      const safeId = submissionId.trim();
      if (!safeId || !/^[a-zA-Z0-9_-]{1,128}$/.test(safeId)) return;
      const path = `examSubmissions/${safeId}`;
      try {
        await deleteDoc(doc(db, 'examSubmissions', safeId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user, teacherSession]
  );

  const backfillSubmissionsForTeacher = useCallback(
    async (teacherUid: string, addClasses: string[], removeClasses: string[]) => {
      if (!user || !isBootstrappedAdminUser(user)) return;
      const addSet = new Set(addClasses.map(normalizeClassName).filter(Boolean));
      const removeSet = new Set(removeClasses.map(normalizeClassName).filter(Boolean));
      if (addSet.size === 0 && removeSet.size === 0) return;

      try {
        const snap = await getDocs(
          query(collection(db, 'examSubmissions'), orderBy('createdAt', 'desc'), limit(200))
        );
        for (const docSnap of snap.docs) {
          const data = docSnap.data();
          const cls = normalizeClassName(String(data.studentClass || ''));
          const existingIds: string[] = Array.isArray(data.teacherIds)
            ? data.teacherIds.filter((id): id is string => typeof id === 'string')
            : [];

          let nextIds: string[] | null = null;
          if (addSet.has(cls) && !existingIds.includes(teacherUid) && existingIds.length < 10) {
            nextIds = [...existingIds, teacherUid].slice(0, 10);
          } else if (removeSet.has(cls) && existingIds.includes(teacherUid)) {
            nextIds = existingIds.filter((id) => id !== teacherUid);
          }

          if (nextIds !== null) {
            await updateDoc(doc(db, 'examSubmissions', docSnap.id), {
              teacherIds: nextIds,
            });
          }
        }
      } catch (err) {
        console.warn('Backfill examSubmissions teacherIds warning:', err);
      }
    },
    [user]
  );

  const updateMyManagedClasses = useCallback(
    async (nextRawClasses: string[]) => {
      if (!canAccessTeacherTools) {
        throw new Error('Chỉ tài khoản Giáo viên hoặc Quản trị viên mới có thể cập nhật lớp phụ trách.');
      }
      const nextClasses = parseClassList(nextRawClasses);
      const prevSet = new Set(managedClasses);
      const nextSet = new Set(nextClasses);
      const added = nextClasses.filter((c) => !prevSet.has(c));
      const removed = managedClasses.filter((c) => !nextSet.has(c));

      if (teacherSession && !isBootstrappedGoogleAdmin) {
        const currentName =
          myTeacherProfile?.displayName || teacherSession.displayName || teacherSession.username;
        const accountPath = `teacherAccounts/${teacherSession.id}`;
        try {
          await updateDoc(doc(db, 'teacherAccounts', teacherSession.id), {
            managedClasses: nextClasses,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, accountPath);
        }

        await syncTeacherBrandingDoc({
          uid: teacherSession.id,
          displayName: currentName,
          schoolName: myTeacherProfile?.schoolName || teacherSession.schoolName || '',
          department: myTeacherProfile?.department || teacherSession.department || '',
          address: myTeacherProfile?.address || teacherSession.workplaceAddress || '',
          managedClasses: nextClasses,
          role: 'teacher',
        });

        await syncClassRosterForTeacher(teacherSession.id, currentName, nextClasses, removed);

        const nextSession: TeacherAccountSession = {
          ...teacherSession,
          managedClasses: nextClasses,
        };
        saveStoredTeacherSession(nextSession);
        setTeacherSession(nextSession);
        setManagedClasses(nextClasses);
        return;
      }

      if (!user) {
        throw new Error('Không xác định được tài khoản Giáo viên / Quản trị viên.');
      }

      const currentName =
        myTeacherProfile?.displayName || user.displayName || user.email || 'Giáo viên';

      const userPath = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          role: isBootstrappedGoogleAdmin ? 'admin' : 'teacher',
          managedClasses: nextClasses,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }

      await syncTeacherBrandingDoc({
        uid: user.uid,
        displayName: currentName,
        schoolName: myTeacherProfile?.schoolName || '',
        department: myTeacherProfile?.department || '',
        address: myTeacherProfile?.address || '',
        managedClasses: nextClasses,
        role: isBootstrappedGoogleAdmin ? 'admin' : 'teacher',
      });

      await syncClassRosterForTeacher(user.uid, currentName, nextClasses, removed);

      if (isBootstrappedAdminUser(user)) {
        await backfillSubmissionsForTeacher(user.uid, added, removed);
      }

      setManagedClasses(nextClasses);
    },
    [
      canAccessTeacherTools,
      teacherSession,
      isBootstrappedGoogleAdmin,
      user,
      managedClasses,
      myTeacherProfile,
      backfillSubmissionsForTeacher,
    ]
  );

  const updateMyTeacherProfile = useCallback(
    async (profile: TeacherProfileInput) => {
      if (!canAccessTeacherTools) {
        throw new Error('Chỉ tài khoản Giáo viên hoặc Quản trị viên mới có thể cập nhật hồ sơ.');
      }
      const cleanName = profile.displayName.trim().slice(0, 100);
      if (!cleanName) {
        throw new Error('Vui lòng nhập Tên hiển thị.');
      }
      const cleanSchool = (profile.schoolName || '').trim().slice(0, 150);
      const cleanDept = (profile.department || '').trim().slice(0, 100);
      const cleanAddr = (profile.address || '').trim().slice(0, 200);

      if (teacherSession && !isBootstrappedGoogleAdmin) {
        const accountPath = `teacherAccounts/${teacherSession.id}`;
        try {
          await updateDoc(doc(db, 'teacherAccounts', teacherSession.id), {
            displayName: cleanName,
            schoolName: cleanSchool,
            department: cleanDept,
            workplaceAddress: cleanAddr,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, accountPath);
        }

        await syncTeacherBrandingDoc({
          uid: teacherSession.id,
          displayName: cleanName,
          schoolName: cleanSchool,
          department: cleanDept,
          address: cleanAddr,
          managedClasses,
          role: 'teacher',
        });

        if (managedClasses.length > 0) {
          await syncClassRosterForTeacher(teacherSession.id, cleanName, managedClasses, []);
        }

        const nextSession: TeacherAccountSession = {
          ...teacherSession,
          displayName: cleanName,
          schoolName: cleanSchool,
          department: cleanDept,
          workplaceAddress: cleanAddr,
        };
        saveStoredTeacherSession(nextSession);
        setTeacherSession(nextSession);
        setMyTeacherProfile({
          uid: teacherSession.id,
          displayName: cleanName,
          schoolName: cleanSchool,
          department: cleanDept,
          address: cleanAddr,
          isPersonalized: true,
        });
        return;
      }

      if (!user) {
        throw new Error('Không xác định được tài khoản.');
      }

      const userPath = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: cleanName,
          schoolName: cleanSchool,
          department: cleanDept,
          address: cleanAddr,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }

      await syncTeacherBrandingDoc({
        uid: user.uid,
        displayName: cleanName,
        schoolName: cleanSchool,
        department: cleanDept,
        address: cleanAddr,
        managedClasses,
        role: isBootstrappedGoogleAdmin ? 'admin' : 'teacher',
      });

      if (managedClasses.length > 0) {
        await syncClassRosterForTeacher(user.uid, cleanName, managedClasses, []);
      }

      setMyTeacherProfile({
        uid: user.uid,
        displayName: cleanName,
        schoolName: cleanSchool,
        department: cleanDept,
        address: cleanAddr,
        isPersonalized: true,
      });
    },
    [canAccessTeacherTools, teacherSession, isBootstrappedGoogleAdmin, user, managedClasses]
  );

  const fetchAdminDirectory = useCallback(async () => {
    if (!user || !isBootstrappedAdminUser(user)) {
      throw new Error('Chỉ tài khoản Quản trị viên mới có quyền xem danh sách tài khoản.');
    }

    const usersList: ManagedUserRecord[] = [];
    const invitesList: TeacherInviteRecord[] = [];
    let teacherAccountsList: TeacherAccountRecord[] = [];

    try {
      const usersSnap = await getDocs(query(collection(db, 'users'), limit(200)));
      usersSnap.forEach((docSnap) => {
        const d = docSnap.data();
        const role: UserRole =
          d.role === 'admin' || d.role === 'teacher' || d.role === 'student'
            ? (d.role as UserRole)
            : String(d.email || '').toLowerCase() === ADMIN_EMAIL
              ? 'admin'
              : 'student';
        usersList.push({
          uid: docSnap.id,
          displayName: String(d.displayName || 'Người dùng'),
          email: String(d.email || '').toLowerCase(),
          photoURL: typeof d.photoURL === 'string' ? d.photoURL : undefined,
          studentClass: typeof d.studentClass === 'string' ? d.studentClass : undefined,
          studentCode: typeof d.studentCode === 'string' ? d.studentCode : undefined,
          role,
          managedClasses: Array.isArray(d.managedClasses) ? parseClassList(d.managedClasses) : [],
          schoolName: typeof d.schoolName === 'string' ? d.schoolName : undefined,
          department: typeof d.department === 'string' ? d.department : undefined,
          address: typeof d.address === 'string' ? d.address : undefined,
          updatedAtMs: toMillis(d.updatedAt),
        });
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'users');
    }

    try {
      const invitesSnap = await getDocs(query(collection(db, 'teacherInvites'), limit(200)));
      invitesSnap.forEach((docSnap) => {
        const d = docSnap.data();
        invitesList.push({
          id: docSnap.id,
          email: String(d.email || '').toLowerCase(),
          displayName: typeof d.displayName === 'string' ? d.displayName : undefined,
          schoolName: typeof d.schoolName === 'string' ? d.schoolName : undefined,
          department: typeof d.department === 'string' ? d.department : undefined,
          address: typeof d.address === 'string' ? d.address : undefined,
          managedClasses: Array.isArray(d.managedClasses) ? parseClassList(d.managedClasses) : [],
          invitedBy: String(d.invitedBy || ''),
          updatedAtMs: toMillis(d.updatedAt),
        });
      });
    } catch {
      // Legacy invites optional
    }

    teacherAccountsList = await fetchAllTeacherAccounts();

    usersList.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
    invitesList.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));

    return { users: usersList, invites: invitesList, teacherAccounts: teacherAccountsList };
  }, [user]);

  const createTeacherAccountByAdmin = useCallback(
    async (params: {
      username: string;
      displayName: string;
      passwordMode: TeacherPasswordMode;
      customPassword?: string;
      schoolName?: string;
      department?: string;
      address?: string;
      managedClasses: string[];
    }): Promise<TeacherAccountRecord> => {
      if (!user || !isBootstrappedAdminUser(user)) {
        throw new Error('Chỉ Quản trị viên (Admin) mới có quyền tạo tài khoản Giáo viên.');
      }

      const normUsername = normalizeTeacherUsername(params.username);
      if (!normUsername || normUsername.length < 3 || normUsername.length > 40) {
        throw new Error('Tên đăng nhập (User) phải từ 3 đến 40 ký tự (chữ không dấu, số, _ hoặc -).');
      }

      const cleanName = params.displayName.trim().slice(0, 100);
      if (!cleanName) {
        throw new Error('Vui lòng nhập Tên hiển thị của Giáo viên.');
      }

      const rawPassword =
        params.passwordMode === 'username'
          ? normUsername
          : params.passwordMode === 'custom'
            ? String(params.customPassword || '').trim()
            : DEFAULT_TEACHER_PASSWORD;

      if (rawPassword.length < 4 || rawPassword.length > 64) {
        throw new Error('Mật khẩu khởi tạo phải từ 4 đến 64 ký tự.');
      }

      const teacherId = buildTeacherAccountId(normUsername);
      const accountRef = doc(db, 'teacherAccounts', teacherId);
      const accountPath = `teacherAccounts/${teacherId}`;
      const existingSnap = await getDoc(accountRef);
      if (existingSnap.exists()) {
        throw new Error(
          `Tên đăng nhập "${normUsername}" đã tồn tại. Vui lòng chọn tên đăng nhập khác hoặc chỉnh sửa tài khoản hiện có.`
        );
      }

      const safeSchool = (params.schoolName || '').trim().slice(0, 150);
      const safeDept = (params.department || '').trim().slice(0, 100);
      const safeAddr = (params.address || '').trim().slice(0, 200);
      const classes = parseClassList(params.managedClasses);
      const passwordHash = hashTeacherPassword(rawPassword);

      const payload = {
        id: teacherId,
        username: normUsername,
        displayName: cleanName,
        schoolName: safeSchool,
        department: safeDept,
        workplaceAddress: safeAddr,
        managedClasses: classes,
        passwordHash,
        passwordMode: params.passwordMode,
        passwordChangedByTeacher: false,
        status: 'active',
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(accountRef, payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, accountPath);
      }

      await syncTeacherBrandingDoc({
        uid: teacherId,
        displayName: cleanName,
        schoolName: safeSchool,
        department: safeDept,
        address: safeAddr,
        managedClasses: classes,
        role: 'teacher',
      }).catch((e) => console.warn('Teacher branding sync on create warning:', e));

      if (classes.length > 0) {
        await syncClassRosterForTeacher(teacherId, cleanName, classes, []).catch((e) =>
          console.warn('Class roster sync on create warning:', e)
        );
        await backfillSubmissionsForTeacher(teacherId, classes, []).catch((e) =>
          console.warn('Submission backfill on create warning:', e)
        );
      }

      const created = mapTeacherAccountDoc(teacherId, {
        ...payload,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      created.localPasswordPreview = rawPassword;
      return created;
    },
    [user, backfillSubmissionsForTeacher]
  );

  const updateTeacherAccountByAdmin = useCallback(
    async (params: {
      id: string;
      displayName: string;
      schoolName?: string;
      department?: string;
      address?: string;
      managedClasses: string[];
      status?: 'active' | 'disabled';
    }) => {
      if (!user || !isBootstrappedAdminUser(user)) {
        throw new Error('Chỉ Quản trị viên mới có quyền cập nhật tài khoản Giáo viên.');
      }

      const teacherId = params.id.trim();
      if (!teacherId) throw new Error('Thiếu mã tài khoản Giáo viên.');
      const cleanName = params.displayName.trim().slice(0, 100);
      if (!cleanName) throw new Error('Tên hiển thị không được để trống.');

      const cleanSchool = (params.schoolName || '').trim().slice(0, 150);
      const cleanDept = (params.department || '').trim().slice(0, 100);
      const cleanAddr = (params.address || '').trim().slice(0, 200);
      const nextClasses = parseClassList(params.managedClasses);
      const nextStatus: 'active' | 'disabled' =
        params.status === 'disabled' ? 'disabled' : 'active';

      const accountRef = doc(db, 'teacherAccounts', teacherId);
      const accountPath = `teacherAccounts/${teacherId}`;
      let prevClasses: string[] = [];

      try {
        const snap = await getDoc(accountRef);
        if (!snap.exists()) {
          throw new Error('Không tìm thấy tài khoản Giáo viên trên hệ thống.');
        }
        const prevData = snap.data();
        prevClasses = Array.isArray(prevData.managedClasses)
          ? parseClassList(prevData.managedClasses)
          : [];

        await updateDoc(accountRef, {
          displayName: cleanName,
          schoolName: cleanSchool,
          department: cleanDept,
          workplaceAddress: cleanAddr,
          managedClasses: nextClasses,
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, accountPath);
      }

      const prevSet = new Set(prevClasses);
      const nextSet = new Set(nextClasses);
      const added = nextClasses.filter((c) => !prevSet.has(c));
      const removed = prevClasses.filter((c) => !nextSet.has(c));

      if (nextStatus === 'active') {
        await syncTeacherBrandingDoc({
          uid: teacherId,
          displayName: cleanName,
          schoolName: cleanSchool,
          department: cleanDept,
          address: cleanAddr,
          managedClasses: nextClasses,
          role: 'teacher',
        }).catch((e) => console.warn('Teacher branding sync on update warning:', e));

        if (nextClasses.length > 0 || removed.length > 0) {
          await syncClassRosterForTeacher(teacherId, cleanName, nextClasses, removed).catch((e) =>
            console.warn('Class roster sync on update warning:', e)
          );
        }
        if (added.length > 0 || removed.length > 0) {
          await backfillSubmissionsForTeacher(teacherId, added, removed).catch((e) =>
            console.warn('Submission backfill on update warning:', e)
          );
        }
      } else {
        await deleteDoc(doc(db, 'teacherBrandings', teacherId)).catch(() => {});
        if (prevClasses.length > 0) {
          await syncClassRosterForTeacher(teacherId, '', [], prevClasses).catch(() => {});
        }
      }
    },
    [user, backfillSubmissionsForTeacher]
  );

  const resetTeacherPasswordByAdmin = useCallback(
    async (params: {
      id: string;
      passwordMode: TeacherPasswordMode;
      customPassword?: string;
    }): Promise<string> => {
      if (!user || !isBootstrappedAdminUser(user)) {
        throw new Error('Chỉ Quản trị viên mới có quyền cấp lại mật khẩu Giáo viên.');
      }

      const teacherId = params.id.trim();
      const accountRef = doc(db, 'teacherAccounts', teacherId);
      const accountPath = `teacherAccounts/${teacherId}`;

      let snap;
      try {
        snap = await getDoc(accountRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, accountPath);
      }

      if (!snap || !snap.exists()) {
        throw new Error('Không tìm thấy tài khoản Giáo viên để đặt lại mật khẩu.');
      }

      const account = mapTeacherAccountDoc(snap.id, snap.data() as Record<string, unknown>);
      const rawPassword =
        params.passwordMode === 'username'
          ? account.username
          : params.passwordMode === 'custom'
            ? String(params.customPassword || '').trim()
            : DEFAULT_TEACHER_PASSWORD;

      if (rawPassword.length < 4 || rawPassword.length > 64) {
        throw new Error('Mật khẩu mới phải từ 4 đến 64 ký tự.');
      }

      try {
        await updateDoc(accountRef, {
          passwordHash: hashTeacherPassword(rawPassword),
          passwordMode: params.passwordMode,
          passwordChangedByTeacher: false,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, accountPath);
      }

      return rawPassword;
    },
    [user]
  );

  const deleteTeacherAccountByAdmin = useCallback(
    async (teacherIdInput: string) => {
      if (!user || !isBootstrappedAdminUser(user)) {
        throw new Error('Chỉ Quản trị viên mới có quyền xóa tài khoản Giáo viên.');
      }
      const teacherId = teacherIdInput.trim();
      if (!teacherId) return;

      const accountRef = doc(db, 'teacherAccounts', teacherId);
      const accountPath = `teacherAccounts/${teacherId}`;
      let prevClasses: string[] = [];

      try {
        const snap = await getDoc(accountRef);
        if (snap.exists()) {
          const data = snap.data();
          prevClasses = Array.isArray(data.managedClasses)
            ? parseClassList(data.managedClasses)
            : [];
          await deleteDoc(accountRef);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, accountPath);
      }

      await deleteDoc(doc(db, 'teacherBrandings', teacherId)).catch(() => {});

      try {
        const rostersSnap = await getDocs(
          query(collection(db, 'classRosters'), where('status', '==', 'active'), limit(100))
        );
        const rosterClassesToRemove = new Set<string>(prevClasses);
        rostersSnap.forEach((docSnap) => {
          const uids = docSnap.data().teacherUids;
          if (Array.isArray(uids) && uids.includes(teacherId)) {
            rosterClassesToRemove.add(docSnap.id);
          }
        });
        if (rosterClassesToRemove.size > 0) {
          await syncClassRosterForTeacher(
            teacherId,
            '',
            [],
            Array.from(rosterClassesToRemove)
          );
        }
      } catch (err) {
        console.warn('Roster cleanup during teacher delete warning:', err);
      }

      try {
        const subsSnap = await getDocs(
          query(collection(db, 'examSubmissions'), orderBy('createdAt', 'desc'), limit(200))
        );
        for (const docSnap of subsSnap.docs) {
          const ids = docSnap.data().teacherIds;
          if (Array.isArray(ids) && ids.includes(teacherId)) {
            await updateDoc(doc(db, 'examSubmissions', docSnap.id), {
              teacherIds: ids.filter((id: unknown) => id !== teacherId),
            });
          }
        }
      } catch (err) {
        console.warn('Submission teacherIds cleanup during teacher delete warning:', err);
      }
    },
    [user]
  );

  const grantTeacherAccess = useCallback(
    async (params: {
      email: string;
      displayName?: string;
      schoolName?: string;
      department?: string;
      address?: string;
      managedClasses: string[];
    }) => {
      if (!user || !isBootstrappedAdminUser(user)) {
        throw new Error('Chỉ Quản trị viên mới có quyền cấp quyền Giáo viên.');
      }

      const normalizedEmail = params.email.trim().toLowerCase();
      if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        throw new Error('Địa chỉ email Google không hợp lệ.');
      }
      if (normalizedEmail === ADMIN_EMAIL) {
        throw new Error('Tài khoản này mặc định đã là Quản trị viên (Admin).');
      }

      const inviteId = emailToInviteId(normalizedEmail);
      const classes = parseClassList(params.managedClasses);
      const safeName = (params.displayName || '').trim().slice(0, 100);
      const safeSchool = (params.schoolName || '').trim().slice(0, 150);
      const safeDept = (params.department || '').trim().slice(0, 100);
      const safeAddr = (params.address || '').trim().slice(0, 200);
      const inviteRef = doc(db, 'teacherInvites', inviteId);
      const invitePath = `teacherInvites/${inviteId}`;

      try {
        const existingInvite = await getDoc(inviteRef);
        if (existingInvite.exists()) {
          await updateDoc(inviteRef, {
            ...(safeName ? { displayName: safeName } : {}),
            ...(safeSchool ? { schoolName: safeSchool } : {}),
            ...(safeDept ? { department: safeDept } : {}),
            ...(safeAddr ? { address: safeAddr } : {}),
            managedClasses: classes,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(inviteRef, {
            id: inviteId,
            email: normalizedEmail.slice(0, 150),
            ...(safeName ? { displayName: safeName } : {}),
            ...(safeSchool ? { schoolName: safeSchool } : {}),
            ...(safeDept ? { department: safeDept } : {}),
            ...(safeAddr ? { address: safeAddr } : {}),
            managedClasses: classes,
            invitedBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, invitePath);
      }

      // If this colleague already signed in earlier, immediately upgrade their users/{uid} & teacherBrandings/{uid}
      try {
        const exactSnap = await getDocs(
          query(collection(db, 'users'), where('email', '==', normalizedEmail), limit(5))
        );
        let matched: (typeof exactSnap.docs)[number] | undefined = exactSnap.docs[0];
        if (!matched) {
          const usersSnap = await getDocs(query(collection(db, 'users'), limit(200)));
          matched = usersSnap.docs.find(
            (d) => String(d.data().email || '').trim().toLowerCase() === normalizedEmail
          );
        }
        if (matched) {
          const prevData = matched.data();
          const prevClasses = Array.isArray(prevData.managedClasses)
            ? parseClassList(prevData.managedClasses)
            : [];
          const prevSet = new Set(prevClasses);
          const nextSet = new Set(classes);
          const added = classes.filter((c) => !prevSet.has(c));
          const removed = prevClasses.filter((c) => !nextSet.has(c));

          const resolvedName = safeName || String(prevData.displayName || normalizedEmail);
          const resolvedSchool =
            safeSchool || (typeof prevData.schoolName === 'string' ? prevData.schoolName : '');
          const resolvedDept =
            safeDept || (typeof prevData.department === 'string' ? prevData.department : '');
          const resolvedAddr =
            safeAddr || (typeof prevData.address === 'string' ? prevData.address : '');

          await updateDoc(doc(db, 'users', matched.id), {
            role: 'teacher',
            managedClasses: classes,
            displayName: resolvedName.slice(0, 100),
            schoolName: resolvedSchool.slice(0, 150),
            department: resolvedDept.slice(0, 100),
            address: resolvedAddr.slice(0, 200),
            updatedAt: serverTimestamp(),
          });

          await syncTeacherBrandingDoc({
            uid: matched.id,
            displayName: resolvedName,
            schoolName: resolvedSchool,
            department: resolvedDept,
            address: resolvedAddr,
            managedClasses: classes,
            role: 'teacher',
          }).catch((e) => console.warn('Teacher branding sync on grant warning:', e));

          await syncClassRosterForTeacher(matched.id, resolvedName, classes, removed).catch((e) =>
            console.warn('Class roster sync on grant warning:', e)
          );
          await backfillSubmissionsForTeacher(
            matched.id,
            added.length > 0 ? classes : classes,
            removed
          ).catch((e) => console.warn('Submission backfill on grant warning:', e));
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, 'users');
      }
    },
    [user, backfillSubmissionsForTeacher]
  );

  const updateTeacherClasses = useCallback(
    async (params: {
      email: string;
      uid?: string;
      displayName?: string;
      managedClasses: string[];
    }) => {
      if (!user || !isBootstrappedAdminUser(user)) {
        throw new Error('Chỉ Quản trị viên mới có quyền cập nhật lớp phụ trách cho Giáo viên.');
      }

      const normalizedEmail = params.email.trim().toLowerCase();
      const classes = parseClassList(params.managedClasses);
      const inviteId = normalizedEmail ? emailToInviteId(normalizedEmail) : '';

      if (inviteId && normalizedEmail !== ADMIN_EMAIL) {
        const inviteRef = doc(db, 'teacherInvites', inviteId);
        try {
          const snap = await getDoc(inviteRef);
          if (snap.exists()) {
            await updateDoc(inviteRef, {
              managedClasses: classes,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `teacherInvites/${inviteId}`);
        }
      }

      if (params.uid) {
        const userRef = doc(db, 'users', params.uid);
        try {
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const d = snap.data();
            const prevClasses = Array.isArray(d.managedClasses)
              ? parseClassList(d.managedClasses)
              : [];
            const prevSet = new Set(prevClasses);
            const nextSet = new Set(classes);
            const added = classes.filter((c) => !prevSet.has(c));
            const removed = prevClasses.filter((c) => !nextSet.has(c));
            const teacherName =
              params.displayName || String(d.displayName || normalizedEmail || 'Giáo viên');

            await updateDoc(userRef, {
              managedClasses: classes,
              updatedAt: serverTimestamp(),
            });

            await syncTeacherBrandingDoc({
              uid: params.uid,
              displayName: teacherName,
              schoolName: typeof d.schoolName === 'string' ? d.schoolName : '',
              department: typeof d.department === 'string' ? d.department : '',
              address: typeof d.address === 'string' ? d.address : '',
              managedClasses: classes,
              role: d.role === 'admin' ? 'admin' : 'teacher',
            });

            await syncClassRosterForTeacher(params.uid, teacherName, classes, removed);
            await backfillSubmissionsForTeacher(params.uid, added, removed);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${params.uid}`);
        }
      }
    },
    [user, backfillSubmissionsForTeacher]
  );

  const updateTeacherProfileByAdmin = useCallback(
    async (params: {
      email: string;
      uid?: string;
      displayName: string;
      schoolName?: string;
      department?: string;
      address?: string;
      managedClasses?: string[];
    }) => {
      if (!user || !isBootstrappedAdminUser(user)) {
        throw new Error('Chỉ Quản trị viên mới có quyền chỉnh sửa hồ sơ giáo viên.');
      }

      const normalizedEmail = params.email.trim().toLowerCase();
      const cleanName = params.displayName.trim().slice(0, 100);
      if (!cleanName) {
        throw new Error('Tên hiển thị không được để trống.');
      }
      const cleanSchool = (params.schoolName || '').trim().slice(0, 150);
      const cleanDept = (params.department || '').trim().slice(0, 100);
      const cleanAddr = (params.address || '').trim().slice(0, 200);
      const isTargetAdmin = normalizedEmail === ADMIN_EMAIL;
      const targetUid = params.uid || (isTargetAdmin ? user.uid : undefined);

      // Update invite record if teacher invite exists
      if (normalizedEmail && !isTargetAdmin) {
        const inviteId = emailToInviteId(normalizedEmail);
        if (inviteId) {
          const inviteRef = doc(db, 'teacherInvites', inviteId);
          try {
            const snap = await getDoc(inviteRef);
            if (snap.exists()) {
              await updateDoc(inviteRef, {
                displayName: cleanName,
                schoolName: cleanSchool,
                department: cleanDept,
                address: cleanAddr,
                ...(params.managedClasses !== undefined
                  ? { managedClasses: parseClassList(params.managedClasses) }
                  : {}),
                updatedAt: serverTimestamp(),
              });
            }
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, `teacherInvites/${inviteId}`);
          }
        }
      }

      // Update active user document + public teacherBrandings + classRosters
      if (targetUid) {
        const userRef = doc(db, 'users', targetUid);
        try {
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const d = snap.data();
            const prevClasses = Array.isArray(d.managedClasses)
              ? parseClassList(d.managedClasses)
              : [];
            const nextClasses =
              params.managedClasses !== undefined
                ? parseClassList(params.managedClasses)
                : prevClasses;
            const prevSet = new Set(prevClasses);
            const nextSet = new Set(nextClasses);
            const added = nextClasses.filter((c) => !prevSet.has(c));
            const removed = prevClasses.filter((c) => !nextSet.has(c));

            await updateDoc(userRef, {
              displayName: cleanName,
              schoolName: cleanSchool,
              department: cleanDept,
              address: cleanAddr,
              ...(params.managedClasses !== undefined ? { managedClasses: nextClasses } : {}),
              updatedAt: serverTimestamp(),
            });

            await syncTeacherBrandingDoc({
              uid: targetUid,
              displayName: cleanName,
              schoolName: cleanSchool,
              department: cleanDept,
              address: cleanAddr,
              managedClasses: nextClasses,
              role: isTargetAdmin || d.role === 'admin' ? 'admin' : 'teacher',
            });

            if (nextClasses.length > 0 || removed.length > 0) {
              await syncClassRosterForTeacher(targetUid, cleanName, nextClasses, removed);
            }
            if (params.managedClasses !== undefined) {
              await backfillSubmissionsForTeacher(targetUid, added, removed);
            }
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
        }
      }
    },
    [user, backfillSubmissionsForTeacher]
  );

  const revokeTeacherAccess = useCallback(
    async (params: { email: string; uid?: string }) => {
      if (!user || !isBootstrappedAdminUser(user)) {
        throw new Error('Chỉ Quản trị viên mới có quyền thu hồi quyền Giáo viên.');
      }

      const normalizedEmail = params.email.trim().toLowerCase();
      if (normalizedEmail === ADMIN_EMAIL) {
        throw new Error('Không thể thu hồi quyền của tài khoản Quản trị viên mặc định.');
      }

      // 1. Delete invite document if present
      if (normalizedEmail) {
        const inviteId = emailToInviteId(normalizedEmail);
        if (inviteId) {
          const inviteRef = doc(db, 'teacherInvites', inviteId);
          try {
            const snap = await getDoc(inviteRef);
            if (snap.exists()) {
              await deleteDoc(inviteRef);
            }
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, `teacherInvites/${inviteId}`);
          }
        }
      }

      // 2. Downgrade user document to 'student' and clean teacherBrandings + classRosters + examSubmissions.teacherIds
      let targetUid = params.uid;
      let prevClasses: string[] = [];

      if (!targetUid && normalizedEmail) {
        try {
          const exactSnap = await getDocs(
            query(collection(db, 'users'), where('email', '==', normalizedEmail), limit(5))
          );
          let matched: (typeof exactSnap.docs)[number] | undefined = exactSnap.docs[0];
          if (!matched) {
            const usersSnap = await getDocs(query(collection(db, 'users'), limit(200)));
            matched = usersSnap.docs.find(
              (d) => String(d.data().email || '').trim().toLowerCase() === normalizedEmail
            );
          }
          if (matched) {
            targetUid = matched.id;
            prevClasses = Array.isArray(matched.data().managedClasses)
              ? parseClassList(matched.data().managedClasses)
              : [];
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.LIST, 'users');
        }
      } else if (targetUid) {
        try {
          const userSnap = await getDoc(doc(db, 'users', targetUid));
          if (userSnap.exists()) {
            prevClasses = Array.isArray(userSnap.data().managedClasses)
              ? parseClassList(userSnap.data().managedClasses)
              : [];
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${targetUid}`);
        }
      }

      if (targetUid) {
        try {
          await updateDoc(doc(db, 'users', targetUid), {
            role: 'student',
            managedClasses: [],
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
        }

        // Remove public teacherBranding entry
        try {
          const bRef = doc(db, 'teacherBrandings', targetUid);
          const bSnap = await getDoc(bRef);
          if (bSnap.exists()) {
            await deleteDoc(bRef);
          }
        } catch (err) {
          console.warn('Teacher branding cleanup during revoke warning:', err);
        }

        // Remove teacherUid from every active classRoster
        try {
          const rostersSnap = await getDocs(
            query(collection(db, 'classRosters'), where('status', '==', 'active'), limit(100))
          );
          const rosterClassesToRemove = new Set<string>(prevClasses);
          rostersSnap.forEach((docSnap) => {
            const uids = docSnap.data().teacherUids;
            if (Array.isArray(uids) && uids.includes(targetUid)) {
              rosterClassesToRemove.add(docSnap.id);
            }
          });
          if (rosterClassesToRemove.size > 0) {
            await syncClassRosterForTeacher(
              targetUid,
              '',
              [],
              Array.from(rosterClassesToRemove)
            );
          }
        } catch (err) {
          console.warn('Roster cleanup during revoke warning:', err);
        }

        // Strip revoked teacherUid from existing examSubmissions.teacherIds
        try {
          const subsSnap = await getDocs(
            query(collection(db, 'examSubmissions'), orderBy('createdAt', 'desc'), limit(200))
          );
          for (const docSnap of subsSnap.docs) {
            const ids = docSnap.data().teacherIds;
            if (Array.isArray(ids) && ids.includes(targetUid)) {
              await updateDoc(doc(db, 'examSubmissions', docSnap.id), {
                teacherIds: ids.filter((id: unknown) => id !== targetUid),
              });
            }
          }
        } catch (err) {
          console.warn('Submission teacherIds cleanup during revoke warning:', err);
        }
      }
    },
    [user]
  );

  const saveGameScoreToCloud = useCallback(
    async (entry: {
      playerName: string;
      className?: string;
      studentId?: string;
      modeLabel?: string;
      score: number;
      maxCombo: number;
      levelReached: number;
      accuracy: number;
    }) => {
      const isSignedVerified = Boolean(user && user.emailVerified);
      const ownerId = isSignedVerified && user ? user.uid : 'student_session';
      const randSuffix = Math.random().toString(36).slice(2, 6);
      const docId = sanitizeDocId(
        `score_${(user?.uid || 'stu').slice(0, 8)}_${Date.now()}_${randSuffix}`
      );
      const playedAt = new Date().toISOString();
      const normalizedCls = normalizeClassName(entry.className || '');
      const cleanRecord: CloudGameScore = {
        id: docId,
        ownerId,
        playerName: (entry.playerName || user?.displayName || 'Học sinh Toán 9').slice(0, 80),
        className: normalizedCls.slice(0, 30),
        studentId: (entry.studentId || '').slice(0, 40),
        modeLabel: (entry.modeLabel || 'Đấu trường Toán 9').slice(0, 80),
        playedAt: playedAt.slice(0, 60),
        score: Math.max(0, Math.min(1000000, Math.round(entry.score))),
        maxCombo: Math.max(0, Math.min(500, Math.round(entry.maxCombo))),
        levelReached: Math.max(1, Math.min(100, Math.round(entry.levelReached))),
        accuracy: Math.max(0, Math.min(100, Math.round(entry.accuracy))),
      };

      const path = `gameScores/${docId}`;
      try {
        await setDoc(doc(db, 'gameScores', docId), {
          ownerId: cleanRecord.ownerId,
          playerName: cleanRecord.playerName,
          className: cleanRecord.className || '',
          ...(cleanRecord.studentId ? { studentId: cleanRecord.studentId } : {}),
          ...(cleanRecord.modeLabel ? { modeLabel: cleanRecord.modeLabel } : {}),
          ...(cleanRecord.playedAt ? { playedAt: cleanRecord.playedAt } : {}),
          score: cleanRecord.score,
          maxCombo: cleanRecord.maxCombo,
          levelReached: cleanRecord.levelReached,
          accuracy: cleanRecord.accuracy,
          createdAt: serverTimestamp(),
        });
        removePendingGameScore(docId);
        saveLocalGameScore(cleanRecord);
      } catch (error) {
        enqueuePendingGameScore(cleanRecord);
        saveLocalGameScore(cleanRecord);
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user]
  );

  const fetchLeaderboard = useCallback(async (): Promise<CloudGameScore[]> => {
    const pendingScores = getPendingGameScores();
    try {
      const q = query(
        collection(db, 'gameScores'),
        where('score', '>=', 0),
        orderBy('score', 'desc'),
        limit(200)
      );
      const snap = await getDocs(q);
      const cloudScores: CloudGameScore[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CloudGameScore, 'id'>),
      }));
      saveCloudGameScoresCache(cloudScores);
      return mergeGameScores(pendingScores, cloudScores);
    } catch {
      return getLocalGameScores();
    }
  }, []);

  const subscribeLeaderboard = useCallback(
    (onUpdate: (scores: CloudGameScore[]) => void, onError?: (err: unknown) => void) => {
      const q = query(
        collection(db, 'gameScores'),
        where('score', '>=', 0),
        orderBy('score', 'desc'),
        limit(200)
      );
      return onSnapshot(
        q,
        (snap) => {
          const cloudScores: CloudGameScore[] = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CloudGameScore, 'id'>),
          }));
          saveCloudGameScoresCache(cloudScores);
          onUpdate(mergeGameScores(getPendingGameScores(), cloudScores));
        },
        (err) => {
          onUpdate(getLocalGameScores());
          onError?.(err);
        }
      );
    },
    []
  );

  const flushPendingCloudSync = useCallback(async () => {
    const pendingExams = getPendingExamSubmissions();
    for (const sub of pendingExams) {
      try {
        await saveSubmissionToCloud(sub);
      } catch {
        // Keep in pending queue for next retry
      }
    }

    const pendingScores = getPendingGameScores();
    for (const gs of pendingScores) {
      const docId = sanitizeDocId(gs.id || `score_${Date.now()}`);
      const isSignedVerified = Boolean(user && user.emailVerified);
      const ownerId = isSignedVerified && user ? user.uid : 'student_session';
      try {
        await setDoc(doc(db, 'gameScores', docId), {
          ownerId,
          playerName: (gs.playerName || 'Học sinh Toán 9').slice(0, 80),
          className: normalizeClassName(gs.className || '').slice(0, 30),
          ...(gs.studentId ? { studentId: gs.studentId.slice(0, 40) } : {}),
          ...(gs.modeLabel ? { modeLabel: gs.modeLabel.slice(0, 80) } : {}),
          ...(gs.playedAt ? { playedAt: gs.playedAt.slice(0, 60) } : {}),
          score: Math.max(0, Math.min(1000000, Math.round(gs.score))),
          maxCombo: Math.max(0, Math.min(500, Math.round(gs.maxCombo))),
          levelReached: Math.max(1, Math.min(100, Math.round(gs.levelReached))),
          accuracy: Math.max(0, Math.min(100, Math.round(gs.accuracy))),
          createdAt: serverTimestamp(),
        });
        removePendingGameScore(gs.id);
      } catch {
        // Keep in pending queue for next retry
      }
    }
  }, [saveSubmissionToCloud, user]);

  useEffect(() => {
    flushPendingCloudSync().catch(() => {});
    const onOnline = () => {
      flushPendingCloudSync().catch(() => {});
    };
    const retryTimer = window.setInterval(() => {
      if (getPendingExamSubmissions().length > 0 || getPendingGameScores().length > 0) {
        flushPendingCloudSync().catch(() => {});
      }
    }, 8000);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.clearInterval(retryTimer);
    };
  }, [flushPendingCloudSync]);

  const teacherBrandings = React.useMemo(
    () => Object.values(teacherBrandingsMap),
    [teacherBrandingsMap]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        teacherSession,
        activeTeacherId,
        loading,
        roleLoading,
        userRole: effectiveRole,
        managedClasses,
        classrooms,
        classStudents,
        cloudSyncStatus,
        refreshClassroomsAndStudents,
        myTeacherProfile,
        teacherBrandings,
        isAdmin,
        isTeacher,
        canAccessTeacherTools,
        authError,
        isLoginModalOpen,
        openLoginModal,
        closeLoginModal,
        loginModalInitialMode,
        signInWithGoogle,
        signInTeacher,
        signOutUser,
        changeMyTeacherPassword,
        syncStudentProfile,
        saveSubmissionToCloud,
        fetchCloudSubmissions,
        subscribeCloudSubmissions,
        deleteCloudSubmission,
        updateMyManagedClasses,
        updateMyTeacherProfile,
        getActiveBranding,
        resolveBrandingForClass,
        fetchAdminDirectory,
        createTeacherAccountByAdmin,
        updateTeacherAccountByAdmin,
        resetTeacherPasswordByAdmin,
        deleteTeacherAccountByAdmin,
        grantTeacherAccess,
        updateTeacherClasses,
        updateTeacherProfileByAdmin,
        revokeTeacherAccess,
        saveGameScoreToCloud,
        fetchLeaderboard,
        subscribeLeaderboard,
        flushPendingCloudSync,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
