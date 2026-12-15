import React from 'react';
import { StudentInfo } from '../types/math';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard,
  BookOpen,
  ClipboardCheck,
  Gamepad2,
  ShieldCheck,
  User,
  LogIn,
  LogOut,
} from 'lucide-react';

export type ActiveTab =
  | 'overview'
  | 'learning'
  | 'assessment'
  | 'math_game'
  | 'teacher_workspace';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  studentInfo: StudentInfo;
  onOpenStudentModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  studentInfo,
  onOpenStudentModal,
}) => {
  const {
    user,
    teacherSession,
    userRole,
    canAccessTeacherTools,
    myTeacherProfile,
    openLoginModal,
    signOutUser,
  } = useAuth();

  // Strictly 4 primary LMS navigation links
  const primaryNavItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'learning', label: 'Học tập', icon: BookOpen },
    { id: 'assessment', label: 'Ôn luyện & Kiểm tra', icon: ClipboardCheck },
    { id: 'math_game', label: 'Trò chơi', icon: Gamepad2 },
  ];

  const roleLabel =
    userRole === 'admin' ? 'Admin' : userRole === 'teacher' ? 'Giáo viên' : 'Học sinh';

  const isTeacherWorkspaceActive = activeTab === 'teacher_workspace';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* 3-Zone Top Bar */}
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Zone 1: Brand Identity */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="flex items-center gap-2.5 cursor-pointer shrink-0 select-none group text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-700 flex items-center justify-center text-white shadow-xs group-hover:bg-blue-800 transition">
              <span className="font-extrabold text-sm tracking-tight">T9</span>
            </div>
            <span className="font-extrabold text-sm sm:text-[15px] text-slate-950 tracking-tight whitespace-nowrap">
              Toán 9 · LMS
            </span>
          </button>

          {/* Zone 2: Primary 4-Item LMS Navigation */}
          <nav
            className="hidden md:flex items-center gap-1"
            aria-label="Điều hướng chính"
          >
            {primaryNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-blue-700'
                      : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100/70'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-blue-700' : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-3.5 right-3.5 h-0.5 rounded-full bg-blue-700" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Teacher Workspace (Authorized Only) + Account Utilities */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Dedicated Teacher Workspace Switcher — strictly hidden for students & guests */}
            {canAccessTeacherTools && (
              <button
                type="button"
                onClick={() => setActiveTab('teacher_workspace')}
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition cursor-pointer ${
                  isTeacherWorkspaceActive
                    ? 'bg-slate-950 text-white border-slate-950 shadow-xs'
                    : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border-amber-300/80'
                }`}
                title="Mở Không gian Giáo viên (Đề cương, Đề kiểm tra, Ngân hàng câu hỏi, Bảng điểm)"
              >
                <ShieldCheck
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isTeacherWorkspaceActive ? 'text-amber-300' : 'text-amber-700'
                  }`}
                />
                <span>Không gian Giáo viên</span>
              </button>
            )}

            {/* Student Class Profile Button — hidden for Admin/Teacher to avoid duplicate account cards */}
            {!canAccessTeacherTools &&
              (studentInfo.fullName ? (
                <button
                  type="button"
                  onClick={onOpenStudentModal}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 border border-slate-200/90 text-slate-800 transition group text-left cursor-pointer"
                  title="Tài khoản học sinh (bấm để xem thông tin hoặc đổi mật khẩu)"
                >
                  <div
                    className={`w-6 h-6 rounded-lg text-white flex items-center justify-center font-bold text-xs shrink-0 ${
                      studentInfo.verified && !studentInfo.isGuest ? 'bg-blue-700' : 'bg-emerald-600'
                    }`}
                  >
                    {studentInfo.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="text-left leading-tight hidden lg:block">
                    <div className="text-[11px] font-bold text-slate-900 group-hover:text-blue-700 transition truncate max-w-[100px]">
                      {studentInfo.fullName}
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium whitespace-nowrap">
                      {studentInfo.verified && !studentInfo.isGuest
                        ? `${studentInfo.studentId} · ${studentInfo.className}`
                        : `Lớp ${studentInfo.className || 'Tự do'} · Tự do`}
                    </div>
                  </div>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenStudentModal}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 border border-slate-200/90 text-slate-800 text-xs font-semibold whitespace-nowrap transition cursor-pointer"
                  title="Đăng nhập bằng Mã học sinh hoặc khai báo Học sinh tự do"
                >
                  <User className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                  <span className="hidden sm:inline">Đăng nhập HS</span>
                </button>
              ))}

            {/* Account Control (Teacher Username/Password or Admin/Student Google Auth) */}
            {user || teacherSession ? (
              <div className="flex items-center gap-1.5 pl-1.5 pr-1 py-1 rounded-xl border border-slate-200 bg-white">
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    className="w-6 h-6 rounded-lg object-cover shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-lg bg-slate-800 text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                    {(
                      myTeacherProfile?.displayName ||
                      teacherSession?.displayName ||
                      user?.displayName ||
                      'G'
                    )
                      .charAt(0)
                      .toUpperCase()}
                  </div>
                )}
                {canAccessTeacherTools ? (
                  <div className="hidden lg:block text-left leading-tight px-1 min-w-0">
                    <div className="text-[11px] font-bold text-slate-900 truncate max-w-[140px]">
                      {myTeacherProfile?.displayName ||
                        teacherSession?.displayName ||
                        user?.displayName ||
                        user?.email}
                    </div>
                    <div className="text-[10px] font-semibold text-amber-700 whitespace-nowrap">
                      {teacherSession ? `${roleLabel} · @${teacherSession.username}` : roleLabel}
                    </div>
                  </div>
                ) : (
                  <span className="hidden xl:inline text-[11px] font-semibold text-slate-700 px-1 whitespace-nowrap">
                    {roleLabel}
                  </span>
                )}
                <button
                  type="button"
                  onClick={signOutUser}
                  className="p-1 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-slate-100 transition cursor-pointer"
                  title={`Đăng xuất (${
                    teacherSession
                      ? `@${teacherSession.username}`
                      : user?.email || user?.displayName
                  } · ${roleLabel})`}
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openLoginModal('teacher')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold whitespace-nowrap shadow-xs transition cursor-pointer"
                title="Đăng nhập Giáo viên (User/Mật khẩu) hoặc Quản trị viên (Google)"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>Đăng nhập</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Navigation Strip */}
        <div className="md:hidden flex items-center gap-1.5 pb-3 overflow-x-auto no-scrollbar pt-1">
          {primaryNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                  isActive
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}

          {canAccessTeacherTools && (
            <button
              type="button"
              onClick={() => setActiveTab('teacher_workspace')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                isTeacherWorkspaceActive
                  ? 'bg-slate-950 text-white'
                  : 'bg-amber-50 text-amber-950 border border-amber-300/80'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Không gian GV</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
