import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { StudentInfo } from '../types/math';
import { useAuth, CloudGameScore } from '../contexts/AuthContext';
import {
  ArrowLeft,
  Trophy,
  Volume2,
  VolumeX,
  Play,
  Gamepad2,
  Zap,
  Sparkles,
  Scale,
  Crosshair,
  BookOpen,
} from 'lucide-react';

import coverSpeedQuiz from '../assets/images/game_card_speed_quiz_1796098734326.jpg';
import coverMemoryMatch from '../assets/images/game_card_memory_match_1796098735853.jpg';
import coverTrueFalse from '../assets/images/game_card_true_false_rush_1796098736198.jpg';
import coverOxySniper from '../assets/images/game_card_oxy_sniper_1796098733790.jpg';

import { gameSound } from './games/soundEngine';
import {
  GAME_TOPICS,
  GameTopicId,
  getChapterLessons,
  getScopeDisplayInfo,
  getTopicMeta,
} from './games/gameDataBuilder';
import { SpeedQuizGame } from './games/SpeedQuizGame';
import { MemoryMatchGame } from './games/MemoryMatchGame';
import { TrueFalseRushGame } from './games/TrueFalseRushGame';
import { CoordinateSniperGame } from './games/CoordinateSniperGame';

interface MathGameViewProps {
  studentInfo: StudentInfo;
  onExitGame: () => void;
}

type ActiveMiniGame = 'hub' | 'speed_quiz' | 'memory_match' | 'true_false' | 'oxy_sniper';

interface GameCardMeta {
  id: Exclude<ActiveMiniGame, 'hub'>;
  title: string;
  subtitle: string;
  description: string;
  duration: string;
  mechanic: string;
  cover: string;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
  recommendedNote?: string;
}

const MINI_GAMES: GameCardMeta[] = [
  {
    id: 'speed_quiz',
    title: 'Đấu Trường Phản Xạ',
    subtitle: 'Trắc nghiệm tốc độ · 3 quyền trợ giúp',
    description:
      'Chinh phục 15 câu hỏi trắc nghiệm theo đúng chương hoặc chủ đề bạn chọn. Giữ chuỗi trả lời đúng để nhân điểm thưởng và tận dụng 50:50, +10 giây, Đổi câu.',
    duration: '3 – 5 phút',
    mechanic: 'Phản xạ & Tư duy nhanh',
    cover: coverSpeedQuiz,
    icon: Zap,
    accentClass: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
  },
  {
    id: 'memory_match',
    title: 'Ghép Cặp Công Thức',
    subtitle: 'Lật thẻ trí nhớ · 6 cặp hoặc 8 cặp',
    description:
      'Lật mở các quân bài toán học để ghép đúng tên định lí, khái niệm với công thức tương ứng. Cực kỳ hiệu quả để thuộc lòng công thức trước giờ kiểm tra.',
    duration: '2 – 4 phút',
    mechanic: 'Ghi nhớ công thức',
    cover: coverMemoryMatch,
    icon: Sparkles,
    accentClass: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950',
  },
  {
    id: 'true_false',
    title: 'Đúng – Sai Thần Tốc',
    subtitle: 'Phán đoán mệnh đề · Phím tắt ← / →',
    description:
      'Đánh giá nhanh tính Đúng/Sai của các mệnh đề Toán 9 có giải thích chi tiết ngay sau mỗi lượt — luyện phản xạ sắc bén cho phần thi Đúng/Sai.',
    duration: '2 – 3 phút',
    mechanic: 'Phán đoán logic',
    cover: coverTrueFalse,
    icon: Scale,
    accentClass: 'bg-indigo-500 hover:bg-indigo-400 text-white',
  },
  {
    id: 'oxy_sniper',
    title: 'Xạ Thủ Tọa Độ Oxy',
    subtitle: 'Bắn mục tiêu trực tiếp trên mặt phẳng tọa độ',
    description:
      'Ngắm và bắn chuẩn xác vào tọa độ điểm, nghiệm hệ phương trình, điểm trên parabol y = ax², tâm đường tròn hoặc điểm đối xứng trên lưới tọa độ Oxy tương tác.',
    duration: '1 – 2 phút',
    mechanic: 'Hình học tọa độ trực quan',
    cover: coverOxySniper,
    icon: Crosshair,
    accentClass: 'bg-sky-500 hover:bg-sky-400 text-slate-950',
  },
];

export const MathGameView: React.FC<MathGameViewProps> = ({
  studentInfo,
  onExitGame,
}) => {
  const { user, teacherSession, saveGameScoreToCloud, fetchLeaderboard, subscribeLeaderboard } = useAuth();

  const [activeGame, setActiveGame] = useState<ActiveMiniGame>('hub');
  const [selectedTopic, setSelectedTopic] = useState<GameTopicId>('all');
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<'overview' | 'chapter'>('overview');
  const [muted, setMuted] = useState(false);
  const [leaderboard, setLeaderboard] = useState<CloudGameScore[]>([]);
  const [lastSavedBanner, setLastSavedBanner] = useState<string | null>(null);

  const [leaderboardClassFilter, setLeaderboardClassFilter] = useState<string>('all');

  useEffect(() => {
    gameSound.muted = muted;
  }, [muted]);

  const refreshLeaderboard = useCallback(async () => {
    try {
      const list = await fetchLeaderboard();
      setLeaderboard(list);
    } catch {
      // ignore offline
    }
  }, [fetchLeaderboard]);

  useEffect(() => {
    const unsub = subscribeLeaderboard(
      (list) => {
        setLeaderboard(list);
      },
      () => {
        // Fallback already handled inside subscribeLeaderboard
      }
    );
    return () => unsub();
  }, [subscribeLeaderboard]);

  const handleFinishScore = useCallback(
    async (stats: { score: number; maxCombo: number; accuracy: number; modeLabel: string }) => {
      if (stats.score < 0) return;
      const playerName =
        studentInfo.fullName || teacherSession?.displayName || user?.displayName || 'Học sinh Toán 9';
      const playerClass = studentInfo.className || '9A1';
      try {
        await saveGameScoreToCloud({
          playerName,
          className: playerClass,
          studentId: studentInfo.studentId || '',
          modeLabel: stats.modeLabel,
          score: stats.score,
          maxCombo: stats.maxCombo,
          levelReached: Math.max(1, Math.floor(stats.score / 300) + 1),
          accuracy: stats.accuracy,
        });
        setLastSavedBanner(
          `Đã đồng bộ ${stats.score} điểm · ${stats.accuracy}% chính xác (${stats.modeLabel}) của ${playerName} (${playerClass}) lên Cloud Bảng vinh danh!`
        );
      } catch {
        setLastSavedBanner(
          `Mạng gián đoạn: tạm lưu ${stats.score} điểm (${stats.modeLabel}) và sẽ tự động đồng bộ lên Cloud khi có kết nối.`
        );
        refreshLeaderboard();
      }
    },
    [user, teacherSession, saveGameScoreToCloud, studentInfo, refreshLeaderboard]
  );

  const distinctLeaderboardClasses = useMemo(() => {
    const set = new Set<string>();
    if (studentInfo.className) set.add(studentInfo.className);
    leaderboard.forEach((row) => {
      if (row.className) set.add(row.className);
    });
    return Array.from(set).sort();
  }, [leaderboard, studentInfo.className]);

  const filteredLeaderboard = useMemo(() => {
    if (leaderboardClassFilter === 'all') return leaderboard;
    return leaderboard.filter((row) => row.className === leaderboardClassFilter);
  }, [leaderboard, leaderboardClassFilter]);

  const activeTopicMeta = useMemo(() => getTopicMeta(selectedTopic), [selectedTopic]);
  const activeScopeInfo = useMemo(
    () => getScopeDisplayInfo(selectedTopic, selectedLessonId),
    [selectedTopic, selectedLessonId]
  );
  const activeChapterLessons = useMemo(
    () => (activeTopicMeta.group === 'chapter' ? getChapterLessons(selectedTopic) : []),
    [activeTopicMeta.group, selectedTopic]
  );
  const overviewTopics = useMemo(
    () => GAME_TOPICS.filter((t) => t.group === 'overview' || t.group === 'theme'),
    []
  );
  const chapterTopics = useMemo(
    () => GAME_TOPICS.filter((t) => t.group === 'chapter'),
    []
  );

  // Render active mini-game full-viewport
  if (activeGame === 'speed_quiz') {
    return (
      <SpeedQuizGame
        topicId={selectedTopic}
        lessonId={selectedLessonId}
        muted={muted}
        onToggleMute={() => setMuted((m) => !m)}
        onBackToHub={() => setActiveGame('hub')}
        onFinishScore={handleFinishScore}
      />
    );
  }

  if (activeGame === 'memory_match') {
    return (
      <MemoryMatchGame
        topicId={selectedTopic}
        lessonId={selectedLessonId}
        muted={muted}
        onToggleMute={() => setMuted((m) => !m)}
        onBackToHub={() => setActiveGame('hub')}
        onFinishScore={handleFinishScore}
      />
    );
  }

  if (activeGame === 'true_false') {
    return (
      <TrueFalseRushGame
        topicId={selectedTopic}
        lessonId={selectedLessonId}
        muted={muted}
        onToggleMute={() => setMuted((m) => !m)}
        onBackToHub={() => setActiveGame('hub')}
        onFinishScore={handleFinishScore}
      />
    );
  }

  if (activeGame === 'oxy_sniper') {
    return (
      <CoordinateSniperGame
        topicId={selectedTopic}
        lessonId={selectedLessonId}
        muted={muted}
        onToggleMute={() => setMuted((m) => !m)}
        onBackToHub={() => setActiveGame('hub')}
        onFinishScore={handleFinishScore}
      />
    );
  }

  // Main Arcade Hub View
  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onExitGame}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại học</span>
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <Gamepad2 className="w-5 h-5 text-amber-400 shrink-0" />
              <span className="font-extrabold text-sm sm:text-base tracking-tight text-white truncate">
                Đấu Trường Trò Chơi Toán 9
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {studentInfo.fullName && (
              <span className="hidden md:inline text-xs text-slate-400">
                Người chơi: <strong className="text-slate-200">{studentInfo.fullName}</strong>
                {studentInfo.className ? ` · ${studentInfo.className}` : ''}
              </span>
            )}
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 transition cursor-pointer"
              aria-label="Bật tắt âm thanh"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 space-y-8">
        {/* Step 1: Topic & Chapter Picker */}
        <section className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-amber-400 mb-1">
                Bước 1 · Chọn phạm vi kiến thức muốn ôn tập
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                Đang chọn: {activeScopeInfo.label}
              </h1>
            </div>

            {/* Segmented Mode Toggle: By Theme vs By Chapter & Lesson */}
            <div className="inline-flex p-1 rounded-xl bg-slate-950 border border-slate-800 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setFilterTab('overview')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  filterTab === 'overview'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Theo chủ đề &amp; Học kỳ
              </button>
              <button
                type="button"
                onClick={() => {
                  setFilterTab('chapter');
                  if (activeTopicMeta.group !== 'chapter') {
                    setSelectedTopic('chuong-1');
                    setSelectedLessonId(null);
                  }
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  filterTab === 'chapter'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Theo Chương &amp; Bài học
              </button>
            </div>
          </div>

          {filterTab === 'overview' ? (
            <div className="flex flex-wrap gap-2">
              {overviewTopics.map((topic) => {
                const isSelected = selectedTopic === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => {
                      gameSound.playClick();
                      setSelectedTopic(topic.id);
                      setSelectedLessonId(null);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    {topic.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {chapterTopics.map((topic) => {
                  const isSelected = selectedTopic === topic.id;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => {
                        gameSound.playClick();
                        setSelectedTopic(topic.id);
                        setSelectedLessonId(null);
                      }}
                      className={`px-3.5 py-2.5 rounded-xl text-left text-xs font-semibold border transition flex items-center gap-2 cursor-pointer ${
                        isSelected
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      <span className="truncate">{topic.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Per-Lesson Picker inside the Selected Chapter */}
              {activeChapterLessons.length > 0 && (
                <div className="pt-3 border-t border-slate-800/90 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-sky-300">
                      Chọn bài cụ thể trong {activeTopicMeta.shortLabel}:
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {selectedLessonId ? 'Đang luyện tập trọng tâm theo bài' : 'Đang luyện tổng hợp cả chương'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        gameSound.playClick();
                        setSelectedLessonId(null);
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                        selectedLessonId === null
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                      }`}
                    >
                      Toàn bộ {activeTopicMeta.shortLabel}
                    </button>
                    {activeChapterLessons.map((lesson) => {
                      const isLessonSelected = selectedLessonId === lesson.id;
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => {
                            gameSound.playClick();
                            setSelectedLessonId(lesson.id);
                          }}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold border transition text-left cursor-pointer ${
                            isLessonSelected
                              ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                              : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                          }`}
                        >
                          {lesson.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {lastSavedBanner && (
          <div className="px-4 py-3 rounded-2xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-xs sm:text-sm font-medium flex items-center justify-between">
            <span>{lastSavedBanner}</span>
            <button
              type="button"
              onClick={() => setLastSavedBanner(null)}
              className="text-emerald-300 hover:text-white text-xs font-bold ml-4 cursor-pointer"
            >
              Đóng
            </button>
          </div>
        )}

        {/* Step 2: 4 Interactive Mini-Games Grid */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-sky-400">
                Bước 2 · Chọn thể loại trò chơi yêu thích
              </p>
              <h2 className="text-lg sm:text-xl font-extrabold text-white mt-0.5">
                4 chế độ chơi tương tác sinh động
              </h2>
            </div>
            <span className="text-xs text-slate-400">
              Nội dung trò chơi tự động đồng bộ theo phạm vi: <strong className="text-slate-200">{activeScopeInfo.shortLabel}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {MINI_GAMES.map((g) => {
              const Icon = g.icon;
              return (
                <div
                  key={g.id}
                  className="group bg-slate-900 border border-slate-800 hover:border-slate-600 rounded-3xl overflow-hidden flex flex-col transition duration-200 shadow-xl"
                >
                  {/* Visual Cover */}
                  <div className="relative aspect-16/9 overflow-hidden bg-slate-950">
                    <img
                      src={g.cover}
                      alt={g.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-300"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-slate-900 via-slate-900/35 to-transparent" />
                    <div className="absolute bottom-3.5 left-5 right-5 flex items-end justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-semibold text-slate-300">
                          {g.mechanic} · {g.duration}
                        </div>
                        <h3 className="text-xl font-extrabold text-white tracking-tight mt-0.5">
                          {g.title}
                        </h3>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-slate-950/80 border border-white/15 flex items-center justify-center text-amber-300 shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                    </div>
                  </div>

                  {/* Body & CTA */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold text-amber-300/90">{g.subtitle}</div>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        {g.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        gameSound.playClick();
                        setActiveGame(g.id);
                      }}
                      className={`w-full py-3 px-4 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 transition cursor-pointer ${g.accentClass}`}
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Chơi ngay · {activeScopeInfo.shortLabel}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Leaderboard Section */}
        <section className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Trophy className="w-5 h-5 text-amber-400" />
              <h2 className="text-base sm:text-lg font-extrabold text-white">
                Bảng Vinh Danh Đấu Trường Toán 9
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs text-slate-400">
                {studentInfo.fullName
                  ? `Đang ghi nhận cho: ${studentInfo.fullName} (${studentInfo.className || 'Toán 9'})`
                  : teacherSession
                    ? `Giáo viên: ${teacherSession.displayName} (@${teacherSession.username})`
                    : user
                      ? `Tài khoản: ${user.displayName || user.email}`
                      : 'Khai báo lớp học ở thanh menu để lưu đúng tên & lớp của bạn'}
              </span>
              {distinctLeaderboardClasses.length > 0 && (
                <select
                  value={leaderboardClassFilter}
                  onChange={(e) => setLeaderboardClassFilter(e.target.value)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400"
                >
                  <option value="all">Tất cả các lớp</option>
                  {distinctLeaderboardClasses.map((cls) => (
                    <option key={cls} value={cls}>
                      Lớp {cls}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {filteredLeaderboard.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-xs">
                    <th className="py-2.5 pr-3 font-semibold">Hạng</th>
                    <th className="py-2.5 px-3 font-semibold">Học sinh</th>
                    <th className="py-2.5 px-3 font-semibold">Chế độ chơi</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Chuỗi thắng</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Độ chính xác</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">Điểm số</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 tabular-nums">
                  {filteredLeaderboard.slice(0, 12).map((row, idx) => (
                    <tr key={row.id || idx} className="hover:bg-slate-800/40">
                      <td className="py-2.5 pr-3 font-extrabold text-amber-400">#{idx + 1}</td>
                      <td className="py-2.5 px-3 font-semibold text-white">
                        {row.playerName}
                        {row.className && (
                          <span className="text-slate-400 font-normal ml-1.5">
                            ({row.className})
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-300 text-xs">
                        {row.modeLabel || 'Đấu trường Toán 9'}
                      </td>
                      <td className="py-2.5 px-3 text-right text-orange-300 font-semibold">
                        x{row.maxCombo}
                      </td>
                      <td className="py-2.5 px-3 text-right text-emerald-400 font-semibold">
                        {row.accuracy}%
                      </td>
                      <td className="py-2.5 pl-3 text-right font-extrabold text-amber-300">
                        {row.score}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs sm:text-sm text-slate-400 py-2">
              Chưa có thành tích nào được ghi nhận. Hãy chọn một trò chơi ở trên để trở thành người dẫn đầu đầu tiên!
            </p>
          )}
        </section>
      </main>
    </div>
  );
};
