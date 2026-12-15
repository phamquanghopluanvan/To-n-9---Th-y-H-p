import React, { useEffect, useMemo, useState } from 'react';
import { ClassStudentRecord, StudentInfo } from '../types/math';
import { useAuth } from '../contexts/AuthContext';
import {
  changeStudentOwnPassword,
  DEFAULT_STUDENT_PASSWORD,
  fetchClassStudentsFromCloud,
  normalizeClassCode,
  normalizeStudentCode,
  verifyStudentLoginByCode,
} from '../services/classroomService';
import { SYSTEM_BRAND_NAME } from '../utils/branding';
import {
  User,
  School,
  Hash,
  CheckCircle,
  AlertTriangle,
  KeyRound,
  Eye,
  EyeOff,
  LogOut,
  ShieldCheck,
  UserCheck,
  Loader2,
  Lock,
  Sparkles,
} from 'lucide-react';

interface StudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentInfo: StudentInfo;
  onSave: (info: StudentInfo) => void;
  requiredBeforeExam?: boolean;
}

type LoginTabMode = 'student_code' | 'guest';

export const StudentModal: React.FC<StudentModalProps> = ({
  isOpen,
  onClose,
  currentInfo,
  onSave,
  requiredBeforeExam = false,
}) => {
  const {
    classrooms,
    classStudents,
    resolveBrandingForClass,
    refreshClassroomsAndStudents,
  } = useAuth();

  const isLoggedInRosterStudent = Boolean(
    currentInfo.verified &&
      !currentInfo.isGuest &&
      currentInfo.fullName &&
      currentInfo.className &&
      currentInfo.studentId
  );

  const [viewMode, setViewMode] = useState<'login' | 'profile'>('login');
  const [loginTab, setLoginTab] = useState<LoginTabMode>('student_code');
  const [justLoggedInMsg, setJustLoggedInMsg] = useState('');

  // Tab 1: Student Code + Password login
  const [studentCodeInput, setStudentCodeInput] = useState('');
  const [disambiguatedClass, setDisambiguatedClass] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [showGuestShortcut, setShowGuestShortcut] = useState(false);

  // Tab 2: Free / Unlisted student declaration (no password required)
  const [guestName, setGuestName] = useState('');
  const [guestClass, setGuestClass] = useState('9A1');
  const [guestStudentCode, setGuestStudentCode] = useState('');
  const [guestError, setGuestError] = useState('');

  // Profile View: Student self password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPwFields, setShowPwFields] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [pwFeedback, setPwFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLoginError('');
    setGuestError('');
    setShowGuestShortcut(false);
    setPwFeedback(null);
    setJustLoggedInMsg('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setLoginPassword('');

    if (isLoggedInRosterStudent) {
      setViewMode('profile');
      setStudentCodeInput(currentInfo.studentId || '');
    } else {
      setViewMode('login');
      setLoginTab(currentInfo.isGuest ? 'guest' : 'student_code');
      setStudentCodeInput(currentInfo.studentId && !currentInfo.isGuest ? currentInfo.studentId : '');
      setGuestName(currentInfo.fullName || '');
      setGuestClass(currentInfo.className || '9A1');
      setGuestStudentCode(currentInfo.isGuest ? currentInfo.studentId || '' : '');
    }

    refreshClassroomsAndStudents().catch(() => {});
  }, [isOpen, currentInfo, isLoggedInRosterStudent, refreshClassroomsAndStudents]);

  // Live student code lookup against synced classStudents
  const normTypedCode = normalizeStudentCode(studentCodeInput);
  const codeMatches = useMemo(() => {
    if (!normTypedCode) return [];
    return classStudents.filter((s) => normalizeStudentCode(s.studentId) === normTypedCode);
  }, [classStudents, normTypedCode]);

  useEffect(() => {
    if (codeMatches.length === 1) {
      setDisambiguatedClass(codeMatches[0].className);
    } else if (codeMatches.length > 1) {
      if (!codeMatches.some((m) => m.className === disambiguatedClass)) {
        setDisambiguatedClass(codeMatches[0].className);
      }
    } else {
      setDisambiguatedClass('');
    }
  }, [codeMatches, disambiguatedClass]);

  const activeRosterStudent: ClassStudentRecord | undefined = useMemo(() => {
    if (!isLoggedInRosterStudent) return undefined;
    return (
      classStudents.find((s) => currentInfo.studentDocId && s.id === currentInfo.studentDocId) ||
      classStudents.find(
        (s) =>
          normalizeStudentCode(s.studentId) === normalizeStudentCode(currentInfo.studentId) &&
          normalizeClassCode(s.className) === normalizeClassCode(currentInfo.className)
      )
    );
  }, [classStudents, currentInfo, isLoggedInRosterStudent]);

  if (!isOpen) return null;

  const previewClassForBranding =
    viewMode === 'profile'
      ? currentInfo.className
      : loginTab === 'student_code'
        ? disambiguatedClass || codeMatches[0]?.className || ''
        : guestClass;
  const matchedTeacher = resolveBrandingForClass(previewClassForBranding);

  const handleStudentCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setShowGuestShortcut(false);

    if (!normTypedCode) {
      setLoginError('Vui lòng nhập Mã số học sinh của bạn (ví dụ: 9A1_01).');
      return;
    }
    if (!loginPassword.trim()) {
      setLoginError('Vui lòng nhập mật khẩu (mặc định do giáo viên tạo hoặc mật khẩu đã đổi).');
      return;
    }

    setIsLoggingIn(true);
    try {
      let result = verifyStudentLoginByCode({
        studentCode: normTypedCode,
        className: disambiguatedClass || undefined,
        password: loginPassword,
        roster: classStudents,
      });

      if (!result.ok && result.notFound) {
        const freshCloudRoster = await fetchClassStudentsFromCloud();
        if (freshCloudRoster.length > 0) {
          result = verifyStudentLoginByCode({
            studentCode: normTypedCode,
            className: disambiguatedClass || undefined,
            password: loginPassword,
            roster: freshCloudRoster,
          });
        }
      }

      if (!result.ok) {
        setLoginError(result.error);
        if (result.notFound) {
          setShowGuestShortcut(true);
        }
        if (result.multipleMatches && result.multipleMatches.length > 0) {
          setDisambiguatedClass(result.multipleMatches[0].className);
        }
        return;
      }

      onSave(result.studentInfo);
      setLoginPassword('');
      refreshClassroomsAndStudents().catch(() => {});

      if (requiredBeforeExam) {
        onClose();
      } else {
        setJustLoggedInMsg(
          `Đăng nhập thành công! Xin chào ${result.matchedStudent.fullName} (Lớp ${result.matchedStudent.className}). Bạn có thể đổi mật khẩu bên dưới hoặc bấm Hoàn tất.`
        );
        setViewMode('profile');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGuestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGuestError('');

    const cleanName = guestName.trim();
    const rawClass = guestClass.trim();
    const cleanClass =
      rawClass.toLowerCase() === 'tự do' || rawClass.toLowerCase() === 'tu do'
        ? 'Tự do'
        : normalizeClassCode(rawClass) || rawClass.toUpperCase().slice(0, 30);

    if (!cleanName) {
      setGuestError('Vui lòng nhập Họ và tên học sinh.');
      return;
    }
    if (!cleanClass) {
      setGuestError('Vui lòng nhập hoặc chọn Lớp học (ví dụ: 9A1 hoặc Tự do).');
      return;
    }

    const cleanCode = guestStudentCode.trim()
      ? normalizeStudentCode(guestStudentCode)
      : `TD-${Math.floor(1000 + Math.random() * 9000)}`;

    const guestInfo: StudentInfo = {
      fullName: cleanName.slice(0, 100),
      className: cleanClass.slice(0, 30),
      studentId: cleanCode,
      registeredAt: currentInfo.registeredAt || new Date().toISOString(),
      verified: false,
      isGuest: true,
    };

    onSave(guestInfo);
    onClose();
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwFeedback(null);

    const targetDocId = activeRosterStudent?.id || currentInfo.studentDocId;
    if (!targetDocId) {
      setPwFeedback({
        type: 'error',
        text: 'Không tìm thấy hồ sơ lớp để đổi mật khẩu. Vui lòng đăng xuất và đăng nhập lại bằng Mã số học sinh.',
      });
      return;
    }

    if (!currentPassword.trim()) {
      setPwFeedback({ type: 'error', text: 'Vui lòng nhập mật khẩu hiện tại.' });
      return;
    }
    if (newPassword.trim().length < 4 || newPassword.trim().length > 40) {
      setPwFeedback({
        type: 'error',
        text: 'Mật khẩu mới phải có từ 4 đến 40 ký tự.',
      });
      return;
    }
    if (newPassword.trim() !== confirmNewPassword.trim()) {
      setPwFeedback({
        type: 'error',
        text: 'Xác nhận mật khẩu mới chưa khớp. Vui lòng nhập lại.',
      });
      return;
    }

    setIsChangingPassword(true);
    try {
      await changeStudentOwnPassword({
        studentDocId: targetDocId,
        currentPassword,
        newPassword,
      });
      await refreshClassroomsAndStudents().catch(() => {});
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setJustLoggedInMsg('');
      setPwFeedback({
        type: 'success',
        text: 'Đã đổi mật khẩu thành công! Từ lần đăng nhập sau, hãy dùng mật khẩu mới này.',
      });
    } catch (err) {
      setPwFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Không thể đổi mật khẩu lúc này. Vui lòng thử lại.',
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleClearStudentSession = () => {
    onSave({
      fullName: '',
      className: '',
      studentId: '',
      verified: false,
      isGuest: false,
    });
    setStudentCodeInput('');
    setLoginPassword('');
    setGuestName('');
    setGuestClass('9A1');
    setGuestStudentCode('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setPwFeedback(null);
    setJustLoggedInMsg('');
    setViewMode('login');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-100 overflow-hidden my-auto">
        {/* Header */}
        <div className="bg-linear-to-r from-blue-700 to-indigo-800 p-5 sm:p-6 text-white text-center relative">
          <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-2.5 backdrop-blur-md border border-white/20">
            {viewMode === 'profile' ? (
              <ShieldCheck className="w-6 h-6 text-emerald-300" />
            ) : (
              <User className="w-6 h-6 text-white" />
            )}
          </div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight">
            {viewMode === 'profile'
              ? 'Tài Khoản Học Sinh & Đổi Mật Khẩu'
              : 'Đăng Nhập Học Sinh'}
          </h2>
          <p className="text-blue-100 text-xs mt-1">
            {viewMode === 'profile'
              ? 'Xem thông tin lớp học và tự đổi mật khẩu cá nhân của bạn'
              : requiredBeforeExam
                ? 'Đăng nhập bằng Mã HS + Mật khẩu hoặc khai báo Học sinh tự do trước khi vào thi'
                : 'Đăng nhập bằng Mã số học sinh hoặc khai báo nhanh cho Học sinh tự do'}
          </p>
        </div>

        {/* Logged-in Roster Student Profile & Password Change View */}
        {viewMode === 'profile' && isLoggedInRosterStudent ? (
          <div className="p-5 sm:p-6 space-y-4">
            {justLoggedInMsg && (
              <div className="flex items-start gap-2 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed font-medium">{justLoggedInMsg}</span>
              </div>
            )}

            {/* Student Card */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-blue-700 text-white flex items-center justify-center font-extrabold text-base shrink-0">
                  {currentInfo.fullName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-slate-900 truncate">
                    {currentInfo.fullName}
                  </div>
                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                    <span>
                      Mã HS:{' '}
                      <strong className="font-mono text-blue-700">{currentInfo.studentId}</strong>
                    </span>
                    <span>•</span>
                    <span>
                      Lớp: <strong className="text-slate-900">{currentInfo.className}</strong>
                    </span>
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold shrink-0">
                <UserCheck className="w-3.5 h-3.5" />
                <span>Đã xác thực</span>
              </span>
            </div>

            {/* Self Password Change Form */}
            <form
              onSubmit={handleChangeOwnPassword}
              className="p-4 rounded-2xl border border-indigo-200/80 bg-indigo-50/40 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-950 uppercase tracking-wider">
                  <Lock className="w-3.5 h-3.5 text-indigo-700" />
                  <span>Đổi mật khẩu cá nhân</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPwFields((v) => !v)}
                  className="text-[11px] font-semibold text-indigo-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {showPwFields ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showPwFields ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}</span>
                </button>
              </div>

              {pwFeedback && (
                <div
                  className={`flex items-start gap-2 p-2.5 rounded-xl border text-xs ${
                    pwFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
                >
                  {pwFeedback.type === 'success' ? (
                    <CheckCircle className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span className="leading-relaxed">{pwFeedback.text}</span>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Mật khẩu hiện tại <span className="text-rose-500">*</span>
                </label>
                <input
                  type={showPwFields ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder={`Nhập mật khẩu hiện tại (vd: ${DEFAULT_STUDENT_PASSWORD} hoặc Mã HS)`}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Mật khẩu mới <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type={showPwFields ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Từ 4 ký tự trở lên..."
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Nhập lại mật khẩu mới <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type={showPwFields ? 'text' : 'password'}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới..."
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-500">
                  Quên mật khẩu? Nhờ giáo viên cấp lại ở mục Quản lý lớp.
                </span>
                <button
                  type="submit"
                  disabled={isChangingPassword}
                  className="px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
                >
                  {isChangingPassword ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <KeyRound className="w-3.5 h-3.5" />
                  )}
                  <span>{isChangingPassword ? 'Đang lưu...' : 'Đổi mật khẩu'}</span>
                </button>
              </div>
            </form>

            {/* Footer actions */}
            <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleClearStudentSession}
                className="px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Đăng xuất / Đổi tài khoản</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-xl shadow-sm transition cursor-pointer"
              >
                Hoàn tất
              </button>
            </div>
          </div>
        ) : (
          /* Login / Free Student Declaration View */
          <div className="p-5 sm:p-6 space-y-4">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200/80">
              <button
                type="button"
                onClick={() => {
                  setLoginTab('student_code');
                  setLoginError('');
                  setGuestError('');
                }}
                className={`py-2 px-2.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  loginTab === 'student_code'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5 shrink-0" />
                <span>Đăng nhập bằng Mã HS</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginTab('guest');
                  setLoginError('');
                  setGuestError('');
                }}
                className={`py-2 px-2.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  loginTab === 'guest'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Học sinh tự do</span>
              </button>
            </div>

            {loginTab === 'student_code' ? (
              <form onSubmit={handleStudentCodeSubmit} className="space-y-4">
                {loginError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{loginError}</span>
                    </div>
                    {showGuestShortcut && (
                      <button
                        type="button"
                        onClick={() => {
                          setLoginTab('guest');
                          setLoginError('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-emerald-700 font-bold text-[11px] hover:bg-emerald-50 transition cursor-pointer"
                      >
                        Chuyển sang Khai báo Học sinh tự do (không cần mật khẩu) →
                      </button>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Mã số học sinh <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Hash className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={studentCodeInput}
                      onChange={(e) => {
                        setStudentCodeInput(e.target.value.toUpperCase());
                        if (loginError) setLoginError('');
                      }}
                      placeholder="Nhập mã HS giáo viên cấp (vd: 9A1_01, HS9001)"
                      className="w-full pl-9 pr-3 py-2.5 text-sm font-mono font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white uppercase"
                      autoFocus
                    />
                  </div>

                  {codeMatches.length === 1 && (
                    <div className="mt-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        Tìm thấy: <strong>{codeMatches[0].fullName}</strong> · Lớp{' '}
                        <strong>{codeMatches[0].className}</strong>
                      </span>
                    </div>
                  )}

                  {codeMatches.length > 1 && (
                    <div className="mt-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                      <div className="text-[11px] font-bold text-amber-900">
                        Mã số {normTypedCode} có ở nhiều lớp — vui lòng chọn đúng lớp của bạn:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {codeMatches.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setDisambiguatedClass(m.className)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                              disambiguatedClass === m.className
                                ? 'bg-blue-700 text-white border-blue-700'
                                : 'bg-white text-slate-700 border-amber-200 hover:bg-amber-100'
                            }`}
                          >
                            {m.className} ({m.fullName})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Mật khẩu <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => {
                        setLoginPassword(e.target.value);
                        if (loginError) setLoginError('');
                      }}
                      placeholder={`Mật khẩu mặc định (vd: ${DEFAULT_STUDENT_PASSWORD} hoặc Mã HS) hay MK đã đổi`}
                      className="w-full pl-9 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                      title={showLoginPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showLoginPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                    Sau khi đăng nhập, bạn có thể tự đổi mật khẩu mới. Nếu quên mật khẩu, liên hệ
                    giáo viên để được cấp lại.
                  </p>
                </div>

                <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    {currentInfo.fullName && (
                      <button
                        type="button"
                        onClick={handleClearStudentSession}
                        className="px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Xóa phiên hiện tại</span>
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2 ml-auto">
                    {!requiredBeforeExam && (
                      <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                      >
                        Hủy bỏ
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isLoggingIn}
                      className="px-5 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-xl shadow-md transition inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {isLoggingIn ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle className="w-4 h-4" />
                      )}
                      <span>{isLoggingIn ? 'Đang kiểm tra...' : 'Đăng nhập'}</span>
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              /* Tab 2: Free / Unlisted Student (Name + Class only, no password) */
              <form onSubmit={handleGuestSubmit} className="space-y-4">
                <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 text-emerald-900 text-xs leading-relaxed">
                  Dành cho <strong>học sinh tự do</strong> hoặc chưa có tên trong danh sách lớp. Chỉ
                  cần khai báo <strong>Họ tên</strong> và <strong>Lớp</strong> để làm bài kiểm tra
                  online — <strong>không cần mật khẩu</strong>.
                </div>

                {guestError && (
                  <div className="flex items-start gap-2 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{guestError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Họ và tên <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Ví dụ: Nguyễn Văn An"
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                      autoFocus
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Lớp học <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 mb-2 max-h-24 overflow-y-auto pr-0.5">
                    <button
                      type="button"
                      onClick={() => setGuestClass('Tự do')}
                      className={`py-1.5 px-1 text-xs font-bold rounded-lg border transition cursor-pointer ${
                        guestClass.trim().toLowerCase() === 'tự do'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      Tự do
                    </button>
                    {classrooms.map((c) => {
                      const isSel = normalizeClassCode(guestClass) === c.className;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setGuestClass(c.className)}
                          className={`py-1.5 px-1 text-xs font-semibold rounded-lg border transition cursor-pointer ${
                            isSel
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {c.className}
                        </button>
                      );
                    })}
                  </div>
                  <div className="relative">
                    <School className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={guestClass}
                      onChange={(e) => setGuestClass(e.target.value)}
                      placeholder="Nhập lớp (vd: 9A1, 9B2 hoặc Tự do)..."
                      className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Mã học sinh / SBD (không bắt buộc)
                  </label>
                  <div className="relative">
                    <Hash className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={guestStudentCode}
                      onChange={(e) => setGuestStudentCode(e.target.value)}
                      placeholder="Để trống nếu không có"
                      className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    {currentInfo.fullName && (
                      <button
                        type="button"
                        onClick={handleClearStudentSession}
                        className="px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Đăng xuất</span>
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2 ml-auto">
                    {!requiredBeforeExam && (
                      <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                      >
                        Hủy bỏ
                      </button>
                    )}
                    <button
                      type="submit"
                      className="px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md transition inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>Xác nhận tham gia</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}

        <div className="p-3 bg-slate-50 border-t border-slate-100 text-center text-[11px] text-slate-500">
          {matchedTeacher.isPersonalized ? (
            <span>
              {matchedTeacher.schoolName ? `${matchedTeacher.schoolName} • ` : ''}
              Giáo viên phụ trách lớp {previewClassForBranding}:{' '}
              <strong className="text-slate-700">{matchedTeacher.displayName}</strong>
            </span>
          ) : (
            <span>
              {SYSTEM_BRAND_NAME} • Hỗ trợ đăng nhập theo Mã HS và khai báo Học sinh tự do
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
