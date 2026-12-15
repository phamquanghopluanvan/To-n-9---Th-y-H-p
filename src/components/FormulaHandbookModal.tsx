import React, { useEffect, useMemo, useState } from 'react';
import { TOAN_9_CHAPTERS } from '../data/toan9Curriculum';
import { MathView } from './MathView';
import {
  TheoryCalloutCard,
  TheoryMethodChecklistCard,
  TheoryReferenceTableCard,
} from './TheoryStructuredBlocks';
import {
  BookMarked,
  Calculator,
  Layers,
  Search,
  Sparkles,
  Table2,
  X,
} from 'lucide-react';

interface FormulaHandbookModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFocusChapterId?: string;
}

type HandbookTab = 'special' | 'all' | string;

export const FormulaHandbookModal: React.FC<FormulaHandbookModalProps> = ({
  isOpen,
  onClose,
  initialFocusChapterId,
}) => {
  const mainChapters = useMemo(
    () => TOAN_9_CHAPTERS.filter((c) => c.term === 1 || c.term === 2),
    []
  );

  const [activeTab, setActiveTab] = useState<HandbookTab>('special');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (
      initialFocusChapterId &&
      initialFocusChapterId !== 'all' &&
      mainChapters.some((c) => c.id === initialFocusChapterId)
    ) {
      setActiveTab(initialFocusChapterId);
    } else {
      setActiveTab('special');
    }
  }, [isOpen, initialFocusChapterId, mainChapters]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Special high-frequency reference tables, method checklists & Casio guides across all chapters
  const specialItems = useMemo(() => {
    const tables: { chapterLabel: string; lessonTitle: string; table: NonNullable<typeof mainChapters[0]['lessons'][0]['referenceTables']>[number] }[] = [];
    const checklists: { chapterLabel: string; lessonTitle: string; checklist: NonNullable<typeof mainChapters[0]['lessons'][0]['methodChecklists']>[number] }[] = [];
    const casioBlocks: { chapterLabel: string; lessonTitle: string; block: NonNullable<typeof mainChapters[0]['lessons'][0]['calloutBlocks']>[number] }[] = [];

    mainChapters.forEach((chap) => {
      const chapLabel = `Chương ${chap.number}: ${chap.title}`;
      chap.lessons.forEach((les) => {
        const lesLabel =
          typeof les.number === 'number' ? `Bài ${les.number}: ${les.title}` : les.title;

        les.referenceTables?.forEach((t) => {
          tables.push({ chapterLabel: chapLabel, lessonTitle: lesLabel, table: t });
        });
        les.methodChecklists?.forEach((chk) => {
          checklists.push({ chapterLabel: chapLabel, lessonTitle: lesLabel, checklist: chk });
        });
        les.calloutBlocks?.forEach((blk) => {
          if (blk.variant === 'casio') {
            casioBlocks.push({ chapterLabel: chapLabel, lessonTitle: lesLabel, block: blk });
          }
        });
      });
    });

    return { tables, checklists, casioBlocks };
  }, [mainChapters]);

  const filteredChapters = useMemo(() => {
    const baseChapters =
      activeTab === 'all' || activeTab === 'special'
        ? mainChapters
        : mainChapters.filter((c) => c.id === activeTab);

    if (!normalizedQuery) return baseChapters;

    return baseChapters
      .map((chap) => {
        const matchingLessons = chap.lessons
          .map((les) => {
            const matchedFormulas = les.keyFormulas.filter(
              (kf) =>
                kf.name.toLowerCase().includes(normalizedQuery) ||
                kf.formula.toLowerCase().includes(normalizedQuery) ||
                kf.note.toLowerCase().includes(normalizedQuery)
            );
            const matchedCallouts = (les.calloutBlocks || []).filter(
              (cb) =>
                cb.title.toLowerCase().includes(normalizedQuery) ||
                cb.content.toLowerCase().includes(normalizedQuery) ||
                (cb.formula && cb.formula.toLowerCase().includes(normalizedQuery)) ||
                (cb.badge && cb.badge.toLowerCase().includes(normalizedQuery))
            );
            const matchedTables = (les.referenceTables || []).filter(
              (tb) =>
                tb.title.toLowerCase().includes(normalizedQuery) ||
                tb.rows.some((r) => r.some((cell) => cell.toLowerCase().includes(normalizedQuery)))
            );
            const matchedChecklists = (les.methodChecklists || [])
              .map((chk) => ({
                ...chk,
                items: chk.items.filter(
                  (it) =>
                    it.title.toLowerCase().includes(normalizedQuery) ||
                    (it.formula && it.formula.toLowerCase().includes(normalizedQuery)) ||
                    it.steps.some((st) => st.toLowerCase().includes(normalizedQuery))
                ),
              }))
              .filter(
                (chk) =>
                  chk.title.toLowerCase().includes(normalizedQuery) || chk.items.length > 0
              );

            const lessonTitleMatches = les.title.toLowerCase().includes(normalizedQuery);
            if (lessonTitleMatches) return les;

            if (
              matchedFormulas.length === 0 &&
              matchedCallouts.length === 0 &&
              matchedTables.length === 0 &&
              matchedChecklists.length === 0
            ) {
              return null;
            }

            return {
              ...les,
              keyFormulas: matchedFormulas,
              calloutBlocks: matchedCallouts,
              referenceTables: matchedTables,
              methodChecklists: matchedChecklists,
            };
          })
          .filter((l): l is NonNullable<typeof l> => Boolean(l));

        if (matchingLessons.length === 0) return null;
        return { ...chap, lessons: matchingLessons };
      })
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  }, [activeTab, mainChapters, normalizedQuery]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Sổ tay tra cứu công thức nhanh Toán 9"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-slate-50 w-full max-w-5xl max-h-[90vh] rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Sticky Modal Header */}
        <div className="bg-white px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col gap-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0 shadow-xs">
                <BookMarked className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-950 tracking-tight truncate">
                  Sổ tay tra cứu công thức nhanh Toán 9
                </h2>
                <p className="text-xs text-slate-500 truncate">
                  Đầy đủ công thức 10 Chương: Hệ PT, Căn thức, Hệ thức lượng, Đường tròn, Viète, Xác suất, Hình trụ - Nón - Cầu &amp; Casio fx-580VN X
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer shrink-0"
              aria-label="Đóng sổ tay tra cứu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Search Input + Quick Navigation Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm nhanh công thức, định lí, Casio, căn thức, Viète, tiếp tuyến, hình nón..."
                className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Xóa từ khóa tìm kiếm"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('special')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition cursor-pointer ${
                activeTab === 'special'
                  ? 'bg-blue-700 text-white font-bold shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Bảng đặc biệt &amp; Casio</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-slate-900 text-white font-bold'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Tất cả 10 Chương
            </button>

            {mainChapters.map((chap) => (
              <button
                key={chap.id}
                type="button"
                onClick={() => setActiveTab(chap.id)}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition cursor-pointer ${
                  activeTab === chap.id
                    ? 'bg-slate-900 text-white font-bold'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Chương {chap.number}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Handbook Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* VIEW 1: SPECIAL TABLES, CONICS, 15 LINE FORMS, 13 CIRCLE FORMS & CASIO SHORTCUTS */}
          {activeTab === 'special' && !normalizedQuery && (
            <div className="space-y-6">
              {/* Casio fx-580VN X Highlight Strip */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-slate-800 shrink-0" />
                  <h3 className="text-sm font-extrabold text-slate-950">
                    Hướng dẫn bấm máy tính Casio fx-580VN X trọng tâm
                  </h3>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  {specialItems.casioBlocks.map((item, idx) => (
                    <div key={`sp-casio-${idx}`} className="space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-500">
                        {item.chapterLabel} · {item.lessonTitle}
                      </div>
                      <TheoryCalloutCard block={item.block} compact />
                    </div>
                  ))}
                </div>
              </div>

              {/* Reference Tables (Conics, Quadrilaterals, Special Triangles, Sets, Vectors, Lines, Circles) */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
                  <Table2 className="w-4 h-4 text-blue-700 shrink-0" />
                  <h3 className="text-sm font-extrabold text-slate-950">
                    Các bảng công thức đặc biệt &amp; tra cứu nhanh
                  </h3>
                </div>
                {specialItems.tables.map((item) => (
                  <div key={item.table.id} className="space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-500">
                      {item.chapterLabel} · {item.lessonTitle}
                    </div>
                    <TheoryReferenceTableCard table={item.table} />
                  </div>
                ))}
              </div>

              {/* 15 Line Forms & 13 Circle Forms Checklists */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
                  <Layers className="w-4 h-4 text-blue-700 shrink-0" />
                  <h3 className="text-sm font-extrabold text-slate-950">
                    Tổng hợp phương pháp giải &amp; dạng bài trọng tâm Toán 9
                  </h3>
                </div>
                {specialItems.checklists.map((item, idx) => (
                  <TheoryMethodChecklistCard key={`sp-chk-${idx}`} checklist={item.checklist} />
                ))}
              </div>
            </div>
          )}

          {/* VIEW 2: CHAPTER-BY-CHAPTER OR SEARCH RESULTS */}
          {(activeTab !== 'special' || Boolean(normalizedQuery)) && (
            <div className="space-y-6">
              {filteredChapters.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
                  <p className="text-sm font-bold text-slate-800">
                    Không tìm thấy nội dung phù hợp với &ldquo;{searchQuery}&rdquo;
                  </p>
                  <p className="text-xs text-slate-500">
                    Hãy thử từ khóa ngắn hơn như: <span className="font-semibold">hệ phương trình</span>,{' '}
                    <span className="font-semibold">căn bậc hai</span>,{' '}
                    <span className="font-semibold">Viète</span>,{' '}
                    <span className="font-semibold">tiếp tuyến</span>,{' '}
                    <span className="font-semibold">hình nón</span> hoặc{' '}
                    <span className="font-semibold">Casio</span>.
                  </p>
                </div>
              ) : (
                filteredChapters.map((chap) => (
                  <div key={chap.id} className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                          {chap.termLabel}
                        </span>
                        <h3 className="text-base font-extrabold text-slate-950">
                          Chương {chap.number}: {chap.title}
                        </h3>
                      </div>
                    </div>

                    {chap.lessons.map((les) => (
                      <div
                        key={les.id}
                        className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4"
                      >
                        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                          <h4 className="text-sm font-extrabold text-slate-900">
                            {typeof les.number === 'number'
                              ? `Bài ${les.number}: ${les.title}`
                              : les.title}
                          </h4>
                          <span className="text-[11px] font-semibold text-slate-500 shrink-0 tabular-nums">
                            {les.keyFormulas.length} công thức
                          </span>
                        </div>

                        {les.keyFormulas.length > 0 && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {les.keyFormulas.map((kf, kIdx) => (
                              <div
                                key={kIdx}
                                className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2"
                              >
                                <div className="text-xs font-extrabold text-slate-900">
                                  <MathView text={kf.name} />
                                </div>
                                <div className="py-2 px-2.5 bg-white rounded-lg border border-slate-200/80 overflow-x-auto text-center">
                                  <MathView math={kf.formula} block />
                                </div>
                                <div className="text-[11px] text-slate-600 leading-relaxed">
                                  <MathView text={kf.note} />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {les.calloutBlocks && les.calloutBlocks.length > 0 && (
                          <div className="space-y-3">
                            {les.calloutBlocks.map((blk, bIdx) => (
                              <TheoryCalloutCard key={`hb-cb-${bIdx}`} block={blk} compact />
                            ))}
                          </div>
                        )}

                        {les.referenceTables && les.referenceTables.length > 0 && (
                          <div className="space-y-3">
                            {les.referenceTables.map((tb) => (
                              <TheoryReferenceTableCard key={tb.id} table={tb} />
                            ))}
                          </div>
                        )}

                        {les.methodChecklists && les.methodChecklists.length > 0 && (
                          <div className="space-y-3">
                            {les.methodChecklists.map((chk, cIdx) => (
                              <TheoryMethodChecklistCard key={`hb-chk-${cIdx}`} checklist={chk} />
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
