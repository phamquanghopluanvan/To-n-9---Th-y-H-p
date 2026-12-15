import React from 'react';
import { GraduationCap, MapPin, School, BookCheck } from 'lucide-react';
import {
  DEFAULT_SYSTEM_BRANDING,
  SYSTEM_BRAND_NAME,
  SYSTEM_SUBTITLE,
  TeacherBranding,
} from '../utils/branding';

import { useAuth } from '../contexts/AuthContext';
import { formatVisitCount, getVisitStats, VisitStats } from '../utils/visitCounter';

interface FooterProps {
  branding?: TeacherBranding;
  visitStats?: VisitStats;
}

export const Footer: React.FC<FooterProps> = ({ branding, visitStats }) => {
  const { user, isAdmin } = useAuth();
  const isSystemAdmin = Boolean(user && isAdmin);
  const resolvedVisitStats = visitStats ?? getVisitStats();
  const b = branding || DEFAULT_SYSTEM_BRANDING;
  const year = new Date().getFullYear();

  const departmentAndSchool = b.isPersonalized
    ? [b.department || 'Giáo viên Toán 9', b.schoolName].filter(Boolean).join(' — ')
    : 'Nền tảng học tập & ôn luyện Toán 9 trực tuyến';

  const copyrightText = b.isPersonalized
    ? `© ${year} ${b.displayName}${b.schoolName ? ` — ${b.schoolName}` : ''}${b.address ? `, ${b.address}` : ''}.`
    : `© ${year} ${SYSTEM_BRAND_NAME}.`;

  return (
    <footer className="mt-16 bg-white border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          {/* Column 1: App Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                T9
              </div>
              <span className="font-extrabold text-slate-900 text-sm tracking-tight">
                {SYSTEM_BRAND_NAME}
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Giải pháp số hóa toàn diện chương trình Toán học lớp 9. Tích hợp hệ thống lý thuyết,
              tạo đề cương ôn tập, bài tập tự luyện, ma trận đề kiểm tra đánh giá năng lực và công
              cụ hỗ trợ giảng dạy hiện đại.
            </p>
          </div>

          {/* Column 2: Dynamic Teacher / System Attribution */}
          <div className="space-y-3 p-4 rounded-2xl bg-linear-to-br from-blue-50/60 to-indigo-50/40 border border-blue-100">
            <div className="flex items-center gap-2 text-xs font-bold text-blue-900 uppercase tracking-wider">
              <GraduationCap className="w-4 h-4 text-blue-600" />
              <span>
                {b.isPersonalized
                  ? 'Thông tin giáo viên & Đơn vị công tác'
                  : 'Thông tin hệ thống học tập'}
              </span>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-slate-900 text-sm">
                {b.isPersonalized ? b.displayName : SYSTEM_BRAND_NAME}
              </div>
              <div className="flex items-center gap-1.5 text-slate-600">
                <School className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{departmentAndSchool}</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-600">
                <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span>
                  {b.isPersonalized ? b.address || 'Chương trình GDPT 2018' : SYSTEM_SUBTITLE}
                </span>
              </div>
            </div>
          </div>

          {/* Column 3: Features summary */}
          <div className="space-y-2 text-xs text-slate-500">
            <div className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">
              Tính năng then chốt
            </div>
            <ul className="space-y-1.5 text-slate-600">
              <li className="flex items-center gap-1.5">
                <BookCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Lý thuyết trọng tâm, ví dụ mẫu &amp; giải chi tiết bài tập SGK</span>
              </li>
              <li className="flex items-center gap-1.5">
                <BookCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Tạo đề cương ôn tập theo bài, chương, học kì xuất PDF &amp; Word</span>
              </li>
              <li className="flex items-center gap-1.5">
                <BookCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Đề kiểm tra 4 dạng chuẩn Bộ GD&amp;ĐT: MCQ, Đúng/Sai, Trả lời ngắn, Tự luận</span>
              </li>
              <li className="flex items-center gap-1.5">
                <BookCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Kho trò chơi ôn tập theo từng chương &amp; trợ lý học tập AI</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-400">
          <div>{copyrightText}</div>
          <div className="flex flex-wrap items-center justify-center gap-3 text-slate-500">
            <span>Dành cho học sinh và giáo viên môn Toán 9</span>
            {isSystemAdmin && (
              <>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="font-semibold text-slate-600 tabular-nums">
                  👁️ Lượt truy cập: {formatVisitCount(resolvedVisitStats.totalVisits)}
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
