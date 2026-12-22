import React, { useState, useMemo } from 'react';
import { TOAN_9_CHAPTERS } from '../data/toan9Curriculum';
import { Chapter, LessonTheory } from '../types/math';
import {
  ChevronDown,
  ChevronRight,
  Search,
  BookOpen,
  FileCheck2,
  FolderTree,
  Sparkles,
  CheckCircle2,
  Layers,
  X,
  Maximize2,
  Minimize2,
  Flame,
} from 'lucide-react';

const ROMAN_MAP: Record<number, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
  7: 'VII',
  8: 'VIII',
  9: 'IX',
  10: 'X',
};

function toRomanChapter(num: number | string): string {
  if (typeof num === 'number' && ROMAN_MAP[num]) return ROMAN_MAP[num];
  return String(num);
}

function getChapterTocLabel(chapter: Chapter): string {
  if (chapter.term === 'chuyende') {
    return 'HOẠT ĐỘNG THỰC HÀNH';
  }
  const termPrefix = chapter.term === 1 ? 'HỌC KÌ I' : 'HỌC KÌ II';
  return `${termPrefix} - Chương ${toRomanChapter(chapter.number)}`;
}

export interface CurriculumTreeSidebarProps {
  selectedChapterId: string;
  selectedLessonId?: string;
  onSelectLesson: (chapterId: string, lessonId: string) => void;
  onSelectChapter?: (chapterId: string) => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
  isCollapsedDesktop?: boolean;
  onToggleCollapseDesktop?: () => void;
  mode?: 'theory' | 'textbook' | 'practice';
}

export const CurriculumTreeSidebar: React.FC<CurriculumTreeSidebarProps> = ({
  selectedChapterId,
  selectedLessonId,
  onSelectLesson,
  onSelectChapter,
  isOpenMobile = false,
  onCloseMobile,
  isCollapsedDesktop = false,
  onToggleCollapseDesktop,
  mode = 'theory',
}) => {
  const [selectedTerm, setSelectedTerm] = useState<'all' | 1 | 2 | 'chuyende'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Track which chapters are expanded in the tree
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    TOAN_9_CHAPTERS.forEach((c) => {
      // Keep selected chapter open by default
      init[c.id] = c.id === selectedChapterId;
    });
    return init;
  });

  const toggleChapter = (chapterId: string) => {
    setExpandedChapters((prev) => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    TOAN_9_CHAPTERS.forEach((c) => {
      next[c.id] = true;
    });
    setExpandedChapters(next);
  };

  const collapseAll = () => {
    setExpandedChapters({});
  };

  // Filtered chapters & lessons
  const filteredChapters = useMemo(() => {
    return TOAN_9_CHAPTERS.filter((chap) => {
      const matchTerm = selectedTerm === 'all' || chap.term === selectedTerm;
      const q = searchQuery.toLowerCase().trim();
      if (!q) return matchTerm;

      const tocLabel = getChapterTocLabel(chap).toLowerCase();
      const matchChap =
        chap.title.toLowerCase().includes(q) ||
        `chương ${chap.number}`.toLowerCase().includes(q) ||
        tocLabel.includes(q) ||
        chap.description.toLowerCase().includes(q);

      const matchLesson = chap.lessons.some(
        (les) =>
          les.title.toLowerCase().includes(q) ||
          `bài ${les.number}`.toLowerCase().includes(q) ||
          les.summary.toLowerCase().includes(q)
      );

      return matchTerm && (matchChap || matchLesson);
    });
  }, [selectedTerm, searchQuery]);

  // Total lessons count
  const totalLessons = useMemo(() => {
    return TOAN_9_CHAPTERS.reduce((acc, c) => acc + c.lessons.length, 0);
  }, []);

  const totalSgkExercises = useMemo(() => {
    return TOAN_9_CHAPTERS.reduce(
      (acc, c) => acc + c.lessons.reduce((lAcc, l) => lAcc + l.sgkExercises.length, 0),
      0
    );
  }, []);

  // Main tree list component
  const treeContent = (
    <div className="flex flex-col h-full bg-white text-slate-800">
      {/* Sidebar Header */}
      <div className="p-4 border-b border-slate-200 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <FolderTree className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 leading-tight">
                Cây Mục Lục Bài Học
              </h2>
              <span className="text-[11px] text-slate-500 font-medium">
                Chương trình Toán 9
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {onCloseMobile && (
              <button
                onClick={onCloseMobile}
                className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                title="Đóng menu"
              >
                <X className="w-5 h-5" />
              </button>
            )}
            {onToggleCollapseDesktop && (
              <button
                onClick={onToggleCollapseDesktop}
                className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                title={isCollapsedDesktop ? 'Mở rộng cây mục lục' : 'Thu gọn thanh bên'}
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-2">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm chương, bài học..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
            >
              ×
            </button>
          )}
        </div>

        {/* Semester Filter Tabs */}
        <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl text-[11px] font-semibold">
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 1, label: 'HK I' },
            { id: 2, label: 'HK II' },
            { id: 'chuyende', label: 'Thực hành' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSelectedTerm(t.id as any)}
              className={`py-1 text-center rounded-lg transition cursor-pointer truncate ${
                selectedTerm === t.id
                  ? 'bg-white text-blue-700 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Action Row: Expand / Collapse All */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2.5 px-0.5">
          <span>
            {filteredChapters.length} chương • {totalLessons} bài
          </span>
          <div className="flex items-center gap-2 font-medium">
            <button
              onClick={expandAll}
              className="text-blue-600 hover:text-blue-800 transition cursor-pointer"
            >
              Mở tất cả
            </button>
            <span>•</span>
            <button
              onClick={collapseAll}
              className="text-slate-500 hover:text-slate-700 transition cursor-pointer"
            >
              Thu gọn
            </button>
          </div>
        </div>
      </div>

      {/* Tree View Chapters & Lessons List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5 custom-scrollbar">
        {filteredChapters.map((chapter) => {
          const isChapOpen = expandedChapters[chapter.id] || Boolean(searchQuery);
          const isChapSelected = selectedChapterId === chapter.id;

          return (
            <div
              key={chapter.id}
              className={`rounded-2xl transition-all border ${
                isChapSelected
                  ? 'border-blue-200 bg-blue-50/30'
                  : 'border-slate-100 hover:border-slate-200 bg-white'
              }`}
            >
              {/* Cấp 1: Chương (Parent Node) */}
              <div
                className={`flex items-center justify-between p-2.5 rounded-2xl cursor-pointer transition select-none ${
                  isChapSelected ? 'bg-blue-50/80 text-blue-950 font-bold' : 'hover:bg-slate-50 text-slate-800'
                }`}
                onClick={() => {
                  toggleChapter(chapter.id);
                  if (onSelectChapter) onSelectChapter(chapter.id);
                }}
              >
                <div className="flex items-start gap-2.5 min-w-0 pr-1">
                  <span
                    className={`w-6 h-6 mt-0.5 rounded-lg text-[10px] font-black flex items-center justify-center shrink-0 ${
                      isChapSelected
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {toRomanChapter(chapter.number)}
                  </span>
                  <div className="min-w-0">
                    <span
                      className={`text-[10px] font-bold block tracking-wide ${
                        isChapSelected ? 'text-blue-700' : 'text-slate-500'
                      }`}
                    >
                      {getChapterTocLabel(chapter)}
                    </span>
                    <h3 className="text-xs font-bold leading-snug line-clamp-2">
                      {chapter.title}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded-md">
                    {chapter.lessons.length} bài
                  </span>
                  <span
                    className={`text-slate-400 transition-transform duration-200 ${
                      isChapOpen ? 'rotate-180 text-blue-600' : ''
                    }`}
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>

              {/* Cấp 2: Bài học cụ thể (Child Nodes) */}
              {isChapOpen && (
                <div className="pl-3 pr-1.5 pb-2 pt-1 space-y-1 border-t border-slate-100/80">
                  {chapter.lessons.map((lesson) => {
                    const isLessonActive =
                      isChapSelected && selectedLessonId === lesson.id;

                    return (
                      <button
                        key={lesson.id}
                        onClick={() => {
                          onSelectLesson(chapter.id, lesson.id);
                          if (onCloseMobile) onCloseMobile();
                        }}
                        className={`w-full text-left p-2 rounded-xl text-xs transition flex items-center justify-between gap-2 cursor-pointer group ${
                          isLessonActive
                            ? 'bg-blue-600 text-white font-bold shadow-xs'
                            : 'hover:bg-slate-100/90 text-slate-700 hover:text-slate-900'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`min-w-[26px] h-5 px-1 rounded-md text-[9.5px] font-extrabold flex items-center justify-center shrink-0 ${
                              isLessonActive
                                ? 'bg-white/20 text-white'
                                : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200'
                            }`}
                          >
                            {lesson.number}
                          </span>
                          <span className="truncate text-[11px] leading-tight">
                            {typeof lesson.number === 'number' ? `Bài ${lesson.number}: ` : ''}{lesson.title}
                          </span>
                        </div>

                        {/* Exercise count badge */}
                        <div className="flex items-center gap-1 shrink-0">
                          {lesson.sgkExercises.length > 0 && (
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded-md font-medium ${
                                isLessonActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-blue-50 text-blue-700 group-hover:bg-blue-100'
                              }`}
                              title={`${lesson.sgkExercises.length} bài tập SGK`}
                            >
                              {lesson.sgkExercises.length} SGK
                            </span>
                          )}
                          <ChevronRight
                            className={`w-3.5 h-3.5 transition-transform ${
                              isLessonActive
                                ? 'text-white'
                                : 'text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5'
                            }`}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {filteredChapters.length === 0 && (
          <div className="p-6 text-center text-xs text-slate-400">
            Không tìm thấy chương hoặc bài học nào khớp với từ khóa "{searchQuery}".
          </div>
        )}
      </div>

      {/* Sidebar Footer Stats */}
      <div className="p-3 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 flex items-center justify-between">
        <span className="font-semibold text-slate-600">
          Tổng cộng: {totalSgkExercises} bài tập SGK
        </span>
        <span className="inline-flex items-center gap-1 text-emerald-600 font-bold">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Đầy đủ bài học</span>
        </span>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar (Collapsible) */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-300 select-none ${
          isCollapsedDesktop ? 'w-0 overflow-hidden opacity-0 pointer-events-none' : 'w-72 xl:w-80'
        }`}
      >
        <div className="sticky top-20 rounded-3xl border border-slate-200 shadow-xs overflow-hidden h-[calc(100vh-6.5rem)] flex flex-col bg-white">
          {treeContent}
        </div>
      </aside>

      {/* Mobile Drawer (Slide-in Modal) */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
            onClick={onCloseMobile}
          />

          {/* Drawer Body */}
          <div className="relative w-5/6 max-w-sm bg-white h-full shadow-2xl z-10 flex flex-col animate-in slide-in-from-left duration-250">
            {treeContent}
          </div>
        </div>
      )}
    </>
  );
};
