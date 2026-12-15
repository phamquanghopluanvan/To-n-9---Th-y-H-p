import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ADMIN_EMAIL,
  ManagedUserRecord,
  parseClassList,
  useAuth,
} from '../contexts/AuthContext';
import {
  DEFAULT_CLASS_LIST,
  TeacherAccountRecord,
  TeacherPasswordMode,
} from '../types/math';
import {
  DEFAULT_TEACHER_PASSWORD,
  getDisplayTeacherPasswordHint,
  normalizeTeacherUsername,
} from '../services/teacherAccountService';
import {
  UserPlus,
  ShieldCheck,
  GraduationCap,
  RefreshCw,
  Trash2,
  Edit3,
  Check,
  X,
  User,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  Loader2,
  School,
  Building2,
  MapPin,
  Briefcase,
  Lock,
  Copy,
  Eye,
  EyeOff,
  RotateCcw,
} from 'lucide-react';

const PRESET_CLASSES = [...DEFAULT_CLASS_LIST];

export const TeacherManagementPanel: React.FC = () => {
  const {
    user,
    isAdmin,
    classrooms,
    myTeacherProfile,
    fetchAdminDirectory,
    createTeacherAccountByAdmin,
    updateTeacherAccountByAdmin,
    resetTeacherPasswordByAdmin,
    deleteTeacherAccountByAdmin,
    updateTeacherProfileByAdmin,
  } = useAuth();

  const availableClassPresets = useMemo(
    () =>
      Array.from(
        new Set([...PRESET_CLASSES, ...classrooms.map((c) => c.className)])
      ),
    [classrooms]
  );

  const [users, setUsers] = useState<ManagedUserRecord[]>([]);
  const [teacherAccounts, setTeacherAccounts] = useState<TeacherAccountRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Create teacher account form state
  const [usernameInput, setUsernameInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [passwordMode, setPasswordMode] = useState<TeacherPasswordMode>('123456');
  const [customPasswordInput, setCustomPasswordInput] = useState('');
  const [showCreatePw, setShowCreatePw] = useState(false);
  const [schoolInput, setSchoolInput] = useState('');
  const [departmentInput, setDepartmentInput] = useState('');
  const [addressInput, setAddressInput] = useState('');
  const [classesInput, setClassesInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [credentialCard, setCredentialCard] = useState<{
    username: string;
    displayName: string;
    password: string;
    actionLabel: string;
  } | null>(null);
  const [copiedCred, setCopiedCred] = useState(false);

  // Inline edit state (key is 'admin' or teacherAccount.id)
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingNameText, setEditingNameText] = useState('');
  const [editingSchoolText, setEditingSchoolText] = useState('');
  const [editingDepartmentText, setEditingDepartmentText] = useState('');
  const [editingAddressText, setEditingAddressText] = useState('');
  const [editingClassesText, setEditingClassesText] = useState('');
  const [editingStatus, setEditingStatus] = useState<'active' | 'disabled'>('active');
  const [savingEditKey, setSavingEditKey] = useState<string | null>(null);

  // Inline password reset state
  const [resetKey, setResetKey] = useState<string | null>(null);
  const [resetMode, setResetMode] = useState<TeacherPasswordMode>('123456');
  const [resetCustomPw, setResetCustomPw] = useState('');
  const [showResetPw, setShowResetPw] = useState(false);
  const [resettingKey, setResettingKey] = useState<string | null>(null);

  // Inline delete confirmation state
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  const loadDirectory = useCallback(async () => {
    if (!isAdmin) return;
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await fetchAdminDirectory();
      setUsers(data.users);
      setTeacherAccounts(data.teacherAccounts);
    } catch (err) {
      console.error('Load admin directory failed:', err);
      setLoadError('Không thể tải danh sách tài khoản Giáo viên từ Firebase Firestore.');
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin, fetchAdminDirectory]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  const adminRow = useMemo(() => {
    const adminUser = users.find((u) => u.email === ADMIN_EMAIL || u.role === 'admin');
    const displayName =
      adminUser?.displayName ||
      (user?.email?.toLowerCase() === ADMIN_EMAIL
        ? myTeacherProfile?.displayName || user.displayName
        : '') ||
      'Quản trị viên (Admin)';
    return {
      key: 'admin',
      email: ADMIN_EMAIL,
      uid: adminUser?.uid || (user?.email?.toLowerCase() === ADMIN_EMAIL ? user.uid : undefined),
      displayName,
      schoolName: adminUser?.schoolName || myTeacherProfile?.schoolName || '',
      department: adminUser?.department || myTeacherProfile?.department || '',
      address: adminUser?.address || myTeacherProfile?.address || '',
      photoURL: adminUser?.photoURL,
    };
  }, [users, user, myTeacherProfile]);

  const togglePresetClass = (cls: string) => {
    const current = parseClassList(classesInput);
    const exists = current.includes(cls);
    const next = exists ? current.filter((c) => c !== cls) : [...current, cls];
    setClassesInput(next.join(', '));
  };

  const toggleEditPresetClass = (cls: string) => {
    const current = parseClassList(editingClassesText);
    const exists = current.includes(cls);
    const next = exists ? current.filter((c) => c !== cls) : [...current, cls];
    setEditingClassesText(next.join(', '));
  };

  const handleCopyCredentials = async () => {
    if (!credentialCard) return;
    const text = `Tài khoản Giáo viên Toán 9:\n- Tên đăng nhập (User): ${credentialCard.username}\n- Mật khẩu: ${credentialCard.password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCred(true);
      window.setTimeout(() => setCopiedCred(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setCredentialCard(null);

    const normUser = normalizeTeacherUsername(usernameInput);
    if (!normUser || normUser.length < 3) {
      setFeedback({
        type: 'error',
        text: 'Tên đăng nhập (User) phải có ít nhất 3 ký tự (chữ thường không dấu, số, _ hoặc -).',
      });
      return;
    }
    if (!nameInput.trim()) {
      setFeedback({ type: 'error', text: 'Vui lòng nhập Tên hiển thị giáo viên.' });
      return;
    }
    if (passwordMode === 'custom' && customPasswordInput.trim().length < 4) {
      setFeedback({
        type: 'error',
        text: 'Mật khẩu tùy chỉnh phải có ít nhất 4 ký tự.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const parsedClasses = parseClassList(classesInput);
      const created = await createTeacherAccountByAdmin({
        username: normUser,
        displayName: nameInput.trim(),
        passwordMode,
        customPassword: customPasswordInput.trim(),
        schoolName: schoolInput.trim(),
        department: departmentInput.trim(),
        address: addressInput.trim(),
        managedClasses: parsedClasses,
      });

      const issuedPw =
        passwordMode === 'username'
          ? created.username
          : passwordMode === 'custom'
            ? customPasswordInput.trim()
            : DEFAULT_TEACHER_PASSWORD;

      setCredentialCard({
        username: created.username,
        displayName: created.displayName,
        password: issuedPw,
        actionLabel: 'Đã tạo tài khoản Giáo viên mới',
      });
      setFeedback({
        type: 'success',
        text: `Đã tạo tài khoản Giáo viên "${created.displayName}" (User: ${created.username}). Giáo viên có thể đăng nhập ngay và tự đổi mật khẩu trong hồ sơ cá nhân.`,
      });

      setUsernameInput('');
      setNameInput('');
      setCustomPasswordInput('');
      setPasswordMode('123456');
      setSchoolInput('');
      setDepartmentInput('');
      setAddressInput('');
      setClassesInput('');
      await loadDirectory();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể tạo tài khoản Giáo viên lúc này.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenAdminEdit = () => {
    setEditingKey('admin');
    setResetKey(null);
    setConfirmDeleteKey(null);
    setEditingNameText(adminRow.displayName || '');
    setEditingSchoolText(adminRow.schoolName || '');
    setEditingDepartmentText(adminRow.department || '');
    setEditingAddressText(adminRow.address || '');
    setEditingClassesText('');
  };

  const handleOpenTeacherEdit = (acc: TeacherAccountRecord) => {
    setEditingKey(acc.id);
    setResetKey(null);
    setConfirmDeleteKey(null);
    setEditingNameText(acc.displayName || '');
    setEditingSchoolText(acc.schoolName || '');
    setEditingDepartmentText(acc.department || '');
    setEditingAddressText(acc.workplaceAddress || '');
    setEditingClassesText(acc.managedClasses.join(', '));
    setEditingStatus(acc.status);
  };

  const handleSaveEdit = async (key: string) => {
    setFeedback(null);
    if (!editingNameText.trim()) {
      setFeedback({ type: 'error', text: 'Tên hiển thị không được để trống.' });
      return;
    }

    setSavingEditKey(key);
    try {
      if (key === 'admin') {
        await updateTeacherProfileByAdmin({
          email: adminRow.email,
          uid: adminRow.uid,
          displayName: editingNameText.trim(),
          schoolName: editingSchoolText.trim(),
          department: editingDepartmentText.trim(),
          address: editingAddressText.trim(),
        });
        setFeedback({
          type: 'success',
          text: `Đã cập nhật hồ sơ Quản trị viên (${editingNameText.trim()}).`,
        });
      } else {
        const parsedClasses = parseClassList(editingClassesText);
        await updateTeacherAccountByAdmin({
          id: key,
          displayName: editingNameText.trim(),
          schoolName: editingSchoolText.trim(),
          department: editingDepartmentText.trim(),
          address: editingAddressText.trim(),
          managedClasses: parsedClasses,
          status: editingStatus,
        });
        setFeedback({
          type: 'success',
          text: `Đã cập nhật hồ sơ & lớp phụ trách cho ${editingNameText.trim()}.`,
        });
      }
      setEditingKey(null);
      await loadDirectory();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể cập nhật thông tin giáo viên.',
      });
    } finally {
      setSavingEditKey(null);
    }
  };

  const handleOpenResetPassword = (acc: TeacherAccountRecord) => {
    setResetKey(acc.id);
    setEditingKey(null);
    setConfirmDeleteKey(null);
    setResetMode('123456');
    setResetCustomPw('');
    setShowResetPw(false);
  };

  const handleConfirmResetPassword = async (acc: TeacherAccountRecord) => {
    setFeedback(null);
    setCredentialCard(null);
    if (resetMode === 'custom' && resetCustomPw.trim().length < 4) {
      setFeedback({ type: 'error', text: 'Mật khẩu cấp lại phải có ít nhất 4 ký tự.' });
      return;
    }
    setResettingKey(acc.id);
    try {
      const issuedPw = await resetTeacherPasswordByAdmin({
        id: acc.id,
        passwordMode: resetMode,
        customPassword: resetCustomPw.trim(),
      });
      setResetKey(null);
      setResetCustomPw('');
      setCredentialCard({
        username: acc.username,
        displayName: acc.displayName,
        password: issuedPw,
        actionLabel: 'Đã cấp lại mật khẩu Giáo viên',
      });
      setFeedback({
        type: 'success',
        text: `Đã đặt lại mật khẩu cho "${acc.displayName}" (@${acc.username}). Mật khẩu mới: ${issuedPw}.`,
      });
      await loadDirectory();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể cấp lại mật khẩu giáo viên.',
      });
    } finally {
      setResettingKey(null);
    }
  };

  const handleDeleteTeacher = async (acc: TeacherAccountRecord) => {
    setFeedback(null);
    setDeletingKey(acc.id);
    try {
      await deleteTeacherAccountByAdmin(acc.id);
      setConfirmDeleteKey(null);
      setFeedback({
        type: 'success',
        text: `Đã xóa tài khoản Giáo viên "${acc.displayName}" (@${acc.username}).`,
      });
      await loadDirectory();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể xóa tài khoản Giáo viên.',
      });
    } finally {
      setDeletingKey(null);
    }
  };

  if (!isAdmin) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-sm text-slate-600">
        Chỉ tài khoản Quản trị viên (<strong>{ADMIN_EMAIL}</strong>) mới có quyền quản lý và cấp lại
        mật khẩu cho tài khoản Giáo viên.
      </div>
    );
  }

  const activeTeacherCount = teacherAccounts.filter((t) => t.status === 'active').length;
  const disabledTeacherCount = teacherAccounts.filter((t) => t.status === 'disabled').length;
  const normalizedUsernamePreview = normalizeTeacherUsername(usernameInput);

  return (
    <div className="space-y-6">
      {/* KPI Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Quản trị viên (Admin)
            </div>
            <div className="text-xl font-black text-indigo-700 mt-1 tabular-nums">1 tài khoản</div>
            <div className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[220px]">
              {ADMIN_EMAIL}
            </div>
          </div>
          <ShieldCheck className="w-8 h-8 text-indigo-600/80 shrink-0" />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Tài khoản Giáo viên (User/MK)
            </div>
            <div className="text-xl font-black text-emerald-700 mt-1 tabular-nums">
              {teacherAccounts.length} giáo viên
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {activeTeacherCount} hoạt động · {disabledTeacherCount} tạm khóa
            </div>
          </div>
          <GraduationCap className="w-8 h-8 text-emerald-600/80 shrink-0" />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Cơ chế bảo mật
            </div>
            <div className="text-base font-extrabold text-slate-900 mt-1">
              User + Mật khẩu riêng
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              GV tự đổi MK · Admin reset khi quên
            </div>
          </div>
          <KeyRound className="w-8 h-8 text-blue-600/80 shrink-0" />
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-start gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          )}
          <span className="font-medium leading-relaxed">{feedback.text}</span>
        </div>
      )}

      {/* Issued / Reset Credentials Card */}
      {credentialCard && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 text-xs text-blue-950">
            <div className="font-extrabold flex items-center gap-1.5 text-blue-800">
              <KeyRound className="w-4 h-4" />
              <span>
                {credentialCard.actionLabel}: {credentialCard.displayName}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                Tên đăng nhập (User):{' '}
                <strong className="font-mono bg-white px-2 py-0.5 rounded-md border border-blue-200">
                  {credentialCard.username}
                </strong>
              </span>
              <span>
                Mật khẩu:{' '}
                <strong className="font-mono bg-white px-2 py-0.5 rounded-md border border-blue-200">
                  {credentialCard.password}
                </strong>
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopyCredentials}
            className="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            {copiedCred ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedCred ? 'Đã sao chép' : 'Sao chép thông tin'}</span>
          </button>
        </div>
      )}

      {/* Create Teacher Account Form */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-blue-700" />
              <span>Tạo tài khoản Giáo viên (User &amp; Mật khẩu)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Không cần Gmail giáo viên. Admin cấp User và mật khẩu ban đầu; giáo viên dùng tài khoản
              này đăng nhập, tự đổi mật khẩu và quản lý lớp học / tổ chức thi online riêng.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Tên đăng nhập (User) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="Ví dụ: gv_minh hoặc toan_lan"
                  className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900"
                />
              </div>
              {usernameInput.trim() && (
                <p className="text-[11px] text-slate-500 mt-1">
                  User lưu hệ thống:{' '}
                  <span className="font-mono font-bold text-slate-800">
                    {normalizedUsernamePreview || '—'}
                  </span>{' '}
                  (chữ thường không dấu, số, _ hoặc -)
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Tên hiển thị giáo viên <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Ví dụ: Cô Nguyễn Thị Minh"
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900"
              />
            </div>
          </div>

          {/* Initial Password Mode */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Mật khẩu khởi tạo ban đầu
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setPasswordMode('123456')}
                className={`px-3 py-2 rounded-xl text-xs font-bold border text-left transition cursor-pointer ${
                  passwordMode === '123456'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Mặc định: {DEFAULT_TEACHER_PASSWORD}
              </button>
              <button
                type="button"
                onClick={() => setPasswordMode('username')}
                className={`px-3 py-2 rounded-xl text-xs font-bold border text-left transition cursor-pointer ${
                  passwordMode === 'username'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Giống Tên đăng nhập (User)
              </button>
              <button
                type="button"
                onClick={() => setPasswordMode('custom')}
                className={`px-3 py-2 rounded-xl text-xs font-bold border text-left transition cursor-pointer ${
                  passwordMode === 'custom'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Tự nhập mật khẩu
              </button>
            </div>

            {passwordMode === 'custom' && (
              <div className="relative max-w-sm">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showCreatePw ? 'text' : 'password'}
                  required
                  value={customPasswordInput}
                  onChange={(e) => setCustomPasswordInput(e.target.value)}
                  placeholder="Nhập mật khẩu khởi tạo (từ 4 ký tự)..."
                  className="w-full pl-10 pr-10 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setShowCreatePw((p) => !p)}
                  className="p-1 text-slate-400 hover:text-slate-700 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  {showCreatePw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Đơn vị / Trường
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={schoolInput}
                  onChange={(e) => setSchoolInput(e.target.value)}
                  placeholder="Ví dụ: Trường THCS..."
                  className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Tổ chuyên môn
              </label>
              <div className="relative">
                <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={departmentInput}
                  onChange={(e) => setDepartmentInput(e.target.value)}
                  placeholder="Ví dụ: Tổ Toán - Tin"
                  className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Địa chỉ
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={addressInput}
                  onChange={(e) => setAddressInput(e.target.value)}
                  placeholder="Ví dụ: Quận 1, TP. Hồ Chí Minh"
                  className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Các lớp phụ trách (cách nhau bằng dấu phẩy — giáo viên cũng có thể tự cập nhật sau)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {availableClassPresets.map((cls) => {
                const selected = parseClassList(classesInput).includes(cls);
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => togglePresetClass(cls)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                      selected
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {cls}
                  </button>
                );
              })}
            </div>
            <div className="relative">
              <School className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={classesInput}
                onChange={(e) => setClassesInput(e.target.value)}
                placeholder="Ví dụ: 9A1, 9A2, 9A5"
                className="w-full pl-10 pr-3.5 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white text-slate-900"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-bold text-xs shadow-sm transition flex items-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang tạo tài khoản...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Tạo tài khoản Giáo viên</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Admin + Teacher Accounts Table */}
      <section className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Danh sách Quản trị viên &amp; Giáo viên ({1 + teacherAccounts.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Chỉnh sửa hồ sơ, phân công lớp, khóa/mở khóa hoặc cấp lại mật khẩu khi giáo viên quên.
            </p>
          </div>
          <button
            type="button"
            onClick={loadDirectory}
            disabled={isLoading}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>

        {loadError && (
          <div className="m-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-5">Giáo viên / User</th>
                <th className="py-3.5 px-4">Trạng thái &amp; Mật khẩu</th>
                <th className="py-3.5 px-4">Lớp phụ trách</th>
                <th className="py-3.5 px-5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {/* Row 1: Default Admin */}
              <tr className="bg-indigo-50/20 hover:bg-indigo-50/40 transition">
                <td className="py-3.5 px-5">
                  <div className="flex items-center gap-3">
                    {adminRow.photoURL ? (
                      <img
                        src={adminRow.photoURL}
                        alt={adminRow.displayName}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-xl object-cover shrink-0 border border-slate-200"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-xl bg-indigo-700 text-white font-bold flex items-center justify-center shrink-0">
                        {adminRow.displayName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{adminRow.displayName}</div>
                      <div className="text-[11px] text-slate-500 font-mono truncate">
                        {adminRow.email}
                      </div>
                      {(adminRow.schoolName || adminRow.department || adminRow.address) && (
                        <div className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[260px]">
                          {[adminRow.department, adminRow.schoolName, adminRow.address]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-[11px]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Admin mặc định (Google)</span>
                  </span>
                </td>
                <td className="py-3.5 px-4">
                  <span className="text-[11px] font-semibold text-indigo-700">
                    Toàn trường (Tất cả các lớp)
                  </span>
                </td>
                <td className="py-3.5 px-5 text-right">
                  {editingKey !== 'admin' && (
                    <button
                      type="button"
                      onClick={handleOpenAdminEdit}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Sửa hồ sơ</span>
                    </button>
                  )}
                </td>
              </tr>

              {editingKey === 'admin' && (
                <tr className="bg-blue-50/40">
                  <td colSpan={4} className="px-5 py-4">
                    <div className="bg-white rounded-2xl border border-blue-200 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-900">
                          Chỉnh sửa hồ sơ Admin ({adminRow.email})
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingKey(null)}
                          className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <input
                          type="text"
                          value={editingNameText}
                          onChange={(e) => setEditingNameText(e.target.value)}
                          placeholder="Tên hiển thị *"
                          className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          value={editingSchoolText}
                          onChange={(e) => setEditingSchoolText(e.target.value)}
                          placeholder="Đơn vị / Trường"
                          className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          value={editingDepartmentText}
                          onChange={(e) => setEditingDepartmentText(e.target.value)}
                          placeholder="Tổ chuyên môn"
                          className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                        />
                        <input
                          type="text"
                          value={editingAddressText}
                          onChange={(e) => setEditingAddressText(e.target.value)}
                          placeholder="Địa chỉ"
                          className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingKey(null)}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold text-xs cursor-pointer"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          disabled={savingEditKey === 'admin'}
                          onClick={() => handleSaveEdit('admin')}
                          className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {savingEditKey === 'admin' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          <span>Lưu hồ sơ</span>
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              )}

              {/* Teacher Account Rows */}
              {teacherAccounts.map((acc) => {
                const isEditing = editingKey === acc.id;
                const isResetting = resetKey === acc.id;
                const isConfirmDelete = confirmDeleteKey === acc.id;

                return (
                  <React.Fragment key={acc.id}>
                    <tr className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-xl font-bold flex items-center justify-center shrink-0 ${
                              acc.status === 'active'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-slate-200 text-slate-500'
                            }`}
                          >
                            {(acc.displayName || acc.username).charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{acc.displayName}</div>
                            <div className="text-[11px] text-blue-700 font-mono font-bold truncate">
                              User: {acc.username}
                            </div>
                            {(acc.schoolName || acc.department || acc.workplaceAddress) && (
                              <div className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[260px]">
                                {[acc.department, acc.schoolName, acc.workplaceAddress]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 space-y-1">
                        <div>
                          {acc.status === 'active' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px]">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Hoạt động</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px]">
                              <Lock className="w-3 h-3" />
                              <span>Tạm khóa</span>
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          MK:{' '}
                          <span className="font-mono font-semibold text-slate-700">
                            {getDisplayTeacherPasswordHint(acc)}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {acc.managedClasses.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {acc.managedClasses.map((cls) => (
                              <span
                                key={cls}
                                className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200 font-bold text-[11px]"
                              >
                                {cls}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Chưa gán lớp</span>
                        )}
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {!isEditing && (
                            <button
                              type="button"
                              onClick={() => handleOpenTeacherEdit(acc)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Sửa</span>
                            </button>
                          )}

                          {!isResetting && (
                            <button
                              type="button"
                              onClick={() => handleOpenResetPassword(acc)}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                              title="Cấp lại mật khẩu nếu giáo viên quên"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Reset MK</span>
                            </button>
                          )}

                          {isConfirmDelete ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={deletingKey === acc.id}
                                onClick={() => handleDeleteTeacher(acc)}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] cursor-pointer"
                              >
                                {deletingKey === acc.id ? 'Đang xóa...' : 'Xác nhận xóa'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(null)}
                                className="px-2 py-1.5 rounded-lg bg-slate-200 text-slate-700 font-semibold text-[11px] cursor-pointer"
                              >
                                Hủy
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteKey(acc.id);
                                setEditingKey(null);
                                setResetKey(null);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Xóa</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>

                    {/* Inline Edit Row */}
                    {isEditing && (
                      <tr className="bg-blue-50/40">
                        <td colSpan={4} className="px-5 py-4">
                          <div className="bg-white rounded-2xl border border-blue-200 p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-extrabold text-slate-900">
                                Chỉnh sửa tài khoản Giáo viên: @{acc.username}
                              </span>
                              <button
                                type="button"
                                onClick={() => setEditingKey(null)}
                                className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                              <div>
                                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                  Tên hiển thị *
                                </label>
                                <input
                                  type="text"
                                  value={editingNameText}
                                  onChange={(e) => setEditingNameText(e.target.value)}
                                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                  Đơn vị / Trường
                                </label>
                                <input
                                  type="text"
                                  value={editingSchoolText}
                                  onChange={(e) => setEditingSchoolText(e.target.value)}
                                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                  Tổ chuyên môn
                                </label>
                                <input
                                  type="text"
                                  value={editingDepartmentText}
                                  onChange={(e) => setEditingDepartmentText(e.target.value)}
                                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                  Trạng thái tài khoản
                                </label>
                                <select
                                  value={editingStatus}
                                  onChange={(e) =>
                                    setEditingStatus(
                                      e.target.value === 'disabled' ? 'disabled' : 'active'
                                    )
                                  }
                                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                                >
                                  <option value="active">Hoạt động (Được đăng nhập)</option>
                                  <option value="disabled">Tạm khóa (Chặn đăng nhập)</option>
                                </select>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                  Địa chỉ
                                </label>
                                <input
                                  type="text"
                                  value={editingAddressText}
                                  onChange={(e) => setEditingAddressText(e.target.value)}
                                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                  Các lớp phụ trách (cách nhau bằng dấu phẩy)
                                </label>
                                <input
                                  type="text"
                                  value={editingClassesText}
                                  onChange={(e) => setEditingClassesText(e.target.value)}
                                  placeholder="9A1, 9A2..."
                                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {availableClassPresets.map((cls) => {
                                const selected = parseClassList(editingClassesText).includes(cls);
                                return (
                                  <button
                                    key={cls}
                                    type="button"
                                    onClick={() => toggleEditPresetClass(cls)}
                                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold border cursor-pointer ${
                                      selected
                                        ? 'bg-blue-700 text-white border-blue-700'
                                        : 'bg-slate-50 text-slate-700 border-slate-200'
                                    }`}
                                  >
                                    {cls}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setEditingKey(null)}
                                className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs cursor-pointer"
                              >
                                Hủy
                              </button>
                              <button
                                type="button"
                                disabled={savingEditKey === acc.id}
                                onClick={() => handleSaveEdit(acc.id)}
                                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                {savingEditKey === acc.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                )}
                                <span>Lưu thay đổi</span>
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}

                    {/* Inline Reset Password Row */}
                    {isResetting && (
                      <tr className="bg-amber-50/50">
                        <td colSpan={4} className="px-5 py-4">
                          <div className="bg-white rounded-2xl border border-amber-200 p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
                                <RotateCcw className="w-4 h-4 text-amber-600" />
                                <span>
                                  Cấp lại mật khẩu mới cho {acc.displayName} (@{acc.username})
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setResetKey(null)}
                                className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => setResetMode('123456')}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                                  resetMode === '123456'
                                    ? 'bg-amber-600 text-white border-amber-600'
                                    : 'bg-slate-50 text-slate-700 border-slate-200'
                                }`}
                              >
                                Đặt về mặc định: {DEFAULT_TEACHER_PASSWORD}
                              </button>
                              <button
                                type="button"
                                onClick={() => setResetMode('username')}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                                  resetMode === 'username'
                                    ? 'bg-amber-600 text-white border-amber-600'
                                    : 'bg-slate-50 text-slate-700 border-slate-200'
                                }`}
                              >
                                Đặt giống User ({acc.username})
                              </button>
                              <button
                                type="button"
                                onClick={() => setResetMode('custom')}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                                  resetMode === 'custom'
                                    ? 'bg-amber-600 text-white border-amber-600'
                                    : 'bg-slate-50 text-slate-700 border-slate-200'
                                }`}
                              >
                                Nhập mật khẩu mới
                              </button>
                            </div>

                            {resetMode === 'custom' && (
                              <div className="relative max-w-xs">
                                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                  type={showResetPw ? 'text' : 'password'}
                                  value={resetCustomPw}
                                  onChange={(e) => setResetCustomPw(e.target.value)}
                                  placeholder="Nhập mật khẩu mới (>= 4 ký tự)..."
                                  className="w-full pl-9 pr-9 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowResetPw((p) => !p)}
                                  className="p-1 text-slate-400 hover:text-slate-700 absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                                >
                                  {showResetPw ? (
                                    <EyeOff className="w-3.5 h-3.5" />
                                  ) : (
                                    <Eye className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            )}

                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setResetKey(null)}
                                className="px-3.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold text-xs cursor-pointer"
                              >
                                Hủy
                              </button>
                              <button
                                type="button"
                                disabled={resettingKey === acc.id}
                                onClick={() => handleConfirmResetPassword(acc)}
                                className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                {resettingKey === acc.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                )}
                                <span>Xác nhận cấp lại mật khẩu</span>
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}

              {teacherAccounts.length === 0 && !isLoading && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-xs text-slate-500">
                    Chưa có tài khoản Giáo viên nào. Hãy sử dụng biểu mẫu phía trên để tạo tài khoản
                    User &amp; Mật khẩu cho đồng nghiệp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
