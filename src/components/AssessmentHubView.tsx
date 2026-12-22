import React, { useState, useEffect } from 'react';
import {
  ExamConfig,
  ExamRoomParticipant,
  OnlineExamRoom,
  SavedOnlineExamDraft,
  StudentInfo,
} from '../types/math';
import { PracticeView } from './PracticeView';
import { lazyWithRetry } from '../utils/lazyWithRetry';
const ExamGeneratorModal = lazyWithRetry(() =>
  import('./ExamGeneratorModal').then((m) => ({ default: m.ExamGeneratorModal }))
);
import { OnlineExamLobby } from './OnlineExamLobby';
import { FormulaHandbookModal } from './FormulaHandbookModal';
import { Sparkles, PenTool, BookMarked } from 'lucide-react';

export type AssessmentSubTab = 'practice' | 'exam';

interface AssessmentHubViewProps {
  initialSubTab?: AssessmentSubTab;
  initialChapterId?: string;
  studentInfo: StudentInfo;
  onSaveStudentInfo: (info: StudentInfo) => void;
  initialRoomCode?: string;
  onConsumeInitialRoomCode?: () => void;
  onLaunchOnlineRoom: (payload: {
    config: ExamConfig;
    studentInfo: StudentInfo;
    room: OnlineExamRoom;
    participant: ExamRoomParticipant;
    remainingSeconds: number;
    resumeDraft?: SavedOnlineExamDraft | null;
  }) => void;
  onStartExam: (config: ExamConfig) => void;
  onAutoSubmitExpiredDraft?: (draft: SavedOnlineExamDraft, reason: string) => void;
  onOpenStudentModal: () => void;
}

export const AssessmentHubView: React.FC<AssessmentHubViewProps> = ({
  initialSubTab = 'practice',
  initialChapterId = 'all',
  studentInfo,
  onSaveStudentInfo,
  initialRoomCode,
  onConsumeInitialRoomCode,
  onLaunchOnlineRoom,
  onStartExam,
  onAutoSubmitExpiredDraft,
  onOpenStudentModal,
}) => {
  const [subTab, setSubTab] = useState<AssessmentSubTab>(initialSubTab);
  const [isHandbookOpen, setIsHandbookOpen] = useState(false);
  const [handbookChapterId, setHandbookChapterId] = useState<string | undefined>(undefined);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const handleOpenHandbook = (chapterId?: string) => {
    setHandbookChapterId(chapterId);
    setIsHandbookOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Prominent Online Exam Room Code Entry */}
      <OnlineExamLobby
        studentInfo={studentInfo}
        onSaveStudentInfo={onSaveStudentInfo}
        initialRoomCode={initialRoomCode}
        onConsumeInitialRoomCode={onConsumeInitialRoomCode}
        onLaunchExam={onLaunchOnlineRoom}
        onAutoSubmitExpiredDraft={onAutoSubmitExpiredDraft}
      />

      {/* Compact LMS Header & Segmented Sub-Tab Switcher */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-950 tracking-tight">
            Ôn luyện &amp; Kiểm tra trực tuyến
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Tự luyện theo từng chương có chấm điểm tức thì hoặc vào phòng thi thử tính giờ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto shrink-0">
          <button
            type="button"
            onClick={() => handleOpenHandbook(initialChapterId !== 'all' ? initialChapterId : undefined)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200/90 text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0"
          >
            <BookMarked className="w-3.5 h-3.5 shrink-0" />
            <span>Tra cứu công thức nhanh</span>
          </button>

          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80 shrink-0">
            <button
              type="button"
              onClick={() => setSubTab('practice')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                subTab === 'practice'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Tự luyện theo chương</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('exam')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                subTab === 'exam'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PenTool className="w-3.5 h-3.5 shrink-0" />
              <span>Kiểm tra trực tuyến</span>
            </button>
          </div>
        </div>
      </div>

      {/* Active Sub-View */}
      {subTab === 'practice' ? (
        <PracticeView
          initialChapterId={initialChapterId}
          practiceIdentity={JSON.stringify([studentInfo.studentDocId, studentInfo.studentId,
            studentInfo.className, studentInfo.studentId ? null : studentInfo.fullName, studentInfo.isGuest])}
          studentClass={studentInfo.className}
          onGoToExamGenerator={() => setSubTab('exam')}
          onOpenHandbook={handleOpenHandbook}
        />
      ) : (
        <React.Suspense fallback={<p role="status" className="p-5 text-center text-slate-600">Đang tải công cụ tạo đề…</p>}>
        <ExamGeneratorModal
          studentInfo={studentInfo}
          onStartExam={onStartExam}
          onOpenStudentModal={onOpenStudentModal}
          mode="student"
        />
        </React.Suspense>
      )}

      {/* Floating Quick-Access Button for "Sổ tay tra cứu nhanh" (Bottom-Left so it never overlaps AI Tutor) */}
      <button
        type="button"
        onClick={() => handleOpenHandbook(undefined)}
        className="fixed bottom-5 left-4 sm:left-6 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-blue-700 text-white text-xs font-extrabold shadow-xl border border-slate-700/80 transition cursor-pointer active:scale-95"
        title="Mở Sổ tay tra cứu công thức nhanh Toán 9"
      >
        <BookMarked className="w-4 h-4 text-amber-300 shrink-0" />
        <span className="hidden sm:inline">Sổ tay tra cứu nhanh</span>
        <span className="sm:hidden">Sổ tay CT</span>
      </button>

      {/* Formula Handbook Modal */}
      <FormulaHandbookModal
        isOpen={isHandbookOpen}
        onClose={() => setIsHandbookOpen(false)}
        initialFocusChapterId={handbookChapterId}
      />
    </div>
  );
};
